"use strict";

/* ============================================================
   Toon Auto — car-friendly web media hub
   ============================================================ */

/* ---------- Defaults ---------- */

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

const APPS = [
  { name: "YouTube", icon: "▶", grad: "linear-gradient(135deg,#ff4e45,#d4001a)", url: "https://www.youtube.com" },
  { name: "Netflix", icon: "N", grad: "linear-gradient(135deg,#e50914,#8b0007)", url: "https://www.netflix.com" },
  { name: "Disney+", icon: "D", grad: "linear-gradient(135deg,#1f6cff,#0b2a8f)", url: "https://www.disneyplus.com" },
  { name: "Prime Video", icon: "P", grad: "linear-gradient(135deg,#19b9ff,#0a7bd0)", url: "https://www.primevideo.com" },
  { name: "YT Music", icon: "♪", grad: "linear-gradient(135deg,#ff4e45,#b00018)", url: "https://music.youtube.com" },
  { name: "Spotify", icon: "♫", grad: "linear-gradient(135deg,#1ed760,#13a04a)", url: "https://open.spotify.com" },
  { name: "Twitch", icon: "T", grad: "linear-gradient(135deg,#a970ff,#6441a5)", url: "https://www.twitch.tv" },
  { name: "TikTok", icon: "♪", grad: "linear-gradient(135deg,#25f4ee,#fe2c55)", url: "https://www.tiktok.com" },
];

const GRADS = [
  "linear-gradient(135deg,#1f8a70,#0f5c6e)", "linear-gradient(135deg,#b24592,#5b247a)",
  "linear-gradient(135deg,#283e51,#4b79a1)", "linear-gradient(135deg,#ee5a6f,#f29263)",
  "linear-gradient(135deg,#654ea3,#3a7bd5)", "linear-gradient(135deg,#355c7d,#c06c84)",
  "linear-gradient(135deg,#f7971e,#b5179e)", "linear-gradient(135deg,#0cebeb,#29539b)",
];
const gradFor = (i) => GRADS[Math.abs(i) % GRADS.length];

/* ---------- Inline SVG icons (monochrome, currentColor) ---------- */
const ICON = {
  radio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 5.5 7 8.5"/><rect x="2.5" y="8.5" width="19" height="11" rx="2.5"/><circle cx="8" cy="14" r="2.7" fill="currentColor" stroke="none"/><path d="M15 12.5h4.2M15 15.5h4.2"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="3.7" height="14" rx="1.85"/><rect x="13.8" y="5" width="3.7" height="14" rx="1.85"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="3"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M6.5 7l.9 12a2 2 0 0 0 2 1.9h5.2a2 2 0 0 0 2-1.9l.9-12"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
};

const VIEW_META = {
  watch: { title: "ดู", sub: "ค้นหา วางลิงก์ หรือเลือกจากคลัง" },
  listen: { title: "ฟัง", sub: "วิทยุไทย ต่างประเทศ และพอดแคสต์" },
  apps: { title: "แอป", sub: "เปิดบริการสตรีมมิงในเบราว์เซอร์" },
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
  recent: store.get("recent", []),
  customVideos: store.get("customVideos", []),
  customStations: store.get("customStations", []),
  customApps: store.get("customApps", []),
  podFeeds: store.get("podFeeds", []),
};
const save = (k) => store.set(k, db[k]);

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
}

/* ---------- Views ---------- */

function switchView(name) {
  $$(".rail-btn[data-view]").forEach((t) => t.classList.toggle("is-active", t.dataset.view === name));
  $$(".view").forEach((v) => v.classList.toggle("is-active", v.dataset.view === name));
  const m = VIEW_META[name];
  if (m) { $("#viewTitle").textContent = m.title; $("#viewSub").textContent = m.sub; }
  if (name === "listen" && !thaiLoaded) loadThaiStations();
}
$("#tabs").addEventListener("click", (e) => {
  const b = e.target.closest(".rail-btn[data-view]");
  if (b) switchView(b.dataset.view);
});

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
  modalOk = onOk;
  modal.hidden = false;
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
// --- YouTube IFrame Player API (reliable playback) ---
let ytApiState = 0; // 0 = not loaded, 1 = loading, 2 = ready
let ytPlayer = null;
let pendingYtId = null;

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
    el("div", { class: "yt-error-msg" },
      embedBlocked ? "วิดีโอนี้เจ้าของปิดการฝังในแอป" : "เล่นวิดีโอนี้ในแอปไม่ได้"),
    el("button", { class: "btn-primary",
      onclick: () => window.open(`https://www.youtube.com/watch?v=${id}`, "_blank", "noopener") },
      "เปิดใน YouTube ↗"),
  ]));
}

