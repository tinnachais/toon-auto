"use strict";

/* ============================================================
   GooDoo — car media hub
   ============================================================ */

/* ---------- UI icons (monochrome, currentColor) ---------- */
const ICON = {
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
  car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12.5l1.6-4.3A3 3 0 0 1 8 6.3h8a3 3 0 0 1 2.9 1.9l1.6 4.3V17a1 1 0 0 1-1 1H18a1 1 0 0 1-1-1v-.6H7V17a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1z"/><path d="M3.8 12.5h16.4"/><circle cx="7.6" cy="14.4" r="1.15" fill="currentColor" stroke="none"/><circle cx="16.4" cy="14.4" r="1.15" fill="currentColor" stroke="none"/></svg>',
  music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17.5V5.8l10-2v10"/><circle cx="6.3" cy="17.5" r="2.7" fill="currentColor" stroke="none"/><circle cx="16.3" cy="15.3" r="2.7" fill="currentColor" stroke="none"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>',
  map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4.5 3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 12h2M10 12h10M4 17h8M16 17h4"/><circle cx="16" cy="7" r="2.1" fill="currentColor" stroke="none"/><circle cx="8" cy="12" r="2.1" fill="currentColor" stroke="none"/><circle cx="14" cy="17" r="2.1" fill="currentColor" stroke="none"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.4-3.4"/></svg>',
  go: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
  reload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-1.3 5.5"/><path d="M20 5v6h-6"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
  fwd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5 12 5l8 6.5"/><path d="M6 10.5V19h12v-8.5"/></svg>',
  tabs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="7" width="13" height="13" rx="2.5"/><path d="M4 16V5.5A1.5 1.5 0 0 1 5.5 4H16"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  contrast: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/></svg>',
  theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/></svg>',
  text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7V5.5h14V7M12 5.5V19M9 19h6"/></svg>',
  desktop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M9 20h6M12 16.5V20"/></svg>',
  expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M20 9V5.5A1.5 1.5 0 0 0 18.5 4H15M4 15v3.5A1.5 1.5 0 0 0 5.5 20H9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  radio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 5.5 7 8.5"/><rect x="2.5" y="8.5" width="19" height="11" rx="2.5"/><circle cx="8" cy="14" r="2.7" fill="currentColor" stroke="none"/><path d="M15 12.5h4.2M15 15.5h4.2"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="3.7" height="14" rx="1.85"/><rect x="13.8" y="5" width="3.7" height="14" rx="1.85"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="3"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M6.5 7l.9 12a2 2 0 0 0 2 1.9h5.2a2 2 0 0 0 2-1.9l.9-12"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h3.8a1.5 1.5 0 0 1 1.2.6l.9 1.2a1.5 1.5 0 0 0 1.2.6h4.9A1.5 1.5 0 0 1 20 9.9V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 4.3l2.42 4.9 5.41.79-3.92 3.82.93 5.39L12 16.94l-4.84 2.55.93-5.39L4.17 9.99l5.41-.79z"/></svg>',
  starOn: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 4.3l2.42 4.9 5.41.79-3.92 3.82.93 5.39L12 16.94l-4.84 2.55.93-5.39L4.17 9.99l5.41-.79z"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10m0 0l4-4m-4 4l-4-4M5 18h14"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V10m0 0l4 4m-4-4l-4 4M5 6h14"/></svg>',
  tv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M8 21h8M9 2.5 12 6l3-3.5"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5c-5 0-9 3.2-9 7.2 0 3.6 3.2 6.6 7.5 7.1.3.1.7.2.8.5.1.2.1.6 0 .8l-.1.8c0 .2-.2.9.8.5s5.4-3.2 7.4-5.4c1.4-1.5 2.1-3 2.1-4.3 0-4-4-7.2-9-7.2z"/></svg>',
};
const starSvg = (on) => (on ? ICON.starOn : ICON.star);

/* ---------- Brand service tiles (open in in-app browser) ---------- */
const svcSvg = {
  youtube: '<svg viewBox="0 0 100 100"><path d="M39 32 L70 50 L39 68 Z" fill="#fff"/></svg>',
  ytmusic: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="25" fill="none" stroke="#fff" stroke-width="5"/><path d="M43 38 L65 50 L43 62 Z" fill="#fff"/></svg>',
  spotify: '<svg viewBox="0 0 100 100"><g fill="none" stroke="#000" stroke-width="6" stroke-linecap="round"><path d="M31 42q19-7 39 3"/><path d="M33 53q16-5 32 3"/><path d="M35 63q13-4 26 3"/></g></svg>',
  tiktok: '<svg viewBox="0 0 100 100"><path d="M58 26c1 10 7 14 14 15v9c-6 0-11-2-15-5v19a18 18 0 1 1-14-17.6v9.2a9 9 0 1 0 6 8.4V26z" fill="#fff"/><path d="M56 26c1 10 7 14 14 15v9c-6 0-11-2-15-5v19a18 18 0 1 1-14-17.6v9.2a9 9 0 1 0 6 8.4V26z" fill="#25f4ee" opacity=".7"/><path d="M58 26c1 10 7 14 14 15v9c-6 0-11-2-15-5v19a18 18 0 1 1-14-17.6v9.2a9 9 0 1 0 6 8.4V26z" fill="#fff"/></svg>',
  twitch: '<svg viewBox="0 0 100 100"><path d="M34 28h34v23l-10 10h-9l-7 7v-7h-8z" fill="#fff"/><rect x="47" y="37" width="5.5" height="12" fill="#9146ff"/><rect x="58" y="37" width="5.5" height="12" fill="#9146ff"/></svg>',
  netflix: '<svg viewBox="0 0 100 100"><g fill="#e50914"><rect x="37" y="26" width="8.5" height="48"/><rect x="54.5" y="26" width="8.5" height="48"/><path d="M37 26h8.5l17.5 48h-8.5z"/></g></svg>',
  disney: '<svg viewBox="0 0 100 100"><text x="50" y="62" font-size="30" font-weight="800" fill="#fff" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif">D+</text></svg>',
  appletv: '<svg viewBox="0 0 100 100"><text x="50" y="62" font-size="26" font-weight="800" fill="#fff" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif">tv+</text></svg>',
  prime: '<svg viewBox="0 0 100 100"><text x="50" y="52" font-size="19" font-weight="800" fill="#fff" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif">prime</text><path d="M34 60q16 9 32 0" fill="none" stroke="#1ad6ff" stroke-width="4" stroke-linecap="round"/></svg>',
  max: '<svg viewBox="0 0 100 100"><text x="50" y="60" font-size="24" font-weight="800" fill="#fff" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif">max</text></svg>',
};

const SERVICES = [
  { name: "YouTube", url: "https://m.youtube.com", bg: "#ff0000", icon: svcSvg.youtube },
  { name: "YouTube Music", url: "https://music.youtube.com", bg: "#ff0000", icon: svcSvg.ytmusic },
  { name: "Spotify", url: "https://open.spotify.com", bg: "#1ed760", icon: svcSvg.spotify },
  { name: "TikTok", url: "https://www.tiktok.com", bg: "#010101", icon: svcSvg.tiktok },
  { name: "Twitch", url: "https://m.twitch.tv", bg: "#9146ff", icon: svcSvg.twitch },
  { name: "Netflix", url: "https://www.netflix.com", bg: "#000000", icon: svcSvg.netflix },
  { name: "Disney+", url: "https://www.disneyplus.com", bg: "#0c1a4b", icon: svcSvg.disney },
  { name: "Apple TV+", url: "https://tv.apple.com", bg: "#000000", icon: svcSvg.appletv },
  { name: "Prime Video", url: "https://www.primevideo.com", bg: "#0f79d0", icon: svcSvg.prime },
  { name: "Max", url: "https://www.max.com", bg: "#0a0a0a", icon: svcSvg.max },
];

/* ---------- Media defaults ---------- */
const INTL_STATIONS = [
  { url: "https://ice1.somafm.com/groovesalad-128-mp3", name: "Groove Salad", sub: "Chillout" },
  { url: "https://ice2.somafm.com/lush-128-mp3", name: "Lush", sub: "Vocal / Mellow" },
  { url: "https://ice1.somafm.com/dronezone-128-mp3", name: "Drone Zone", sub: "Ambient" },
  { url: "https://ice1.somafm.com/indiepop-128-mp3", name: "Indie Pop", sub: "Indie Pop Rocks!" },
  { url: "https://ice1.somafm.com/beatblender-128-mp3", name: "Beat Blender", sub: "Deep House" },
  { url: "https://ice1.somafm.com/secretagent-128-mp3", name: "Secret Agent", sub: "Spy jazz" },
];
const GRADS = [
  "linear-gradient(135deg,#1f8a70,#0f5c6e)", "linear-gradient(135deg,#b24592,#5b247a)",
  "linear-gradient(135deg,#283e51,#4b79a1)", "linear-gradient(135deg,#ee5a6f,#f29263)",
  "linear-gradient(135deg,#654ea3,#3a7bd5)", "linear-gradient(135deg,#355c7d,#c06c84)",
  "linear-gradient(135deg,#f7971e,#b5179e)", "linear-gradient(135deg,#0cebeb,#29539b)",
];
const gradFor = (i) => GRADS[Math.abs(i) % GRADS.length];

const PIPED_INSTANCES = [
  "https://pipedapi.kavin.rocks", "https://pipedapi.adminforge.de",
  "https://api.piped.yt", "https://pipedapi.leptons.xyz",
];
const CORS_PROXY = "https://api.allorigins.win/raw?url=";
const RADIO_API = "https://de1.api.radio-browser.info/json/stations/search";

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

function el(tag, attrs = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k === "html") n.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2), v);
    else if (v != null) n.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c != null) n.append(c);
  return n;
}

