const database = require("../repository/database");

async function showDatabase(sqlQuery) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[databaseService] showDatabase",
  );
  const result = await database.showDatabase(sqlQuery);
  return {
    success: true,
    value: result,
  };
}

async function listDemoQueries() {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[databaseService] listDemoQueries",
  );
  const result = await database.listDemoQueries();
  return { success: true, value: result };
}

module.exports = {
  showDatabase,
  listDemoQueries,
};
