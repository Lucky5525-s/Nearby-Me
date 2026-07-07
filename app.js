// Same-domain API — Netlify Functions, no separate backend server needed
const API_BASE_URL = '/api';

const locateBtn = document.getElementById('locateBtn');
const manualLocationInput = document.getElementById('manualLocationInput');
const manualSearchBtn = document.getElementById('manualSearchBtn');
const categorySelect = document.getElementById('categorySelect');
const radiusSelect = document.getElementById('radiusSelect');
const sortSelect = document.getElementById('sortSelect');
const statusMsg = document.getElementById('statusMsg');
const resultsEl = document.getElementById('results');

const modal = document.getElementById('reviewModal');
const modalPlaceName = document.getElementById('modalPlaceName');
const ratingInput = document.getElementById('ratingInput');
const priceInput = document.getElementById('priceInput');
const commentInput = document.getElementById('commentInput');
const submitReviewBtn = document.getElementById('submitReviewBtn');
const closeModalBtn = document.getElementById('closeModalBtn');

let currentCoords = null;
let currentResults = [];
let activePlace = null;

locateBtn.addEventListener('click', locateAndSearch);
manualSearchBtn.addEventListener('click', searchManualLocation);
manualLocationInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') searchManualLocation();
});

document.querySelectorAll('.city-chip').forEach(btn => {
  btn.addEventListener('click', () => {
    currentCoords = { lat: parseFloat(btn.dataset.lat), lng: parseFloat(btn.dataset.lng) };
    manualLocationInput.value = btn.textContent;
    statusMsg.textContent = `Showing results near ${btn.textContent}`;
    fetchNearby();
  });
});
categorySelect.addEventListener('change', () => currentCoords && fetchNearby());
radiusSelect.addEventListener('change', () => currentCoords && fetchNearby());
sortSelect.addEventListener('change', renderResults);
closeModalBtn.addEventListener('click', closeModal);
submitReviewBtn.addEventListener('click', submitReview);

function locateAndSearch() {
  if (!navigator.geolocation) {
    statusMsg.textContent = 'Geolocation is not supported by your browser.';
    return;
  }
  statusMsg.textContent = 'Getting your location...';
  navigator.geolocation.getCurrentPosition(
    position => {
      currentCoords = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };
      fetchNearby();
    },
    error => {
      statusMsg.textContent = 'Could not get your location. Please allow location access and try again.';
      console.error(error);
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

async function searchManualLocation() {
  const query = manualLocationInput.value.trim();
  if (!query) {
    statusMsg.textContent = 'Please type a city, area, or address first.';
    return;
  }

  statusMsg.textContent = `Looking up "${query}"...`;
  try {
    const res = await fetch(`${API_BASE_URL}/geocode?query=${encodeURIComponent(query)}`);
    const data = await res.json();
    if (!res.ok) {
      statusMsg.textContent = data.error || 'Location not found. Try a different search.';
      return;
    }
    currentCoords = { lat: data.lat, lng: data.lng };
    statusMsg.textContent = `Showing results near ${data.label}`;
    fetchNearby();
  } catch (err) {
    console.error(err);
    statusMsg.textContent = 'Something went wrong searching that location. Please try again.';
  }
}

async function fetchNearby() {
  if (!currentCoords) return;
  statusMsg.textContent = 'Searching nearby places...';
  resultsEl.innerHTML = '';

  const params = new URLSearchParams({
    lat: currentCoords.lat,
    lng: currentCoords.lng,
    radius: radiusSelect.value,
    category: categorySelect.value
  });

  try {
    const res = await fetch(`${API_BASE_URL}/nearby?${params}`);
    if (!res.ok) throw new Error('Request failed');
    const data = await res.json();
    currentResults = data.results;
    statusMsg.textContent = `Found ${data.count} place(s) near you.`;
    renderResults();
  } catch (err) {
    console.error(err);
    statusMsg.textContent = 'Something went wrong fetching nearby places. Please try again.';
  }
}

function renderResults() {
  const sorted = [...currentResults].sort((a, b) => {
    if (sortSelect.value === 'rating') return (b.avgRating || 0) - (a.avgRating || 0);
    if (sortSelect.value === 'price') return (a.avgPrice ?? Infinity) - (b.avgPrice ?? Infinity);
    return a.distanceMeters - b.distanceMeters;
  });

  resultsEl.innerHTML = '';
  if (sorted.length === 0) {
    resultsEl.innerHTML = '<p class="no-data">No places found. Try a larger radius.</p>';
    return;
  }

  sorted.forEach(place => {
    const card = document.createElement('div');
    card.className = 'place-card';
    card.innerHTML = `
      <div class="airmail-stripe"></div>
      <div class="card-body">
        <span class="category-tag">${place.category}</span>
        <h3>${escapeHtml(place.name)}</h3>
        <p class="meta">${escapeHtml(place.address)}</p>
        <p class="meta">📏 ${(place.distanceMeters / 1000).toFixed(2)} km away</p>
        <p class="meta">
          ${place.avgRating ? `<span class="stars">${'★'.repeat(Math.round(place.avgRating))}${'☆'.repeat(5 - Math.round(place.avgRating))}</span> (${place.avgRating}/5, ${place.reviewCount} review${place.reviewCount === 1 ? '' : 's'})` : '<span class="no-data">No ratings yet</span>'}
        </p>
        <p class="meta">
          ${place.avgPrice ? `💰 Avg price: ₹${place.avgPrice}` : '<span class="no-data">No price data yet</span>'}
        </p>
      </div>
      <button class="rate-btn">Rate / Add Price</button>
    `;
    card.querySelector('.rate-btn').addEventListener('click', () => openModal(place));
    resultsEl.appendChild(card);
  });
}

function openModal(place) {
  activePlace = place;
  modalPlaceName.textContent = `Rate: ${place.name}`;
  ratingInput.value = '5';
  priceInput.value = '';
  commentInput.value = '';
  modal.classList.remove('hidden');
}

function closeModal() {
  modal.classList.add('hidden');
  activePlace = null;
}

async function submitReview() {
  if (!activePlace) return;
  const payload = {
    placeId: activePlace.placeId,
    placeName: activePlace.name,
    category: activePlace.category,
    rating: Number(ratingInput.value),
    price: priceInput.value ? Number(priceInput.value) : undefined,
    comment: commentInput.value || undefined
  };

  try {
    const res = await fetch(`${API_BASE_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to submit review');
    closeModal();
    statusMsg.textContent = 'Thanks! Your review was saved.';
    fetchNearby(); // refresh averages
  } catch (err) {
    console.error(err);
    alert('Could not submit your review. Please try again.');
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}