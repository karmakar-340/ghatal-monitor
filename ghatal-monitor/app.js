// ─────────────────────────────────────────────
//  GHATAL MONITOR — app.js
// ─────────────────────────────────────────────

const CONFIG = {
  lat: 22.6667,
  lng: 87.7167,
  city: 'Ghatal',
  // ─────────────────────────────────────────────────────
  // PROXY MODE (recommended for public sharing):
  // Deploy ghatal-proxy to Vercel, then paste your
  // Vercel URL below. Leave apiKey empty.
  // Example: 'https://ghatal-proxy.vercel.app'
  proxyUrl: 'https://YOUR-PROXY.vercel.app',
  // ─────────────────────────────────────────────────────
  // DIRECT MODE (for local testing only):
  // Paste your OpenWeatherMap key here for localhost use.
  // Remove before sharing publicly!
  apiKey: '',
  // ─────────────────────────────────────────────────────
  refreshMs: 5 * 60 * 1000,
};

// ── LIVE STATUS ───────────────────────────────
// States: 'connecting' | 'live' | 'offline' | 'stale' | 'no-key'
let lastSuccessTime = null;
let fetchAttempted  = false;

function setLiveStatus(status) {
  const badge = document.getElementById('live-badge');
  const dot   = document.getElementById('live-dot');
  const label = document.getElementById('live-label');
  if (!badge) return;

  const styles = {
    'connecting': { border: '#64748b', bg: 'rgba(100,116,139,0.08)', dot: '#64748b', pulse: true,  text: 'CONNECTING…' },
    'live':       { border: '#00d4ff', bg: 'rgba(0,212,255,0.08)',   dot: '#00d4ff', pulse: true,  text: 'LIVE' },
    'offline':    { border: '#ef4444', bg: 'rgba(239,68,68,0.08)',   dot: '#ef4444', pulse: false, text: 'OFFLINE' },
    'stale':      { border: '#ff6b35', bg: 'rgba(255,107,53,0.08)', dot: '#ff6b35', pulse: false, text: 'STALE DATA' },
    'no-key':     { border: '#ff6b35', bg: 'rgba(255,107,53,0.08)', dot: '#ff6b35', pulse: false, text: 'NO API KEY' },
  };

  const s = styles[status] || styles['offline'];
  badge.style.borderColor      = s.border;
  badge.style.background       = s.bg;
  dot.style.background         = s.dot;
  dot.style.animationPlayState = s.pulse ? 'running' : 'paused';
  label.textContent            = s.text;
  label.style.color            = s.border;
}

// ── MAP SETUP ─────────────────────────────────
const map = L.map('map', {
  zoomControl: true,
  attributionControl: false,
}).setView([CONFIG.lat, CONFIG.lng], 13);

L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  { maxZoom: 19 }
).addTo(map);

const markerIcon = L.divIcon({
  html: `<div style="
    width:16px;height:16px;border-radius:50%;
    background:#00d4ff;border:3px solid white;
    box-shadow:0 0 0 5px rgba(0,212,255,0.3),0 0 12px rgba(0,212,255,0.5);
  "></div>`,
  iconSize: [16,16], iconAnchor: [8,8], className: '',
});

L.marker([CONFIG.lat, CONFIG.lng], { icon: markerIcon })
  .addTo(map)
  .bindPopup(`<b>Ghatal</b><br>${CONFIG.lat}°N ${CONFIG.lng}°E<br>Paschim Medinipur, WB`)
  .openPopup();

L.circle([CONFIG.lat-0.02, CONFIG.lng+0.035], { radius:1200, color:'#3b82f6', fillColor:'#3b82f6', fillOpacity:0.18, weight:1 })
  .addTo(map).bindTooltip('Shilabati river zone');
L.circle([CONFIG.lat+0.025, CONFIG.lng-0.02], { radius:900, color:'#60a5fa', fillColor:'#60a5fa', fillOpacity:0.15, weight:1 })
  .addTo(map).bindTooltip('Kansai river zone');
L.circle([CONFIG.lat, CONFIG.lng], { radius:3000, color:'#00d4ff', fillColor:'#00d4ff', fillOpacity:0.04, weight:0.8, dashArray:'5 5' })
  .addTo(map);