function playYouTube(id, meta) {
  if (blockedByDriving()) return;
  playerBox.innerHTML = '<div id="ytplayer"></div>';
  playerWrap.hidden = false;
  playerWrap.scrollIntoView({ behavior: "smooth", block: "start" });
  pushRecent({ t: "video", src: "yt", ref: id, name: meta?.name || "YouTube", sub: meta?.sub || "" });
  if (ytApiState === 2 && window.YT && window.YT.Player) createYtPlayer(id);
  else { pendingYtId = id; loadYtApi(); }
}
function playVideoUrl(url, meta) {
  if (blockedByDriving()) return;
  playerBox.innerHTML = "";
  playerBox.append(el("video", { src: url, controls: "true", autoplay: "true", playsinline: "true" }));
  playerWrap.hidden = false;
  playerWrap.scrollIntoView({ behavior: "smooth", block: "start" });
  pushRecent({ t: "video", src: "url", ref: url, name: meta?.name || "วิดีโอ", sub: meta?.sub || "" });
}
function playVideoItem(v) {
  if (v.src === "yt") playYouTube(v.ref, v); else playVideoUrl(v.ref, v);
}
$("#closePlayer").addEventListener("click", () => {
  if (ytPlayer) { try { ytPlayer.destroy(); } catch (_) {} ytPlayer = null; }
  playerBox.innerHTML = ""; playerWrap.hidden = true;
});

/* ---------- Search input ---------- */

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
    } catch (_) { /* try next instance */ }
  }
  // Fallback: open YouTube search results in a new tab / Custom Tab
  grid.innerHTML = "";
  grid.append(el("div", { class: "ep-empty" }, "ค้นหาในแอปไม่ได้ตอนนี้ — เปิดผลใน YouTube แทน"));
  grid.append(el("button", { class: "btn-primary", onclick: () =>
    window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, "_blank", "noopener") },
    "เปิดใน YouTube ↗"));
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
  npFav.textContent = fav ? "★" : "☆";
}

function playAudio(url, title, sub) {
  state.playingUrl = url;
  state.nowItem = { t: "station", url, name: title || url, sub: sub || "" };
  audioEl.src = url;
  audioEl.play().then(() => {
    npTitle.textContent = title || url;
    nowPlaying.hidden = false;
    document.body.classList.add("np-open");
    setPaused(false); markPlayingCard(); updateNpFav();
    updateMediaSession(title || "Toon Auto");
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
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist: "Toon Auto" });
    navigator.mediaSession.setActionHandler("play", () => { audioEl.play(); setPaused(false); });
    navigator.mediaSession.setActionHandler("pause", () => { audioEl.pause(); setPaused(true); });
  } catch (_) {}
}

/* ---------- Driving mode / fullscreen ---------- */

const driveBtn = $("#driveBtn"), driveBanner = $("#driveBanner");
driveBtn.addEventListener("click", () => {
  state.driving = !state.driving;
  document.body.classList.toggle("driving", state.driving);
  driveBtn.classList.toggle("is-on", state.driving);
  driveBanner.hidden = !state.driving;
  store.set("driving", state.driving);
});
$("#fsBtn").addEventListener("click", () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
  else document.exitFullscreen?.();
});

/* ---------- Card renderers ---------- */

