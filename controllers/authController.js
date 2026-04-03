const authService = require('../services/authService');

/**
 * Authentication Controller
 */

/**
 * POST /auth/register
 * Register a new user
 */
async function register(req, res, next) {
  try {
    const { username, email, password } = req.validated;

    const user = await authService.register(username, email, password);

    res.status(201).json({
      message: 'User registered successfully',
      user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /auth/login
 * Login user and return JWT token
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.validated;

    const result = await authService.login(email, password);

    res.status(200).json({
      message: 'Login successful',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
};
