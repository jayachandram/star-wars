const express = require('express');
const { body, validationResult } = require('express-validator');
const Species = require('../models/Species');
const { protect } = require('../middleware/auth');
const { appendExcelRow, sendResendEmail } = require('../utils/notify');

const router = express.Router();

const speciesValidation = [
  body('name').notEmpty().withMessage('Name is required').trim(),
];

/**
 * GET /api/species
 * Supports: ?search=human  ?classification=mammal  ?page=1&limit=5
 */
router.get('/', async (req, res, next) => {
  try {
    const { search, classification, designation, page = 1, limit = 10 } = req.query;
    const filter = {};

    if (search) filter.name = { $regex: search, $options: 'i' };
    if (classification) filter.classification = { $regex: classification, $options: 'i' };
    if (designation) filter.designation = { $regex: designation, $options: 'i' };

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const total = await Species.countDocuments(filter);

    const species = await Species.find(filter)
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: species.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: species,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/species/:id
 */
router.get('/:id', async (req, res, next) => {
  try {
    const species = await Species.findById(req.params.id);
    if (!species) {
      return res.status(404).json({ success: false, message: 'Species not found' });
    }
    res.status(200).json({ success: true, data: species });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/species — Protected
 */
router.post('/', protect, speciesValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const species = await Species.create(req.body);

    try {
      await sendResendEmail('Species', species);
      await appendExcelRow('Species', species);
    } catch (notifyErr) {
      console.error('Notification failed for new species:', notifyErr);
    }

    res.status(201).json({ success: true, message: 'Species created successfully', data: species });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/species/:id — Protected
 */
router.put('/:id', protect, speciesValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const species = await Species.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!species) {
      return res.status(404).json({ success: false, message: 'Species not found' });
    }
    res.status(200).json({ success: true, message: 'Species updated successfully', data: species });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/species/:id — Protected
 */
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const species = await Species.findByIdAndDelete(req.params.id);
    if (!species) {
      return res.status(404).json({ success: false, message: 'Species not found' });
    }
    res.status(200).json({ success: true, message: 'Species deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
