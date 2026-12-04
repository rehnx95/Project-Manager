const pool = require("../db");
const crypto = require("crypto");
const projectMembersDatabase = require("./projectMembersDatabase");
const securityDatabase = require("./securityDatabase");
const { withTransaction } = require("./transaction");

async function createProject(new_project, client = pool) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectsDatabase] createProject");
  const id = crypto.randomUUID();
  const result = await client.query(
    "INSERT INTO projects (id,user_id,project_name,description,status) VALUES ($1,$2,$3,$4,$5) RETURNING *",
    [
      id,
      new_project.user_id,
      new_project.new_project_name,
      new_project.new_description,
      new_project.new_status,
    ],
  );
  return result.rows[0];
}

async function createProjectWithOwner(new_project) {
  return withTransaction(async (client) => {
    const project = await createProject(new_project, client);
    await projectMembersDatabase.addMemberToProject(
      project.id,
      new_project.user_id,
      "owner",
      client,
    );
    return project;
  });
}

async function getOneProject(project_id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectsDatabase] getOneProject");
  const result = await pool.query(`SELECT p.*,
    COUNT(t.id)::int AS task_count,
    COUNT(t.id) FILTER (WHERE t.completed)::int AS completed_task_count,
    COUNT(t.id) FILTER (WHERE NOT t.completed)::int AS pending_task_count
    FROM projects p LEFT JOIN tasks t ON t.project_id = p.id
    WHERE p.id=$1 GROUP BY p.id`, [
    project_id,
  ]);
  return result.rows[0];
}

async function getProjectsCreatedByUser(user_id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectsDatabase] getProjectsCreatedByUser");
  const result = await pool.query(`SELECT p.*,
    COUNT(t.id)::int AS task_count,
    COUNT(t.id) FILTER (WHERE t.completed)::int AS completed_task_count,
    COUNT(t.id) FILTER (WHERE NOT t.completed)::int AS pending_task_count
    FROM projects p LEFT JOIN tasks t ON t.project_id = p.id
    WHERE p.user_id=$1 GROUP BY p.id`, [
    user_id,
  ]);
  return result.rows;
}

async function getProjectsForUser(user_id) {
  const result = await pool.query(
    `SELECT p.*, pm.role,
       COUNT(t.id)::int AS task_count,
       COUNT(t.id) FILTER (WHERE t.completed)::int AS completed_task_count,
       COUNT(t.id) FILTER (WHERE NOT t.completed)::int AS pending_task_count
     FROM project_members pm
     JOIN projects p ON p.id=pm.project_id
     LEFT JOIN tasks t ON t.project_id=p.id
     WHERE pm.user_id=$1
     GROUP BY p.id, pm.role
     ORDER BY p.created_at DESC`,
    [user_id],
  );
  return result.rows;
}

async function getTasksByProjectForUser(project_id, user_id) {
  const result = await pool.query(
    `SELECT t.*,
       EXISTS (SELECT 1 FROM task_assignees ta
               WHERE ta.task_id=t.id AND ta.user_id=$2) AS is_assignee
     FROM tasks t WHERE t.project_id=$1 ORDER BY t.created_at DESC`,
    [project_id, user_id],
  );
  return result.rows;
}

async function updateProject(id, new_project_name, new_description, new_status) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectsDatabase] updateProject");
  const result = await pool.query(
    "UPDATE projects SET project_name=COALESCE($2,project_name),description=COALESCE($3,description),status=COALESCE($4,status) WHERE id=$1 RETURNING *",
    [id, new_project_name, new_description, new_status],
  );
  return result.rows[0];
}

async function deleteProjectWithAudit(id, actor_user_id) {
  return withTransaction(async (client) => {
    const project = await client.query(
      "SELECT id FROM projects WHERE id=$1 FOR UPDATE",
      [id],
    );
    if (project.rowCount === 0) {
      return { error: "Project Not Exist" };
    }

    const membership = await client.query(
      "SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2 FOR UPDATE",
      [id, actor_user_id],
    );
    if (!membership.rows[0] || membership.rows[0].role !== "owner") {
      return { error: "Forbidden Only Owner Can Delete Project" };
    }

    const result = await client.query(
      "DELETE FROM projects WHERE id=$1 RETURNING *",
      [id],
    );
    if (!result.rows[0]) return { error: "Project Not Exist" };
    await securityDatabase.createAuditLog(
      actor_user_id,
      "project.delete",
      "project",
      id,
      {},
      client,
    );
    return { value: result.rows[0] };
  });
}

async function getProjectActivity(project_id, limit = 50) {
  const result = await pool.query(
    `SELECT a.*, u.email AS actor_email
     FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id
     WHERE a.target_type = 'project' AND a.target_id = $1
     ORDER BY a.created_at DESC LIMIT $2`,
    [project_id, limit],
  );
  return result.rows;
}

module.exports = {
  createProjectWithOwner,
  getOneProject,
  getProjectsCreatedByUser,
  getProjectsForUser,
  getTasksByProjectForUser,
  updateProject,
  deleteProjectWithAudit,
  getProjectActivity,
};