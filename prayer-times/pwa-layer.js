/* Install / update / TV-remote layer around the original platform.
   The original design, themes and behaviour are untouched. */
(function () {
  "use strict";
  var PWA_VERSION = "v2.0.55";
  window.__pwaVersion = PWA_VERSION;
  var standalone = window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  var params = new URLSearchParams(location.search);
  var isTV = params.get("tv") === "1" ||
    /SmartTV|SMART-TV|GoogleTV|Android TV|BRAVIA|Web0S|webOS|Tizen/i.test(navigator.userAgent) ||
    (window.innerWidth >= 1400 && window.innerWidth > window.innerHeight * 1.4 &&
     window.matchMedia("(hover: none)").matches);
  if (isTV) document.body.classList.add("tv-mode");

  /* عبدالله: footer name only — remove «تصميم وإخراج» (v2.0.51).
     Also set it here so installed copies update via the layer even
     before index.html refreshes. نيابة ليما and the flag stay as-is. */
  (function () {
    var nmi = document.querySelector(".sig .nmi");
    if (nmi) nmi.textContent = "عبدالله أحمد الشحي";
  })();

  /* Self-healing settings guard, on ANY screen/device. عبدالله kept
     seeing tiny text after updates: saved original settings can shrink
     the whole design (zoom-out fz, forced dialog orientation dlgo,
     forced rotation rot on a portrait screen, per-element tiny fonts
     fsx, dragged element offsets mvp, hidden main blocks limaHide, or
     a huge table row-gap OPT.rgp). Restore full-screen values on every
     open; the layer files themselves are network-first in sw.js so a
     stuck installed copy receives this guard automatically. */
  function selfHealSettings() {
    try {
      var changed = false;
      var portrait = window.innerWidth < window.innerHeight;
      var narrowPortrait = portrait && window.innerWidth <= 600;
      function setKey(k, v) {
        if (localStorage.getItem(k) !== String(v)) {
          localStorage.setItem(k, String(v)); changed = true;
        }
      }
      /* Zoom-out shrinks everything on every device. */
      var fz = parseFloat(localStorage.getItem("fz"));
      if (!isFinite(fz) || fz < 1) setKey("fz", "1");
      /* Dialog orientation: auto always matches the real screen. */
      if (localStorage.getItem("dlgo") && localStorage.getItem("dlgo") !== "a")
        setKey("dlgo", "a");
      /* Forced rotation on a portrait screen makes a tiny landscape
         canvas in the middle (his iPhone screenshot). */
      if (portrait && localStorage.getItem("rot") === "1") {
        setKey("rot", "0");
        try { ROT = false; if (typeof applyRot === "function") applyRot(); } catch (e) {}
      }
      /* Per-element font sizes: delete saved values below the large
         original floors so title/clock/table/countdowns restore. */
      try {
        var fsx = JSON.parse(localStorage.getItem("fsx") || "{}");
        var floors = { tt:60, pn:50, ck:100, dl:70, ph:70, cd:60, cdl:30,
          th:35, tda:40, tdn:40, tdi:40, ins:60, mq:60, wx:35, sg:20, bt:30 };
        var fsxChanged = false;
        Object.keys(floors).forEach(function (k) {
          if (fsx[k] != null && !(+fsx[k] >= floors[k])) { delete fsx[k]; fsxChanged = true; }
        });
        if (fsxChanged) {
          localStorage.setItem("fsx", JSON.stringify(fsx)); changed = true;
          try {
            Object.keys(floors).forEach(function (k) { delete FSX[k]; });
            if (typeof fsCss === "function") fsCss();
          } catch (e) {}
        }
      } catch (e) {}
      /* Dragged offsets: clear on narrow portrait; clear large offsets
         anywhere (they push blocks off / into the middle). */
      try {
        var mvp = JSON.parse(localStorage.getItem("mvp") || "{}");
        var mvpBad = Object.keys(mvp).some(function (k) {
          var v = mvp[k] || [];
          return narrowPortrait || Math.abs(+v[0] || 0) > 300 || Math.abs(+v[1] || 0) > 300;
        });
        if (mvpBad) {
          localStorage.setItem("mvp", "{}"); changed = true;
          try { MVP = {}; MVC = {}; if (typeof mvApply === "function") mvApply(MVP); } catch (e) {}
        }
      } catch (e) {}
      /* Hidden main blocks must never hide title/clock/table/etc. */
      try {
        var hide = JSON.parse(localStorage.getItem("limaHide") || "{}");
        var hideChanged = false;
        ["tt","ck","cd","tbl","dl","ph","wx","sg","ins","lg","mq","dn"].forEach(function (k) {
          if (hide[k]) { hide[k] = false; hideChanged = true; }
        });
        if (hideChanged) {
          localStorage.setItem("limaHide", JSON.stringify(hide)); changed = true;
          try {
            ["tt","ck","cd","tbl","dl","ph","wx","sg","ins","lg","mq","dn"].forEach(function (k) { HIDE[k] = false; });
            if (typeof applyHide === "function") applyHide();
          } catch (e) {}
        }
      } catch (e) {}
      /* Saved custom font colours (fcx) can leave dim gray text on a
         dark theme (his purple screenshot). عبدالله's rule: pure
         white bold or pure black bold, auto per theme — drop saved
         colours for the auto keys so fsCss restores --ac/--ao. */
      try {
        var fcx = JSON.parse(localStorage.getItem("fcx") || "{}");
        var fcxChanged = false;
        ["tt","pn","ck","dl","ph","cd","cdl","th","tda","tdn","tdi","ins","mq","wx","sg","bt"].forEach(function (k) {
          if (fcx[k] != null) { delete fcx[k]; fcxChanged = true; }
        });
        if (fcxChanged) {
          localStorage.setItem("fcx", JSON.stringify(fcx)); changed = true;
          try {
            ["tt","pn","ck","dl","ph","cd","cdl","th","tda","tdn","tdi","ins","mq","wx","sg","bt"].forEach(function (k) { delete FCX[k]; });
            if (typeof fsCss === "function") fsCss();
          } catch (e) {}
        }
      } catch (e) {}
      /* Huge saved table row-gap forces the fit-scaler to shrink all. */
      try {
        var opt = JSON.parse(localStorage.getItem("limaOpt2") || "{}");
        if (opt.rgp != null && +opt.rgp > 24) {
          opt.rgp = 24;
          localStorage.setItem("limaOpt2", JSON.stringify(opt)); changed = true;
          try { OPT.rgp = 24; window._rgCh = true; } catch (e) {}
        }
      } catch (e) {}
      if (changed) {
        try { if (typeof setFZ === "function") setFZ(Math.max(1, parseFloat(localStorage.getItem("fz")) || 1)); } catch (e) {}
        try { if (typeof layout === "function") layout(); } catch (e) {}
      }
      return changed;
    } catch (e) { return false; }
  }
  /* Prayer-times calibration (عبدالله's Oman table, Jan 2027):
     Fajr/Isha 18°, offsets +1/+1/+5/+6/+5/0, for any country/region.
     Rewrite Aladhan requests from the page as well as in sw.js, so
     online times match his table; offline SW local calc is identical.
     Location and iqama settings are never touched here. */
  try {
    var _fetch = window.fetch;
    window.fetch = function (input, init) {
      try {
        var u = new URL(typeof input === "string" ? input : input.url, location.href);
        if (u.hostname === "api.aladhan.com") {
          u.searchParams.set("method", "99");
          u.searchParams.set("methodSettings", "18,null,18");
          u.searchParams.set("tune", "0,1,1,5,6,5,5,0,0");
          input = u.toString();
        }
      } catch (e) {}
      return _fetch.call(this, input, init);
    };
  } catch (e) {}
  window.__pwaSelfHeal = selfHealSettings;
  selfHealSettings();
  window.addEventListener("resize", selfHealSettings);
  window.addEventListener("orientationchange", function () { setTimeout(selfHealSettings, 350); });
  window.addEventListener("pageshow", selfHealSettings);

  /* ---------- install / update bar ---------- */
  var bar = document.createElement("div");
  bar.id = "pwaBar"; bar.hidden = true;
  bar.innerHTML = '<span class="pwaTxt"></span>' +
    '<button type="button" class="pwaGo"></button>' +
    '<button type="button" class="pwaX" aria-label="إغلاق">✕</button>';
  document.body.appendChild(bar);
  var txt = bar.querySelector(".pwaTxt"), go = bar.querySelector(".pwaGo");
  var deferred = null, mode = null;
  function show(text, label, m) {
    txt.textContent = text; go.textContent = label; mode = m; bar.hidden = false;
  }
  bar.querySelector(".pwaX").addEventListener("click", function () {
    bar.hidden = true;
    if (mode === "install") { try { localStorage.setItem("pwaInstallDismissed", "1"); } catch (e) {} }
  });
  go.addEventListener("click", function () {
    if (mode === "install" && deferred) {
      deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; bar.hidden = true; });
    } else { bar.hidden = true; }
  });
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferred = e;
    var dismissed = false;
    try { dismissed = localStorage.getItem("pwaInstallDismissed") === "1"; } catch (err) {}
    if (!standalone && !dismissed)
      show("ثبّت «مواقيت الصلاة» كتطبيق على شاشتك بضغطة زر.", "تثبيت التطبيق", "install");
  });
  window.addEventListener("appinstalled", function () { bar.hidden = true; });
  var isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (isIOS && !standalone) {
    var dismissedIOS = false;
    try { dismissedIOS = localStorage.getItem("pwaInstallDismissed") === "1"; } catch (err) {}
    if (!dismissedIOS)
      show("للتثبيت على iPhone: اضغط «مشاركة» في Safari ثم «إضافة إلى الشاشة الرئيسية».", "حسناً", "ios");
  }

  /* ---------- service worker: fully automatic updates ----------
     عبدالله's rule: nobody taps update. The new worker skipWaiting()s,
     claims clients, and this page reloads itself once. Checked on load,
     on return to the app, and hourly. Reload is deferred while the
     Quran/library panel is open or audio is playing, and first install
     never reloads. The offline library cache survives (see sw.js). */
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    var hadController = !!navigator.serviceWorker.controller;
    var reloading = false;
    try {
      if (sessionStorage.getItem("pwaAutoUpdated") === "1") {
        sessionStorage.removeItem("pwaAutoUpdated");
        show("تم تحديث البرنامج تلقائياً ✓", "حسناً", "ios");
        setTimeout(function () { if (mode === "ios") bar.hidden = true; }, 4000);
      }
    } catch (e) {}
    function autoReload() {
      if (reloading) return;
      /* Fully automatic, no manual step: reload once as soon as the
         new worker controls the page. Loop protection only stops a
         genuine reload storm (>3 in 2 minutes), never a single heal. */
      try {
        var now = Date.now();
        var stamps = JSON.parse(sessionStorage.getItem("pwaAutoReloads") || "[]")
          .filter(function (t) { return now - t < 120000; });
        if (stamps.length >= 3) return;
        stamps.push(now);
        sessionStorage.setItem("pwaAutoReloads", JSON.stringify(stamps));
        sessionStorage.setItem("pwaAutoUpdated", "1");
      } catch (e) {}
      reloading = true;
      location.reload();
    }
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!hadController) { hadController = true; return; } /* first install */
      autoReload();
    });
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
      window.__pwaReg = reg;
      function check() {
        if (reg.waiting && navigator.serviceWorker.controller)
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
        reg.update().catch(function () {});
      }
      check();
      setInterval(check, 900000);
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") check();
      });
      window.addEventListener("pageshow", check);
      window.addEventListener("focus", check);
      window.addEventListener("online", check);
      function activate(worker) {
        if (worker) worker.postMessage({ type: "SKIP_WAITING" });
      }
      if (reg.waiting && navigator.serviceWorker.controller) activate(reg.waiting);
      reg.addEventListener("updatefound", function () {
        var w = reg.installing;
        if (!w) return;
        w.addEventListener("statechange", function () {
          if (w.state === "installed" && navigator.serviceWorker.controller) activate(w);
        });
      });
    }).catch(function () {});
  }

  /* ---------- adhan / iqama notifications ----------
     Times are read from the platform's own table (adhan + iqama columns,
     so city and iqama-offset settings are honoured), never hardcoded.
     Delivery: timers while the page lives (open or backgrounded) plus
     Notification Triggers (TimestampTrigger) where the browser supports
     them (Android Chrome), which fire even when the app is fully closed.
     Closed-app delivery on every platform (iPhone/Android/Windows)
     comes from Web Push via the Cloudflare Worker below: fill
     PUSH_WORKER_URL after deploying it (dashboard paste, no secrets);
     while empty, behaviour is exactly the local layer above. */
  var PUSH_WORKER_URL = "https://prayer-times-push.abdullah-alshehi180.workers.dev"; /* e.g. "https://prayer-times-push.<subdomain>.workers.dev" */
  var notify = (function () {
    var PRAYERS = ["الفجر", "الشروق", "الضحى", "الظهر", "العصر", "المغرب", "العشاء"];
    var WANTED = [0, 3, 4, 5, 6]; /* Fajr, Dhuhr, Asr, Maghrib, Isha */
    var supported = "Notification" in window && "serviceWorker" in navigator;
    var triggersOK = supported && "showTrigger" in Notification.prototype &&
      typeof window.TimestampTrigger === "function";
    var timers = [], lastEvents = [], lastSig = "", lastDay = "";
    var scheduleGen = 0, armedCount = 0;
    function firedKey(ev, when) {
      return "ptFired:" + ev.kind + ":" + ev.i + ":" + when.getFullYear() + "-" +
        (when.getMonth() + 1) + "-" + when.getDate();
    }
    function alreadyFired(ev, when) {
      try { return localStorage.getItem(firedKey(ev, when)) === "1"; } catch (e) { return false; }
    }
    function markFired(ev, when) {
      try {
        localStorage.setItem(firedKey(ev, when), "1");
        /* prune old fired keys */
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i);
          if (k && k.indexOf("ptFired:") === 0 && k !== firedKey(ev, when)) {
            var d = k.split(":").pop().split("-");
            if (new Date(+d[0], +d[1] - 1, +d[2]).getTime() < Date.now() - 2 * 864e5)
              localStorage.removeItem(k);
          }
        }
      } catch (e) {}
    }
    /* Single firing path for the long timer AND the minute watchdog,
       deduped by a persisted fired-key so it rings exactly once. */
    function fireEvent(ev, when) {
      if (!enabled() || alreadyFired(ev, when)) return false;
      markFired(ev, when);
      var p = payload(ev, when);
      alarmSound(p.title);
      registration().then(function (reg) {
        return reg.showNotification(p.title, p.options);
      }).catch(function () {});
      return true;
    }
    var btn = document.createElement("button");
    btn.type = "button"; btn.id = "pwaBell";
    if (!isTV) document.body.appendChild(btn);

    function stored() { try { return localStorage.getItem("pwaNotify"); } catch (e) { return null; } }
    function enabled() {
      if (!supported || Notification.permission !== "granted") return false;
      return stored() !== "0"; /* granted earlier (e.g. via the sound bell) = on */
    }
    function paint() {
      if (isTV) return;
      var label, cls = "";
      if (!supported) {
        label = isIOS && !standalone ? "🔔 ثبّت التطبيق للإشعارات" : "🔕 الإشعارات غير مدعومة";
        cls = "off";
      } else if (Notification.permission === "denied") {
        label = "🔕 الإشعارات محظورة"; cls = "off";
      } else if (enabled()) {
        label = "🔔 الإشعارات مفعّلة"; cls = "on";
      } else {
        label = "🔔 تفعيل الإشعارات";
      }
      btn.textContent = label;
      btn.className = cls;
      btn.setAttribute("aria-pressed", enabled() ? "true" : "false");
      /* عبدالله: once activated the button disappears; it reappears
         whenever notifications are off / not granted. Turning off is
         still possible from the effects menu («إيقاف الإشعارات»). */
      btn.hidden = enabled();
    }

    function digits(s) {
      return String(s || "").replace(/[٠-٩]/g, function (d) {
        return "٠١٢٣٤٥٦٧٨٩".indexOf(d);
      }).replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); });
    }
    /* "05:40ص" / "5:40 م" / "17:38" -> minutes from midnight, or null */
    function parseTime(text) {
      var s = digits(text), m = s.match(/(\d{1,2})\s*[:：]\s*(\d{2})/);
      if (!m) return null;
      var h = +m[1], min = +m[2];
      /* Arabic-numeral display format reverses the time (mm:hh,
         e.g. "٤٠:٠٥ص"); swap back or every row parses to null
         and no real adhan timer is ever armed. */
      if (h > 23 && min <= 12) { var tmp = h; h = min; min = tmp; }
      if (/م|PM/i.test(s) && h < 12) h += 12;
      if (/ص|AM/i.test(s) && h === 12) h = 0;
      if (h > 23 || min > 59) return null;
      return h * 60 + min;
    }
    function cellText(id) {
      var el = document.getElementById(id);
      return el ? el.textContent.trim() : "";
    }
    /* Today's adhan/iqama from the table; null while the table shows
       another day (day navigation) or has not rendered yet. */
    function readSchedule() {
      /* Even if the table is left showing another day (day
         navigation), still schedule from it: times differ by about
         a minute, while returning null left NO timers armed at
         all and the real adhan never rang. */
      var mosque = cellText("mq").replace(/^🕌\s*/, "");
      var cityEl = document.querySelector(".ttl .pnm");
      var city = cityEl ? cityEl.textContent.trim() : "";
      var out = [];
      WANTED.forEach(function (i) {
        var name = cellText("n" + i).replace(/[^\u0600-\u06FF ]/g, "").trim() || PRAYERS[i];
        var adhan = parseTime(cellText("a" + i));
        var iqama = parseTime(cellText("q" + i));
        if (adhan !== null) out.push({ i: i, name: name, kind: "adhan", min: adhan, mosque: mosque, city: city });
        if (iqama !== null) out.push({ i: i, name: name, kind: "iqama", min: iqama, mosque: mosque, city: city });
      });
      return out.length ? out : null;
    }
    function fmt(min) {
      var h = Math.floor(min / 60), m = min % 60, ap = h < 12 ? "ص" : "م";
      var h12 = h % 12; if (h12 === 0) h12 = 12;
      return h12 + ":" + (m < 10 ? "0" : "") + m + " " + ap;
    }
    function payload(ev, when) {
      var title = ev.kind === "adhan" ? "حان وقت أذان صلاة " + ev.name : "حان وقت إقامة صلاة " + ev.name;
      var where = [ev.mosque, ev.city].filter(Boolean).join(" — ");
      return {
        title: title,
        options: {
          body: (where ? where + "\n" : "") + (ev.kind === "adhan" ? "الأذان " : "الإقامة ") + fmt(ev.min),
          tag: "pt-" + ev.kind + "-" + ev.i + "-" + when.getFullYear() +
            ("0" + (when.getMonth() + 1)).slice(-2) + ("0" + when.getDate()).slice(-2),
          icon: "icons/icon-192.png",
          badge: "icons/icon-192.png",
          dir: "rtl", lang: "ar",
          vibrate: [300, 150, 300],
          renotify: true,
          data: { url: "./" }
        }
      };
    }
    function registration() {
      if (window.__pwaReg) return Promise.resolve(window.__pwaReg);
      return navigator.serviceWorker.ready;
    }

    /* ---------- Web Push (closed-app delivery via the Worker) ---------- */
    var pushOK = !!PUSH_WORKER_URL && "PushManager" in window;
    var vapidKeyCache = null;
    function fetchVapidKey() {
      if (vapidKeyCache) return Promise.resolve(vapidKeyCache);
      return fetch(PUSH_WORKER_URL + "/vapid-public-key").then(function (r) {
        if (!r.ok) throw new Error("vapid " + r.status);
        return r.json();
      }).then(function (j) {
        var str = String(j.publicKey || "").replace(/-/g, "+").replace(/_/g, "/");
        while (str.length % 4) str += "=";
        var bin = atob(str), out = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        vapidKeyCache = out;
        return out;
      });
    }
    /* Settings for the server: location from the platform's own limaLoc
       storage, mosque/city from the page, iqama offsets derived from
       today's table, timezone from the device. */
    function pushSettings() {
      var loc = {};
      try { loc = JSON.parse(localStorage.getItem("limaLoc") || "{}"); } catch (e) {}
      var rows = readSchedule() || [];
      var keys = { 0: "Fajr", 3: "Dhuhr", 4: "Asr", 5: "Maghrib", 6: "Isha" };
      var offsets = {};
      rows.forEach(function (r) {
        if (r.kind !== "iqama") return;
        var adhan = rows.filter(function (x) { return x.i === r.i && x.kind === "adhan"; })[0];
        if (adhan && keys[r.i]) offsets[keys[r.i]] = Math.max(0, r.min - adhan.min);
      });
      return {
        lat: typeof loc.la === "number" ? loc.la : 26.0,
        lon: typeof loc.lo === "number" ? loc.lo : 56.4,
        city: (rows[0] && rows[0].city) || loc.n || "نيابة ليما",
        mosque: (rows[0] && rows[0].mosque) || "",
        timezone: loc.z || (Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Muscat"),
        iqamaOffsets: offsets
      };
    }
    var lastPushSig = "", lastPushError = "", pushTries = 0;
    function keyMatches(sub, key) {
      try {
        var cur = sub.options && sub.options.applicationServerKey;
        if (!cur) return true;
        var a = new Uint8Array(cur);
        if (a.length !== key.length) return false;
        for (var i = 0; i < a.length; i++) if (a[i] !== key[i]) return false;
        return true;
      } catch (e) { return true; }
    }
    function pushSubscribe() {
      if (!pushOK || !enabled()) return Promise.resolve(false);
      return Promise.all([registration(), fetchVapidKey()]).then(function (parts) {
        var reg = parts[0], key = parts[1];
        return reg.pushManager.getSubscription().then(function (existing) {
          if (existing && !keyMatches(existing, key))
            return existing.unsubscribe().catch(function () {}).then(function () {
              return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
            });
          return existing || reg.pushManager.subscribe({
            userVisibleOnly: true, applicationServerKey: key
          });
        });
      }).then(function (sub) {
        var settings = pushSettings();
        var sig = sub.endpoint + JSON.stringify(settings);
        if (sig === lastPushSig) return true;
        return fetch(PUSH_WORKER_URL + "/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscription: sub.toJSON(), settings: settings })
        }).then(function (res) {
          if (res.ok) { lastPushSig = sig; lastPushError = ""; pushTries = 0; }
          else lastPushError = "subscribe HTTP " + res.status;
          return res.ok;
        });
      }).catch(function (e) {
        /* Never silent again: record why, retry a few times. */
        lastPushError = (e && (e.name + ": " + e.message)) || "push error";
        if (++pushTries <= 4) setTimeout(pushSubscribe, 4000 * pushTries);
        return false;
      });
    }
    function pushUnsubscribe() {
      lastPushSig = "";
      if (!("PushManager" in window)) return Promise.resolve();
      return registration().then(function (reg) {
        return reg.pushManager.getSubscription();
      }).then(function (sub) {
        if (!sub) return;
        var endpoint = sub.endpoint;
        var done = sub.unsubscribe().catch(function () {});
        if (!PUSH_WORKER_URL) return done;
        return fetch(PUSH_WORKER_URL + "/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: endpoint })
        }).catch(function () {}).then(function () { return done; });
      }).catch(function () {});
    }
    function clearTriggered() {
      if (!supported) return Promise.resolve();
      return registration().then(function (reg) {
        if (!reg.getNotifications) return;
        return reg.getNotifications({ includeTriggered: true }).then(function (list) {
          list.forEach(function (n) { if (/^pt-/.test(n.tag || "")) n.close(); });
        });
      }).catch(function () {});
    }
    function clearAll() {
      timers.forEach(clearTimeout); timers = []; armedCount = 0; scheduleGen++;
      if (!supported) return Promise.resolve();
      return registration().then(function (reg) {
        if (!reg.getNotifications) return;
        return reg.getNotifications({ includeTriggered: true }).then(function (list) {
          list.forEach(function (n) { if (/^pt-/.test(n.tag || "")) n.close(); });
        });
      }).catch(function () {});
    }
    function schedule() {
      paint();
      if (!enabled()) { lastEvents = []; return clearAll(); }
      pushSubscribe(); /* resync subscription/settings with the Worker */
      var rows = readSchedule();
      if (!rows) return Promise.resolve(); /* keep previous schedule */
      var now = new Date();
      var sig = rows.map(function (r) { return r.kind + r.i + "=" + r.min; }).join(",") +
        "|" + (rows[0].mosque || "") + "|" + (rows[0].city || "");
      var day = now.getFullYear() + "-" + now.getMonth() + "-" + now.getDate();
      if (sig === lastSig && day === lastDay && lastEvents.length && armedCount) return Promise.resolve();
      lastSig = sig; lastDay = day;
      /* Today remaining + tomorrow at the same clock times (approximation
         so a closed app still gets Fajr; opening the app tomorrow
         reschedules with that day's exact table, same tags replace). */
      var events = [];
      [0, 1].forEach(function (add) {
        rows.forEach(function (r) {
          var when = new Date(now.getFullYear(), now.getMonth(), now.getDate() + add,
            Math.floor(r.min / 60), r.min % 60, 0, 0);
          if (when.getTime() > now.getTime() + 1000)
            events.push({ ev: r, when: when, approx: add === 1 });
        });
      });
      lastEvents = events;
      var gen = ++scheduleGen;
      /* Arm the timers IMMEDIATELY, synchronously. Before, they were
         only set inside clearAll().then(registration().then(...)):
         if the service-worker registration promise hung or the
         async clear raced a second schedule(), NO timer was ever
         armed — the test button still rang (it calls alarmSound
         directly) but the real adhan minute passed in silence. */
      timers.forEach(clearTimeout); timers = []; armedCount = 0;
      events.forEach(function (item) {
        var delay = item.when.getTime() - Date.now();
        if (delay < 2147483647) {
          armedCount++;
          timers.push(setTimeout(function () { fireEvent(item.ev, item.when); }, delay));
        }
      });
      return clearTriggered().then(function () {
        if (gen !== scheduleGen || !triggersOK) return;
        return registration().then(function (reg) {
          if (gen !== scheduleGen) return;
          events.forEach(function (item) {
            var p = payload(item.ev, item.when);
            var opts = {};
            for (var k in p.options) opts[k] = p.options[k];
            opts.showTrigger = new window.TimestampTrigger(item.when.getTime());
            reg.showNotification(p.title, opts).catch(function () {});
          });
        });
      }).catch(function () {});
    }


    /* ---------- alarm clock chimes + Arabic speech (open app) ----------
       عبدالله: «دقات ساعة، مش دقات جرس كنيسة» + «حان وقت أذان
       صلاة… / حان وقت إقامة صلاة…» ×3. Open app: warm wooden
       grandfather-clock strikes (low rod partials through a low-pass,
       a soft hammer thock and wooden body resonance, long decay,
       distinct separated strikes). Closed app: system notification
       sound only (iOS/Android do not allow a custom push sound). */
    var audioCtx = null;
    function bellStrike() {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") audioCtx.resume();
        var t0 = audioCtx.currentTime + 0.02;
        /* Warm clock case: everything through a gentle low-pass so
           there is no bright church-bell shimmer. */
        var master = audioCtx.createGain(); master.gain.value = 0.9;
        var warmth = audioCtx.createBiquadFilter();
        warmth.type = "lowpass"; warmth.frequency.value = 2400; warmth.Q.value = 0.4;
        master.connect(warmth); warmth.connect(audioCtx.destination);
        /* Chime-rod partials around a low 523 Hz strike note:
           fundamental strongest, upper partials quiet and fast-decaying
           like a clock rod, not a bell. */
        [[523.25, .42, 1.9], [1046.5, .13, 1.1], [1567.98, .05, 0.55],
         [2093, .018, 0.3]].forEach(function (pr) {
          var o = audioCtx.createOscillator(), g = audioCtx.createGain();
          o.type = "sine"; o.frequency.value = pr[0];
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(pr[1], t0 + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + pr[2]);
          o.connect(g); g.connect(master);
          o.start(t0); o.stop(t0 + pr[2] + 0.05);
        });
        /* Wooden body resonance + hammer thock at the strike. */
        [[196, .16, 0.32], [294, .07, 0.2]].forEach(function (pr) {
          var o = audioCtx.createOscillator(), g = audioCtx.createGain();
          o.type = "triangle"; o.frequency.value = pr[0];
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(pr[1], t0 + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + pr[2]);
          o.connect(g); g.connect(master);
          o.start(t0); o.stop(t0 + pr[2] + 0.05);
        });
        var noiseLen = Math.floor(audioCtx.sampleRate * 0.045);
        var noiseBuf = audioCtx.createBuffer(1, noiseLen, audioCtx.sampleRate);
        var nd = noiseBuf.getChannelData(0);
        for (var i = 0; i < noiseLen; i++)
          nd[i] = (Math.random() * 2 - 1) * (1 - i / noiseLen);
        var noise = audioCtx.createBufferSource(); noise.buffer = noiseBuf;
        var bp = audioCtx.createBiquadFilter();
        bp.type = "bandpass"; bp.frequency.value = 1100; bp.Q.value = 1.1;
        var ng = audioCtx.createGain(); ng.gain.value = 0.12;
        noise.connect(bp); bp.connect(ng); ng.connect(master);
        noise.start(t0);
        return true;
      } catch (e) { return false; }
    }
    /* Distinct clock strikes, well separated. */
    function bell() { bellStrike(); setTimeout(bellStrike, 900); setTimeout(bellStrike, 1800); return true; }
    /* Embedded real Arabic voice clips, FULLY VOCALIZED (tashkeel)
       «حَانَ وَقْتُ أَذَانِ صَلَاةِ الظُّهْرِ» / «حَانَ وَقْتُ إِقَامَةِ
       صَلَاةِ الظُّهْرِ», each prayer named, Gulf/Qatari voice
       (ar-QA-AmalNeural, rate -12% for clear slow pronunciation),
       generated TTS AAC. عبدالله asked for tashkeel so the
       pronunciation is never wrong. speechSynthesis on iOS silently
       failed for عبدالله (cancel()+delay left the user-gesture
       context), so the voice is a real audio file played directly;
       speechSynthesis remains only as a fallback. */
    var VOICE = {
      adhan: [
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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"
      ],
      iqama: [
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,AAAAHGZ0eXBNNEEgAAACAE00QSBpc29taXNvMgAAAAhmcmVlAAAx7W1kYXTeAgBMYXZjNjMuMjQuMTAwAAAAQA4AeDCDtkUAnxTZEqjZUlE6WGrK0QynCCHIONEN/niGOzpDfcbIcR4EQ0FbIKScekTs1icmATmYUnlciTwWBJ6DiRPofXyfWuaE95jCdq8TsrILjkRku5JCfclSeTk1Sc51TAISceQ2fByHBtiQyMomGuTx+aJ5XCk6cUkVBC7kyGOokAFIWMoQy+EoWJwBADcH7xBDGRLzijqqma9Fao1VYsQZtNpUzX259E1EWdmqUmi0KoBmuGkz3JIXKQDaPkFUAmHzJaAAQBniAfFMgoABoBSAACWgAAMw+IAAuAABSAAAAzBwAQg3kUPzADy7UWHTkEG1o5aqY/lpQCzOwIKgYD5z4APbqQQVQ7rKv6Pjt+6JeUqoCVhXk4VBaRRIAooElwShYEgAsJIJVASAAktQACRAAAJBMKAAABOYAsAAAExAAAcBGDeSpKGBBIIMMhAo4Y3cFIk/yEf53/hldZfeepqrVyYbV6HfABXxPk37bYNvzj12fgciH953V7RpeNG7rwQVSPnXLOgk/M0orAI8XUW/aNJ6s33OVtJa1a6Hr0aqEALjgAsAAVFRMKhIXgoAAACQqAAIAAAkACYJgEQABwEgNxmwpkIJhGtNNdunYZKVnCqqLN1cGtbmRKaUZhAALAUH7NKya3K7MaqzWIvlW8bqB70U1PLnyKihMUMvDOvCTu11fAqCEDrbLBII0m4iBq6uedSJTOXHtosc1G+UAu8vUUXT2Srf/VUH45yRFx552ePCyUyN5s5VBFIDK6dFFezxlu8vVAgifHh4hUa3oh6QTUUVSRezxqyynRVeCACiEBIbjZHFwdA6BD+wYARDJBNiy7LpLr6ZBRsUWJInQTBHQb+AJhUE0kNYCKAExpiMEAALgkADgAEiN5ow1jII0oBhk3za++ilMpdLDW7Ql/7gCTLVRKMI1jRgL985rZDVDcE/i979h3u0hnaLDpJ48FYyaAM4dfbcC5ruB/rgBTj5fDygTNBb1u0iEJXyiFNL690XJPA0e8DAtslpuZFjmmQCRKTbUAabm2BpwaTiLJU5N9ZxqProk5Ha/++Vl79l2UQweWnhk7du2u+rJrjC7ILBJGsuus28mp7sr1mLKVCicS2qNSkgEixklDpV9xvRhipeD59YEdm1wounhmLabq+Pr3Pz8VODses18SdAMnY0EXQMIZSQq4MFP5hODc9M6fz8G4ZEjT2EoaWm3EK6vl/7/08Z+erkGtg3/WdAZ+m8+cfU+x58sCMtMAA4ASBXmbDWUhBOA5C/AoKR3CNMtIMNf9QY1+3jrC7JSiJouZXg1EFXwB3MGlakkZAGqMNnUW5Rw4cG3t7Kxnnms4eHtKFdDM2mk1Gkq0Li4jpXHaVBqDDFJ8urxdPlRkbuqx49j5I4rXPr8jv/+ZssLqSLz9ZnPJV5MTg0DKWSmoOKm+pr/jYuKZRQL3oXUAeHVO2/IOAa+5Bit/tTKvUlMKXXlFjMesbSYABVeSswUUZTXmQdmierCq8/7LmGuDKtoAcj9JYp3eexihY1b5NfGkyAYAIfXcpm44MLwbLx7lIpYxTIV1efLPxlQMgp7QbAv3wCU7MgYX7QPEtnbKbAhEABwAE8n3YrQYCvQmKEYBvRERs6N3z9B8+3edGSax13fKYldax5gcBfDc4sY5s8i1E23obuhWqlC0NoV1BCshKG0o5Injf49ME74shOu9DCRuBnwMLCrA22+t87wxO4v9/CbuhFsz3YN4wDR3RGX4HzY0+4++1DGfJ0V6z5KhPJlG8mQK/Xxeur7J9JZsMx1H30PBIs78NbNKKZ6WF+xQlHmaU1eY4BN8zBNbj6krBLrohEiCctE5dZ028HXlhOVT2RPN9ARAAF6sDrfXGquiKq7NnYPmfN8shkTzDdvLcw7h7T73PwpqV37m2yWsWR4tIp8RJBhEDHmgCTWTZJOdmbFhCanwd9J+z+PTP1m7gFBQCI4AEw95CW2EskhIEUne2HA7JnOmsqlcBaZrim1//b+P2r/yDA8brVhjmTwT1Dkx4Y8MeTZk/0cnO1ZFKNKFe9d/6+gMWizEieT6W5+Y+lPJfSZpIVrNI2G/3V9lkI3Hq/LzvZ1WNbCEAyvI7Xtvy628CSG47jtLuw40WXjbgt2LNgQXzCGfDKXwu7pHCrd1Z7H14hF2QdN9kOFN5msX1rNEkh13LC0ObXIcoAAAEkgvCwtFaccieq4IlvcnvlJnyTc+ix5CjuEwXVJgDvPQj50IR81o4fvL9ImX14BedR66fon5ft/CVtGTFMZfdEAMIAAAAM4VZs8QgGcKZgBUAA4AEkN5CW90MRBsE2OT5aMx3dRrbeZrfspAX0N68+m//1BD3puFGfGPDxYoYUoY0RgnwYhwsDDACB/Y8Uiw5ophZoTZPo/BYauFFMLMbkMso9rTGRXUdbytKQOo1/e6M0tr+/9J23JwzVjlqdNTkFSyNXgIAAFY544obLB9IwkcAAuU8vh3ViEQcODBS1AYs09gBYdU9lDcsXIsryvTdJW+YlN/Zto7GYNFn54RDs8u1zSY1QAsEQRAFAAAAz6AABPn1E80IuwnS99xwVKhcAWAAHASA3mJaoVYWCNTv0A2XlLgtsNtGfQq3K/92lGX+ACzCl4AApeVJWJhniTIxCqXu2lFs6IrTzfX7eketQKTDlMUJ6R5pqkoHLgKRkfN7UZzluOGV3W6jOcEwkUvKxihOWEeGDR5O5mqOkFhv4X+j8ThKqWDMxY+aZttxtE8d5EsiG/L7gw2KV8+v8geDYuxfwror08n4EogBqsMQChAFQHIAAoBY5woFAAEgAkACoLBYITC0dioRAAcABHjevECQgxc+Hg9dJRM11m0KLZi6X5Gdcj+WlGajwSzFnoB5kMlWxjR3S/pWRYrYk6URpjNizPUYI4kVzMKYUxg8Q/cUgaACM1tggcPPllgWgdHfn2h+JzEYiNPN+FgUIIaWEidwZJYk5ZbALE/T/S3clREAHIDqPAIUpyxj6P8y+Cs99tOlqxKPCqTxurCaP3pqwRQqEsFUQEdNPF2rwlL4Uj5vJNqKmALhjuABIAZaucFgI05hGWABUAIgAIApJSl6fzr6Oer0d9c4Wtw6L6NAzQM6WgAA4ARY3rvA1Ex0CK3rxmHn0comSRk5sy+VrXrWya13X8hoFRmAiFcjps2d1qqlGGjmTkgI2YlYU0AU/J5mN3jl1smHjWWsLFHgRfxWFJhjTHJryFxVZAc0xh6r7YiUGRlCDu/ByfcpiXjsBxHYfS3bu5mrCFy2NhGucWaYSxtMvQ0l9/TnIOeKV4O7qPxc2ZgPbqxoJ3ILuOAsyMBZKyA5Cr0O4AAGpCzAdQX8MSdwbL5+GEuNIPIuDI4iK5YeFUyeDu05oFzzQMGOkagDeGCyv9Y8zYJU5TawwTKgFQUKfnMqcDOKBdMEZEzKUuqtjJYYGeiAAA4ABFjeukDNTBNrv8hRfoVLhmih4nFXWvNN6i8r/lpQCzbA4B0IGE6AoylPyLNfGg44GBC5SRLsrQgCgYhasmspBtmlFAKmpb46/gIIIjbXul5wMQwR5UczdP3aOkUSY7hbLG4WMsISVNE0hU6K6v+6RV/iwM+Eb7Efif50a3zMaNfYM+1En0qJpxLF8lG52BgjOT7ig25DHlLTGN29usriACwtiEhLtymVEoATDlJBopp4RENECwABYAAIA0QwiozYgAHAA+DeuaKYotf+H5KVihq2ytcNbNg9nXyX9Zvn8NKAWZh4ASN+BKNHOAZlL7f/Q24uLMAI6i/gv4taXIxymGMXJF8oZcXIFhchQNu/RnCvrn6Ttzsr47ROZpFbWITAd3f6heB9IfIDAGIDy2Decicefo3rbYTWMGDL3TdAUZkIVtj8MeUU1nCioucCDkBKArAkIHBPBC8GkqnKCdautF1/4bLy8ACyB/CW7lSIAJekAz1/Lt94C2vNbQ+QAAuAAEgAAARCocA0zHCIAIAADgAEiN4iXBRosWvDty6N8wBIcXTHMZfl58banG38tKAWbSIJU43k345bH/GBKicsYVvMe6f+P8XMzfGKLAp6ubuL8F3XwB/iClinDYD6Lj0XjVKw4YsR1TdT09P6C+eoYd3Zj6/b8Eg0FJaJyd1aaNO7pqdVgVlbZWzfDWywWj1Gmko779tKXBKCK69m4zTQsXMqsSPBj9ZwAfL/Hz0vlo/pC39OLP8WeIAyBb6YKiaFIPNX1pzTECxaHePzU3fH4uDhKNtBYftm0gAfEANH4wEqmRvKTZJhiMAAA4AEoN6DM4ijYO1nn0jEDh1ukmzuXKBZP8tKNIHgAlm2OSR1VR1mMtEnVfey1MjuaBr/6zJW7uZpbgszuS0+Dcv4//IYEeJVihaF2bnHDCSWJ0+aJEUzUU4IXmTK9f4rT3fDm8dBIq8t01FahKE9HsdMX3+Z05giAWJwoAAlT9RunIAFBjIAC9wLrgC4ClgAAAmCIAA4BMjeaqLJImYlpsg3qsanr7u7Wyq3oIma2f8tKM59glmcsgk/Zu/9Ps09W+avR9dttmUqNv7OOGsnCbC+fVTAmlesNUy1pj3c4qRCl9WqZQ07AZVnGvrZnhH2F2K9Jnol0s01cCQLyUjaArIRVi8m3bGEkqT4N5J2TPKDBAnyzN4/fxtwT5TfPvb/+up5HZf+DYNvqwocASZSpWBhJMsH+AtazhhqboutCS+wKsNrLlz+0LGhNSrkBDWx0inC/HrLvSOaun5NP+JVltzKYqPihKc510bYFQk3G5BYEQoAAOAEiV6DtAcMAOmAL3nDAb3C9cxpkf+bSjCGQ/xZhTAQBJZydzi0ZrNHJ7nudjauIM0zI4NiwU4zM2Mxg4m1OPX4TF3eTtFor7vJ2yCQJXI7u7u7uWDL1/hi6eYXXKcqChwlHy6LqflVi69QSSI6JplQH0ygAKr4+3yhTh3pAIABJQRB2zAAWAACYqALpgAASYQKABeIABwEAnu7YFkBaIwNyHbgsoLm7FWketTeh718O29MKu/zL0ziqXGw9knh+jKLJd8QdlWdb+GdIssst1C1Z2/P9893cOL9PUWI0PHf1Tp+8+Iu+0xnjf2JB6xWFZ0m036R2XoabHw16dJPlkxV7mOGfvRcv8/qKpfvbqrHy/FwCkNHSRx2GCBza8kG4o9qrgGh4LpJbKvJ94bc66Qr0jKwX8s+jv2bNJTHw54pdtRKQqoXiteJYg3f1x29dbZzdDgWZBKgSCMjTgjR21RwzxE+HKmNmcABTbD86qxZ5CQOYCPELwRTtBS7ux+eec/SfqBKsnCYCclqAspgwHIEXc+r0lv8kcI+OwdVOcFYDMxsJlYQ4/ODrzo0gd5KwOEIBACAHNJN1pqITTyyDm/6T4tLQawSpKOrNTSYK4jE3EqNoBFWyWrbIgHLrFx4RgFeq6KJnpUHYoMp0MwFjtJ9CGPH6i/Fk6MEm1K+nQL23qvsCrcEkHReewre+Bz6O2jTOb7vfJiO+SvPjrqydjfq36g7ufd3gV2Rjdgu9gvpz0QvQN/DPKQfP9OeWwcABMp/e42W3GsFa6SXu5lxrPmT2zU2303YFUEMvAQmY+AH/jvyhSzoLrGuENdcJ1PEoBpVTuTLc9+b0u98KCc76Edw34d5kIgvlQdx3pACAGiTe5soyXiAjQI7TsjG9GDstB8QCRfVMZU8LKNuqletyObSLDF2JjQwK46FKCwUiuhBc+lIqewGuXz686kIN2ux29LVwqoi766QjpOoDou6oMtdM7CuKdQBZIYCrFGNLw0MuCrosfSgVon4PRkb84tH/Vu+btrLKSIVRknQjzn+Pu52i5+U97fdYe9ZAkFGOQw2mZd4BbrQd5CVV9QLSxiBG8wg630RHhjLXOd03BeqgMRnY5rHhgOwAY7wnILBae7jGaWiJ2U757btleedkyC5is4TUKztMbJpqJ55bBuuKcBVapAatqaDgASb3oRZGWrBY+XpbLu7Ri+5cHDHLqY1aZ3ZOugdJUFBIWBXrdK572hIZicO4D8V07/x/y3jPKXyb8KhivCQRFrpaevRRej0wIMxYVucOSDEhVrc5GFiQNZ1cuuU1uql1yN7veqnsje7FXmJi/49meetXuRu9RW9yTU4AvU1mKgCiq7vu59uPfmfhNsaiFVbC5w7hxAJeLteptzALAC4+PxaYqgLcucvp4q08mGfLw/ph78oqRBkAQW4w0d5JaDu2S3SvunbL/AZ/NgD+GAMiUQABwAEsN5iWdiqdCsQyCt3lYhy11YAxvN6yXVq4cej25z+fwBFjPGZ3b90p15YXLPLZb1f7F7s9oRZuwLMm2WZnFikivYa07R7uqoGMOr6NDMYrn9ENN07ogVTjO1LMkYjcHxxA/HO04I4MRUgNyJoszhdFyVTV+WeWZQAguSxwG4Jx0E9GXkI+H1XTfoGt5npb8wAU+7ObQUvVFgAlBQIMV9f7XeonzpDbETDgALbIlIgAdIPdk1/TXi82H+3R+vxzH4xzx76H9lagAEQABwEqN62s9Dmw+Q3BAJ64Wrd5u7nWL6Zj8fPfx/gAaoDCCCwPsufovUc1YxzFByN3RdRPoc8aqJ1e1g7GGLYTKQRHZh4RAHY/Vt7qWiDW2jpAgEGpTrlIZkBkg0b3UUlBKqYwiySAtvYsHvAlKm7t5mC99WhNW1skvxVD3xK/JkluUwV7gymrB4V/gQ/hNmdU8HJe53L31O50vZQobOWmqyqAGtHeBzwAMrGUAA6o1TPSYy4gCYBLAAZ9owfZesTp1uthh2nO3vKNoAAc82gADgEuN6ywhGjVGbaBhFJJ6z2d8LwdU0wbl/y0o2yEQWaQQEAAKhEQlQH7D+t+y+idEFLK4W2dVX2TQ0ZrLIkTNhUkN/VYRVY7/hNHWdZdNazSGy1nCgrZcvmvxUUK1zkDzT8U2Sbl+/TGRneZ6/88Kmul2Tq/RcX/2rY/Cz2sNYAwgLAARLAAWBdMAL3CSgUExYAAuBEyR2AFN49euBEXMAABwAEaV6EosdjweTws0wE6CjFRcmAn7tKMv7/lgOQjJiCpLZU4CnSVAKlbpe3ToonK43S0y05ynbnkc1dvda1fq5MUXTnTDxn4vFG+e/TqxLfv4emD4GrKUJQBbGBMAJAsGEATBYAoAEAADQAoABWAAAARARAABUAoAAOAARie7agRwEVDswWyI1daohIESFkB9nftzN8EI91OobmgA2IYlt0qP1rDb6Y0fUs/dHTS8gYiMBcaJljVjU+ygx6gwy6QkApMWfMpfG9o5lQ1fuCZo76rYOV7g0qCpMQkIGu/Z/I9eKROLWHL2dCQ+mH5VSrvFsFKA09YyYqdm4YBSg1C2hNfAaWt7ZGoFHmK6WUgH58VQAeQpWTY+ppH7NqjVW7JPnuCBwp9wcjl6m+199vOlSBKx0b3lje5gXIV1zHXUc52c/sT0lurjoLCQItXdjcA0esTZ4A5K4C/KoWIxbfZ8Epalt4FDLG1pyuiTxXdT+Uhge3fW43afPOgloQwSUjwU23720DEtAvzRFU+y7Pe+lAO4fYWEoCW6xKlTgE0n97rUbcbDSq6OdOGJzjDrNIIBd8qWy3vwiDZtkbq6m5YtvhnHr+3r0gx9j8D/m4UPItzah6ny7XI2PdPkX+Lbm5s9WJtguXkVxWtbRNlVhG2agi0EQ6TIdl4jmB0XLDc7HHLXVVZrmqM2nQ0mI5NJh60OWRZL5aXTw71dr5Hi+IAEAABMABQKAH+KjzQpazZ7ipzE+itYvvYvLbs8e7SiW5fLNWeWxnqzTVdAf3Szxzwq+u/GJHoIEdIBBq5ZEoMY1d9rRnajawRwqlebbLx3Y6pCmLWSS7wBOZBxncJIcPwnQdSotdY4WLhEAFAAACQVBQcATD3kLcIEwkSZhO7NowGTHRab4Nu+r5nU9thM5/wL8ILxpC58gn5ztiQHg6dStLtw322dgviQ7+mTJmpqp74LnbuXFwVCihRULDGLsh7kaEy06otGWvv73E/QX/FF08ajhRyajRzGy3M3c+uhYNS+M41vV+CgVEzQzdEuavhE0Kxd4fxVbOjZrqYrUKfCte4kuHRjeVHjlLLrtLm0lZHlNJzqRhfLh5rNi7IA3pIasE02q++t7fFXMYh9sKZ6SWOuCvi1Sn4YalIlkQAGEAMmHXg8khOUzHkdcWECDECxMAA4AEqN5S2dzLAWnomxd0w3Iu468SNYNP9P0zOmz9x5TVpZruhX7OB2pvWRERhpa5v695h8YxLbeIjGOV4G/kxBCp4n/zu7sk1Gcuh2ZBcOmMSZgzr38txq52tPf0WAOLYC99VauAM5rLEgQxjGAM5xWYnOmsb89fPE4kvB/CkcQmZZYMUaBAEwADAcgJgAmB0iJoACYKAAA2wCXYAAAFAJAADgAE0N5CW5zGcYGz8uhGsdeglrKES5x/n/XNf+3/Tb/7NKAWZj4AC8DgYebiOI+3JVBOkPnD4h9gb+/PwlhsR0Y0w04xs8hi7npxCOWuHNRFH+QZj9XoC6tWH4noM80Ajb1Ghc4D3u46u6X03+9BmiE/qbMvf0vaLW29QwZtTIntwCVQ/m1QSzwI+n0aL7g4AAKgACQzALvyaAZgNIAAABCUADaCmkSmB9wIAgAOAAS43mLanUZWIpBSem41J3Sl3+fw50nOLal2y19bd3Mf/wAG/Ypqqqugtmx5LPlmCCH2bvYvdMFDIK80CiwMNZt2pQx/ycUZ2wN3XefQzrFRXR/qjSxuaqM6r+ntMV1YVxYB34BOgT8QIpJ0oZxMIG5S+6MyA4uAPryFjArWAI17ncGd3Nhj6/pm6qIwyAUXNqFgqGQEY7taVG71mUbskLAXCvPSMKZ5oABLAVT6KAfcAAAGIPy0CfBw30T/bfoxRd+LHkm2AARAHASw3rex0KNBGEhi8Z0bWtNkYlgGf7tKNrJAFmkDwARrJiYnkYVCgkXyUiwsC5qspqRJl7tm34H+L/2+rexKw50U6KKwrNLfYvYtFYMhCaOyVyE7u5Pfjywd3d8X+FDXiCih3NbVWEVWxUERO0Y0MUsgwA9rcMXYEyxCspgbdII+TpBGhcAERAAACAAQTMP6LlsPaIAAAU6LOhciBUqACAAA4ASxXoOk2EhWLYmKgTCGC23QYsUGwXUnw9cuGfy0oz3jiWZzw5BSFpcEZwSHQZ04GmtCeffFXdshvHqWmOoFw0oL0FTWKypGPE887vZLa04eotecRVV6POAbEXM7WbMlqWYoT8hBDema9NoZR99iXPAlVSt5A4wbU1u9O8k39VNqXyV/fpd5P9n83b3snKimBOBpR1qa3b7NVVkHPcIWzEuUwt2Wpo04RH0ok76Ojx2Sz0xS+nRN/V7jnmLDabm/8HVXMCysPqRZoudzjUIPNIm5kR5VpFexKcbCwVvQKErEM+T2/nv6/8OGzx+t+6nwkcWSyf/8vwLAcfP0xyAf9JWFAYnvaK18s1d+fDG5IWcaSg1Sq+Hmc4MlAAqI0AhZhe/0BRfqoyfbr3/zNNP0kbKd88ct+rwpOQi6ykh6KVpkqmKixqwHE0kpswHlnClKYCnPBfXwG6U0LT+qgADgBPp/eSvQ18yIqRq9OHicGXp/T24Vy4iXkgL8e/1GP8ueh6Hf+QVOthuroJqeAur46omp9/mkDr3011cN9qQlupmN9See83krP2bdnLt8fovk/hc63dSUyyxrhv7yW8sE1c1tTVr/nGL/FjwVP9/hDmFw/YYAeoe2716qfa4nm7Lg+teq4l6cc1bZwvZGzJAlNKIunsm5y3jGOFnFKW41YHxWf2NYZ4oC8gxNVGeSPXhfTrmtEwhI+BsLJU1RL7wiTC/Qn8Vd+shjAC4A4ATj3kJaFadmPUavZZ3+Od+b2O3cdd+ycuMGEn+QhG/RQU66MUn0vhiJMyAQYRAGv/9QovbYiuu/gbu43u+HHhhiZkpHfK4bm0+XIEVNsd2dx3G//M/rdlBb+a1EOy+6ua0dDyok+Khn5WMM0engoxS8rhhvd5n5fXQGpbkOgdA7CE8Z0/JAjwdRv+nxb90DkJdAgAJ6lw/D4zn9Dr0DgN/v8fT+LcV0zp7kRbjoAXnEFug9lwbMLukGhDsLWhZatwGdk6AABcAAcATo3iJQmMURcZBmxDWhAjOSwh70h3Jb/qKGZzjZLjVigQZDRqcZu6QshsXNfxz+/NgFO/dXIfEQe94QFAOPsfzAOoQM8JNHV8fBVhhTF5Fwb1h4Use3fpC+lolEuJAEwpECX4T9OC/g8dP94Vtpnhw9hiyRE2wNagEtECK5/uG/++FOsLg0jPzskJfcPTrWwbn78dh1kOZ8f7WWGnIjwfF4x2tW9rltCWcWqAA4BMFeYKOJxyDYfHoCEwBOZtMczesZH/I1EQwVlp1QhAGULbszqfXfT/xhnIvSv+xSGuQSBeIquIRAzaeKQCE+hNu9eDBoDYBa+c5FgKhwgV2PuHAYQR4cPJaTSFWI1XMcmzw6XhREBo3vQX4ejQ2nRo3BDc4jrK+oy7m56Zbtt7o9Bww+cinoi4bVp8p/rY8rexzR9Kc1qz3G1HNilzc3acA3urur6VbRrlGUAA4ABRJ/d6dG3Gh8Ls87EDxpe7MfTVAF+HfWBt5HuPxQh2/o1F5cH0QQ80rW7cXAdMYgwSQD0a6F5UA1HiQoCWKk5NX0KAh18WtSWtYCdQXAAZQ1E/2bie3jderc+WxN/jUG83jdHIZrZYqUc2FW3sjii8OS8R6i3BWnO7tMREFJCEGNYFkDGEXtkFts4viCHWb9/Q0rsuwdBdZEAuABGoiAAAAEwAAqOAS73kHcYKhGMLDO9ilU4MkZJNNmL3Wvrbby6eq/5HI2TQjf+7zC0s0KF7gHyHpt6thchRmUx43452tsaLU1FoNEnB9qe4K6WlZe2ORNtnmmYKwnYhknW/7Wraetqemio7G6jLCiEiTSGyySEbnn2ZoVKck/nSR66VUFHdJKaq2HsTzuDnSEj3LdpmwwbrpovoqRmxQpnEAADEHE0J3V3mCRysnFiBqUm1TdygBA6ssBhAWQkAAlgkCIACkTKxMYAAFQGgAAANLUAyRAAgACAAA4BLjeurkQrBOA2G795VfWQCWbNyK4vrbpHO/8tKAWZvR4IEg4wjCt4iQVDpTQUTybAe7PUrVZ7viyojUEskdOfeNCISwAFD5CkIGnLAdn6J9kqhAkLaDOR769cq1TRtZh7Kej23ROfF/P+Xpk1Wv4enUWOXs7rL9PXtEtrfBvO9YPuzQ+35a5jjC3dSEg6OysTrhtnn9C3mzpZdH2EuhdLdjCDFkZaAJLABIADJgGTAA6BwlAAAnjHQAEoAAAFAABMAaYuOAAAcAEuN5SXFhIdiG077VwSd5xSN2y80hm9Ku3ntZ7Of+R3Wwt5z13I4CjQKet1fvucLbXlCGN73b2b4xjcaAZWE1jgJe8v4mtGwKJAsj9m/j/AdgaMhkR0T/x8m+Z+z5E7gtgGLCu47ZzsW/4VsJYAqgyOAhWW8lVHdGAQy9RQJagSaq131qN4POE65zZaf16TshjJTlYzNnVsyRGaRn2rNrivsgIvP6T0Z8W7GUQX6DSpC3EALAAayXYfXdZn32XmE7l6gAFQkOqqBO4AEgFKwAFgACWmIkNiIADgATA3kJcWIixWysHn0yC8LbdBl+LXq3n7OiTP92lALNIJEAjg8v7NWWkeoTfowxcBZqlkafi/x6cbK2IhSfBEgFJHF5vxZC1Zcjerm/Ban6RzxjV4grm4y/XbL/i88aXcSKwfOfwP33YNzNeqcXrw8mqlJKNNtbvJTEjOlEFizmxWbLnKVtmF1JaOgp1Ord2mOzoGuq+yDHU+T4utoBpWNBMnVSh98TNm7vABuXTxrbcNM9Fpy4dQAAHm8dn8MANaKmwAAAS+m4cVViyyAAAAqAAXB0CgAA4BKFetbMHB3SykNKKOmOjMkvEyawa1n+jSjCdu+BZhE/+AgczExFlGGUt6N1sgPIhjWk6ykaH0zIDJikeEpc56kdmdDxTukK+MFx80SGDIDN4RgGEhOLM3kiPDKTEiKAVCM0tVQsASqCVQkAFAoACIAFAqAIguCIAAAJAACIAAWAuABUAA4AEanu6KdiwLNPBNpsmEgIwjupFN6YtvWOpQ3WcIKCT6zEQPgjpRiB8CNJRP5hrjS7a8PV5M876ngMYwClCZgxK5wu/2Fu04VLNtxFZ+YoY9Lkz2vje9L6HgBDz228/Z3+TEA+oco2j++LGikD2j7WV43XVZYyrDsr3vCj95lER/0JP8Dedzqtt4UqYuKwwfnDXo/aAr8kfrKJJ5AVCgAOphUkc/gwLKGfbM0MIcYIZ1sUL3vEGTgCmamF0bO8jrQxoki2OHvtXhxvbuFMpk7SqCY6lDWL2dGOF1WOtJqDBgFAml5rVUbmNtVq2YutCo713QN0YCcTgBOJ/e1DZkWI21SZwVR1Vr1OdSLPd059m9c9b1WgHwBfVZvZCLda9Ie1JI+7fP36oizBKFxYQOelkqXeIL8auu/sBIEkcbaGRxcuKwYMQFhQReCgJxbP9I8g6QFuVt116t3WDf7rS0ESBAq5ydrP4UbMdVPBYzUHUZExlH+hsgiZc1D17ehPAG760ktUkdfu9P9e/U3tUB4y/Fvzs1M+tHI8MudjZvOVm3Z1BY1n2sAqChkNYUrKkwpohHCAOmUJGbfMvCdx6K6ukMMYIkfdUbzM1dBXwcbxNuuxgIl8LkzU4ldiHbDpY7JIBv9YvWSiJ0LsqkOo0CXJsfs7vQOAE4961wpFikhGQxv4G7WzbWoNDGNFVNY3L2r/kGmoUqVhYYD438r8r8zjJqvfWanRgwP7Xy1NGqZjvtW0qqG8oS2XUWTKco8D82y7rXZUeLLraRc0DSRUWVt2wrpJatywSoat6LUkZH8FnZ1UYGpz18bFFKK+9fCjrTlQIUJZGsaDt3vFq1MsslHaMlfI/gQAqrhYL/pYSgZY+SmjEwy+n8PPbCxeHJWOZAAKyzM7naKqTHlBI1D+3AA8v2I+Y+bIbb7TsMDtIbB8AZeXs4Mmrt6sjomkjPgleaK8meVsKYjEABwAE0V5B2JjJgSoMQkIwlWcy2gGgUUiDCg8W/cAAAAOz4Dqpvet3K2S7pTLZSR0KKD8041ap6jFcQhL5cPhpGu621OYbwfKNYA9TIsYPwKSMN4JyytPgA7QDiukb4fEPgskLXo7KJ+9nqBjoZ9VdI64DNgfnUeZo+SCnjqRn1iFL5+X+NG35/ulouavk0TqNrfHfCmax3PvbxwHtL9t2LbqqH058Al4m4zp32ZpTvZ9THhP/enUx0j9tMJLmmlfpodX8ZdB1cS7LAAKPtYxO+7Yu7b2V39Ue277g5AABwATif3gy0ZU3cYolZ0X1p2vTe5mS4vnWcPO8GA0gjxI/p3cIcfP4/14ZtTQsJ4MYuk+ji2iPNMLdujBgDn6dRwAQfJgekHhYaQeuZmXseDgKifncCKZ5wajrr8lDHRNYGE5tE9EA0P/m1zWnwGvoCGEV99Tb3h6PgUL+KHUtQY47Mzj2BN80W2NM+oo7lTr5+yEmEs+U4+pWtLx4UZ0ZkZnkJYBbybq7r0q7+FaNMRmN6zjOPDuyduFbs+3CshvoMhIXEGwI6OLmgACXzQ1RILhYNIAcBNveuUEQ7FNo7Q0zu80TE0cYZfdjqfH5r6JPn/cDioUrTBYZ6D8tbUWdTVMf68kUn9H0nCZ5r/6vef9ipgqyI1GttyIqoDInJGEJpZ1FpJ4kCOdRfK0ds7hSkLvK2MURRy0maUYblgPLURSJFhbCEmy1cGWhSlUCZFQTw4FXNKFok2t569W9UqPiOBOZEIsrABoZI5haDzLjaWK3VE80VBrSm77k0tmWrQxIdO51m54PvX+q3XOxgAIgG648nRsPNRGyN9ALYwBPQHWZwUACoABEAE+VLpQABiBcAA4ABLjetlJRSjFqsBdcssFnULm2xqrwSSV/LSgFm2OABbIGQjm48s6e/1c6mZSaipSYSqMjr10SRIL7TesGPkn2WNWhBIAWZi4GAQT/a3o1JTQQ6CHGAQEIJTMigwR5tYUV/VUGCVm1wo69adz8LoGBeV2wWtbuR7kFNeNT7vAqpteoQqqSurJxe4vznF7TS/NHTaM4fECP7pqJtGsEgqCZJgl3kaktUFygABICk5uSJECoAsUAAiACgAMIAA4ABMDeskSSIoGD2PTUYOZNaIbKJWinA/yDiqYmNo7KipmF3xokm9jq0Y6HJv8QAjwFxokyTAsDVRMiW8ifva24tMMFRu7TazadxFfk153HEnPOAY1aEI9tAIRE67qpY3XLPXZQT5ZP7bATC6XK2YPd3tp8WDdVVhGWyrVwHkyn6AARxuZR2YsAGcKwxKcEUalPm+yY/7LZTbJIYBqd3exl5eQTHZEJ7Evk7v4+3VsCtYa58PXy9du15xXq1QYcMSsgGEAAbYgAW/X9GSkHDOCzx9ABIAAcBLDetEORIiYQsO0QMromAyyxgXYWyv/UMmI+UJkafI/wMbtoZmjua0wY7jily+V6u3vpjOCtvhaWultY8sCVUlsbvGqaOTe8dXtgpX9tp8fGuA6sqTJLGvVmx6/cL1+kRzzGQ8ckjxzxmDtMZj+UaAYqfcPkH2TiHCcNogEGisY0H5qd/44AOGRrRkSeOxHtsh6BIAQGGD812TGVtir9ILfBSOkgypW938b29DyVFP465vz7JhjLcpVNWz17PxqpXgmwGW3wpphKw3rzgpQLTAAB8CgC4AbQABwEsN63tEXny0W5HlKt30yUtzLLH1ndJi/+4YDikUEkfVuQHVZyI9kejf/0IeHNEXrHV7NotGddy0WAAzUqahysaO7h16GAK9P3807090hsGCp5NSm9N3aN7Djb5B6+Omb0VTYlYfKEouSZwFXv59JKjeza7ubypBAFYbNnec9dOjR/FfKRc84aJLDKBAgRlfpvmeGjlazLRiDAmFglACk1jwgLACMwLBGmPwmiXONa/ZMAABUAAC4AQsAAJgmAAcAEuN62tJBsEWGzbREJC+Wk5bqk8luDxpzfX/5hbOHSgesrp2alFMgdpBs03hrpKXNzs1uRZaGQKMOGAFWFZEgjmZAvq6/BjW69ke6cWERUmB664Viwda1jCqEcCFsWMnvxmaJOvwLBBOHwR7LpG8d1Eb3vGpHqfRSZHM1Z2g2fjADGC36hGAOri7wntvDaXWAM8+SK598TkhgY31IuEodHnkgCY+cJgDMbRtg+MbYdO2+f22nKIXb8vtv36X0f0uD9is6QUgATA5ldEPPZSQvP76WtNAAABMAcBJDetirQsCQjBNh9nWRJCIY8u5Y73V2XIwh5/+wciBIKbp/3ZyDLmUi4LQ2Dfhixj3eikMayc17dMme7o0XfZsvv9uh3dlBit07u715DusAqnimcbscjnOm2IlGHuRc5xyVTkkWUIWVuo6UUV8hy7wYJzOI3AcVR9T8F+enADlT8Wute3mRbXU1sr2gbTbYCskfu9KcrCutoOv2VRINHW0pceqQAAAzw3WXscufsaglG0KVdlbH92aMOrl7aeD22G+0mXtEL5ePmZvC0sG1Tb5cIW4qakGvqatt/E+N5cIM+MACIA4AEoNy1MlDiJiIUyiQAiEdAW3feShTWtwMvQODHBxoCRBKy6cbNGUr+9fsROLKKcRP6tphfz/LyAo0shsMdpCudmuYTM6aSxjhyh/VdK4JnhFkXaK4rGlBeUK+TECZY1wnmffJJz36ruz7vJi89m4eUlYhgGo6cZqL9kID4nCbnMuvQ2Om3nHZO/S69++msNEllBl1zjs04QWs9RV0sxZxVBLUYiYAFEuu2L8G10rL0UNoGbj6LDdZo9K99/GW7A5fx+EHmgAwI+WLe2L2ng8n21sloxhiyTjg9eIMsWUBwBIDchbLRqhFRmah1iEpCzDN5Wmt11dVZKlixJ5YodLFpZbgxa4L5nAi6aczVc5OJqwEG68nEvzaOdk3QAnZlISOIA5UsU+daiX2+JNmdFZYMvPg4i1weP+i5PxIr8VoQmnyFgv4LR3nct1NonvRWpOVJklZ76IVEtm9YV+JPEC4fBazSJl9f0znOcYxlUHohL/KmR4sKpWpKEAB7GMJ+6OTxb+W8xMB/CArXPzARrFIYgyk8YuAMd2WEQAAALnAEYNyDodjo0WApkJ7bUWEdtJ3Yi4Fw0oBZton9Clm10mpvJWxaOVPKkqpPdK2hd9jJ2rkvt5h5kGCwVpzdnKtWR8Ue9brdlkKJs2IInw1yidsBcgfhJgim2LeUYCXtsd8Cdtx74KjoPUynMI6xy3Lv8r2Pxa/qlbAUzq6JgtIYlRUZRBl1gKMSkbFnQAGkQTESIXAA1AAAizxAAGISOAQg3GQjxuNrNYhLLBO1hQgNoaUAs0n+IAdevzTMzMzIWGD1YmnBTQ1TuCgtkWyuKhoaaWQhUqtJnKS3c8qsv4JkqgzOwWbFRFmEzEcFREvVYAVgsiEkQEhcCsRhKciXcE4CxIBRcEAAAgAAAwAAAnM4A7jcgKaGYbMgBBBMxdBhUUUHNGhsDi892RQ2VJY8aylaJCPW6r7xyW0KrS1yn6Hfrv1Vwt1MjF8Nnoa6KfYJX/FpryrP45dzW/WRk12q5U7x+6N10cnW0EoyAF7cAJyOoUJidAGSV/UwHPF8Zl5JLRnMuTtjcpKiipHgkX3AyAEkABI0DOJDgAO43C+IWmFjpyZ1tggXkjMICs4wOe+h/4dhyZneZv3L4g0P5mz/Deeb4A+DAD3PmdhyZvfQgaH2/eEAD4+PjMAAXwb3h+Hfcvh33UPclOj4+DP+EZcDyRQJeJUAAU/iP4gVFADxFwUwgywAmyHmgPJEAAkAAwgkAfwDEeaAYWL+McnAAyDGDohAIkG8H8AKYQiDyATA4AMggBwDIIAcAyCAHAMggBwDIIAcAyCAHAMggBwDIIAcAyCAHAMggBwDIIAcAyCAHAMggBwDIIAcAyCAHAMggBwAABDNtb292AAAAbG12aGQAAAAAAAAAAAAAAAAAAF3AAAE7AAABAAABAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAADXXRyYWsAAABcdGtoZAAAAAMAAAAAAAAAAAAAAAEAAAAAAAE7AAAAAAAAAAAAAAAAAQEAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAACRlZHRzAAAAHGVsc3QAAAAAAAAAAQABOwAAAAQAAAEAAAAAAtVtZGlhAAAAIG1kaGQAAAAAAAAAAAAAAAAAAF3AAAFAAFXEAAAAAAAtaGRscgAAAAAAAAAAc291bgAAAAAAAAAAAAAAAFNvdW5kSGFuZGxlcgAAAAKAbWluZgAAABBzbWhkAAAAAAAAAAAAAAAkZGluZgAAABxkcmVmAAAAAAAAAAEAAAAMdXJsIAAAAAEAAAJEc3RibAAAAGpzdHNkAAAAAAAAAAEAAABabXA0YQAAAAAAAAABAAAAAAAAAAAAAQAQAAAAAF3AAAAAAAA2ZXNkcwAAAAADgICAJQABAASAgIAXQBUAAAAAAJxAAAB08AWAgIAFEwhW5QAGgICAAQIAAAAYc3R0cwAAAAAAAAABAAAAUAAABAAAAAAcc3RzYwAAAAAAAAABAAAAAQAAAFAAAAABAAABVHN0c3oAAAAAAAAAAAAAAFAAAAAVAAAAjQAAAFgAAABfAAAAfQAAANgAAAEWAAABAwAAAREAAAD/AAAA0QAAALkAAADZAAAA9QAAAMMAAADOAAAA2wAAAJQAAADgAAAAlgAAAagAAAE5AAAA0wAAAMwAAADPAAAAogAAAHoAAAEhAAAA9QAAAOIAAACiAAAArQAAAMkAAACiAAABXgAAAM0AAADJAAAArQAAAK4AAACmAAAA0QAAAMgAAADaAAAA1wAAAIYAAAD3AAAA/gAAAOQAAADdAAAA1AAAAN4AAAC9AAAA1QAAANoAAADAAAAA2QAAAOYAAADfAAAAvwAAAJ4AAABxAAAAiAAAAIMAAAATAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAABRzdGNvAAAAAAAAAAEAAAAsAAAAGnNncGQBAAAAcm9sbAAAAAIAAAAB//8AAAAcc2JncAAAAAByb2xsAAAAAQAAAFAAAAABAAAAYnVkdGEAAABabWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAtaWxzdAAAACWpdG9vAAAAHWRhdGEAAAABAAAAAExhdmY2My4xNi4xMDA=",
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,AAAAHGZ0eXBNNEEgAAACAE00QSBpc29taXNvMgAAAAhmcmVlAAAzp21kYXTeAgBMYXZjNjMuMjQuMTAwAAAAQA4AejEDlmUlQE1EJy8eT1u4J6m+QZoSHEuZkOecnIbWgTg1ZfkEGsJtzRPhXHSfD9WTwtAnYyZPY8DJ8A1BPBDIRcEQyeVIYWT9hJjUThwZ+nEMfnSGXwRCZJIXs8Q2+/IbLMEMXhyGOxBGWInOoE6OKJ7nlRPo3PCfAiENVxchxrghDTYWZYMnKIS5RCDHIYDMEM3h6IjZDCTXLJ2bxOokgBMouJx2Z0skNZwwhxbgpDQXCEucQoyiDQ/3CBmkICiBYpDGb0hyXm5DlnCCGYn8AQI3B+8WcdilOC1OMjPPySzcvFcb1ljNe0qffTaUcyjQkzVSj80ThJwFPuS0BISIqCzQFwIBmCxn0ApAAJAJgQAAPiBwAASAQJRAFwADOABACwAAAFDgAQY3iYPyNnSAYLEGZxkVWRJFUH8ifb2G+fgk/7r2or4pLJvubV6lzPcrubgfNWj5g/oBcIEQEgoAEhMAEwEAACSYUADoABcAAAEZQAAAAJgABQRAAHABHjeYaYGiy1hRid3RoAIQkNJ/LSjNHPJZmLkEEcd1neFynCaxlX+2gHAdDjHTiP7fefqH4/l4fdP/yGl4w8O+0d4AAA/R8aX9JAPjwHiKa0M91aEnav3qr9a81NNIAiF4xtCmCOvkTrBcqEVVzjG4A0hQACQA2gAgC4SiEjUAABUAAPCygAoBMAAcARo3gCz4JY4IxkIKlDr8x05GVXHCd5RmqguoWon+WlGLIAACzFl4ADtao5Ods9sriUNEG433MIFYLYeXIWLO2YRaqb92xWd3XjVI4rio0BndDdV+ieCa8gkLV4hbGKWRkj7H+3PdXpdtcWlWaFsN9OnOBZ7vu9cNIyyGo2fLKqmkoIkOBSw5BbNnITUzUcgCLwyredZhWQaL6CGpDQgDdOFjIWfHNvQau62PnOJbVwhUKFrRGnML/GzNPnWAVQVbUWPVDnjaYXUWisqgb0lixd5MFPp48wMvM23rPL1glFdnGBQgAM1AIACgAFBORsRCAADgASQ3gC0IgxEQIiB4Erv25vAyrWYmOF0A/yI4pXKiz30yjI5wgwNAisSZWHiUkjSJzUOuMa1mVdEmpbZJSQTn1uUeomU4sShmeONPQ3E6MPimTpIlMHUDKSoOeUGKcdBd6LZ2BWl2ZPl93d7m42ZQwT7qYlm8S9vqaCReWUd+QQTAAgew1KLdwS3p7KSeoiQjoWs6eSOdfs2aF+ahA4J0tC969uS++rITa+LmtJiKIlnxd3AAQTSDky34sl44whKkViXIMV/ntGfg2N0auaVivruh7uDeP7HERMcQBBcGVWMWoTkPd6jx3VRoxbAy8tgRiqo7vUyzsZiy1JXEcgp88zomS1K8Bt0s7rDNrhTMdSLGtMjX4BiiAHzzzqptoq3sz8Kf9k9Xw8BKwRAAcAEkV63QaxMOAsYhME2EvkaB7tpeq/NtMqVeOCrXjg/3DsaFRVa4v8PlcH6cmAZM6SalE0mJmLj8X2f7Xzfmue2LKH1D6h+c/Wf0P4n8T7h9k+Y/SegRYEGN+WusnJYGb1SSzd6/vL15M7lRlHXS2UecMu9Ju7VkeIhTG35Ds4FlBIjrsH7yJgERHu6oPXkG2SIw0a/2BEKKequ3LKJAO1Yu6p0uhLlV1RPI9TBFW+4YeGujm9DAkn8oNTUsttUmgiiR1Y4V+Yg1jL0VdJCWvz9zG6lg0Ava3AJcFBkwQSph16t/v159Xj1ALoAzRhZPYQQkAcoSrvdbDpdTs+Dg5vDCUcLDsh1WrAvLrhzWaIgAA4ABQJ/e5CaCSJkFeaHVecxe/hbOzSmcWzjoA0AIsEYhEhltm4nst7KS7G1ZBry1j27/11BHHl/PWyotSGZQ7RXh5O0e5qDEisPW8sCDifbnJSrKKA4zOxpopixAGkQ19yEkwhIom9QAhIbZJCJnFArSaKt6y0nc8zv905lqnmNMlQCbQnoKpCr8aLC2SV3QhrxbpfaMmgsvHGovTuXd1IeA9lLORkbvzb+zENmZkxePtYMvLTb1Yqoq1fJ16OcW65ePJfNnkft9gScLiadDgBLKZifg4LzAJBqpWHg6rh4HLxtlqK59Jx1T+gkVq7ih+G5Z6rE5GMABARAABY4BKveId3YqEFjvebFmHN3jOOmPHG1cUZxbTev/0/p/D/uPRPuKlOxTfMWWjwwwwyKOKY5SQnTQFZhGGjPrO7J6WkyItAkzx94+n/+PEYqhA4KZEEs3KzMoBUKdQ6o+H6t4y7ixaDL4PYXyHzvT3M/+XiMe17v/6/rfzjvnhj+e0qVCdHDUFcnalE89NWyrGMMHuZbbIenGYIMYqYtUqz8WkmQ1H5L7qPeugEExGwAMG6mD0OO1D3gZEYkGedJ1fdeoVhKRSIZNHl9dzOzABi2GXyfxj9Mr3wy7d+GiqSdcfo81AGAAAAAD6LqxjW4AqRBTMFgABwEuN4iWl2IVgkNAiw8Z6ihpTdmAXnQGfWON3/n+3b/qPZ1NRmlmk+OOOOOna6+eRhwEEQKkl/ZtnCFYYdV8/9HRyszw6jx/Q4grDj9bjAud3Y9byYF8vjfy82ro43GX5RMvO5ySk7veCoXSDAprvYP5bHGa9QuTToQCvN/gdknIgMXA8YZlgp8B+kgry2ZAC/iyZS7qEjxMMwAAGPGIouFkalQAA0AAAEgJASOoERSIxAuAAOABMjeIdqZaIF5tQyUgQURa2xnGtRmRj/Is9HWF0w0ma1jOUmMVAgOLPTu6nexq68ctFEogb5HEapK4mZzMRHtwGYkQCtrGUzM6Vt+eDGyit+Oje6Br6QYQIFaP0MecKpu+IVUQwAA+4qMa/ypc4gwza4eX0/iW/ee6g7sbb87+Ir0UkoFQAFzqAARSAmJBIMUQAAUAADv3/gYgAsKgFwBSYABwAS43kJdGWYRWx+YheKcRo2puV0rGu+HVuQp/kEhxTiTk/aaaYlpMmTJm9z5/FcLJMeMGZWB5Jza2jByxUN9/B/gt6pxjAFF3H9j34xrhEwjnyn+T9yfp40DDZv3/8Ho6aIEBq+RM+Rp0vopZXsMU7ez+fopQICq3KACBrL49StBQd9mEztYAPn2b1AXjLKrTsBIM0uJYIQFyQ9LK1NgxPi9BAqqRKQGIKoZbYZIKrM++90ErPwy+3uKusbAAn8p5wBIEQCYBOAFQAADbYcgniV56fcq1FWCGHfo/uZEbOh90XegqWAAOASI3kHbKQyEGwRY79C39ePLBiAl5qtozp1x4VoP+oBNJWlRxaDrbVCyigHMYI+A0oQ1Q9s/qeZ4qqlGmIRvbPyvgsaCAeg8bRp30EFAQALfMpaNkEQk/F8e6rOWJUeAbNzZDKv88GSImkpit2S0HYHcQI3NMMHIFIUd3c1IWJ3c5YWh3e27by12izNvkSUKnK3UR0pemqnwO7QjDL1Ys8nJJEc0B4T+fo9U8OwUu5NcwAy4AFQRVlAAxMeSiyTxVBEAAMEwgkAAEBYBYxN1TIV6BAABwASw3kHclYghYPdfD0wJeaUWvmzLJqR3Z8O/9gro18HN/m9AqgVGMUebJIhP/DkhULLS0dk4XbdJta2vFFFEsFTTp14hcA+a5Rhb/mt+eodrn+LjlSYmJSampfNv/zx3uoX88Kqkc+3FZoa7cCS8YA1jAF4xeYXXP6e2OGtRr+HbVULxhsLxIM3IN5x5gvMjsOBM/xb/1rO4UcOP8STQ1+DCAA0QEzf1u/jcSAAAqAAnMAAAAFVgBQygXGQBcAAcBJDeYluaChNg/JFDZE/j8cU4y4cpTR9equb4P5HFEErxkXd9kED6wcAAOlSRlbqSAUVgJYYF4M6d7h74yuTzr7JZC4dC7XRhWafv8fGRlFtjdrYnvifslj/Z0LVj2/Tx4ERAcLc0ubySsJjBqNRgEDDS1KznWz5HnYAkBCUc1qa1XAp6auy3O7s5fDTu+KXqqWAsoREHczkYlkjPcJT52V9XfPJOmrqemQ19nLETeil7CVcugdy3WauMAAcFQ1teMtL57tv7htFNW20XmK0GFnqc9wy64vxXpJAAAAIAFQAAsdtAv1ZemIAAcASg3kHcWESUGLW4ZZjHcQjNL4Yza0dTe0I/2aUAs0gAHgTxD1Bv5G+1e6kSA8FVRjo6ygdynTsJaVUZTRAvpX7b/R65fpgxZ0tRyj+l8NfsWPLlyqXAvgsfA62fx02szqbHFCdObRm6AxeQB/sL4ZK40wko+8zYAaO3Y+8199qxo5KtEzj6hh4ejB0XPAG1fxVycPiVWjHMfn8IaKf/i3giFXkfMltiJf6uI1gja4hUZMuyLK9Oy2fNL+0zHSwDWDUBMAhESmAWyr4iAIkgABwEmN6FstCDUxIxSdxIR0btRsCwSPLSjNyWxZm1nc8YlGnPEwC658wpcLbY1uVqte3sMiiG3/x2yqKqoWz8Z9+/ejWKd+3TJda5UaMQkjZ6/kBme+Pvh9lU//IUfZUQK3BW6dlQQ7cIa27HxW04KSPXdAB8POSFwPz1aQARAERckF0wAIJErgAiBNIAAAFQgLICAP8AADgEqN6xxFjIZgkMTIIRkxojwtRA31QwOY0osx9NKNpk8lm00sEJsKOb2+N7WjVXY1nd9bxr+Ws8Luj0KppMyJNGaiQUpqqnDC5yNTikpImDdd1rjrJyirHua3zWqHXB7qqUNicUdycwcL/A6HPHG7+VwWm6vcSsl6Gw7FVwv2JtFcdpdApsVLLOOcfFaaJ6VdSoLIIy3aIeb8ea9xZnx/5NuLtQnHtKePw/KgMPmhApjjjxE6vJssb8mlC3Fml5gx+50rqHZLe1Ssu+kMOjN7palQClmnjEa0wd4H0Ieyqoqy60C8byWqFvVfHgiJRfsAPWCAAA4ASpXoOkTMRRY0sNBD47CGGDJrt1sujX8tKMu38FmVrwWUxMeUoks1J9G0Lqpf0O8qwYNayCO59nZnXqNayaNMXHFRQkjr4xBViX/lEdvtsAyAVqGcS2WWDTXeQFTxg+Y/+0XI+hnhRJdT3OopG/DLMAfh/TP2RYK3AC4TN4IpcNIAI0mAVAAEAAAlgABcAAQAAHAAQie7vtoBvqCxMslNyLZYgWIEyuRyRjHz0eTO0quHgdc2dVuhU7CCzfKbhyl986X29/UzRA1Omv7GRXF935r7+9A/IOL7xszE2z/nkal5TJ5+zhfmRpv2HEWKgZjjKdaWnt0mtOJY8q8wRFZd1Fv+IJUTyy5A7xxdfxvDfv8AktADGmzuCn4BRzufyan7PV53x8pHrY3HSk3MD27rYjXrWemClZp6Vwy53arJYbFjr8hA8HklCl778vVHM8w1zPKqiaWSjNB6nir+Z5W8zf0TCD/RmYIOl3ZOuHUlX+ho31E5DNCQC09vpaO8aPrNFnDJvZ5NlLkcSkyuVgrcLkDkioZefwyW2zBdlS38XnWuWc5cFV0YBEyxCNZDrn57jARUaoHy18vo5wDSSwUpbI3qZ8laqz8vSdRGmdEpMteB6hlPe0F8Nb1hKEyBblqGieNBUbXYFhDJWg5MaAIsqv7jp9Iq25blpcT9MG1imgj03CTXvmR49eMa+4tfqNq+yUPZ8WgXx9FCC1puAg2Bem1pSpf34MBgYdLnAQ/4flOkn9ix1KfS+6cATD3roylGw0CI2CgSEY3BtuVM35lheZLprW8dV6ml/5/pvfQ/yDS2F0xjbOI4jYPS9oOI4a/UpY1VWypxPSf2/O4rWF+4u4dlLU9OpMxMTmYIPqz/Nt5bTjgkXL85c0YEkiJlmiw2eXS6bYqnp/c2eQ1+ueeZCo6T6sZkNlRBpemZmFwEAQGYsB4PFWQtJq7dwI8GUqd0gkFWRz9ieef+e+Hd35dhQDe5AG9zc4/99rIwsVM3nCzq1/PrDp65dPGyCnsOpqh8MOS24gaKgGDuT3n179ECkx62YAADqANv0wEwwzsJ0lCmUQqVLRiPKePJF0VCkLBltR3o3/rN+7gAn8lrnA0eY+wS34Y7yGsYXAPC05fbdhK+Nqfeu49W/ZxfQZcd+u49RQOWAAOATQ3kFaWURWKg1CZROsYUeH3azclZaYeJfUJc5Mveuv8hOOORxFYPq/5H0H1DvF68Y+8XLhfosvl+PpD6zSsokSjmxjd3SEw0zVE7sLkRTIjA1LPuAdnwZTObfZOcRkCRAZIYn4uSFAQhiAgZjBQSxFSS2V9SkASwFSA83guAAkIGRb2iyzNyKbHNxdedPt5NriPVANp0jjAA0AATxz6fHp8Sb2+/6BqhK/556wafzjvbn85/hqpzhc/rTT+X7AABn5V/L4tf4fLPT67X9OAAIgrfLACEAADgAEuN4h2lZoU1uTKKcvO/x2nfx9rare63q9C+jZ9/4fz/8jTnypkcL9vlp/vDwozuamIuYLcHxnHw4xWuur+jdpqLxPp9E3Dbr6Z65EU1rWwOv4/G4pFblj040XFI93Qtqb1GeWgTOdAU5VcEcM8P134dOomiVGYxtD0hZbFFOxbdsQO9oL03MdGBAzYOh6g5tXealQUvoGzPX+vqXqMnYdlX6OzYQGtGpVlWYgE8ZgHpnLlAALgAAG9+/OTVly/hq9ah0Hj26x0wAAOn4wACQOAATg3kJZ4OyCIwRgPnTRtcaBWG4GirtxrvF4v/DSgFm2QB0COfWK1+tgAi4dGySuqK+NfttnfeEkCfe4/J0IjueGQXEqmjiUUBOZbbHUNrPQNO6S90EBo3a9CMs6oNN0jgKEcPTMZsnZPA16sSfhmGhuxq1kItDOvHTxF30U7bp7d/j/Y1UGUN8BaGfth5ZgRBRiAeQlESAeUpcAMDVjY+qfaKOQUAUgJAAl/AKZfO6w66peT4Ty4wAH9MzbFn+cNYAA4ASRXoMyCYNTeDfPROg7CHClBpFFZdfy0owhAAAWYUQ8AEEmEEzpNTR9nNXFHdx3OIEDYosWHc+Xny/Hj8DMPj4+Pj4P8GB/j4tA9/fIab40J3ELgWBQJARRJgmAJ2AEgAJhMAAqACwEwANIAAAFEgAgAAMhQFwABwAEan9GQ/JB8TD1WbEjLRfTLzVK6+RqENYei5owD0bMmcS/HUFki7H0SAsIdyPGiXP/066f9CHdJUARJQChvBcKgAuAAmACQABAABMblqyncuM/zNCMU9UYBIpcRLEk0qgC4ATD+QvK0WUHx0v8fPMvthXQfODTmRZ4hqQWlqz4Pq+Pbtyws8c86rp4y6kBV7OijEKqjA+23sv27y+ILnAEun7ojZGKutUQu7FWkq7wZodzbrWbXwI2i9hdgScaFHd1pcmEpyqTwFB5e2rNQU7zTSD6YkNqTfClkAKzxgwJwYAvxywv8OMAQvxrQbQNWIQUgUU4Ke86x72gj2uOcPkD6/OVcUFWxLe8sV+UtXhiOFBAEgo9oTjskvzJR8UFwjv/mXpWD+Ic/U+vvTDOcMt9W7wTtzoiPexuKJ75NkFf/s0wHGdXuecrp8MeVERmtd/quCLFBOKFNwutTiSmsKNbhHMQnuZIBpwE9lIH4VEcGWfV6tf597qvnKlYXaZ0BZJiKWbUsaHaaCB8QE9+aPOWe8t2HA3TNkriVj/l9BfVbot42CO9hqFlv2LFP6FPD9XMJlk5jBY6EicWIWvDQY461Gc6bQjp1vaE2XAcBNPeIlwYSnQotY13QDu9Z2Q1Li87mjTy7WSv9xTTmdFYYjK673cR4YYYZM5rawEm41MoBkzUmd3k38dk/DpaIwZCdkr+NGC8sBUKVK7fGe4JjkP/Z0d3w7uFFb3Iru1yvVgx3cKEKzHu6bithn6udbvWtXj+V3Q+AXE2nUmIe+mgZG7w70jynip72wu57NtAQzUxRuPNLzqeTY2eL+H86eZeTaAtLBl8V2MqzKY+BKez9BEAAAIAC5/BTCA8wDSHpkoqsq0ClCdL4orVJAADgATI3mLbWKghszTn09jtAvMeRdL3tqvY87bnTuv8NKNIQAAFgXugpEqR0Y/lfl9tm92DmjskyXPX3rUzSgHKLMGHsH7b+tpB1ISiygLRMWYvpT969SQk9Pmmx1+BCyAxYC/Ltp6p8htFPgV8nt8Qv1qTttywUxucX8PFiyk0q5JeKGjKeTwnfnyyfw9xiXZKFU5QAe0ALAA2iQAB/QHcAFwAAACICgBAAAQeEAA4BJjeYttYqnGKvUclqkNjijE0UR58cdPGn/P9nP+WlALMWAhwu1aVVQNdd8d6VPganNeaCeIYqAjY7D9vw/C1BYOGjmjMChiHymtHtbPmGFGMx5I5Huf/Z4u6kNKm/zxlynBVURi3L5aAOut7kFX6/bHzKF1PZeQVm3zrGwKvlQCggp6YAybCwFwBRcff/AAD1BvAGft9f6f0gSfKJiwfP7h8ogUZQAAAz8ApcKwANqwG3MEUQADgBODeQtvcioF7g7YOU1jzh4cDfseNKaT7+jy9P/kUdSgpc05vRyEBevl6U6Ax4YZFIn4j4qQiwAs00VnA/PsBJeoxYgzI0oVFF/kPxUfDol6IYcv0n8PIysYYYX/n7rrsIhEGvl9Wp3axfVn5yi0jXRvIFNZ+P3dvKa2F759tZgGuG/ZeMktP5eKGZnw49F2nh0WHjwQXX8NQy+hL4/2zDSAAWABfL/DIGIMX8f2H3+7aAB84AH+Kf0gADgNukSjah8HXZwaZbPABAAAcBMFet7MGiMA7cX3Ws8vWh1s5eShxtnT1r/9WlGUiOCzCGAf4YxbdCuUWnXYX4ZgaiMaVgLXAOUqsSVFEfzPv1XDqC8VEOiHHFm37b7DnBAAAyFh2y9ehmvQACvCRkCtwBm3f//kXE0FHfu8mcOpObRD4CAhhLQFssAlgHDhc3RrgxwiggvrC6bV2W3gAOsBkYQAEwIgAkACW5MVS5sWc/GGfxA18vbheH+gAAB5MJUXCYAEQBwAEon83Y+009YpWqmCqNfFsYuMhURsCfnXkw55Jmg/My+PPYX2PRXRG6KjpvWb2s9vr0bfJdblG5BSPdtHy6AEwABQACgAAsSAAAABAGfWkw8s443rBAW8Mx+v6u/DhMFcj+v6QgLh68vs4B8Q4DXmgHdqtTG6n2bqG+oSVNme4bc1ZBCEaRK8YPstYLgCFtqBzORTRXQJ7NuUfETEEcjhWNwCrz0U1Id3TU1nyfKVKTfc2c7k62M+eYXPVfjLlp6lULM26TuhjVKxCda62qBGpudB7O+4cA4AE0n95rNEqN2mkJkdPYMvmC/XnGWkXhoJMePxv5khp17XdA2ru0zxLAzzCAUTbOGlels5SiEQnMDQEbZP09K48meWPa8i+egyLsglj49vPsjsvKKzQWB98fObrXtL75CQV0X+8/HNRyt76lG9YRUdpi7WmlsbvfsbSDxYCnOAJgirYbOUyMrcEL+vnrivI+cspwzDd8cirT9Lks5WBqsnvQkNHBAgJgnXLkL2THVsLrxXQxQ83fDgLvJZsadZLRCQ6OYWUVihUA+38C2sHcmhrzn5BpHoUsTISAC1SnLip7hSpw7sxYeSS5iXWZwawUUJ2qcAE2963sNDMNXGZY+XtmZcCnHNuue6lS9W5l7Rg6/AEZs0aFK7adzD1ZqjBUdpZq8GxaHNS9QQJLj5P8FkFZSiiimiHDrXDQREAxCDw5zHVxpLyUbaYvy7lFMdvJq9eLIhicHXTl2uIATqtdf3fAUDPfjE3FXV93f3fV2QnWXDeWAzDE32jNE4ziOzUAAIMmk18PhmUazyzpMzO1RugCqajYKrYC9avV1MkG9yvWoAKk1obNajUNavTWdh173IFbbxrqIm4yekeoOTNCWAGNoOn59+J9PjeHSNxuJz0P3daA1MXEtybKIjU5G4bikegZ+ekY8ltkAAcBLDeYlioxKQwnVCDEI9GjZAvOIN4Vocmba5Ka+BxpYQgoSejf2s5FtRSSiGzKzRyp2pJVnHNeNEE9ZfFpp77Mv7W5ynUrvQo5w60aRXF2TONdomFTD+KvX/OuHRzXGwS0UgdADa0NNcNp0vKS9urLZpoQSMAiQSAYznN1BWoFoEZzlcyWUmi8DAVEgK5RJpQQKxLO2DONOib62DFdfX03130dWefZv6G28a67rcA9r3Vqc1Lx9W91Rk0DUfLB7j6wjS4fpBsxYo/qagoD7dYS8D3MxEdy2IAA4AEyV5Too/LswEYzXpqzC72G96c1OSlf9x4sJKp7u1EvbMXdn+yJThR++2CWgguVMmOe/2nI4I6EZujLQZGm2nwt1sa238tfTX3kCWpyC8N+z6/IRlgguMdgDTcc4XmJa8u2g80Z6DGbnHyZ9Uhv+Cm6wlsRODvfC3X3BpgZMWVm3W+sNXj7Nye/uOgRyPk+jYXRP71x/zbUAAFv+5O/DpcLYp4dbFo9K+5eidK2p4b7oL8cJskQ6UAAOAE+n93p93UTIyBEgTIFOiIYFISsOtAK0L/fDB+J3hlWbX7cD8TmIQ6/avbqxDO32KdPMfcfONpZrTjqwu0ImUEhy2jdFYvDRxf03DoV5cJpwCD+l9wtaBjGHL1eIeDAACcxgg5RkrF2fO2La19N5k7SnYvdP9/l5u7CcWIMeUNK7gkelcodX9zxn1pBi4UcWlh2mbxfnHP45j7mE9iAszwXtlFLHIEIhXmSKDOlnMe0h8vH7MUulFjIh6iICAcBOPeuzCQzEFodvF+Ta54HkFsMhl/E2n8/7f/TfP/IXiipUqy6YryLFncmGLPrdzf2LGFSS0Izd8460/z2KaIWVFlpiW39xpy9TrSlFEOKKabXCIMYDG6n7/qwv13YuIxi0thbhsSdSZFrbRVjb2uRG4SiaxMoumsZN/yrFIdgFOvASTmOa576lJpNmGJSQw0OZC1KARgBkS0Gg0XSnMsKlSxXhBtVo/rj+koKw1AER0AAvQWJQeb+fbYk84C4AABwBcAAAAbCSdlMARBYABAAAcABNDeubEQ8BQgsMKFnynsXWXeLzBMuPjXq+ob5/yFVAOAhi9hn523GkRCoRjfJEJCCC9ydx5mpGm4rc/T6swHBxwKc8ZuM8AgMCDjP0uyxz4xrm9uzbv+y+y2l24/30zlWUeXF4MVIavbcxbt14hkfncQPPu8YfbM+MYryuVlGcAtEdDcXgAkzgUIoreHCNScch+zti5tLhoLOccIp554gPmABIAAdf8VroM/SwoAAAFQRAAAAMAAASGMA1DAAAOABMjeukEIrCQgsDE7HhIpdpAG6i+H1339eJxfr/uES4cwxEwSV0/gDvjHAUiGLRdE/aNmQwwANcuChiGjIIUvGYad7Sw3i+LwdOCjNKajR3z3T89q1hfVt0777I7U4w/h0e57XOiy4JBFbwYleQmWoD0VJUg1bjJsc7vBP9nqvq3UfM0KckUpwvaubfoJONy0/wtBGGZhCgXidXwJCH/n+HreDyZkjorctGQPg70+JXhRdzbWoACwfNP86f0//5/z0ABEAAAEAL65jaBAAABYVAAoAXAAOAS43mJcWWbxm8XOzF4RFxxsnK3EuO/Jiv+7SgFm2SQF5q5aJ9GGdPY9L+TkM+fLZp0FPWiLrdSOiJjZFwm6Qe4cDpx+DMlaCzbGtPRm7FQtMWlS8g+9cy0tVDfWYFPVtQvHNPcrNV0Fh/GrF6au8nwwqSRHuF5JGRwgXgiBCMVfIBBBMgtyAUAQIrT6SgAsDDTtTyu1pwzorgARW1uptOFf/Zb9Vmjww3Fc+0ARFNau76fg7EsAc0Oo4+mVwfTcoANzpoAAahPs54SXFzRKZO2zt7F42EQUnYAVAqAWHABEAA4ABMFetcGYx4SeEWBW/Z3vTyWG3CQo02v/LSjCl4gBZhSABEmHaUqU6Clor9N/W/fQ5aVh1x5izFmpF5NaBy0lScnk2vE04JnOCzuT5U6gEACH7+bwZkAnc8cZmxmJ3P/mo4tJP+6wJXCwZYCGsGiCK1L0kirIGsTJAFqhYAFgXBkqUAAqAFgAAAElAmmRRABUBQAAyAADgASSfXVHgI5mvrIo3BofzGFXD+L3emb4yoVvSAysrOg4Y9jGL2VcWUzuMqmBcEwCUQ0UgBEJ/TG66fpJEC8LFVem2tW1DCStzXPe43cPn6+G7gTJvkAy+PdoGmvv6N6jtxsGzXCufRXV0ABrTeQZ4yFKyv1DcmN9gQxOZczVQ6eIRD4PbhCWCUjpQ1iNjHa8zBtohKIoUeym2eK3wQYg5G29xZ9HWb1I+SiqyRssv8IuLr6lpnaXJFQotgxxiRa5WGty4OUiBdRLTairr8CWbXg5zuZUzARhBI/D0n95ampParxKqs3Sx+elQ/ur3AscBPJ/ecbYqhdqKzQqxLpXU+b4sxrtqinFWICsN/73XzgieN0ntnqAa+3iyENuYROjympSeJyuhH1BQ4X/0P8EdAUvda8UQHSDZK+eT98ZlEKg0nFkzJfjF9MO0KSAghfA7TGOIYKchCAiatBYLAIgPL5AmQiazxOW0AaU/GgX6Gv82+qo6pOajoqDE6MTffGoJwhTWZN+ThYaLNUqjZuGpas3XmrJPjLFcscPfhKMt3AWhAqzCLIQ2A3KWovfpI59C37ycyMz3+kzpijgGTPaKAbGO/YyVbviTKdwITYL2Avh8cdQj1ZnpKrqxy6iqq8d18EhChjhnNUBwATj3iHaWmhRWh2RYhvoUbgpwUdN7Xjj+Qn3JFClutjkSj+Vwl2ulpYWGOfb+TcSzFTTU1devbh4Xd2EldtyVIAO5XWtqYq5HAENzR3d3YyUBrqACpI2R5FaL6Bpit728KcWSiH240X3ROVwyH4HRWDRJIPWLdov3CyE4gLh0dI6zUvOXNWzNZEz7piXP9Y4Hcg1Vn23TTbrsqrlp/mtsShSaKn1LbQVF0AKJAATCYAAAsntMX/S99l+vPdlzpr1FwVP3bwUz8AnLGAAcAS43rUmCKKG2FsXi0OGwHaYtqjILfgLIwGFiIPdK7WRQXnFgMSKccSXAMxaCMsGbq7g2lWc3cGOuUwKnL01j5icnlR32tYhXOsP4RWadDQp6SSoBQjPOF7S8+GeVrlLHH2h58xXAQ/FKHwGD4bmL9uoO7eGtZkqu7D/aU16E70mFSVdm9x4jk5q29nQto20kn+yziLqPl/iMxUlFKOid/v+P7c/l8Wp+KUtv9Go/p8vw+/7QRGkb+H/zb+HUT2eWkcT0f0R14A/qefM0/ePuFEEQADgBLjeQcIRRnRihEztyVwNWBjIY2ql9usKJI/dpQCzOQPAhkPE1jMay8M6nGWOQQnox9Pn6mcrEtJWI9tx7eAeW7EXFW5+/9x9w56E6s5Ml9NL/06T7TQJ04SdUdOGvNNxPa7knbtcYP/ouNyXzcA97C63sU9axYYAAYQ81fKShXT5sOAV6lkqNJYAZ8rbmMm3AFYnq7AwYRgSdJ2vZAEbBAB1NeMKuGM4y3cXS5iJS+fs7bYe3NrN6n5jfp/Y27/GM/3Nsafvrz6QUuSjl/DgCXxzeAS4teeB7iYABwAEyN5CWd2MdDioneCMdOPldnOmMXWdKjEQq3+WlGEEAACwPzsyEFE+iJrhz2vGGGFNKfxMj+wup0ycpx+p+L6OpnOS/v9OQYeB4nyNhhGGHI+BqzgIOB7+AUmgEk8NMADMD9uvdAoAAdd+VjiAOMWUYZEDUA9WPnm0yKVgUmQO/7K841omB6qKOTo9ymGv33/rI/e/FcLsLu7pTVUFUO+NZnXLNQioURWFsJcDHlRKZFeq2GvyZZVlD4Ax+eHzlZrh/j+BLUACIAWJv7fuP7Nt9vnaPls/XtksGf4iQsARAAHABKjeYlvZBnUIsRv5i4OM24xR0JvacK00ZiMn/5NKNIIh/lm2SAGmoSZYtMuQgqJ++1ouMPrCFLuUiSPQEzq5AdEHGMKRaK8vgh0DUA5g2Uejec4uqAsolJxQHMMeUBJJWJ04+GQgzGjFg+KCCCitTAgAOBslnjKIgzDoBkiavRfiwb1YcwKp1cFjs+39NgiM6mBfBnHaKdD4TAAoRIdAAlBJUAFABIAABIFQ8ASEFxUANhcAACoOAATA3oLcVScHSf1a+o9OnTFSL3fOS9NPV9d+3Zd4z/1GERjoyU8eDlEgsoVd4rLNVUmaGbVH4OPRTAFKAEQTZNFUFFZQJkKKI+SdfVUqU1CKvKd31bUCdVXlFFoFOEyEfPaRLN/LoApEcgCOjkAa7OQF617PViYVuo4f0tYAHPinHB9llBb0+MTX+rVK9PYpUbWtht0/6eAHZACIZ4jdxGrCQuTTxlXpfqydc0+yHIqAAM3Z9YOcXBzt11uSk6Xh2CTQ0gAASBMABwAEwN64QVGi1wfJ03nHGFZS125uCbcWTM6pk/yERwsdGMJAT10Hn+dgJ78cfbEqRPKfyf6fFJgVQSLE2Yp4x/YOTC6HQhkr7Z9k4ssieKscRvBwPk/gjInzbVYAMPNofdpQ/+f+8hJqSAAN8ckopD3Zgv4ebCvfNI2EUOlSWLaXT4j+f+Ph4eIRtu9lBTuHrEVOHL1jzu+eVf3ZuK/JiT0+vJ4Vd4sLgHQNmIzTAiAZuA1X/jHn/PB4f9tpFIAEgIhbBYc1cIqAmAKBYEQABwAEyN5B3GBoVhoIXGBrBzmGuJsktiK7v74t3Tjis/kEl95EPbLMKSa2xjx+CDXn6TOPW+AgvWAwV0Qz1OWwbQ5K919BpiKZb+z9Mea+rLXlnym3N59Z/IO3Yk9Yh/E/cf9+bu9P7f0vreHcwWvdv7Ort22CZ4rsssyFvOaYhkWc3AdaI7jT5vgCJ/GzNSnAQszW3ytfXMMl+WXasWNAUCBJmMz7DduVpmKafJHECsPn+Hv0eWsI0tAoKgiAoA1qflHREAAIaM6desbJRCCqGb9WZcAACwXEgAAIlYBBEAAcBMDeuzHQguYyd9BttQ0LjDSFrNq09uf8hCKBZih1JvNKxJhj+66CCfRJjR0/GE9OpeMwbg51+/RZ1NSSNNd8/elNrTsKcX/OUhar+R6p3DIv/P1bLfar9nvcf8fjyjYqLc9PzHNHGhS9XlRzLuW+wpmGp7r6jG17VuBOohdJEoGXffWGtZO+yvM8JN43zaTXqXaad3BXtG6Eqndr9VLXPhdX5I6EgKIJzJ2X0dZV/O9hSpUcBqDzV1fwkEAEYFyXmpH/EMVbJzAZR4poAAALgAJjgAGKK3hIgADgBNDeIV1Y4xAIdsYRONqXl2s1ByjpP5FaDIBKDTxSEEGUKIHeRY5TBrz6rGowxihhlNqopjKRNGdRHkSBybo9Is4FVCpB399U/FSE427N9l/1KmFH7nifa/8fRHL0Ontjc/rcerixlyj1fzWd97sgAqkaAqrlIbKr0YCd9Vs3k1SbfGubucTO5kUysBcLMJdVHlz6pQ2fpHVflCQvQwU3xvPwN2VT9/F7UO62vSgtwbaQ+QTBU9kQFKRSogU1/WfHKMuKHTuLgWAmbRmJm0lmAAAAN5JIAAcABOjeucFYxmFbRYY2URvvU6QyRddO1i0f5AFFDhDiZkt1mOXOJ+b4KUjGKYt9shhTS8jP9eMCRg9qiTqPiKf5a8VNm4Em1sgn/W7dSPT+55611rFnYNPoX3AOaj/bupxnBskmjrNYd8BsD0K0zFZRezA9KMjvfjNignMbIw021yPNf3i4izeSvDpsFrgGFXzAJ43U7OmwxZdnEJfFuW74I/uesuW4KQSxi4Aw97hNtwv+0/t9JrdPMz7gYAYY0rhYfCVMUciJjUFAEgAAuHErEsAAcASw3rJDWQiRazCQBTaaF2ZBFsvdiSf8hAprYzPDf1Gbi50CXdRSjjEvbCM4iLFxqT6TV1Y3owj8mRNuyF0kp0dtUN5MD1z4VdeOgdlajhK5P5BmaLdtAaUoWEnrB4DyygMdNOSquEg2y0NNH70oLXqMdMdzd6FVeMMC4uq0uCsztHB75br8eMoqu1rQbYLYvtPqoDFHyT49f3pBEiEtCdK8lPC74DH07+KtGinkvAoWFBAAVAA7EAICSCYSOQAEgABwBHjesjVRDBIZqUbxnsd3DlCrkFubIKLE/7gtDMDvH0h8mlmoG27ATQZLh4my0JOT2SV7uD1eR1+zQmOMgpZZ12zlM4d7NCEisVCdcrWQvYiXWGEyW/vTdxYGFV/nXq07yrQR3Auy5wWaesC1Y2T8I0kVptjW+uCqHcgoAC0RRFawWhq5Z+yw3mj+rgzH8tAT9MW5UXfjNq8Ofm6w3WHzuHsL/Anp72ssAZet4NSXNYigYwUpHRGYlFltSelo9cqkOOIqMxhEsWWxciC64BEBYXAAOASI3qM2kIYhSOYz2yYtO24jS1SKOfLL30kH+gKhrNRYbNKZUi7Ho+x/BWg5poe+fRL7/ueX2ls6tMaUSaWi3zXC8CNfMCmIs7mTHDtuVpmtjbro44ou6y6SXWFmFPhRWsERHAG6V2v4XGoEtAASLa70oEIMUwqGdA0XhTNQ9UABVamQuEbfTP41jdbdb8dG9/J6P0X4z8ajl0h1wGdcxaZZ2rlUer0XSwqrAS4sU/xP8J6/JhnUEvd4a5/55Isdnm31jhXyMW8FkFn8qYMqBk8mqRTDILNVOnP1zYug9fo9eqf+ukBhAN/T+cUwFwADgARg3oMzEQRWCRBWeMdQO+oyTlM0mJqd3vONLbeST/uNjyNeBVKM4Ii/ZxikDLEyd1ZKxasa+2QMBFgmPwbR2l4Trp0bdFM/OonJBaJvjo/UqIaa7740zczObkO/I5+8kOaJ8x0A6wfx3CLMDu7I3gtASGH+AMsHvitrtcaaBvd/hDO0zP7yv33SwAE9aHPpK2OXiw4CgLgFQAMLVDnGD1wM4AAGEAAzAAAfxAFdIABwBFDehZEYZJGgyZLEkGAaAYmSZZrD/lpQCzSD4AKKzwSyLsgR5EqdOGExMLIUhVs/a3P6MMeXa+LY9czsXv6EQz+73uQz5/fQHAkk08Do9Yk/1hLIlHXsaDt/qPVutl0Jyn3Cv8S2lq/CIJACQAIEAFAAmAAEwJi8RkoQAKRAoAAAUAADqEQAHAQ43kWTRutkX5DENTAYtTADJUp/kfgvtsIKaCju5HfbuUJh8fABpXM+hFa0OxBwW2fBs3bSeVUC7dNKh8POSTi+z33wIFyQEJxQBMCYC7GTBSYQSFygmAEQrEAFgJABFEABEAJAKgAAiRAAOAPg3lkSRoWA+vsTBoO9JhtCKK3D+R4rqCsdtTV8m4XCmKyWWTEM5cIVQFHA6MdfEeol5UEGJv0TKGk6OuObszL94WxDKzgvfcAWELTAENQksIkSlhVeEoJdx6kZkEag7TRlkuUmUElyAqAAJAAARAkAFQVFwABwA5jeTBLFjAAG1kFDIbuZdNhT8Cr/KgRU1uuWmipI6CxJYqZqqNcaadkUNFNAoKiClhVNk7F86X8Nu++hGd/Mf4d9/eEAP/ACT5tGR3Q46BohLMD/Bsgf+MwDmfQ92nbhzZ4Zj+ADABcDLDC8iX8MX8X8Of8cIAYpeIAgBIBZL+FSbF4QAATAHk8IAAALYQABwALAwg8I07aUAs0aEPA5iLCAKnACwIAcAsCAHALAgBwCwIAcAsCAHALAgBwCwIAcAsCAHALAgBwCwIAcAsCAHALAgBwCwIAcAsCAHALAgBwCwIAcAAAQ7bW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAABdwAABRAAAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAA2V0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAABRAAAAAAAAAAAAAAAAAEBAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAUQAAAAEAAABAAAAAALdbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAABdwAABSABVxAAAAAAALWhkbHIAAAAAAAAAAHNvdW4AAAAAAAAAAAAAAABTb3VuZEhhbmRsZXIAAAACiG1pbmYAAAAQc21oZAAAAAAAAAAAAAAAJGRpbmYAAAAcZHJlZgAAAAAAAAABAAAADHVybCAAAAABAAACTHN0YmwAAABqc3RzZAAAAAAAAAABAAAAWm1wNGEAAAAAAAAAAQAAAAAAAAAAAAEAEAAAAABdwAAAAAAANmVzZHMAAAAAA4CAgCUAAQAEgICAF0AVAAAAAACcQAAAdgkFgICABRMIVuUABoCAgAECAAAAGHN0dHMAAAAAAAAAAQAAAFIAAAQAAAAAHHN0c2MAAAAAAAAAAQAAAAEAAABSAAAAAQAAAVxzdHN6AAAAAAAAAAAAAABSAAAAFQAAANAAAABXAAAAVgAAAIsAAADzAAABLQAAARIAAAD8AAAA9QAAALUAAACjAAAA5wAAANUAAAC/AAAA6wAAANAAAACWAAAA9QAAAJMAAAGnAAABLAAAANkAAADRAAAAwwAAAHkAAACfAAABLQAAANAAAACtAAAAtwAAAMwAAAC2AAAA2AAAAPMAAAD3AAAA2gAAALoAAAC+AAAA0gAAAMAAAADWAAAA4wAAAJcAAADvAAAA+gAAAMwAAADUAAAA3QAAAOIAAAC4AAAAygAAAM8AAADfAAAA2wAAANgAAADTAAAAwgAAANMAAADwAAAAsAAAAIgAAABsAAAAdwAAAJEAAAATAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAABRzdGNvAAAAAAAAAAEAAAAsAAAAGnNncGQBAAAAcm9sbAAAAAIAAAAB//8AAAAcc2JncAAAAAByb2xsAAAAAQAAAFIAAAABAAAAYnVkdGEAAABabWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAtaWxzdAAAACWpdG9vAAAAHWRhdGEAAAABAAAAAExhdmY2My4xNi4xMDA=",
        "data:audio/mp4;base64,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"
      ]
    };
    var PRAYER_NAMES = ["الفجر", "الظهر", "العصر", "المغرب", "العشاء", "الجمعة", "الصلاة"];
    var voiceEl = null;
    var voiceToken = 0;
    /* عبدالله: name the prayer and repeat the announcement THREE
       times («حان وقت أذان صلاة الظهر» ×3), then the bell. */
    function speak(text, times, done) {
      var kind = /إقامة/.test(text) ? "iqama" : "adhan";
      var idx = 6;
      for (var i = 0; i < 6; i++) if (text.indexOf(PRAYER_NAMES[i]) >= 0) idx = i;
      times = times || 1;
      var token = ++voiceToken, played = 0;
      function next() {
        if (token !== voiceToken) return;
        if (played >= times) { if (done) done(); return; }
        played++;
        var advanced = false;
        function advance() {
          if (advanced || token !== voiceToken) return;
          advanced = true;
          setTimeout(next, 350); /* short pause between repeats */
        }
        try {
          if (!voiceEl) { voiceEl = new Audio(); voiceEl.preload = "auto"; }
          voiceEl.pause();
          voiceEl.src = VOICE[kind][idx];
          voiceEl.volume = 1;
          voiceEl.onended = advance;
          var pr = voiceEl.play();
          if (pr && pr.catch) pr.catch(function () { speakFallback(text, advance); });
          setTimeout(advance, 5200); /* safety if "ended" never fires */
        } catch (e) { speakFallback(text, advance); }
      }
      next();
      return true;
    }
    function speakFallback(text, done) {
      try {
        if (!("speechSynthesis" in window)) { if (done) done(); return false; }
        speechSynthesis.resume();
        var TASHKEEL = { "الفجر": "الْفَجْرِ", "الظهر": "الظُّهْرِ", "العصر": "الْعَصْرِ", "المغرب": "الْمَغْرِبِ", "العشاء": "الْعِشَاءِ", "الجمعة": "الْجُمُعَةِ" };
        var vocal = text.replace("حان وقت أذان صلاة", "حَانَ وَقْتُ أَذَانِ صَلَاةِ").replace("حان وقت إقامة صلاة", "حَانَ وَقْتُ إِقَامَةِ صَلَاةِ");
        for (var k in TASHKEEL) vocal = vocal.replace(k, TASHKEEL[k]);
        var u = new SpeechSynthesisUtterance(vocal);
        u.lang = "ar-QA"; u.rate = 0.85; u.volume = 1;
        var voices = speechSynthesis.getVoices();
        var v = voices.filter(function (x) { return /^ar-(QA|AE|SA|OM|KW|BH)/i.test(x.lang || ""); })[0] ||
                voices.filter(function (x) { return /^ar/i.test(x.lang || ""); })[0];
        if (v) u.voice = v;
        if (done) { u.onend = done; u.onerror = done; setTimeout(done, 5200); }
        speechSynthesis.speak(u); /* immediately, inside the gesture */
        return true;
      } catch (e) { if (done) done(); return false; }
    }
    if ("speechSynthesis" in window) {
      speechSynthesis.getVoices();
      speechSynthesis.onvoiceschanged = function () { speechSynthesis.getVoices(); };
    }
    /* Alarm ringing عبدالله asked for: adhan clock chimes ring a full
       minute, pauses (غفوة), rings again, repeating until he taps
       «إيقاف المنبه». Iqama clock chimes ring half a minute only. */
    var alarm = null;
    var stopBtn = document.createElement("button");
    stopBtn.type = "button"; stopBtn.id = "pwaAlarmStop"; stopBtn.hidden = true;
    if (!isTV) document.body.appendChild(stopBtn);
    function stopAlarm() {
      voiceToken++; /* cancel any pending speech repeats */
      if (!alarm) { stopBtn.hidden = true; return; }
      alarm.timers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
      alarm = null;
      stopBtn.hidden = true;
      if (voiceEl) voiceEl.pause();
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    }
    stopBtn.addEventListener("click", stopAlarm);
    function ringCycle(kind, title) {
      if (!alarm) return;
      alarm.phase = "speaking"; alarm.cycle++;
      stopBtn.textContent = "🔕 إيقاف المنبه — " + title;
      stopBtn.hidden = false;
      /* Announcement ×3 first, THEN the clock chimes: adhan a full
         minute, snooze, repeat until dismissed; iqama half
         a minute only, then it stops by itself. */
      speak(title, 3, function () {
        if (!alarm) return;
        alarm.phase = "ringing";
        bellStrike();
        alarm.timers.push(setInterval(bellStrike, 1100));
        var ringMs = kind === "iqama" ? 30000 : 60000;
        alarm.timers.push(setTimeout(function () {
          if (!alarm) return;
          alarm.timers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
          alarm.timers = [];
          if (kind === "iqama") { stopAlarm(); return; }
          alarm.phase = "snooze";
          stopBtn.textContent = "🔕 إيقاف المنبه — " + title + " (غفوة، سيرن مرة أخرى)";
          alarm.timers.push(setTimeout(function () { ringCycle(kind, title); }, 60000));
        }, ringMs));
      });
    }
    function alarmSound(title) {
      stopAlarm();
      var kind = /إقامة/.test(title) ? "iqama" : "adhan";
      alarm = { kind: kind, title: title, phase: "ringing", cycle: 0, timers: [] };
      ringCycle(kind, title);
    }

    /* «🔔 اختبار تنبيه الأذان»: clock-chimes+speech now, local notification,
       and a real server push (/test) so closed-app delivery is
       proven, with a clear Arabic status card. */
    /* Test button lives ONLY in the dropdown under «تحديث فوري»
       (عبدالله: not on the main screen). */
    var statusCard = document.createElement("div");
    statusCard.id = "pwaAlarmStatus"; statusCard.hidden = true;
    statusCard.setAttribute("role", "status");
    if (!isTV) document.body.appendChild(statusCard);
    function showStatus(lines) {
      statusCard.innerHTML = "";
      var h = document.createElement("b");
      h.textContent = "🔔 نتيجة اختبار تنبيه الأذان والإقامة";
      statusCard.appendChild(h);
      lines.forEach(function (l) {
        var d = document.createElement("div"); d.textContent = l;
        statusCard.appendChild(d);
      });
      var c = document.createElement("button");
      c.type = "button"; c.textContent = "حسناً";
      c.addEventListener("click", function () { statusCard.hidden = true; });
      statusCard.appendChild(c);
      statusCard.hidden = false;
    }
    var UNBLOCK = [
      "❌ الإشعارات محظورة على هذا الجهاز — لهذا لم تسمع التنبيه.",
      "لإلغاء الحظر على الآيفون:",
      "١) افتح «الإعدادات» في الآيفون.",
      "٢) اضغط «الإشعارات» ثم اختر «مواقيت الصلاة».",
      "٣) فعّل «السماح بالإشعارات» و«الأصوات».",
      "٤) ارجع هنا واضغط «🔔 اختبار تنبيه الأذان» مرة أخرى."
    ];
    function testAlarm() {
      var rows = readSchedule() || [], nowMin = new Date().getHours() * 60 + new Date().getMinutes();
      var nextRow = rows.filter(function (r) { return r.kind === "adhan" && r.min > nowMin; })[0];
      var testTitle = "حان وقت أذان صلاة " + (nextRow ? nextRow.name : "الظهر");
      alarmSound(testTitle);
      if (Notification.permission === "granted") pushSubscribe(); /* inside the tap gesture (iOS) */
      var lines = ["🔔 النطق «" + testTitle + "» ثلاث مرات، ثم دقات ساعة دقيقة، غفوة، ويرن مرة أخرى حتى تضغط «إيقاف المنبه»."];
      if (!supported) {
        lines.push(isIOS && !standalone
          ? "❌ على الآيفون: ثبّت التطبيق أولاً (مشاركة ← إضافة إلى الشاشة الرئيسية) ثم افتحه من الأيقونة."
          : "❌ هذا المتصفح لا يدعم الإشعارات.");
        showStatus(lines); return Promise.resolve(lines);
      }
      var permP = Notification.permission === "default"
        ? Notification.requestPermission() : Promise.resolve(Notification.permission);
      return permP.then(function (perm) {
        if (perm === "denied") { showStatus(UNBLOCK); return UNBLOCK; }
        if (perm !== "granted") {
          lines.push("❌ لم يتم منح إذن الإشعارات. اضغط الزر ووافق على الإذن.");
          showStatus(lines); return lines;
        }
        try { localStorage.setItem("pwaNotify", "1"); } catch (e) {}
        lastSig = "";
        lines.push("✓ إذن الإشعارات: مسموح.");
        schedule(); /* arms timers synchronously */
        var nxt = lastEvents.filter(function (e) { return e.when.getTime() > Date.now(); })[0];
        if (nxt) lines.push("⏰ التنبيه الحقيقي القادم: " +
          (nxt.ev.kind === "adhan" ? "أذان " : "إقامة ") + nxt.ev.name + " " + fmt(nxt.ev.min) +
          " — مؤقتات مضبوطة: " + armedCount + ".");
        return schedule().then(function () { return registration(); }).then(function (reg) {
          return reg.showNotification(testTitle + " — اختبار", {
            body: "هذا اختبار تنبيه الأذان والإقامة.",
            tag: "pt-test-local", icon: "icons/icon-192.png",
            badge: "icons/icon-192.png", dir: "rtl", lang: "ar",
            vibrate: [300, 150, 300], renotify: true, data: { url: "./" }
          }).catch(function () { /* local banner may fail; still prove server push */ })
            .then(function () { return reg; });
        }).then(function (reg) {
          lines.push("✓ إشعار محلي: أُرسل الآن.");
          if (!pushOK) {
            lines.push("⚠️ اشتراك الإشعارات والتطبيق مغلق: غير متاح على هذا المتصفح.");
            showStatus(lines); return lines;
          }
          return pushSubscribe().then(function () {
            return reg.pushManager.getSubscription();
          }).then(function (sub) {
            if (!sub) {
              lines.push("❌ اشتراك الإشعارات والتطبيق مغلق: لم يتم. " + (lastPushError ? "(" + lastPushError + ") " : "") + "تأكد من الإنترنت وحاول مرة أخرى.");
              showStatus(lines); return lines;
            }
            lines.push("✓ اشتراك الإشعارات والتطبيق مغلق: موجود.");
            return fetch(PUSH_WORKER_URL + "/test", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ endpoint: sub.endpoint })
            }).then(function (r) { return r.json().catch(function () { return {}; }); })
              .then(function (j) {
                if (j && j.ok && j.sent) {
                  lines.push("✓ السيرفر: أرسل إشعاراً تجريبياً الآن — سيصلك حتى لو أغلقت التطبيق.");
                  lines.push("للتأكد بنفسك: أغلق التطبيق تماماً ثم افتحه واضغط الاختبار، أو انتظر الأذان القادم والتطبيق مغلق.");
                } else {
                  lines.push("❌ السيرفر: لم يؤكد الإرسال" + (j && j.error ? " (" + j.error + ")" : "") + ". حاول مرة أخرى بعد لحظات.");
                }
                showStatus(lines); return lines;
              });
          });
        }).catch(function () {
          lines.push("❌ حدث خطأ أثناء الاختبار. تأكد من الإنترنت وحاول مرة أخرى.");
          showStatus(lines); return lines;
        });
      }).catch(function () { showStatus(lines); return lines; });
    }

    function disable() {
      try { localStorage.setItem("pwaNotify", "0"); } catch (e) {}
      lastSig = "";
      pushUnsubscribe();
      schedule(); /* paint() makes the activation button reappear */
      show("تم إيقاف إشعارات الأذان والإقامة.", "حسناً", "ios");
    }
    btn.addEventListener("click", function () {
      if (!supported) {
        show(isIOS && !standalone
          ? "إشعارات الآيفون تعمل بعد التثبيت: «مشاركة» في Safari ثم «إضافة إلى الشاشة الرئيسية»، ثم افتح التطبيق من الأيقونة وفعّل الإشعارات."
          : "هذا المتصفح لا يدعم إشعارات التطبيق.", "حسناً", "ios");
        return;
      }
      if (Notification.permission === "denied") {
        showStatus(UNBLOCK);
        return;
      }
      if (enabled()) { disable(); return; }
      Notification.requestPermission().then(function (perm) {
        if (perm === "granted") {
          try { localStorage.setItem("pwaNotify", "1"); } catch (e) {}
          lastSig = "";
          pushSubscribe(); /* inside the tap gesture (iOS) */
          schedule().then(function () {
            return registration().then(function (reg) {
              return reg.showNotification("تم تفعيل إشعارات الأذان والإقامة", {
                body: (pushOK || triggersOK)
                  ? "ستصلك الإشعارات في وقتها حتى لو كان التطبيق مغلقاً."
                  : "ستصلك الإشعارات والتطبيق مفتوح أو في الخلفية.",
                tag: "pt-welcome", icon: "icons/icon-192.png",
                badge: "icons/icon-192.png", dir: "rtl", lang: "ar"
              });
            });
          }).catch(function () {});
        } else {
          paint();
          show("لم يتم منح إذن الإشعارات. اضغط الزر مرة أخرى ووافق على الإذن.", "حسناً", "ios");
        }
      }).catch(function () { paint(); });
    });

    /* Reschedule when the table/settings change, on return to the app,
       and across midnight. */
    var debounce = null;
    function later() { clearTimeout(debounce); debounce = setTimeout(schedule, 800); }
    var tb = document.getElementById("tb");
    if (tb && window.MutationObserver) new MutationObserver(later).observe(tb, { childList: true });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) { lastSig = ""; schedule(); }
    });
    setInterval(function () {
      var d = new Date();
      var day = d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate();
      if (day !== lastDay) { lastSig = ""; schedule(); }
    }, 60000);
    paint();
    setTimeout(schedule, 1500); /* let the platform render today's table */
    /* Unlock audio on first touch so the clock chimes/voice can sound at
       adhan time even if the app sat open untouched (autoplay rules
       otherwise silently block it). */
    document.addEventListener("pointerdown", function unlock() {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC && !audioCtx) audioCtx = new AC();
        if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
      } catch (e) {}
      document.removeEventListener("pointerdown", unlock);
    });
    /* Watchdog: if the table was not ready / not showing today when
       schedule() first ran, timers were never set. Re-check every
       30s and reschedule whenever enabled with no live events. */
    setInterval(function () {
      if (enabled() && (!lastEvents.length || !armedCount)) { lastSig = ""; schedule(); }
    }, 30000);
    /* Minute watchdog — the real fix for "test rings, adhan does
       not": iOS/Android suspend or throttle long setTimeout timers
       when the screen locks or the app backgrounds, so the armed
       timer may never fire. Every 15s (and on return to the app)
       check the table directly: if an adhan/iqama minute is now or
       just passed (<=3 min, e.g. the phone just woke), fire it
       through the deduped fireEvent path. */
    function minuteWatchdog() {
      if (!enabled()) return;
      if (!armedCount) { lastSig = ""; schedule(); }
      var rows = readSchedule();
      if (!rows) return;
      var now = new Date();
      rows.forEach(function (r) {
        var when = new Date(now.getFullYear(), now.getMonth(), now.getDate(),
          Math.floor(r.min / 60), r.min % 60, 0, 0);
        var late = now.getTime() - when.getTime();
        if (late >= 0 && late <= 3 * 60000) fireEvent(r, when);
      });
    }
    setInterval(minuteWatchdog, 15000);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) minuteWatchdog();
    });
    window.addEventListener("pageshow", minuteWatchdog);
    window.addEventListener("focus", minuteWatchdog);
    /* Prefetch the VAPID key so push subscribe can start inside the
       user's tap (iOS gesture rules) instead of after a fetch. */
    if (pushOK && enabled()) fetchVapidKey().catch(function () {});
    window.__pwaNotify = {
      schedule: schedule,
      enabled: enabled,
      disable: disable,
      events: function () { return lastEvents; },
      triggersSupported: triggersOK,
      parseTime: parseTime,
      readSchedule: readSchedule,
      test: testAlarm, bell: bell, speak: speak, stopAlarm: stopAlarm, alarmSound: alarmSound,
      pushSubscribe: pushSubscribe, pushError: function () { return lastPushError; },
      alarmState: function () { return alarm ? { kind: alarm.kind, phase: alarm.phase, cycle: alarm.cycle } : null; },
      armedCount: function () { return armedCount; },
      minuteWatchdog: minuteWatchdog, fireEvent: fireEvent
    };
    return { schedule: schedule };
  })();

  /* ---------- Quran + Islamic library layer ----------
     Added section requested by عبدالله: complete Quran text (Uthmani)
     with many reciters, tafsir, hadith books and religious books.
     Texts/audio stream from keyless public APIs (AlQuran Cloud /
     Islamic Network CDN, fawazahmed0 hadith-api on jsDelivr); fetched
     surah/tafsir/hadith sections are cached in localStorage so
     rereading works offline. Audio needs internet. The original
     platform design/themes are untouched. */
  var qlib = (function () {
    var SURAHS = [["ٱلْفَاتِحَةِ", 7, "Meccan"], ["البَقَرَةِ", 286, "Medinan"], ["آلِ عِمۡرَانَ", 200, "Medinan"], ["النِّسَاءِ", 176, "Medinan"], ["المَائـِدَةِ", 120, "Medinan"], ["الأَنۡعَامِ", 165, "Meccan"], ["الأَعۡرَافِ", 206, "Meccan"], ["الأَنفَالِ", 75, "Medinan"], ["التَّوۡبَةِ", 129, "Medinan"], ["يُونُسَ", 109, "Meccan"], ["هُودٍ", 123, "Meccan"], ["يُوسُفَ", 111, "Meccan"], ["الرَّعۡدِ", 43, "Medinan"], ["إِبۡرَاهِيمَ", 52, "Meccan"], ["الحِجۡرِ", 99, "Meccan"], ["النَّحۡلِ", 128, "Meccan"], ["الإِسۡرَاءِ", 111, "Meccan"], ["الكَهۡفِ", 110, "Meccan"], ["مَرۡيَمَ", 98, "Meccan"], ["طه", 135, "Meccan"], ["الأَنبِيَاءِ", 112, "Meccan"], ["الحَجِّ", 78, "Medinan"], ["المُؤۡمِنُونَ", 118, "Meccan"], ["النُّورِ", 64, "Medinan"], ["الفُرۡقَانِ", 77, "Meccan"], ["الشُّعَرَاءِ", 227, "Meccan"], ["النَّمۡلِ", 93, "Meccan"], ["القَصَصِ", 88, "Meccan"], ["العَنكَبُوتِ", 69, "Meccan"], ["الرُّومِ", 60, "Meccan"], ["لُقۡمَانَ", 34, "Meccan"], ["السَّجۡدَةِ", 30, "Meccan"], ["الأَحۡزَابِ", 73, "Medinan"], ["سَبَإٍ", 54, "Meccan"], ["فَاطِرٍ", 45, "Meccan"], ["يسٓ", 83, "Meccan"], ["الصَّافَّاتِ", 182, "Meccan"], ["صٓ", 88, "Meccan"], ["الزُّمَرِ", 75, "Meccan"], ["غَافِرٍ", 85, "Meccan"], ["فُصِّلَتۡ", 54, "Meccan"], ["الشُّورَىٰ", 53, "Meccan"], ["الزُّخۡرُفِ", 89, "Meccan"], ["الدُّخَانِ", 59, "Meccan"], ["الجَاثِيَةِ", 37, "Meccan"], ["الأَحۡقَافِ", 35, "Meccan"], ["مُحَمَّدٍ", 38, "Medinan"], ["الفَتۡحِ", 29, "Medinan"], ["الحُجُرَاتِ", 18, "Medinan"], ["قٓ", 45, "Meccan"], ["الذَّارِيَاتِ", 60, "Meccan"], ["الطُّورِ", 49, "Meccan"], ["النَّجۡمِ", 62, "Meccan"], ["القَمَرِ", 55, "Meccan"], ["الرَّحۡمَٰن", 78, "Medinan"], ["الوَاقِعَةِ", 96, "Meccan"], ["الحَدِيدِ", 29, "Medinan"], ["المُجَادلَةِ", 22, "Medinan"], ["الحَشۡرِ", 24, "Medinan"], ["المُمۡتَحنَةِ", 13, "Medinan"], ["الصَّفِّ", 14, "Medinan"], ["الجُمُعَةِ", 11, "Medinan"], ["المُنَافِقُونَ", 11, "Medinan"], ["التَّغَابُنِ", 18, "Medinan"], ["الطَّلَاقِ", 12, "Medinan"], ["التَّحۡرِيمِ", 12, "Medinan"], ["المُلۡكِ", 30, "Meccan"], ["القَلَمِ", 52, "Meccan"], ["الحَاقَّةِ", 52, "Meccan"], ["المَعَارِجِ", 44, "Meccan"], ["نُوحٍ", 28, "Meccan"], ["الجِنِّ", 28, "Meccan"], ["المُزَّمِّلِ", 20, "Meccan"], ["المُدَّثِّرِ", 56, "Meccan"], ["القِيَامَةِ", 40, "Meccan"], ["الإِنسَانِ", 31, "Medinan"], ["المُرۡسَلَاتِ", 50, "Meccan"], ["النَّبَإِ", 40, "Meccan"], ["النَّازِعَاتِ", 46, "Meccan"], ["عَبَسَ", 42, "Meccan"], ["التَّكۡوِيرِ", 29, "Meccan"], ["الانفِطَارِ", 19, "Meccan"], ["المُطَفِّفِينَ", 36, "Meccan"], ["الانشِقَاقِ", 25, "Meccan"], ["البُرُوجِ", 22, "Meccan"], ["الطَّارِقِ", 17, "Meccan"], ["الأَعۡلَىٰ", 19, "Meccan"], ["الغَاشِيَةِ", 26, "Meccan"], ["الفَجۡرِ", 30, "Meccan"], ["البَلَدِ", 20, "Meccan"], ["الشَّمۡسِ", 15, "Meccan"], ["اللَّيۡلِ", 21, "Meccan"], ["الضُّحَىٰ", 11, "Meccan"], ["الشَّرۡحِ", 8, "Meccan"], ["التِّينِ", 8, "Meccan"], ["العَلَقِ", 19, "Meccan"], ["القَدۡرِ", 5, "Meccan"], ["البَيِّنَةِ", 8, "Medinan"], ["الزَّلۡزَلَةِ", 8, "Medinan"], ["العَادِيَاتِ", 11, "Meccan"], ["القَارِعَةِ", 11, "Meccan"], ["التَّكَاثُرِ", 8, "Meccan"], ["العَصۡرِ", 3, "Meccan"], ["الهُمَزَةِ", 9, "Meccan"], ["الفِيلِ", 5, "Meccan"], ["قُرَيۡشٍ", 4, "Meccan"], ["المَاعُونِ", 7, "Meccan"], ["الكَوۡثَرِ", 3, "Meccan"], ["الكَافِرُونَ", 6, "Meccan"], ["النَّصۡرِ", 3, "Medinan"], ["المَسَدِ", 5, "Meccan"], ["الإِخۡلَاصِ", 4, "Meccan"], ["الفَلَقِ", 5, "Meccan"], ["النَّاسِ", 6, "Meccan"]];
    /* [id, name, ayah-audio bitrate or 0, full-surah server or "",
        missing surahs or null]
       Named soothing voices first (إسلام صبحي، رعد الكردي، حسام الدين
       عبادي، ماهر المعيقلي) — full-surah MP3 via mp3quran.net CDN,
       حسام الدين عبادي via archive.org (HussamEddinAbadi, Hafs; he is
       not on mp3quran), all verified live Range 206; ayah-by-ayah
       audio via Islamic Network where the reciter exists there.
       إسلام صبحي has 110 surahs (37 الصافات filled from archive.org
       islam-sobhi_202203, complete, verified 206; missing 39,40,45,65 —
       39 there is labelled incomplete, never substituted) and
       حسام الدين عبادي 52 surahs in the source — UI says so honestly. */
    var RECITERS = [
      ["mp3:islam-sobhi", "إسلام صبحي", 0, "https://cdn.mp3quran.net/audio/islam-sobhi/r1/", [39, 40, 45, 65],
        { 37: "https://archive.org/download/islam-sobhi_202203/037%20As-Saaffat%20%D8%A7%D9%84%D8%B5%D8%A7%D9%81%D8%A7%D8%AA.mp3" }],
      ["mp3:raad-kurdi", "رعد محمد الكردي", 0, "https://cdn.mp3quran.net/audio/raad-kurdi/r1/"],
      ["mp3:hussam-abbadi", "حسام الدين عبادي", 0, "https://archive.org/download/HussamEddinAbadi/",
        [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 16, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 33, 34, 35, 37, 39, 40, 41, 42, 43, 45, 46, 71, 73, 82, 83, 89, 90, 91, 92, 94, 95, 96, 97, 98, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114]],
      ["ar.mahermuaiqly", "ماهر المعيقلي", 128, "https://cdn.mp3quran.net/audio/maher-muaiqly/r1/"],
      ["ar.abdurrahmaansudais", "عبد الرحمن السديس", 192, "https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/"],
      ["ar.saoodshuraym", "سعود الشريم", 64, "https://cdn.mp3quran.net/audio/saud-shuraim/r1/"],
      ["mp3:yasser-dosari", "ياسر الدوسري", 0, "https://cdn.mp3quran.net/audio/yasser-dosari/r1/"],
      ["mp3:nasser-qatami", "ناصر القطامي", 0, "https://cdn.mp3quran.net/audio/nasser-qatami/r1/"],
      ["ar.alafasy", "مشاري راشد العفاسي", 128, "https://cdn.mp3quran.net/audio/mishary-alafasy/r1/"],
      ["mp3:saad-ghamdi", "سعد الغامدي", 0, "https://cdn.mp3quran.net/audio/saad-ghamdi/r1/"],
      /* Soothing voices requested by عبدالله (mp3quran, 114 surahs each,
         verified live Range 206 on 001/018/036/067/114). */
      ["mp3:mansour-salimi", "منصور السالمي", 0, "https://cdn.mp3quran.net/audio/mansour-salimi/r1/"],
      ["mp3:omar-duraiwiz", "عمر الدريويز", 0, "https://cdn.mp3quran.net/audio/omar-duraiwiz/r1/"],
      ["mp3:ahmad-nufais", "أحمد النفيس", 0, "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/"],
      ["mp3:muhammad-luhaidan", "محمد اللحيدان", 0, "https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/"],
      ["mp3:khalid-jalil", "خالد الجليل", 0, "https://cdn.mp3quran.net/audio/khalid-jalil/r1/"],
      ["mp3:idrees-abkar", "إدريس أبكر", 0, "https://cdn.mp3quran.net/audio/idrees-abkar/r1/"],
      ["mp3:tawfeeq-sayegh", "توفيق الصايغ", 0, "https://cdn.mp3quran.net/audio/tawfeeq-sayegh/r1/"],
      ["mp3:ali-jaber", "علي جابر", 0, "https://cdn.mp3quran.net/audio/ali-jaber/r1/"],
      ["mp3:noreen-siddiq", "نورين محمد صديق", 0, "https://cdn.mp3quran.net/audio/noreen-siddiq/r1/"],
      ["mp3:zain-ahmad", "الزين محمد أحمد", 0, "https://cdn.mp3quran.net/audio/zain-ahmad/r1/"],
      ["mp3:abdullah-mousa", "عبدالله الموسى", 0, "https://cdn.mp3quran.net/audio/abdullah-mousa/r1/"],
      ["mp3:fares-abbad", "فارس عباد", 0, "https://cdn.mp3quran.net/audio/fares-abbad/r1/"],
      ["ar.abdulbasitmurattal", "عبد الباسط عبد الصمد (مرتل)", 192, ""],
      ["ar.husary", "محمود خليل الحصري", 128, ""],
      ["ar.minshawi", "محمد صديق المنشاوي", 128, ""],
      ["ar.ahmedajamy", "أحمد بن علي العجمي", 128, ""],
      ["ar.hanirifai", "هاني الرفاعي", 192, ""],
      ["ar.ibrahimakhbar", "إبراهيم الأخضر", 32, ""],
      ["ar.parhizgar", "شهريار برهيزكار", 48, ""],
      ["ar.aymanswoaid", "أيمن سويد", 64, ""],
      ["ar.shaatree", "أبو بكر الشاطري", 128, ""],
      ["ar.hudhaify", "علي بن عبد الرحمن الحذيفي", 128, ""],
      ["ar.muhammadayyoub", "محمد أيوب", 128, ""],
      ["ar.abdullahbasfar", "عبد الله بصفر", 192, ""],
      ["ar.muhammadjibreel", "محمد جبريل", 128, ""],
      /* More beautiful voices added at عبدالله's request, mp3quran
         servers verified live Range 206 (001/036/067/114); محمد البراك
         has 63 surahs in the source, missing list per mp3quran API. */
      ["mp3:badr-turki", "بدر التركي", 0, "https://cdn.mp3quran.net/audio/badr-turki/r1/"],
      ["mp3:adel-kalbani", "عادل الكلباني", 0, "https://cdn.mp3quran.net/audio/adel-kalbani/r1/"],
      ["mp3:khalid-qahtani", "خالد القحطاني", 0, "https://cdn.mp3quran.net/audio/khalid-qahtani/r1/"],
      ["mp3:anas-emadi", "أنس العمادي", 0, "https://cdn.mp3quran.net/audio/anas-emadi/r1/"],
      ["mp3:yousef-shoaey", "يوسف الشويعي", 0, "https://cdn.mp3quran.net/audio/yousef-shoaey/r1/"],
      /* هزاع البلوشي (عُمان) — mp3quran API id 231, 91 surahs,
         verified live Range 206 on 001/018/036/067/112/114. */
      ["mp3:hazza-balushi", "هزاع البلوشي 🇴🇲", 0, "https://cdn.mp3quran.net/audio/hazza-balushi/r1/",
        [2, 3, 4, 5, 7, 9, 10, 11, 16, 23, 24, 26, 27, 28, 33, 48, 58, 59, 60, 62, 64, 65, 66]],
      ["mp3:muhammad-barrak", "محمد البراك", 0, "https://cdn.mp3quran.net/audio/muhammad-barrak/r1/",
        [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 38, 39, 40, 41, 42, 43, 46, 47, 48, 49, 58, 59, 60, 61, 62, 63, 64, 65, 66]],
      /* المصحف المعلّم لتعليم الأطفال (الأطفال يرددون خلف الشيخ) —
         mp3quran, 114 surahs each, verified live Range 206. */
      ["mp3:minshawi-muallim", "محمد صديق المنشاوي — المصحف المعلّم", 0, "https://cdn.mp3quran.net/audio/muhammad-minshawi/r3/"],
      ["mp3:husary-muallim", "محمود خليل الحصري — المصحف المعلّم", 0, "https://cdn.mp3quran.net/audio/mahmoud-husary/r6/"],
      ["mp3:ayman-swaid-muallim", "أيمن رشدي سويد — المصحف المعلّم", 0, "https://cdn.mp3quran.net/audio/ayman-rushdi-swaid/r1/"]
    ];
    /* Ahl as-Sunnah tafsirs, Saudi references first: التفسير الميسر
       (مجمع الملك فهد), السعدي, ابن كثير via Quran.com API; الجلالين
       والقرطبي والبغوي via AlQuran Cloud. No non-Sunni editions. */
    var TAFSIRS = [
      ["qc:16", "التفسير الميسر — مجمع الملك فهد"],
      ["qc:91", "تفسير السعدي"],
      ["qc:14", "تفسير ابن كثير"],
      ["aq:ar.jalalayn", "تفسير الجلالين"],
      ["aq:ar.qurtubi", "تفسير القرطبي"],
      ["aq:ar.baghawi", "تفسير البغوي"],
      ["qc:15", "تفسير الطبري"]
    ];
    var HADITH_BOOKS = [
      ["ara-bukhari", "صحيح البخاري", ["Revelation", "Belief", "Knowledge", "Ablutions (Wudu')", "Bathing (Ghusl)", "Menstrual Periods", "Rubbing hands and feet with dust (Tayammum)", "Prayers (Salat)", "Times of the Prayers", "Call to Prayers (Adhaan)", "Friday Prayer", "Fear Prayer", "The Two Festivals (Eids)", "Witr Prayer", "Invoking Allah for Rain (Istisqaa)", "Eclipses", "Prostration During Recital of Qur'an", "Shortening the Prayers (At-Taqseer)", "Prayer at Night (Tahajjud)", "Virtues of Prayer at Masjid Makkah and Madinah", "Actions while Praying", "Forgetfulness in Prayer", "Funerals (Al-Janaa'iz)", "Obligatory Charity Tax (Zakat)", "Hajj (Pilgrimage)", "`Umrah (Minor pilgrimage)", "Pilgrims Prevented from Completing the Pilgrimage", "Penalty of Hunting while on Pilgrimage", "Virtues of Madinah", "Fasting", "Praying at Night in Ramadaan (Taraweeh)", "Virtues of the Night of Qadr", "Retiring to a Mosque for Remembrance of Allah (I'tikaf)", "Sales and Trade", "Sales in which a Price is paid for Goods to be Delivered Later (As-Salam)", "Shuf'a", "Hiring", "Transferance of a Debt from One Person to Another (Al-Hawaala)", "Kafalah", "Representation, Authorization, Business by Proxy", "Agriculture", "Distribution of Water", "Loans, Payment of Loans, Freezing of Property, Bankruptcy", "Khusoomaat", "Lost Things Picked up by Someone (Luqatah)", "Oppressions", "Partnership", "Mortgaging", "Manumission of Slaves", "Makaatib", "Gifts", "Witnesses", "Peacemaking", "Conditions", "Wills and Testaments (Wasaayaa)", "Fighting for the Cause of Allah (Jihaad)", "One-fifth of Booty to the Cause of Allah (Khumus)", "Jizyah and Mawaada'ah", "Beginning of Creation", "Prophets", "Virtues and Merits of the Prophet (pbuh) and his Companions", "Companions of the Prophet", "Merits of the Helpers in Madinah (Ansaar)", "Military Expeditions led by the Prophet (pbuh) (Al-Maghaazi)", "Prophetic Commentary on the Qur'an (Tafseer of the Prophet (pbuh))", "Virtues of the Qur'an", "Wedlock, Marriage (Nikaah)", "Divorce", "Supporting the Family", "Food, Meals", "Sacrifice on Occasion of Birth (`Aqiqa)", "Hunting, Slaughtering", "Al-Adha Festival Sacrifice (Adaahi)", "Drinks", "Patients", "Medicine", "Dress", "Good Manners and Form (Al-Adab)", "Asking Permission", "Invocations", "To make the Heart Tender (Ar-Riqaq)", "Divine Will (Al-Qadar)", "Oaths and Vows", "Expiation for Unfulfilled Oaths", "Laws of Inheritance (Al-Faraa'id)", "Limits and Punishments set by Allah (Hudood)", "Blood Money (Ad-Diyat)", "Apostates", "(Statements made under) Coercion", "Tricks", "Interpretation of Dreams", "Afflictions and the End of the World", "Judgments (Ahkaam)", "Wishes", "Accepting Information Given by a Truthful Person", "Holding Fast to the Qur'an and Sunnah", "Oneness, Uniqueness of Allah (Tawheed)"]],
      ["ara-muslim", "صحيح مسلم", ["The Book of Faith", "The Book of Purification", "The Book of Menstruation", "The Book of Prayers ", "The Book of Mosques and Places of Prayer", "The Book of Prayer - Travellers", "The Book of Prayer - Friday", "The Book of Prayer - Two Eids", "The Book of Prayer - Rain", "The Book of Prayer - Eclipses", "The Book of Prayer - Funerals", "The Book of Zakat", "The Book of Fasting ", "The Book of I'tikaf", "The Book of Pilgrimage", "The Book of Marriage", "The Book of Suckling", "The Book of Divorce ", "The Book of Invoking Curses", "The Book of Emancipating Slaves", "The Book of Transactions", "The Book of Musaqah", "The Book of the Rules of Inheritance", "The Book of Gifts", "The Book of Wills", "The Book of Vows", "The Book of Oaths", "The Book of Oaths, Muharibin, Qasas (Retaliation), and Diyat (Blood Money)", "The Book of Legal Punishments", "The Book of Judicial Decisions", "The Book of Lost Property", "The Book of Jihad and Expeditions", "The Book on Government", "The Book of Hunting, Slaughter, and what may be Eaten", "The Book of Sacrifices", "The Book of Drinks", "The Book of Clothes and Adornment", "The Book of Manners and Etiquette", "The Book of Greetings", "The Book Concerning the Use of Correct Words", "The Book of Poetry", "The Book of Dreams", "The Book of Virtues", "The Book of the Merits of the Companions", "The Book of Virtue, Enjoining Good Manners, and Joining of the Ties of Kinship", "The Book of Destiny", "The Book of Knowledge", "The Book Pertaining to the Remembrance of Allah, Supplication, Repentance and Seeking Forgiveness ", "The Book of Heart-Melting Traditions", "The Book of Repentance", "Characteristics of The Hypocrites And Rulings Concerning Them", "Characteristics of the Day of Judgment, Paradise, and Hell", "The Book of Paradise, its Description, its Bounties and its Inhabitants", "The Book of Tribulations and Portents of the Last Hour", "The Book of Zuhd and Softening of Hearts ", "The Book of Commentary on the Qur'an"]],
      ["ara-abudawud", "سنن أبي داود", ["Purification (Kitab Al-Taharah)", "Prayer (Kitab Al-Salat)", "The Book Of The Prayer For Rain (Kitab al-Istisqa')", "Prayer (Kitab Al-Salat): Detailed Rules of Law about the Prayer during Journey", "Prayer (Kitab Al-Salat): Voluntary Prayers", "Prayer (Kitab Al-Salat): Detailed Injunctions about Ramadan", "Prayer (Kitab Al-Salat): Prostration while reciting the Qur'an", "Prayer (Kitab Al-Salat): Detailed Injunctions about Witr", "Zakat (Kitab Al-Zakat)", "The Book of Lost and Found Items", "The Rites of Hajj (Kitab Al-Manasik Wa'l-Hajj)", "Marriage (Kitab Al-Nikah)", "Divorce (Kitab Al-Talaq)", "Fasting (Kitab Al-Siyam)", "Jihad (Kitab Al-Jihad)", "Sacrifice (Kitab Al-Dahaya)", "Game (Kitab Al-Said)", "Wills (Kitab Al-Wasaya)", "Shares of Inheritance (Kitab Al-Fara'id)", "Tribute, Spoils, and Rulership (Kitab Al-Kharaj, Wal-Fai' Wal-Imarah)", "Funerals (Kitab Al-Jana'iz)", "Oaths and Vows (Kitab Al-Aiman Wa Al-Nudhur)", "Commercial Transactions (Kitab Al-Buyu)", "Wages (Kitab Al-Ijarah)", "The Office of the Judge (Kitab Al-Aqdiyah)", "Knowledge (Kitab Al-Ilm)", "Drinks (Kitab Al-Ashribah)", "Foods (Kitab Al-At'imah)", "Medicine (Kitab Al-Tibb)", "Divination and Omens (Kitab Al-Kahanah Wa Al-Tatayyur)", "The Book of Manumission of Slaves", "Dialects and Readings of the Qur'an (Kitab Al-Huruf Wa Al-Qira'at)", "Hot Baths (Kitab Al-Hammam)", "Clothing (Kitab Al-Libas)", "Combing the Hair (Kitab Al-Tarajjul)", "Signet-Rings (Kitab Al-Khatam)", "Trials and Fierce Battles (Kitab Al-Fitan Wa Al-Malahim)", "The Promised Deliverer (Kitab Al-Mahdi)", "Battles (Kitab Al-Malahim)", "Prescribed Punishments (Kitab Al-Hudud)", "Types of Blood-Wit (Kitab Al-Diyat)", "Model Behavior of the Prophet (Kitab Al-Sunnah)", "General Behavior (Kitab Al-Adab)"]],
      ["ara-tirmidhi", "جامع الترمذي", ["The Book on Purification", "The Book on Salat (Prayer)", "The Book on Al-Witr", "The Book on the Day of Friday", "The Book on the Two Eids", "The Book on Traveling", "The Book on Zakat", "The Book on Fasting", "The Book on Hajj", "The Book on Jana''iz (Funerals)", "The Book on Marriage", "The Book on Suckling", "The Book on Divorce and Li'an", "The Book on Business", "The Chapters On Judgements From The Messenger of Allah", "The Book on Blood Money", "The Book on Legal Punishments (Al-Hudud)", "The Book on Hunting", "The Book on Sacrifices", "The Book on Vows and Oaths", "The Book on Military Expeditions", "The Book on Virtues of Jihad", "The Book on Jihad", "The Book on Clothing", "The Book on Food", "The Book on Drinks", "Chapters on Righteousness And Maintaining Good Relations With Relatives", "Chapters on Medicine", "Chapters On Inheritance", "Chapters On Wasaya (Wills and Testament)", "Chapters On Wala' And Gifts", "Chapters On Al-Qadar", "Chapters On Al-Fitan", "Chapters On Dreams", "Chapters On Witnesses", "Chapters On Zuhd", "Chapters on the description of the Day of Judgement, Ar-Riqaq, and Al-Wara'", "Chapters on the description of Paradise", "The Book on the Description of Hellfire", "The Book on Faith", "Chapters on Knowledge", "Chapters on Seeking Permission", "Chapters on Manners", "Chapters on Parables", "Chapters on The Virtues of the Qur'an", "Chapters on Recitation", "Chapters on Tafsir", "Chapters on Supplication", "Chapters on Virtues"]],
      ["ara-nasai", "سنن النسائي", ["The Book of Purification", "The Book of Water", "The Book of Menstruation and Istihadah", "The Book of Ghusl and Tayammum", "The Book of Salah", "The Book of the Times (of Prayer)", "The Book of the Adhan (The Call to Prayer)", "The Book of the Masjids", "The Book of the Qiblah", "The Book of Leading the Prayer (Al-Imamah)", "The Book of the Commencement of the Prayer", "The Book of The At-Tatbiq (Clasping One's Hands Together)", "The Book of Forgetfulness (In Prayer)", "The Book of Jumu'ah (Friday Prayer)", "The Book of Shortening the Prayer When Traveling", "The Book of Eclipses", "The Book of Praying for Rain (Al-Istisqa')", "The Book of the Fear Prayer", "The Book of the Prayer for the Two 'Eids", "The Book of Qiyam Al-Lail (The Night Prayer) and Voluntary Prayers During the Day", "The Book of Funerals", "The Book of Fasting", "The Book of Zakah", "The Book of Hajj", "The Book of Jihad", "The Book of Marriage", "The Book of Divorce", "The Book of Horses, Races and Shooting", "The Book of Endowments", "The Book of Wills", "The Book of Presents", "The Book of Gifts", "The Book of ar-Ruqba", "The Book of 'Umra", "The Book of Agriculture", "The Book of the Kind Treatment of Women", "The Book of Fighting [The Prohibition of Bloodshed]", "The Book of Distribution of Al-Fay'", "The Book of al-Bay'ah", "The Book of al-'Aqiqah", "The Book of al-Fara' and al-'Atirah", "The Book of Hunting and Slaughtering", "The Book of ad-Dahaya (Sacrifices)", "The Book of Financial Transactions", "The Book of Oaths (qasamah), Retaliation and Blood Money", "The Book of Cutting off the Hand of the Thief", "The Book Of Faith and its Signs", "The Book of Adornment", "The Book of the Etiquette of Judges", "The Book of Seeking Refuge with Allah", "The Book of Drinks"]],
      ["ara-ibnmajah", "سنن ابن ماجه", ["The Book of Purification and its Sunnah", "The Book of the Prayer", "The Book of the Adhan and the Sunnah Regarding It", "The Book On The Mosques And The Congregations", "Establishing the Prayer and the Sunnah Regarding Them", "Chapters Regarding Funerals", "Fasting", "The Chapters Regarding Zakat", "The Chapters on Marriage", "The Chapters on Divorce", "The Chapters on Expiation", "The Chapters on Business Transactions", "The Chapters on Rulings", "The Chapters on Gifts", "The Chapters on Charity", "The Chapters on Pawning", "The Chapters on Pre-emption", "The Chapters on Lost Property", "The Chapters on Manumission (of Slaves)", "The Chapters on Legal Punishments", "The Chapters on Blood Money", "The Chapters on Wills", "Chapters on Shares of Inheritance", "The Chapters on Jihad", "Chapters on Hajj Rituals", "Chapters on Sacrifices", "Chapters on Slaughtering", "Chapters on Hunting", " Chapters on Food", "Chapters on Drinks", "Chapters on Medicine", "Chapters on Dress", "Etiquette", "Supplication", "Interpretation of Dreams", "Tribulations", "Zuhd"]],
      ["ara-malik", "موطأ مالك", ["The Times of Prayer", "Purity", "Prayer", "Forgetfulness in Prayer", "Jumu'a", "Prayer in Ramadan", "Tahajjud", "Prayer in Congregation", "Shortening the Prayer", "The Two 'Ids", "The Fear Prayer", "The Eclipse Prayer", "Asking for Rain", "The Qibla", "The Qur'an", "Burials", "Zakat", "Fasting", "I'tikaf in Ramadan", "Hajj", "Jihad", "Vows and Oaths", "Sacrificial Animals", "Slaughtering Animals", "Game", "The 'Aqiqa", "Fara'id", "Marriage", "Divorce", "Suckling", "Business Transactions", "Qirad", "Sharecropping", "Renting Land", "Pre-emption in Property", "Judgements", "Wills and Testaments", "Setting Free and Wala'", "The Mukatab", "The Mudabbar", "Hudud", "Drinks", "Blood-Money", "The Oath of Qasama", "Madina", "The Decree", "Good Character", "Dress", "The Description of the Prophet, may Allah Bless Him and Grant Him Peace", "The Evil Eye", "Hair", "Visions", "Greetings", "General Subjects", "The Oath of Allegiance", "Speech", "Jahannam", "Sadaqa", "Knowledge", "The Supplication of the Unjustly Wronged", "The Names of the Prophet, may Allah Bless Him and Grant Him Peace"]],
      ["ara-nawawi", "الأربعون النووية", ["Forty Hadith of an-Nawawi"]]
    ];
    var BOOKS = [
      ["رياض الصالحين", "للإمام النووي — أبواب في الأخلاق والعبادات", "https://sunnah.com/riyadussalihin"],
      ["حصن المسلم", "أذكار وأدعية من الكتاب والسنة", "https://www.hisnmuslim.com/"],
      ["الأربعون النووية", "٤٢ حديثاً — يقرأ هنا في تبويب الحديث", "hadith:ara-nawawi"],
      ["صحيح البخاري", "يقرأ هنا في تبويب الحديث", "hadith:ara-bukhari"],
      ["صحيح مسلم", "يقرأ هنا في تبويب الحديث", "hadith:ara-muslim"],
      ["التفسير الميسر", "يقرأ هنا في تبويب التفسير", "tafsir:qc:16"],
      ["الموسوعة الحديثية — الدرر السنية", "بحث وتخريج الأحاديث", "https://dorar.net/hadith"],
      ["مكتبة إسلام ويب", "كتب إسلامية في التفسير والحديث والفقه والسيرة", "https://www.islamweb.net/ar/library/index.php"],
      ["القرآن الكريم — Quran.com", "مصحف وتفسير وتلاوات", "https://quran.com/ar"]
    ];
    var API = "https://api.alquran.cloud/v1";
    var HAPI = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/";
    var HAPI_MIRROR = "https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions/";
    function lsGet(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function fetchJSON(url, cacheKey) {
      if (cacheKey) { var c = lsGet(cacheKey); if (c) return Promise.resolve(c); }
      return fetch(url).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      }).catch(function (err) {
        /* jsDelivr refuses a few hadith-api files (package-size limit);
           the same pinned edition is mirrored on raw.githubusercontent. */
        if (url.indexOf(HAPI) !== 0) throw err;
        return fetch(HAPI_MIRROR + url.slice(HAPI.length)).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        });
      }).then(function (d) { if (cacheKey) lsSet(cacheKey, d); return d; });
    }
    /* ----- offline library: full Quran + full hadith books -----
       Precached in the background after the first online open into
       Cache Storage (prayer-library-v1, kept across app updates), so
       reading works with no internet. Audio/tafsir stay online. */
    var QURAN_FULL_URL = API + "/quran/quran-uthmani";
    var LIB_CACHE = "prayer-library-v1";
    var libState = { done: 0, total: 0, running: false, complete: false };
    var fullQuran = null;
    function libraryURLs() {
      var urls = [QURAN_FULL_URL];
      HADITH_BOOKS.forEach(function (b) {
        for (var i = 1; i <= b[2].length; i++)
          urls.push(HAPI + b[0] + "/sections/" + i + ".min.json");
      });
      return urls;
    }
    function paintLibStatus() {
      var el = panel.querySelector(".qoffline");
      if (!el) return;
      if (libState.complete)
        el.textContent = "✓ نص القرآن الكريم وكتب الحديث كاملة محفوظة على الجهاز وتعمل بدون إنترنت.";
      else if (libState.running)
        el.textContent = "جارٍ حفظ القرآن وكتب الحديث على الجهاز للقراءة بدون إنترنت… " +
          arNum(Math.round(100 * libState.done / Math.max(1, libState.total))) + "٪";
      else if (libState.total)
        el.textContent = "المحفوظ على الجهاز للقراءة بدون إنترنت: " +
          arNum(libState.done) + " من " + arNum(libState.total) +
          " — يكتمل الحفظ تلقائياً عند الاتصال بالإنترنت.";
      else
        el.textContent = "يُحفظ القرآن وكتب الحديث على الجهاز تلقائياً بعد أول فتح بالإنترنت، للقراءة بدون إنترنت.";
    }
    function precacheLibrary() {
      if (libState.running || !("caches" in window))
        return Promise.resolve(libState);
      if (!navigator.onLine) {
        var urls0 = libraryURLs(); libState.total = urls0.length;
        return caches.open(LIB_CACHE).then(function (c) { return c.keys(); })
          .then(function (keys) {
            var have = {}; keys.forEach(function (k) { have[k.url] = 1; });
            libState.done = urls0.filter(function (u) { return have[u]; }).length;
            libState.complete = libState.done >= libState.total;
            paintLibStatus(); return libState;
          }).catch(function () { return libState; });
      }
      libState.running = true;
      if (navigator.storage && navigator.storage.persist)
        navigator.storage.persist().catch(function () {});
      var urls = libraryURLs();
      libState.total = urls.length;
      return caches.open(LIB_CACHE).then(function (cache) {
        return cache.keys().then(function (keys) {
          var have = {};
          keys.forEach(function (k) { have[k.url] = 1; });
          var missing = urls.filter(function (u) { return !have[u]; });
          libState.done = urls.length - missing.length;
          paintLibStatus();
          var idx = 0;
          function worker() {
            if (idx >= missing.length) return Promise.resolve();
            var url = missing[idx++];
            return fetch(url).then(function (r) {
              if (r.ok) return r;
              throw new Error("HTTP " + r.status);
            }).catch(function (err) {
              if (url.indexOf(HAPI) !== 0) throw err;
              return fetch(HAPI_MIRROR + url.slice(HAPI.length)).then(function (r2) {
                if (!r2.ok) throw new Error("HTTP " + r2.status);
                return cache.put(url, r2.clone()).then(function () { return r2; });
              });
            }).then(function () { libState.done++; })
              .catch(function () { /* retry on next open */ })
              .then(function () { paintLibStatus(); return worker(); });
          }
          var pool = [];
          for (var i = 0; i < 6; i++) pool.push(worker());
          return Promise.all(pool);
        });
      }).then(function () {
        libState.running = false;
        libState.complete = libState.done >= libState.total;
        paintLibStatus();
        return libState;
      }).catch(function () {
        libState.running = false; paintLibStatus(); return libState;
      });
    }
    function surahFromFullText(n) {
      function pick(d) {
        var s = d && d.data && d.data.surahs && d.data.surahs[n - 1];
        return s ? { data: s } : null;
      }
      if (fullQuran) return Promise.resolve(pick(fullQuran));
      if (!("caches" in window)) return Promise.resolve(null);
      return caches.open(LIB_CACHE).then(function (c) {
        return c.match(QURAN_FULL_URL);
      }).then(function (hit) {
        if (!hit) return null;
        return hit.json().then(function (d) { fullQuran = d; return pick(d); });
      }).catch(function () { return null; });
    }
    function esc(s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }
    function arNum(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }

    var btn = document.createElement("button");
    btn.type = "button"; btn.id = "pwaQuran";
    btn.textContent = "📖 القرآن الكريم";
    btn.setAttribute("aria-haspopup", "dialog");
    document.body.appendChild(btn);

    var panel = document.createElement("div");
    panel.id = "qlib"; panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "القرآن الكريم والمكتبة الإسلامية");
    panel.innerHTML =
      '<div class="qhead">' +
        '<div class="qtitle">📖 القرآن الكريم والمكتبة الإسلامية</div>' +
        '<button type="button" class="qfs" aria-label="ملء الشاشة">⛶ ملء الشاشة</button>' +
        '<button type="button" class="qtheme" aria-label="خلفية القراءة">🌙 داكن</button>' +
        '<button type="button" class="qx" aria-label="إغلاق">✕ إغلاق</button>' +
      '</div>' +
      '<div class="qtabs" role="tablist">' +
        '<button type="button" data-tab="quran" class="on">القرآن</button>' +
        '<button type="button" data-tab="tafsir">التفسير</button>' +
        '<button type="button" data-tab="hadith">الحديث</button>' +
        '<button type="button" data-tab="books">كتب دينية</button>' +
        '<button type="button" data-tab="kids">🧒 قرآن كريم لتعليم الأطفال</button>' +
      '</div>' +
      '<div class="qbody"></div>' +
      '<div class="qfoot">المصادر: المصحف العثماني (مجمع الملك فهد)، والتفسير والتلاوات والحديث من مراجع موثوقة.</div>' +
      '<div class="qoffline"></div>' +
      '<div class="qaudiostatus" aria-live="polite"></div>';
    document.body.appendChild(panel);
    var body = panel.querySelector(".qbody");
    /* Reading background: light mushaf paper by default, toggle dark. */
    var themeBtn = panel.querySelector(".qtheme");
    function applyReadTheme(dark) {
      panel.classList.toggle("qdark", !!dark);
      themeBtn.textContent = dark ? "☀️ فاتح" : "🌙 داكن";
    }
    applyReadTheme(lsGet("qReadTheme") === "dark");
    themeBtn.addEventListener("click", function () {
      var dark = !panel.classList.contains("qdark");
      applyReadTheme(dark);
      lsSet("qReadTheme", dark ? "dark" : "light");
    });
    /* Full-screen reading (requested): panel fills viewport; toggle
       uses Fullscreen API where supported, choice remembered,
       default auto. iOS fallback: panel itself is 100dvw/100dvh. */
    var fsBtn = panel.querySelector(".qfs");
    function fsWanted() { return lsGet("qFullscreen") !== "off"; }
    function fsActive() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
    function paintFs() {
      var on = fsWanted();
      panel.classList.toggle("qfull", on);
      fsBtn.textContent = on ? "⛶ ملء الشاشة ✓" : "⛶ ملء الشاشة";
      fsBtn.setAttribute("aria-pressed", on ? "true" : "false");
    }
    function enterFs() {
      if (!fsWanted() || fsActive()) return;
      try {
        var r = panel.requestFullscreen ? panel.requestFullscreen() :
          (panel.webkitRequestFullscreen ? panel.webkitRequestFullscreen() : null);
        if (r && r.catch) r.catch(function () {});
      } catch (e) {}
    }
    function exitFs() {
      try {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch (e) {}
    }
    paintFs();
    fsBtn.addEventListener("click", function () {
      var on = !fsWanted();
      lsSet("qFullscreen", on ? "on" : "off");
      paintFs();
      if (on) enterFs(); else if (fsActive()) exitFs();
    });
    document.addEventListener("fullscreenchange", paintFs);
    var audio = new Audio();
    audio.preload = "auto";
    var state = {
      tab: "quran", surah: null, ayahs: [], globalStart: 1,
      reciter: lsGet("qReciter") || "ar.alafasy",
      tafsir: lsGet("qTafsir") || "qc:16",
      font: lsGet("qFont") || 30,
      playing: -1, continuous: false,
      hbook: null, hsection: null, hdata: null
    };

    /* Reading mushaf: LIMITED reciter set chosen by عبدالله only.
       These are also auto-downloaded first (after the selected one)
       so reading playback starts direct with no waiting. */
    var READING_RECITER_IDS = ["ar.mahermuaiqly", "mp3:islam-sobhi", "ar.saoodshuraym",
      "ar.abdurrahmaansudais", "mp3:hussam-abbadi", "mp3:raad-kurdi", "mp3:hazza-balushi",
      "mp3:yasser-dosari", "ar.alafasy", "mp3:badr-turki"];
    var KIDS_PRIORITY_IDS = ["mp3:minshawi-muallim", "mp3:husary-muallim",
      "mp3:ayman-swaid-muallim", "ar.minshawi", "ar.husary", "ar.aymanswoaid"];
    function readingReciters() {
      return READING_RECITER_IDS.map(function (id) {
        for (var i = 0; i < RECITERS.length; i++) if (RECITERS[i][0] === id) return RECITERS[i];
        return null;
      }).filter(Boolean);
    }
    function reciterOf(id) {
      for (var i = 0; i < RECITERS.length; i++) if (RECITERS[i][0] === id) return RECITERS[i];
      return RECITERS[2];
    }
    function reciterBitrate(id) { return reciterOf(id)[2]; }
    function audioURL(globalAyah) {
      return "https://cdn.islamic.network/quran/audio/" + reciterBitrate(state.reciter) +
        "/" + state.reciter + "/" + globalAyah + ".mp3";
    }
    /* Fast audio (عبدالله: السورة بتاخد وقت كتير): preload next ayahs,
       warm the SW audio cache on surah open, cache played audio so replay
       is instant/offline, loading indicator until first chunk plays. */
    var preloaders = [], warmed = {};
    function warmAudio(url) {
      if (!url || warmed[url]) return; warmed[url] = 1;
      try { fetch(url, { mode: "no-cors" }).catch(function () {}); } catch (e) {}
    }
    function preloadAudio(url) {
      if (!url) return;
      warmAudio(url);
      var a = new Audio(); a.preload = "auto"; a.src = url;
      preloaders.push(a); if (preloaders.length > 4) preloaders.shift();
    }
    function reciterSurahURL(r, n) {
      if (r[5] && r[5][n]) return r[5][n];
      return r[3] ? r[3] + ("00" + n).slice(-3) + ".mp3" : "";
    }
    function surahFileURL() {
      return reciterSurahURL(reciterOf(state.reciter), state.surah);
    }
    function preloadAhead(idx) {
      if (!reciterBitrate(state.reciter)) return;
      for (var k = 1; k <= 2; k++)
        if (idx + k < state.ayahs.length) preloadAudio(audioURL(state.globalStart + idx + k));
    }
    var audioLoading = false;
    function paintLoading() {
      var now = body.querySelector(".qnow");
      if (now && audioLoading) now.textContent = "⏳ جارٍ تحميل التلاوة…";
      var rnow = document.querySelector("#rmushaf .rnow");
      if (rnow && audioLoading) rnow.textContent = "⏳ جارٍ تحميل التلاوة…";
      if (!audioLoading) paintPlayer();
    }
    function audioErr(msg) {
      var rp = document.getElementById("rmushaf");
      var host = rp && !rp.hidden ? rp.querySelector(".rbody") : body;
      if (host) {
        host.querySelectorAll(".qerr").forEach(function (e) { e.remove(); });
        host.insertAdjacentHTML("afterbegin", '<div class="qerr">' + msg + "</div>");
      }
    }
    ["waiting", "loadstart"].forEach(function (ev) {
      audio.addEventListener(ev, function () {
        if (state.playing >= 0 && audio.readyState < 3) { audioLoading = true; paintLoading(); }
      });
    });
    ["playing", "canplay"].forEach(function (ev) {
      audio.addEventListener(ev, function () { audioLoading = false; paintPlayer(); });
    });
    function stopAudio() {
      audio.pause(); state.playing = -1; state.continuous = false; paintPlayer();
    }
    function playSurahFile() {
      var r = reciterOf(state.reciter);
      if (r[4] && r[4].indexOf(state.surah) !== -1) {
        audioErr("تلاوة " + esc(r[1]) + " لهذه السورة غير متوفرة في المصدر (متوفرة " +
          arNum(114 - r[4].length) + " سورة) — اختر قارئاً آخر لهذه السورة.");
        return;
      }
      state.playing = 0; state.continuous = false; audioLoading = true;
      audio.src = surahFileURL(); warmAudio(audio.src); paintLoading();
      audio.play().catch(function () {
        audioErr("تعذّر تشغيل الصوت — التلاوة تحتاج اتصالاً بالإنترنت.");
      });
      lsSet("qLastRead", { surah: state.surah, ayah: 1 });
      paintPlayer();
    }
    function playAyah(idx, continuous) {
      if (!state.ayahs.length || idx < 0 || idx >= state.ayahs.length) { stopAudio(); return; }
      if (!reciterBitrate(state.reciter)) { playSurahFile(); return; }
      state.playing = idx; state.continuous = !!continuous; audioLoading = true;
      audio.src = audioURL(state.globalStart + idx); warmAudio(audio.src);
      preloadAhead(idx); paintLoading();
      audio.play().catch(function () {
        audioErr("تعذّر تشغيل الصوت — التلاوة تحتاج اتصالاً بالإنترنت.");
      });
      lsSet("qLastRead", { surah: state.surah, ayah: idx + 1 });
      paintPlayer();
      var el = body.querySelector('[data-ayah="' + idx + '"]');
      if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
      var rel = document.querySelector('#rmushaf .rayah[data-ayah="' + idx + '"]');
      var rp2 = document.getElementById("rmushaf");
      if (rel && rp2 && !rp2.hidden) rel.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    audio.addEventListener("ended", function () {
      if (state.continuous && state.playing + 1 < state.ayahs.length) playAyah(state.playing + 1, true);
      else { state.playing = -1; state.continuous = false; paintPlayer(); }
    });
    function paintPlayer() {
      body.querySelectorAll(".qayah").forEach(function (el, i) {
        el.classList.toggle("playing", i === state.playing);
      });
      var pp = body.querySelector(".qplaypause");
      if (pp) pp.textContent = state.playing >= 0 && !audio.paused ? "⏸ إيقاف مؤقت" : "▶ تشغيل السورة";
      var now = body.querySelector(".qnow");
      if (now) now.textContent = state.playing >= 0
        ? "الآية " + arNum(state.playing + 1) + " من " + arNum(state.ayahs.length) : "";
      /* reading mushaf shares the same player/reciter/cache */
      document.querySelectorAll("#rmushaf .rayah").forEach(function (el, i) {
        el.classList.toggle("playing", i === state.playing);
      });
      var rpp = document.querySelector("#rmushaf .rplaypause");
      if (rpp) rpp.textContent = state.playing >= 0 && !audio.paused ? "⏸ إيقاف مؤقت" : "▶ تشغيل السورة";
      var rnow = document.querySelector("#rmushaf .rnow");
      if (rnow && !audioLoading) rnow.textContent = state.playing >= 0
        ? "الآية " + arNum(state.playing + 1) + " من " + arNum(state.ayahs.length) : "";
    }


    /* ----- Auto-download manager (عبدالله: «حمّل كل القراء وخلهم
       جاهزين، الواحد يفتح القرآن يشتغل direct ما ينتظر التحميل») -----
       Bundling every reciter into the app is impossible (gigabytes),
       so the app itself downloads them in the background with NO user
       tap: selected reciter first (complete), then every other
       reciter gradually, into prayer-audio-v1. Pauses offline and
       resumes by itself, low concurrency, skips what is already
       cached (resume across opens), stops honestly if the device
       storage fills. First time needs internet once in background;
       after that any surah plays direct from cache, offline. */
    var AUDIO_CACHE = "prayer-audio-v1";
    function reciterURLs(r) {
      var urls = [], g, n;
      if (r[2]) {
        for (g = 1; g <= 6236; g++)
          urls.push("https://cdn.islamic.network/quran/audio/" + r[2] + "/" + r[0] + "/" + g + ".mp3");
      } else if (r[3]) {
        for (n = 1; n <= 114; n++) {
          if (r[4] && r[4].indexOf(n) !== -1) continue;
          urls.push(reciterSurahURL(r, n));
        }
      }
      return urls;
    }
    var audioDL = { running: false, reciter: "", done: 0, total: 0,
      recitersDone: 0, recitersTotal: RECITERS.length,
      complete: false, paused: false, full: false, started: false };
    var audioDLPriority = null;
    function audioDLText() {
      if (audioDL.complete)
        return "✓ كل التلاوات محفوظة على الجهاز وتشتغل فوراً بدون إنترنت.";
      if (audioDL.full)
        return "⏳ تجهيز التلاوات: امتلأت مساحة الجهاز — المحفوظ منها يشتغل فوراً بدون إنترنت.";
      if (audioDL.paused)
        return "⏸ تجهيز التلاوات متوقف لعدم وجود إنترنت — يكمل تلقائياً عند عودته.";
      if (audioDL.running)
        return "⏳ جارٍ تجهيز التلاوات على الجهاز تلقائياً: " + audioDL.reciter + " " +
          arNum(audioDL.total ? Math.round(100 * audioDL.done / audioDL.total) : 0) +
          "٪ — اكتمل " + arNum(audioDL.recitersDone) + " من " +
          arNum(audioDL.recitersTotal) + " قارئاً. أول مرة فقط في الخلفية، وبعدها تشتغل فوراً بدون انتظار.";
      return "التلاوات تُجهّز تلقائياً على الجهاز عند أول فتح بالإنترنت، وبعدها تشتغل فوراً بدون انتظار.";
    }
    function paintAudioDL() {
      var el = panel.querySelector(".qaudiostatus");
      if (el) el.textContent = audioDLText();
      var rel = document.querySelector("#rmushaf .raudiostatus");
      if (rel) rel.textContent = audioDLText();
      var kel = document.querySelector("#kidsquran .kaudiostatus");
      if (kel) kel.textContent = audioDLText();
    }
    function waitOnline() {
      return new Promise(function (res) {
        if (navigator.onLine) return res();
        audioDL.paused = true; paintAudioDL();
        window.addEventListener("online", function h() {
          window.removeEventListener("online", h);
          audioDL.paused = false; paintAudioDL(); res();
        });
      });
    }
    function startAudioDownload() {
      if (audioDL.running || audioDL.complete || audioDL.full || !("caches" in window))
        return Promise.resolve(audioDL);
      audioDL.running = true; audioDL.started = true; paintAudioDL();
      if (navigator.storage && navigator.storage.persist)
        navigator.storage.persist().catch(function () {});
      return caches.open(AUDIO_CACHE).then(function (cache) {
        return cache.keys();
      }).then(function (keys) {
        var have = {};
        keys.forEach(function (k) { have[k.url] = 1; });
        var order = RECITERS.slice();
        order.sort(function (a, b) {
          function rank(r) {
            if (r[0] === state.reciter) return -1;
            var i = READING_RECITER_IDS.indexOf(r[0]);
            if (i !== -1) return i;
            var k = KIDS_PRIORITY_IDS.indexOf(r[0]);
            return k === -1 ? 100 : 20 + k;
          }
          return rank(a) - rank(b);
        });
        var saveData = !!(navigator.connection && navigator.connection.saveData);
        if (saveData) order = order.filter(function (r) { return r[0] === state.reciter; });
        audioDL.recitersTotal = RECITERS.length;
        audioDL.recitersDone = 0;
        var ri = 0;
        function nextReciter() {
          if (audioDLPriority) {
            for (var j = ri; j < order.length; j++) {
              if (order[j][0] === audioDLPriority) {
                var mv = order.splice(j, 1)[0];
                order.splice(ri, 0, mv);
                break;
              }
            }
            audioDLPriority = null;
          }
          if (ri >= order.length) {
            audioDL.running = false;
            audioDL.complete = !saveData && audioDL.recitersDone >= RECITERS.length;
            paintAudioDL();
            return audioDL;
          }
          var r = order[ri++];
          var all = reciterURLs(r);
          var urls = all.filter(function (u) { return !have[u]; });
          audioDL.reciter = r[1]; audioDL.total = all.length;
          audioDL.done = all.length - urls.length;
          paintAudioDL();
          if (!urls.length) { audioDL.recitersDone++; return nextReciter(); }
          var qi = 0, failed = 0;
          function worker() {
            if (audioDLPriority && audioDLPriority !== r[0]) return Promise.resolve();
            if (qi >= urls.length) return Promise.resolve();
            var u = urls[qi++];
            return waitOnline().then(function () {
              return fetch(u, { mode: "no-cors" });
            }).then(function () {
              have[u] = 1; audioDL.done++;
              if (audioDL.done % 10 === 0 || audioDL.done === audioDL.total) paintAudioDL();
            }).catch(function () { failed++; }).then(function () {
              if (audioDL.done % 25 === 0 && navigator.storage && navigator.storage.estimate)
                return navigator.storage.estimate().then(function (e) {
                  if (e.quota && e.usage / e.quota > 0.92) { audioDL.full = true; qi = urls.length; }
                }).catch(function () {});
            }).then(worker);
          }
          return Promise.all([worker(), worker()]).then(function () {
            if (audioDL.full) { audioDL.running = false; paintAudioDL(); return audioDL; }
            if (audioDLPriority && audioDLPriority !== r[0]) {
              ri--; /* this reciter resumes after the newly chosen one */
              return nextReciter();
            }
            if (!failed && audioDL.done >= audioDL.total) audioDL.recitersDone++;
            paintAudioDL();
            return nextReciter();
          });
        }
        return nextReciter();
      }).catch(function () {
        audioDL.running = false; paintAudioDL(); return audioDL;
      });
    }
    paintAudioDL();

    /* ----- Quran tab ----- */
    function surahOptions(sel) {
      return SURAHS.map(function (s, i) {
        return '<option value="' + (i + 1) + '"' + (i + 1 === sel ? " selected" : "") + ">" +
          arNum(i + 1) + " — سورة " + esc(s[0]) + "</option>";
      }).join("");
    }
    function showSurahList() {
      stopAudio(); state.surah = null; state.ayahs = [];
      var last = lsGet("qLastRead");
      var html = '<div class="qtools"><button type="button" class="qbtn qreadmushaf">📖 مصحف القراءة</button><button type="button" class="qbtn qkids">🧒 قرآن كريم لتعليم الأطفال</button><input type="search" class="qsearch" placeholder="ابحث باسم السورة أو رقمها…" aria-label="بحث عن سورة">' +
        (last ? '<button type="button" class="qbtn qresume">↩ متابعة: سورة ' +
          esc(SURAHS[last.surah - 1][0]) + " آية " + arNum(last.ayah) + "</button>" : "") +
        "</div><div class=\"qgrid\">";
      SURAHS.forEach(function (s, i) {
        html += '<button type="button" class="qsurah" data-surah="' + (i + 1) + '">' +
          '<span class="qnum">' + arNum(i + 1) + '</span><span class="qsname">سورة ' + esc(s[0]) + "</span>" +
          '<span class="qsmeta">' + (s[2] === "Meccan" ? "مكية" : "مدنية") + " • " + arNum(s[1]) + " آية</span></button>";
      });
      body.innerHTML = html + "</div>";
      body.querySelector(".qsearch").addEventListener("input", function (e) {
        var norm = function (t) {
          return t.replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, "")
                  .replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
        };
        var q = norm(e.target.value.trim());
        body.querySelectorAll(".qsurah").forEach(function (el) {
          var n = +el.getAttribute("data-surah");
          var show = !q || String(n) === q ||
            norm(SURAHS[n - 1][0]).indexOf(q) !== -1;
          el.style.display = show ? "" : "none";
        });
      });
      body.querySelectorAll(".qsurah").forEach(function (el) {
        el.addEventListener("click", function () { openSurah(+el.getAttribute("data-surah")); });
      });
      body.querySelector(".qreadmushaf").addEventListener("click", function () { close(); openMushaf(); });
      body.querySelector(".qkids").addEventListener("click", function () { close(); openKids(); });
      var resume = body.querySelector(".qresume");
      if (resume) resume.addEventListener("click", function () { openSurah(last.surah, last.ayah); });
    }
    function openSurah(n, gotoAyah) {
      state.surah = n;
      body.innerHTML = '<div class="qload">جارٍ تحميل سورة ' + esc(SURAHS[n - 1][0]) + "…</div>";
      surahFromFullText(n).then(function (full) {
        return full || fetchJSON(API + "/surah/" + n + "/quran-uthmani", "qSurah" + n);
      }).then(function (d) {
        var data = d.data;
        state.ayahs = data.ayahs;
        state.globalStart = data.ayahs[0].number;
        var recOpts = RECITERS.map(function (r) {
          return '<option value="' + r[0] + '"' + (r[0] === state.reciter ? " selected" : "") + ">" + esc(r[1]) + "</option>";
        }).join("");
        var html = '<div class="qtools">' +
          '<button type="button" class="qbtn qback">→ كل السور</button>' +
          '<select class="qsel qreciter" aria-label="القارئ">' + recOpts + "</select>" +
          '<button type="button" class="qbtn qplaypause">▶ تشغيل السورة</button>' +
          '<button type="button" class="qbtn qdownload">⬇️ تنزيل السورة</button>' +
          '<span class="qdlprog" aria-live="polite"></span>' +
          '<button type="button" class="qbtn qprev">⏮ الآية السابقة</button>' +
          '<button type="button" class="qbtn qnext">الآية التالية ⏭</button>' +
          '<button type="button" class="qbtn qfontdec" aria-label="تصغير الخط">أ−</button>' +
          '<button type="button" class="qbtn qfontinc" aria-label="تكبير الخط">أ+</button>' +
          '<span class="qnow"></span></div>' +
          '<h2 class="qsurahhead">سورة ' + esc(SURAHS[n - 1][0]) + "</h2>" +
          (n !== 1 && n !== 9 ? '<div class="qbasmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>' : "") +
          '<div class="qtext" style="font-size:' + state.font + 'px">';
        data.ayahs.forEach(function (a, i) {
          var text = a.text.replace(/^\ufeff/, "");
          if (i === 0 && n !== 1 && n !== 9) /* strip embedded basmala, shown as heading */
            text = text.replace(/^ب[\u064b-\u0652]*سْمِ\s+\S+\s+\S+\s+\S+\s+/, "");
          html += '<span class="qayah" data-ayah="' + i + '" tabindex="0" role="button" ' +
            'title="اضغط للاستماع — واضغط مطولاً أو زر التفسير للتفسير">' + esc(text) +
            ' <span class="qayahnum" data-digits="' + String(a.numberInSurah).length + '">' + arNum(a.numberInSurah) + "</span></span> " +
            '<button type="button" class="qtafsirbtn" data-tafsir="' + i + '" title="تفسير الآية">📚</button> ';
        });
        body.innerHTML = html + "</div>" +
          '<div class="qhint">اضغط الآية لسماعها بصوت القارئ المختار (أو تشغيل السورة كاملة إن لم تتوفر تلاوة آية آية لهذا القارئ)، وزر 📚 لقراءة تفسيرها. التلاوات بأصوات قراء متقنين بالتجويد، ويتتبع التظليل الآية المقروءة حيث تتوفر تلاوة آية آية.</div>';
        body.querySelector(".qback").addEventListener("click", showSurahList);
        body.querySelector(".qreciter").addEventListener("change", function (e) {
          state.reciter = e.target.value; lsSet("qReciter", state.reciter);
          audioDLPriority = state.reciter; startAudioDownload();
          if (state.playing >= 0) playAyah(state.playing, state.continuous);
          else if (reciterBitrate(state.reciter)) preloadAudio(audioURL(state.globalStart));
          else preloadAudio(surahFileURL());
          paintDownloaded();
        });
        body.querySelector(".qplaypause").addEventListener("click", function () {
          if (state.playing >= 0 && !audio.paused) { audio.pause(); paintPlayer(); }
          else if (state.playing >= 0 && audio.paused && audio.src) { audio.play().catch(function () {}); paintPlayer(); }
          else playAyah(0, true);
        });
        /* Preload first ayah / surah file immediately on open so play
           starts at once; download button caches whole surah offline. */
        if (reciterBitrate(state.reciter)) { preloadAudio(audioURL(state.globalStart)); preloadAhead(0); }
        else preloadAudio(surahFileURL());
        /* Prefetch next surah too, so moving on starts direct. */
        if (n < 114) {
          var nr = reciterOf(state.reciter);
          if (reciterBitrate(state.reciter))
            warmAudio("https://cdn.islamic.network/quran/audio/" + nr[2] + "/" + nr[0] + "/" +
              (state.globalStart + state.ayahs.length) + ".mp3");
          else if (nr[3] && !(nr[4] && nr[4].indexOf(n + 1) !== -1))
            warmAudio(reciterSurahURL(nr, n + 1));
        }
        startAudioDownload();
        var dlBtn = body.querySelector(".qdownload"), dlProg = body.querySelector(".qdlprog");
        function dlURLs() {
          if (!reciterBitrate(state.reciter)) return [surahFileURL()];
          var u = []; for (var i = 0; i < state.ayahs.length; i++) u.push(audioURL(state.globalStart + i));
          return u;
        }
        function paintDownloaded() {
          if (!window.caches) return;
          var urls = dlURLs();
          Promise.all(urls.map(function (u) { return caches.match(u); })).then(function (hits) {
            if (hits.every(Boolean)) { dlBtn.textContent = "✓ السورة محفوظة"; dlProg.textContent = "تشتغل بدون إنترنت"; }
          }).catch(function () {});
        }
        paintDownloaded();
        dlBtn.addEventListener("click", function () {
          var urls = dlURLs(), done = 0, failed = 0;
          dlBtn.disabled = true;
          dlProg.textContent = "⏳ جارٍ التنزيل ٠٪";
          var queue = urls.slice();
          function worker() {
            var u = queue.shift(); if (!u) return Promise.resolve();
            return fetch(u, { mode: "no-cors" }).catch(function () { failed++; }).then(function () {
              done++;
              dlProg.textContent = "⏳ جارٍ التنزيل " + arNum(Math.round(done * 100 / urls.length)) + "٪";
              return worker();
            });
          }
          Promise.all([worker(), worker(), worker()]).then(function () {
            dlBtn.disabled = false;
            if (failed) { dlProg.textContent = "تعذّر تنزيل بعض الآيات — أعد المحاولة بالإنترنت"; }
            else { dlBtn.textContent = "✓ السورة محفوظة"; dlProg.textContent = "تشتغل بدون إنترنت"; }
          });
        });
        body.querySelector(".qprev").addEventListener("click", function () {
          playAyah(Math.max(0, (state.playing < 0 ? 0 : state.playing - 1)), state.continuous);
        });
        body.querySelector(".qnext").addEventListener("click", function () {
          playAyah(Math.min(state.ayahs.length - 1, state.playing + 1), state.continuous);
        });
        function setFont(f) {
          state.font = Math.min(48, Math.max(20, f)); lsSet("qFont", state.font);
          body.querySelector(".qtext").style.fontSize = state.font + "px";
        }
        body.querySelector(".qfontinc").addEventListener("click", function () { setFont(state.font + 2); });
        body.querySelector(".qfontdec").addEventListener("click", function () { setFont(state.font - 2); });
        body.querySelectorAll(".qayah").forEach(function (el) {
          el.addEventListener("click", function () { playAyah(+el.getAttribute("data-ayah"), true); });
          el.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); playAyah(+el.getAttribute("data-ayah"), true); }
          });
        });
        body.querySelectorAll(".qtafsirbtn").forEach(function (el) {
          el.addEventListener("click", function () {
            showTafsir(n, +el.getAttribute("data-tafsir") + 1);
          });
        });
        if (gotoAyah && gotoAyah > 1) {
          var target = body.querySelector('[data-ayah="' + (gotoAyah - 1) + '"]');
          if (target) { target.classList.add("playing"); target.scrollIntoView({ block: "center" }); }
        }
        lsSet("qLastRead", { surah: n, ayah: gotoAyah || 1 });
      }).catch(function () {
        body.innerHTML = '<div class="qerr">تعذّر تحميل السورة — تحقق من الاتصال بالإنترنت ثم أعد المحاولة.</div>' +
          '<button type="button" class="qbtn qback">→ كل السور</button>';
        body.querySelector(".qback").addEventListener("click", showSurahList);
      });
    }

    /* ----- Tafsir tab ----- */
    function showTafsir(surah, ayah) {
      switchTab("tafsir");
      surah = surah || state.surah || 2; ayah = ayah || 255;
      if (ayah > SURAHS[surah - 1][1]) ayah = 1;
      var tOpts = TAFSIRS.map(function (t) {
        return '<option value="' + t[0] + '"' + (t[0] === state.tafsir ? " selected" : "") + ">" + esc(t[1]) + "</option>";
      }).join("");
      body.innerHTML = '<div class="qtools">' +
        '<select class="qsel qtsurah" aria-label="السورة">' + surahOptions(surah) + "</select>" +
        '<label>الآية <input type="number" class="qtayah" min="1" max="' + SURAHS[surah - 1][1] +
        '" value="' + ayah + '"></label>' +
        '<select class="qsel qttafsir" aria-label="كتاب التفسير">' + tOpts + "</select>" +
        '<button type="button" class="qbtn qtgo">عرض التفسير</button>' +
        '<button type="button" class="qbtn qtprev">الآية السابقة</button>' +
        '<button type="button" class="qbtn qtnext">الآية التالية</button></div>' +
        '<div class="qtafsirbody"><div class="qload">جارٍ التحميل…</div></div>';
      function load() {
        var s = +body.querySelector(".qtsurah").value;
        var a = Math.min(SURAHS[s - 1][1], Math.max(1, +body.querySelector(".qtayah").value || 1));
        body.querySelector(".qtayah").value = a;
        state.tafsir = body.querySelector(".qttafsir").value; lsSet("qTafsir", state.tafsir);
        var out = body.querySelector(".qtafsirbody");
        out.innerHTML = '<div class="qload">جارٍ التحميل…</div>';
        var tafsirPromise;
        if (state.tafsir.indexOf("qc:") === 0) {
          tafsirPromise = fetchJSON("https://api.quran.com/api/v4/tafsirs/" +
            state.tafsir.slice(3) + "/by_ayah/" + s + ":" + a,
            "qTafsir" + state.tafsir + ":" + s + ":" + a).then(function (d) {
              var tmp = document.createElement("div");
              tmp.innerHTML = (d.tafsir && d.tafsir.text) || "";
              return { data: { text: tmp.textContent } };
            });
        } else {
          tafsirPromise = fetchJSON(API + "/ayah/" + s + ":" + a + "/" + state.tafsir.slice(3),
            "qTafsir" + state.tafsir + ":" + s + ":" + a);
        }
        Promise.all([
          surahFromFullText(s).then(function (full) {
            return full ? { data: full.data.ayahs[a - 1] }
              : fetchJSON(API + "/ayah/" + s + ":" + a + "/quran-uthmani", "qAyah" + s + ":" + a);
          }),
          tafsirPromise
        ]).then(function (res) {
          var tname = TAFSIRS.filter(function (t) { return t[0] === state.tafsir; })[0][1];
          out.innerHTML = '<h2 class="qsurahhead">سورة ' + esc(SURAHS[s - 1][0]) +
            " — الآية " + arNum(a) + "</h2>" +
            '<div class="qayahtext">' + esc(res[0].data.text) + "</div>" +
            '<h3 class="qtafsirname">' + esc(tname) + "</h3>" +
            '<div class="qtafsirtext">' + esc(res[1].data.text) + "</div>";
        }).catch(function () {
          out.innerHTML = '<div class="qerr">تعذّر تحميل التفسير — تحقق من الاتصال بالإنترنت.</div>';
        });
      }
      body.querySelector(".qtgo").addEventListener("click", load);
      body.querySelector(".qttafsir").addEventListener("change", load);
      body.querySelector(".qtsurah").addEventListener("change", function (e) {
        body.querySelector(".qtayah").max = SURAHS[+e.target.value - 1][1];
        body.querySelector(".qtayah").value = 1; load();
      });
      body.querySelector(".qtprev").addEventListener("click", function () {
        var inp = body.querySelector(".qtayah");
        inp.value = Math.max(1, (+inp.value || 1) - 1); load();
      });
      body.querySelector(".qtnext").addEventListener("click", function () {
        var inp = body.querySelector(".qtayah");
        inp.value = (+inp.value || 1) + 1; load();
      });
      load();
    }

    /* ----- Hadith tab ----- */
    function showHadithBooks() {
      switchTab("hadith"); state.hbook = null;
      var html = '<div class="qgrid">';
      HADITH_BOOKS.forEach(function (b) {
        html += '<button type="button" class="qsurah" data-book="' + b[0] + '">' +
          '<span class="qsname">' + esc(b[1]) + '</span>' +
          '<span class="qsmeta">' + arNum(b[2].length) + " كتاباً / باباً</span></button>";
      });
      body.innerHTML = html + "</div>" +
        '<div class="qhint">اختر الكتاب ثم الباب، وستُحمَّل الأحاديث بالعربية. البحث داخل الباب المحمَّل متاح.</div>';
      body.querySelectorAll("[data-book]").forEach(function (el) {
        el.addEventListener("click", function () { showHadithSections(el.getAttribute("data-book")); });
      });
    }
    function bookOf(id) { return HADITH_BOOKS.filter(function (b) { return b[0] === id; })[0]; }
    function showHadithSections(id) {
      state.hbook = id;
      var b = bookOf(id);
      var html = '<div class="qtools"><button type="button" class="qbtn qback">→ كل كتب الحديث</button>' +
        '<strong class="qbookname">' + esc(b[1]) + "</strong></div><div class=\"qgrid\">";
      b[2].forEach(function (name, i) {
        html += '<button type="button" class="qsurah" data-sec="' + (i + 1) + '">' +
          '<span class="qnum">' + arNum(i + 1) + '</span><span class="qsname" dir="auto">' + esc(name) + "</span></button>";
      });
      body.innerHTML = html + "</div>";
      body.querySelector(".qback").addEventListener("click", showHadithBooks);
      body.querySelectorAll("[data-sec]").forEach(function (el) {
        el.addEventListener("click", function () { openHadithSection(id, +el.getAttribute("data-sec")); });
      });
    }
    function openHadithSection(id, sec) {
      switchTab("hadith"); state.hbook = id; state.hsection = sec;
      var b = bookOf(id);
      body.innerHTML = '<div class="qload">جارٍ تحميل ' + esc(b[1]) + "…</div>";
      fetchJSON(HAPI + id + "/sections/" + sec + ".min.json", "qHadith" + id + ":" + sec)
        .then(function (d) {
          state.hdata = d.hadiths || [];
          var html = '<div class="qtools">' +
            '<button type="button" class="qbtn qback">→ أبواب ' + esc(b[1]) + "</button>" +
            '<input type="search" class="qsearch qhsearch" placeholder="ابحث في هذا الباب أو برقم الحديث…" aria-label="بحث في الباب">' +
            "</div>" +
            '<h2 class="qsurahhead">' + esc(b[1]) + " — " + esc(b[2][sec - 1] || "") + "</h2>" +
            '<div class="qhadithlist">';
          state.hdata.forEach(function (h) {
            var grades = (h.grades || []).map(function (g) {
              return esc(g.name) + ": " + esc(g.grade);
            }).join(" • ");
            html += '<article class="qhadith" data-num="' + h.hadithnumber + '">' +
              '<div class="qhmeta">حديث رقم ' + arNum(h.hadithnumber) +
              (grades ? ' <span class="qhgrade">' + grades + "</span>" : "") + "</div>" +
              '<div class="qhtext">' + esc(h.text) + "</div></article>";
          });
          body.innerHTML = html + "</div>";
          body.querySelector(".qback").addEventListener("click", function () { showHadithSections(id); });
          body.querySelector(".qhsearch").addEventListener("input", function (e) {
            var q = e.target.value.trim();
            body.querySelectorAll(".qhadith").forEach(function (el, i) {
              var h = state.hdata[i];
              var show = !q || String(h.hadithnumber) === q || h.text.indexOf(q) !== -1;
              el.style.display = show ? "" : "none";
            });
          });
        }).catch(function () {
          body.innerHTML = '<div class="qerr">تعذّر تحميل الأحاديث — تحقق من الاتصال بالإنترنت.</div>' +
            '<button type="button" class="qbtn qback">→ أبواب الكتاب</button>';
          body.querySelector(".qback").addEventListener("click", function () { showHadithSections(id); });
        });
    }

    /* ----- Books tab ----- */
    function showBooks() {
      switchTab("books");
      var html = '<div class="qgrid qbooks">';
      BOOKS.forEach(function (b) {
        var internal = b[2].indexOf("hadith:") === 0 || b[2].indexOf("tafsir:") === 0;
        html += '<button type="button" class="qsurah qbook" data-target="' + esc(b[2]) + '">' +
          '<span class="qsname">📗 ' + esc(b[0]) + "</span>" +
          '<span class="qsmeta">' + esc(b[1]) + (internal ? "" : " — رابط خارجي ↗") + "</span></button>";
      });
      body.innerHTML = html + "</div>";
      body.querySelectorAll(".qbook").forEach(function (el) {
        el.addEventListener("click", function () {
          var t = el.getAttribute("data-target");
          if (t.indexOf("hadith:") === 0) { switchTab("hadith"); showHadithSections(t.slice(7)); }
          else if (t.indexOf("tafsir:") === 0) { state.tafsir = t.slice(7); lsSet("qTafsir", state.tafsir); showTafsir(1, 1); }
          else window.open(t, "_blank", "noopener");
        });
      });
    }

    function switchTab(tab) {
      state.tab = tab;
      panel.querySelectorAll(".qtabs button").forEach(function (el) {
        el.classList.toggle("on", el.getAttribute("data-tab") === tab);
      });
    }
    panel.querySelectorAll(".qtabs button").forEach(function (el) {
      el.addEventListener("click", function () {
        var tab = el.getAttribute("data-tab");
        switchTab(tab);
        if (tab === "quran") showSurahList();
        else if (tab === "tafsir") showTafsir();
        else if (tab === "hadith") showHadithBooks();
        else if (tab === "kids") { close(); openKids(); }
        else showBooks();
      });
    });
    function open() {
      panel.hidden = false; panel.classList.add("open");
      paintFs(); enterFs();
      paintLibStatus(); precacheLibrary(); paintAudioDL(); startAudioDownload();
      switchTab("quran"); showSurahList();
      var first = panel.querySelector(".qtabs button");
      if (first) first.focus();
    }
    function close() {
      stopAudio(); if (fsActive()) exitFs(); panel.hidden = true; panel.classList.remove("open"); btn.focus();
    }
    btn.addEventListener("click", open);
    panel.querySelector(".qx").addEventListener("click", close);
    document.addEventListener("keydown", function (e) {
      if (!panel.hidden && (e.key === "Escape" || e.keyCode === 461 || e.keyCode === 10009)) {
        e.preventDefault(); e.stopPropagation(); close();
      }
    }, true);

    /* ----- مصحف القراءة: second mushaf, reading + recitation -----
       عبدالله: «مصحف للقراءة فقط يملي الشاشة، لما تفتحه يطلع من
       المنصة ويملي الشاشة» — in addition to the listening/tafsir
       Quran above. Clean page-like full-screen reader: surah
       list/search, Uthmani text (embedded Amiri Quran), oval ayah
       medallions, last-read resume, font size, light/dark, offline
       from the cached full text. عبدالله asked for recitation here
       too: same 41 reciters, shared choice/cache/auto-download,
       tap ayah plays, highlight follows. No tafsir controls. */
    var rbtn = document.createElement("button");
    rbtn.type = "button"; rbtn.id = "pwaReadMushaf";
    rbtn.textContent = "📖 مصحف القراءة";
    rbtn.setAttribute("aria-haspopup", "dialog");
    document.body.appendChild(rbtn);
    var rpanel = document.createElement("div");
    rpanel.id = "rmushaf"; rpanel.hidden = true;
    rpanel.setAttribute("role", "dialog");
    rpanel.setAttribute("aria-label", "مصحف القراءة");
    rpanel.innerHTML =
      '<div class="rhead">' +
        '<div class="rtitle">📖 مصحف القراءة</div>' +
        '<button type="button" class="rtheme" aria-label="خلفية القراءة">🌙 داكن</button>' +
        '<button type="button" class="rx" aria-label="إغلاق">✕ إغلاق</button>' +
      '</div><div class="rbody"></div>';
    document.body.appendChild(rpanel);
    var rbody = rpanel.querySelector(".rbody");
    var rstate = { surah: null, font: lsGet("qMushafFont") || 32, ayahs: [], globalStart: 1 };
    function rApplyTheme(dark) {
      rpanel.classList.toggle("rdark", !!dark);
      rpanel.querySelector(".rtheme").textContent = dark ? "☀️ فاتح" : "🌙 داكن";
    }
    rApplyTheme(lsGet("qReadTheme") === "dark");
    rpanel.querySelector(".rtheme").addEventListener("click", function () {
      var dark = !rpanel.classList.contains("rdark");
      rApplyTheme(dark); applyReadTheme(dark);
      lsSet("qReadTheme", dark ? "dark" : "light");
    });
    function rNorm(t) {
      return t.replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, "")
              .replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
    }
    function rShowList() {
      stopAudio();
      rstate.surah = null; rstate.ayahs = [];
      var last = lsGet("qMushafLast") || lsGet("qLastRead");
      var html = '<div class="rtools"><input type="search" class="rsearch" placeholder="ابحث باسم السورة أو رقمها…" aria-label="بحث عن سورة">' +
        (last && SURAHS[last.surah - 1] ? '<button type="button" class="rbtn2 rresume">↩ متابعة القراءة: سورة ' +
          esc(SURAHS[last.surah - 1][0]) + " آية " + arNum(last.ayah) + "</button>" : "") +
        '</div><div class="rgrid">';
      SURAHS.forEach(function (sur, i) {
        html += '<button type="button" class="rsurah" data-surah="' + (i + 1) + '">' +
          '<span class="rnum">' + arNum(i + 1) + '</span><span class="rsname">سورة ' + esc(sur[0]) + "</span>" +
          '<span class="rsmeta">' + (sur[2] === "Meccan" ? "مكية" : "مدنية") + " • " + arNum(sur[1]) + " آية</span></button>";
      });
      rbody.innerHTML = html + "</div>";
      rbody.scrollTop = 0;
      rbody.querySelector(".rsearch").addEventListener("input", function (e) {
        var q = rNorm(e.target.value.trim());
        rbody.querySelectorAll(".rsurah").forEach(function (el) {
          var n = +el.getAttribute("data-surah");
          el.style.display = (!q || String(n) === q || rNorm(SURAHS[n - 1][0]).indexOf(q) !== -1) ? "" : "none";
        });
      });
      rbody.querySelectorAll(".rsurah").forEach(function (el) {
        el.addEventListener("click", function () { rOpenSurah(+el.getAttribute("data-surah")); });
      });
      var res = rbody.querySelector(".rresume");
      if (res) res.addEventListener("click", function () { rOpenSurah(last.surah, last.ayah); });
    }
    function rOpenSurah(n, gotoAyah) {
      rstate.surah = n;
      rbody.innerHTML = '<div class="rload">جارٍ تحميل سورة ' + esc(SURAHS[n - 1][0]) + "…</div>";
      surahFromFullText(n).then(function (full) {
        return full || fetchJSON(API + "/surah/" + n + "/quran-uthmani", "qSurah" + n);
      }).then(function (d) {
        if (rstate.surah !== n) return;
        var data = d.data;
        rstate.ayahs = data.ayahs;
        rstate.globalStart = data.ayahs[0].number;
        /* shared player/cache/download; reciter limited to عبدالله's set */
        state.surah = n; state.ayahs = data.ayahs; state.globalStart = rstate.globalStart;
        if (READING_RECITER_IDS.indexOf(state.reciter) === -1) {
          state.reciter = lsGet("qMushafReciter") || "ar.mahermuaiqly";
          if (READING_RECITER_IDS.indexOf(state.reciter) === -1) state.reciter = "ar.mahermuaiqly";
        }
        var rRecOpts = readingReciters().map(function (r) {
          return '<option value="' + r[0] + '"' + (r[0] === state.reciter ? " selected" : "") + ">" + esc(r[1]) + "</option>";
        }).join("");
        var html = '<div class="rtools">' +
          '<button type="button" class="rbtn2 rback">→ كل السور</button>' +
          '<select class="rbtn2 rsel rreciter" aria-label="القارئ">' + rRecOpts + "</select>" +
          '<button type="button" class="rbtn2 rplaypause">▶ تشغيل السورة</button>' +
          '<button type="button" class="rbtn2 rdownload">⬇️ تنزيل السورة</button>' +
          '<span class="rdlprog" aria-live="polite"></span>' +
          '<button type="button" class="rbtn2 rprevayah">⏮ الآية السابقة</button>' +
          '<button type="button" class="rbtn2 rnextayah">الآية التالية ⏭</button>' +
          (n > 1 ? '<button type="button" class="rbtn2 rprev">→ السورة السابقة</button>' : "") +
          (n < 114 ? '<button type="button" class="rbtn2 rnext">السورة التالية ←</button>' : "") +
          '<button type="button" class="rbtn2 rfontdec" aria-label="تصغير الخط">أ−</button>' +
          '<button type="button" class="rbtn2 rfontinc" aria-label="تكبير الخط">أ+</button>' +
          '<span class="rnow"></span></div>' +
          '<div class="raudiostatus" aria-live="polite"></div>' +
          '<div class="rpage"><h2 class="rsurahhead">سورة ' + esc(SURAHS[n - 1][0]) + "</h2>" +
          (n !== 1 && n !== 9 ? '<div class="rbasmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>' : "") +
          '<div class="rtext" style="font-size:' + rstate.font + 'px">';
        data.ayahs.forEach(function (a, i) {
          var text = a.text.replace(/^\ufeff/, "");
          if (i === 0 && n !== 1 && n !== 9)
            text = text.replace(/^ب[\u064b-\u0652]*سْمِ\s+\S+\s+\S+\s+\S+\s+/, "");
          html += '<span class="rayah" data-ayah="' + i + '">' + esc(text) +
            ' <span class="qayahnum" data-digits="' + String(a.numberInSurah).length + '">' + arNum(a.numberInSurah) + "</span></span> ";
        });
        rbody.innerHTML = html + "</div></div>";
        rbody.scrollTop = 0;
        rbody.querySelector(".rback").addEventListener("click", rShowList);
        var pv = rbody.querySelector(".rprev"), nx = rbody.querySelector(".rnext");
        if (pv) pv.addEventListener("click", function () { stopAudio(); rOpenSurah(n - 1); });
        if (nx) nx.addEventListener("click", function () { stopAudio(); rOpenSurah(n + 1); });
        function setRFont(f) {
          rstate.font = Math.min(52, Math.max(22, f)); lsSet("qMushafFont", rstate.font);
          rbody.querySelector(".rtext").style.fontSize = rstate.font + "px";
        }
        rbody.querySelector(".rfontinc").addEventListener("click", function () { setRFont(rstate.font + 2); });
        rbody.querySelector(".rfontdec").addEventListener("click", function () { setRFont(rstate.font - 2); });
        rbody.querySelectorAll(".rayah").forEach(function (el) {
          el.setAttribute("tabindex", "0"); el.setAttribute("role", "button");
          el.setAttribute("title", "اضغط للاستماع");
          function tap() {
            rbody.querySelectorAll(".rayah.mark").forEach(function (m) { m.classList.remove("mark"); });
            el.classList.add("mark");
            lsSet("qMushafLast", { surah: n, ayah: +el.getAttribute("data-ayah") + 1 });
            playAyah(+el.getAttribute("data-ayah"), true);
          }
          el.addEventListener("click", tap);
          el.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(); }
          });
        });
        /* recitation controls: shared reciter/cache/auto-download */
        paintAudioDL(); startAudioDownload();
        if (reciterBitrate(state.reciter)) { preloadAudio(audioURL(state.globalStart)); preloadAhead(0); }
        else preloadAudio(surahFileURL());
        if (n < 114) {
          var nr2 = reciterOf(state.reciter);
          if (reciterBitrate(state.reciter))
            warmAudio("https://cdn.islamic.network/quran/audio/" + nr2[2] + "/" + nr2[0] + "/" +
              (state.globalStart + state.ayahs.length) + ".mp3");
          else if (nr2[3] && !(nr2[4] && nr2[4].indexOf(n + 1) !== -1))
            warmAudio(reciterSurahURL(nr2, n + 1));
        }
        var rDlBtn = rbody.querySelector(".rdownload"), rDlProg = rbody.querySelector(".rdlprog");
        function rDlURLs() {
          if (!reciterBitrate(state.reciter)) return [surahFileURL()];
          var u = []; for (var i = 0; i < state.ayahs.length; i++) u.push(audioURL(state.globalStart + i));
          return u;
        }
        function rPaintDownloaded() {
          if (!window.caches) return;
          var urls = rDlURLs();
          Promise.all(urls.map(function (u) { return caches.match(u); })).then(function (hits) {
            if (hits.every(Boolean) && rDlBtn.isConnected) {
              rDlBtn.textContent = "✓ السورة محفوظة"; rDlProg.textContent = "تشتغل بدون إنترنت";
            }
          }).catch(function () {});
        }
        rPaintDownloaded();
        rbody.querySelector(".rreciter").addEventListener("change", function (e) {
          state.reciter = e.target.value; lsSet("qReciter", state.reciter); lsSet("qMushafReciter", state.reciter);
          audioDLPriority = state.reciter; startAudioDownload();
          rDlBtn.textContent = "⬇️ تنزيل السورة"; rDlProg.textContent = "";
          if (state.playing >= 0) playAyah(state.playing, state.continuous);
          else if (reciterBitrate(state.reciter)) preloadAudio(audioURL(state.globalStart));
          else preloadAudio(surahFileURL());
          rPaintDownloaded();
        });
        rbody.querySelector(".rplaypause").addEventListener("click", function () {
          if (state.playing >= 0 && !audio.paused) { audio.pause(); paintPlayer(); }
          else if (state.playing >= 0 && audio.paused && audio.src) { audio.play().catch(function () {}); paintPlayer(); }
          else playAyah(0, true);
        });
        rbody.querySelector(".rprevayah").addEventListener("click", function () {
          playAyah(Math.max(0, (state.playing < 0 ? 0 : state.playing - 1)), state.continuous);
        });
        rbody.querySelector(".rnextayah").addEventListener("click", function () {
          playAyah(Math.min(state.ayahs.length - 1, state.playing + 1), state.continuous);
        });
        rDlBtn.addEventListener("click", function () {
          var urls = rDlURLs(), done = 0, failed = 0;
          rDlBtn.disabled = true;
          rDlProg.textContent = "⏳ جارٍ التنزيل ٠٪";
          var queue = urls.slice();
          function worker() {
            var u = queue.shift(); if (!u) return Promise.resolve();
            return fetch(u, { mode: "no-cors" }).catch(function () { failed++; }).then(function () {
              done++;
              rDlProg.textContent = "⏳ جارٍ التنزيل " + arNum(Math.round(done * 100 / urls.length)) + "٪";
              return worker();
            });
          }
          Promise.all([worker(), worker(), worker()]).then(function () {
            rDlBtn.disabled = false;
            if (failed) { rDlProg.textContent = "تعذّر تنزيل بعض الآيات — أعد المحاولة بالإنترنت"; }
            else { rDlBtn.textContent = "✓ السورة محفوظة"; rDlProg.textContent = "تشتغل بدون إنترنت"; }
          });
        });
        paintPlayer();
        lsSet("qMushafLast", { surah: n, ayah: gotoAyah || 1 });
        if (gotoAyah && gotoAyah > 1) {
          var target = rbody.querySelector('[data-ayah="' + (gotoAyah - 1) + '"]');
          if (target) { target.classList.add("mark"); target.scrollIntoView({ block: "center" }); }
        }
      }).catch(function () {
        rbody.innerHTML = '<div class="rerr">تعذّر تحميل السورة — تحقق من الاتصال بالإنترنت ثم أعد المحاولة. ' +
          'بعد أول حفظ كامل على الجهاز تعمل القراءة بدون إنترنت.</div>' +
          '<button type="button" class="rbtn2 rback">→ كل السور</button>';
        rbody.querySelector(".rback").addEventListener("click", rShowList);
      });
    }
    /* remember where reading stopped while scrolling */
    var rScrollTick = false;
    rbody.addEventListener("scroll", function () {
      if (!rstate.surah || rScrollTick) return;
      rScrollTick = true;
      setTimeout(function () {
        rScrollTick = false;
        if (!rstate.surah) return;
        var top = rbody.getBoundingClientRect().top, cur = 1;
        rbody.querySelectorAll(".rayah").forEach(function (el) {
          if (el.getBoundingClientRect().top <= top + 120) cur = +el.getAttribute("data-ayah") + 1;
        });
        lsSet("qMushafLast", { surah: rstate.surah, ayah: cur });
      }, 400);
    });
    function openMushaf() {
      rpanel.hidden = false; rpanel.classList.add("open");
      rApplyTheme(lsGet("qReadTheme") === "dark");
      try {
        var r = rpanel.requestFullscreen ? rpanel.requestFullscreen() :
          (rpanel.webkitRequestFullscreen ? rpanel.webkitRequestFullscreen() : null);
        if (r && r.catch) r.catch(function () {});
      } catch (e) {}
      precacheLibrary(); startAudioDownload();
      rShowList();
    }
    function closeMushaf() {
      stopAudio();
      if (fsActive()) exitFs();
      rpanel.hidden = true; rpanel.classList.remove("open"); rbtn.focus();
    }
    rbtn.addEventListener("click", openMushaf);
    rpanel.querySelector(".rx").addEventListener("click", closeMushaf);
    document.addEventListener("keydown", function (e) {
      if (!rpanel.hidden && (e.key === "Escape" || e.keyCode === 461 || e.keyCode === 10009)) {
        e.preventDefault(); e.stopPropagation(); closeMushaf();
      }
    }, true);
    /* ----- 🧒 قرآن كريم لتعليم الأطفال -----
       عبدالله: تبويب لتعليم الأطفال بالمصحف المعلّم (المنشاوي/الحصري/
       أيمن سويد — الأطفال يرددون خلف الشيخ، mp3quran 114 سورة،
       verified Range 206)، تشغيل تلقائي آية آية، تكرار الآية
       ١/٣/٥، تظليل الآية، وتظليل كلمة كلمة فقط حيث توجد توقيتات
       حقيقية من Quran.com (الحصري المعلّم recitation 12 والمنشاوي
       المرتل 9 — segments حقيقية، لا توقيت مزيّف). خط كبير واضح
       وأزرار بسيطة للطفل، تنزيل السورة وكاش صوت مشترك. */
    var KIDS_RECITERS = [
      { id: "qc12", name: "محمود خليل الحصري — المصحف المعلّم 🧒 كلمة كلمة", mode: "qc", qc: 12,
        ayahBase: "https://mirrors.quranicaudio.com/everyayah/Husary_Muallim_128kbps/" },
      { id: "mp3:minshawi-muallim", name: "محمد صديق المنشاوي — المصحف المعلّم 🧒", mode: "surah",
        server: "https://cdn.mp3quran.net/audio/muhammad-minshawi/r3/" },
      { id: "qc9", name: "محمد صديق المنشاوي — مرتل كلمة كلمة", mode: "qc", qc: 9,
        ayahBase: "https://verses.quran.com/Minshawi/Murattal/mp3/" },
      { id: "mp3:husary-muallim", name: "محمود خليل الحصري — المصحف المعلّم 🧒 (سورة كاملة)", mode: "surah",
        server: "https://cdn.mp3quran.net/audio/mahmoud-husary/r6/" },
      { id: "mp3:ayman-swaid-muallim", name: "أيمن رشدي سويد — المصحف المعلّم 🧒", mode: "surah",
        server: "https://cdn.mp3quran.net/audio/ayman-rushdi-swaid/r1/" },
      { id: "ar.minshawi", name: "محمد صديق المنشاوي — آية آية", mode: "ayah", bitrate: 128 },
      { id: "ar.husary", name: "محمود خليل الحصري — آية آية", mode: "ayah", bitrate: 128 },
      { id: "ar.aymanswoaid", name: "أيمن سويد — آية آية", mode: "ayah", bitrate: 64 }
    ];
    var kbtn = document.createElement("button");
    kbtn.type = "button"; kbtn.id = "pwaKidsQuran";
    kbtn.textContent = "🧒 قرآن الأطفال";
    kbtn.setAttribute("aria-haspopup", "dialog");
    document.body.appendChild(kbtn);
    var kpanel = document.createElement("div");
    kpanel.id = "kidsquran"; kpanel.hidden = true;
    kpanel.setAttribute("role", "dialog");
    kpanel.setAttribute("aria-label", "قرآن كريم لتعليم الأطفال");
    kpanel.innerHTML =
      '<div class="khead">' +
        '<div class="ktitle">🧒 قرآن كريم لتعليم الأطفال</div>' +
        '<button type="button" class="kx" aria-label="إغلاق">✕ إغلاق</button>' +
      '</div><div class="kbody"></div>';
    document.body.appendChild(kpanel);
    var kbody = kpanel.querySelector(".kbody");
    var kaudio = new Audio(); kaudio.preload = "auto";
    var kstate = { surah: null, ayahs: [], globalStart: 1, playing: -1,
      reciter: lsGet("qKidsReciter") || "qc12",
      repeat: lsGet("qKidsRepeat") || 3, repeatLeft: 0,
      font: lsGet("qKidsFont") || 40, segments: null, timer: null };
    function kidsReciter() {
      for (var i = 0; i < KIDS_RECITERS.length; i++)
        if (KIDS_RECITERS[i].id === kstate.reciter) return KIDS_RECITERS[i];
      return KIDS_RECITERS[0];
    }
    function pad3(n) { return ("00" + n).slice(-3); }
    function kidsAyahURL(idx) {
      var r = kidsReciter();
      if (r.mode === "qc") return r.ayahBase + pad3(kstate.surah) + pad3(idx + 1) + ".mp3";
      if (r.mode === "ayah")
        return "https://cdn.islamic.network/quran/audio/" + r.bitrate + "/" + r.id + "/" +
          (kstate.globalStart + idx) + ".mp3";
      return r.server + pad3(kstate.surah) + ".mp3";
    }
    function kidsURLs() {
      var r = kidsReciter();
      if (r.mode === "surah") return [kidsAyahURL(0)];
      var u = []; for (var i = 0; i < kstate.ayahs.length; i++) u.push(kidsAyahURL(i));
      return u;
    }
    function kPaint() {
      kbody.querySelectorAll(".kayah").forEach(function (el, i) {
        el.classList.toggle("playing", i === kstate.playing);
      });
      var pp = kbody.querySelector(".kplaypause");
      if (pp) pp.textContent = kstate.playing >= 0 && !kaudio.paused ? "⏸ إيقاف" : "▶ شغّل وردّد";
      var now = kbody.querySelector(".know");
      if (now) now.textContent = kstate.playing >= 0
        ? "الآية " + arNum(kstate.playing + 1) + " من " + arNum(kstate.ayahs.length) +
          (kstate.repeat > 1 ? " — التكرار " + arNum(kstate.repeat - kstate.repeatLeft + 1) +
            " من " + arNum(kstate.repeat) : "")
        : "";
    }
    function kStop() {
      if (kstate.timer) { clearTimeout(kstate.timer); kstate.timer = null; }
      kaudio.pause(); kstate.playing = -1; kstate.repeatLeft = 0; kPaint();
      kbody.querySelectorAll(".kword.playing").forEach(function (w) { w.classList.remove("playing"); });
    }
    function kPlay(idx) {
      if (!kstate.ayahs.length || idx < 0 || idx >= kstate.ayahs.length) { kStop(); return; }
      audio.pause();
      kstate.playing = idx;
      kaudio.src = kidsAyahURL(idx); warmAudio(kaudio.src);
      if (idx + 1 < kstate.ayahs.length && kidsReciter().mode !== "surah")
        preloadAudio(kidsAyahURL(idx + 1));
      var ke = kbody.querySelector(".kerr"); if (ke) ke.textContent = "";
      kaudio.play().catch(function () {
        var e = kbody.querySelector(".kerr");
        if (e) e.textContent = "تعذّر تشغيل الصوت — التلاوة تحتاج اتصالاً بالإنترنت أول مرة.";
      });
      lsSet("qKidsLast", { surah: kstate.surah, ayah: idx + 1 });
      kPaint();
      var el = kbody.querySelector('.kayah[data-ayah="' + idx + '"]');
      if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    /* word-by-word: REAL Quran.com segments only */
    kaudio.addEventListener("timeupdate", function () {
      var r = kidsReciter();
      if (r.mode !== "qc" || !kstate.segments || kstate.playing < 0) return;
      var seg = kstate.segments[kstate.playing];
      if (!seg) return;
      var t = kaudio.currentTime * 1000, wi = -1;
      for (var i = 0; i < seg.length; i++)
        if (t >= seg[i][2] && t < seg[i][3]) { wi = seg[i][0]; break; }
      var el = kbody.querySelector('.kayah[data-ayah="' + kstate.playing + '"]');
      if (!el) return;
      el.querySelectorAll(".kword").forEach(function (w, i) {
        w.classList.toggle("playing", i === wi);
      });
    });
    kaudio.addEventListener("ended", function () {
      if (kidsReciter().mode === "surah") { kStop(); return; }
      if (kstate.repeatLeft > 0) {
        kstate.repeatLeft--; kPaint();
        /* pause so the child repeats after the sheikh */
        kstate.timer = setTimeout(function () {
          if (kstate.playing >= 0) kPlay(kstate.playing);
        }, 1200);
        return;
      }
      if (kstate.playing + 1 < kstate.ayahs.length) {
        kstate.repeatLeft = kstate.repeat - 1;
        kstate.timer = setTimeout(function () {
          if (kstate.playing >= 0) kPlay(kstate.playing + 1);
        }, 800);
      } else kStop();
    });
    function kLoadSegments(n) {
      kstate.segments = null;
      var r = kidsReciter();
      if (r.mode !== "qc") return;
      fetchJSON("https://api.quran.com/api/v4/recitations/" + r.qc +
        "/by_chapter/" + n + "?fields=segments&per_page=300",
        "qKidsSeg" + r.qc + ":" + n).then(function (d) {
        var segs = [];
        (d.audio_files || []).forEach(function (f) { segs.push(f.segments || null); });
        if (kstate.surah === n) kstate.segments = segs;
      }).catch(function () { /* ayah highlight only, honestly */ });
    }
    function kShowList() {
      kStop(); kstate.surah = null; kstate.ayahs = [];
      var last = lsGet("qKidsLast");
      var html = '<div class="khint">🧒 اختر سورة، واضغط «▶ شغّل وردّد» — الشيخ يقرأ والأطفال يرددون، ' +
        'والعلامة تمشي على الآية، وكلمة كلمة مع الحصري المعلّم والمنشاوي المرتل.</div>' +
        '<div class="ktools"><input type="search" class="ksearch" placeholder="ابحث باسم السورة أو رقمها…" aria-label="بحث عن سورة">' +
        (last && SURAHS[last.surah - 1] ? '<button type="button" class="kbtn2 kresume">↩ متابعة: سورة ' +
          esc(SURAHS[last.surah - 1][0]) + " آية " + arNum(last.ayah) + "</button>" : "") +
        '</div><div class="kaudiostatus" aria-live="polite"></div><div class="kgrid">';
      SURAHS.forEach(function (sur, i) {
        html += '<button type="button" class="ksurah" data-surah="' + (i + 1) + '">' +
          '<span class="knum">' + arNum(i + 1) + '</span><span class="ksname">سورة ' + esc(sur[0]) + "</span>" +
          '<span class="ksmeta">' + arNum(sur[1]) + " آية</span></button>";
      });
      kbody.innerHTML = html + "</div>";
      kbody.scrollTop = 0; paintAudioDL();
      kbody.querySelector(".ksearch").addEventListener("input", function (e) {
        var q = rNorm(e.target.value.trim());
        kbody.querySelectorAll(".ksurah").forEach(function (el) {
          var n = +el.getAttribute("data-surah");
          el.style.display = (!q || String(n) === q || rNorm(SURAHS[n - 1][0]).indexOf(q) !== -1) ? "" : "none";
        });
      });
      kbody.querySelectorAll(".ksurah").forEach(function (el) {
        el.addEventListener("click", function () { kOpenSurah(+el.getAttribute("data-surah")); });
      });
      var res = kbody.querySelector(".kresume");
      if (res) res.addEventListener("click", function () { kOpenSurah(last.surah, last.ayah); });
    }
    function kOpenSurah(n, gotoAyah) {
      kstate.surah = n;
      kbody.innerHTML = '<div class="kload">جارٍ تحميل سورة ' + esc(SURAHS[n - 1][0]) + "…</div>";
      surahFromFullText(n).then(function (full) {
        return full || fetchJSON(API + "/surah/" + n + "/quran-uthmani", "qSurah" + n);
      }).then(function (d) {
        if (kstate.surah !== n) return;
        var data = d.data;
        kstate.ayahs = data.ayahs; kstate.globalStart = data.ayahs[0].number;
        var recOpts = KIDS_RECITERS.map(function (r) {
          return '<option value="' + r.id + '"' + (r.id === kstate.reciter ? " selected" : "") + ">" +
            esc(r.name) + "</option>";
        }).join("");
        var repOpts = [1, 3, 5].map(function (v) {
          return '<option value="' + v + '"' + (v === kstate.repeat ? " selected" : "") + ">تكرار الآية " +
            arNum(v) + (v === 1 ? " (مرة)" : " مرات") + "</option>";
        }).join("");
        var html = '<div class="ktools">' +
          '<button type="button" class="kbtn2 kback">→ كل السور</button>' +
          '<select class="kbtn2 ksel kreciter" aria-label="الشيخ المعلّم">' + recOpts + "</select>" +
          '<select class="kbtn2 ksel krepeat" aria-label="تكرار الآية">' + repOpts + "</select>" +
          '<button type="button" class="kbtn2 kplaypause">▶ شغّل وردّد</button>' +
          '<button type="button" class="kbtn2 kdownload">⬇️ تنزيل السورة</button>' +
          '<span class="kdlprog" aria-live="polite"></span>' +
          '<button type="button" class="kbtn2 kprevayah">⏮ الآية السابقة</button>' +
          '<button type="button" class="kbtn2 knextayah">الآية التالية ⏭</button>' +
          '<button type="button" class="kbtn2 kfontdec" aria-label="تصغير الخط">أ−</button>' +
          '<button type="button" class="kbtn2 kfontinc" aria-label="تكبير الخط">أ+</button>' +
          '<span class="know"></span></div>' +
          '<div class="kaudiostatus" aria-live="polite"></div><div class="kerr"></div>' +
          '<div class="kpage"><h2 class="ksurahhead">سورة ' + esc(SURAHS[n - 1][0]) + "</h2>" +
          (n !== 1 && n !== 9 ? '<div class="kbasmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>' : "") +
          '<div class="ktext" style="font-size:' + kstate.font + 'px">';
        data.ayahs.forEach(function (a, i) {
          var text = a.text.replace(/^\ufeff/, "");
          if (i === 0 && n !== 1 && n !== 9)
            text = text.replace(/^ب[\u064b-\u0652]*سْمِ\s+\S+\s+\S+\s+\S+\s+/, "");
          var words = text.split(/\s+/).filter(Boolean).map(function (w) {
            return '<span class="kword">' + esc(w) + "</span>";
          }).join(" ");
          html += '<span class="kayah" data-ayah="' + i + '">' + words +
            ' <span class="qayahnum" data-digits="' + String(a.numberInSurah).length + '">' +
            arNum(a.numberInSurah) + "</span></span> ";
        });
        kbody.innerHTML = html + "</div></div>" +
          '<div class="khint">اضغط أي آية لسماعها وترديدها. التظليل يمشي على الآية، ' +
          'وكلمة كلمة مع «الحصري — المصحف المعلّم» و«المنشاوي — مرتل» بتوقيتات حقيقية.</div>';
        kbody.scrollTop = 0;
        kLoadSegments(n); paintAudioDL(); startAudioDownload();
        if (kidsReciter().mode !== "surah") preloadAudio(kidsAyahURL(0));
        else preloadAudio(kidsAyahURL(0));
        kbody.querySelector(".kback").addEventListener("click", kShowList);
        var kDlBtn = kbody.querySelector(".kdownload"), kDlProg = kbody.querySelector(".kdlprog");
        function kPaintDownloaded() {
          if (!window.caches) return;
          var urls = kidsURLs();
          Promise.all(urls.map(function (u) { return caches.match(u); })).then(function (hits) {
            if (hits.every(Boolean) && kDlBtn.isConnected) {
              kDlBtn.textContent = "✓ السورة محفوظة"; kDlProg.textContent = "تشتغل بدون إنترنت";
            }
          }).catch(function () {});
        }
        kPaintDownloaded();
        kbody.querySelector(".kreciter").addEventListener("change", function (e) {
          kstate.reciter = e.target.value; lsSet("qKidsReciter", kstate.reciter);
          if (KIDS_PRIORITY_IDS.indexOf(kstate.reciter) !== -1) {
            audioDLPriority = kstate.reciter; startAudioDownload();
          }
          kLoadSegments(n);
          kDlBtn.textContent = "⬇️ تنزيل السورة"; kDlProg.textContent = "";
          if (kstate.playing >= 0) kPlay(kstate.playing);
          else preloadAudio(kidsAyahURL(0));
          kPaintDownloaded();
        });
        kbody.querySelector(".krepeat").addEventListener("change", function (e) {
          kstate.repeat = +e.target.value; lsSet("qKidsRepeat", kstate.repeat);
          kstate.repeatLeft = Math.max(0, kstate.repeat - 1); kPaint();
        });
        kbody.querySelector(".kplaypause").addEventListener("click", function () {
          if (kstate.playing >= 0 && !kaudio.paused) { kaudio.pause(); kPaint(); }
          else if (kstate.playing >= 0 && kaudio.paused && kaudio.src) { kaudio.play().catch(function () {}); kPaint(); }
          else { kstate.repeatLeft = kstate.repeat - 1; kPlay(gotoAyah && gotoAyah > 1 ? gotoAyah - 1 : 0); }
        });
        kbody.querySelector(".kprevayah").addEventListener("click", function () {
          kstate.repeatLeft = kstate.repeat - 1;
          kPlay(Math.max(0, (kstate.playing < 0 ? 0 : kstate.playing - 1)));
        });
        kbody.querySelector(".knextayah").addEventListener("click", function () {
          kstate.repeatLeft = kstate.repeat - 1;
          kPlay(Math.min(kstate.ayahs.length - 1, kstate.playing + 1));
        });
        function setKFont(f) {
          kstate.font = Math.min(60, Math.max(28, f)); lsSet("qKidsFont", kstate.font);
          kbody.querySelector(".ktext").style.fontSize = kstate.font + "px";
        }
        kbody.querySelector(".kfontinc").addEventListener("click", function () { setKFont(kstate.font + 2); });
        kbody.querySelector(".kfontdec").addEventListener("click", function () { setKFont(kstate.font - 2); });
        kbody.querySelectorAll(".kayah").forEach(function (el) {
          el.setAttribute("tabindex", "0"); el.setAttribute("role", "button");
          el.setAttribute("title", "اضغط للاستماع والترديد");
          function tap() {
            kstate.repeatLeft = kstate.repeat - 1;
            kPlay(+el.getAttribute("data-ayah"));
          }
          el.addEventListener("click", tap);
          el.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(); }
          });
        });
        kDlBtn.addEventListener("click", function () {
          var urls = kidsURLs(), done = 0, failed = 0;
          kDlBtn.disabled = true;
          kDlProg.textContent = "⏳ جارٍ التنزيل ٠٪";
          var queue = urls.slice();
          function worker() {
            var u = queue.shift(); if (!u) return Promise.resolve();
            return fetch(u, { mode: "no-cors" }).catch(function () { failed++; }).then(function () {
              done++;
              kDlProg.textContent = "⏳ جارٍ التنزيل " + arNum(Math.round(done * 100 / urls.length)) + "٪";
              return worker();
            });
          }
          Promise.all([worker(), worker(), worker()]).then(function () {
            kDlBtn.disabled = false;
            if (failed) kDlProg.textContent = "تعذّر تنزيل بعض الآيات — أعد المحاولة بالإنترنت";
            else { kDlBtn.textContent = "✓ السورة محفوظة"; kDlProg.textContent = "تشتغل بدون إنترنت"; }
          });
        });
        kPaint();
        lsSet("qKidsLast", { surah: n, ayah: gotoAyah || 1 });
      }).catch(function () {
        kbody.innerHTML = '<div class="kerr">تعذّر تحميل السورة — تحقق من الاتصال بالإنترنت ثم أعد المحاولة.</div>' +
          '<button type="button" class="kbtn2 kback">→ كل السور</button>';
        kbody.querySelector(".kback").addEventListener("click", kShowList);
      });
    }
    function openKids() {
      kpanel.hidden = false; kpanel.classList.add("open");
      try {
        var r = kpanel.requestFullscreen ? kpanel.requestFullscreen() :
          (kpanel.webkitRequestFullscreen ? kpanel.webkitRequestFullscreen() : null);
        if (r && r.catch) r.catch(function () {});
      } catch (e) {}
      precacheLibrary(); startAudioDownload();
      kShowList();
    }
    function closeKids() {
      kStop();
      if (fsActive()) exitFs();
      kpanel.hidden = true; kpanel.classList.remove("open"); kbtn.focus();
    }
    kbtn.addEventListener("click", openKids);
    kpanel.querySelector(".kx").addEventListener("click", closeKids);
    document.addEventListener("keydown", function (e) {
      if (!kpanel.hidden && (e.key === "Escape" || e.keyCode === 461 || e.keyCode === 10009)) {
        e.preventDefault(); e.stopPropagation(); closeKids();
      }
    }, true);
    window.__pwaQuran = {
      open: open, close: close, openSurah: openSurah, openMushaf: openMushaf, closeMushaf: closeMushaf, openMushafSurah: rOpenSurah, openKids: openKids, closeKids: closeKids, openKidsSurah: kOpenSurah, kidsReciters: KIDS_RECITERS, kstate: kstate, showTafsir: showTafsir,
      showHadithBooks: showHadithBooks, openHadithSection: openHadithSection,
      reciters: RECITERS, readingReciters: readingReciters, surahs: SURAHS, state: state, rstate: rstate, audioURL: audioURL,
      precacheLibrary: precacheLibrary, libState: libState,
      startAudioDownload: startAudioDownload, audioDL: audioDL, audioDLText: audioDLText, reciterURLs: reciterURLs,
      libraryURLs: libraryURLs
    };
    /* First online open: save the whole library in the background. */
    setTimeout(function () { precacheLibrary(); }, 4000);
    /* Auto-download recitations by itself on first open, no tap. */
    setTimeout(function () { startAudioDownload(); }, 6000);
    window.addEventListener("online", function () { precacheLibrary(); startAudioDownload(); });
    return { open: open, close: close, openMushaf: openMushaf, closeMushaf: closeMushaf, openKids: openKids, closeKids: closeKids };
  })();



  /* ---------- seasonal falling effects (leaves / snow / rain / flowers) ----------
     Decorative canvas overlay above the theme background, below panels and
     buttons. Choice persists; "auto" follows the season. Shapes are drawn,
     no emoji sprites. Respects prefers-reduced-motion. */
  var effects = (function () {
    var KEY = "pwaEffect";
    var MODES = [
      ["off", "بدون مؤثرات"],
      ["leaves", "🍂 تساقط أوراق الشجر"],
      ["snow", "❄️ تساقط الثلوج"],
      ["rain", "🌧️ الأمطار"],
      ["flowers", "🌸 تساقط الزهور"],
      ["stars", "✨ نجوم متلألئة"],
      ["bubbles", "🫧 فقاعات"],
      ["hearts", "💗 قلوب"],
      ["butterflies", "🦋 فراشات"],
      ["goldrain", "🌟 مطر ذهبي"],
      ["rosepetals", "🌹 أوراق ورد حمراء"],
      ["auto", "تلقائي حسب الفصل"]
    ];
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function stored() {
      try { return localStorage.getItem(KEY) || "auto"; } catch (e) { return "auto"; }
    }
    function resolve(mode) {
      if (mode !== "auto") return mode;
      var m = new Date().getMonth(); /* 0=Jan */
      if (m === 11 || m <= 1) return "snow";        /* Dec-Feb */
      if (m >= 2 && m <= 4) return "flowers";       /* Mar-May */
      if (m >= 5 && m <= 7) return "rain";          /* Jun-Aug */
      return "leaves";                              /* Sep-Nov */
    }
    var choice = stored(), active = reduced ? "off" : resolve(choice);

    var canvas = document.createElement("canvas");
    canvas.id = "pwaFx"; canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    var W = 0, H = 0, parts = [], raf = 0, last = 0, running = false;

    var btn = document.createElement("button");
    btn.type = "button"; btn.id = "pwaFxBtn";
    btn.textContent = "🍂 المؤثرات";
    btn.setAttribute("aria-haspopup", "true");
    document.body.appendChild(btn);
    var picker = document.createElement("div");
    picker.id = "pwaFxPicker"; picker.hidden = true;
    picker.setAttribute("role", "menu");
    picker.setAttribute("aria-label", "مؤثرات التساقط");
    MODES.forEach(function (m) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = m[1]; b.dataset.mode = m[0];
      b.setAttribute("role", "menuitemradio");
      b.addEventListener("click", function () { set(m[0]); picker.hidden = true; });
      picker.appendChild(b);
    });
    /* Turning notifications off lives here now that the activation
       button hides itself once enabled. */
    var notifyOff = document.createElement("button");
    notifyOff.type = "button"; notifyOff.id = "pwaNotifyOff";
    notifyOff.textContent = "🔕 إيقاف الإشعارات";
    notifyOff.addEventListener("click", function () {
      picker.hidden = true;
      if (window.__pwaNotify) window.__pwaNotify.disable();
    });
    picker.appendChild(notifyOff);
    document.body.appendChild(picker);
    btn.addEventListener("click", function (e) {
      e.stopPropagation(); paintPicker(); picker.hidden = !picker.hidden;
    });
    document.addEventListener("click", function (e) {
      if (!picker.hidden && !picker.contains(e.target) &&
          !(e.target.closest && e.target.closest(".pwaMenuEntry")))
        picker.hidden = true;
    });
    function paintPicker() {
      notifyOff.hidden = !(window.__pwaNotify && window.__pwaNotify.enabled());
      Array.prototype.forEach.call(picker.children, function (b) {
        if (!b.dataset.mode) return;
        var on = b.dataset.mode === choice;
        b.classList.toggle("on", on);
        b.setAttribute("aria-checked", on ? "true" : "false");
      });
    }

    function count() {
      var base = (active === "rain" || active === "goldrain") ? 90 : 55;
      var scaled = Math.round(base * Math.min(2, Math.max(.6, W / 700)));
      return Math.min(W < 600 ? 60 : 120, scaled);
    }
    function spawn(p, anywhere) {
      p.x = Math.random() * W;
      p.y = anywhere ? Math.random() * H : -30 - Math.random() * 60;
      p.s = .6 + Math.random() * .9;               /* size factor */
      p.rot = Math.random() * Math.PI * 2;
      p.vr = (Math.random() - .5) * 1.6;           /* rotation /s */
      p.phase = Math.random() * Math.PI * 2;
      p.sway = 14 + Math.random() * 26;            /* sway amplitude px */
      p.hue = Math.random();
      if (active === "rain" || active === "goldrain") { p.vy = 620 + Math.random() * 380; p.vx = -70 - Math.random() * 40; }
      else if (active === "bubbles") { p.vy = -(26 + Math.random() * 40); p.vx = 0; }
      else if (active === "butterflies") { p.vy = 18 + Math.random() * 26; p.vx = -20 + Math.random() * 40; }
      else if (active === "snow") { p.vy = 34 + Math.random() * 46; p.vx = 0; }
      else { p.vy = 30 + Math.random() * 42; p.vx = -8 + Math.random() * 16; }
      return p;
    }
    function resize() {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.width = W + "px"; canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = count();
      while (parts.length < n) parts.push(spawn({}, true));
      parts.length = n;
    }
    var LEAF = ["#d2691e", "#c98a2d", "#a0522d", "#b8860b", "#8fbc5a", "#cd7f32"];
    var PETAL = ["#f7c8d8", "#f2a7c3", "#fce4ec", "#f8bbd0", "#fff0f5"];
    function drawLeaf(p) {
      var s = 11 * p.s;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = .82; ctx.fillStyle = LEAF[(p.hue * LEAF.length) | 0];
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * .9, -s * .4, s * .7, s * .7, 0, s);
      ctx.bezierCurveTo(-s * .7, s * .7, -s * .9, -s * .4, 0, -s);
      ctx.fill();
      ctx.globalAlpha = .5; ctx.strokeStyle = "#6b3a12"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s * 1.15); ctx.stroke();
      ctx.restore();
    }
    function drawPetal(p) {
      var s = 9 * p.s;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = .88; ctx.fillStyle = PETAL[(p.hue * PETAL.length) | 0];
      for (var i = 0; i < 5; i++) {
        ctx.save(); ctx.rotate(i * Math.PI * 2 / 5);
        ctx.beginPath();
        ctx.ellipse(0, -s * .62, s * .42, s * .68, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.restore();
      }
      ctx.globalAlpha = .95; ctx.fillStyle = "#f0c94f";
      ctx.beginPath(); ctx.arc(0, 0, s * .3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    function drawSnow(p) {
      ctx.save(); ctx.globalAlpha = .55 + p.s * .35; ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 + 2.6 * p.s, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    function drawRain(p) {
      ctx.save(); ctx.globalAlpha = .38; ctx.strokeStyle = "#bcd8f5";
      ctx.lineWidth = 1.3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * .022, p.y - p.vy * .022); ctx.stroke();
      ctx.restore();
    }
    
    function drawStar(p, t) {
      var s = (5 + 5 * p.s) * (0.75 + 0.35 * Math.sin(t / 350 + p.phase * 4));
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * .4);
      ctx.globalAlpha = .85; ctx.fillStyle = "#f6d365";
      ctx.shadowColor = "rgba(246,211,101,.9)"; ctx.shadowBlur = 8;
      ctx.beginPath();
      for (var i = 0; i < 8; i++) {
        var r = i % 2 ? s * .38 : s, a = i * Math.PI / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    function drawBubble(p) {
      var r = 5 + 9 * p.s;
      ctx.save(); ctx.globalAlpha = .5; ctx.strokeStyle = "#8fc7e8"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = .75; ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.beginPath(); ctx.arc(p.x - r * .35, p.y - r * .4, r * .22, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    var HEART = ["#e75480", "#d6336c", "#f2789f", "#c2185b"];
    function drawHeart(p) {
      var s = 8 * p.s;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.phase) * .35);
      ctx.globalAlpha = .82; ctx.fillStyle = HEART[(p.hue * HEART.length) | 0];
      ctx.beginPath();
      ctx.moveTo(0, s * .9);
      ctx.bezierCurveTo(-s * 1.25, 0, -s * .75, -s, 0, -s * .35);
      ctx.bezierCurveTo(s * .75, -s, s * 1.25, 0, 0, s * .9);
      ctx.fill(); ctx.restore();
    }
    var WING = ["#7b6fd6", "#e08bb8", "#5aa9d6", "#e8a34c", "#6fc48a"];
    function drawButterfly(p, t) {
      var s = 9 * p.s, flap = .45 + .55 * Math.abs(Math.sin(t / 140 + p.phase * 5));
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.phase) * .4);
      ctx.globalAlpha = .88; ctx.fillStyle = WING[(p.hue * WING.length) | 0];
      [-1, 1].forEach(function (d) {
        ctx.save(); ctx.scale(d * flap, 1);
        ctx.beginPath(); ctx.ellipse(s * .62, -s * .32, s * .62, s * .42, -.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * .55, s * .38, s * .5, s * .34, .5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      ctx.globalAlpha = .95; ctx.fillStyle = "#3a2a1a";
      ctx.beginPath(); ctx.ellipse(0, 0, s * .14, s * .62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    function drawGoldRain(p) {
      ctx.save(); ctx.globalAlpha = .75; ctx.strokeStyle = "#f0c94f";
      ctx.lineWidth = 2; ctx.lineCap = "round";
      ctx.shadowColor = "rgba(240,201,79,.8)"; ctx.shadowBlur = 5;
      ctx.beginPath(); ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * .02, p.y - p.vy * .02); ctx.stroke();
      ctx.restore();
    }
    var ROSE = ["#c2183a", "#a30f2e", "#d63350", "#8e0e28"];
    function drawRosePetal(p) {
      var s = 9 * p.s;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = .88; ctx.fillStyle = ROSE[(p.hue * ROSE.length) | 0];
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 1.05, -s * .55, s * .85, s * .65, 0, s);
      ctx.bezierCurveTo(-s * .85, s * .65, -s * 1.05, -s * .55, 0, -s);
      ctx.fill();
      ctx.globalAlpha = .45; ctx.strokeStyle = "#5e0819"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, -s * .8);
      ctx.quadraticCurveTo(s * .25, 0, 0, s * .85); ctx.stroke();
      ctx.restore();
    }
    var DRAW = { leaves: drawLeaf, flowers: drawPetal, snow: drawSnow, rain: drawRain,
      stars: drawStar, bubbles: drawBubble, hearts: drawHeart,
      butterflies: drawButterfly, goldrain: drawGoldRain, rosepetals: drawRosePetal };
    function frame(t) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      var dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
      ctx.clearRect(0, 0, W, H);
      var draw = DRAW[active]; if (!draw) return;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y += p.vy * dt;
        p.x += p.vx * dt + Math.sin(t / 900 + p.phase) * p.sway * dt * ((active === "rain" || active === "goldrain") ? .08 : 1);
        p.rot += p.vr * dt;
        if (p.y > H + 34) spawn(p, false);
        else if (p.y < -40) { spawn(p, false); p.y = H + 30; }
        if (p.x < -40) p.x = W + 30; else if (p.x > W + 40) p.x = -30;
        draw(p, t);
      }
    }
    function start() {
      if (running || active === "off" || document.hidden) return;
      running = true; last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0; ctx.clearRect(0, 0, W, H);
    }
    function set(mode) {
      choice = mode;
      try { localStorage.setItem(KEY, mode); } catch (e) {}
      active = reduced ? "off" : resolve(mode);
      parts = []; resize(); paintPicker();
      if (active === "off") stop(); else { stop(); start(); }
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else start();
    });
    var rzTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(rzTimer); rzTimer = setTimeout(resize, 150);
    });
    resize(); paintPicker(); start();
    window.__pwaFx = {
      set: set,
      state: function () {
        return { choice: choice, active: active, particles: parts.length,
                 running: running, reduced: reduced };
      }
    };
    return { set: set };
  })();

  /* ---------- Quran + effects in the original dropdown menu ----------
     The original menu handler closes #hmn, then clicks the element whose
     id matches data-id — so these entries reuse the floating buttons
     themselves (Quran panel / effects picker) with no duplicate logic. */
  (function () {
    var menu = document.getElementById("hmb");
    if (!menu || menu.querySelector(".pwaMenuEntry")) return;
    var closeBtn = menu.querySelector(".hx");
    var anchor = menu.querySelector(".mcl");
    anchor = anchor ? anchor.nextSibling : menu.firstChild;
    var head = document.createElement("h4");
    head.textContent = "القرآن والمؤثرات";
    var q = document.createElement("button");
    q.type = "button"; q.className = "pwaMenuEntry"; q.dataset.id = "pwaQuran";
    q.innerHTML = "<i>📖</i><span>القرآن الكريم</span>";
    var rm = document.createElement("button");
    rm.type = "button"; rm.className = "pwaMenuEntry"; rm.dataset.id = "pwaReadMushaf";
    rm.innerHTML = "<i>📖</i><span>مصحف القراءة</span>";
    var kd = document.createElement("button");
    kd.type = "button"; kd.className = "pwaMenuEntry"; kd.dataset.id = "pwaKidsQuran";
    kd.innerHTML = "<i>🧒</i><span>قرآن كريم لتعليم الأطفال</span>";
    var fx = document.createElement("button");
    fx.type = "button"; fx.className = "pwaMenuEntry"; fx.dataset.id = "pwaFxBtn";
    fx.innerHTML = "<i>🍂</i><span>المؤثرات</span>";
    [head, q, rm, kd, fx].forEach(function (el) {
      if (anchor) menu.insertBefore(el, anchor); else menu.appendChild(el);
    });


    /* «🎨 لون الشريط» — dropdown menu only; recolours next-prayer
       tube + both countdown capsules together; persisted. */
    var CYL=[["burgundy","عنابي","#8e1738"],["gold","ذهبي","#a87408"],
      ["emerald","زمردي","#0a8a55"],["royal","أزرق ملكي","#1753b8"],
      ["purple","بنفسجي","#7430b8"],["black","أسود فخم","#262626"],
      ["turquoise","فيروزي","#0a8a7d"],["pink","وردي","#b8307d"],
      ["olive","أخضر زيتوني","#5f7014"],["ruby","أحمر ياقوتي","#a30f2e"],
      ["sunset","برتقالي غروب","#c65308"],["sky","سماوي","#1d7fb8"],
      ["silver","فضي","#7d838d"],["copper","نحاسي","#a65e2e"],
      ["navy","كحلي","#12275e"],["lavender","لافندر","#7556c4"]];
    var cylKey="pwaCylColor";
    function cylStored(){try{var v=localStorage.getItem(cylKey);
      return CYL.some(function(c){return c[0]===v})?v:"burgundy"}catch(e){return "burgundy"}}
    var cylHead=document.createElement("h4");cylHead.textContent="🎨 لون الشريط";
    var grid=document.createElement("div");grid.className="pwaCylGrid";
    grid.setAttribute("role","group");grid.setAttribute("aria-label","لون الشريط");
    function paintCyl(){var cur=document.body.dataset.pwaCyl||"burgundy";
      Array.prototype.forEach.call(grid.children,function(b){var on=b.dataset.cyl===cur;
        b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false")})}
    function setCyl(name){document.body.dataset.pwaCyl=name;
      try{localStorage.setItem(cylKey,name)}catch(e){}paintCyl()}
    CYL.forEach(function(c){var b=document.createElement("button");
      b.type="button";b.dataset.cyl=c[0];
      b.innerHTML='<span class="sw" style="background:radial-gradient(circle at 35% 28%,rgba(255,255,255,.75),transparent 45%),'+c[2]+'"></span><span>'+c[1]+"</span>";
      b.addEventListener("click",function(e){e.stopPropagation();setCyl(c[0])});
      grid.appendChild(b)});
    [cylHead,grid].forEach(function(el){
      if(anchor)menu.insertBefore(el,anchor);else menu.appendChild(el)});
    /* Version stamp + force-update fallback (diagnostic only; the
       primary path is fully automatic on open). Force update clears
       app caches but keeps the offline Quran/hadith library cache. */
    var ver = document.createElement("div");
    ver.className = "pwaVersionStamp";
    ver.textContent = "الإصدار " + PWA_VERSION;
    var upd = document.createElement("button");
    upd.type = "button"; upd.className = "pwaMenuEntry pwaForceUpdate";
    upd.innerHTML = "<i>🔄</i><span>تحديث فوري</span>";
    function forceUpdate() {
      upd.disabled = true;
      upd.querySelector("span").textContent = "جارٍ التحديث…";
      var done = function () {
        try { sessionStorage.setItem("pwaAutoUpdated", "1"); } catch (e) {}
        location.replace(location.pathname + "?upd=" + Date.now());
      };
      var clearCaches = ("caches" in window)
        ? caches.keys().then(function (keys) {
            return Promise.all(keys.filter(function (k) { return k !== "prayer-library-v1" && k !== "prayer-audio-v1"; })
              .map(function (k) { return caches.delete(k); }));
          })
        : Promise.resolve();
      clearCaches.then(function () {
        if (!("serviceWorker" in navigator)) return null;
        return navigator.serviceWorker.getRegistration().then(function (reg) {
          if (!reg) return null;
          return reg.update().catch(function () {}).then(function () {
            if (reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
            /* Do NOT unregister: the controlling worker's network-first
               shell fetch (cache:"reload") is what guarantees the fresh
               layer on reload; unregistering would fall back to the
               browser HTTP cache and could serve the old layer. */
            return null;
          });
        });
      }).then(done, done);
    }
    window.__pwaForceUpdate = forceUpdate;
    upd.addEventListener("click", function (e) { e.stopPropagation(); forceUpdate(); });
    if (anchor) menu.insertBefore(ver, anchor); else menu.appendChild(ver);
    /* عبدالله: «تحديث فوري» أول حاجة في القائمة المنسدلة، بخط واضح.
       First actionable item, right after the close button. */
    if (closeBtn && closeBtn.nextSibling) menu.insertBefore(upd, closeBtn.nextSibling);
    else if (menu.firstChild) menu.insertBefore(upd, menu.firstChild);
    else menu.appendChild(upd);
    /* عبدالله: credit line at the very top of the dropdown, above
       «تحديث فوري», with the Oman flag. No phone number. */
    var credit = document.createElement("div");
    credit.className = "pwaMenuCredit";
    credit.innerHTML = "<span class=\"pwaCreditFlag\">🇴🇲</span>" +
      "<span>معدّ المنصة: عبدالله أحمد محمد الشحي — نيابة ليما</span>" +
      "<span class=\"pwaCreditFlag\">🇴🇲</span>";
    menu.insertBefore(credit, upd);
    var alarmTest = document.createElement("button");
    alarmTest.type = "button"; alarmTest.className = "pwaMenuEntry pwaAlarmTestEntry";
    alarmTest.innerHTML = "<i>🔔</i><span>اختبار تنبيه الأذان</span>";
    alarmTest.addEventListener("click", function (e) {
      e.stopPropagation();
      if (window.__pwaNotify) window.__pwaNotify.test();
    });
    if (upd.nextSibling) menu.insertBefore(alarmTest, upd.nextSibling);
    else menu.appendChild(alarmTest);
    /* Auto-download status in the menu: «جارٍ تجهيز التلاوات ٪». */
    var audioStatus = document.createElement("div");
    audioStatus.className = "pwaAudioDLStatus";
    audioStatus.setAttribute("aria-live", "polite");
    function paintMenuAudio() {
      audioStatus.textContent = (window.__pwaQuran && window.__pwaQuran.audioDLText)
        ? "🎧 " + window.__pwaQuran.audioDLText() : "";
    }
    paintMenuAudio();
    setInterval(paintMenuAudio, 2000);
    if (alarmTest.nextSibling) menu.insertBefore(audioStatus, alarmTest.nextSibling);
    else menu.appendChild(audioStatus);
    setCyl(cylStored());
    window.__pwaCyl={set:setCyl,
      get:function(){return document.body.dataset.pwaCyl||"burgundy"},
      colors:CYL.map(function(c){return c[0]})};
  })();

  /* ---------- weather strip shows/hides Quran + effects ----------
     عبدالله: both buttons live just above his name in the footer,
     hidden by default; tapping the weather strip shows them and
     tapping it again hides them. The strip had no click behaviour
     of its own, and the tap still bubbles to the original app. */
  (function () {
    var wx = document.getElementById("wxc");
    if (!wx) return;
    wx.setAttribute("role", "button");
    wx.setAttribute("tabindex", "0");
    wx.setAttribute("aria-controls", "pwaQuran pwaReadMushaf pwaFxBtn");
    wx.setAttribute("aria-expanded", "false");
    wx.title = "إظهار / إخفاء القرآن الكريم والمؤثرات";
    function toggle() {
      var on = document.body.classList.toggle("pwa-tools-on");
      wx.setAttribute("aria-expanded", on ? "true" : "false");
      if (!on) {
        var picker = document.getElementById("pwaFxPicker");
        if (picker) picker.hidden = true;
      }
    }
    wx.addEventListener("click", toggle);
    wx.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
    window.__pwaTools = { toggle: toggle,
      shown: function () { return document.body.classList.contains("pwa-tools-on"); } };
  })();

  /* ---------- Icons below the prayer table ----------
     عبدالله: «القرآن الكريم» + «مصحف القراءة» + «المؤثرات» in a neat
     row BELOW the prayer table — NOT «الثيمات» (themes already exist
     in the menu). The existing Quran / reading-mushaf / effects
     buttons move into the row (same ids, so menu entries and
     handlers keep working); the effects button opens its picker. */
  (function () {
    var tcard = document.querySelector(".tcard");
    var quran = document.getElementById("pwaQuran");
    var mushaf = document.getElementById("pwaReadMushaf");
    var kids = document.getElementById("pwaKidsQuran");
    var fx = document.getElementById("pwaFxBtn");
    if (!tcard || !quran || !mushaf || !fx || document.getElementById("pwaBelowTable")) return;
    var row = document.createElement("div");
    row.id = "pwaBelowTable";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "القرآن الكريم ومصحف القراءة وقرآن الأطفال والمؤثرات");
    row.appendChild(quran);
    row.appendChild(mushaf);
    if (kids) row.appendChild(kids);
    row.appendChild(fx);
    tcard.appendChild(row);
    /* عبدالله: icons row NOT always visible — weather strip tap
       shows it, tap again hides it. */
    var wx = document.getElementById("wxc");
    if (wx) {
      wx.setAttribute("aria-controls", "pwaBelowTable");
      wx.title = "إظهار / إخفاء القرآن الكريم ومصحف القراءة وقرآن الأطفال والمؤثرات";
    }
  })();

  /* ---------- Falling effects inside the reading mushaf ----------
     عبدالله: his chosen seasonal effect (leaves/rain/snow/flowers)
     falling BEHIND the text while reading, with an on/off toggle
     in the reading mushaf («عاوز او مش عاوز»), choice saved.
     Light opacity, readability first; pauses when hidden and
     respects prefers-reduced-motion. */
  (function () {
    var panel = document.getElementById("rmushaf");
    if (!panel || document.getElementById("rmushafFx")) return;
    var KEY = "qMushafFx";
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function storedOn() {
      try { return localStorage.getItem(KEY) !== "off"; } catch (e) { return true; }
    }
    var on = storedOn() && !reduced;
    function chosenEffect() {
      var mode = "auto";
      try { mode = localStorage.getItem("pwaEffect") || "auto"; } catch (e) {}
      if (mode !== "auto" && mode !== "off") return mode;
      var m = new Date().getMonth();
      if (m === 11 || m <= 1) return "snow";
      if (m >= 2 && m <= 4) return "flowers";
      if (m >= 5 && m <= 7) return "rain";
      return "leaves";
    }
    var canvas = document.createElement("canvas");
    canvas.id = "rmushafFx";
    canvas.setAttribute("aria-hidden", "true");
    panel.insertBefore(canvas, panel.firstChild);
    var ctx = canvas.getContext("2d");
    var W = 0, H = 0, parts = [], raf = 0, last = 0, running = false;
    var active = chosenEffect();

    var toggle = document.createElement("button");
    toggle.type = "button"; toggle.className = "rfxbtn";
    toggle.setAttribute("aria-label", "المؤثرات المتساقطة في مصحف القراءة");
    var head = panel.querySelector(".rhead");
    var themeBtn = panel.querySelector(".rtheme");
    if (head) head.insertBefore(toggle, themeBtn || null);
    function paintToggle() {
      toggle.textContent = on ? "🍂 المؤثرات ✓" : "🍂 المؤثرات";
      toggle.setAttribute("aria-pressed", on ? "true" : "false");
      canvas.style.display = on ? "" : "none";
    }
    function count() {
      var base = (active === "rain" || active === "goldrain") ? 46 : 28;
      return Math.round(base * Math.min(1.6, Math.max(.7, W / 700)));
    }
    function spawn(p, anywhere) {
      p.x = Math.random() * W;
      p.y = anywhere ? Math.random() * H : -24 - Math.random() * 50;
      p.s = .6 + Math.random() * .9;
      p.rot = Math.random() * Math.PI * 2;
      p.vr = (Math.random() - .5) * 1.4;
      p.phase = Math.random() * Math.PI * 2;
      p.sway = 12 + Math.random() * 22;
      p.hue = Math.random();
      if (active === "rain" || active === "goldrain") { p.vy = 520 + Math.random() * 320; p.vx = -60 - Math.random() * 30; }
      else if (active === "bubbles") { p.vy = -(22 + Math.random() * 34); p.vx = 0; }
      else if (active === "butterflies") { p.vy = 15 + Math.random() * 22; p.vx = -16 + Math.random() * 32; }
      else if (active === "snow") { p.vy = 30 + Math.random() * 40; p.vx = 0; }
      else { p.vy = 26 + Math.random() * 38; p.vx = -7 + Math.random() * 14; }
      return p;
    }
    function resize() {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      W = panel.clientWidth || window.innerWidth;
      H = panel.clientHeight || window.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.width = W + "px"; canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = count();
      while (parts.length < n) parts.push(spawn({}, true));
      parts.length = n;
    }
    var LEAF = ["#d2691e", "#c98a2d", "#a0522d", "#b8860b", "#8fbc5a", "#cd7f32"];
    var PETAL = ["#f2a7c3", "#e88bb0", "#f7c8d8", "#e57aa5", "#f4b8d0"];
    function drawLeaf(p) {
      var s = 10 * p.s;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = .75; ctx.fillStyle = LEAF[(p.hue * LEAF.length) | 0];
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * .9, -s * .4, s * .7, s * .7, 0, s);
      ctx.bezierCurveTo(-s * .7, s * .7, -s * .9, -s * .4, 0, -s);
      ctx.fill(); ctx.restore();
    }
    function drawPetal(p) {
      var s = 8.5 * p.s;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = .8; ctx.fillStyle = PETAL[(p.hue * PETAL.length) | 0];
      for (var i = 0; i < 5; i++) {
        ctx.save(); ctx.rotate(i * Math.PI * 2 / 5);
        ctx.beginPath();
        ctx.ellipse(0, -s * .62, s * .42, s * .68, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.restore();
      }
      ctx.globalAlpha = .9; ctx.fillStyle = "#d8a93a";
      ctx.beginPath(); ctx.arc(0, 0, s * .3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    function drawSnow(p) {
      var dark = panel.classList.contains("rdark");
      ctx.save(); ctx.globalAlpha = .5 + p.s * .3;
      ctx.fillStyle = dark ? "#ffffff" : "#9db8d6";
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 + 2.4 * p.s, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    function drawRain(p) {
      ctx.save(); ctx.globalAlpha = .35; ctx.strokeStyle = "#7fa8cc";
      ctx.lineWidth = 1.3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * .022, p.y - p.vy * .022); ctx.stroke();
      ctx.restore();
    }
    
    function drawStar(p, t) {
      var s = (5 + 5 * p.s) * (0.75 + 0.35 * Math.sin(t / 350 + p.phase * 4));
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * .4);
      ctx.globalAlpha = .85; ctx.fillStyle = "#f6d365";
      ctx.shadowColor = "rgba(246,211,101,.9)"; ctx.shadowBlur = 8;
      ctx.beginPath();
      for (var i = 0; i < 8; i++) {
        var r = i % 2 ? s * .38 : s, a = i * Math.PI / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    function drawBubble(p) {
      var r = 5 + 9 * p.s;
      ctx.save(); ctx.globalAlpha = .5; ctx.strokeStyle = "#8fc7e8"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = .75; ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.beginPath(); ctx.arc(p.x - r * .35, p.y - r * .4, r * .22, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    var HEART = ["#e75480", "#d6336c", "#f2789f", "#c2185b"];
    function drawHeart(p) {
      var s = 8 * p.s;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.phase) * .35);
      ctx.globalAlpha = .82; ctx.fillStyle = HEART[(p.hue * HEART.length) | 0];
      ctx.beginPath();
      ctx.moveTo(0, s * .9);
      ctx.bezierCurveTo(-s * 1.25, 0, -s * .75, -s, 0, -s * .35);
      ctx.bezierCurveTo(s * .75, -s, s * 1.25, 0, 0, s * .9);
      ctx.fill(); ctx.restore();
    }
    var WING = ["#7b6fd6", "#e08bb8", "#5aa9d6", "#e8a34c", "#6fc48a"];
    function drawButterfly(p, t) {
      var s = 9 * p.s, flap = .45 + .55 * Math.abs(Math.sin(t / 140 + p.phase * 5));
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.phase) * .4);
      ctx.globalAlpha = .88; ctx.fillStyle = WING[(p.hue * WING.length) | 0];
      [-1, 1].forEach(function (d) {
        ctx.save(); ctx.scale(d * flap, 1);
        ctx.beginPath(); ctx.ellipse(s * .62, -s * .32, s * .62, s * .42, -.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * .55, s * .38, s * .5, s * .34, .5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      ctx.globalAlpha = .95; ctx.fillStyle = "#3a2a1a";
      ctx.beginPath(); ctx.ellipse(0, 0, s * .14, s * .62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    function drawGoldRain(p) {
      ctx.save(); ctx.globalAlpha = .75; ctx.strokeStyle = "#f0c94f";
      ctx.lineWidth = 2; ctx.lineCap = "round";
      ctx.shadowColor = "rgba(240,201,79,.8)"; ctx.shadowBlur = 5;
      ctx.beginPath(); ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * .02, p.y - p.vy * .02); ctx.stroke();
      ctx.restore();
    }
    var ROSE = ["#c2183a", "#a30f2e", "#d63350", "#8e0e28"];
    function drawRosePetal(p) {
      var s = 9 * p.s;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = .88; ctx.fillStyle = ROSE[(p.hue * ROSE.length) | 0];
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 1.05, -s * .55, s * .85, s * .65, 0, s);
      ctx.bezierCurveTo(-s * .85, s * .65, -s * 1.05, -s * .55, 0, -s);
      ctx.fill();
      ctx.globalAlpha = .45; ctx.strokeStyle = "#5e0819"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, -s * .8);
      ctx.quadraticCurveTo(s * .25, 0, 0, s * .85); ctx.stroke();
      ctx.restore();
    }
    var DRAW = { leaves: drawLeaf, flowers: drawPetal, snow: drawSnow, rain: drawRain,
      stars: drawStar, bubbles: drawBubble, hearts: drawHeart,
      butterflies: drawButterfly, goldrain: drawGoldRain, rosepetals: drawRosePetal };
    function frame(t) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      var dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
      ctx.clearRect(0, 0, W, H);
      var draw = DRAW[active]; if (!draw) return;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y += p.vy * dt;
        p.x += p.vx * dt + Math.sin(t / 900 + p.phase) * p.sway * dt * ((active === "rain" || active === "goldrain") ? .08 : 1);
        p.rot += p.vr * dt;
        if (p.y > H + 30) spawn(p, false);
        else if (p.y < -36) { spawn(p, false); p.y = H + 26; }
        if (p.x < -36) p.x = W + 26; else if (p.x > W + 36) p.x = -26;
        draw(p, t);
      }
    }
    function start() {
      if (running || !on || panel.hidden || document.hidden) return;
      active = chosenEffect();
      resize();
      running = true; last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0; ctx.clearRect(0, 0, W, H);
    }
    toggle.addEventListener("click", function () {
      on = !on && !reduced;
      try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {}
      paintToggle();
      if (on) start(); else stop();
    });
    new MutationObserver(function () {
      if (panel.hidden) stop(); else start();
    }).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else start();
    });
    var rzTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(rzTimer);
      rzTimer = setTimeout(function () { if (running) resize(); }, 150);
    });
    paintToggle();
    window.__pwaMushafFx = {
      state: function () {
        return { on: on, active: active, running: running,
                 particles: parts.length, saved: (function () {
                   try { return localStorage.getItem(KEY); } catch (e) { return null; }
                 })() };
      }
    };
  })();

  /* ---------- TV remote: D-pad spatial navigation + Back ---------- */
  if (!isTV) return;
  var cursorTimer = null;
  document.addEventListener("mousemove", function () {
    document.body.classList.add("cursor-on");
    clearTimeout(cursorTimer);
    cursorTimer = setTimeout(function () { document.body.classList.remove("cursor-on"); }, 3000);
  });
  function focusables() {
    var scope = document.querySelector("#qlib.open") || document.querySelector("dialog[open]") || document;
    return Array.prototype.filter.call(
      scope.querySelectorAll('button,select,input,a[href],[tabindex]:not([tabindex="-1"])'),
      function (el) {
        if (el.disabled || el.closest("#pwaBar")) return false;
        var r = el.getBoundingClientRect(), st = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none";
      });
  }
  function move(dir) {
    var els = focusables(); if (!els.length) return;
    var cur = document.activeElement;
    if (!cur || els.indexOf(cur) === -1) { els[0].focus(); return; }
    var r = cur.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var best = null, bestScore = Infinity;
    els.forEach(function (el) {
      if (el === cur) return;
      var q = el.getBoundingClientRect();
      var dx = (q.left + q.width / 2) - cx, dy = (q.top + q.height / 2) - cy;
      var primary = dir === "left" ? -dx : dir === "right" ? dx : dir === "up" ? -dy : dy;
      if (primary <= 4) return;
      var secondary = (dir === "left" || dir === "right") ? Math.abs(dy) : Math.abs(dx);
      var score = primary + secondary * 2.5;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    if (best) best.focus();
  }
  document.addEventListener("keydown", function (e) {
    var t = e.target;
    var editing = t && (t.tagName === "INPUT" || t.tagName === "SELECT" ||
      t.tagName === "TEXTAREA" || t.isContentEditable);
    var back = e.key === "Escape" || e.key === "BrowserBack" || e.key === "GoBack" ||
      e.keyCode === 461 || e.keyCode === 10009;
    if (back) {
      var dlg = document.querySelector("dialog[open]");
      if (dlg) { e.preventDefault(); try { dlg.close(); } catch (err) { dlg.removeAttribute("open"); } }
      return;
    }
    if (editing) return;
    var dir = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[e.key];
    if (dir) { e.preventDefault(); move(dir); }
  }, true);
})();
