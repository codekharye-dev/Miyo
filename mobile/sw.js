// İnternetsiz açılmaq üçün appın özü saxlanılır. VERSION və FILES yığılanda yazılır.
const VERSION = "__VERSION__", FILES = [/*__FILES__*/];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== VERSION).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin || /\/__in\/|android\.json$|\.apk$/.test(u.pathname)) return;
  e.respondWith(caches.open(VERSION).then(async (c) => (await c.match(e.request.mode === "navigate" ? "./" : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
