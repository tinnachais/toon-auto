"use strict";

/* ============================================================
   Toon Auto — car-friendly web media hub
   ============================================================ */

/* ---------- Data ---------- */

const QUICK_WATCH = [
  { id: "jfKfPfyJRdk", name: "lofi hip hop radio", sub: "ชิล 24 ชม." },
  { id: "5qap5aO4i9A", name: "lofi beats", sub: "เพลงทำงาน" },
  { id: "DWcJFNfaw9c", name: "Thailand in 4K", sub: "วิวสวย ๆ" },
  { id: "21X5lGlDOfg", name: "Nature Relaxation", sub: "ธรรมชาติ 4K" },
  { id: "1La4QzGeaaQ", name: "Relaxing Jazz", sub: "คาเฟ่แจ๊ส" },
  { id: "5yx6BWlEVcY", name: "Chillhop Essentials", sub: "บีตชิล" },
];

const STATIONS = [
  { name: "Groove Salad", sub: "Chillout / Downtempo", url: "https://ice1.somafm.com/groovesalad-128-mp3", grad: "linear-gradient(135deg,#1f8a70,#0f5c6e)" },
  { name: "Lush",         sub: "Vocal / Mellow",       url: "https://ice2.somafm.com/lush-128-mp3",       grad: "linear-gradient(135deg,#b24592,#5b247a)" },
  { name: "Drone Zone",   sub: "Ambient",              url: "https://ice1.somafm.com/dronezone-128-mp3",  grad: "linear-gradient(135deg,#283e51,#4b79a1)" },
  { name: "Indie Pop",    sub: "Indie Pop Rocks!",     url: "https://ice1.somafm.com/indiepop-128-mp3",   grad: "linear-gradient(135deg,#ee5a6f,#f29263)" },
  { name: "Beat Blender", sub: "Deep House",           url: "https://ice1.somafm.com/beatblender-128-mp3",grad: "linear-gradient(135deg,#654ea3,#3a7bd5)" },
  { name: "Secret Agent", sub: "Spy jazz / lounge",    url: "https://ice1.somafm.com/secretagent-128-mp3",grad: "linear-gradient(135deg,#355c7d,#c06c84)" },
];

const APPS = [
  { name: "YouTube",      icon: "▶", grad: "linear-gradient(135deg,#ff4e45,#d4001a)", url: "https://www.youtube.com" },
  { name: "Netflix",      icon: "N", grad: "linear-gradient(135deg,#e50914,#8b0007)", url: "https://www.netflix.com" },
  { name: "Disney+",      icon: "D", grad: "linear-gradient(135deg,#1f6cff,#0b2a8f)", url: "https://www.disneyplus.com" },
  { name: "Prime Video",  icon: "P", grad: "linear-gradient(135deg,#19b9ff,#0a7bd0)", url: "https://www.primevideo.com" },
  { name: "YT Music",     icon: "♪", grad: "linear-gradient(135deg,#ff4e45,#b00018)", url: "https://music.youtube.com" },
  { name: "Spotify",      icon: "♫", grad: "linear-gradient(135deg,#1ed760,#13a04a)", url: "https://open.spotify.com" },
  { name: "Twitch",       icon: "T", grad: "linear-gradient(135deg,#a970ff,#6441a5)", url: "https://www.twitch.tv" },
  { name: "TikTok",       icon: "♪", grad: "linear-gradient(135deg,#25f4ee,#fe2c55)", url: "https://www.tiktok.com" },
];

const VIEW_META = {
  watch:  { title: "ดู",  sub: "วางลิงก์ หรือเลือกจากคลังด้านล่าง" },
  listen: { title: "ฟัง", sub: "วิทยุออนไลน์ และสตรีมเสียงต่าง ๆ" },
  apps:   { title: "แอป", sub: "เปิดบริการสตรีมมิงในเบราว์เซอร์" },
};