// ── WEATHER FETCH ─────────────────────────────
async function fetchWeather() {
  // Detect missing key AND missing proxy — show demo
  const hasProxy  = CONFIG.proxyUrl && !CONFIG.proxyUrl.includes('YOUR-PROXY');
  const hasApiKey = CONFIG.apiKey && CONFIG.apiKey !== 'YOUR_API_KEY_HERE';
  if (!hasProxy && !hasApiKey) {
    setLiveStatus('no-key');
    showDemoData();
    return;
  }

  setLiveStatus('connecting');

  // Use proxy if configured, otherwise fall back to direct API
  const useProxy = CONFIG.proxyUrl && !CONFIG.proxyUrl.includes('YOUR-PROXY');
  const url = useProxy
    ? `${CONFIG.proxyUrl}/api/weather?lat=${CONFIG.lat}&lon=${CONFIG.lng}`
    : `https://api.openweathermap.org/data/2.5/weather?lat=${CONFIG.lat}&lon=${CONFIG.lng}&appid=${CONFIG.apiKey}&units=metric`;

  try {
    const controller = new AbortController();
    const timeout    = setTimeout(() => controller.abort(), 8000);
    const response   = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) throw new Error(`API error ${response.status}`);
    const data = await response.json();

    lastSuccessTime = Date.now();
    fetchAttempted  = true;
    setLiveStatus('live');
    updateUI(data);

  } catch (err) {
    fetchAttempted = true;
    console.warn('Fetch failed:', err.message);

    if (lastSuccessTime) {
      // Had data before — mark stale, keep showing old data
      setLiveStatus('stale');
    } else {
      // First fetch failed — truly offline or network issue
      setLiveStatus('offline');
      showDemoData();
    }
  }
}

// Re-check every 10s: if we were offline and came back, refresh
setInterval(() => {
  if (!fetchAttempted) return;
  const isStaleOrOffline = document.getElementById('live-label')?.textContent !== 'LIVE';
  if (isStaleOrOffline && CONFIG.apiKey !== 'YOUR_API_KEY_HERE') {
    fetchWeather();
  }
}, 10000);

window.addEventListener('online',  fetchWeather);
window.addEventListener('offline', () => setLiveStatus('offline'));

// ── UPDATE UI ─────────────────────────────────
function updateUI(data) {
  setText('temp',       Math.round(data.main.temp));
  setText('humidity',   data.main.humidity);
  setText('wind',       Math.round(data.wind.speed * 3.6));
  setText('clouds',     data.clouds.all);
  setText('visibility', data.visibility ? (data.visibility/1000).toFixed(1) : '--');
  const rainVal = data.rain ? (data.rain['1h'] ?? 0).toFixed(1) : '0.0';
  setText('rain', rainVal);

  const desc = data.weather[0].description;
  setText('map-weather-tag', `🌤 ${Math.round(data.main.temp)}°C · ${cap(desc)}`);

  const clouds = data.clouds.all;
  setText('sky-val', clouds + '%');
  setText('sky-sub', `Cloud cover · ${cap(desc)}`);
  const skyDot = document.getElementById('sky-dot');
  const skyStatus = document.getElementById('sky-status');
  if (clouds < 30) {
    setColor('sky-val', 'var(--safe)');
    skyDot.style.background = 'var(--safe)'; skyStatus.style.color = 'var(--safe)';
    skyStatus.textContent = 'Clear skies — excellent satellite imagery quality';
  } else if (clouds < 65) {
    setColor('sky-val', 'var(--warn)');
    skyDot.style.background = 'var(--warn)'; skyStatus.style.color = 'var(--warn)';
    skyStatus.textContent = 'Partial cloud cover — optical imagery may be patchy';
  } else {
    setColor('sky-val', 'var(--danger)');
    skyDot.style.background = 'var(--danger)'; skyStatus.style.color = 'var(--danger)';
    skyStatus.textContent = 'Heavy cloud cover — optical view blocked';
  }

  const rainMm   = parseFloat(rainVal);
  const ndvi     = clamp(0.65-(rainMm*0.02)-(clouds/400), 0.20, 0.80).toFixed(2);
  const waterIdx = clamp(0.10+(rainMm*0.05)+(data.main.humidity>85?0.15:0.05), 0.05, 0.90).toFixed(2);
  setText('ndvi-val',  ndvi);
  setText('water-val', waterIdx);
  setColor('ndvi-val',  ndvi>0.5?'var(--safe)':ndvi>0.3?'var(--warn)':'var(--danger)');
  setColor('water-val', waterIdx>0.5?'var(--danger)':waterIdx>0.3?'var(--warn)':'var(--accent)');

  const floodScore = calcFloodScore(data);
  updateFloodUI(floodScore);
  buildAlerts(data, floodScore, clouds, rainMm);

  drawSatCanvas('canvas-old', 'dry',     20);
  drawSatCanvas('canvas-new', 'current', floodScore);
  setText('today-label', cap(data.weather[0].main));
  document.getElementById('today-label').style.color =
    floodScore>60?'var(--danger)':floodScore>35?'var(--warn)':'var(--safe)';

  setText('last-update', new Date().toLocaleTimeString('en-IN'));
}

