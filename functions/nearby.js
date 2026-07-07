const fetch = require('node-fetch');
const { connectDB, Review } = require('./db');

const CATEGORY_TAGS = {
  hotel: ['tourism=hotel'],
  lodge: ['tourism=guest_house', 'tourism=hostel', 'tourism=motel'],
  restaurant: ['amenity=restaurant', 'amenity=fast_food', 'amenity=cafe']
};
const ALL_TAGS = [...CATEGORY_TAGS.hotel, ...CATEGORY_TAGS.lodge, ...CATEGORY_TAGS.restaurant];

function buildOverpassQuery(lat, lng, radius, category) {
  const tags = CATEGORY_TAGS[category] || ALL_TAGS;
  const clauses = tags.map(tag => {
    const [key, value] = tag.split('=');
    return `node["${key}"="${value}"](around:${radius},${lat},${lng});`;
  }).join('\n');
  return `[out:json][timeout:25];(${clauses});out body;`;
}

function categorize(tags) {
  if (tags.tourism === 'hotel') return 'hotel';
  if (['guest_house', 'hostel', 'motel'].includes(tags.tourism)) return 'lodge';
  if (tags.amenity) return 'restaurant';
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

    const overpassRes = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: buildOverpassQuery(lat, lng, radius, category)
    });
    if (!overpassRes.ok) throw new Error(`Overpass API responded with ${overpassRes.status}`);
    const data = await overpassRes.json();

    let places = data.elements
      .filter(el => el.tags && el.tags.name)
      .map(el => ({
        placeId: `node/${el.id}`,
        name: el.tags.name,
        category: categorize(el.tags),
        lat: el.lat,
        lng: el.lon,
        address:
          [el.tags['addr:housenumber'], el.tags['addr:street'], el.tags['addr:city']]
            .filter(Boolean)
            .join(', ') || 'Address not available',
        distanceMeters: Math.round(haversineMeters(parseFloat(lat), parseFloat(lng), el.lat, el.lon))
      }));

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
