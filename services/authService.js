const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { AuthenticationError, ConflictError, DatabaseError } = require('../utils/errors');

/**
 * Authentication Service
 * Handles user registration and login with JWT token generation
 */

/**
 * Register a new user with default 'viewer' role
 * @param {string} username - Unique username (alphanumeric, 3-30 chars)
 * @param {string} email - Unique email address
 * @param {string} password - Password (min 6 chars, will be hashed)
 * @returns {Object} User object with id, username, email
 * @throws {ConflictError} If email or username already exists
 * @throws {DatabaseError} If database operation fails
 */
async function register(username, email, password) {
  try {
    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [email, username]
    );

    if (existingUser.rows.length > 0) {
      throw new ConflictError('Email or username already registered');
    }

    // Hash password with bcrypt
    const hashedPassword = await bcrypt.hash(password, 10);

    // Get viewer role id (default role for new users)
    const roleResult = await pool.query(
      'SELECT id FROM roles WHERE name = $1',
      ['viewer']
    );

    const roleId = roleResult.rows[0].id;

    // Create user in database
    const result = await pool.query(
      'INSERT INTO users (username, email, password_hash, role_id) VALUES ($1, $2, $3, $4) RETURNING id, username, email',
      [username, email, hashedPassword, roleId]
    );

    return result.rows[0];
  } catch (error) {
    if (error.name === 'ConflictError') {
      throw error;
    }
    throw new DatabaseError('Registration failed');
  }
}

/**
 * Login user and generate JWT token
 * @param {string} email - User email address
 * @param {string} password - User password (will be compared with hash)
 * @returns {Object} Object with token (JWT) and user details
 * @throws {AuthenticationError} If credentials are invalid or user inactive
 * @throws {DatabaseError} If database operation fails
 */
async function login(email, password) {
  try {
    // Fetch user with role information
    const result = await pool.query(
      'SELECT u.id, u.username, u.email, u.password_hash, u.status, r.name as role FROM users u JOIN roles r ON u.role_id = r.id WHERE u.email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      throw new AuthenticationError('Invalid email or password');
    }

    const user = result.rows[0];

    // Verify user account is active
    if (user.status !== 'active') {
      throw new AuthenticationError('User account is inactive');
    }

    // Verify password
    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Generate JWT token with user info and role
    const token = jwt.sign(
      { userId: user.id, email: user.email, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRY || '7d' }
    );

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    };
  } catch (error) {
    if (error.name === 'AuthenticationError') {
      throw error;
    }
    throw new DatabaseError('Login failed');
  }
}

module.exports = {
  register,
  login,
};