function parseYouTubeId(input) {
  const s = (input || "").trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return u.pathname.slice(1, 12);
    if (host.endsWith("youtube.com")) {
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const m = u.pathname.match(/\/(embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
      if (m) return m[2];
    }
  } catch (_) {}
  return "";
}
const looksLikeMedia = (u) => /\.(mp4|webm|ogg|m4v|mov)(\?|$)/i.test(u);
const looksLikeAudio = (u) => /\.(mp3|aac|m4a|ogg|opus|wav|flac)(\?|$)/i.test(u) || /\/(stream|listen|;?)$/i.test(u);

/* ---------- Storage ---------- */
const store = {
  get(key, fb) { try { const v = localStorage.getItem("ta." + key); return v ? JSON.parse(v) : fb; } catch (_) { return fb; } },
  set(key, val) { try { localStorage.setItem("ta." + key, JSON.stringify(val)); } catch (_) {} },
};

const db = {
  favVideos: store.get("favVideos", []),
  favStations: store.get("favStations", []),
  favServices: store.get("favServices", SERVICES.map((s) => s.name)),
  recent: store.get("recent", []),
  recentSites: store.get("recentSites", []),
  customVideos: store.get("customVideos", []),
  customStations: store.get("customStations", []),
  customApps: store.get("customApps", []),
  podFeeds: store.get("podFeeds", []),
  iptvPlaylists: store.get("iptvPlaylists", []),
  svcOrder: store.get("svcOrder", []),   // user's drag-and-drop order of service tiles (keys)
};
const save = (k) => store.set(k, db[k]);

const settings = Object.assign(
  // desktopSite replaces the old desktopWeb flag, which was saved but never used (default on).
  { theme: "dark", autoTheme: false, uiScale: null, desktopSite: false, driving: false },
  store.get("settings", {})
);
const saveSettings = () => store.set("settings", settings);

/* ---------- Keys / favorites ---------- */
const vidKey = (v) => `v:${v.src}:${v.ref}`;
const staKey = (s) => `s:${s.url}`;
function isFavVideo(v) { return db.favVideos.some((x) => vidKey(x) === vidKey(v)); }
function isFavStation(s) { return db.favStations.some((x) => staKey(x) === staKey(s)); }

function toggleFavVideo(v) {
  const k = vidKey(v);
  const i = db.favVideos.findIndex((x) => vidKey(x) === k);
  if (i >= 0) db.favVideos.splice(i, 1); else db.favVideos.unshift({ src: v.src, ref: v.ref, name: v.name, sub: v.sub || "" });
  save("favVideos"); renderWatch();
}
function toggleFavStation(s) {
  const k = staKey(s);
  const i = db.favStations.findIndex((x) => staKey(x) === k);
  if (i >= 0) db.favStations.splice(i, 1); else db.favStations.unshift({ url: s.url, name: s.name, sub: s.sub || "" });
  save("favStations"); renderListen(); updateNpFav();
}
function pushRecent(item) {
  const k = item.t === "video" ? vidKey(item) : staKey(item);
  db.recent = db.recent.filter((x) => (x.t === "video" ? vidKey(x) : staKey(x)) !== k);
  db.recent.unshift(item);
  if (db.recent.length > 12) db.recent.length = 12;
  save("recent"); renderRecent();
}

/* ---------- State / clock ---------- */
const state = { driving: false, playingUrl: null, nowItem: null };
const audioEl = $("#audioEl");

function tickClock() {
  const d = new Date();
  $("#clock").textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  updateHello();
  if (settings.autoTheme) applyTheme();
}

/* ---------- Icons injection ---------- */
function injectIcons() {
  $$("[data-ic]").forEach((e) => { e.innerHTML = ICON[e.dataset.ic] || ""; });
  $$(".url-ic").forEach((e) => { e.innerHTML = ICON.search; });
  const sr = $(".srp-ic"); if (sr) sr.innerHTML = ICON.globe;
  $("#webReload").innerHTML = ICON.go;
  $("#closePlayer").innerHTML = ICON.x;
  $$(".nav-btn").forEach((b) => { b.innerHTML = ICON[b.dataset.nav] || ""; });
  const sl = $(".sl-star"); if (sl) sl.innerHTML = ICON.star;
  if (typeof npFav !== "undefined" && npFav) npFav.innerHTML = ICON.star;
}

/* ---------- Car screen: the search box moves up into the top bar to free a whole row ---------- */
if (document.documentElement.classList.contains("car")) {
  const ub = $('.view[data-view="browser"] .url-bar');
  if (ub) $(".topbar").insertBefore(ub, $(".tb-actions"));
  // Android Auto delivers press and release together, so :active never shows; flash what was hit.
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest("button, a, .svc, .s-card, .set-row, .local-item");
    if (!b) return;
    b.classList.add("tapped");
    setTimeout(() => b.classList.remove("tapped"), 220);
  }, true);
}

/* ---------- Views ---------- */
function switchView(name) {
  $$(".tab-btn[data-view]").forEach((t) => t.classList.toggle("is-active", t.dataset.view === name));
  $$(".view").forEach((v) => v.classList.toggle("is-active", v.dataset.view === name));
  const vt = $("#viewTitle");
  vt.dataset.i18n = "tab_" + name;          // keeps the title right after a language switch
  vt.textContent = t("tab_" + name);
  state.view = name;
  document.documentElement.dataset.view = name;   // car layout shows the top-bar search only on "browser"
  $(".scroll").scrollTop = 0;
  if (name === "listen" && !thaiLoaded) loadThaiStations();
  if (name === "watch") renderLocalMovies();
  track("view", { view: name });
  try { if (window.GooDooCar && GooDooCar.viewChanged) GooDooCar.viewChanged(name); } catch (_) {}
}
/* The car app's own menu (1.13+) switches tabs through this, or opens the page with ?view=. */
window.goodooView = (name) => { if ($(`.view[data-view="${name}"]`)) switchView(name); };
{
  const qv = new URLSearchParams(location.search).get("view");
  if (qv && qv !== "browser") setTimeout(() => window.goodooView(qv), 0);   // after the rest of app.js has set up
}
$("#tabs").addEventListener("click", (e) => {
  const b = e.target.closest(".tab-btn[data-view]");
  if (b) switchView(b.dataset.view);
});

/* นำทาง: the iPhone app's own map screen (search, route, spoken guidance). Not on the car
   screen, which has its own map button. */
{
  const nav = $("#navTab");
  const can = window.GooDooNative && typeof window.GooDooNative.openNavigation === "function";
  if (nav && can && !document.documentElement.classList.contains("car")) {
    nav.hidden = false;
    nav.addEventListener("click", () => {
      try { window.GooDooNative.openNavigation(); } catch (_) {}
      track("view", { view: "nav" });
    });
  }
}

/* จอมือถือ: on the Android Auto car screen (app 1.12+), switch the car to the phone-mirror page. */
{
  const mt = $("#mirrorTab");
  if (mt && window.GooDooCar && typeof window.GooDooCar.showMirror === "function") {
    mt.hidden = false;
    mt.addEventListener("click", () => {
      try { window.GooDooCar.showMirror(); } catch (_) {}
      track("view", { view: "mirror" });
    });
  }
}

/* ---------- Browser tab ---------- */
/* Netflix refuses to play inside an Android WebView (M7702 / M7111, tested with every desktop
   identity in app 1.16), so in the Android app and on the car screen say so instead of opening
   a page that ends in an error. Nothing is handed to the Netflix app. */
function isAndroidApp() {
  const nat = window.GooDooNative;
  return !!window.GooDooCar || !!(nat && typeof nat.platform !== "function");
}
function isNetflix(url) {
  try { const h = new URL(url).hostname.toLowerCase(); return h === "netflix.com" || h.endsWith(".netflix.com"); }
  catch (_) { return false; }
}
function openService(url, meta) {
  if (isAndroidApp() && isNetflix(url)) {
    track("open_service_blocked", { name: "Netflix" });
    openNotice(t("nf_title"), t("nf_msg"));
    return;
  }
  pushRecentSite(url, meta);
  track("open_service", { name: (meta && meta.name) || hostName(url), url: String(url).slice(0, 300) });
  openPage(url);
}
/* On the car screen everything opens in the car's one WebView anyway. That WebView blocks
   window.open() unless a tap started it, and a search typed on Android Auto's keyboard arrives
   seconds after the tap, so the search box did nothing there. Navigate directly instead. */
function openPage(url) {
  if (window.GooDooCar) location.assign(url);
  else window.open(url, "_blank", "noopener");
}
function hostName(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch (_) { return url; }
}
function pushRecentSite(url, meta) {
  if (!/^https?:/i.test(url)) return;
  const m = meta || {};
  const name = m.name || hostName(url);
  const item = { url, name, bg: m.bg || "", icon: m.icon || "" };
  db.recentSites = db.recentSites.filter((x) => x.url !== url);
  db.recentSites.unshift(item);
  if (db.recentSites.length > 8) db.recentSites.length = 8;
  save("recentSites");
  renderRecentSites();
}
function renderRecentSites() {
  const wrap = $("#siteRecentWrap"), grid = $("#siteRecent");
  if (!wrap || !grid) return;
  grid.innerHTML = "";
  if (!db.recentSites.length) { wrap.hidden = true; return; }
  wrap.hidden = false;
  db.recentSites.forEach((s) => {
    const ic = el("div", { class: "svc-ic" });
    ic.style.background = s.bg || "var(--surface-2)";
    ic.innerHTML = s.icon ||
      `<svg viewBox="0 0 100 100"><text x="50" y="62" font-size="38" font-weight="800" fill="#fff" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif">${(s.name[0] || "W").toUpperCase()}</text></svg>`;
    grid.append(el("button", { class: "svc", style: `--brand:${s.bg || "#3a3a44"}`, onclick: () => openService(s.url, s) },
      [ic, el("div", { class: "svc-name" }, s.name)]));
  });
}
function openWeb() {
  const v = $("#webInput").value.trim();
  if (!v) return;
  let url;
  if (/^https?:\/\//i.test(v)) url = v;
  else if (/^[\w-]+(\.[\w-]+)+([\/?].*)?$/.test(v)) url = "https://" + v;
  else url = "https://www.google.com/search?q=" + encodeURIComponent(v);
  openService(url);
}
/* A form, so the phone keyboard's search key, the ไปต่อ button and the car keyboard's Enter
   (which submits the form) all end up here. */
$("#webForm").addEventListener("submit", (e) => { e.preventDefault(); openWeb(); });
$("#webInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.keyCode === 13) { e.preventDefault(); openWeb(); }
});

