const express = require("express");
const router = express.Router();
const asyncHandler = require("../utils/asyncHandler");

const databaseControllers = require("../controllers/databaseControllers");
const localSqlConsoleOnly = require("../middleware/localSqlConsoleOnly");

router.post(
  "/database",
  localSqlConsoleOnly,
  asyncHandler(databaseControllers.showDatabase),
);

router.get(
  "/database/queries",
  localSqlConsoleOnly,
  asyncHandler(databaseControllers.listDemoQueries),
);

module.exports = router;
