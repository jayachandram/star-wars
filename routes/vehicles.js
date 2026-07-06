const express = require('express');
const { body, validationResult } = require('express-validator');
const Vehicle = require('../models/Vehicle');
const { protect } = require('../middleware/auth');
const { appendExcelRow, sendResendEmail } = require('../utils/notify');

const router = express.Router();

const vehicleValidation = [
  body('name').notEmpty().withMessage('Name is required').trim(),
];

/**
 * GET /api/vehicles
 * Supports: ?search=speeder  ?vehicle_class=wheeled  ?page=1&limit=5
 */
router.get('/', async (req, res, next) => {
  try {
    const { search, vehicle_class, manufacturer, page = 1, limit = 10 } = req.query;
    const filter = {};

    if (search) filter.name = { $regex: search, $options: 'i' };
    if (vehicle_class) filter.vehicle_class = { $regex: vehicle_class, $options: 'i' };
    if (manufacturer) filter.manufacturer = { $regex: manufacturer, $options: 'i' };

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const total = await Vehicle.countDocuments(filter);

    const vehicles = await Vehicle.find(filter)
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: vehicles.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: vehicles,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/vehicles/:id
 */
router.get('/:id', async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }
    res.status(200).json({ success: true, data: vehicle });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/vehicles — Protected
 */
router.post('/', protect, vehicleValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const vehicle = await Vehicle.create(req.body);

    try {
      await sendResendEmail('Vehicle', vehicle);
      await appendExcelRow('Vehicle', vehicle);
    } catch (notifyErr) {
      console.error('Notification failed for new vehicle:', notifyErr);
    }

    res.status(201).json({ success: true, message: 'Vehicle created successfully', data: vehicle });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/vehicles/:id — Protected
 */
router.put('/:id', protect, vehicleValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }
    res.status(200).json({ success: true, message: 'Vehicle updated successfully', data: vehicle });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/vehicles/:id — Protected
 */
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findByIdAndDelete(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }
    res.status(200).json({ success: true, message: 'Vehicle deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
