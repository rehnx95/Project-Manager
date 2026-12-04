const tasksDatabase = require("../repository/tasksDatabase");
const projectsDatabase = require("../repository/projectsDatabase");
const projectMembersDatabase = require("../repository/projectMembersDatabase");
const { canEditTask } = require("../utils/permissions");

async function completeTask(user_id, id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[taskService] completeTask");
  const task = await tasksDatabase.getOneTask(id);
  if (!task) return { success: false, error: "Task Not Exist" };

  const membership = await projectMembersDatabase.getMembership(
    task.project_id,
    user_id,
  );
  if (!canEditTask(user_id, task, membership, await tasksDatabase.isTaskAssignee(id, user_id))) {
    return { success: false, error: "Forbidden Not Member Of That Project" };
  }
  const result = await tasksDatabase.completeTask(id, !task.completed);
  return { success: true, value: result };
}

async function createTask(
  user_id,
  project_id,
  new_title,
  new_priority,
  new_due_date,
) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[taskService] createTask");
  const project = await projectsDatabase.getOneProject(project_id);
  if (!project) {
    return { success: false, error: "Project Not Exist" };
  }
  const membership = await projectMembersDatabase.getMembership(
    project_id,
    user_id,
  );
  if (!membership) {
    return { success: false, error: "Forbidden Not Member Of That Project" };
  }
  const new_task = {
    user_id,
    project_id,
    new_title,
    new_priority,
    new_due_date,
  };
  const result = await tasksDatabase.createTaskWithAssignee(new_task);
  if (result.error) {
    return { success: false, error: result.error };
  }
  return { success: true, value: result.value };
}

async function getTaskByUser(user_id, page = 1, limit = 10, filters = {}) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[taskService] getTaskByUser");
  const result = await tasksDatabase.getTaskByUser(user_id, page, limit, filters);
  const total = result.total;
  const total_pages = Math.ceil(total / limit);
  return {
    success: true,
    value: result.rows.map(({ member_role, is_assignee, ...task }) => {
      const canEdit = task.user_id === user_id || member_role === "owner" || is_assignee;
      return {
        ...task,
        permissions: {
          can_edit: canEdit,
          can_complete: canEdit,
          can_delete: member_role === "owner",
        },
      };
    }),
    total, page, total_pages,
  };
}

async function getOneTask(user_id, id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[taskService] getOneTask");
  const task = await tasksDatabase.getOneTask(id);
  if (!task) return { success: false, error: "Task Not Exist" };

  const membership = await projectMembersDatabase.getMembership(
    task.project_id,
    user_id,
  );
  if (!membership) {
    return { success: false, error: "Forbidden Not Member Of That Project" };
  }
  const isAssignee = await tasksDatabase.isTaskAssignee(id, user_id);
  return {
    success: true,
    value: {
      ...task,
      permissions: {
        can_edit: task.user_id === user_id || membership.role === "owner" || isAssignee,
        can_complete: task.user_id === user_id || membership.role === "owner" || isAssignee,
        can_delete: membership.role === "owner",
      },
    },
  };
}

async function updateTask(user_id, id, updates) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[taskService] updateTask");
  const task = await tasksDatabase.getOneTask(id);
  if (!task) return { success: false, error: "Task Not Exist" };

  const membership = await projectMembersDatabase.getMembership(
    task.project_id,
    user_id,
  );
  if (!canEditTask(user_id, task, membership, await tasksDatabase.isTaskAssignee(id, user_id))) {
    return { success: false, error: "Forbidden Not Member Of That Project" };
  }

  const result = await tasksDatabase.updateTask(
    id,
    updates,
  );
  return { success: true, value: result };
}

async function assignTask(requesting_user_id, task_id, target_user_id) {
  const task = await tasksDatabase.getOneTask(task_id);
  if (!task) return { success: false, error: "Task Not Exist" };
  const owner = await projectMembersDatabase.getMembership(task.project_id, requesting_user_id);
  const target = await projectMembersDatabase.getMembership(task.project_id, target_user_id);
  if (!owner || owner.role !== "owner") {
    return { success: false, error: "Forbidden Only Owner Can Assign Task" };
  }
  if (!target) return { success: false, error: "User Not Member Of That Project" };
  const result = await tasksDatabase.assignTaskWithAudit(
    task_id,
    target_user_id,
    requesting_user_id,
  );
  if (result.error) {
    return { success: false, error: result.error };
  }
  return {
    success: true,
    value: result.value,
    created: result.created,
  };
}

async function unassignTask(requesting_user_id, task_id, target_user_id) {
  const task = await tasksDatabase.getOneTask(task_id);
  if (!task) return { success: false, error: "Task Not Exist" };
  const owner = await projectMembersDatabase.getMembership(task.project_id, requesting_user_id);
  if (!owner || owner.role !== "owner") {
    return { success: false, error: "Forbidden Only Owner Can Assign Task" };
  }
  const result = await tasksDatabase.unassignTaskWithAudit(
    task_id,
    target_user_id,
    requesting_user_id,
  );
  if (result.error) {
    return { success: false, error: result.error };
  }
  return { success: true, value: result };
}

async function getTaskAssignees(user_id, task_id) {
  const task = await tasksDatabase.getOneTask(task_id);
  if (!task) return { success: false, error: "Task Not Exist" };
  const membership = await projectMembersDatabase.getMembership(task.project_id, user_id);
  if (!membership) return { success: false, error: "Forbidden Not Member Of That Project" };
  return { success: true, value: await tasksDatabase.getTaskAssignees(task_id) };
}

async function deleteTask(user_id, id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[taskService] deleteTask");
  const task = await tasksDatabase.getOneTask(id);
  if (!task) return { success: false, error: "Task Not Exist" };
  const membership = await projectMembersDatabase.getMembership(
    task.project_id,
    user_id,
  );
  if (!membership || membership.role !== "owner") {
    return { success: false, error: "Forbidden Only Owner Can Delete Task" };
  }

  const result = await tasksDatabase.deleteTask(id);
  return { success: true, value: result };
}
module.exports = {
  createTask,
  getTaskByUser,
  getOneTask,
  updateTask,
  deleteTask,
  completeTask,
  assignTask,
  unassignTask,
  getTaskAssignees,
};