/* مواقيت الصلاة — original platform, installable.
   Bump CACHE on every publish so installed copies update on the same link/icon.
   LIB_CACHE holds the full Quran text + full hadith books for offline
   reading; it is deliberately NOT deleted on update. */
var CACHE = "prayer-times-original-v2.0.41";
var LIB_CACHE = "prayer-library-v1";
var AUDIO_CACHE = "prayer-audio-v1"; /* downloaded/played recitation, survives updates */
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
  /* Auto-update: take over immediately, nobody taps anything. The page
     reloads itself once on controllerchange. LIB_CACHE (offline Quran +
     hadith) is preserved in activate below. skipWaiting() is called
     synchronously: calling it only after precaching left the new
     worker stuck in "waiting" in testing, so nothing ever changed. */
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(function (c) {
        /* cache:"reload" bypasses the browser HTTP cache, so a stuck
           installed copy can never precache stale layer files. */
        return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: "reload" }); }));
      })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== LIB_CACHE && k !== AUDIO_CACHE; })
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

/* Web Push (closed-app delivery on iPhone/Android/Windows via the
   Cloudflare Worker): payload {title, body, tag, url} JSON. */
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
    data: { url: data.url || "./" }
  }));
});

/* ---------- offline prayer times ----------
   Calibrated to عبدالله's Oman table (Jan 2027, نيابة ليما): Fajr 18°,
   Isha 18°, Asr shadow factor 1, precautionary offsets Fajr +1,
   Sunrise +1, Dhuhr +5, Asr +6, Maghrib +5, Isha +0. This matches
   his table exactly on Jan 1/15/31 and within 1 minute all January.
   Online, Aladhan requests are rewritten to this calibrated method
   (method=99, methodSettings=18,null,18, tune) for ANY coordinates/
   timezone worldwide. Offline, the same calendar request is answered
   with the identical local calculation, so table, countdowns and
   notification scheduling keep working with no internet. */
function tzOffsetHours(zone, y, mo, d) {
  if (!zone) return null;
  try {
    var s = new Intl.DateTimeFormat("en-US", {
      timeZone: zone, timeZoneName: "shortOffset"
    }).formatToParts(new Date(Date.UTC(y, mo, d, 9)))
      .filter(function (p) { return p.type === "timeZoneName"; })[0].value;
    var m = s.match(/GMT([+-])(\d+)(?::(\d+))?/);
    return m ? (m[1] === "-" ? -1 : 1) * (+m[2] + (+(m[3] || 0)) / 60) : null;
  } catch (e) { return null; }
}
function localTimes(y, mo, d, lat, lng, tz) {
  var R = Math.PI / 180;
  var dd = (Date.UTC(y, mo, d, 12) - Date.UTC(2000, 0, 1, 12)) / 864e5;
  var g = (357.529 + 0.98560028 * dd) * R, q = 280.459 + 0.98564736 * dd;
  var L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R;
  var e = (23.439 - 4e-7 * dd) * R;
  var ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / R / 15;
  var D = Math.asin(Math.sin(e) * Math.sin(L));
  var eq = q / 15 - ra; eq = ((eq + 12) % 24 + 24) % 24 - 12;
  var noon = 12 + tz - lng / 15 - eq, p = lat * R;
  function H(a) {
    var c = (Math.sin(a * R) - Math.sin(p) * Math.sin(D)) /
            (Math.cos(p) * Math.cos(D));
    return Math.acos(Math.max(-1, Math.min(1, c))) / R / 15;
  }
  var A = Math.atan(1 / (1 + Math.tan(Math.abs(p - D))));
  var ha = Math.acos(Math.max(-1, Math.min(1,
    (Math.sin(A) - Math.sin(p) * Math.sin(D)) /
    (Math.cos(p) * Math.cos(D))))) / R / 15;
  var fj = noon - H(-18), sr = noon - H(-0.833), ss = noon + H(-0.833),
      is = noon + H(-18);
  if (!isFinite(fj)) fj = sr - 1.5;
  if (!isFinite(is)) is = ss + 1.5;
  var OFF = [1, 1, 5, 6, 5, 0];
  return [fj, sr, noon, noon + ha, ss, is].map(function (h, i) { return h * 60 + OFF[i]; });
}
function fmtMin(m) {
  m = ((Math.round(m) % 1440) + 1440) % 1440;
  var h = Math.floor(m / 60), mm = m % 60;
  return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm;
}
function syntheticAladhan(url) {
  var cal = url.pathname.match(/\/v1\/calendar\/(\d+)\/(\d+)/);
  var tim = url.pathname.match(/\/v1\/timings\/(\d+)-(\d+)-(\d+)/);
  var lat = parseFloat(url.searchParams.get("latitude"));
  var lng = parseFloat(url.searchParams.get("longitude"));
  if (!isFinite(lat)) lat = 26.0;
  if (!isFinite(lng)) lng = 56.4;
  var zone = url.searchParams.get("timezonestring") || "";
  function day(y, mo, d) {
    var tz = tzOffsetHours(zone, y, mo, d);
    if (tz === null) tz = Math.round(lng / 15);
    var t = localTimes(y, mo, d, lat, lng, tz);
    return { timings: {
      Fajr: fmtMin(t[0]), Sunrise: fmtMin(t[1]), Dhuhr: fmtMin(t[2]),
      Asr: fmtMin(t[3]), Sunset: fmtMin(t[4]), Maghrib: fmtMin(t[4]),
      Isha: fmtMin(t[5]), Imsak: fmtMin(t[0] - 10)
    }, date: { gregorian: { day: String(d), month: { number: mo + 1 }, year: String(y) } },
      meta: { latitude: lat, longitude: lng, timezone: zone, method: { id: 99, name: "Oman calibrated (Fajr/Isha 18, tune +1/+1/+5/+6/+5/0)" }, offlineLocal: true } };
  }
  var body;
  if (cal) {
    var y = +cal[1], mo = +cal[2] - 1;
    var days = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
    var arr = [];
    for (var d = 1; d <= days; d++) arr.push(day(y, mo, d));
    body = { code: 200, status: "OK", data: arr };
  } else if (tim) {
    body = { code: 200, status: "OK", data: day(+tim[3], +tim[2] - 1, +tim[1]) };
  } else {
    return null;
  }
  return new Response(JSON.stringify(body), {
    status: 200, headers: { "Content-Type": "application/json" }
  });
}