// ── FLOOD RISK ────────────────────────────────
function calcFloodScore(data) {
  const rain = data.rain ? (data.rain['1h']??0) : 0;
  const hum  = data.main.humidity;
  const w    = data.weather[0].main;
  let s = 0;
  s += Math.min(50, rain*18);
  s += hum>90?30:hum>80?18:hum>70?8:2;
  s += w==='Thunderstorm'?25:w==='Rain'?15:w==='Drizzle'?5:0;
  s += data.main.temp<16?5:0;
  return Math.round(clamp(s,0,100));
}

function updateFloodUI(score) {
  const el=document.getElementById('flood-level'), bar=document.getElementById('flood-bar'),
        sub=document.getElementById('flood-sub'), lbl=document.getElementById('flood-score');
  lbl.textContent=score; bar.style.width=score+'%';
  let text,color,subText;
  if(score<20){text='LOW';color='var(--safe)';subText='Rivers within normal levels. No flood risk.';}
  else if(score<45){text='MODERATE';color='var(--warn)';subText='Elevated moisture. Monitor Shilabati & Kansai levels.';}
  else if(score<70){text='HIGH';color='#ff4500';subText='⚠️ High flood risk — warn family in Ghatal.';}
  else{text='CRITICAL';color='var(--danger)';subText='🚨 Flood very likely — contact locals immediately.';}
  el.textContent=text; el.style.color=color; bar.style.background=color; sub.textContent=subText;
}

// ── ALERTS ────────────────────────────────────
function buildAlerts(data, floodScore, clouds, rainMm) {
  const alerts=[], temp=Math.round(data.main.temp), wind=Math.round(data.wind.speed*3.6);
  if(floodScore>=70) alerts.push({type:'danger',icon:'🌊',text:`CRITICAL FLOOD RISK (${floodScore}/100) — rivers may overflow. Contact family immediately.`});
  else if(floodScore>=45) alerts.push({type:'warning',icon:'🌊',text:`Elevated flood risk (${floodScore}/100). Monitor river levels.`});
  else alerts.push({type:'ok',icon:'✅',text:`Flood risk LOW (${floodScore}/100). Rivers normal. No immediate concern.`});
  if(temp>=40) alerts.push({type:'danger',icon:'🔥',text:`Extreme heat: ${temp}°C. Severe heatwave in Ghatal.`});
  else if(temp>=35) alerts.push({type:'warning',icon:'☀️',text:`Hot: ${temp}°C. Stay hydrated.`});
  else alerts.push({type:'ok',icon:'🌡️',text:`Temperature normal: ${temp}°C. Comfortable conditions.`});
  if(wind>=60) alerts.push({type:'danger',icon:'🌀',text:`Strong winds: ${wind} km/h. Possible cyclone. Check IMD.`});
  else if(wind>=30) alerts.push({type:'warning',icon:'💨',text:`Moderate winds: ${wind} km/h.`});
  if(rainMm>=10) alerts.push({type:'danger',icon:'🌧️',text:`Heavy rainfall: ${rainMm} mm/hr. Waterlogging risk.`});
  else if(rainMm>0) alerts.push({type:'info',icon:'🌦️',text:`Light rainfall: ${rainMm} mm/hr over Ghatal.`});
  if(clouds>80) alerts.push({type:'info',icon:'🛰️',text:`Heavy cloud cover (${clouds}%) blocking optical imagery. SAR radar can still see through.`});
  else alerts.push({type:'ok',icon:'🛰️',text:`Satellite imagery available. Cloud cover ${clouds}% — good visibility.`});
  alerts.push({type:'info',icon:'🏠',text:'Home security tip: Install a WiFi IP camera (₹1,500–3,000) for live home viewing from Howrah.'});
  document.getElementById('alerts-container').innerHTML = alerts.map((a,i)=>`
    <div class="alert-item ${a.type}" style="animation-delay:${i*0.07}s">
      <div class="alert-icon">${a.icon}</div><div>${a.text}</div>
    </div>`).join('');
}

