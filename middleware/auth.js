const jwt = require('jsonwebtoken');
const { AuthenticationError, AuthorizationError } = require('../utils/errors');

/**
 * Authenticate JWT token from request headers
 * Extracts token and verifies it, attaching user data to req.user
 */
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader?.startsWith('Bearer ')) {
      throw new AuthenticationError('No valid authorization token provided');
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      error.statusCode = 401;
      error.message = 'Token has expired';
    } else if (error instanceof jwt.JsonWebTokenError) {
      error.statusCode = 401;
      error.message = 'Invalid token';
    } else if (!error.statusCode) {
      error.statusCode = 401;
    }
    next(error);
  }
};

/**
 * Authorization middleware - checks if user has required role(s)
 * @param {string[]} allowedRoles - Array of role names that are allowed
 * Usage: authorize(['admin', 'analyst'])
 */
const authorize = (allowedRoles) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        throw new AuthenticationError('User not authenticated');
      }

      if (!req.user.role) {
        throw new AuthenticationError('User role not found in token');
      }

      if (!allowedRoles.includes(req.user.role)) {
        throw new AuthorizationError(
          `This action requires one of the following roles: ${allowedRoles.join(', ')}`
        );
      }

      next();
    } catch (error) {
      if (!error.statusCode) {
        error.statusCode = error.name === 'AuthorizationError' ? 403 : 401;
      }
      next(error);
    }
  };
};

/**
 * Ownership or Admin check middleware
 * Allows access if user owns the resource or is an admin
 * @param {number} resourceUserId - The user ID that owns the resource
 */
const checkOwnershipOrAdmin = (resourceUserId) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        throw new AuthenticationError('User not authenticated');
      }

      // Admin users have full access
      if (req.user.role === 'admin') {
        return next();
      }

      // Non-admin users can only access their own resources
      if (req.user.userId !== resourceUserId) {
        throw new AuthorizationError('You can only access your own resources');
      }

      next();
    } catch (error) {
      if (!error.statusCode) {
        error.statusCode = error.name === 'AuthorizationError' ? 403 : 401;
      }
      next(error);
    }
  };
};

module.exports = {
  authenticate,
  authorize,
  checkOwnershipOrAdmin,
};
