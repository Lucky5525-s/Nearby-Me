# Nearby Me (Netlify version)

One free service for everything: static site + backend, both on Netlify.
No Render, no separate backend to manage.

- **Frontend:** `index.html`, `style.css`, `app.js` — plain HTML/CSS/JS
- **Backend:** `functions/nearby.js` and `functions/reviews.js` — Netlify Functions
  (small serverless Node.js functions, run automatically by Netlify)
- **Database:** MongoDB Atlas (free tier), reached from the functions
- **Place data:** OpenStreetMap Overpass API (free, real hotels/lodges/restaurants)
- **Ratings/prices:** submitted by users, stored in MongoDB, averaged per place

## 1. Free database — MongoDB Atlas
1. https://www.mongodb.com/cloud/atlas/register → create a free M0 cluster
2. Add a database user + password
3. Network Access → allow access from anywhere (0.0.0.0/0)
4. Copy the connection string — you'll paste it into Netlify in step 3 below

## 2. Push this folder to GitHub
```bash
cd nearby-me-netlify
git init
git add .
git commit -m "Initial commit: Nearby Me"
```
Create a new empty repo at https://github.com/new (name it `nearby-me`), then:
```bash
git remote add origin https://github.com/<your-username>/nearby-me.git
git branch -M main
git push -u origin main
```

## 3. Deploy to Netlify
1. Go to https://app.netlify.com → "Add new site" → "Import an existing project"
2. Connect your GitHub account and pick the `nearby-me` repo
3. Netlify auto-detects `netlify.toml` — no build settings needed, just click Deploy
4. Once deployed, go to Site configuration → Environment variables → add:
   - `MONGO_URI` = the connection string from step 1
5. Trigger a redeploy (Deploys tab → "Trigger deploy") so the functions pick up the variable

You now have **one URL** (e.g. `https://nearby-me.netlify.app`) that serves the
whole app — frontend and backend included. No CORS issues, no second service.

## 4. Install it on your phone
Open your Netlify URL in Chrome (Android) or Safari (iPhone) →
"Add to Home screen" / "Install app". Works immediately, free, no Play Store needed.

## 5. Get it into Google search
1. https://search.google.com/search-console → add your Netlify URL as a property
2. Verify ownership (Netlify domains verify instantly via the HTML tag method)
3. "URL Inspection" → paste your homepage URL → "Request Indexing"
4. Usually shows up in search within a few days to two weeks

## 6. (Optional) Google Play Store listing
Costs a one-time $25 Google fee. Use https://www.pwabuilder.com — paste your
Netlify URL, it packages this PWA into an Android app for you to upload to
Play Console. Not required — step 4 already installs it like an app for free.

## Local testing (optional)
```bash
npm install -g netlify-cli
cd nearby-me-netlify
netlify dev
```
This runs the site and functions locally at http://localhost:8888, using a
`.env` file (create one with `MONGO_URI=...`) for the database connection.
