/* Service worker for «اختبار اختيار المواد والتخصصات».
   Scope is this folder only (registered with scope "./" from index.html),
   so it never controls the site root or sibling pages.
   Bump CACHE_VERSION whenever the quiz page changes. */
"use strict";
var CACHE_VERSION = "v2-2026-12-27";
var CACHE_NAME = "subject-quiz-" + CACHE_VERSION;
var ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./sw.js",
  "./icon.svg",
  "./icon-maskable.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.map(function (name) {
        if (name.indexOf("subject-quiz-") === 0 && name !== CACHE_NAME) {
          return caches.delete(name);
        }
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  /* Never intercept cross-origin requests (e.g. wa.me / khuta.om links). */
  if (url.origin !== self.location.origin) return;
  /* Never intercept anything outside this folder's scope. */
  var scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return;

  var isPage = request.mode === "navigate"
    || url.pathname === scopePath
    || /\/index\.html$/.test(url.pathname)
    || /\/manifest\.webmanifest$/.test(url.pathname);

  if (isPage) {
    /* Network-first: a fresh quiz page whenever online; cache only as
       an offline fallback, so a stale/broken copy is never preferred. */
    event.respondWith(
      fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () {
        return caches.match(request, { ignoreSearch: true }).then(function (cached) {
          return cached || caches.match("./index.html");
        });
      })
    );
    return;
  }

  /* Icons and other in-scope assets: cache-first, refreshed in background. */
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(function (cached) {
      var network = fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});
