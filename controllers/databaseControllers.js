const databaseService = require("../services/databaseService");
const { z } = require("zod");
const { sendValidationError } = require("../utils/controllerValidation");

const sqlQuery_schema = z.object({
  sqlQuery: z.string().min(1, "Enter SQL query"),
});

function handleDatabaseError(res, error) {
  const code = error.code || "";
  const isClientQueryError =
    /^(22|23|42)/.test(code) || code === "57014";
  const status = code === "57014" ? 408 : isClientQueryError ? 400 : 500;
  console.error(
    new Date().toLocaleTimeString("en-GB"),
    "[databaseControllers] database console query failed",
    error.message,
  );
  return res.status(status).json({
    success: false,
    error: error.message || "Database query failed",
  });
}

async function showDatabase(req, res) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[databaseControllers] showDatabase",
  );
  const result = sqlQuery_schema.safeParse(req.body);
  if (!result.success) return sendValidationError(res, result);
  const { sqlQuery } = result.data;
  let outcome;
  try {
    outcome = await databaseService.showDatabase(sqlQuery);
  } catch (error) {
    return handleDatabaseError(res, error);
  }
  if (outcome.success === false) {
    return res.status(400).json({ success: false, error: outcome.error });
  }
  return res.status(200).json({ success: true, data: outcome.value });
}

async function listDemoQueries(req, res) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[databaseControllers] listDemoQueries",
  );
  let outcome;
  try {
    outcome = await databaseService.listDemoQueries();
  } catch (error) {
    return handleDatabaseError(res, error);
  }
  return res.status(200).json({ success: true, data: outcome.value });
}

module.exports = {
  showDatabase,
  listDemoQueries,
};
