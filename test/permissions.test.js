const test = require("node:test");
const assert = require("node:assert/strict");
const {
  canEditTask,
  isProjectOwner,
  canModifyAnotherAdmin,
} = require("../utils/permissions");

test("task creators, owners, and assignees can edit tasks", () => {
  const task = { user_id: "creator" };
  assert.equal(canEditTask("creator", task, { role: "member" }, false), true);
  assert.equal(canEditTask("owner", task, { role: "owner" }, false), true);
  assert.equal(canEditTask("assignee", task, { role: "member" }, true), true);
  assert.equal(canEditTask("member", task, { role: "member" }, false), false);
});

test("only owners can manage project membership", () => {
  assert.equal(isProjectOwner({ role: "owner" }), true);
  assert.equal(isProjectOwner({ role: "member" }), false);
});

test("admin cannot modify another admin", () => {
  assert.equal(
    canModifyAnotherAdmin(
      { id: "admin-1", role: "admin" },
      { id: "user-1", role: "user" },
    ),
    true,
  );
  assert.equal(
    canModifyAnotherAdmin(
      { id: "admin-1", role: "admin" },
      { id: "admin-2", role: "admin" },
    ),
    false,
  );
  assert.equal(
    canModifyAnotherAdmin(
      { id: "admin-1", role: "admin" },
      { id: "admin-1", role: "admin" },
    ),
    true,
  );
  assert.equal(canModifyAnotherAdmin({ role: "admin" }, { role: "admin" }), false);
  assert.equal(
    canModifyAnotherAdmin({ id: "user-1", role: "user" }, { id: "user-2", role: "user" }),
    false,
  );
});
