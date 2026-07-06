const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');

const router = express.Router();

/**
 * POST /api/auth/login
 *
 * Accepts username and password.
 * If credentials match the hardcoded admin, returns a JWT token.
 * No registration system — credentials are stored in .env
 */
router.post(
  '/login',
  [
    // Validate that username and password are provided
    body('username').notEmpty().withMessage('Username is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
      });
    }

    const { username, password } = req.body;

    // Compare with hardcoded admin credentials from .env
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const adminPassword = process.env.ADMIN_PASSWORD || 'password';

    if (username !== adminUsername || password !== adminPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password',
      });
    }

    // Create JWT payload
    const payload = {
      username: username,
      role: 'admin',
    };

    // Sign the token with the secret key and set expiry
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });

    // Return the token to the client
    res.status(200).json({
      success: true,
      message: 'Login successful',
      token: token,
    });
  }
);

module.exports = router;
