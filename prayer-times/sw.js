/* مواقيت الصلاة — Service Worker
   ارفع رقم الإصدار عند كل تغيير لملف مُخزَّن مسبقًا لتصل التحديثات للنسخ المثبتة. */
var CACHE = 'prayer-times-v1.0.0';
var PRECACHE = [
  './',
  './index.html',
  './styles.css',
  './calc.js',
  './cities.js',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(PRECACHE); })
  );
  // لا نتخطى الانتظار تلقائيًا: التطبيق يعرض تنبيه «يتوفر تحديث» والمستخدم يختار وقت التحديث
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  // الطقس والتلاوة من الشبكة مباشرة (لا تُخزَّن)
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // الشبكة أولًا ليصل الجديد، والمخزَّن عند انقطاع الاتصال
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (r) { return r || caches.match('./'); });
      })
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(function (cached) {
      var network = fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});