let svcFavOnly = false;
$("#favFilter").addEventListener("click", () => {
  svcFavOnly = !svcFavOnly;
  $("#favFilter").classList.toggle("is-on", svcFavOnly);
  renderServices();
});
/* Greeting on the home tab, by time of day (+ first name when signed in). */
function updateHello() {
  const h = new Date().getHours();
  const greet = h < 5 ? t("hello_late") : h < 12 ? t("hello_morning") : h < 17 ? t("hello_afternoon")
    : h < 21 ? t("hello_evening") : t("hello_late");
  const name = (typeof AUTH !== "undefined" && AUTH.user && AUTH.user.name) ? AUTH.user.name.split(" ")[0] : "";
  const elx = $("#helloTime"); if (elx) elx.textContent = name ? `${greet}, ${name}` : greet;
}

function isFavSvc(name) { return db.favServices.includes(name); }
function toggleFavSvc(name) {
  const i = db.favServices.indexOf(name);
  if (i >= 0) db.favServices.splice(i, 1); else db.favServices.push(name);
  save("favServices"); renderServices();
}

const svcKey = (s) => (s.custom ? "c:" : "s:") + s.name + "|" + s.url;
/* All services in the user's saved order; anything not in the saved order keeps its natural place at the end. */
function orderedServices() {
  const list = SERVICES.concat(db.customApps.map((a, ci) => ({
    name: a.name, url: a.url, bg: a.bg || "#3a3a44", custom: true, ci,
  })));
  const pos = new Map(db.svcOrder.map((k, i) => [k, i]));
  return list.map((s, i) => ({ s, r: pos.has(svcKey(s)) ? pos.get(svcKey(s)) : 10000 + i }))
    .sort((a, b) => a.r - b.r).map((x) => x.s);
}

function renderServices() {
  const grid = $("#serviceGrid"); grid.innerHTML = "";
  const list = orderedServices();
  list.forEach((s) => {
    if (svcFavOnly && !isFavSvc(s.name)) return;
    const ic = el("div", { class: "svc-ic" });
    ic.style.background = s.bg;
    ic.innerHTML = s.icon ||
      `<svg viewBox="0 0 100 100"><text x="50" y="62" font-size="38" font-weight="800" fill="#fff" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif">${(s.name[0] || "W").toUpperCase()}</text></svg>`;
    const star = el("button", { class: "svc-star" + (isFavSvc(s.name) ? " is-fav" : ""), title: t("favourite"),
      html: starSvg(isFavSvc(s.name)),
      onclick: (e) => { e.stopPropagation(); toggleFavSvc(s.name); } });
    const children = [ic, el("div", { class: "svc-name" }, s.name), star];
    if (s.custom) children.push(el("button", { class: "svc-del", html: ICON.trash, title: t("delete"),
      onclick: (e) => { e.stopPropagation(); db.customApps.splice(s.ci, 1); save("customApps"); renderServices(); } }));
    const tile = el("button", { class: "svc", style: `--brand:${s.bg}`, onclick: () => openService(s.url, { name: s.name, bg: s.bg, icon: s.icon }) }, children);
    tile.dataset.key = svcKey(s);
    grid.append(tile);
  });
  const addIc = el("div", { class: "svc-ic", html: ICON.plus });
  addIc.style.background = "var(--surface-2)";
  addIc.style.color = "var(--muted)";
  grid.append(el("button", { class: "svc", onclick: addServiceModal }, [addIc, el("div", { class: "svc-name" }, t("add_link"))]));
}
/* Drag & drop to reorder service tiles.
   Touch: press and hold ~0.35 s, then drag (a quick swipe still scrolls). Mouse: press and drag.
   Built on pointer events because HTML5 drag-and-drop does not work with touch (car screens, WebView). */
(function initServiceDrag() {
  const grid = $("#serviceGrid");
  if (!grid) return;
  const HOLD_MS = 350, SLOP = 8;
  let cand = null;      // { tile, id, x, y, type, timer }
  let drag = null;      // { tile, id }
  let swallowClick = false;

  const tileAt = (x, y) => {
    const t = document.elementFromPoint(x, y);
    const tile = t && t.closest && t.closest(".svc[data-key]");
    return tile && grid.contains(tile) ? tile : null;
  };
  function begin() {
    if (!cand) return;
    clearTimeout(cand.timer);
    drag = { tile: cand.tile, id: cand.id };
    cand = null;
    drag.tile.classList.add("is-dragging");
    grid.classList.add("is-sorting");
    try { drag.tile.setPointerCapture(drag.id); } catch (_) {}
    if (navigator.vibrate) navigator.vibrate(12);
  }
  function cancelCand() { if (cand) { clearTimeout(cand.timer); cand = null; } }
  function finish(commit) {
    cancelCand();
    if (!drag) return;
    drag.tile.classList.remove("is-dragging");
    grid.classList.remove("is-sorting");
    drag = null;
    swallowClick = true; setTimeout(() => { swallowClick = false; }, 300);
    if (!commit) return;
    // Merge the visible order back into the full order (the favourites-only filter may hide tiles).
    const visible = [...grid.querySelectorAll(".svc[data-key]")].map((n) => n.dataset.key);
    const vis = new Set(visible);
    const full = orderedServices().map(svcKey);
    let j = 0;
    db.svcOrder = full.map((k) => (vis.has(k) ? visible[j++] : k));
    save("svcOrder");
  }

  grid.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || drag) return;
    if (e.target.closest(".svc-star, .svc-del")) return;
    const tile = e.target.closest(".svc[data-key]");
    if (!tile) return;
    cand = { tile, id: e.pointerId, x: e.clientX, y: e.clientY, type: e.pointerType };
    if (e.pointerType !== "mouse") cand.timer = setTimeout(begin, HOLD_MS);
  });
  grid.addEventListener("pointermove", (e) => {
    if (cand && e.pointerId === cand.id) {
      const moved = Math.hypot(e.clientX - cand.x, e.clientY - cand.y) > SLOP;
      if (moved) { if (cand.type === "mouse") begin(); else cancelCand(); }   // touch moved early = scrolling
    }
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    const over = tileAt(e.clientX, e.clientY);
    if (!over || over === drag.tile) return;
    const tiles = [...grid.querySelectorAll(".svc[data-key]")];
    const after = tiles.indexOf(over) > tiles.indexOf(drag.tile);
    over.insertAdjacentElement(after ? "afterend" : "beforebegin", drag.tile);
  });
  grid.addEventListener("pointerup", () => finish(true));
  grid.addEventListener("pointercancel", () => finish(true));
  // Once a drag has started, stop the page from scrolling under the finger.
  grid.addEventListener("touchmove", (e) => { if (drag) e.preventDefault(); }, { passive: false });
  grid.addEventListener("contextmenu", (e) => { if (cand || drag) e.preventDefault(); });
  // A drag must not also open the service.
  grid.addEventListener("click", (e) => { if (swallowClick) { e.stopPropagation(); e.preventDefault(); } }, true);
})();

function addServiceModal() {
  openModal(t("add_service_title"), [
    { key: "name", label: t("f_name"), placeholder: t("f_service_name_ph") },
    { key: "url", label: t("f_link"), placeholder: "https://..." },
  ], (v) => {
    if (!/^https?:/i.test(v.url)) { alert(t("invalid_link")); return false; }
    db.customApps.push({ name: v.name || t("web_default"), url: v.url });
    save("customApps"); renderServices();
  });
}

/* ---------- Settings ---------- */
function effectiveTheme() {
  if (settings.autoTheme) { const h = new Date().getHours(); return (h >= 6 && h < 18) ? "light" : "dark"; }
  return settings.theme;
}
function applyTheme() {
  const t = effectiveTheme();
  document.documentElement.dataset.theme = t;
  segSet("segTheme", settings.autoTheme ? t : settings.theme);
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = t === "light" ? "#eef2f8" : "#08080a";
}
// UI scale for the car screen, 90–140 %. (Older builds stored uiSize std/lg/xl.)
if (settings.uiScale == null) settings.uiScale = { lg: 110, xl: 120 }[settings.uiSize] || 100;
delete settings.uiSize;
function applyUiSize() {
  const pct = Math.min(140, Math.max(90, Number(settings.uiScale) || 100));
  const root = document.documentElement;
  root.removeAttribute("data-ui");
  root.style.setProperty("--ui-scale", String(pct / 100));
  const r = $("#uiScale"); if (r) r.value = pct;
  const o = $("#uiScaleVal"); if (o) o.textContent = pct + "%";
}
function segSet(id, val) {
  const seg = $("#" + id); if (!seg) return;
  $$("button", seg).forEach((b) => b.classList.toggle("is-on", b.dataset.val === val));
}
function setSwitch(id, on) {
  const s = $("#" + id); if (!s) return;
  s.classList.toggle("is-on", on);
  s.setAttribute("aria-checked", on ? "true" : "false");
}

