const dashboardService = require("../services/dashboardService");

async function getDashboardSummary(req, res) {
  const outcome = await dashboardService.getDashboardSummary(req.user.id);
  return res.status(200).json({ success: true, data: outcome.value });
}

module.exports = { getDashboardSummary };
