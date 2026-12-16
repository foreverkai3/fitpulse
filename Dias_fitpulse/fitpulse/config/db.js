const mongoose = require('mongoose');

/**
 * Connects Mongoose to MongoDB using the connection string from .env.
 * If the connection fails we stop the process with a clear message,
 * because the app cannot work without a database.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is missing. Copy .env.example to .env and fill it in.');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  }

  // Log (but do not crash on) errors that happen after the first connection.
  mongoose.connection.on('error', (err) => console.error('MongoDB error:', err.message));
}

module.exports = connectDB;