/* ---------- Language ---------- */
function markLang(l) {
  segSet("segLang", l);
  $$("#gateLang button").forEach((b) => b.classList.toggle("is-on", b.dataset.val === l));
}
function changeLang(l) {
  setLang(l);                      // re-labels every [data-i18n] element
  markLang(l);
  // re-draw the parts that are built in JS
  updateHello();
  renderServices(); renderRecentSites(); renderWatch(); renderListen(); renderPlaylists(); showVersion();
  if (typeof iptvChannels !== "undefined" && iptvChannels.length) renderChannels($("#m3uSearch").value);
  if (AUTH.user) renderAccount();
  if (!pgTimer) $("#pgResend").textContent = t("pg_resend");
}
$("#gateLang").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-val]"); if (b) changeLang(b.dataset.val);
});

function initSettings() {
  applyTheme();
  applyUiSize();
  markLang(getLang());
  $("#segLang").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-val]"); if (b) changeLang(b.dataset.val);
  });
  setSwitch("swAutoTheme", settings.autoTheme);
  // เปิดเว็บแบบเดสก์ท็อป works through the Android app's in-app browser only; hide it elsewhere.
  const canDesktop = !!(window.GooDooNative && typeof window.GooDooNative.setDesktopWeb === "function");
  if (canDesktop) {
    try { window.GooDooNative.setDesktopWeb(!!settings.desktopSite); } catch (_) {}
  } else {
    const row = $("#swDesktop").closest(".set-row"); if (row) row.style.display = "none";
  }
  setSwitch("swDesktop", settings.desktopSite);
  setSwitch("swDrive", settings.driving);

  $("#segTheme").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-val]"); if (!b) return;
    settings.autoTheme = false; setSwitch("swAutoTheme", false);
    settings.theme = b.dataset.val; saveSettings(); applyTheme();
  });
  const scale = $("#uiScale");
  scale.addEventListener("input", () => { settings.uiScale = Number(scale.value); applyUiSize(); });
  scale.addEventListener("change", saveSettings);
  $("#swAutoTheme").addEventListener("click", () => {
    settings.autoTheme = !settings.autoTheme; setSwitch("swAutoTheme", settings.autoTheme);
    saveSettings(); applyTheme();
  });
  $("#swDesktop").addEventListener("click", () => {
    settings.desktopSite = !settings.desktopSite; setSwitch("swDesktop", settings.desktopSite); saveSettings();
    if (canDesktop) try { window.GooDooNative.setDesktopWeb(settings.desktopSite); } catch (_) {}
  });
  $("#swDrive").addEventListener("click", () => setDriving(!state.driving));
  const mf = $("#rowMediaFolder");
  if (mf && window.GooDooNative && typeof window.GooDooNative.pickMediaFolder === "function") {
    mf.hidden = false;
    mf.addEventListener("click", () => { try { window.GooDooNative.pickMediaFolder(); } catch (_) {} });
  }
  initMirror();
  showVersion();
}

/* สะท้อนจอขึ้นรถ (Android app 1.10+): the phone screen on the car's "จอมือถือ" page. The switch
   follows the real state, which can also change from the car or the notification. */
function initMirror() {
  const nat = window.GooDooNative, row = $("#rowMirror");
  if (!row || !nat || typeof nat.startMirror !== "function") return;
  row.hidden = false;
  const sync = () => { let on = false; try { on = !!nat.isMirroring(); } catch (_) {} setSwitch("swMirror", on);
    $("#mirrorNote").textContent = t(on ? "mirror_on" : "mirror_note"); };
  $("#swMirror").addEventListener("click", () => {
    let on = false; try { on = !!nat.isMirroring(); } catch (_) {}
    try { on ? nat.stopMirror() : nat.startMirror(); } catch (_) {}
    if (!on) track("mirror_start", null);
    setTimeout(sync, 800);
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sync(); });
  addEventListener("focus", sync);
  setInterval(() => { if (document.visibilityState === "visible" && !$("#rowMirror").hidden) sync(); }, 3000);
  sync();
}

/* Version line at the bottom of Settings: web build + native app, if any.
   WEB_BUILD moves in step with the service-worker cache name in sw.js ("goodoo-v37"). */
const WEB_BUILD = 53;
/* ---------- หนังในรถ: movies in the folder picked on the phone (Android and iOS apps) ---------- */
const NATIVE = window.GooDooNative;
const hasLocalMovies = () => !!(NATIVE && typeof NATIVE.listMovies === "function");
function fmtSize(b) {
  b = Number(b) || 0;
  return b >= 1e9 ? (b / 1e9).toFixed(1) + " GB" : b >= 1e6 ? Math.round(b / 1e6) + " MB" : "";
}
function renderLocalMovies() {
  if (!hasLocalMovies()) return;
  $("#localBlock").hidden = false;
  const box = $("#localList"); box.innerHTML = "";
  if (!NATIVE.hasMediaFolder()) {
    $("#localPick").hidden = true;
    box.append(el("button", { class: "local-empty", onclick: () => NATIVE.pickMediaFolder() }, [
      el("span", { class: "le-ic", html: ICON.folder || "" }), el("span", {}, t("local_pick")),
    ]));
    return;
  }
  $("#localPick").hidden = false;
  let items = [];
  try { items = JSON.parse(NATIVE.listMovies() || "[]"); } catch (_) {}
  if (!items.length) { box.append(el("div", { class: "local-none" }, t("local_none"))); return; }
  items.forEach((m) => box.append(el("button", { class: "local-item", onclick: () => {
    track("play_local", { name: m.title });
    NATIVE.playMovie(m.uri, m.title);
  } }, [
    el("span", { class: "li-ic", html: ICON.play }),
    el("span", { class: "li-txt" }, [el("span", { class: "li-name" }, m.title), el("span", { class: "li-sub" }, fmtSize(m.size))]),
  ])));
}
window.goodooMediaChanged = renderLocalMovies;   // called by the Android/iOS app after a folder is picked
if (hasLocalMovies()) $("#localPick").addEventListener("click", () => NATIVE.pickMediaFolder());

function showVersion() {
  const box = $("#appVer"); if (!box) return;
  const parts = [t("ver_web") + " v" + WEB_BUILD];
  try {
    const nat = window.GooDooNative;
    if (nat && typeof nat.appVersion === "function") {
      const os = typeof nat.platform === "function" ? nat.platform() : "Android";  // the Android app has no platform()
      parts.push(os + " " + nat.appVersion());
    }
  } catch (_) {}
  box.textContent = "GooDoo · " + t("version") + " " + parts.join(" · ");
}

/* ---------- Driving mode ---------- */
function setDriving(on) {
  state.driving = on;
  settings.driving = on; saveSettings();
  document.body.classList.toggle("driving", on);
  $("#driveBanner").hidden = !on;
  setSwitch("swDrive", on);
}

/* ---------- Modal ---------- */
const modal = $("#modal");
let modalOk = null;
function openModal(title, fields, onOk) {
  $("#modalTitle").textContent = title;
  const box = $("#modalFields"); box.innerHTML = "";
  fields.forEach((f) => {
    box.append(el("div", { class: "modal-field" }, [
      el("label", {}, f.label),
      el("input", { type: "text", id: "mf_" + f.key, placeholder: f.placeholder || "", value: f.value || "" }),
    ]));
  });
  modalOk = onOk; modal.hidden = false;
  setTimeout(() => $("#mf_" + fields[0].key)?.focus(), 50);
}
/* The same dialog as a plain message with one button. */
function openNotice(title, msg) {
  $("#modalTitle").textContent = title;
  const box = $("#modalFields"); box.innerHTML = "";
  box.append(el("p", { class: "modal-note" }, msg));
  $("#modalCancel").hidden = true;
  $("#modalOk").textContent = t("ok_got_it");
  modalOk = () => true; modal.hidden = false;
}
function closeModal() {
  modal.hidden = true; modalOk = null;
  $("#modalCancel").hidden = false;
  $("#modalOk").textContent = t("save");
}
$("#modalCancel").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
$("#modalOk").addEventListener("click", () => {
  if (!modalOk) return;
  const vals = {};
  $$("#modalFields input").forEach((i) => { vals[i.id.slice(3)] = i.value.trim(); });
  if (modalOk(vals) !== false) closeModal();
});

