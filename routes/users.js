const express = require('express');
const usersController = require('../controllers/usersController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, createUserSchema, updateUserSchema } = require('../utils/validators');

const router = express.Router();

/**
 * Middleware: Require authentication for all routes
 */
router.use(authenticate);

/**
 * GET /users
 * Get all users (admin only)
 */
router.get('/', authorize(['admin']), usersController.getAllUsers);

/**
 * GET /users/:id
 * Get user by ID (admin only)
 */
router.get('/:id', authorize(['admin']), usersController.getUserById);

/**
 * POST /users
 * Create a new user (admin only)
 */
router.post('/', authorize(['admin']), validate(createUserSchema), usersController.createUser);

/**
 * PUT /users/:id
 * Update user (admin only)
 */
router.put('/:id', authorize(['admin']), validate(updateUserSchema), usersController.updateUser);

/**
 * DELETE /users/:id
 * Delete user (admin only)
 */
router.delete('/:id', authorize(['admin']), usersController.deleteUser);

module.exports = router;
