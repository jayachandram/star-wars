const jwt = require('jsonwebtoken');

/**
 * JWT Authentication Middleware
 *
 * This middleware checks if the incoming request has a valid JWT token
 * in the Authorization header (Bearer token format).
 *
 * Usage: Add `protect` as a middleware to any route you want to secure.
 * Example: router.post('/', protect, createSomething);
 */
const protect = (req, res, next) => {
  // Get the Authorization header from the request
  const authHeader = req.headers['authorization'];

  // Check if the Authorization header exists and starts with "Bearer "
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No token provided. Please log in.',
    });
  }

  // Extract the token part (after "Bearer ")
  const token = authHeader.split(' ')[1];

  try {
    // Verify the token using the JWT secret from environment variables
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach the decoded user info to the request object
    // This makes req.user available in the protected route handler
    req.user = decoded;

    // Continue to the next middleware or route handler
    next();
  } catch (err) {
    // Token is invalid or expired
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token. Please log in again.',
    });
  }
};

module.exports = { protect };