// ── CANVAS ────────────────────────────────────
function drawSatCanvas(id, mode, floodScore) {
  const canvas=document.getElementById(id); if(!canvas) return;
  const ctx=canvas.getContext('2d'), W=canvas.offsetWidth||400, H=canvas.offsetHeight||110;
  canvas.width=W; canvas.height=H;
  const isDry=mode==='dry';
  ctx.fillStyle=isDry?'#2d4a1e':'#253d18'; ctx.fillRect(0,0,W,H);
  for(let i=0;i<(isDry?14:10);i++){
    ctx.fillStyle=isDry?`rgba(74,130,40,${0.35+Math.random()*0.45})`:`rgba(45,110,35,${0.35+Math.random()*0.45})`;
    roundRect(ctx,Math.random()*W*0.85,Math.random()*H*0.85,20+Math.random()*55,10+Math.random()*28,4); ctx.fill();
  }
  const wW=W*0.09+(isDry?0:W*(floodScore/160));
  ctx.fillStyle=isDry?'rgba(37,99,235,0.85)':`rgba(59,130,246,${0.7+floodScore/300})`;
  ctx.fillRect(W*0.32,H*0.1,wW,H*0.8);
  if(!isDry&&floodScore>35){
    ctx.fillStyle=`rgba(59,130,246,${Math.min((floodScore-35)/120,0.55)})`;
    ctx.fillRect(W*0.1,H*0.35,W*0.55,H*0.38); ctx.fillRect(W*0.28,H*0.2,W*0.35,H*0.2);
  }
  ctx.fillStyle='rgba(180,150,90,0.65)'; roundRect(ctx,W*0.5,H*0.25,W*0.18,H*0.5,3); ctx.fill();
  ctx.strokeStyle='rgba(200,180,100,0.4)'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(0,H*0.5); ctx.lineTo(W,H*0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W*0.58,0); ctx.lineTo(W*0.58,H); ctx.stroke();
  ctx.fillStyle='rgba(10,14,26,0.6)'; roundRect(ctx,6,6,140,16,3); ctx.fill();
  ctx.fillStyle='#64748b'; ctx.font='9px Space Mono,monospace';
  ctx.fillText(isDry?'SIMULATED · DRY SEASON':`SIMULATED · RISK: ${floodScore}/100`,10,17);
}

function roundRect(ctx,x,y,w,h,r){
  ctx.beginPath(); ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y);
  ctx.quadraticCurveTo(x+w,y,x+w,y+r); ctx.lineTo(x+w,y+h-r);
  ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h); ctx.lineTo(x+r,y+h);
  ctx.quadraticCurveTo(x,y+h,x,y+h-r); ctx.lineTo(x,y+r);
  ctx.quadraticCurveTo(x,y,x+r,y); ctx.closePath();
}

