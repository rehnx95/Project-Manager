const pool = require("../db");

async function showDatabase(sqlQuery) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[showDatabase] showDatabase",
  );
  const result = await pool.query({
    text: sqlQuery,
    statement_timeout: 5000,
  });
  const results = Array.isArray(result) ? result : [result];
  const formattedResults = results.map((item) => ({
    rows: item.rows || [],
    rowCount: item.rowCount,
    command: item.command,
  }));
  return formattedResults.length === 1
    ? formattedResults[0]
    : { results: formattedResults };
}

async function listDemoQueries() {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[showDatabase] listDemoQueries",
  );
  const result = await pool.query("SELECT * FROM queries ORDER BY id ASC");
  return result.rows;
}

module.exports = {
  showDatabase,
  listDemoQueries,
};
