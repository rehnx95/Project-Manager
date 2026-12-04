const express = require("express");
const router = express.Router();

const userControllers = require("../controllers/userControllers");
const commentControllers = require("../controllers/commentControllers");
const dashboardControllers = require("../controllers/dashboardControllers");
const authenticateToken = require("../middleware/authenticateToken");
const authenticateRole = require("../middleware/authenticateRole");
const { authRateLimit } = require("../middleware/rateLimits");
const asyncHandler = require("../utils/asyncHandler");

router.post(
  "/users/signup",
  authRateLimit,
  asyncHandler(userControllers.signup),
);
router.post(
  "/users/login",
  authRateLimit,
  asyncHandler(userControllers.login),
);
router.post(
  "/users/logout",
  authenticateToken,
  asyncHandler(userControllers.logout),
);
router.get(
  "/dashboard/summary",
  authenticateToken,
  asyncHandler(dashboardControllers.getDashboardSummary),
);

router.post(
  "/users/profile",
  authenticateToken,
  asyncHandler(userControllers.createProfile),
);
router.patch(
  "/users/profile",
  authenticateToken,
  asyncHandler(userControllers.updateProfile),
);
router.get(
  "/users/profile",
  authenticateToken,
  asyncHandler(userControllers.getProfile),
);

router.get(
  "/users/comments",
  authenticateToken,
  asyncHandler(commentControllers.getCommentByUser),
);
router.delete(
  "/users/comments/:comment_id",
  authenticateToken,
  asyncHandler(commentControllers.deleteCommentById),
);

router.delete(
  "/users",
  authenticateToken,
  asyncHandler(userControllers.deleteUser),
);

router.patch(
  "/users",
  authenticateToken,
  asyncHandler(userControllers.selfUpdateEmail),
);

router.patch(
  "/users/:target_id",
  authenticateToken,
  authenticateRole("admin"),
  asyncHandler(userControllers.updateOtherEmail),
);
router.get(
  "/users",
  authenticateToken,
  authenticateRole("admin"),
  asyncHandler(userControllers.getAllUsers),
);
router.get(
  "/users/:target_id",
  authenticateToken,
  authenticateRole("admin"),
  asyncHandler(userControllers.getUserById),
);

module.exports = router;