// ── DEMO DATA ─────────────────────────────────
function showDemoData() {
  updateUI({ main:{temp:29,humidity:78}, wind:{speed:4.2}, clouds:{all:45},
    weather:[{main:'Clouds',description:'scattered clouds'}], rain:{}, visibility:8000 });
  const isNoKey = CONFIG.apiKey === 'YOUR_API_KEY_HERE';
  const banner = document.createElement('div');
  banner.className = 'alert-item warning';
  banner.innerHTML = isNoKey
    ? `<div class="alert-icon">🔑</div><div>
        <strong>API key missing.</strong> Get a free key at
        <a href="https://openweathermap.org/api" target="_blank" style="color:var(--accent)">openweathermap.org</a>,
        then open <code style="background:rgba(255,255,255,0.08);padding:1px 5px;border-radius:3px">app.js</code>
        and replace <code style="background:rgba(255,255,255,0.08);padding:1px 5px;border-radius:3px">YOUR_API_KEY_HERE</code>
        with your key. Showing demo data.
       </div>`
    : `<div class="alert-icon">📡</div><div>
        <strong>Cannot reach weather server.</strong> Check your internet connection.
        Will retry automatically every 10 seconds.
       </div>`;
  document.getElementById('alerts-container').prepend(banner);
}

// ── HELPERS ───────────────────────────────────
function setText(id,val){const el=document.getElementById(id);if(el)el.textContent=val;}
function setColor(id,c){const el=document.getElementById(id);if(el)el.style.color=c;}
function cap(s){return s?s.charAt(0).toUpperCase()+s.slice(1):'';}
function clamp(v,mn,mx){return Math.min(Math.max(v,mn),mx);}

// ── INIT ──────────────────────────────────────
setLiveStatus('connecting');
fetchWeather();
setInterval(fetchWeather, CONFIG.refreshMs);

// ── EARTHQUAKE MODULE (USGS — no API key needed) ──
// Fetches real earthquakes within 500km of Ghatal, last 30 days
const USGS_URL =
  `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson` +
  `&latitude=${CONFIG.lat}&longitude=${CONFIG.lng}` +
  `&maxradiuskm=500&minmagnitude=2.5` +
  `&orderby=time&limit=10`;

let quakeMarkers = [];

async function fetchEarthquakes() {
  const panel = document.getElementById('quake-panel');
  if (!panel) return;

  try {
    const res  = await fetch(USGS_URL);
    if (!res.ok) throw new Error('USGS fetch failed');
    const data = await res.json();
    renderEarthquakes(data.features);
  } catch (e) {
    console.warn('Earthquake fetch error:', e);
    document.getElementById('quake-list').innerHTML =
      `<div class="alert-item info"><div class="alert-icon">📡</div><div>Could not reach USGS earthquake feed. Check connection.</div></div>`;
  }
}

