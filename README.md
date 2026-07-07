# Nearby Me

A free web app that detects a user's location and shows nearby hotels, lodges,
and restaurants — with crowdsourced ratings and prices submitted by real users.

- **Frontend:** plain HTML/CSS/JS
- **Backend:** Node.js + Express + MongoDB
- **Place data:** OpenStreetMap Overpass API (free, no key required)
- **Ratings/prices:** crowdsourced and stored in MongoDB

## How it works
1. User taps "Use My Location" → browser Geolocation API gets lat/lng.
2. Frontend calls the backend `/api/nearby` endpoint.
3. Backend queries OpenStreetMap for real hotels/lodges/restaurants near that point.
4. Backend merges in average rating/price from MongoDB (submitted by past users).
5. Users can rate a place and enter what they paid — this feeds future price comparisons.

**Important honesty note:** there is no free, real-time source of hotel/restaurant
prices anywhere (Booking.com, Google, etc. all require paid commercial API
contracts). This app's price data is real, just crowdsourced instead of scraped —
it gets more accurate as more people use it, like early Yelp/TripAdvisor did.

---

## 1. Run it locally

### Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env and paste your MongoDB Atlas connection string
npm start
```

### Frontend
Just open `frontend/index.html` in a browser, or serve it:
```bash
cd frontend
npx serve .
```
Update `API_BASE_URL` in `frontend/app.js` to match your backend URL.

---

## 2. Put it online for free (so anyone, anywhere can use it)

### Step A — Free database: MongoDB Atlas
1. Go to https://www.mongodb.com/cloud/atlas/register
2. Create a free "M0" cluster.
3. Add a database user + password.
4. Under Network Access, allow access from anywhere (0.0.0.0/0).
5. Copy the connection string into your backend `.env` as `MONGO_URI`.

### Step B — Free backend hosting: Render
1. Push the `backend` folder to a GitHub repo.
2. Go to https://render.com → New → Web Service → connect your repo.
3. Build command: `npm install`, Start command: `npm start`.
4. Add environment variables `MONGO_URI` and `FRONTEND_ORIGIN` in Render's dashboard.
5. Deploy — Render gives you a free URL like `https://nearby-me-api.onrender.com`.

### Step C — Free frontend hosting: Netlify or Vercel
1. Update `API_BASE_URL` in `app.js` to your Render backend URL.
2. Push the `frontend` folder to GitHub (or drag-and-drop the folder into
   https://app.netlify.com/drop).
3. You'll get a free public URL like `https://nearby-me.netlify.app`.
4. Optional: buy a custom domain (e.g. `nearbyme.app`) and point it at Netlify —
   domains are the one part of this that isn't free (~$10–15/year).

### Step D — Get it onto Google
Being live on the internet doesn't automatically make Google show it. To speed
that up (usually a few days to a couple weeks):
1. Go to https://search.google.com/search-console
2. Add your Netlify/custom domain as a property and verify ownership.
3. Submit your site URL for indexing under "URL Inspection" → "Request Indexing".
4. Make sure `index.html`'s `<title>` and `<meta name="description">` (already
   included) clearly describe the app — this is what shows in search results.

---

## 3. Install it as an app on your phone (free, works today)

The frontend is already set up as a **Progressive Web App (PWA)** — it has a
`manifest.json`, icons, and a service worker. Once it's deployed (Step C above):

**Android (Chrome):**
1. Open your deployed site URL in Chrome.
2. Tap the ⋮ menu → "Add to Home screen" / "Install app".
3. It now opens full-screen from your home screen, with an icon, like a real app.

**iPhone (Safari):**
1. Open the site in Safari.
2. Tap the Share icon → "Add to Home Screen".

This costs nothing and doesn't need Google Play at all — it behaves like an
installed app immediately.

## 4. Publishing on the Google Play Store (optional, not free)

If you specifically want it listed in the Play Store:
1. Google charges a **one-time $25 registration fee** for a Play Console developer
   account: https://play.google.com/console/signup
2. Wrap the PWA into an Android package using a free tool like
   [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) (Google's own
   official tool for turning a PWA into an Android app) or
   [PWABuilder](https://www.pwabuilder.com) — paste your deployed URL and it
   generates the Android package for you.
3. Upload the generated `.aab` file to Play Console and fill in your store
   listing (screenshots, description, privacy policy).
4. Google reviews it — usually a few days to ~2 weeks for a new developer account.

You do **not** need this step to have a working "app" on your phone — Step 3
(PWA install) already gives users that experience for free.

## 5. Push this project to GitHub

```bash
cd nearby-me
git init
git add .
git commit -m "Initial commit: Nearby Me app"
```

Then on https://github.com → New repository → name it `nearby-me` → don't
initialize with a README (you already have one) → create.

GitHub will show you commands like this — run them:
```bash
git remote add origin https://github.com/<your-username>/nearby-me.git
git branch -M main
git push -u origin main
```

Your `.env` file (with your real database password) is excluded automatically
by `.gitignore` — only `.env.example` gets pushed, so your credentials stay
private.

## Notes / next steps you may want
- HTTPS is handled automatically by Render and Netlify.
- If you want app-store-style reliability for hotel data specifically, Google
  Places API works far better than OpenStreetMap but isn't free at scale (it has
  a limited free monthly credit, then charges per request).
- Consider rate-limiting the `/api/reviews` endpoint later to prevent spam once
  real users start using it.