/* ---------- Player (video) ---------- */
const playerWrap = $("#playerWrap");
const playerBox = $("#playerBox");
function blockedByDriving() {
  if (state.driving) { alert(t("drive_blocked")); return true; }
  return false;
}
let ytApiState = 0, ytPlayer = null, pendingYtId = null;
let currentHls = null;
function destroyHls() { if (currentHls) { try { currentHls.destroy(); } catch (_) {} currentHls = null; } }
function loadYtApi() {
  if (ytApiState !== 0) return;
  ytApiState = 1;
  const s = document.createElement("script");
  s.src = "https://www.youtube.com/iframe_api";
  document.head.appendChild(s);
}
window.onYouTubeIframeAPIReady = function () {
  ytApiState = 2;
  if (pendingYtId) { const id = pendingYtId; pendingYtId = null; createYtPlayer(id); }
};
function createYtPlayer(id) {
  destroyHls();
  if (ytPlayer) { try { ytPlayer.destroy(); } catch (_) {} ytPlayer = null; }
  playerBox.innerHTML = '<div id="ytplayer"></div>';
  ytPlayer = new YT.Player("ytplayer", {
    width: "100%", height: "100%", videoId: id,
    playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1, fs: 1, origin: location.origin, enablejsapi: 1 },
    events: {
      onReady: (e) => { try { e.target.playVideo(); } catch (_) {} },
      onError: (e) => showYtError(id, e && e.data),
    },
  });
}
function showYtError(id, code) {
  if (ytPlayer) { try { ytPlayer.destroy(); } catch (_) {} ytPlayer = null; }
  const embedBlocked = code === 101 || code === 150;
  playerBox.innerHTML = "";
  playerBox.append(el("div", { class: "yt-error" }, [
    el("div", { class: "yt-error-ic" }, "🎬"),
    el("div", { class: "yt-error-msg" }, embedBlocked ? t("yt_embed_off") : t("yt_cant_play")),
    el("button", { class: "btn-primary", onclick: () => window.open(`https://www.youtube.com/watch?v=${id}`, "_blank", "noopener") }, t("open_in_yt")),
  ]));
}
function playYouTube(id, meta) {
  if (blockedByDriving()) return;
  track("play_video", { name: (meta && meta.name) || "YouTube", id });
  playerBox.innerHTML = '<div id="ytplayer"></div>';
  playerWrap.hidden = false;
  playerWrap.scrollIntoView({ behavior: "smooth", block: "start" });
  pushRecent({ t: "video", src: "yt", ref: id, name: meta?.name || "YouTube", sub: meta?.sub || "" });
  if (ytApiState === 2 && window.YT && window.YT.Player) createYtPlayer(id);
  else { pendingYtId = id; loadYtApi(); }
}
function playVideoUrl(url, meta) {
  if (blockedByDriving()) return;
  track("play_video", { name: (meta && meta.name) || t("video") });
  destroyHls();
  playerBox.innerHTML = "";
  playerBox.append(el("video", { src: url, controls: "true", autoplay: "true", playsinline: "true" }));
  playerWrap.hidden = false;
  playerWrap.scrollIntoView({ behavior: "smooth", block: "start" });
  pushRecent({ t: "video", src: "url", ref: url, name: meta?.name || t("video"), sub: meta?.sub || "" });
}
function playVideoItem(v) {
  if (v.src === "yt") playYouTube(v.ref, v);
  else if (v.src === "iptv") playChannel({ url: v.ref, name: v.name, group: v.sub });
  else playVideoUrl(v.ref, v);
}
$("#closePlayer").addEventListener("click", () => {
  destroyHls();
  if (ytPlayer) { try { ytPlayer.destroy(); } catch (_) {} ytPlayer = null; }
  playerBox.innerHTML = ""; playerWrap.hidden = true;
});

/* ---------- IPTV / M3U ---------- */
let iptvChannels = [];
const iptvCache = {};

function parseM3U(text) {
  const lines = (text || "").split(/\r?\n/);
  const out = []; let cur = null;
  for (let ln of lines) {
    ln = ln.trim();
    if (ln.startsWith("#EXTINF")) {
      const name = ln.includes(",") ? ln.slice(ln.lastIndexOf(",") + 1).trim() : "";
      const logo = (ln.match(/tvg-logo="([^"]*)"/i) || [])[1] || "";
      const group = (ln.match(/group-title="([^"]*)"/i) || [])[1] || "";
      cur = { name: name || t("channel"), logo, group };
    } else if (ln && !ln.startsWith("#")) {
      if (cur) { cur.url = ln; out.push(cur); cur = null; }
    }
  }
  return out;
}
async function fetchText(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (r.ok) { const t = await r.text(); if (t && t.includes("#EXT")) return t; }
  } catch (_) {}
  const r = await fetch(CORS_PROXY + encodeURIComponent(url), { signal: AbortSignal.timeout(14000) });
  return await r.text();
}

function renderPlaylists() {
  const row = $("#m3uPlaylists"); row.innerHTML = "";
  $("#iptvEmpty").hidden = db.iptvPlaylists.length > 0;
  db.iptvPlaylists.forEach((p, i) => {
    const chip = el("div", { class: "chip", onclick: () => { selectChip(chip); loadPlaylist(p.url); } }, [
      el("span", {}, "📺 " + p.name),
      el("button", { class: "chip-x", title: t("delete"), onclick: (e) => {
        e.stopPropagation(); db.iptvPlaylists.splice(i, 1); save("iptvPlaylists"); renderPlaylists();
        if (!db.iptvPlaylists.length) { $("#m3uChannels").innerHTML = ""; $("#m3uBar").hidden = true; }
      } }, "✕"),
    ]);
    row.append(chip);
  });
}
function selectChip(chip) {
  $$("#m3uPlaylists .chip").forEach((c) => c.classList.remove("is-active"));
  chip.classList.add("is-active");
}
async function loadPlaylist(url) {
  const box = $("#m3uChannels");
  box.innerHTML = '<div class="ep-empty">' + t("pl_loading") + '</div>';
  $("#m3uBar").hidden = true;
  try {
    let chans = iptvCache[url];
    if (!chans) { chans = parseM3U(await fetchText(url)); iptvCache[url] = chans; }
    iptvChannels = chans;
    if (!chans.length) { box.innerHTML = '<div class="ep-empty">' + t("pl_empty") + '</div>'; return; }
    $("#m3uSearch").value = ""; renderChannels(""); $("#m3uBar").hidden = false;
  } catch (_) {
    box.innerHTML = '<div class="ep-empty">' + t("pl_fail") + '</div>';
  }
}
function renderChannels(q) {
  const box = $("#m3uChannels"); box.innerHTML = "";
  const ql = (q || "").trim().toLowerCase();
  let list = iptvChannels;
  if (ql) list = list.filter((c) => c.name.toLowerCase().includes(ql) || (c.group || "").toLowerCase().includes(ql));
  $("#m3uCount").textContent = t("n_channels", { n: list.length });
  list.slice(0, 150).forEach((c) => {
    const ic = el("div", { class: "ch-logo" });
    if (c.logo) {
      const img = el("img", { src: c.logo, alt: "", loading: "lazy", referrerpolicy: "no-referrer" });
      img.addEventListener("error", () => { img.remove(); if (!ic.childElementCount) ic.append(el("span", { class: "ch-ph", html: ICON.play })); });
      ic.append(img);
    } else ic.append(el("span", { class: "ch-ph", html: ICON.play }));
    box.append(el("button", { class: "ch-card", onclick: () => playChannel(c) }, [
      ic,
      el("div", { class: "ch-name" }, c.name),
      c.group ? el("div", { class: "ch-grp" }, c.group) : null,
    ]));
  });
  if (list.length > 150) box.append(el("div", { class: "ep-empty" }, t("pl_showing", { n: list.length })));
}
function playChannel(c) {
  if (blockedByDriving()) return;
  track("play_channel", { name: c.name, group: c.group || "" });
  destroyHls();
  if (ytPlayer) { try { ytPlayer.destroy(); } catch (_) {} ytPlayer = null; }
  const v = el("video", { controls: "true", autoplay: "true", playsinline: "true" });
  playerBox.innerHTML = ""; playerBox.append(v);
  playerWrap.hidden = false;
  playerWrap.scrollIntoView({ behavior: "smooth", block: "start" });
  const isHls = /\.m3u8(\?|$)/i.test(c.url);
  if (isHls && window.Hls && window.Hls.isSupported()) {
    const hls = new window.Hls({ maxBufferLength: 12 });
    currentHls = hls;
    hls.loadSource(c.url);
    hls.attachMedia(v);
    hls.on(window.Hls.Events.MANIFEST_PARSED, () => { v.play().catch(() => {}); });
    hls.on(window.Hls.Events.ERROR, (_e, d) => { if (d && d.fatal) showChannelError(c.url); });
  } else {
    v.src = c.url;
    v.play().catch(() => {});
    v.addEventListener("error", () => showChannelError(c.url));
  }
  pushRecent({ t: "video", src: "iptv", ref: c.url, name: c.name || t("channel"), sub: c.group || "IPTV" });
}
function showChannelError(url) {
  destroyHls();
  playerBox.innerHTML = "";
  playerBox.append(el("div", { class: "yt-error" }, [
    el("div", { class: "yt-error-ic" }, "📺"),
    el("div", { class: "yt-error-msg" }, t("ch_fail")),
    el("button", { class: "btn-primary", onclick: () => window.open(url, "_blank", "noopener") }, t("open_in_browser")),
  ]));
}
async function addM3u() {
  const url = $("#m3uInput").value.trim();
  if (!/^https?:/i.test(url)) { alert(t("m3u_invalid")); return; }
  const box = $("#m3uChannels");
  box.innerHTML = '<div class="ep-empty">' + t("pl_loading") + '</div>';
  $("#m3uBar").hidden = true;
  try {
    const chans = parseM3U(await fetchText(url));
    iptvCache[url] = chans;
    const name = (url.split("/").pop() || "").split("?")[0] || t("playlist");
    if (!db.iptvPlaylists.some((p) => p.url === url)) { db.iptvPlaylists.unshift({ url, name }); save("iptvPlaylists"); renderPlaylists(); }
    $("#m3uInput").value = "";
    iptvChannels = chans;
    if (!chans.length) { box.innerHTML = '<div class="ep-empty">' + t("pl_empty") + '</div>'; return; }
    $("#m3uSearch").value = ""; renderChannels(""); $("#m3uBar").hidden = false;
  } catch (_) {
    box.innerHTML = '<div class="ep-empty">' + t("pl_fail") + '</div>';
  }
}
$("#m3uAdd").addEventListener("click", addM3u);
$("#m3uInput").addEventListener("keydown", (e) => { if (e.key === "Enter") addM3u(); });
$("#m3uSearch").addEventListener("input", (e) => renderChannels(e.target.value));

/* ---------- Audio ---------- */
const nowPlaying = $("#nowPlaying");
const npTitle = $("#npTitle");
const npToggle = $("#npToggle");
const npFav = $("#npFav");

