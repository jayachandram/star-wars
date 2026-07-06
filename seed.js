/**
 * seed.js — Database Seeder
 *
 * Fetches real Star Wars data from swapi.info and saves it to MongoDB.
 * Run this once to populate your database:
 *
 *   node seed.js
 *
 * This will:
 *   1. Connect to MongoDB
 *   2. Clear all existing records in each collection
 *   3. Fetch data from the real SWAPI (swapi.info)
 *   4. Insert all records into your local MongoDB
 */

require('dotenv').config();
const mongoose = require('mongoose');

// Import all models
const People   = require('./models/People');
const Planet   = require('./models/Planet');
const Film     = require('./models/Film');
const Starship = require('./models/Starship');
const Vehicle  = require('./models/Vehicle');
const Species  = require('./models/Species');

// ─── SWAPI Source URLs ────────────────────────────────────────────────────────

const SWAPI_URLS = {
  people:    'https://swapi.info/api/people',
  planets:   'https://swapi.info/api/planets',
  films:     'https://swapi.info/api/films',
  starships: 'https://swapi.info/api/starships',
  vehicles:  'https://swapi.info/api/vehicles',
  species:   'https://swapi.info/api/species',
};

// Map resource name → Mongoose model
const MODELS = {
  people:    People,
  planets:   Planet,
  films:     Film,
  starships: Starship,
  vehicles:  Vehicle,
  species:   Species,
};

// ─── Fetch Helper ─────────────────────────────────────────────────────────────

/**
 * Fetch all records from a SWAPI endpoint.
 * swapi.info returns the full array directly (no pagination wrapper).
 */
async function fetchFromSWAPI(url) {
  console.log(`  📡 Fetching: ${url}`);

  // Use dynamic import for node-fetch compatibility, or the built-in fetch (Node 18+)
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url} — Status: ${response.status}`);
  }

  const data = await response.json();

  // swapi.info returns an array directly
  if (Array.isArray(data)) {
    return data;
  }

  // Fallback: if it returns { results: [...] }
  if (data.results) {
    return data.results;
  }

  return [];
}

// ─── Seed Function ────────────────────────────────────────────────────────────

async function seedResource(resourceName) {
  const Model = MODELS[resourceName];
  const url   = SWAPI_URLS[resourceName];

  // Fetch data from SWAPI
  const records = await fetchFromSWAPI(url);
  console.log(`  ✅ Fetched ${records.length} ${resourceName}`);

  // Clear existing records in this collection
  await Model.deleteMany({});
  console.log(`  🗑  Cleared existing ${resourceName} from DB`);

  // Insert all fetched records
  // We strip the SWAPI 'url' field and let MongoDB assign its own _id
  const cleaned = records.map((item) => {
    const doc = { ...item };
    // Remove 'url' conflicts if any — we store it as-is for reference
    return doc;
  });

  await Model.insertMany(cleaned, { ordered: false });
  console.log(`  💾 Inserted ${cleaned.length} ${resourceName} into MongoDB\n`);
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n🚀 Star Wars DB Seeder');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Connect to MongoDB
  console.log('📦 Connecting to MongoDB...');
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected!\n');

  // Seed each resource one by one
  const resources = Object.keys(SWAPI_URLS);

  for (const resource of resources) {
    console.log(`⭐ Seeding: ${resource.toUpperCase()}`);
    try {
      await seedResource(resource);
    } catch (err) {
      console.error(`  ❌ Error seeding ${resource}:`, err.message);
    }
  }

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ Seeding complete! Your database now has real Star Wars data.');
  console.log('   Run `npm start` and open http://localhost:5000\n');

  // Close the database connection
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Seeder failed:', err);
  process.exit(1);
});
