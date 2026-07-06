// Load environment variables from .env file
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

// Import route files
const authRoutes = require('./routes/auth');
const peopleRoutes = require('./routes/people');
const planetsRoutes = require('./routes/planets');
const filmsRoutes = require('./routes/films');
const starshipsRoutes = require('./routes/starships');
const vehiclesRoutes = require('./routes/vehicles');
const speciesRoutes = require('./routes/species');

// Import global error handler middleware
const errorHandler = require('./middleware/errorHandler');

// Create Express app
const app = express();

// ─── Middleware ─────────────────────────────────────────────────────────────

// Enable CORS for all origins (useful during development)
app.use(cors());

// Parse incoming JSON request bodies
app.use(express.json());

// Parse URL-encoded bodies (form data)
app.use(express.urlencoded({ extended: false }));

// Serve static frontend files from the "public" folder
app.use(express.static(path.join(__dirname, 'public')));

// ─── Routes ─────────────────────────────────────────────────────────────────

// Authentication route (login)
app.use('/api/auth', authRoutes);

// Resource routes
app.use('/api/people', peopleRoutes);
app.use('/api/planets', planetsRoutes);
app.use('/api/films', filmsRoutes);
app.use('/api/starships', starshipsRoutes);
app.use('/api/vehicles', vehiclesRoutes);
app.use('/api/species', speciesRoutes);

// ─── Frontend Fallback ───────────────────────────────────────────────────────

// Serve login page at root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Serve dashboard page
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// ─── Global Error Handler ────────────────────────────────────────────────────

// Must be after all routes
app.use(errorHandler);

// ─── Database & Server Start ─────────────────────────────────────────────────

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

// Connect to MongoDB, then start the server
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected successfully');
    app.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1); // Exit the process if DB connection fails
  });
