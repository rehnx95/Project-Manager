const test = require("node:test");
const assert = require("node:assert/strict");
const pool = require("../db");
const securityDatabase = require("../repository/securityDatabase");
const tasksDatabase = require("../repository/tasksDatabase");
const usersDatabase = require("../repository/usersDatabase");

test("task creation rolls back if adding its creator assignment fails", async () => {
  const originalConnect = pool.connect;
  const statements = [];
  const client = {
    async query(text) {
      statements.push(text);
      if (text.startsWith("SELECT id FROM projects")) {
        return { rowCount: 1, rows: [{ id: "project-1" }] };
      }
      if (text.startsWith("SELECT 1 FROM project_members")) {
        return { rowCount: 1, rows: [{ "?column?": 1 }] };
      }
      if (text.startsWith("INSERT INTO tasks")) {
        return { rowCount: 1, rows: [{ id: 21 }] };
      }
      if (text.startsWith("INSERT INTO task_assignees")) {
        throw new Error("assignment insert failed");
      }
      return { rows: [], rowCount: 0 };
    },
    release() {},
  };
  pool.connect = async () => client;

  try {
    await assert.rejects(
      tasksDatabase.createTaskWithAssignee({
        user_id: "user-1",
        project_id: "project-1",
        new_title: "Task",
        new_priority: "medium",
        new_due_date: null,
      }),
      /assignment insert failed/,
    );
    assert.equal(statements.includes("ROLLBACK"), true);
    assert.equal(statements.includes("COMMIT"), false);
  } finally {
    pool.connect = originalConnect;
  }
});

test("duplicate task assignment returns the existing row without a second audit", async () => {
  const originalConnect = pool.connect;
  const auditCalls = [];
  const client = {
    async query(text) {
      if (text.startsWith("SELECT project_id FROM tasks")) {
        return { rowCount: 1, rows: [{ project_id: "project-1" }] };
      }
      if (text.startsWith("SELECT id FROM projects")) {
        return { rowCount: 1, rows: [{ id: "project-1" }] };
      }
      if (text.startsWith("SELECT role FROM project_members")) {
        return { rowCount: 1, rows: [{ role: "owner" }] };
      }
      if (text.startsWith("SELECT 1 FROM project_members")) {
        return { rowCount: 1, rows: [{ "?column?": 1 }] };
      }
      if (text.startsWith("SELECT id FROM tasks")) {
        return { rowCount: 1, rows: [{ id: 21 }] };
      }
      if (text.startsWith("INSERT INTO task_assignees")) {
        return { rowCount: 0, rows: [] };
      }
      if (text.startsWith("SELECT * FROM task_assignees")) {
        return {
          rowCount: 1,
          rows: [{ task_id: 21, user_id: "user-2" }],
        };
      }
      if (text.startsWith("INSERT INTO audit_logs")) auditCalls.push(text);
      return { rows: [], rowCount: 0 };
    },
    release() {},
  };
  pool.connect = async () => client;

  try {
    const result = await tasksDatabase.assignTaskWithAudit(
      21,
      "user-2",
      "owner-1",
    );
    assert.deepEqual(result, {
      value: { task_id: 21, user_id: "user-2" },
      created: false,
    });
    assert.equal(auditCalls.length, 0);
  } finally {
    pool.connect = originalConnect;
  }
});

test("email updates roll back when audit logging fails", async () => {
  const originalConnect = pool.connect;
  const originalAudit = securityDatabase.createAuditLog;
  const statements = [];
  const client = {
    async query(text) {
      statements.push(text);
      if (text.startsWith("UPDATE users")) {
        return {
          rowCount: 1,
          rows: [{ id: "user-1", email: "new@example.com", role: "user" }],
        };
      }
      return { rows: [], rowCount: 0 };
    },
    release() {},
  };
  pool.connect = async () => client;
  securityDatabase.createAuditLog = async () => {
    throw new Error("audit insert failed");
  };

  try {
    await assert.rejects(
      usersDatabase.updateEmailWithAudit(
        "user-1",
        "new@example.com",
        "user-1",
        "user.email.update",
        {},
      ),
      /audit insert failed/,
    );
    assert.equal(statements.includes("ROLLBACK"), true);
    assert.equal(statements.includes("COMMIT"), false);
  } finally {
    pool.connect = originalConnect;
    securityDatabase.createAuditLog = originalAudit;
  }
});
