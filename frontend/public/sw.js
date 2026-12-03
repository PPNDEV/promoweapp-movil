const CACHE_NAME = "promowebapp-shell-v3";
const APP_SHELL = [
  "/offline.html",
  "/offline.css",
  "/offline.js",
  "/manifest.webmanifest",
  "/escudo-vector-02-247x300.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;

  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).catch(() => caches.match("/offline.html")));
    return;
  }

  if (!url.pathname.startsWith("/assets/") && !APP_SHELL.includes(url.pathname)) return;
  event.respondWith(
    caches.match(event.request).then(
      (cached) =>
        cached ||
        fetch(event.request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        }),
    ),
  );
});

// Web Push is opt-in. A destination is accepted only inside this application.
function notificationDestination(path) {
  try { const url = new URL(path || "/avisos", self.location.origin); return url.origin === self.location.origin && !url.pathname.startsWith("/admin") ? url.href : new URL("/avisos", self.location.origin).href; }
  catch { return new URL("/avisos", self.location.origin).href; }
}
self.addEventListener("push", event => {
  let payload;
  try { payload = event.data?.json() || {}; } catch { payload = {}; }
  const notification = payload.notification || payload;
  event.waitUntil(self.registration.showNotification(String(notification.title || "Promowebapp").slice(0, 120), {
    body: String(notification.body || "Hay novedades en el portal turístico.").slice(0, 500),
    icon: "/escudo-santa-rosa-192.png", badge: "/escudo-santa-rosa-192.png",
    data: { url: notificationDestination(payload.data?.path || notification.path), campaignId: payload.campaignId || payload.data?.campaignId || "" },
  }));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const destination = notificationDestination(event.notification.data?.url);
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async windows => {
    const existing = windows.find(client => client.url === destination);
    if (existing) return existing.focus();
    return self.clients.openWindow(destination);
  }));
});
