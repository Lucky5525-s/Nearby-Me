const mongoose = require('mongoose');

// Every place comes from OpenStreetMap and is identified by placeId (e.g. "node/12345").
// Reviews are crowdsourced: users submit what they actually experienced,
// and we average them per place to build ratings + price comparisons over time.
const reviewSchema = new mongoose.Schema({
  placeId: { type: String, required: true, index: true },
  placeName: { type: String, required: true },
  category: { type: String, enum: ['hotel', 'lodge', 'restaurant', 'other'], default: 'other' },
  rating: { type: Number, min: 1, max: 5, required: true },
  price: { type: Number, min: 0 }, // optional: what the user actually paid
  currency: { type: String, default: 'INR' },
  comment: { type: String, maxlength: 500 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Review', reviewSchema);
