const dashboardDatabase = require("../repository/dashboardDatabase");

async function getDashboardSummary(user_id) {
  return (await dashboardDatabase.getDashboardSummary(user_id)) || {
    project_count: 0, task_count: 0, completed_task_count: 0, pending_task_count: 0,
  };
}

module.exports = { getDashboardSummary };
