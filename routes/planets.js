const express = require('express');
const { body, validationResult } = require('express-validator');
const Planet = require('../models/Planet');
const { protect } = require('../middleware/auth');
const { appendExcelRow, sendResendEmail } = require('../utils/notify');

const router = express.Router();

// Validation rules for planet
const planetValidation = [
  body('name').notEmpty().withMessage('Name is required').trim(),
];

/**
 * GET /api/planets
 * Supports: ?search=tatooine  ?climate=arid  ?page=1&limit=5
 */
router.get('/', async (req, res, next) => {
  try {
    const { search, climate, terrain, page = 1, limit = 10 } = req.query;
    const filter = {};

    if (search) filter.name = { $regex: search, $options: 'i' };
    if (climate) filter.climate = { $regex: climate, $options: 'i' };
    if (terrain) filter.terrain = { $regex: terrain, $options: 'i' };

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const total = await Planet.countDocuments(filter);

    const planets = await Planet.find(filter)
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: planets.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: planets,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/planets/:id
 */
router.get('/:id', async (req, res, next) => {
  try {
    const planet = await Planet.findById(req.params.id);
    if (!planet) {
      return res.status(404).json({ success: false, message: 'Planet not found' });
    }
    res.status(200).json({ success: true, data: planet });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/planets — Protected
 */
router.post('/', protect, planetValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const planet = await Planet.create(req.body);

    try {
      await sendResendEmail('Planet', planet);
      await appendExcelRow('Planet', planet);
    } catch (notifyErr) {
      console.error('Notification failed for new planet:', notifyErr);
    }

    res.status(201).json({ success: true, message: 'Planet created successfully', data: planet });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/planets/:id — Protected
 */
router.put('/:id', protect, planetValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const planet = await Planet.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!planet) {
      return res.status(404).json({ success: false, message: 'Planet not found' });
    }
    res.status(200).json({ success: true, message: 'Planet updated successfully', data: planet });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/planets/:id — Protected
 */
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const planet = await Planet.findByIdAndDelete(req.params.id);
    if (!planet) {
      return res.status(404).json({ success: false, message: 'Planet not found' });
    }
    res.status(200).json({ success: true, message: 'Planet deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
