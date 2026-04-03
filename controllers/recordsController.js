const recordService = require('../services/recordService');

/**
 * Financial Records Controller
 */

/**
 * POST /records
 * Create a new financial record
 */
async function createRecord(req, res, next) {
  try {
    const { amount, type, category, date, description } = req.validated;
    const userId = req.user.userId;

    const record = await recordService.createRecord(userId, amount, type, category, date, description);

    res.status(201).json({
      message: 'Record created successfully',
      record,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /records
 * Get all records for authenticated user
 */
async function getUserRecords(req, res, next) {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10, type, category, start_date, end_date } = req.query;

    const filters = {};
    if (type) filters.type = type;
    if (category) filters.category = category;
    if (start_date) filters.start_date = start_date;
    if (end_date) filters.end_date = end_date;

    const result = await recordService.getUserRecords(
      userId,
      filters,
      parseInt(page),
      parseInt(limit)
    );

    res.status(200).json({
      message: 'Records fetched successfully',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /records/all (admin only)
 * Get all records across all users
 */
async function getAllRecords(req, res, next) {
  try {
    const { page = 1, limit = 10, user_id, type, category, start_date, end_date } = req.query;

    const filters = {};
    if (user_id) filters.userId = parseInt(user_id);
    if (type) filters.type = type;
    if (category) filters.category = category;
    if (start_date) filters.start_date = start_date;
    if (end_date) filters.end_date = end_date;

    const result = await recordService.getAllRecords(filters, parseInt(page), parseInt(limit));

    res.status(200).json({
      message: 'All records fetched successfully',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /records/:id
 * Get a specific record
 */
async function getRecordById(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const record = await recordService.getRecordById(parseInt(id), userId);

    res.status(200).json({
      message: 'Record fetched successfully',
      record,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /records/:id
 * Update a financial record
 */
async function updateRecord(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const updates = req.validated;

    const record = await recordService.updateRecord(parseInt(id), userId, updates);

    res.status(200).json({
      message: 'Record updated successfully',
      record,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /records/:id
 * Delete a financial record
 */
async function deleteRecord(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const result = await recordService.deleteRecord(parseInt(id), userId);

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createRecord,
  getUserRecords,
  getAllRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
};