function audioRange(res, req) {
  var range = req.headers.get("range");
  if (!range || res.type === "opaque" || !res.ok) return res;
  var m = /bytes=(\d+)-(\d*)/.exec(range);
  if (!m) return res;
  return res.clone().arrayBuffer().then(function (buf) {
    var start = +m[1], end = m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
    if (start > end) return res;
    return new Response(buf.slice(start, end + 1), {
      status: 206,
      headers: {
        "Content-Type": res.headers.get("Content-Type") || "audio/mpeg",
        "Content-Range": "bytes " + start + "-" + end + "/" + buf.byteLength,
        "Accept-Ranges": "bytes",
        "Content-Length": String(end - start + 1)
      }
    });
  }).catch(function () { return res; });
}

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);

  /* Navigations: network first so updates arrive, cached shell offline. */
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req.url, { cache: "reload" }).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put("./index.html", copy); });
        return res;
      }).catch(function () { return caches.match("./index.html"); })
    );
    return;
  }

  /* App shell files (layer JS/CSS, manifest, index): NETWORK-FIRST.
     This was cache-first, so an installed copy whose service-worker
     update check was delayed kept serving the old layer forever and
     every published change felt unchanged. Online, the newest layer
     always wins and refreshes the cache; offline, the cached shell
     opens the whole platform with no internet. */
  if (url.origin === self.location.origin &&
      /\/(pwa-layer\.js|pwa-layer\.css|manifest\.webmanifest|index\.html)$/.test(url.pathname)) {
    event.respondWith(
      fetch(new Request(req, { cache: "reload" })).then(function (res) {
        if (res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true });
      })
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


  /* Recitation audio: cache-first in AUDIO_CACHE. Full file stored once;
     Range requests sliced from cache (206) when readable, so replay and
     downloaded surahs start instantly and work offline. */
  var isAudio = /\.mp3($|\?)/.test(url.pathname + url.search) &&
    (url.hostname === "cdn.islamic.network" || url.hostname === "cdn.mp3quran.net" ||
     url.hostname === "archive.org" || /\.archive\.org$/.test(url.hostname) ||
     url.hostname === "everyayah.com");
  if (isAudio) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(function (c) {
        return c.match(req.url).then(function (hit) {
          if (hit) return audioRange(hit, req);
          return fetch(req.url, { mode: "cors" }).catch(function () {
            return fetch(req.url, { mode: "no-cors" });
          }).then(function (res) {
            if (res.ok || res.type === "opaque") {
              var copy = res.clone();
              c.put(req.url, copy).catch(function () {});
            }
            return audioRange(res, req);
          });
        });
      })
    );
    return;
  }

  /* Prayer times API: online primary; local astronomical fallback offline. */
  if (url.hostname === "api.aladhan.com") {
    /* Rewrite to عبدالله's calibrated Oman method for any country. */
    var calUrl = new URL(req.url);
    calUrl.searchParams.set("method", "99");
    calUrl.searchParams.set("methodSettings", "18,null,18");
    calUrl.searchParams.set("tune", "0,1,1,5,6,5,5,0,0");
    event.respondWith(
      fetch(calUrl.toString()).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res;
      }).catch(function () {
        return syntheticAladhan(url) || Response.error();
      })
    );
    return;
  }

  /* Offline library (full Quran text + full hadith books, pinned static
     editions): cache-first in LIB_CACHE, filled by the page's background
     precache and by any online read. Audio streams are not cached. */
  var isLibrary =
    (url.hostname === "api.alquran.cloud" &&
      url.pathname === "/v1/quran/quran-uthmani") ||
    (url.hostname === "cdn.jsdelivr.net" &&
      url.pathname.indexOf("hadith-api") !== -1) ||
    (url.hostname === "raw.githubusercontent.com" &&
      url.pathname.indexOf("hadith-api") !== -1);
  if (isLibrary) {
    event.respondWith(
      caches.open(LIB_CACHE).then(function (c) {
        return c.match(req).then(function (hit) {
          if (hit) return hit;
          return fetch(req).then(function (res) {
            if (!res.ok) return res;
            var copy = res.clone();
            return c.put(req, copy).then(function () { return res; });
          });
        });
      })
    );
    return;
  }

  /* Other Quran/tafsir data: stale-while-revalidate in LIB_CACHE so
     rereading works offline and survives app updates. */
  if (url.hostname === "api.alquran.cloud" || url.hostname === "api.quran.com") {
    event.respondWith(
      caches.open(LIB_CACHE).then(function (c) {
        return c.match(req).then(function (hit) {
          var net = fetch(req).then(function (res) {
            if (res.ok) {
              var copy = res.clone();
              c.put(req, copy);
            }
            return res;
          }).catch(function () { return hit; });
          return hit || net;
        });
      })
    );
    return;
  }

  /* Google Fonts: stale-while-revalidate. Weather/geocoding APIs: network only. */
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
