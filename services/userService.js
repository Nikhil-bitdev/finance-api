const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { NotFoundError, DatabaseError, ConflictError, ValidationError } = require('../utils/errors');

/**
 * User Management Service
 */

/**
 * Get all users (admin only)
 */
async function getAllUsers(page = 1, limit = 10) {
  try {
    const offset = (page - 1) * limit;

    const countResult = await pool.query('SELECT COUNT(*) FROM users');
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT u.id, u.username, u.email, u.status, r.name as role, u.created_at 
       FROM users u 
       JOIN roles r ON u.role_id = r.id 
       ORDER BY u.created_at DESC 
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    return {
      data: result.rows,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  } catch (error) {
    throw new DatabaseError('Failed to fetch users');
  }
}

/**
 * Get user by ID
 */
async function getUserById(userId) {
  try {
    const result = await pool.query(
      `SELECT u.id, u.username, u.email, u.status, r.name as role, u.created_at, u.updated_at 
       FROM users u 
       JOIN roles r ON u.role_id = r.id 
       WHERE u.id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    return result.rows[0];
  } catch (error) {
    if (error.name === 'NotFoundError') {
      throw error;
    }
    throw new DatabaseError('Failed to fetch user');
  }
}

/**
 * Create a new user (admin only)
 */
async function createUser(username, email, password, roleId) {
  try {
    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [email, username]
    );

    if (existingUser.rows.length > 0) {
      throw new ConflictError('Email or username already exists');
    }

    // Verify role exists
    const roleResult = await pool.query('SELECT id FROM roles WHERE id = $1', [roleId]);
    if (roleResult.rows.length === 0) {
      throw new ValidationError('Invalid role ID');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const result = await pool.query(
      `INSERT INTO users (username, email, password_hash, role_id) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id, username, email, role_id, status, created_at`,
      [username, email, hashedPassword, roleId]
    );

    return result.rows[0];
  } catch (error) {
    if (error.name === 'ConflictError' || error.name === 'ValidationError') {
      throw error;
    }
    throw new DatabaseError('Failed to create user');
  }
}

/**
 * Update user
 */
async function updateUser(userId, updates) {
  try {
    const user = await getUserById(userId);

    const { username, email, password, role_id, status } = updates;

    // Check if email or username already taken by another user
    if (email && email !== user.email) {
      const existing = await pool.query('SELECT id FROM users WHERE email = $1 AND id != $2', [email, userId]);
      if (existing.rows.length > 0) {
        throw new ConflictError('Email already in use');
      }
    }

    if (username && username !== user.username) {
      const existing = await pool.query('SELECT id FROM users WHERE username = $1 AND id != $2', [username, userId]);
      if (existing.rows.length > 0) {
        throw new ConflictError('Username already in use');
      }
    }

    // Build update query dynamically
    const updates_array = [];
    const values = [userId];
    let paramCount = 2;

    if (username) {
      updates_array.push(`username = $${paramCount++}`);
      values.push(username);
    }
    if (email) {
      updates_array.push(`email = $${paramCount++}`);
      values.push(email);
    }
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updates_array.push(`password_hash = $${paramCount++}`);
      values.push(hashedPassword);
    }
    if (role_id) {
      // Verify role exists
      const roleResult = await pool.query('SELECT id FROM roles WHERE id = $1', [role_id]);
      if (roleResult.rows.length === 0) {
        throw new ValidationError('Invalid role ID');
      }
      updates_array.push(`role_id = $${paramCount++}`);
      values.push(role_id);
    }
    if (status) {
      if (!['active', 'inactive'].includes(status)) {
        throw new ValidationError('Invalid status. Must be active or inactive');
      }
      updates_array.push(`status = $${paramCount++}`);
      values.push(status);
    }

    if (updates_array.length === 0) {
      return user;
    }

    updates_array.push('updated_at = CURRENT_TIMESTAMP');

    const query = `
      UPDATE users 
      SET ${updates_array.join(', ')} 
      WHERE id = $1 
      RETURNING id, username, email, status, created_at, updated_at
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  } catch (error) {
    if (error.name === 'NotFoundError' || error.name === 'ConflictError' || error.name === 'ValidationError') {
      throw error;
    }
    throw new DatabaseError('Failed to update user');
  }
}

/**
 * Delete user
 */
async function deleteUser(userId) {
  try {
    const user = await getUserById(userId);

    await pool.query('DELETE FROM users WHERE id = $1', [userId]);

    return { message: 'User deleted successfully', userId };
  } catch (error) {
    if (error.name === 'NotFoundError') {
      throw error;
    }
    throw new DatabaseError('Failed to delete user');
  }
}

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
