// İnternetsiz açılmaq üçün appın özü saxlanılır. VERSION və FILES yığılanda yazılır.
const VERSION = "miyo-0.13.0-c1db2b26f9", FILES = ["./","app.css","app.js","fonts.css","fonts/onest-latin-ext-wght-normal.woff2","fonts/onest-latin-wght-normal.woff2","fonts/unbounded-latin-ext-wght-normal.woff2","fonts/unbounded-latin-wght-normal.woff2","icon-180.png","icon-192.png","icon-512.png","lib/calendar.js","lib/film.js","lib/icons.js","lib/link.js","lib/merge.js","lib/model.js","lib/notes.js","lib/show.js","manifest.webmanifest","miyo.svg","native.js","vendor/jsqr.js","vendor/trystero.js"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== VERSION).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin || /\/__in\/|android\.json$|\.apk$/.test(u.pathname)) return;
  e.respondWith(caches.open(VERSION).then(async (c) => (await c.match(e.request.mode === "navigate" ? "./" : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
