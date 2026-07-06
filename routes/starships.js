const express = require('express');
const { body, validationResult } = require('express-validator');
const Starship = require('../models/Starship');
const { protect } = require('../middleware/auth');
const { appendExcelRow, sendResendEmail } = require('../utils/notify');

const router = express.Router();

const starshipValidation = [
  body('name').notEmpty().withMessage('Name is required').trim(),
];

/**
 * GET /api/starships
 * Supports: ?search=falcon  ?starship_class=freighter  ?page=1&limit=5
 */
router.get('/', async (req, res, next) => {
  try {
    const { search, starship_class, manufacturer, page = 1, limit = 10 } = req.query;
    const filter = {};

    if (search) filter.name = { $regex: search, $options: 'i' };
    if (starship_class) filter.starship_class = { $regex: starship_class, $options: 'i' };
    if (manufacturer) filter.manufacturer = { $regex: manufacturer, $options: 'i' };

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const total = await Starship.countDocuments(filter);

    const starships = await Starship.find(filter)
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: starships.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: starships,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/starships/:id
 */
router.get('/:id', async (req, res, next) => {
  try {
    const starship = await Starship.findById(req.params.id);
    if (!starship) {
      return res.status(404).json({ success: false, message: 'Starship not found' });
    }
    res.status(200).json({ success: true, data: starship });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/starships — Protected
 */
router.post('/', protect, starshipValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const starship = await Starship.create(req.body);

    try {
      await sendResendEmail('Starship', starship);
      await appendExcelRow('Starship', starship);
    } catch (notifyErr) {
      console.error('Notification failed for new starship:', notifyErr);
    }

    res.status(201).json({ success: true, message: 'Starship created successfully', data: starship });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/starships/:id — Protected
 */
router.put('/:id', protect, starshipValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const starship = await Starship.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!starship) {
      return res.status(404).json({ success: false, message: 'Starship not found' });
    }
    res.status(200).json({ success: true, message: 'Starship updated successfully', data: starship });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/starships/:id — Protected
 */
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const starship = await Starship.findByIdAndDelete(req.params.id);
    if (!starship) {
      return res.status(404).json({ success: false, message: 'Starship not found' });
    }
    res.status(200).json({ success: true, message: 'Starship deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
