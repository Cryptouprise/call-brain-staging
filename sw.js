/* Call Brain service worker: instant repeat loads + offline shell. Never caches API/auth/audio responses. */
const VERSION = "crb-v4";
const BASE = new URL("./", self.location).pathname; // "/" on Vercel, "/call-brain/" on GitHub Pages
const SHELL = ["", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"].map((p) => BASE + p);
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase API, auth, signed audio: always network
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then((r) => { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(BASE + "index.html", copy)); return r; })
        .catch(() => caches.match(BASE + "index.html").then((r) => r || caches.match(BASE))),
    );
    return;
  }
  if (url.pathname.startsWith(BASE + "assets/") || url.pathname.startsWith(BASE + "icons/")) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return r; })));
  }
});
