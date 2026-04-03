const pool = require('../config/database');
const { DatabaseError, NotFoundError } = require('../utils/errors');

/**
 * Dashboard Summary Analytics Service
 */

/**
 * Get dashboard summary for a specific user
 * Uses parallel queries for better performance
 */
async function getUserDashboard(userId) {
  try {
    // Execute all queries in parallel for better performance
    const [summaryResult, categoriesResult, recentResult, trendsResult] = await Promise.all([
      // Get income, expenses, and record count in one query
      pool.query(`
        SELECT 
          SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END)::float as totalIncome,
          SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END)::float as totalExpenses,
          COUNT(*)::int as recordCount
        FROM financial_records 
        WHERE user_id = $1
      `, [userId]),
      
      // Get category breakdown
      pool.query(`
        SELECT category, SUM(amount)::float as total, type, COUNT(*)::int as count 
        FROM financial_records 
        WHERE user_id = $1 
        GROUP BY category, type 
        ORDER BY total DESC
      `, [userId]),
      
      // Get recent records
      pool.query(`
        SELECT id, amount, type, category, date, description 
        FROM financial_records 
        WHERE user_id = $1 
        ORDER BY date DESC 
        LIMIT 5
      `, [userId]),
      
      // Get monthly trends (last 12 months)
      pool.query(`
        SELECT 
          DATE_TRUNC('month', date)::DATE as month,
          SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END)::float as income,
          SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END)::float as expense
        FROM financial_records 
        WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '12 months'
        GROUP BY DATE_TRUNC('month', date)
        ORDER BY month DESC
      `, [userId])
    ]);

    const summaryData = summaryResult.rows[0];
    const totalIncome = summaryData.totalincome || 0;
    const totalExpenses = summaryData.totalexpenses || 0;
    const netBalance = totalIncome - totalExpenses;

    return {
      summary: {
        totalIncome,
        totalExpenses,
        netBalance,
        recordCount: summaryData.recordcount || 0,
      },
      categoryTotals: categoriesResult.rows.map(row => ({
        category: row.category,
        type: row.type,
        total: parseFloat(row.total || 0),
        count: row.count || 0,
      })),
      recentActivity: recentResult.rows.map(row => ({
        id: row.id,
        amount: parseFloat(row.amount),
        type: row.type,
        category: row.category,
        date: row.date,
        description: row.description,
      })),
      monthlyTrends: trendsResult.rows.map(row => ({
        month: row.month,
        income: parseFloat(row.income || 0),
        expense: parseFloat(row.expense || 0),
        net: parseFloat(row.income || 0) - parseFloat(row.expense || 0),
      })),
    };
  } catch (error) {
    throw new DatabaseError('Failed to fetch dashboard data');
  }
}

/**
 * Get system-wide dashboard (admin only)
 */
async function getSystemDashboard() {
  try {
    // Get total income across all users
    const totalIncomeResult = await pool.query(
      'SELECT COALESCE(SUM(amount), 0) as total FROM financial_records WHERE type = $1',
      ['income']
    );
    const totalIncome = parseFloat(totalIncomeResult.rows[0].total);

    // Get total expenses across all users
    const totalExpenseResult = await pool.query(
      'SELECT COALESCE(SUM(amount), 0) as total FROM financial_records WHERE type = $1',
      ['expense']
    );
    const totalExpenses = parseFloat(totalExpenseResult.rows[0].total);

    // Get net balance
    const netBalance = totalIncome - totalExpenses;

    // Get user count
    const userCountResult = await pool.query('SELECT COUNT(*) FROM users WHERE status = $1', ['active']);
    const activeUsers = parseInt(userCountResult.rows[0].count);

    // Get record count
    const recordCountResult = await pool.query('SELECT COUNT(*) FROM financial_records');
    const totalRecords = parseInt(recordCountResult.rows[0].count);

    // Category-wise totals across all users
    const categoryResult = await pool.query(
      `SELECT category, SUM(amount) as total, type, COUNT(*) as count 
       FROM financial_records 
       GROUP BY category, type 
       ORDER BY total DESC 
       LIMIT 20`
    );
    const topCategories = categoryResult.rows.map(row => ({
      category: row.category,
      type: row.type,
      total: parseFloat(row.total),
      count: parseInt(row.count),
    }));

    // Monthly trends (last 12 months)
    const monthlyResult = await pool.query(
      `SELECT 
        DATE_TRUNC('month', date)::DATE as month,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
       FROM financial_records 
       WHERE date >= CURRENT_DATE - INTERVAL '12 months'
       GROUP BY DATE_TRUNC('month', date)
       ORDER BY month DESC`
    );
    const monthlyTrends = monthlyResult.rows.map(row => ({
      month: row.month,
      income: parseFloat(row.income || 0),
      expense: parseFloat(row.expense || 0),
      net: parseFloat(row.income || 0) - parseFloat(row.expense || 0),
    }));

    // Users by role
    const roleBreakdownResult = await pool.query(
      `SELECT r.name as role, COUNT(u.id) as count 
       FROM roles r 
       LEFT JOIN users u ON r.id = u.role_id 
       GROUP BY r.id, r.name`
    );
    const usersByRole = roleBreakdownResult.rows.map(row => ({
      role: row.role,
      count: parseInt(row.count),
    }));

    return {
      summary: {
        totalIncome,
        totalExpenses,
        netBalance,
        activeUsers,
        totalRecords,
      },
      topCategories,
      monthlyTrends,
      usersByRole,
    };
  } catch (error) {
    throw new DatabaseError('Failed to fetch system dashboard');
  }
}

/**
 * Get comparison for a user within a date range
 */
async function getComparisonData(userId, type, startDate, endDate) {
  try {
    const result = await pool.query(
      `SELECT 
        SUM(amount) as total,
        COUNT(*) as count,
        AVG(amount) as average,
        MAX(amount) as maximum,
        MIN(amount) as minimum
       FROM financial_records 
       WHERE user_id = $1 AND type = $2 AND date >= $3 AND date <= $4`,
      [userId, type, startDate, endDate]
    );

    if (result.rows.length === 0) {
      return {
        total: 0,
        count: 0,
        average: 0,
        maximum: 0,
        minimum: 0,
      };
    }

    const data = result.rows[0];
    return {
      total: parseFloat(data.total || 0),
      count: parseInt(data.count || 0),
      average: parseFloat(data.average || 0),
      maximum: parseFloat(data.maximum || 0),
      minimum: parseFloat(data.minimum || 0),
    };
  } catch (error) {
    throw new DatabaseError('Failed to fetch comparison data');
  }
}

module.exports = {
  getUserDashboard,
  getSystemDashboard,
  getComparisonData,
};
