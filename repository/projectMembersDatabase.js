const pool = require("../db");
const securityDatabase = require("./securityDatabase");
const { withTransaction } = require("./transaction");

async function getMembership(project_id, user_id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectMembersDatabase] getMembership");
  const result = await pool.query(
    "SELECT * FROM project_members WHERE project_id=$1 AND user_id=$2",
    [project_id, user_id],
  );
  return result.rows[0];
}

async function addMemberToProject(project_id, user_id, new_role, client = pool) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectMembersDatabase] addMemberToProject");
  const result = await client.query(
    "INSERT INTO project_members (project_id, user_id, role) VALUES ($1, $2, $3) RETURNING *",
    [project_id, user_id, new_role],
  );
  return result.rows[0];
}

async function getAllMembersOfProject(project_id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectMembersDatabase] getAllMembersOfProject");
  const result = await pool.query(
    `SELECT pm.*, u.email, p.name, p.username
     FROM project_members pm
     JOIN users u ON u.id = pm.user_id
     LEFT JOIN profiles p ON p.user_id = u.id
     WHERE pm.project_id = $1
     ORDER BY u.email`,
    [project_id],
  );
  return result.rows;
}

async function addMemberWithAudit(
  project_id,
  user_id,
  new_role,
  actor_user_id,
) {
  return withTransaction(async (client) => {
    const project = await client.query(
      "SELECT id FROM projects WHERE id=$1 FOR UPDATE",
      [project_id],
    );
    if (project.rowCount === 0) return { error: "Project Not Exist" };
    const requester = await client.query(
      "SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2 FOR UPDATE",
      [project_id, actor_user_id],
    );
    if (!requester.rows[0] || requester.rows[0].role !== "owner") {
      return {
        error: "Forbidden Only Owner Can Add Member To That Project",
      };
    }
    const user = await client.query("SELECT id FROM users WHERE id=$1", [
      user_id,
    ]);
    if (user.rowCount === 0) return { error: "User Not Exist" };
    const member = await addMemberToProject(
      project_id,
      user_id,
      new_role,
      client,
    );
    await securityDatabase.createAuditLog(
      actor_user_id,
      "project.member.add",
      "project",
      project_id,
      { user_id, role: new_role },
      client,
    );
    return { value: member };
  });
}

async function removeMemberWithOwnerProtection(
  project_id,
  target_user_id,
  actor_user_id,
  action,
  metadata = {},
) {
  return withTransaction(async (client) => {
    const project = await client.query(
      "SELECT id FROM projects WHERE id=$1 FOR UPDATE",
      [project_id],
    );
    if (project.rowCount === 0) return { error: "Project Not Exist" };
    if (action === "project.member.leave" && actor_user_id !== target_user_id) {
      return { error: "Forbidden Not Member Of That Project" };
    }
    if (action !== "project.member.leave") {
      const requester = await client.query(
        "SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2 FOR UPDATE",
        [project_id, actor_user_id],
      );
      if (!requester.rows[0] || requester.rows[0].role !== "owner") {
        return {
          error: "Forbidden Only Owner Can Remove Member From Project",
        };
      }
    }
    const target = await client.query(
      "SELECT * FROM project_members WHERE project_id=$1 AND user_id=$2 FOR UPDATE",
      [project_id, target_user_id],
    );
    if (target.rowCount === 0) {
      return { error: "Forbidden Not Member Of That Project" };
    }
    if (target.rows[0].role === "owner") {
      const owners = await client.query(
        "SELECT COUNT(*)::int AS count FROM project_members WHERE project_id=$1 AND role='owner'",
        [project_id],
      );
      if (owners.rows[0].count <= 1) {
        return { error: "Forbidden Cannot Change The Role Of The Last Owner" };
      }
    }
    const result = await client.query(
      "DELETE FROM project_members WHERE project_id=$1 AND user_id=$2 RETURNING *",
      [project_id, target_user_id],
    );
    await securityDatabase.createAuditLog(
      actor_user_id,
      action,
      "project",
      project_id,
      metadata,
      client,
    );
    return { value: result.rows[0] };
  });
}

async function changeMemberRoleWithOwnerProtection(
  project_id,
  target_user_id,
  new_role,
  actor_user_id,
) {
  return withTransaction(async (client) => {
    const project = await client.query(
      "SELECT id FROM projects WHERE id=$1 FOR UPDATE",
      [project_id],
    );
    if (project.rowCount === 0) return { error: "Project Not Exist" };
    const requester = await client.query(
      "SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2 FOR UPDATE",
      [project_id, actor_user_id],
    );
    if (!requester.rows[0] || requester.rows[0].role !== "owner") {
      return {
        error: "Forbidden Only Owner Can Change Role Of Member From Project",
      };
    }
    const target = await client.query(
      "SELECT * FROM project_members WHERE project_id=$1 AND user_id=$2 FOR UPDATE",
      [project_id, target_user_id],
    );
    if (target.rowCount === 0) {
      return { error: "Forbidden Not Member Of That Project" };
    }
    if (target.rows[0].role === "owner" && new_role !== "owner") {
      const owners = await client.query(
        "SELECT COUNT(*)::int AS count FROM project_members WHERE project_id=$1 AND role='owner'",
        [project_id],
      );
      if (owners.rows[0].count <= 1) {
        return { error: "Forbidden Cannot Change The Role Of The Last Owner" };
      }
    }
    if (target.rows[0].role === new_role) {
      return { value: target.rows[0] };
    }
    const result = await client.query(
      "UPDATE project_members SET role=$3 WHERE project_id=$1 AND user_id=$2 RETURNING *",
      [project_id, target_user_id, new_role],
    );
    await securityDatabase.createAuditLog(
      actor_user_id,
      "project.member.role_change",
      "project",
      project_id,
      { user_id: target_user_id, role: new_role },
      client,
    );
    return { value: result.rows[0] };
  });
}

module.exports = {
  addMemberToProject,
  addMemberWithAudit,
  getAllMembersOfProject,
  getMembership,
  removeMemberWithOwnerProtection,
  changeMemberRoleWithOwnerProtection,
};