function markPlayingCard() {
  $$(".s-card").forEach((c) => c.classList.toggle("is-playing", c.dataset.url === state.playingUrl));
}
function setPaused(p) {
  nowPlaying.classList.toggle("paused", p);
  document.body.classList.toggle("audio-paused", p);
  npToggle.innerHTML = p ? ICON.play : ICON.pause;
}
function updateNpFav() {
  if (!state.nowItem || state.nowItem.t !== "station") { npFav.hidden = true; return; }
  npFav.hidden = false;
  const fav = isFavStation(state.nowItem);
  npFav.classList.toggle("is-fav", fav);
  npFav.innerHTML = starSvg(fav);
}
/* Listening time per station/episode, reported when playback stops or switches (≥ 10 s). */
const listen = { name: null, kind: null, start: 0 };
function flushListen() {
  if (listen.name && listen.start) {
    const secs = Math.round((Date.now() - listen.start) / 1000);
    if (secs >= 10) track("listen_time", { name: listen.name, kind: listen.kind, secs });
  }
  listen.start = 0;
}
function playAudio(url, title, sub) {
  flushListen();
  const podcast = sub === t("podcasts");
  listen.name = title || hostName(url); listen.kind = podcast ? "podcast" : "station";
  track(podcast ? "play_podcast" : "play_station", { name: listen.name, sub: podcast ? "" : (sub || "") });
  state.playingUrl = url;
  state.nowItem = { t: "station", url, name: title || url, sub: sub || "" };
  audioEl.src = url;
  audioEl.play().then(() => {
    npTitle.textContent = title || url;
    nowPlaying.hidden = false;
    document.body.classList.add("np-open");
    setPaused(false); markPlayingCard(); updateNpFav();
    updateMediaSession(title || "GooDoo");
    pushRecent(state.nowItem);
  }).catch((err) => {
    npTitle.textContent = t("cant_play") + (err?.message || "error");
    nowPlaying.hidden = false;
    document.body.classList.add("np-open");
  });
}
npToggle.addEventListener("click", () => {
  if (audioEl.paused) { audioEl.play(); setPaused(false); } else { audioEl.pause(); setPaused(true); }
});
$("#npStop").addEventListener("click", () => {
  audioEl.pause(); audioEl.removeAttribute("src"); audioEl.load();
  state.playingUrl = null; nowPlaying.hidden = true; markPlayingCard();
  document.body.classList.remove("np-open");
});
npFav.addEventListener("click", () => { if (state.nowItem?.t === "station") toggleFavStation(state.nowItem); });
audioEl.addEventListener("pause", () => { setPaused(true); flushListen(); });
audioEl.addEventListener("play", () => setPaused(false));
audioEl.addEventListener("playing", () => { if (!listen.start) listen.start = Date.now(); });
audioEl.addEventListener("ended", flushListen);
addEventListener("pagehide", flushListen);
// Long sessions: report every 5 minutes so time isn't lost if the app is killed.
setInterval(() => { if (listen.start && !audioEl.paused) { flushListen(); listen.start = Date.now(); } }, 5 * 60 * 1000);

function handleAudioInput() {
  const v = $("#audioInput").value.trim();
  if (v) playAudio(v, t("custom_stream"));
}
$("#audioPlay").addEventListener("click", handleAudioInput);
$("#audioInput").addEventListener("keydown", (e) => { if (e.key === "Enter") handleAudioInput(); });

function updateMediaSession(title) {
  if (!("mediaSession" in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist: "GooDoo" });
    navigator.mediaSession.setActionHandler("play", () => { audioEl.play(); setPaused(false); });
    navigator.mediaSession.setActionHandler("pause", () => { audioEl.pause(); setPaused(true); });
  } catch (_) {}
}

/* ---------- Card renderers ---------- */
function renderVideoCard(v, grid, { removable, onRemove } = {}) {
  const img = el("img", { alt: v.name, loading: "lazy", referrerpolicy: "no-referrer" });
  if (v.src === "yt") img.src = `https://i.ytimg.com/vi/${v.ref}/mqdefault.jpg`;
  img.addEventListener?.("error", () => img.remove());
  const fav = el("button", { class: "fav-btn" + (isFavVideo(v) ? " is-fav" : ""), title: t("favourite"),
    html: starSvg(isFavVideo(v)),
    onclick: (e) => { e.stopPropagation(); toggleFavVideo(v); } });
  const children = [
    el("div", { class: "v-thumb" }, [v.src === "yt" ? img : null, el("div", { class: "v-play", html: ICON.play })]),
    fav,
    el("div", { class: "v-body" }, [
      el("div", { class: "v-name" }, v.name),
      el("div", { class: "v-sub" }, v.sub || ""),
    ]),
  ];
  if (removable) children.push(el("button", { class: "del-btn", title: t("delete"), html: ICON.trash,
    onclick: (e) => { e.stopPropagation(); onRemove(); } }));
  grid.append(el("button", { class: "v-card", onclick: () => playVideoItem(v) }, children));
}
function renderStationCard(s, grid, idx, { removable, onRemove } = {}) {
  const fav = el("button", { class: "fav-btn" + (isFavStation(s) ? " is-fav" : ""), title: t("favourite"),
    html: starSvg(isFavStation(s)),
    onclick: (e) => { e.stopPropagation(); toggleFavStation(s); } });
  const children = [
    el("div", { class: "s-ic" }, [
      el("span", { class: "s-ic-svg", html: ICON.radio }),
      el("span", { class: "eq", title: t("playing") }, [el("i"), el("i"), el("i"), el("i")]),
    ]),
    el("div", { class: "s-txt" }, [el("div", { class: "s-name" }, s.name), el("div", { class: "s-sub" }, s.sub || "")]),
    fav,
  ];
  if (removable) children.push(el("button", { class: "del-btn", html: ICON.trash, onclick: (e) => { e.stopPropagation(); onRemove(); } }));
  const card = el("button", { class: "s-card", "data-url": s.url, onclick: () => playAudio(s.url, s.name, s.sub) }, children);
  card.style.setProperty("--sc", s.grad || gradFor(idx));
  grid.append(card);
}
function addTile(label, grid, onClick) {
  grid.append(el("button", { class: "add-tile", onclick: onClick }, [
    el("div", { class: "plus", html: ICON.plus }), el("div", {}, label),
  ]));
}

/* ---------- Render: Watch (IPTV only) ---------- */
const isIptvRecent = (x) => x.t === "video" && x.src === "iptv";
function renderRecent() {
  const sec = $("#recentSection"), grid = $("#recentGrid");
  const chans = db.recent.filter(isIptvRecent);
  if (!chans.length) { sec.hidden = true; return; }
  sec.hidden = false; grid.innerHTML = "";
  chans.forEach((v) => renderVideoCard(v, grid, {}));
}
function renderWatch() { renderRecent(); }
$("#recentClear").addEventListener("click", () => {
  db.recent = db.recent.filter((x) => !isIptvRecent(x));
  save("recent"); renderRecent();
});

/* ---------- Render: Listen ---------- */
let thaiLoaded = false;
async function loadThaiStations() {
  thaiLoaded = true;
  const grid = $("#thaiGrid");
  grid.innerHTML = '<div class="ep-empty">' + t("th_loading") + '</div>';
  try {
    const r = await fetch(`${RADIO_API}?countrycode=TH&limit=30&hidebroken=true&order=clickcount&reverse=true`, { signal: AbortSignal.timeout(8000) });
    const data = await r.json();
    const list = data.filter((s) => s.url_resolved).slice(0, 18);
    grid.innerHTML = "";
    if (!list.length) { grid.append(el("div", { class: "ep-empty" }, t("th_none"))); return; }
    list.forEach((s, i) => renderStationCard(
      { url: s.url_resolved, name: s.name.trim() || t("station"), sub: (s.bitrate ? s.bitrate + "kbps" : t("thai_radio")) }, grid, i, {}));
  } catch (_) {
    grid.innerHTML = "";
    grid.append(el("div", { class: "ep-empty" }, t("th_fail")));
  }
}
function renderListen() {
  const fs = $("#favStationSection"), fg = $("#favStationGrid");
  if (db.favStations.length) { fs.hidden = false; fg.innerHTML = ""; db.favStations.forEach((s, i) => renderStationCard(s, fg, i, {})); }
  else fs.hidden = true;
  const ig = $("#intlGrid"); ig.innerHTML = ""; INTL_STATIONS.forEach((s, i) => renderStationCard(s, ig, i, {}));
  const mg = $("#myStationGrid"); mg.innerHTML = "";
  db.customStations.forEach((s, i) => renderStationCard(s, mg, i, {
    removable: true, onRemove: () => { db.customStations.splice(i, 1); save("customStations"); renderListen(); },
  }));
  addTile(t("add_station"), mg, addStationModal);
  renderPodFeeds();
}
function addStationModal() {
  openModal(t("add_station"), [
    { key: "name", label: t("f_station_name"), placeholder: t("f_name") },
    { key: "url", label: t("f_stream_link"), placeholder: "https://..." },
  ], (v) => {
    if (!/^https?:/i.test(v.url)) { alert(t("invalid_link")); return false; }
    db.customStations.unshift({ url: v.url, name: v.name || t("station"), sub: t("added_by_me") });
    save("customStations"); renderListen();
  });
}
$("#addStationBtn").addEventListener("click", addStationModal);

