const pool = require("../db");
const securityDatabase = require("./securityDatabase");
const { withTransaction } = require("./transaction");

async function createTask(new_task, client = pool) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[tasksDatabase] createTask");
  const result = await client.query(
    "INSERT INTO tasks (user_id,project_id,title,priority,due_date) VALUES ($1,$2,$3,$4,$5) RETURNING *",
    [new_task.user_id, new_task.project_id, new_task.new_title, new_task.new_priority, new_task.new_due_date],
  );
  return result.rows[0];
}

async function assignTask(task_id, user_id, client = pool) {
  const result = await client.query(
    "INSERT INTO task_assignees (task_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING *",
    [task_id, user_id],
  );
  return result.rows[0];
}

async function unassignTask(task_id, user_id, client = pool) {
  const result = await client.query(
    "DELETE FROM task_assignees WHERE task_id=$1 AND user_id=$2 RETURNING *",
    [task_id, user_id],
  );
  return result.rows[0];
}

async function createTaskWithAssignee(new_task) {
  return withTransaction(async (client) => {
    const project = await client.query(
      "SELECT id FROM projects WHERE id=$1 FOR UPDATE",
      [new_task.project_id],
    );
    if (project.rowCount === 0) return { error: "Project Not Exist" };
    const membership = await client.query(
      "SELECT 1 FROM project_members WHERE project_id=$1 AND user_id=$2 FOR UPDATE",
      [new_task.project_id, new_task.user_id],
    );
    if (membership.rowCount === 0) {
      return { error: "Forbidden Not Member Of That Project" };
    }
    const task = await createTask(new_task, client);
    const assignment = await assignTask(task.id, new_task.user_id, client);
    if (!assignment) {
      throw new Error("Task creator assignment was not created");
    }
    return { value: task };
  });
}

async function lockAssignmentContext(
  client,
  task_id,
  actor_user_id,
  target_user_id,
) {
  const taskInfo = await client.query(
    "SELECT project_id FROM tasks WHERE id=$1",
    [task_id],
  );
  if (taskInfo.rowCount === 0) return { error: "Task Not Exist" };

  const project = await client.query(
    "SELECT id FROM projects WHERE id=$1 FOR UPDATE",
    [taskInfo.rows[0].project_id],
  );
  if (project.rowCount === 0) return { error: "Task Not Exist" };

  const requester = await client.query(
    "SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2 FOR UPDATE",
    [taskInfo.rows[0].project_id, actor_user_id],
  );
  if (!requester.rows[0] || requester.rows[0].role !== "owner") {
    return { error: "Forbidden Only Owner Can Assign Task" };
  }

  const target = await client.query(
    "SELECT 1 FROM project_members WHERE project_id=$1 AND user_id=$2 FOR UPDATE",
    [taskInfo.rows[0].project_id, target_user_id],
  );
  if (target.rowCount === 0) {
    return { error: "User Not Member Of That Project" };
  }

  const task = await client.query(
    "SELECT id FROM tasks WHERE id=$1 FOR UPDATE",
    [task_id],
  );
  if (task.rowCount === 0) return { error: "Task Not Exist" };
  return { project_id: taskInfo.rows[0].project_id };
}

async function assignTaskWithAudit(task_id, user_id, actor_user_id) {
  return withTransaction(async (client) => {
    const context = await lockAssignmentContext(
      client,
      task_id,
      actor_user_id,
      user_id,
    );
    if (context.error) return context;
    const assignment = await assignTask(task_id, user_id, client);
    const created = Boolean(assignment);
    const value = assignment || (await client.query(
      "SELECT * FROM task_assignees WHERE task_id=$1 AND user_id=$2",
      [task_id, user_id],
    )).rows[0];
    if (!value) {
      throw new Error("Task assignment was not found after insert");
    }
    if (created) {
      await securityDatabase.createAuditLog(
        actor_user_id,
        "task.assign",
        "task",
        String(task_id),
        { user_id },
        client,
      );
    }
    return { value, created };
  });
}

