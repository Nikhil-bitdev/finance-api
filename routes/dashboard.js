const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

/**
 * Middleware: Require authentication for all routes
 */
router.use(authenticate);

/**
 * GET /dashboard/summary
 * Get financial summary for dashboard
 * Allowed: viewer, analyst, admin
 */
router.get('/summary', dashboardController.getUserDashboard);

/**
 * GET /dashboard/trends
 * Get monthly trends
 * Allowed: viewer, analyst, admin
 */
router.get('/trends', async (req, res, next) => {
  try {
    const userId = req.user.id;
    const pool = require('../config/database');
    
    const result = await pool.query(
      `SELECT 
        TO_CHAR(DATE_TRUNC('month', date), 'YYYY-MM') as month,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
       FROM financial_records 
       WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '12 months'
       GROUP BY DATE_TRUNC('month', date)
       ORDER BY month DESC`,
      [userId]
    );
    
    res.json({
      data: result.rows.map(row => ({
        month: row.month,
        income: parseFloat(row.income || 0),
        expense: parseFloat(row.expense || 0),
      }))
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /dashboard/categories
 * Get category breakdown
 * Allowed: viewer, analyst, admin
 */
router.get('/categories', async (req, res, next) => {
  try {
    const userId = req.user.id;
    const pool = require('../config/database');
    
    const result = await pool.query(
      `SELECT category, SUM(amount) as total
       FROM financial_records 
       WHERE user_id = $1 
       GROUP BY category
       ORDER BY total DESC`,
      [userId]
    );
    
    const categories = {};
    result.rows.forEach(row => {
      categories[row.category] = parseFloat(row.total);
    });
    
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /dashboard
 * Get user dashboard summary
 * Allowed: viewer, analyst, admin
 */
router.get('/', dashboardController.getUserDashboard);

/**
 * GET /dashboard/system
 * Get system-wide dashboard (admin only)
 */
router.get('/system', authorize(['admin']), dashboardController.getSystemDashboard);

/**
 * GET /dashboard/comparison
 * Get comparison data for a date range
 * Allowed: analyst, admin
 */
router.get('/comparison', authorize(['analyst', 'admin']), dashboardController.getComparisonData);

module.exports = router;
