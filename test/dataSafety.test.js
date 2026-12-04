const test = require("node:test");
const assert = require("node:assert/strict");
const pool = require("../db");
const tasksDatabase = require("../repository/tasksDatabase");
const usersDatabase = require("../repository/usersDatabase");

test("task update preserves an explicit null due date", async () => {
  const originalQuery = pool.query;
  let call;
  pool.query = async (text, values) => {
    call = { text, values };
    return { rows: [{ id: 12, due_date: null }] };
  };

  try {
    await tasksDatabase.updateTask(12, { due_date: null });
    assert.match(call.text, /due_date=CASE WHEN \$5 THEN \$4 ELSE due_date END/);
    assert.deepEqual(call.values, [12, null, null, null, true]);
  } finally {
    pool.query = originalQuery;
  }
});

test("task list applies filtering and pagination in SQL", async () => {
  const originalQuery = pool.query;
  const calls = [];
  pool.query = async (text, values) => {
    calls.push({ text, values });
    return calls.length === 1
      ? { rows: [{ total: 14 }] }
      : { rows: [{ id: 7, member_role: "member", is_assignee: false }] };
  };

  try {
    const result = await tasksDatabase.getTaskByUser("user-1", 2, 5, {
      search: "design",
      priority: "high",
      completed: "false",
      sort: "title",
      order: "asc",
    });
    assert.equal(result.total, 14);
    assert.match(calls[0].text, /STRPOS\(LOWER\(t\.title\), LOWER\(\$2\)\) > 0/);
    assert.match(calls[1].text, /ORDER BY t\.title ASC, t\.id DESC\s+LIMIT \$5 OFFSET \$6/);
    assert.deepEqual(calls[1].values, ["user-1", "design", "high", false, 5, 5]);
  } finally {
    pool.query = originalQuery;
  }
});

test("account deletion is refused before deleting shared work", async () => {
  const originalConnect = pool.connect;
  const calls = [];
  const client = {
    async query(text) {
      calls.push(text);
      if (text.startsWith("SELECT id FROM users")) {
        return { rowCount: 1, rows: [{ id: "user-1" }] };
      }
      if (text.includes("AS owns_projects")) {
        return {
          rows: [{
            owns_projects: false,
            memberships: true,
            created_tasks: false,
            assignments: false,
            comments: false,
          }],
        };
      }
      return { rows: [], rowCount: 0 };
    },
    release() {},
  };
  pool.connect = async () => client;

  try {
    const result = await usersDatabase.deleteUser("user-1");
    assert.match(result.error, /leave all project memberships/);
    assert.equal(calls.includes("DELETE FROM users WHERE id=$1 RETURNING id,email"), false);
    assert.equal(calls.includes("COMMIT"), true);
  } finally {
    pool.connect = originalConnect;
  }
});
