const pool = require('../config/database');
const { NotFoundError, DatabaseError, ValidationError, AuthorizationError } = require('../utils/errors');

/**
 * Financial Records Service
 */

/**
 * Create a financial record
 */
async function createRecord(userId, amount, type, category, date, description) {
  try {
    const result = await pool.query(
      `INSERT INTO financial_records (user_id, amount, type, category, date, description) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING id, user_id, amount, type, category, date, description, created_at`,
      [userId, amount, type, category, date, description || null]
    );

    return result.rows[0];
  } catch (error) {
    throw new DatabaseError('Failed to create financial record');
  }
}

/**
 * Get all records for a user with filtering and pagination
 */
async function getUserRecords(userId, filters = {}, page = 1, limit = 10) {
  try {
    const { type, category, start_date, end_date } = filters;
    const offset = (page - 1) * limit;

    let countQuery = 'SELECT COUNT(*) FROM financial_records WHERE user_id = $1';
    let dataQuery = `
      SELECT id, user_id, amount, type, category, date, description, created_at, updated_at 
      FROM financial_records 
      WHERE user_id = $1
    `;
    const params = [userId];
    let paramCount = 2;

    if (type) {
      dataQuery += ` AND type = $${paramCount}`;
      countQuery += ` AND type = $${paramCount}`;
      params.push(type);
      paramCount++;
    }

    if (category) {
      dataQuery += ` AND category ILIKE $${paramCount}`;
      countQuery += ` AND category ILIKE $${paramCount}`;
      params.push(`%${category}%`);
      paramCount++;
    }

    if (start_date) {
      dataQuery += ` AND date >= $${paramCount}`;
      countQuery += ` AND date >= $${paramCount}`;
      params.push(start_date);
      paramCount++;
    }

    if (end_date) {
      dataQuery += ` AND date <= $${paramCount}`;
      countQuery += ` AND date <= $${paramCount}`;
      params.push(end_date);
      paramCount++;
    }

    // Get total count
    const countResult = await pool.query(countQuery, params.slice(0, paramCount - 1));
    const total = parseInt(countResult.rows[0].count);

    // Get paginated results
    dataQuery += ' ORDER BY date DESC LIMIT $' + paramCount + ' OFFSET $' + (paramCount + 1);
    params.push(limit, offset);

    const result = await pool.query(dataQuery, params);

    return {
      data: result.rows,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  } catch (error) {
    throw new DatabaseError('Failed to fetch records');
  }
}

/**
 * Get a specific record
 */
async function getRecordById(recordId, userId) {
  try {
    const result = await pool.query(
      `SELECT id, user_id, amount, type, category, date, description, created_at, updated_at 
       FROM financial_records 
       WHERE id = $1`,
      [recordId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Record not found');
    }

    const record = result.rows[0];

    // Check ownership (unless admin)
    // Note: The controller should handle admin check, we just validate ownership here
    if (record.user_id !== userId) {
      throw new AuthorizationError('You can only access your own records');
    }

    return record;
  } catch (error) {
    if (error.name === 'NotFoundError' || error.name === 'AuthorizationError') {
      throw error;
    }
    throw new DatabaseError('Failed to fetch record');
  }
}

/**
 * Update a financial record
 */
async function updateRecord(recordId, userId, updates) {
  try {
    const record = await getRecordById(recordId, userId);

    const { amount, type, category, date, description } = updates;

    const updates_array = [];
    const values = [recordId];
    let paramCount = 2;

    if (amount !== undefined) {
      updates_array.push(`amount = $${paramCount++}`);
      values.push(amount);
    }
    if (type !== undefined) {
      updates_array.push(`type = $${paramCount++}`);
      values.push(type);
    }
    if (category !== undefined) {
      updates_array.push(`category = $${paramCount++}`);
      values.push(category);
    }
    if (date !== undefined) {
      updates_array.push(`date = $${paramCount++}`);
      values.push(date);
    }
    if (description !== undefined) {
      updates_array.push(`description = $${paramCount++}`);
      values.push(description);
    }

    if (updates_array.length === 0) {
      return record;
    }

    updates_array.push('updated_at = CURRENT_TIMESTAMP');

    const query = `
      UPDATE financial_records 
      SET ${updates_array.join(', ')} 
      WHERE id = $1 
      RETURNING id, user_id, amount, type, category, date, description, created_at, updated_at
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  } catch (error) {
    if (error.name === 'NotFoundError' || error.name === 'AuthorizationError') {
      throw error;
    }
    throw new DatabaseError('Failed to update record');
  }
}

/**
 * Delete a financial record
 */
async function deleteRecord(recordId, userId) {
  try {
    const record = await getRecordById(recordId, userId);

    await pool.query('DELETE FROM financial_records WHERE id = $1', [recordId]);

    return { message: 'Record deleted successfully', recordId };
  } catch (error) {
    if (error.name === 'NotFoundError' || error.name === 'AuthorizationError') {
      throw error;
    }
    throw new DatabaseError('Failed to delete record');
  }
}

/**
 * Get all records across all users (admin only)
 */
async function getAllRecords(filters = {}, page = 1, limit = 10) {
  try {
    const { userId, type, category, start_date, end_date } = filters;
    const offset = (page - 1) * limit;

    let countQuery = 'SELECT COUNT(*) FROM financial_records WHERE 1 = 1';
    let dataQuery = `
      SELECT id, user_id, amount, type, category, date, description, created_at, updated_at, 
             u.username, u.email
      FROM financial_records 
      JOIN users u ON financial_records.user_id = u.id
      WHERE 1 = 1
    `;
    const params = [];
    let paramCount = 1;

    if (userId) {
      dataQuery += ` AND user_id = $${paramCount}`;
      countQuery += ` AND user_id = $${paramCount}`;
      params.push(userId);
      paramCount++;
    }

    if (type) {
      dataQuery += ` AND type = $${paramCount}`;
      countQuery += ` AND type = $${paramCount}`;
      params.push(type);
      paramCount++;
    }

    if (category) {
      dataQuery += ` AND category ILIKE $${paramCount}`;
      countQuery += ` AND category ILIKE $${paramCount}`;
      params.push(`%${category}%`);
      paramCount++;
    }

    if (start_date) {
      dataQuery += ` AND date >= $${paramCount}`;
      countQuery += ` AND date >= $${paramCount}`;
      params.push(start_date);
      paramCount++;
    }

    if (end_date) {
      dataQuery += ` AND date <= $${paramCount}`;
      countQuery += ` AND date <= $${paramCount}`;
      params.push(end_date);
      paramCount++;
    }

    // Get total count
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);

    // Get paginated results
    dataQuery += ' ORDER BY date DESC LIMIT $' + paramCount + ' OFFSET $' + (paramCount + 1);
    params.push(limit, offset);

    const result = await pool.query(dataQuery, params);

    return {
      data: result.rows,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  } catch (error) {
    throw new DatabaseError('Failed to fetch records');
  }
}

module.exports = {
  createRecord,
  getUserRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
  getAllRecords,
};
