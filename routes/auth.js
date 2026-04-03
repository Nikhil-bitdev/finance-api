const express = require('express');
const authController = require('../controllers/authController');
const { validate, loginSchema, registerSchema } = require('../utils/validators');

const router = express.Router();

/**
 * POST /auth/register
 * Register a new user
 */
router.post('/register', validate(registerSchema), authController.register);

/**
 * POST /auth/login
 * Login user and return JWT token
 */
router.post('/login', validate(loginSchema), authController.login);

module.exports = router;
