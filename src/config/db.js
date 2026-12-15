const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the configured URI.
 * @param {string} [uri]
 * @returns {Promise<typeof mongoose>}
 */
async function connectDB(uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecommerce_db') {
  const conn = await mongoose.connect(uri);
  return conn;
}

module.exports = connectDB;
