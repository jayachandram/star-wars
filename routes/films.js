const express = require('express');
const { body, validationResult } = require('express-validator');
const Film = require('../models/Film');
const { protect } = require('../middleware/auth');
const { appendExcelRow, sendResendEmail } = require('../utils/notify');

const router = express.Router();

// Validation rules for film — title, episode_id, and director are required
const filmValidation = [
  body('title').notEmpty().withMessage('Title is required').trim(),
  body('episode_id').notEmpty().withMessage('Episode ID is required').isNumeric().withMessage('Episode ID must be a number'),
  body('director').notEmpty().withMessage('Director is required').trim(),
];

/**
 * GET /api/films
 * Supports: ?search=new+hope  ?director=lucas  ?page=1&limit=5
 */
router.get('/', async (req, res, next) => {
  try {
    const { search, director, page = 1, limit = 10 } = req.query;
    const filter = {};

    // Films use "title" for search, not "name"
    if (search) filter.title = { $regex: search, $options: 'i' };
    if (director) filter.director = { $regex: director, $options: 'i' };

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const total = await Film.countDocuments(filter);

    const films = await Film.find(filter)
      .skip(skip)
      .limit(limitNum)
      .sort({ episode_id: 1 }); // Sort by episode number

    res.status(200).json({
      success: true,
      count: films.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: films,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/films/:id
 */
router.get('/:id', async (req, res, next) => {
  try {
    const film = await Film.findById(req.params.id);
    if (!film) {
      return res.status(404).json({ success: false, message: 'Film not found' });
    }
    res.status(200).json({ success: true, data: film });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/films — Protected
 */
router.post('/', protect, filmValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const film = await Film.create(req.body);

    try {
      await sendResendEmail('Film', film);
      await appendExcelRow('Film', film);
    } catch (notifyErr) {
      console.error('Notification failed for new film:', notifyErr);
    }

    res.status(201).json({ success: true, message: 'Film created successfully', data: film });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/films/:id — Protected
 */
router.put('/:id', protect, filmValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const film = await Film.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!film) {
      return res.status(404).json({ success: false, message: 'Film not found' });
    }
    res.status(200).json({ success: true, message: 'Film updated successfully', data: film });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/films/:id — Protected
 */
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const film = await Film.findByIdAndDelete(req.params.id);
    if (!film) {
      return res.status(404).json({ success: false, message: 'Film not found' });
    }
    res.status(200).json({ success: true, message: 'Film deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
