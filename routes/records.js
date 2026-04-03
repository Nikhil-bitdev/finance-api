const express = require('express');
const recordsController = require('../controllers/recordsController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, createRecordSchema, updateRecordSchema } = require('../utils/validators');

const router = express.Router();

/**
 * Middleware: Require authentication for all routes
 */
router.use(authenticate);

/**
 * POST /records
 * Create a new financial record
 * Allowed: analyst, admin
 */
router.post('/', authorize(['analyst', 'admin']), validate(createRecordSchema), recordsController.createRecord);

/**
 * GET /records
 * Get all records for authenticated user
 * Allowed: any authenticated user
 */
router.get('/', recordsController.getUserRecords);

/**
 * GET /records/all
 * Get all records across all users (admin only)
 */
router.get('/all', authorize(['admin']), recordsController.getAllRecords);

/**
 * GET /records/:id
 * Get a specific record
 * Allowed: owner or admin
 */
router.get('/:id', recordsController.getRecordById);

/**
 * PUT /records/:id
 * Update a financial record
 * Allowed: analyst, admin
 */
router.put('/:id', authorize(['analyst', 'admin']), validate(updateRecordSchema), recordsController.updateRecord);

/**
 * DELETE /records/:id
 * Delete a financial record
 * Allowed: analyst, admin
 */
router.delete('/:id', authorize(['analyst', 'admin']), recordsController.deleteRecord);

module.exports = router;
