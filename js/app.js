"use strict";

/* ============================================================
   GooDoo — car media hub (JN-PLAY style)
   ============================================================ */

/* ---------- UI icons (monochrome, currentColor) ---------- */
const ICON = {
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
  car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12.5l1.6-4.3A3 3 0 0 1 8 6.3h8a3 3 0 0 1 2.9 1.9l1.6 4.3V17a1 1 0 0 1-1 1H18a1 1 0 0 1-1-1v-.6H7V17a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1z"/><path d="M3.8 12.5h16.4"/><circle cx="7.6" cy="14.4" r="1.15" fill="currentColor" stroke="none"/><circle cx="16.4" cy="14.4" r="1.15" fill="currentColor" stroke="none"/></svg>',
  music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17.5V5.8l10-2v10"/><circle cx="6.3" cy="17.5" r="2.7" fill="currentColor" stroke="none"/><circle cx="16.3" cy="15.3" r="2.7" fill="currentColor" stroke="none"/></svg>',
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
const QUICK_WATCH = [
  { src: "yt", ref: "jfKfPfyJRdk", name: "lofi hip hop radio", sub: "ชิล 24 ชม." },
  { src: "yt", ref: "5qap5aO4i9A", name: "lofi beats", sub: "เพลงทำงาน" },
  { src: "yt", ref: "DWcJFNfaw9c", name: "Thailand in 4K", sub: "วิวสวย ๆ" },
  { src: "yt", ref: "21X5lGlDOfg", name: "Nature Relaxation", sub: "ธรรมชาติ 4K" },
  { src: "yt", ref: "1La4QzGeaaQ", name: "Relaxing Jazz", sub: "คาเฟ่แจ๊ส" },
  { src: "yt", ref: "5yx6BWlEVcY", name: "Chillhop Essentials", sub: "บีตชิล" },
];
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

const VIEW_META = {
  browser: "ดูในแอพ",
  watch: "ดูในรถ",
  listen: "ฟังในรถ",
  settings: "ตั้งค่า",
};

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
};
const save = (k) => store.set(k, db[k]);

