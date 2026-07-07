const mongoose = require('mongoose');

// Netlify Functions reuse warm containers between invocations, so we cache
// the connection instead of reconnecting on every request.
let cached = global._mongooseConn;
if (!cached) cached = global._mongooseConn = { conn: null, promise: null };

async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    const uri = process.env.MONGO_URI;
    if (!uri) throw new Error('MONGO_URI environment variable is not set');
    cached.promise = mongoose.connect(uri).then(m => m);
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

const reviewSchema = new mongoose.Schema({
  placeId: { type: String, required: true, index: true },
  placeName: { type: String, required: true },
  category: { type: String, enum: ['hotel', 'lodge', 'restaurant', 'other'], default: 'other' },
  rating: { type: Number, min: 1, max: 5, required: true },
  price: { type: Number, min: 0 },
  currency: { type: String, default: 'INR' },
  comment: { type: String, maxlength: 500 },
  createdAt: { type: Date, default: Date.now }
});

const Review = mongoose.models.Review || mongoose.model('Review', reviewSchema);

module.exports = { connectDB, Review };
