const { connectDB, Review } = require('./db');

exports.handler = async event => {
  try {
    await connectDB();

    if (event.httpMethod === 'POST') {
      const { placeId, placeName, category, rating, price, currency, comment } = JSON.parse(event.body || '{}');
      if (!placeId || !placeName || !rating) {
        return { statusCode: 400, body: JSON.stringify({ error: 'placeId, placeName, and rating are required' }) };
      }
      if (rating < 1 || rating > 5) {
        return { statusCode: 400, body: JSON.stringify({ error: 'rating must be between 1 and 5' }) };
      }
      const review = await Review.create({ placeId, placeName, category, rating, price, currency, comment });
      return { statusCode: 201, body: JSON.stringify(review) };
    }

    if (event.httpMethod === 'GET') {
      const { placeId } = event.queryStringParameters || {};
      if (!placeId) {
        return { statusCode: 400, body: JSON.stringify({ error: 'placeId query parameter is required' }) };
      }
      const reviews = await Review.find({ placeId }).sort({ createdAt: -1 }).limit(50);
      return { statusCode: 200, body: JSON.stringify(reviews) };
    }

    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  } catch (err) {
    console.error('reviews function error:', err);
    return { statusCode: 500, body: JSON.stringify({ error: 'Could not process your request right now.' }) };
  }
};