async function unassignTaskWithAudit(task_id, user_id, actor_user_id) {
  return withTransaction(async (client) => {
    const context = await lockAssignmentContext(
      client,
      task_id,
      actor_user_id,
      user_id,
    );
    if (context.error) return context;
    const assignment = await unassignTask(task_id, user_id, client);
    if (assignment) {
      await securityDatabase.createAuditLog(
        actor_user_id,
        "task.unassign",
        "task",
        String(task_id),
        { user_id },
        client,
      );
    }
    return assignment;
  });
}

async function getTaskAssignees(task_id) {
  const result = await pool.query(
    "SELECT u.id, u.email FROM task_assignees ta JOIN users u ON u.id=ta.user_id WHERE ta.task_id=$1",
    [task_id],
  );
  return result.rows;
}

async function isTaskAssignee(task_id, user_id) {
  const result = await pool.query(
    "SELECT 1 FROM task_assignees WHERE task_id=$1 AND user_id=$2",
    [task_id, user_id],
  );
  return result.rowCount > 0;
}

async function getOneTask(id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[tasksDatabase] getOneTask");
  const result = await pool.query("SELECT * FROM tasks WHERE id=$1", [id]);
  return result.rows[0];
}

async function getTaskByUser(user_id, page, limit, filters = {}) {
  const sortColumns = {
    created_at: "t.created_at",
    updated_at: "t.updated_at",
    due_date: "t.due_date",
    title: "t.title",
    priority: "t.priority",
  };
  const conditions = ["pm.user_id=$1"];
  const values = [user_id];
  if (filters.search) {
    values.push(String(filters.search));
    conditions.push(`STRPOS(LOWER(t.title), LOWER($${values.length})) > 0`);
  }
  if (filters.priority) {
    values.push(filters.priority);
    conditions.push(`t.priority=$${values.length}`);
  }
  if (filters.completed !== undefined) {
    values.push(filters.completed === "true" || filters.completed === true);
    conditions.push(`t.completed=$${values.length}`);
  }
  const where = conditions.join(" AND ");
  const count = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM tasks t JOIN project_members pm ON pm.project_id=t.project_id
     WHERE ${where}`,
    values,
  );
  const pageValues = [...values, limit, (page - 1) * limit];
  const sort = sortColumns[filters.sort] || sortColumns.created_at;
  const order = filters.order === "asc" ? "ASC" : "DESC";
  const result = await pool.query(
    `SELECT t.*, pm.role AS member_role,
       EXISTS (SELECT 1 FROM task_assignees ta
               WHERE ta.task_id=t.id AND ta.user_id=$1) AS is_assignee
     FROM tasks t JOIN project_members pm ON pm.project_id=t.project_id
     WHERE ${where}
     ORDER BY ${sort} ${order}${filters.sort === "due_date" || !filters.sort ? " NULLS LAST" : ""}, t.id DESC
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    pageValues,
  );
  return { rows: result.rows, total: count.rows[0].total };
}

async function updateTask(id, updates) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[tasksDatabase] updateTask");
  const result = await pool.query(
    `UPDATE tasks
     SET title=COALESCE($2,title),
         priority=COALESCE($3,priority),
         due_date=CASE WHEN $5 THEN $4 ELSE due_date END
     WHERE id=$1 RETURNING *`,
    [
      id,
      updates.title ?? null,
      updates.priority ?? null,
      updates.due_date ?? null,
      Object.prototype.hasOwnProperty.call(updates, "due_date"),
    ],
  );
  return result.rows[0];
}

async function completeTask(id, completed_value) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[tasksDatabase] completeTask");
  const result = await pool.query(
    "UPDATE tasks SET completed=$2 WHERE id=$1 RETURNING *",
    [id, completed_value],
  );
  return result.rows[0];
}

async function deleteTask(id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[tasksDatabase] deleteTask");
  const result = await pool.query("DELETE FROM tasks WHERE id=$1 returning *", [
    id,
  ]);

  return result.rows[0];
}

module.exports = {
  createTaskWithAssignee,
  getOneTask,
  getTaskByUser,
  updateTask,
  deleteTask,
  completeTask,
  assignTaskWithAudit,
  unassignTaskWithAudit,
  getTaskAssignees,
  isTaskAssignee,
};