function renderVideoCard(v, grid, { removable, onRemove } = {}) {
  const img = el("img", { alt: v.name, loading: "lazy", referrerpolicy: "no-referrer" });
  if (v.src === "yt") img.src = `https://i.ytimg.com/vi/${v.ref}/mqdefault.jpg`;
  else { img.remove(); }
  img.addEventListener?.("error", () => img.remove());

  const fav = el("button", { class: "fav-btn", title: "รายการโปรด",
    onclick: (e) => { e.stopPropagation(); toggleFavVideo(v); } }, isFavVideo(v) ? "★" : "☆");

  const children = [
    el("div", { class: "v-thumb" }, [ v.src === "yt" ? img : null, el("div", { class: "v-play", html: ICON.play }) ]),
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
  const fav = el("button", { class: "fav-btn", title: "รายการโปรด",
    onclick: (e) => { e.stopPropagation(); toggleFavStation(s); } }, isFavStation(s) ? "★" : "☆");
  const children = [
    el("div", { class: "s-ic", html: ICON.radio }),
    el("div", { class: "s-now" }, [
      el("span", { class: "eq" }, [el("i"), el("i"), el("i"), el("i")]),
      el("span", { class: "s-now-lbl" }, "กำลังเล่น"),
    ]),
    el("div", {}, [ el("div", { class: "s-name" }, s.name), el("div", { class: "s-sub" }, s.sub || "") ]),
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
  // favorites
  const fs = $("#favVideoSection"), fg = $("#favVideoGrid");
  if (db.favVideos.length) { fs.hidden = false; fg.innerHTML = ""; db.favVideos.forEach((v) => renderVideoCard(v, fg, {})); }
  else fs.hidden = true;
  // library = defaults + custom + add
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
    const r = await fetch(`${RADIO_API}?countrycode=TH&limit=30&hidebroken=true&order=clickcount&reverse=true`,
      { signal: AbortSignal.timeout(8000) });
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
  // favorites
  const fs = $("#favStationSection"), fg = $("#favStationGrid");
  if (db.favStations.length) { fs.hidden = false; fg.innerHTML = ""; db.favStations.forEach((s, i) => renderStationCard(s, fg, i, {})); }
  else fs.hidden = true;
  // intl
  const ig = $("#intlGrid"); ig.innerHTML = ""; INTL_STATIONS.forEach((s, i) => renderStationCard(s, ig, i, {}));
  // my stations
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

/* ---------- Render: Apps ---------- */

function renderApps() {
  const grid = $("#appGrid"); grid.innerHTML = "";
  const all = APPS.concat(db.customApps);
  all.forEach((a, i) => {
    const custom = i >= APPS.length;
    const badge = el("div", { class: "a-badge" }, a.icon || a.name[0]);
    badge.style.background = a.grad || gradFor(i);
    const children = [badge, el("div", { class: "a-name" }, a.name), el("div", { class: "a-open" }, "เปิดเว็บ ↗")];
    if (custom) {
      const ci = i - APPS.length;
      children.push(el("button", { class: "del-btn", html: ICON.trash, onclick: (e) => {
        e.stopPropagation(); db.customApps.splice(ci, 1); save("customApps"); renderApps();
      } }));
    }
    grid.append(el("button", { class: "a-tile", onclick: () => window.open(a.url, "_blank", "noopener") }, children));
  });
  addTile("เพิ่มลิงก์", grid, () => openModal("เพิ่มลิงก์แอป/เว็บ", [
    { key: "name", label: "ชื่อ", placeholder: "ชื่อ" },
    { key: "url", label: "ลิงก์", placeholder: "https://..." },
  ], (v) => {
    if (!/^https?:/i.test(v.url)) { alert("ลิงก์ไม่ถูกต้อง"); return false; }
    db.customApps.push({ name: v.name || "เว็บ", url: v.url, icon: (v.name || "W")[0].toUpperCase() });
    save("customApps"); renderApps();
  }));
}

/* ---------- Init ---------- */

function init() {
  tickClock();
  setInterval(tickClock, 15000);
  npToggle.innerHTML = ICON.pause;
  $("#npStop").innerHTML = ICON.stop;
  if (store.get("driving", false)) driveBtn.click();
  renderWatch();
  renderListen();
  renderApps();
  updateNpFav();
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
}
init();
