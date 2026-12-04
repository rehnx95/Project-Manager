const test = require("node:test");
const assert = require("node:assert/strict");
const { apiResponse } = require("../utils/apiResponse");
const userService = require("../services/userService");
const userControllers = require("../controllers/userControllers");
const taskService = require("../services/taskService");
const taskControllers = require("../controllers/taskControllers");

function createResponse(statusCode) {
  return {
    statusCode,
    body: null,
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("API responses preserve the canonical success envelope", () => {
  const res = createResponse(200);
  apiResponse({}, res, () => {});

  const body = { success: true, data: { id: 1 } };
  res.json(body);

  assert.deepEqual(res.body, body);
  assert.equal(Object.hasOwn(res.body, "value"), false);
});

test("API failures use one structured error shape and preserve details", () => {
  const res = createResponse(400);
  apiResponse({}, res, () => {});

  res.json({
    success: false,
    error: {
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      details: [{ path: ["email"], message: "Invalid email" }],
    },
  });

  assert.deepEqual(res.body, {
    success: false,
    error: {
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      details: [{ path: ["email"], message: "Invalid email" }],
    },
  });
});

test("API failures normalize legacy string errors using the HTTP status", () => {
  const res = createResponse(404);
  apiResponse({}, res, () => {});

  res.json({ success: false, error: "Not found" });

  assert.deepEqual(res.body, {
    success: false,
    error: { code: "NOT_FOUND", message: "Not found" },
  });
});

test("login returns the token only inside the canonical data payload", async () => {
  const previousLogin = userService.login;
  userService.login = async () => ({ success: true, value: "test-token" });
  const res = {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  try {
    await userControllers.login(
      { body: { email: "test@example.com", password: "secret123" } },
      res,
    );
  } finally {
    userService.login = previousLogin;
  }

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    success: true,
    data: { token: "test-token" },
  });
});

test("paginated task responses keep items and metadata inside data", async () => {
  const previousGetTaskByUser = taskService.getTaskByUser;
  taskService.getTaskByUser = async () => ({
    success: true,
    value: [{ id: 1 }],
    total: 1,
    page: 1,
    total_pages: 1,
  });
  const res = {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  try {
    await taskControllers.getTaskByUser(
      { query: {}, user: { id: "user-1" } },
      res,
    );
  } finally {
    taskService.getTaskByUser = previousGetTaskByUser;
  }

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    success: true,
    data: {
      items: [{ id: 1 }],
      pagination: { total: 1, page: 1, total_pages: 1 },
    },
  });
});
