const userService = require('../services/userService');

/**
 * Users Management Controller
 */

/**
 * GET /users
 * Get all users (admin only)
 */
async function getAllUsers(req, res, next) {
  try {
    const { page = 1, limit = 10 } = req.query;

    const result = await userService.getAllUsers(parseInt(page), parseInt(limit));

    res.status(200).json({
      message: 'Users fetched successfully',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /users/:id
 * Get user by ID
 */
async function getUserById(req, res, next) {
  try {
    const { id } = req.params;

    const user = await userService.getUserById(parseInt(id));

    res.status(200).json({
      message: 'User fetched successfully',
      user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /users
 * Create a new user (admin only)
 */
async function createUser(req, res, next) {
  try {
    const { username, email, password, role_id } = req.validated;

    const user = await userService.createUser(username, email, password, role_id);

    res.status(201).json({
      message: 'User created successfully',
      user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /users/:id
 * Update user
 */
async function updateUser(req, res, next) {
  try {
    const { id } = req.params;
    const updates = req.validated;

    const user = await userService.updateUser(parseInt(id), updates);

    res.status(200).json({
      message: 'User updated successfully',
      user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /users/:id
 * Delete user
 */
async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;

    const result = await userService.deleteUser(parseInt(id));

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