/* ---------- Podcasts ---------- */
function renderPodFeeds() {
  const row = $("#podFeeds"); row.innerHTML = "";
  db.podFeeds.forEach((f, i) => {
    const chip = el("div", { class: "chip", onclick: () => loadEpisodes(f.url) }, [
      el("span", {}, "🎙️ " + f.title),
      el("button", { class: "chip-x", title: t("delete"), onclick: (e) => {
        e.stopPropagation(); db.podFeeds.splice(i, 1); save("podFeeds"); renderPodFeeds(); $("#podEpisodes").innerHTML = "";
      } }, "✕"),
    ]);
    row.append(chip);
  });
}
async function fetchFeed(url) {
  const r = await fetch(CORS_PROXY + encodeURIComponent(url), { signal: AbortSignal.timeout(10000) });
  const text = await r.text();
  const xml = new DOMParser().parseFromString(text, "text/xml");
  const title = xml.querySelector("channel > title, title")?.textContent?.trim() || t("podcasts");
  const eps = Array.from(xml.querySelectorAll("item")).slice(0, 30).map((it) => ({
    title: it.querySelector("title")?.textContent?.trim() || t("episode"),
    url: it.querySelector("enclosure")?.getAttribute("url") || "",
    date: (it.querySelector("pubDate")?.textContent || "").slice(0, 16),
  })).filter((e) => e.url);
  return { title, eps };
}
$("#podAdd").addEventListener("click", addPodcast);
$("#podInput").addEventListener("keydown", (e) => { if (e.key === "Enter") addPodcast(); });
async function addPodcast() {
  const url = $("#podInput").value.trim();
  if (!/^https?:/i.test(url)) { alert(t("rss_invalid")); return; }
  $("#podEpisodes").innerHTML = '<div class="ep-empty">' + t("feed_loading") + '</div>';
  try {
    const feed = await fetchFeed(url);
    if (!db.podFeeds.some((f) => f.url === url)) { db.podFeeds.unshift({ url, title: feed.title }); save("podFeeds"); renderPodFeeds(); }
    $("#podInput").value = "";
    showEpisodes(feed.eps);
  } catch (_) {
    $("#podEpisodes").innerHTML = '<div class="ep-empty">' + t("feed_fail_cors") + '</div>';
  }
}
async function loadEpisodes(url) {
  $$("#podFeeds .chip").forEach((c) => c.classList.remove("is-active"));
  $("#podEpisodes").innerHTML = '<div class="ep-empty">' + t("loading") + '</div>';
  try { showEpisodes((await fetchFeed(url)).eps); }
  catch (_) { $("#podEpisodes").innerHTML = '<div class="ep-empty">' + t("feed_fail") + '</div>'; }
}
function showEpisodes(eps) {
  const box = $("#podEpisodes"); box.innerHTML = "";
  if (!eps.length) { box.append(el("div", { class: "ep-empty" }, t("no_episodes"))); return; }
  eps.forEach((e) => {
    box.append(el("button", { class: "ep-item", onclick: () => playAudio(e.url, e.title, t("podcasts")) }, [
      el("span", { class: "ep-play", html: ICON.play }),
      el("span", { class: "ep-name" }, e.title),
      el("span", { class: "ep-date" }, e.date),
    ]));
  });
}

/* ---------- Init ---------- */
/* ---------- Account / backend: LINE login, usage tracking, admin inbox ----------
   Active only when the app is served by the GooDoo backend. On a static host
   (e.g. GitHub Pages) /api/me isn't there, so the app simply runs ungated. */
const AUTH = { user: null, backend: false };

function track(type, meta) {
  if (!AUTH.user) return;
  try {
    fetch("/api/event", {
      method: "POST", credentials: "same-origin", keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, meta: meta || null }),
    }).catch(() => {});
  } catch (_) {}
}

async function authInit() {
  let r;
  try { r = await fetch("/api/me", { credentials: "same-origin", cache: "no-store" }); }
  catch (_) { return; }                         // offline / no backend
  if (r.status === 401) { AUTH.backend = true; showLoginGate(); return; }
  if (!r.ok) return;                            // static host (404) -> ungated
  let j; try { j = await r.json(); } catch (_) { return; }
  if (!j || !j.user) return;
  AUTH.backend = true; AUTH.user = j.user;
  if (j.user.requirePhone && !j.user.phoneVerified) { showPhoneGate(); return; }
  startSession();
}

/* ---------- Support GooDoo: PromptPay QR (any amount), set in admin ---------- */
let DONATE = null;
async function loadDonate() {
  try {
    const r = await fetch("/api/donate", { cache: "no-store" });
    if (!r.ok) return;
    DONATE = await r.json();
  } catch (_) { return; }
  // Inside the Android/iOS app there is no donate UI at all: only a plain "website" row in Settings
  // (switchable in admin). Donating happens on goodoo.tv.
  const on = !!DONATE && !IN_NATIVE_APP && !!(DONATE.qr || DONATE.link || DONATE.stripe);
  $("#donateBtn").hidden = !on;
  $("#donateCard").hidden = !on;
  $("#siteCard").hidden = !(IN_NATIVE_APP && DONATE && DONATE.inApp);
  // Back from Stripe Checkout: say thanks once and refresh the supporter badge.
  if (/[?&]donated=1\b/.test(location.search)) {
    history.replaceState(null, "", location.pathname + location.hash);
    if (on) openDonate(true);
    setTimeout(refreshDonor, 4000);   // the webhook usually lands within a few seconds
  } else if (/[?&]donate=1\b/.test(location.search)) {
    // Signed in from the landing page's "LINE login to get the badge" button: continue to donating.
    history.replaceState(null, "", location.pathname + location.hash);
    if (on) openDonate();
  }
}
function backFromWebDonate() {
  if (document.visibilityState === "visible" && donateOpenedWeb) { donateOpenedWeb = false; refreshDonor(); }
}
document.addEventListener("visibilitychange", backFromWebDonate);
addEventListener("focus", backFromWebDonate);
async function refreshDonor() {
  try {
    const r = await fetch("/api/me", { credentials: "same-origin", cache: "no-store" });
    const j = r.ok ? await r.json() : null;
    if (j && j.user && AUTH.user) { AUTH.user.donor = j.user.donor; renderAccount(); }
  } catch (_) {}
}
// Stripe (card / PromptPay with the donor's name recorded) is web-only: store rules don't allow
// a developer tip jar with outside payments inside the Android/iOS app.
// The car screen (Android Auto) is part of the app too, but its WebView has no GooDooNative bridge.
const ON_CAR = document.documentElement.classList.contains("car");
const IN_NATIVE_APP = !!window.GooDooNative || ON_CAR;
let dnAmount = 0;
function setDnAmount(v) {
  dnAmount = v;
  $("#dnAmount").value = v || "";
  for (const b of $("#dnAmts").children) b.classList.toggle("on", Number(b.dataset.v) === v);
}
function renderStripeDonate() {
  const s = DONATE && DONATE.stripe;
  const on = !!s && !IN_NATIVE_APP;
  $("#dnStripe").hidden = !on;
  $("#dnOr").hidden = !(on && DONATE.qr);
  if (!on) return;
  const amts = $("#dnAmts"); amts.innerHTML = "";
  for (const v of s.presets) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "dn-amt"; b.dataset.v = v; b.textContent = "฿" + v;
    b.addEventListener("click", () => setDnAmount(v));
    amts.appendChild(b);
  }
  const inp = $("#dnAmount"); inp.min = s.min; inp.max = s.max; inp.placeholder = t("dn_other");
  $("#dnNote").textContent = t("dn_stripe_note", { min: s.min }) +
    (AUTH.user ? " · " + t("dn_as", { name: AUTH.user.name || t("line_user") }) : "");
  setDnAmount(dnAmount || s.presets[1] || s.min);
}
$("#dnAmount").addEventListener("input", (e) => setDnAmount(Math.floor(Number(e.target.value)) || 0));
$("#dnPay").addEventListener("click", async () => {
  const s = DONATE && DONATE.stripe; if (!s) return;
  if (!(dnAmount >= s.min && dnAmount <= s.max)) { alert(t("dn_min", { min: s.min, max: s.max })); return; }
  const btn = $("#dnPay"); btn.disabled = true;
  try {
    const r = await fetch("/api/donate/checkout", { method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ amount: dnAmount, from: location.pathname.startsWith("/app") ? "app" : "" }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.url) throw new Error(j.error || "http " + r.status);
    track("donate_checkout", { amount: dnAmount });
    location.href = j.url;
  } catch (_) { alert(t("dn_fail")); btn.disabled = false; }
});
// App: "เว็บไซต์ GooDoo" opens goodoo.tv in the app's browser, which shares this login (so a
// donation there is in the user's name); the supporter badge is re-checked when they come back.
let donateOpenedWeb = false;
$("#rowSite").addEventListener("click", () => {
  donateOpenedWeb = true;
  track("open_site", null);
  window.open(location.origin + "/#free", "_blank", "noopener"); // lands on the "ใช้ฟรีทั้งหมด" card
});
function openDonate(thanks) {
  if (!DONATE || !DONATE.enabled || IN_NATIVE_APP) return;
  $("#dnThanks").hidden = thanks !== true;
  $("#dnPay").disabled = false;
  renderStripeDonate();
  const box = $("#dnQr"); box.innerHTML = "";
  if (DONATE.qr && window.qrcode) {
    const q = qrcode(0, "M"); q.addData(DONATE.qr); q.make();
    box.innerHTML = q.createSvgTag({ cellSize: 6, margin: 3, scalable: true });
    box.hidden = false;
  } else box.hidden = true;
  $("#dnName").textContent = DONATE.qr ? "PromptPay" + (DONATE.name ? " · " + DONATE.name : "") : "";
  $("#dnHow").hidden = !DONATE.qr;
  const ln = $("#dnLink"); ln.hidden = !DONATE.link;
  ln.onclick = () => window.open(DONATE.link, "_blank", "noopener");
  $("#donate").hidden = false;
  track("donate_open", null);
}
$("#donateBtn").addEventListener("click", () => openDonate());
$("#rowDonate").addEventListener("click", () => openDonate());
$("#dnClose").addEventListener("click", () => { $("#donate").hidden = true; });
$("#donate").addEventListener("click", (e) => { if (e.target.id === "donate") $("#donate").hidden = true; });

