const fetch = require('node-fetch');
const { connectDB, Review } = require('./db');

// Geoapify Places API categories: https://apidocs.geoapify.com/docs/places/#categories
const CATEGORY_MAP = {
  hotel: ['accommodation.hotel'],
  lodge: ['accommodation.guest_house', 'accommodation.motel', 'accommodation.hostel'],
  restaurant: ['catering.restaurant', 'catering.fast_food', 'catering.cafe']
};
const ALL_CATEGORIES = [...CATEGORY_MAP.hotel, ...CATEGORY_MAP.lodge, ...CATEGORY_MAP.restaurant];

function categorize(categories = []) {
  if (categories.some(c => CATEGORY_MAP.hotel.includes(c))) return 'hotel';
  if (categories.some(c => CATEGORY_MAP.lodge.includes(c))) return 'lodge';
  if (categories.some(c => CATEGORY_MAP.restaurant.includes(c))) return 'restaurant';
  return 'other';
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

exports.handler = async event => {
  try {
    const { lat, lng, radius = '1500', category } = event.queryStringParameters || {};
    if (!lat || !lng) {
      return { statusCode: 400, body: JSON.stringify({ error: 'lat and lng query parameters are required' }) };
    }

    const apiKey = process.env.GEOAPIFY_KEY;
    if (!apiKey) throw new Error('GEOAPIFY_KEY environment variable is not set');

    // Geoapify's circle filter becomes unreliable above ~50km, so we cap it here
    // even if the frontend offers larger options (e.g. 100km selections use 50km).
    const safeRadius = Math.min(parseInt(radius, 10) || 1500, 50000);

    const categories = (CATEGORY_MAP[category] || ALL_CATEGORIES).join(',');
    const url =
      `https://api.geoapify.com/v2/places?categories=${categories}` +
      `&filter=circle:${lng},${lat},${safeRadius}` +
      `&bias=proximity:${lng},${lat}` +
      `&limit=40&apiKey=${apiKey}`;

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Geoapify responded with ${res.status}`);
    const data = await res.json();

    let places = (data.features || [])
      .filter(f => f.properties && f.properties.name)
      .map(f => {
        const p = f.properties;
        return {
          placeId: p.place_id,
          name: p.name,
          category: categorize(p.categories),
          lat: p.lat,
          lng: p.lon,
          address: p.formatted || p.address_line2 || 'Address not available',
          distanceMeters: Math.round(haversineMeters(parseFloat(lat), parseFloat(lng), p.lat, p.lon))
        };
      });

    await connectDB();
    const placeIds = places.map(p => p.placeId);
    const stats = await Review.aggregate([
      { $match: { placeId: { $in: placeIds } } },
      { $group: { _id: '$placeId', avgRating: { $avg: '$rating' }, avgPrice: { $avg: '$price' }, reviewCount: { $sum: 1 } } }
    ]);
    const statsMap = Object.fromEntries(stats.map(s => [s._id, s]));

    places = places
      .map(p => {
        const s = statsMap[p.placeId];
        return {
          ...p,
          avgRating: s ? Number(s.avgRating.toFixed(1)) : null,
          avgPrice: s && s.avgPrice ? Number(s.avgPrice.toFixed(2)) : null,
          reviewCount: s ? s.reviewCount : 0
        };
      })
      .sort((a, b) => a.distanceMeters - b.distanceMeters);

    return { statusCode: 200, body: JSON.stringify({ count: places.length, results: places }) };
  } catch (err) {
    console.error('nearby function error:', err);
    return { statusCode: 500, body: JSON.stringify({ error: 'Could not fetch nearby places right now.' }) };
  }
};