function renderEarthquakes(quakes) {
  // Clear old map markers
  quakeMarkers.forEach(m => map.removeLayer(m));
  quakeMarkers = [];

  const list    = document.getElementById('quake-list');
  const summary = document.getElementById('quake-summary');

  if (!quakes || quakes.length === 0) {
    list.innerHTML = `<div class="alert-item ok"><div class="alert-icon">✅</div><div>No earthquakes above M2.5 detected within 500 km of Ghatal in the last 30 days. Region is seismically quiet.</div></div>`;
    summary.textContent = 'No recent activity';
    summary.style.color = 'var(--safe)';
    return;
  }

  // Biggest quake
  const maxMag = Math.max(...quakes.map(q => q.properties.mag));
  const recent = quakes[0];
  const hoursAgo = Math.round((Date.now() - recent.properties.time) / 3600000);

  summary.textContent = `${quakes.length} quake${quakes.length>1?'s':''} found · Largest M${maxMag.toFixed(1)}`;
  summary.style.color = maxMag >= 5.0 ? 'var(--danger)' : maxMag >= 4.0 ? 'var(--warn)' : 'var(--accent)';

  // Render list
  list.innerHTML = quakes.map(q => {
    const mag   = q.properties.mag.toFixed(1);
    const place = q.properties.place || 'Unknown location';
    const dist  = q.properties.dmin ? (q.properties.dmin * 111).toFixed(0) + ' km away' : '';
    const depth = q.geometry.coordinates[2].toFixed(0) + ' km deep';
    const ago   = timeAgo(q.properties.time);
    const lat2  = q.geometry.coordinates[1];
    const lng2  = q.geometry.coordinates[0];

    let magColor, magBg, severity;
    if (mag >= 6.0)      { magColor='#ef4444'; magBg='rgba(239,68,68,0.15)';   severity='STRONG'; }
    else if (mag >= 5.0) { magColor='#ff4500'; magBg='rgba(255,69,0,0.12)';    severity='MODERATE'; }
    else if (mag >= 4.0) { magColor='#ff6b35'; magBg='rgba(255,107,53,0.10)';  severity='LIGHT'; }
    else                 { magColor='#64748b'; magBg='rgba(100,116,139,0.08)'; severity='MINOR'; }

    // Add marker on map
    const qIcon = L.divIcon({
      html: `<div style="
        width:${6+mag*3}px;height:${6+mag*3}px;border-radius:50%;
        background:${magColor};opacity:0.75;
        border:1.5px solid white;
      "></div>`,
      iconSize: [6+mag*3, 6+mag*3],
      iconAnchor: [(6+mag*3)/2, (6+mag*3)/2],
      className: '',
    });
    const marker = L.marker([lat2, lng2], { icon: qIcon })
      .addTo(map)
      .bindPopup(`<b>M${mag} Earthquake</b><br>${place}<br>${depth}<br>${ago}`);
    quakeMarkers.push(marker);

    return `
      <div class="quake-item" style="background:${magBg};border:1px solid ${magColor}40;border-left:3px solid ${magColor}">
        <div class="quake-mag" style="color:${magColor}">M${mag}</div>
        <div class="quake-info">
          <div class="quake-place">${place}</div>
          <div class="quake-meta">${severity} · ${depth} · ${ago}</div>
        </div>
        <div class="quake-badge" style="color:${magColor}">${severity}</div>
      </div>`;
  }).join('');

  // Top alert if anything significant nearby
  const nearbyStrong = quakes.find(q => q.properties.mag >= 4.5);
  if (nearbyStrong) {
    const alertContainer = document.getElementById('alerts-container');
    const existing = document.getElementById('quake-alert-banner');
    if (!existing && alertContainer) {
      const banner = document.createElement('div');
      banner.id = 'quake-alert-banner';
      banner.className = 'alert-item danger';
      banner.innerHTML = `<div class="alert-icon">🌍</div><div>
        <strong>Significant earthquake nearby:</strong> M${nearbyStrong.properties.mag.toFixed(1)} —
        ${nearbyStrong.properties.place}. Occurred ${timeAgo(nearbyStrong.properties.time)}.
        Check for structural damage in Ghatal area.
      </div>`;
      alertContainer.prepend(banner);
    }
  }

  document.getElementById('quake-updated').textContent = new Date().toLocaleTimeString('en-IN');
}

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (d > 0)  return `${d} day${d>1?'s':''} ago`;
  if (h > 0)  return `${h} hr${h>1?'s':''} ago`;
  return 'Just now';
}

// Fetch quakes on load and every 15 minutes
fetchEarthquakes();
setInterval(fetchEarthquakes, 15 * 60 * 1000);

// ── GEMINI AI AGENT ───────────────────────────
// Uses Gemini 2.5 Flash free tier — no backend needed
// Each user stores their own key in their browser (localStorage)

let geminiKey = localStorage.getItem('ghatal_gemini_key') || '';

function saveGeminiKey() {
  const input = document.getElementById('gemini-key-input');
  const key = input?.value?.trim();
  if (!key || key.length < 20) {
    alert('Please paste a valid Gemini API key.');
    return;
  }
  geminiKey = key;
  localStorage.setItem('ghatal_gemini_key', key);
  showGeminiOutput();
  runGeminiAnalysis();
}

function resetGeminiKey() {
  localStorage.removeItem('ghatal_gemini_key');
  geminiKey = '';
  document.getElementById('gemini-setup').style.display = 'block';
  document.getElementById('gemini-output').style.display = 'none';
  const input = document.getElementById('gemini-key-input');
  if (input) input.value = '';
}

function showGeminiOutput() {
  document.getElementById('gemini-setup').style.display = 'none';
  document.getElementById('gemini-output').style.display = 'block';
}

