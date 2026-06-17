const mongoose = require('mongoose');
require('dotenv').config();

const uri = process.env.MONGO_URI;
if (!uri) {
  console.error('Error: MONGO_URI is not set in .env');
  process.exit(1);
}

const confirm = process.argv.includes('--yes') || process.argv.includes('-y');
if (!confirm) {
  console.error('This script will erase the SprintMind MongoDB database.');
  console.error('Run with: node reset_database.js --yes');
  process.exit(1);
}

(async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    const db = mongoose.connection.db;
    console.log('Connected:', uri);

    const collections = await db.listCollections().toArray();
    if (!collections.length) {
      console.log('No collections found. Database already empty.');
    } else {
      console.log('Dropping database and all collections...');
      await db.dropDatabase();
      console.log('Database dropped successfully. All data removed.');
    }

    console.log('Done. You can now restart the backend and create users/projects from scratch.');
    process.exit(0);
  } catch (err) {
    console.error('Reset failed:', err);
    process.exit(1);
  }
})();
