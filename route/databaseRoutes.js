const express = require("express");
const router = express.Router();
const asyncHandler = require("../utils/asyncHandler");

const databaseControllers = require("../controllers/databaseControllers");
const authenticateOwner = require("../middleware/authenticateOwner");

router.post(
  "/database",
  authenticateOwner,
  asyncHandler(databaseControllers.showDatabase),
);

router.get(
  "/database/queries",
  authenticateOwner,
  asyncHandler(databaseControllers.listDemoQueries),
);

module.exports = router;
