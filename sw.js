/* GooDoo — service worker (network-first shell, offline fallback) */
const CACHE = "goodoo-v35"; // keep WEB_BUILD in js/app.js in step
const SHELL = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/i18n.js",
  "./js/app.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  // Only handle our own same-origin GET requests; never touch media/streams or cross-origin.
  const u = new URL(request.url);
  if (request.method !== "GET" || u.origin !== self.location.origin) return;
  // Never cache the backend: auth, API, admin must always hit the network.
  if (/^\/(api|auth|admin)(\/|$)/.test(u.pathname)) return;

  // Network-first, bypassing the HTTP cache so updates are never stale; fall back to cache offline.
  e.respondWith(
    fetch(request, { cache: "no-store" })
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(request).then((hit) => hit || caches.match("./index.html")))
  );
});
