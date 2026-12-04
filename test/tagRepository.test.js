const test = require("node:test");
const assert = require("node:assert/strict");
const pool = require("../db");
const tagsDatabase = require("../repository/tagsDatabase");

test("duplicate task tag insertion returns the existing link", async () => {
  const originalQuery = pool.query;
  const existingLink = { task_id: 7, tags_id: 4 };
  let queryCount = 0;
  pool.query = async (query, values) => {
    queryCount += 1;
    if (query.startsWith("INSERT")) {
      assert.deepEqual(values, [7, 4]);
      return { rows: [] };
    }
    assert.equal(
      query,
      "SELECT * FROM tasks_tags WHERE task_id=$1 AND tags_id=$2",
    );
    assert.deepEqual(values, [7, 4]);
    return { rows: [existingLink] };
  };

  try {
    assert.deepEqual(await tagsDatabase.addTagToTask(7, 4), {
      value: existingLink,
      created: false,
    });
    assert.equal(queryCount, 2);
  } finally {
    pool.query = originalQuery;
  }
});
