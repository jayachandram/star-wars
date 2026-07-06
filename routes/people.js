const express = require('express');
const { body, validationResult } = require('express-validator');
const People = require('../models/People');
const { protect } = require('../middleware/auth');
const { appendExcelRow, sendResendEmail } = require('../utils/notify');

const router = express.Router();

// ─── Validation Rules ────────────────────────────────────────────────────────

// Rules for creating/updating a person
const peopleValidation = [
  body('name').notEmpty().withMessage('Name is required').trim(),
];

// ─── GET All People ──────────────────────────────────────────────────────────

/**
 * GET /api/people
 * Supports: ?search=luke  ?gender=male  ?page=1&limit=5
 */
router.get('/', async (req, res, next) => {
  try {
    const { search, gender, page = 1, limit = 10 } = req.query;

    // Build a filter object based on query parameters
    const filter = {};

    // Search by name (case-insensitive partial match)
    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }

    // Filter by gender
    if (gender) {
      filter.gender = { $regex: gender, $options: 'i' };
    }

    // Convert page and limit to numbers
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum; // How many records to skip

    // Count total matching records (for pagination info)
    const total = await People.countDocuments(filter);

    // Fetch paginated results
    const people = await People.find(filter)
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 }); // Newest first

    res.status(200).json({
      success: true,
      count: people.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: people,
    });
  } catch (err) {
    next(err); // Pass error to global error handler
  }
});

// ─── GET Single Person by ID ─────────────────────────────────────────────────

/**
 * GET /api/people/:id
 */
router.get('/:id', async (req, res, next) => {
  try {
    const person = await People.findById(req.params.id);

    if (!person) {
      return res.status(404).json({
        success: false,
        message: 'Person not found',
      });
    }

    res.status(200).json({
      success: true,
      data: person,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST Create Person (Protected) ─────────────────────────────────────────

/**
 * POST /api/people
 * Requires JWT token in Authorization header
 */
router.post('/', protect, peopleValidation, async (req, res, next) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
      });
    }

    // Create new record in the database
    const person = await People.create(req.body);

    try {
      await sendResendEmail('Person', person);
      await appendExcelRow('Person', person);
    } catch (notifyErr) {
      console.error('Notification failed for new person:', notifyErr);
    }

    res.status(201).json({
      success: true,
      message: 'Person created successfully',
      data: person,
    });
  } catch (err) {
    next(err);
  }
});

// ─── PUT Update Person (Protected) ──────────────────────────────────────────

/**
 * PUT /api/people/:id
 * Requires JWT token in Authorization header
 */
router.put('/:id', protect, peopleValidation, async (req, res, next) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
      });
    }

    // Find and update — { new: true } returns the updated document
    const person = await People.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!person) {
      return res.status(404).json({
        success: false,
        message: 'Person not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Person updated successfully',
      data: person,
    });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE Person (Protected) ───────────────────────────────────────────────

/**
 * DELETE /api/people/:id
 * Requires JWT token in Authorization header
 */
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const person = await People.findByIdAndDelete(req.params.id);

    if (!person) {
      return res.status(404).json({
        success: false,
        message: 'Person not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Person deleted successfully',
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
