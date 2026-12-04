const dashboardDatabase = require("../repository/dashboardDatabase");

async function getDashboardSummary(user_id) {
  const value = await dashboardDatabase.getDashboardSummary(user_id);
  return { success: true, value };
}

module.exports = { getDashboardSummary };