/* ---------- Helpers ---------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function el(tag, attrs = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k === "html") n.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const c of [].concat(children)) n.append(c);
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

const looksLikeMedia = (url) => /\.(mp4|webm|ogg|m4v|mov)(\?|$)/i.test(url);
const looksLikeAudio = (url) => /\.(mp3|aac|m4a|ogg|opus|wav|flac)(\?|$)/i.test(url) || /\/(stream|listen|;?)$/i.test(url);

/* ---------- State ---------- */

const state = { driving: false, playingUrl: null };
const audioEl = $("#audioEl");

/* ---------- Clock ---------- */

function tickClock() {
  const d = new Date();
  $("#clock").textContent =
    String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

/* ---------- View switching ---------- */

function switchView(name) {
  $$(".rail-btn[data-view]").forEach(t => t.classList.toggle("is-active", t.dataset.view === name));
  $$(".view").forEach(v => v.classList.toggle("is-active", v.dataset.view === name));
  const meta = VIEW_META[name];
  if (meta) { $("#viewTitle").textContent = meta.title; $("#viewSub").textContent = meta.sub; }
}
$("#tabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".rail-btn[data-view]");
  if (btn) switchView(btn.dataset.view);
});

/* ---------- Video / YouTube player ---------- */

const playerWrap = $("#playerWrap");
const playerBox = $("#playerBox");

function blockedByDriving() {
  if (state.driving) {
    alert("โหมดขับขี่เปิดอยู่ — วิดีโอถูกปิดเพื่อความปลอดภัย ปิดโหมดนี้ก่อนหากเป็นผู้โดยสาร/จอดรถ");
    return true;
  }
  return false;
}

