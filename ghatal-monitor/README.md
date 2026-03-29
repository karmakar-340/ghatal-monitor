# 🛰️ Ghatal Monitor — Hometown Watch App

A live satellite + weather monitoring dashboard for **Ghatal, West Bengal, India**.

## Features
- 🗺️ Real satellite map of Ghatal (ESRI imagery)
- 🌡️ Live weather — temperature, humidity, rainfall, wind
- 🌊 Flood risk index (Shilabati & Kansai rivers)
- 🛰️ Satellite visibility based on cloud cover
- 📅 Change detection (NDVI simulation)
- ⚡ Smart situation alerts

---

## Quick Start (2 steps)

### Step 1 — Get a free API key
1. Go to [https://openweathermap.org/api](https://openweathermap.org/api)
2. Click **"Sign Up"** — it's free
3. After signing up, go to **API Keys** tab
4. Copy your key (looks like: `4d8fb5b93d4af21d66a2948a49d4b920`)

### Step 2 — Add your key
Open `app.js` and find line 12:
```js
apiKey: 'YOUR_API_KEY_HERE',
```
Replace `YOUR_API_KEY_HERE` with your actual key.

---

## Run Locally

### Option A — Python (easiest, no install needed)
```bash
# Python 3
cd ghatal-monitor
python -m http.server 8080
```
Then open: **http://localhost:8080**

### Option B — Node.js
```bash
npx serve .
```
Then open the URL it shows.

### Option C — VS Code
Install the **Live Server** extension, right-click `index.html` → **Open with Live Server**

---

## Why do I need a local server?
Modern browsers block direct `file://` access to APIs for security. A local server (even Python's) fixes this in one command.

---

## Upgrade Ideas
- 🌊 Add **IMD flood alerts API** (India Meteorological Department)
- 🛰️ Connect **ESA Copernicus / Sentinel Hub API** for real NDVI satellite images
- 📱 Convert to a **PWA** so it works as a phone app
- 🔔 Add **push notifications** when flood risk crosses a threshold
- 📷 Add an IP camera feed from your Ghatal home

---

## Files
```
ghatal-monitor/
├── index.html   — Main page
├── style.css    — All styling
├── app.js       — Weather API + map + logic
└── README.md    — This file
```

---

Built with ❤️ for Ghatal, Paschim Medinipur, West Bengal
