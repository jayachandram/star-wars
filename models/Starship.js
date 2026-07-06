const mongoose = require('mongoose');

// Schema for a Star Wars starship
const starshipSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    model: {
      type: String,
      default: 'unknown',
    },
    manufacturer: {
      type: String,
      default: 'unknown',
    },
    cost_in_credits: {
      type: String,
      default: 'unknown',
    },
    length: {
      type: String,
      default: 'unknown',
    },
    max_atmosphering_speed: {
      type: String,
      default: 'unknown',
    },
    crew: {
      type: String,
      default: 'unknown',
    },
    passengers: {
      type: String,
      default: 'unknown',
    },
    cargo_capacity: {
      type: String,
      default: 'unknown',
    },
    consumables: {
      type: String,
      default: 'unknown',
    },
    hyperdrive_rating: {
      type: String,
      default: 'unknown',
    },
    MGLT: {
      type: String,
      default: 'unknown',
    },
    starship_class: {
      type: String,
      default: 'unknown',
    },
    pilots: {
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

module.exports = mongoose.model('Starship', starshipSchema);