function startSession() {
  renderAccount();
  loadDonate();
  updateHello();
  $("#bellBtn").hidden = false;
  track("app_open", null);
  loadInbox();
  // Check for new announcements every minute, and right away when the app comes back to the foreground.
  setInterval(loadInbox, 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") loadInbox(); });
}

async function showLoginGate() {
  $("#loginGate").hidden = false;
  try {
    const c = await (await fetch("/api/config", { credentials: "same-origin" })).json();
    if (c.devLogin) $("#devLogin").hidden = false;
    // Sign in with Apple: in the iPhone app only (its native sheet), when the server supports it.
    if (c.apple && window.GooDooNative && typeof GooDooNative.signInWithApple === "function") {
      $("#appleLogin").hidden = false;
      $("#lgPrompt").dataset.i18n = "login_prompt_any";
      $("#lgPrompt").textContent = t("login_prompt_any");
    }
  } catch (_) {}
}
$("#appleLogin").addEventListener("click", async () => {
  const btn = $("#appleLogin"); btn.disabled = true; $("#lgMsg").textContent = "";
  try {
    const r = await fetch("/auth/apple/nonce", { method: "POST", credentials: "same-origin" });
    const { nonce } = await r.json();
    GooDooNative.signInWithApple(nonce);   // answers through window.goodooAppleResult
  } catch (_) { btn.disabled = false; $("#lgMsg").textContent = t("login_apple_fail"); }
});
window.goodooAppleResult = async (res) => {
  const btn = $("#appleLogin");
  if (!res || res.error) {
    btn.disabled = false;
    if (!res || res.error !== "cancelled") $("#lgMsg").textContent = t("login_apple_fail");
    return;
  }
  try {
    const r = await fetch("/auth/apple", { method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(res) });
    if (!r.ok) throw new Error("rejected");
    $("#loginGate").hidden = true;
    authInit();                            // signed in: same path as opening the app with a session
  } catch (_) { btn.disabled = false; $("#lgMsg").textContent = t("login_apple_fail"); }
};

/* ---------- Mobile number + SMS OTP gate ---------- */
// Server error code -> translated message (null when unknown).
function pgErr(code) {
  if (!code) return null;
  const key = "otp_" + code, msg = t(key);
  return msg === key ? null : msg;
}
let pgTimer = null;
function pgMsg(text, ok) { const m = $("#pgMsg"); m.textContent = text || ""; m.classList.toggle("is-ok", !!ok); }
function showPhoneGate() {
  $("#phoneGate").hidden = false;
  $("#pgPhoneForm").hidden = false; $("#pgOtpForm").hidden = true;
  $("#pgSub").textContent = t("pg_sub");
  setTimeout(() => $("#pgPhone").focus(), 50);
}
function pgCountdown(sec) {
  const btn = $("#pgResend"); clearInterval(pgTimer);
  let s = sec; btn.disabled = true; btn.textContent = t("pg_resend_n", { s });
  pgTimer = setInterval(() => {
    s -= 1;
    if (s <= 0) { clearInterval(pgTimer); btn.disabled = false; btn.textContent = t("pg_resend"); }
    else btn.textContent = t("pg_resend_n", { s });
  }, 1000);
}
async function pgPost(path, body) {
  const r = await fetch(path, { method: "POST", credentials: "same-origin",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  let j = {}; try { j = await r.json(); } catch (_) {}
  return { ok: r.ok, ...j };
}
async function pgRequest() {
  const phone = $("#pgPhone").value.trim();
  if (!phone) { pgMsg(t("otp_invalid_phone")); return; }
  const btn = $("#pgSend"); btn.disabled = true; pgMsg(t("otp_sending"), true);
  const r = await pgPost("/api/phone/request", { phone });
  btn.disabled = false;
  if (!r.ok) {
    pgMsg(pgErr(r.error) || t("otp_error") + (r.retryIn ? t("otp_wait", { s: r.retryIn }) : ""));
    if (r.error === "cooldown" && !$("#pgOtpForm").hidden) pgCountdown(r.retryIn || 60);
    return;
  }
  $("#pgPhoneForm").hidden = true; $("#pgOtpForm").hidden = false;
  $("#pgSub").textContent = t("otp_sent_to", { p: r.phone }) + (r.refno ? t("otp_ref", { r: r.refno }) : "");
  pgMsg(r.devCode ? t("otp_dev", { c: r.devCode }) : "", true);
  $("#pgOtp").value = ""; setTimeout(() => $("#pgOtp").focus(), 50);
  pgCountdown(r.cooldown || 60);
}
async function pgVerify() {
  const code = $("#pgOtp").value.replace(/\D/g, "");
  if (code.length < 4) { pgMsg(t("otp_need6")); return; }
  const btn = $("#pgVerify"); btn.disabled = true;
  const r = await pgPost("/api/phone/verify", { code });
  btn.disabled = false;
  if (!r.ok) {
    let msg = pgErr(r.error) || t("otp_fail");
    if (r.error === "wrong_code" && r.attemptsLeft != null) msg += t("otp_left", { n: r.attemptsLeft });
    pgMsg(msg);
    if (r.error === "expired" || r.error === "too_many_attempts") { $("#pgOtpForm").hidden = true; $("#pgPhoneForm").hidden = false; }
    return;
  }
  clearInterval(pgTimer);
  AUTH.user.phoneVerified = true; AUTH.user.phone = r.phone;
  $("#phoneGate").hidden = true;
  startSession();
}
$("#pgPhoneForm").addEventListener("submit", (e) => { e.preventDefault(); pgRequest(); });
$("#pgOtpForm").addEventListener("submit", (e) => { e.preventDefault(); pgVerify(); });
$("#pgResend").addEventListener("click", pgRequest);
$("#pgChange").addEventListener("click", () => { clearInterval(pgTimer); showPhoneGate(); pgMsg(""); });
// Codes are usually 6 digits (auto-submit); 4–8 are accepted for providers configured otherwise.
$("#pgOtp").addEventListener("input", (e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 8); e.target.value = v; if (v.length === 6) pgVerify(); });

function renderAccount() {
  const u = AUTH.user; if (!u) return;
  $("#accountCard").hidden = false;
  $("#deleteAccBtn").hidden = false;
  $("#accName").textContent = u.name || t("line_user");
  $("#accSub").textContent = u.phone ? `LINE · ${u.phone}` : t("acc_line");
  $("#accDonor").hidden = !u.donor;
  const av = $("#accAvatar");
  if (u.picture) av.src = u.picture; else av.removeAttribute("src");
}
// Delete account (Google Play requires in-app deletion): removes the LINE account link, phone
// number and all usage history on the server, then signs out.
$("#deleteAccBtn").addEventListener("click", async () => {
  if (!confirm(t("delete_confirm1"))) return;
  if (!confirm(t("delete_confirm2"))) return;
  try {
    const r = await fetch("/api/account/delete", { method: "POST", credentials: "same-origin" });
    if (!r.ok) throw new Error("http " + r.status);
    alert(t("delete_done"));
    location.reload();
  } catch (_) { alert(t("delete_fail")); }
});
$("#logoutBtn").addEventListener("click", async () => {
  try { await fetch("/auth/logout", { method: "POST", credentials: "same-origin" }); } catch (_) {}
  location.reload();
});

let inboxItems = [];
async function loadInbox() {
  try {
    const r = await fetch("/api/announcements", { credentials: "same-origin", cache: "no-store" });
    if (!r.ok) return;
    inboxItems = (await r.json()).items || [];
  } catch (_) { return; }
  const unread = inboxItems.filter((a) => !a.is_read).length;
  const dot = $("#bellDot");
  dot.hidden = unread === 0;
  dot.textContent = unread > 9 ? "9+" : String(unread);
  // New announcement: pop the inbox open by itself (not while driving mode is on — then only the bell badge shows).
  if (unread && $("#inbox").hidden && !settings.driving) openInbox();
}
function fmtStamp(s) {
  try { return new Date(String(s).replace(" ", "T") + "Z").toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }); }
  catch (_) { return s; }
}
function openInbox() {
  const list = $("#inboxList"); list.innerHTML = "";
  if (!inboxItems.length) list.append(el("div", { class: "inbox-empty" }, t("inbox_empty")));
  inboxItems.forEach((a) => list.append(el("div", { class: "inbox-item" + (a.is_read ? "" : " is-new") }, [
    el("div", { class: "ii-title" }, a.title),
    el("div", { class: "ii-body" }, a.body),
    el("div", { class: "ii-date" }, fmtStamp(a.created_at)),
  ])));
  $("#inbox").hidden = false;
  const unread = inboxItems.filter((a) => !a.is_read);
  unread.forEach((a) => {
    a.is_read = 1;
    fetch(`/api/announcements/${a.id}/read`, { method: "POST", credentials: "same-origin" }).catch(() => {});
  });
  if (unread.length) track("announcement_read", { count: unread.length });
  $("#bellDot").hidden = true;
}
$("#bellBtn").addEventListener("click", openInbox);
$("#inboxClose").addEventListener("click", () => { $("#inbox").hidden = true; });
$("#inbox").addEventListener("click", (e) => { if (e.target.id === "inbox") $("#inbox").hidden = true; });

function init() {
  applyI18n(document);
  $("#pgResend").textContent = t("pg_resend");
  injectIcons();
  $("#inboxClose").innerHTML = ICON.x;
  $("#dnClose").innerHTML = ICON.x;
  tickClock();
  setInterval(tickClock, 15000);
  npToggle.innerHTML = ICON.pause;
  $("#npStop").innerHTML = ICON.stop;
  initSettings();
  setDriving(settings.driving);
  renderServices();
  renderRecentSites();
  const src = $("#siteRecentClear");
  if (src) src.addEventListener("click", () => { db.recentSites = []; save("recentSites"); renderRecentSites(); });
  renderWatch();
  renderListen();
  renderPlaylists();
  updateNpFav();
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
  authInit();
}
init();
