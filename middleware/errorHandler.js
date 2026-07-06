/**
 * Global Error Handler Middleware
 *
 * This middleware catches all errors passed via next(err) from route handlers.
 * It sends a consistent JSON error response with the appropriate HTTP status code.
 *
 * Must be registered AFTER all routes in server.js.
 */
const errorHandler = (err, req, res, next) => {
  // Log the error stack trace to the console for debugging
  console.error('❌ Error:', err.stack);

  // Use the status code from the error object, or default to 500
  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    // Only show error stack in development mode
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
