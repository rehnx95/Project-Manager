const express = require("express");
const router = express.Router();

router.use(require("./noteRoutes"));
router.use(require("./userRoutes"));
router.use(require("./ownerAccessRoutes"));
router.use(require("./projectRoutes"));
router.use(require("./projectMemberRoutes"));
router.use(require("./taskRoutes"));
router.use(require("./tagRoutes"));
router.use(require("./commentRoutes"));
router.use(require("./databaseRoutes"));

module.exports = router;
