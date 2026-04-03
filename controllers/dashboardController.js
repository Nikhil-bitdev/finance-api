const dashboardService = require('../services/dashboardService');

/**
 * Dashboard Controller
 */

/**
 * GET /dashboard
 * Get user dashboard summary
 */
async function getUserDashboard(req, res, next) {
  try {
    const userId = req.user.userId;

    const dashboard = await dashboardService.getUserDashboard(userId);

    res.status(200).json({
      message: 'Dashboard data fetched successfully',
      dashboard,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /dashboard/system (admin only)
 * Get system-wide dashboard
 */
async function getSystemDashboard(req, res, next) {
  try {
    const dashboard = await dashboardService.getSystemDashboard();

    res.status(200).json({
      message: 'System dashboard fetched successfully',
      dashboard,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /dashboard/comparison
 * Get comparison data for a date range
 */
async function getComparisonData(req, res, next) {
  try {
    const userId = req.user.userId;
    const { type, start_date, end_date } = req.query;

    if (!type || !start_date || !end_date) {
      return res.status(400).json({
        error: 'Missing required query parameters: type, start_date, end_date',
      });
    }

    const data = await dashboardService.getComparisonData(userId, type, start_date, end_date);

    res.status(200).json({
      message: 'Comparison data fetched successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getUserDashboard,
  getSystemDashboard,
  getComparisonData,
};
