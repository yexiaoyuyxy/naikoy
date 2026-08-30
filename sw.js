const CACHE_NAME = "jidong-rainy-road-v6";
// Derive the install scope from the service-worker URL so the same build
// works at both https://example.com/ and /github-repo/.
const BASE_URL = new URL("./", self.registration.scope);
const APP_SHELL = [
  BASE_URL.href,
  new URL("index.html", BASE_URL).href,
  new URL("manifest.webmanifest", BASE_URL).href
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))));
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  // Always refresh the document shell so a newly-built hash is visible
  // immediately; static images/audio still use the cache-first path.
  const requestUrl = new URL(event.request.url);
  const isIndex = requestUrl.href === new URL("index.html", BASE_URL).href;
  if (event.request.mode === "navigate" || isIndex) {
    event.respondWith(fetch(event.request).then((response) => {
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      return response;
    }).catch(() => caches.match(event.request)));
    return;
  }
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
