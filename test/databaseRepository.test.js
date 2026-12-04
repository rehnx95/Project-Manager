const test = require("node:test");
const assert = require("node:assert/strict");
const pool = require("../db");
const database = require("../repository/database");
const databaseService = require("../services/databaseService");

test("SQL repository preserves per-statement results for multi-query tests", async () => {
  const originalQuery = pool.query;
  const statements = [
    { rows: [{ id: 1 }], rowCount: 1, command: "SELECT" },
    { rows: [], rowCount: null, command: "CREATE TABLE" },
  ];
  pool.query = async (query) => {
    assert.equal(query.text, "SELECT 1; CREATE TABLE test_table (id int)");
    assert.equal(query.statement_timeout, 5000);
    return statements;
  };

  try {
    const result = await database.showDatabase(
      "SELECT 1; CREATE TABLE test_table (id int)",
    );
    assert.deepEqual(result, { results: statements });
  } finally {
    pool.query = originalQuery;
  }
});

test("SQL repository keeps the existing result shape for one statement", async () => {
  const originalQuery = pool.query;
  const statement = {
    rows: [{ id: 1 }],
    rowCount: 1,
    command: "SELECT",
  };
  pool.query = async () => statement;

  try {
    assert.deepEqual(await database.showDatabase("SELECT 1"), statement);
  } finally {
    pool.query = originalQuery;
  }
});

test("saved SQL queries are returned in a stable order", async () => {
  const originalQuery = pool.query;
  const rows = [{ id: 1 }, { id: 2 }];
  pool.query = async (query) => {
    assert.equal(query, "SELECT * FROM queries ORDER BY id ASC");
    return { rows };
  };

  try {
    assert.deepEqual(await database.listDemoQueries(), rows);
  } finally {
    pool.query = originalQuery;
  }
});

test("an empty saved-query list is still a successful collection", async () => {
  const originalListDemoQueries = database.listDemoQueries;
  database.listDemoQueries = async () => [];

  try {
    assert.deepEqual(await databaseService.listDemoQueries(), {
      success: true,
      value: [],
    });
  } finally {
    database.listDemoQueries = originalListDemoQueries;
  }
});
