const mongoose = require('mongoose');

// Schema for a Star Wars planet
const planetSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    rotation_period: {
      type: String,
      default: 'unknown',
    },
    orbital_period: {
      type: String,
      default: 'unknown',
    },
    diameter: {
      type: String,
      default: 'unknown',
    },
    climate: {
      type: String,
      default: 'unknown',
    },
    gravity: {
      type: String,
      default: 'unknown',
    },
    terrain: {
      type: String,
      default: 'unknown',
    },
    surface_water: {
      type: String,
      default: 'unknown',
    },
    population: {
      type: String,
      default: 'unknown',
    },
    residents: {
      type: [String], // Array of people URLs/IDs
      default: [],
    },
    films: {
      type: [String],
      default: [],
    },
    url: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Planet', planetSchema);
