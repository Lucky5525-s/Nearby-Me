const fetch = require('node-fetch');

exports.handler = async event => {
  try {
    const { query } = event.queryStringParameters || {};
    if (!query || !query.trim()) {
      return { statusCode: 400, body: JSON.stringify({ error: 'query parameter is required' }) };
    }

    const apiKey = process.env.GEOAPIFY_KEY;
    if (!apiKey) throw new Error('GEOAPIFY_KEY environment variable is not set');

    const url = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(query)}&limit=1&apiKey=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Geoapify geocoding responded with ${res.status}`);
    const data = await res.json();

    const feature = data.features && data.features[0];
    if (!feature) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Location not found. Try a different search.' }) };
    }

    const [lng, lat] = feature.geometry.coordinates;
    return {
      statusCode: 200,
      body: JSON.stringify({
        lat,
        lng,
        label: feature.properties.formatted
      })
    };
  } catch (err) {
    console.error('geocode function error:', err);
    return { statusCode: 500, body: JSON.stringify({ error: 'Could not search that location right now.' }) };
  }
};
