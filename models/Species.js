const mongoose = require('mongoose');

// Schema for a Star Wars species
const speciesSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    classification: {
      type: String,
      default: 'unknown',
    },
    designation: {
      type: String,
      default: 'unknown',
    },
    average_height: {
      type: String,
      default: 'unknown',
    },
    skin_colors: {
      type: String,
      default: 'unknown',
    },
    hair_colors: {
      type: String,
      default: 'unknown',
    },
    eye_colors: {
      type: String,
      default: 'unknown',
    },
    average_lifespan: {
      type: String,
      default: 'unknown',
    },
    homeworld: {
      type: String,
      default: '',
    },
    language: {
      type: String,
      default: 'unknown',
    },
    people: {
      type: [String], // Array of people URLs/IDs belonging to this species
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

module.exports = mongoose.model('Species', speciesSchema);