const settings = Object.assign(
  { theme: "dark", autoTheme: false, uiSize: "std", desktopWeb: true, driving: false },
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

/* ---------- Views ---------- */
function switchView(name) {
  $$(".tab-btn[data-view]").forEach((t) => t.classList.toggle("is-active", t.dataset.view === name));
  $$(".view").forEach((v) => v.classList.toggle("is-active", v.dataset.view === name));
  $("#viewTitle").textContent = VIEW_META[name] || "";
  $(".scroll").scrollTop = 0;
  if (name === "listen" && !thaiLoaded) loadThaiStations();
  track("view", { view: name });
}
$("#tabs").addEventListener("click", (e) => {
  const b = e.target.closest(".tab-btn[data-view]");
  if (b) switchView(b.dataset.view);
});

/* ---------- Browser tab ---------- */
function openService(url, meta) {
  pushRecentSite(url, meta);
  track("open_service", { name: (meta && meta.name) || hostName(url), url: String(url).slice(0, 300) });
  window.open(url, "_blank", "noopener");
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
    grid.append(el("button", { class: "svc", onclick: () => openService(s.url, s) },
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
$("#webReload").addEventListener("click", openWeb);
$("#webInput").addEventListener("keydown", (e) => { if (e.key === "Enter") openWeb(); });

let svcFavOnly = false;
$("#favFilter").addEventListener("click", () => {
  svcFavOnly = !svcFavOnly;
  $("#favFilter").classList.toggle("is-on", svcFavOnly);
  renderServices();
});
$("#navRow").addEventListener("click", (e) => {
  const b = e.target.closest(".nav-btn"); if (!b) return;
  switch (b.dataset.nav) {
    case "back": history.back(); break;
    case "fwd": history.forward(); break;
    case "home": switchView("browser"); break;
    case "tabs": $(".scroll").scrollTop = 0; break;
    case "more": switchView("settings"); break;
  }
});

function isFavSvc(name) { return db.favServices.includes(name); }
function toggleFavSvc(name) {
  const i = db.favServices.indexOf(name);
  if (i >= 0) db.favServices.splice(i, 1); else db.favServices.push(name);
  save("favServices"); renderServices();
}

function renderServices() {
  const grid = $("#serviceGrid"); grid.innerHTML = "";
  const list = SERVICES.concat(db.customApps.map((a, ci) => ({
    name: a.name, url: a.url, bg: a.bg || "#1e2b43", custom: true, ci,
  })));
  list.forEach((s) => {
    if (svcFavOnly && !isFavSvc(s.name)) return;
    const ic = el("div", { class: "svc-ic" });
    ic.style.background = s.bg;
    ic.innerHTML = s.icon ||
      `<svg viewBox="0 0 100 100"><text x="50" y="62" font-size="38" font-weight="800" fill="#fff" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif">${(s.name[0] || "W").toUpperCase()}</text></svg>`;
    const star = el("button", { class: "svc-star" + (isFavSvc(s.name) ? " is-fav" : ""), title: "รายการโปรด",
      html: starSvg(isFavSvc(s.name)),
      onclick: (e) => { e.stopPropagation(); toggleFavSvc(s.name); } });
    const children = [ic, el("div", { class: "svc-name" }, s.name), star];
    if (s.custom) children.push(el("button", { class: "svc-del", html: ICON.trash, title: "ลบ",
      onclick: (e) => { e.stopPropagation(); db.customApps.splice(s.ci, 1); save("customApps"); renderServices(); } }));
    grid.append(el("button", { class: "svc", onclick: () => openService(s.url, { name: s.name, bg: s.bg, icon: s.icon }) }, children));
  });
  const addIc = el("div", { class: "svc-ic", html: ICON.plus });
  addIc.style.background = "var(--surface-2)";
  addIc.style.color = "var(--muted)";
  grid.append(el("button", { class: "svc", onclick: addServiceModal }, [addIc, el("div", { class: "svc-name" }, "เพิ่มลิงก์")]));
}
function addServiceModal() {
  openModal("เพิ่มลิงก์บริการ", [
    { key: "name", label: "ชื่อ", placeholder: "ชื่อบริการ" },
    { key: "url", label: "ลิงก์", placeholder: "https://..." },
  ], (v) => {
    if (!/^https?:/i.test(v.url)) { alert("ลิงก์ไม่ถูกต้อง"); return false; }
    db.customApps.push({ name: v.name || "เว็บ", url: v.url });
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
function applyUiSize() {
  if (settings.uiSize === "std") document.documentElement.removeAttribute("data-ui");
  else document.documentElement.setAttribute("data-ui", settings.uiSize);
  segSet("segSize", settings.uiSize);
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

function initSettings() {
  applyTheme();
  applyUiSize();
  setSwitch("swAutoTheme", settings.autoTheme);
  setSwitch("swDesktop", settings.desktopWeb);
  setSwitch("swDrive", settings.driving);

  $("#segTheme").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-val]"); if (!b) return;
    settings.autoTheme = false; setSwitch("swAutoTheme", false);
    settings.theme = b.dataset.val; saveSettings(); applyTheme();
  });
  $("#segSize").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-val]"); if (!b) return;
    settings.uiSize = b.dataset.val; saveSettings(); applyUiSize();
  });
  $("#swAutoTheme").addEventListener("click", () => {
    settings.autoTheme = !settings.autoTheme; setSwitch("swAutoTheme", settings.autoTheme);
    saveSettings(); applyTheme();
  });
  $("#swDesktop").addEventListener("click", () => {
    settings.desktopWeb = !settings.desktopWeb; setSwitch("swDesktop", settings.desktopWeb); saveSettings();
  });
  $("#swDrive").addEventListener("click", () => setDriving(!state.driving));
  $("#rowFs").addEventListener("click", () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  });
  const mf = $("#rowMediaFolder");
  if (mf && window.GooDooNative && typeof window.GooDooNative.pickMediaFolder === "function") {
    mf.hidden = false;
    mf.addEventListener("click", () => { try { window.GooDooNative.pickMediaFolder(); } catch (_) {} });
  }
  $("#rowExport")?.addEventListener("click", exportData);
  const imp = $("#importFile");
  $("#rowImport")?.addEventListener("click", () => imp && imp.click());
  imp?.addEventListener("change", () => { if (imp.files && imp.files[0]) importData(imp.files[0]); imp.value = ""; });
}

function exportData() {
  const data = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("ta.")) data[k] = localStorage.getItem(k);
    }
  } catch (_) {}
  const payload = { app: "GooDoo", version: 1, exportedAt: new Date().toISOString(), data };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = el("a", { href: url, download: "goodoo-backup.json" });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function importData(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const parsed = JSON.parse(r.result);
      const d = parsed && parsed.data ? parsed.data : parsed;
      if (!d || typeof d !== "object") throw new Error("bad");
      Object.keys(d).forEach((k) => { if (k.startsWith("ta.")) localStorage.setItem(k, d[k]); });
      alert("นำเข้าข้อมูลสำเร็จ กำลังโหลดใหม่…");
      location.reload();
    } catch (_) { alert("ไฟล์สำรองไม่ถูกต้อง"); }
  };
  r.readAsText(file);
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
function closeModal() { modal.hidden = true; modalOk = null; }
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
  if (state.driving) { alert("โหมดขับขี่เปิดอยู่ — วิดีโอถูกปิดเพื่อความปลอดภัย"); return true; }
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
    el("div", { class: "yt-error-msg" }, embedBlocked ? "วิดีโอนี้เจ้าของปิดการฝังในแอป" : "เล่นวิดีโอนี้ในแอปไม่ได้"),
    el("button", { class: "btn-primary", onclick: () => window.open(`https://www.youtube.com/watch?v=${id}`, "_blank", "noopener") }, "เปิดใน YouTube ↗"),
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
  track("play_video", { name: (meta && meta.name) || "วิดีโอ" });
  destroyHls();
  playerBox.innerHTML = "";
  playerBox.append(el("video", { src: url, controls: "true", autoplay: "true", playsinline: "true" }));
  playerWrap.hidden = false;
  playerWrap.scrollIntoView({ behavior: "smooth", block: "start" });
  pushRecent({ t: "video", src: "url", ref: url, name: meta?.name || "วิดีโอ", sub: meta?.sub || "" });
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
      cur = { name: name || "ช่อง", logo, group };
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
  db.iptvPlaylists.forEach((p, i) => {
    const chip = el("div", { class: "chip", onclick: () => { selectChip(chip); loadPlaylist(p.url); } }, [
      el("span", {}, "📺 " + p.name),
      el("button", { class: "chip-x", title: "ลบ", onclick: (e) => {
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
  box.innerHTML = '<div class="ep-empty">กำลังโหลดเพลย์ลิสต์…</div>';
  $("#m3uBar").hidden = true;
  try {
    let chans = iptvCache[url];
    if (!chans) { chans = parseM3U(await fetchText(url)); iptvCache[url] = chans; }
    iptvChannels = chans;
    if (!chans.length) { box.innerHTML = '<div class="ep-empty">ไม่พบช่องในเพลย์ลิสต์นี้</div>'; return; }
    $("#m3uSearch").value = ""; renderChannels(""); $("#m3uBar").hidden = false;
  } catch (_) {
    box.innerHTML = '<div class="ep-empty">โหลดเพลย์ลิสต์ไม่ได้ (ลิงก์ผิด หรือถูกบล็อก CORS)</div>';
  }
}
function renderChannels(q) {
  const box = $("#m3uChannels"); box.innerHTML = "";
  const ql = (q || "").trim().toLowerCase();
  let list = iptvChannels;
  if (ql) list = list.filter((c) => c.name.toLowerCase().includes(ql) || (c.group || "").toLowerCase().includes(ql));
  $("#m3uCount").textContent = list.length + " ช่อง";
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
  if (list.length > 150) box.append(el("div", { class: "ep-empty" }, `แสดง 150 จาก ${list.length} ช่อง — พิมพ์ค้นหาเพื่อกรอง`));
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
  pushRecent({ t: "video", src: "iptv", ref: c.url, name: c.name || "ช่อง", sub: c.group || "IPTV" });
}
function showChannelError(url) {
  destroyHls();
  playerBox.innerHTML = "";
  playerBox.append(el("div", { class: "yt-error" }, [
    el("div", { class: "yt-error-ic" }, "📺"),
    el("div", { class: "yt-error-msg" }, "เล่นช่องนี้ไม่ได้ (ช่องปิด หรือถูกบล็อก CORS)"),
    el("button", { class: "btn-primary", onclick: () => window.open(url, "_blank", "noopener") }, "ลองเปิดในเบราว์เซอร์ ↗"),
  ]));
}
async function addM3u() {
  const url = $("#m3uInput").value.trim();
  if (!/^https?:/i.test(url)) { alert("วางลิงก์ .m3u / .m3u8 ที่ถูกต้อง"); return; }
  const box = $("#m3uChannels");
  box.innerHTML = '<div class="ep-empty">กำลังโหลดเพลย์ลิสต์…</div>';
  $("#m3uBar").hidden = true;
  try {
    const chans = parseM3U(await fetchText(url));
    iptvCache[url] = chans;
    const name = (url.split("/").pop() || "").split("?")[0] || "เพลย์ลิสต์";
    if (!db.iptvPlaylists.some((p) => p.url === url)) { db.iptvPlaylists.unshift({ url, name }); save("iptvPlaylists"); renderPlaylists(); }
    $("#m3uInput").value = "";
    iptvChannels = chans;
    if (!chans.length) { box.innerHTML = '<div class="ep-empty">ไม่พบช่องในเพลย์ลิสต์นี้</div>'; return; }
    $("#m3uSearch").value = ""; renderChannels(""); $("#m3uBar").hidden = false;
  } catch (_) {
    box.innerHTML = '<div class="ep-empty">โหลดเพลย์ลิสต์ไม่ได้ (ลิงก์ผิด หรือถูกบล็อก CORS)</div>';
  }
}
$("#m3uAdd").addEventListener("click", addM3u);
$("#m3uInput").addEventListener("keydown", (e) => { if (e.key === "Enter") addM3u(); });
$("#m3uSearch").addEventListener("input", (e) => renderChannels(e.target.value));

/* ---------- Watch search ---------- */
function handleWatchInput() {
  const val = $("#ytInput").value.trim();
  if (!val) return;
  const yt = parseYouTubeId(val);
  if (yt) return playYouTube(yt, { name: "YouTube" });
  if (looksLikeAudio(val) && !looksLikeMedia(val)) return playAudio(val, "สตรีมที่กำหนดเอง");
  if (/^https?:/i.test(val)) return playVideoUrl(val, { name: "วิดีโอ" });
  youtubeSearch(val);
}
$("#ytPlay").addEventListener("click", handleWatchInput);
$("#ytInput").addEventListener("keydown", (e) => { if (e.key === "Enter") handleWatchInput(); });

async function youtubeSearch(query) {
  const sec = $("#searchSection"), grid = $("#searchResults");
  $("#searchTitle").textContent = `ผลการค้นหา: ${query}`;
  sec.hidden = false;
  grid.innerHTML = '<div class="ep-empty">กำลังค้นหา…</div>';
  sec.scrollIntoView({ behavior: "smooth", block: "start" });
  for (const base of PIPED_INSTANCES) {
    try {
      const r = await fetch(`${base}/search?q=${encodeURIComponent(query)}&filter=videos`, { signal: AbortSignal.timeout(6000) });
      if (!r.ok) continue;
      const data = await r.json();
      const items = (data.items || []).filter((x) => x.url && x.url.includes("/watch")).slice(0, 12);
      if (!items.length) continue;
      grid.innerHTML = "";
      items.forEach((it) => {
        const id = (it.url.split("v=")[1] || "").slice(0, 11);
        if (!id) return;
        renderVideoCard({ src: "yt", ref: id, name: it.title || "วิดีโอ", sub: it.uploaderName || "" }, grid, {});
      });
      return;
    } catch (_) { /* next */ }
  }
  grid.innerHTML = "";
  grid.append(el("div", { class: "ep-empty" }, "ค้นหาในแอปไม่ได้ตอนนี้ — เปิดผลใน YouTube แทน"));
  grid.append(el("button", { class: "btn-primary", onclick: () =>
    window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, "_blank", "noopener") }, "เปิดใน YouTube ↗"));
}
$("#searchClear").addEventListener("click", () => { $("#searchSection").hidden = true; $("#searchResults").innerHTML = ""; });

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
function playAudio(url, title, sub) {
  track("play_station", { name: title || hostName(url) });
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
    npTitle.textContent = "เล่นไม่ได้: " + (err?.message || "error");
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
audioEl.addEventListener("pause", () => setPaused(true));
audioEl.addEventListener("play", () => setPaused(false));

function handleAudioInput() {
  const v = $("#audioInput").value.trim();
  if (v) playAudio(v, "สตรีมที่กำหนดเอง");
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
  const fav = el("button", { class: "fav-btn" + (isFavVideo(v) ? " is-fav" : ""), title: "รายการโปรด",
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
  if (removable) children.push(el("button", { class: "del-btn", title: "ลบ", html: ICON.trash,
    onclick: (e) => { e.stopPropagation(); onRemove(); } }));
  grid.append(el("button", { class: "v-card", onclick: () => playVideoItem(v) }, children));
}
function renderStationCard(s, grid, idx, { removable, onRemove } = {}) {
  const fav = el("button", { class: "fav-btn" + (isFavStation(s) ? " is-fav" : ""), title: "รายการโปรด",
    html: starSvg(isFavStation(s)),
    onclick: (e) => { e.stopPropagation(); toggleFavStation(s); } });
  const children = [
    el("div", { class: "s-ic", html: ICON.radio }),
    el("div", { class: "s-now" }, [
      el("span", { class: "eq" }, [el("i"), el("i"), el("i"), el("i")]),
      el("span", { class: "s-now-lbl" }, "กำลังเล่น"),
    ]),
    el("div", {}, [el("div", { class: "s-name" }, s.name), el("div", { class: "s-sub" }, s.sub || "")]),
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

/* ---------- Render: Watch ---------- */
function renderRecent() {
  const sec = $("#recentSection"), grid = $("#recentGrid");
  const vids = db.recent.filter((x) => x.t === "video");
  if (!vids.length) { sec.hidden = true; return; }
  sec.hidden = false; grid.innerHTML = "";
  vids.forEach((v) => renderVideoCard(v, grid, {}));
}
function renderWatch() {
  const fs = $("#favVideoSection"), fg = $("#favVideoGrid");
  if (db.favVideos.length) { fs.hidden = false; fg.innerHTML = ""; db.favVideos.forEach((v) => renderVideoCard(v, fg, {})); }
  else fs.hidden = true;
  const grid = $("#quickWatch"); grid.innerHTML = "";
  QUICK_WATCH.forEach((v) => renderVideoCard(v, grid, {}));
  db.customVideos.forEach((v, i) => renderVideoCard(v, grid, {
    removable: true, onRemove: () => { db.customVideos.splice(i, 1); save("customVideos"); renderWatch(); },
  }));
  addTile("เพิ่มวิดีโอ", grid, () => openModal("เพิ่มวิดีโอ", [
    { key: "name", label: "ชื่อ", placeholder: "ชื่อวิดีโอ" },
    { key: "link", label: "ลิงก์ YouTube", placeholder: "วางลิงก์ YouTube" },
  ], (v) => {
    const id = parseYouTubeId(v.link);
    if (!id) { alert("ลิงก์ YouTube ไม่ถูกต้อง"); return false; }
    db.customVideos.unshift({ src: "yt", ref: id, name: v.name || "วิดีโอ", sub: "เพิ่มเอง" });
    save("customVideos"); renderWatch();
  }));
  renderRecent();
}

/* ---------- Render: Listen ---------- */
let thaiLoaded = false;
async function loadThaiStations() {
  thaiLoaded = true;
  const grid = $("#thaiGrid");
  grid.innerHTML = '<div class="ep-empty">กำลังโหลดสถานีไทย…</div>';
  try {
    const r = await fetch(`${RADIO_API}?countrycode=TH&limit=30&hidebroken=true&order=clickcount&reverse=true`, { signal: AbortSignal.timeout(8000) });
    const data = await r.json();
    const list = data.filter((s) => s.url_resolved).slice(0, 18);
    grid.innerHTML = "";
    if (!list.length) { grid.append(el("div", { class: "ep-empty" }, "ไม่พบสถานีไทย — เพิ่มเองได้ที่ 'สถานีของฉัน'")); return; }
    list.forEach((s, i) => renderStationCard(
      { url: s.url_resolved, name: s.name.trim() || "สถานี", sub: (s.bitrate ? s.bitrate + "kbps" : "วิทยุไทย") }, grid, i, {}));
  } catch (_) {
    grid.innerHTML = "";
    grid.append(el("div", { class: "ep-empty" }, "โหลดสถานีไทยไม่ได้ (ออฟไลน์?) — เพิ่มเองได้ที่ 'สถานีของฉัน'"));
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
  addTile("เพิ่มสถานี", mg, addStationModal);
  renderPodFeeds();
}
function addStationModal() {
  openModal("เพิ่มสถานี", [
    { key: "name", label: "ชื่อสถานี", placeholder: "ชื่อ" },
    { key: "url", label: "ลิงก์สตรีม", placeholder: "https://..." },
  ], (v) => {
    if (!/^https?:/i.test(v.url)) { alert("ลิงก์ไม่ถูกต้อง"); return false; }
    db.customStations.unshift({ url: v.url, name: v.name || "สถานี", sub: "เพิ่มเอง" });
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
      el("button", { class: "chip-x", title: "ลบ", onclick: (e) => {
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
  const title = xml.querySelector("channel > title, title")?.textContent?.trim() || "พอดแคสต์";
  const eps = Array.from(xml.querySelectorAll("item")).slice(0, 30).map((it) => ({
    title: it.querySelector("title")?.textContent?.trim() || "ตอน",
    url: it.querySelector("enclosure")?.getAttribute("url") || "",
    date: (it.querySelector("pubDate")?.textContent || "").slice(0, 16),
  })).filter((e) => e.url);
  return { title, eps };
}
$("#podAdd").addEventListener("click", addPodcast);
$("#podInput").addEventListener("keydown", (e) => { if (e.key === "Enter") addPodcast(); });
async function addPodcast() {
  const url = $("#podInput").value.trim();
  if (!/^https?:/i.test(url)) { alert("วางลิงก์ RSS ที่ถูกต้อง"); return; }
  $("#podEpisodes").innerHTML = '<div class="ep-empty">กำลังโหลดฟีด…</div>';
  try {
    const feed = await fetchFeed(url);
    if (!db.podFeeds.some((f) => f.url === url)) { db.podFeeds.unshift({ url, title: feed.title }); save("podFeeds"); renderPodFeeds(); }
    $("#podInput").value = "";
    showEpisodes(feed.eps);
  } catch (_) {
    $("#podEpisodes").innerHTML = '<div class="ep-empty">โหลดฟีดไม่ได้ (บางฟีดบล็อก CORS)</div>';
  }
}
async function loadEpisodes(url) {
  $$("#podFeeds .chip").forEach((c) => c.classList.remove("is-active"));
  $("#podEpisodes").innerHTML = '<div class="ep-empty">กำลังโหลด…</div>';
  try { showEpisodes((await fetchFeed(url)).eps); }
  catch (_) { $("#podEpisodes").innerHTML = '<div class="ep-empty">โหลดฟีดไม่ได้</div>'; }
}
function showEpisodes(eps) {
  const box = $("#podEpisodes"); box.innerHTML = "";
  if (!eps.length) { box.append(el("div", { class: "ep-empty" }, "ไม่พบตอน")); return; }
  eps.forEach((e) => {
    box.append(el("button", { class: "ep-item", onclick: () => playAudio(e.url, e.title, "พอดแคสต์") }, [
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

function startSession() {
  renderAccount();
  $("#bellBtn").hidden = false;
  track("app_open", null);
  loadInbox();
  setInterval(loadInbox, 5 * 60 * 1000);
}

async function showLoginGate() {
  $("#loginGate").hidden = false;
  try {
    const c = await (await fetch("/api/config", { credentials: "same-origin" })).json();
    if (c.devLogin) $("#devLogin").hidden = false;
  } catch (_) {}
}

/* ---------- Mobile number + SMS OTP gate ---------- */
const PG_ERR = {
  invalid_phone: "เบอร์มือถือไม่ถูกต้อง (ต้องขึ้นต้น 06/08/09 และมี 10 หลัก)",
  cooldown: "ขอรหัสถี่เกินไป กรุณารอสักครู่",
  too_many: "ขอรหัสเกินจำนวนที่กำหนด กรุณาลองใหม่ใน 1 ชั่วโมง",
  sms_failed: "ส่ง SMS ไม่สำเร็จ กรุณาลองใหม่",
  no_code: "กรุณาขอรหัส OTP ก่อน",
  expired: "รหัสหมดอายุแล้ว กรุณาขอรหัสใหม่",
  too_many_attempts: "กรอกผิดเกินกำหนด กรุณาขอรหัสใหม่",
  wrong_code: "รหัสไม่ถูกต้อง",
};
let pgTimer = null;
function pgMsg(text, ok) { const m = $("#pgMsg"); m.textContent = text || ""; m.classList.toggle("is-ok", !!ok); }
function showPhoneGate() {
  $("#phoneGate").hidden = false;
  $("#pgPhoneForm").hidden = false; $("#pgOtpForm").hidden = true;
  $("#pgSub").textContent = "กรอกเบอร์มือถือเพื่อรับรหัส OTP ทาง SMS";
  setTimeout(() => $("#pgPhone").focus(), 50);
}
function pgCountdown(sec) {
  const btn = $("#pgResend"); clearInterval(pgTimer);
  let s = sec; btn.disabled = true; btn.textContent = `ส่งรหัสอีกครั้ง (${s})`;
  pgTimer = setInterval(() => {
    s -= 1;
    if (s <= 0) { clearInterval(pgTimer); btn.disabled = false; btn.textContent = "ส่งรหัสอีกครั้ง"; }
    else btn.textContent = `ส่งรหัสอีกครั้ง (${s})`;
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
  if (!phone) { pgMsg(PG_ERR.invalid_phone); return; }
  const btn = $("#pgSend"); btn.disabled = true; pgMsg("กำลังส่งรหัส…", true);
  const r = await pgPost("/api/phone/request", { phone });
  btn.disabled = false;
  if (!r.ok) {
    pgMsg(PG_ERR[r.error] || "เกิดข้อผิดพลาด" + (r.retryIn ? ` (รอ ${r.retryIn} วินาที)` : ""));
    if (r.error === "cooldown" && !$("#pgOtpForm").hidden) pgCountdown(r.retryIn || 60);
    return;
  }
  $("#pgPhoneForm").hidden = true; $("#pgOtpForm").hidden = false;
  $("#pgSub").textContent = `ส่งรหัสไปที่ ${r.phone} แล้ว`;
  pgMsg(r.devCode ? `โหมดทดสอบ: รหัสคือ ${r.devCode}` : "", true);
  $("#pgOtp").value = ""; setTimeout(() => $("#pgOtp").focus(), 50);
  pgCountdown(r.cooldown || 60);
}
async function pgVerify() {
  const code = $("#pgOtp").value.replace(/\D/g, "");
  if (code.length !== 6) { pgMsg("กรุณากรอกรหัส 6 หลัก"); return; }
  const btn = $("#pgVerify"); btn.disabled = true;
  const r = await pgPost("/api/phone/verify", { code });
  btn.disabled = false;
  if (!r.ok) {
    let t = PG_ERR[r.error] || "ยืนยันไม่สำเร็จ";
    if (r.error === "wrong_code" && r.attemptsLeft != null) t += ` (เหลือ ${r.attemptsLeft} ครั้ง)`;
    pgMsg(t);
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
$("#pgOtp").addEventListener("input", (e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 6); e.target.value = v; if (v.length === 6) pgVerify(); });

function renderAccount() {
  const u = AUTH.user; if (!u) return;
  $("#accountCard").hidden = false;
  $("#accName").textContent = u.name || "ผู้ใช้ LINE";
  $("#accSub").textContent = u.phone ? `LINE · ${u.phone}` : "เข้าสู่ระบบด้วย LINE";
  const av = $("#accAvatar");
  if (u.picture) av.src = u.picture; else av.removeAttribute("src");
}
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
}
function fmtStamp(s) {
  try { return new Date(String(s).replace(" ", "T") + "Z").toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }); }
  catch (_) { return s; }
}
function openInbox() {
  const list = $("#inboxList"); list.innerHTML = "";
  if (!inboxItems.length) list.append(el("div", { class: "inbox-empty" }, "ยังไม่มีข่าวสาร"));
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
  injectIcons();
  $("#inboxClose").innerHTML = ICON.x;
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
