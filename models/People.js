const mongoose = require('mongoose');

// Schema for a Star Wars character (Person)
const peopleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'], // Required field
      trim: true,
    },
    height: {
      type: String,
      default: 'unknown',
    },
    mass: {
      type: String,
      default: 'unknown',
    },
    hair_color: {
      type: String,
      default: 'unknown',
    },
    skin_color: {
      type: String,
      default: 'unknown',
    },
    eye_color: {
      type: String,
      default: 'unknown',
    },
    birth_year: {
      type: String,
      default: 'unknown',
    },
    gender: {
      type: String,
      default: 'unknown',
    },
    homeworld: {
      type: String,
      default: '',
    },
    films: {
      type: [String], // Array of film references (URLs or IDs)
      default: [],
    },
    species: {
      type: [String],
      default: [],
    },
    vehicles: {
      type: [String],
      default: [],
    },
    starships: {
      type: [String],
      default: [],
    },
    url: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

module.exports = mongoose.model('People', peopleSchema);
