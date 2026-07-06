const mongoose = require('mongoose');

// Schema for a Star Wars film
const filmSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    episode_id: {
      type: Number,
      required: [true, 'Episode ID is required'],
    },
    opening_crawl: {
      type: String,
      default: '',
    },
    director: {
      type: String,
      required: [true, 'Director is required'],
      trim: true,
    },
    producer: {
      type: String,
      default: '',
    },
    release_date: {
      type: String,
      default: '',
    },
    characters: {
      type: [String], // Array of people URLs/IDs
      default: [],
    },
    planets: {
      type: [String],
      default: [],
    },
    starships: {
      type: [String],
      default: [],
    },
    vehicles: {
      type: [String],
      default: [],
    },
    species: {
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

module.exports = mongoose.model('Film', filmSchema);
