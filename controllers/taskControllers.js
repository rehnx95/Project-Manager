const taskService = require("../services/taskService");
const { z } = require("zod");
const {
  parsePathParam,
  sendValidationError,
  sendValidationFailure,
} = require("../utils/controllerValidation");

const task_schema = z.object({
  title: z.string().min(1, "Title is required"),
  priority: z.enum(["low", "medium", "high"], {
    message: "Priority must be low, medium, or high",
  }),
  due_date: z.union([z.iso.date(), z.iso.datetime()], {
    message: "Please provide a valid date",
  }).nullable(),
});
const task_update_schema = task_schema.partial().refine(
  (task) => Object.keys(task).length > 0,
  "Provide at least one task field to update",
);

const id_schema = z.coerce.number().int().positive();
const uuid_schema = z.uuid();

function handleServiceError(res, error) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[taskControllers] handleServiceError",
  );
  if (
    error === "Forbidden Not Member Of That Project" ||
    error === "Forbidden Only Owner Can Delete Task" ||
    error === "Forbidden Only Owner Can Assign Task"
  ) {
    return res.status(403).json({ success: false, error });
  }
  if (error === "Project Not Exist" || error === "Task Not Exist") {
    return res.status(404).json({ success: false, error });
  }
  if (error === "User Not Member Of That Project") {
    return res.status(403).json({ success: false, error });
  }

  return res.status(400).json({ success: false, error });
}

async function createTask(req, res) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[taskControllers] createTask",
  );
  const project_id = parsePathParam(req, res, "project_id", uuid_schema);
  if (project_id === null) return;

  const result = task_schema.safeParse(req.body);

  if (!result.success) return sendValidationError(res, result);
  const { title, priority, due_date } = result.data;

  const outcome = await taskService.createTask(
    req.user.id,
    project_id,
    title,
    priority,
    due_date,
  );

  if (outcome.success === false) {
    return handleServiceError(res, outcome.error);
  }

  res.status(201).json({
    success: true,
    data: outcome.value,
  });
}

async function getTaskByUser(req, res) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[taskControllers] getTaskByUser",
  );
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);
  const paginationErrors = [];
  if (!Number.isInteger(page) || page < 1) {
    paginationErrors.push({
      path: ["page"],
      message: "page must be an integer >= 1",
    });
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    paginationErrors.push({
      path: ["limit"],
      message: "limit must be an integer between 1 and 100",
    });
  }
  if (paginationErrors.length) return sendValidationFailure(res, paginationErrors);

  const completed = req.query.completed === undefined ? undefined : req.query.completed;
  if (completed !== undefined && !["true", "false"].includes(String(completed))) {
    return sendValidationFailure(res, [
      { path: ["completed"], message: "completed must be true or false" },
    ]);
  }
  const priority = req.query.priority;
  if (priority !== undefined && !["low", "medium", "high"].includes(priority)) {
    return sendValidationFailure(res, [
      { path: ["priority"], message: "priority must be low, medium, or high" },
    ]);
  }
  const sort = req.query.sort;
  if (sort !== undefined && !["created_at", "updated_at", "due_date", "title", "priority"].includes(sort)) {
    return sendValidationFailure(res, [
      { path: ["sort"], message: "Invalid sort field" },
    ]);
  }
  const order = req.query.order;
  if (order !== undefined && !["asc", "desc"].includes(order)) {
    return sendValidationFailure(res, [
      { path: ["order"], message: "order must be asc or desc" },
    ]);
  }
  const outcome = await taskService.getTaskByUser(req.user.id, page, limit, {
    search: req.query.search, priority, completed, sort, order,
  });

  res.status(200).json({
    success: true,
    data: {
      items: outcome.value,
      pagination: {
        total: outcome.total,
        page: outcome.page,
        total_pages: outcome.total_pages,
      },
    },
  });
}

async function getOneTask(req, res) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[taskControllers] getOneTask",
  );
  const task_id = parsePathParam(req, res, "task_id", id_schema);
  if (task_id === null) return;

  const outcome = await taskService.getOneTask(req.user.id, task_id);

  if (outcome.success === false) {
    return handleServiceError(res, outcome.error);
  }
  res.status(200).json({ success: true, data: outcome.value });
}

async function updateTask(req, res) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[taskControllers] updateTask",
  );
  const task_id = parsePathParam(req, res, "task_id", id_schema);
  if (task_id === null) return;

  const result = task_update_schema.safeParse(req.body);
  if (!result.success) return sendValidationError(res, result);

  const outcome = await taskService.updateTask(req.user.id, task_id, result.data);

  if (outcome.success === false) {
    return handleServiceError(res, outcome.error);
  }

  res.status(200).json({ success: true, data: outcome.value });
}

async function deleteTask(req, res) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[taskControllers] deleteTask",
  );
  const task_id = parsePathParam(req, res, "task_id", id_schema);
  if (task_id === null) return;

  const outcome = await taskService.deleteTask(req.user.id, task_id);

  if (outcome.success === false) {
    return handleServiceError(res, outcome.error);
  }

  res.status(204).send();
}

async function completeTask(req, res) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[taskControllers] completeTask",
  );
  const task_id = parsePathParam(req, res, "task_id", id_schema);
  if (task_id === null) return;

  const outcome = await taskService.completeTask(req.user.id, task_id);

  if (outcome.success === false) {
    return handleServiceError(res, outcome.error);
  }
  res.status(200).json({ success: true, data: outcome.value });
}

async function assignTask(req, res) {
  const task_id = parsePathParam(req, res, "task_id", id_schema);
  if (task_id === null) return;
  const target_user_id = parsePathParam(
    req,
    res,
    "target_user_id",
    uuid_schema,
  );
  if (target_user_id === null) return;
  const outcome = await taskService.assignTask(
    req.user.id,
    task_id,
    target_user_id,
  );
  if (outcome.success === false) return handleServiceError(res, outcome.error);
  return res
    .status(outcome.created ? 201 : 200)
    .json({ success: true, data: outcome.value });
}

async function unassignTask(req, res) {
  const task_id = parsePathParam(req, res, "task_id", id_schema);
  if (task_id === null) return;
  const target_user_id = parsePathParam(
    req,
    res,
    "target_user_id",
    uuid_schema,
  );
  if (target_user_id === null) return;
  const outcome = await taskService.unassignTask(
    req.user.id,
    task_id,
    target_user_id,
  );
  if (outcome.success === false) return handleServiceError(res, outcome.error);
  return res.status(204).send();
}

async function getTaskAssignees(req, res) {
  const task_id = parsePathParam(req, res, "task_id", id_schema);
  if (task_id === null) return;
  const outcome = await taskService.getTaskAssignees(req.user.id, task_id);
  if (outcome.success === false) return handleServiceError(res, outcome.error);
  return res.status(200).json({ success: true, data: outcome.value });
}

module.exports = {
  createTask,
  getTaskByUser,
  getOneTask,
  deleteTask,
  updateTask,
  completeTask,
  assignTask,
  unassignTask,
  getTaskAssignees,
};