// Build a situation context from live data for the AI
function buildSituationContext() {
  const temp       = document.getElementById('temp')?.textContent || '--';
  const humidity   = document.getElementById('humidity')?.textContent || '--';
  const rain       = document.getElementById('rain')?.textContent || '--';
  const wind       = document.getElementById('wind')?.textContent || '--';
  const clouds     = document.getElementById('clouds')?.textContent || '--';
  const floodLevel = document.getElementById('flood-level')?.textContent || '--';
  const floodScore = document.getElementById('flood-score')?.textContent || '--';
  const floodSub   = document.getElementById('flood-sub')?.textContent || '--';
  const skyStatus  = document.getElementById('sky-status')?.textContent || '--';
  const quakeSummary = document.getElementById('quake-summary')?.textContent || '--';

  return `
You are a disaster awareness assistant for Ghatal, a town in Paschim Medinipur, West Bengal, India.
Ghatal sits at the confluence of the Shilabati and Kansai rivers and floods almost every monsoon.
It is in Seismic Zone III with the Garhmoyna-Khandaghosh Fault and Pingla Fault nearby.

Current live conditions as of ${new Date().toLocaleString('en-IN')}:
- Temperature: ${temp}°C
- Humidity: ${humidity}%
- Rainfall: ${rain} mm/hr
- Wind speed: ${wind} km/h
- Cloud cover: ${clouds}%
- Flood Risk Level: ${floodLevel} (score ${floodScore}/100)
- Flood status: ${floodSub}
- Satellite visibility: ${skyStatus}
- Earthquake activity (500km radius): ${quakeSummary}

Please give a SHORT situation report (max 120 words) for the people of Ghatal.
Write it in TWO parts:
1. English (2-3 sentences): Plain summary of current situation and any action needed.
2. বাংলা (2-3 sentences): Same summary in Bengali for local residents who may not read English well.

Be honest, clear, and locally relevant. Mention Shilabati river if flood risk is relevant.
Do NOT use markdown, asterisks, bullet points, or headers.
Write exactly 3-4 complete sentences as plain text. Do not cut off mid-sentence.
  `.trim();
}

async function runGeminiAnalysis() {
  if (!geminiKey) return;

  const responseEl = document.getElementById('gemini-response');
  const timeEl     = document.getElementById('gemini-time');
  if (!responseEl) return;

  // If proxy is set up, no key needed from user
  const proxyReady = CONFIG.proxyUrl && !CONFIG.proxyUrl.includes('YOUR-PROXY');
  if (proxyReady && !geminiKey) {
    geminiKey = 'proxy'; // signal to use proxy
  }

  responseEl.innerHTML = '<div class="gemini-thinking">🤖 Gemini is analysing current Ghatal conditions...</div>';

  const prompt = buildSituationContext();

  try {
    const useProxy = CONFIG.proxyUrl && !CONFIG.proxyUrl.includes('YOUR-PROXY');
    const geminiUrl = useProxy
      ? `${CONFIG.proxyUrl}/api/gemini`
      : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;

    const geminiBody = useProxy
      ? JSON.stringify({ prompt })
      : JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 500, temperature: 0.4 }
        });

    const res = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: geminiBody
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error?.message || `HTTP ${res.status}`);
    }

    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response from Gemini.';

    // Render full response as clean paragraphs — no splitting
    const paragraphs = text.trim().split('\n').filter(l => l.trim());
    responseEl.innerHTML = `
      <div class="gemini-lang-tag">🤖 Gemini Analysis</div>
      ${paragraphs.map(p => `<p style="margin-bottom:10px">${p}</p>`).join('')}
    `;

    if (timeEl) timeEl.textContent = new Date().toLocaleTimeString('en-IN');

  } catch (err) {
    console.error('Gemini error:', err);
    responseEl.innerHTML = `
      <div class="alert-item danger">
        <div class="alert-icon">⚠️</div>
        <div>Gemini error: ${err.message}. Check your API key or try again.</div>
      </div>`;
  }
}

// Auto-show if key already saved
if (geminiKey) {
  showGeminiOutput();
  // Run analysis after weather loads (wait 3s)
  setTimeout(runGeminiAnalysis, 3000);
}

// Re-run Gemini analysis whenever weather refreshes (if key is present)
const _origFetchWeather = fetchWeather;
// eslint-disable-next-line no-global-assign
window._geminiAutoRefresh = () => {
  if (geminiKey) setTimeout(runGeminiAnalysis, 2000);
};
