/* مواقيت الصلاة — original platform, installable.
   Bump CACHE on every publish so installed copies update on the same link/icon. */
var CACHE = "prayer-times-original-v2.0.5";
var SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./pwa-layer.css",
  "./pwa-layer.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }));
  /* No skipWaiting: the page offers an update notice and the user chooses. */
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

/* Adhan/iqama notifications (timers + TimestampTrigger from the page):
   tapping one focuses the installed app, or opens it. */
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var target = new URL("./", self.registration.scope).href;
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].url.indexOf(self.registration.scope) === 0 && "focus" in list[i])
          return list[i].focus();
      }
      return clients.openWindow(target);
    })
  );
});

/* Future Web Push phase (needed for closed-app delivery on iPhone):
   a push server would send {title, body, tag} JSON here. */
self.addEventListener("push", function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {}
  event.waitUntil(self.registration.showNotification(data.title || "مواقيت الصلاة", {
    body: data.body || "",
    tag: data.tag || "pt-push",
    icon: "icons/icon-192.png",
    badge: "icons/icon-192.png",
    dir: "rtl", lang: "ar",
    vibrate: [300, 150, 300],
    data: { url: "./" }
  }));
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);

  /* Navigations: network first so updates arrive, cached shell offline. */
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put("./index.html", copy); });
        return res;
      }).catch(function () { return caches.match("./index.html"); })
    );
    return;
  }

  /* Extracted original assets (theme backgrounds, audio, logo, icons): cache-first. */
  if (url.origin === self.location.origin &&
      (url.pathname.indexOf("/assets/") !== -1 || url.pathname.indexOf("/icons/") !== -1)) {
    event.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
          }
          return res;
        });
      })
    );
    return;
  }

  /* Quran library data (AlQuran Cloud text/tafsir, hadith-api sections):
     stale-while-revalidate so rereading works offline. Audio streams
     from cdn.islamic.network are not cached. */
  if (url.hostname === "api.alquran.cloud" || url.hostname === "api.quran.com" ||
      (url.hostname === "cdn.jsdelivr.net" && url.pathname.indexOf("hadith-api") !== -1)) {
    event.respondWith(
      caches.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) {
          if (res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
          }
          return res;
        }).catch(function () { return hit; });
        return hit || net;
      })
    );
    return;
  }

  /* Google Fonts: stale-while-revalidate. Prayer/weather/geocoding APIs: network only. */
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) {
          if (res.ok || res.type === "opaque") {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
          }
          return res;
        }).catch(function () { return hit; });
        return hit || net;
      })
    );
  }
});