function playYouTube(id) {
  if (blockedByDriving()) return;
  playerBox.innerHTML = "";
  playerBox.append(el("iframe", {
    src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`,
    allow: "autoplay; encrypted-media; picture-in-picture; fullscreen",
    allowfullscreen: "true",
    referrerpolicy: "strict-origin-when-cross-origin",
  }));
  playerWrap.hidden = false;
  playerWrap.scrollIntoView({ behavior: "smooth", block: "start" });
}

function playVideoUrl(url) {
  if (blockedByDriving()) return;
  playerBox.innerHTML = "";
  playerBox.append(el("video", { src: url, controls: "true", autoplay: "true", playsinline: "true" }));
  playerWrap.hidden = false;
  playerWrap.scrollIntoView({ behavior: "smooth", block: "start" });
}

$("#closePlayer").addEventListener("click", () => { playerBox.innerHTML = ""; playerWrap.hidden = true; });

function handleWatchInput() {
  const val = $("#ytInput").value.trim();
  if (!val) return;
  const yt = parseYouTubeId(val);
  if (yt) return playYouTube(yt);
  if (looksLikeAudio(val) && !looksLikeMedia(val)) return playAudio(val, "สตรีมที่กำหนดเอง");
  if (/^https?:/i.test(val)) return playVideoUrl(val);
}
$("#ytPlay").addEventListener("click", handleWatchInput);
$("#ytInput").addEventListener("keydown", e => { if (e.key === "Enter") handleWatchInput(); });

/* ---------- Audio ---------- */

const nowPlaying = $("#nowPlaying");
const npTitle = $("#npTitle");
const npToggle = $("#npToggle");

function markPlayingCard() {
  $$(".s-card").forEach(c => c.classList.toggle("is-playing", c.dataset.url === state.playingUrl));
}

function setPaused(paused) {
  nowPlaying.classList.toggle("paused", paused);
  npToggle.textContent = paused ? "▶" : "⏸";
}

function playAudio(url, title) {
  state.playingUrl = url;
  audioEl.src = url;
  audioEl.play().then(() => {
    npTitle.textContent = title || url;
    nowPlaying.hidden = false;
    setPaused(false);
    markPlayingCard();
    updateMediaSession(title || "Toon Auto");
  }).catch(err => {
    npTitle.textContent = "เล่นไม่ได้: " + (err && err.message ? err.message : "error");
    nowPlaying.hidden = false;
  });
}

npToggle.addEventListener("click", () => {
  if (audioEl.paused) { audioEl.play(); setPaused(false); }
  else { audioEl.pause(); setPaused(true); }
});
$("#npStop").addEventListener("click", () => {
  audioEl.pause();
  audioEl.removeAttribute("src");
  audioEl.load();
  state.playingUrl = null;
  nowPlaying.hidden = true;
  markPlayingCard();
});
audioEl.addEventListener("pause", () => setPaused(true));
audioEl.addEventListener("play", () => setPaused(false));

function handleAudioInput() {
  const val = $("#audioInput").value.trim();
  if (val) playAudio(val, "สตรีมที่กำหนดเอง");
}
$("#audioPlay").addEventListener("click", handleAudioInput);
$("#audioInput").addEventListener("keydown", e => { if (e.key === "Enter") handleAudioInput(); });

function updateMediaSession(title) {
  if (!("mediaSession" in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist: "Toon Auto" });
    navigator.mediaSession.setActionHandler("play", () => { audioEl.play(); setPaused(false); });
    navigator.mediaSession.setActionHandler("pause", () => { audioEl.pause(); setPaused(true); });
  } catch (_) {}
}

/* ---------- Driving mode ---------- */

const driveBtn = $("#driveBtn");
const driveBanner = $("#driveBanner");
driveBtn.addEventListener("click", () => {
  state.driving = !state.driving;
  document.body.classList.toggle("driving", state.driving);
  driveBtn.classList.toggle("is-on", state.driving);
  driveBanner.hidden = !state.driving;
  try { localStorage.setItem("toonauto.driving", state.driving ? "1" : "0"); } catch (_) {}
});

/* ---------- Fullscreen ---------- */

$("#fsBtn").addEventListener("click", () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
  else document.exitFullscreen?.();
});

/* ---------- Render ---------- */

function renderQuickWatch() {
  const grid = $("#quickWatch");
  QUICK_WATCH.forEach(v => {
    const img = el("img", { alt: v.name, loading: "lazy", referrerpolicy: "no-referrer",
      src: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` });
    img.addEventListener("error", () => { img.remove(); });
    grid.append(el("button", { class: "v-card", onclick: () => playYouTube(v.id) }, [
      el("div", { class: "v-thumb" }, [ img, el("div", { class: "v-play" }, "▶") ]),
      el("div", { class: "v-body" }, [
        el("div", { class: "v-name" }, v.name),
        el("div", { class: "v-sub" }, v.sub || ""),
      ]),
    ]));
  });
}

function renderStations() {
  const grid = $("#stationGrid");
  STATIONS.forEach(s => {
    const card = el("button", { class: "s-card", "data-url": s.url, onclick: () => playAudio(s.url, s.name) }, [
      el("div", { class: "s-ic" }, "📻"),
      el("div", {}, [ el("div", { class: "s-name" }, s.name), el("div", { class: "s-sub" }, s.sub || "") ]),
    ]);
    card.style.setProperty("--sc", s.grad);
    grid.append(card);
  });
}

function renderApps() {
  const grid = $("#appGrid");
  APPS.forEach(a => {
    const badge = el("div", { class: "a-badge" }, a.icon);
    badge.style.background = a.grad;
    grid.append(el("button", { class: "a-tile", onclick: () => window.open(a.url, "_blank", "noopener") }, [
      badge,
      el("div", { class: "a-name" }, a.name),
      el("div", { class: "a-open" }, "เปิดเว็บ ↗"),
    ]));
  });
}

/* ---------- Init ---------- */

function init() {
  tickClock();
  setInterval(tickClock, 15000);
  try { if (localStorage.getItem("toonauto.driving") === "1") driveBtn.click(); } catch (_) {}
  renderQuickWatch();
  renderStations();
  renderApps();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
}
init();
