/* Install / update / TV-remote layer around the original platform.
   The original design, themes and behaviour are untouched. */
(function () {
  "use strict";
  var PWA_VERSION = "v2.0.41";
  window.__pwaVersion = PWA_VERSION;
  var standalone = window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  var params = new URLSearchParams(location.search);
  var isTV = params.get("tv") === "1" ||
    /SmartTV|SMART-TV|GoogleTV|Android TV|BRAVIA|Web0S|webOS|Tizen/i.test(navigator.userAgent) ||
    (window.innerWidth >= 1400 && window.innerWidth > window.innerHeight * 1.4 &&
     window.matchMedia("(hover: none)").matches);
  if (isTV) document.body.classList.add("tv-mode");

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
      var dayh = document.getElementById("dayh");
      if (!dayh || !/\btoday\b/.test(dayh.className)) return null;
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
      var title = ev.kind === "adhan" ? "حان وقت أذان " + ev.name : "حان وقت إقامة " + ev.name;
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
    var lastPushSig = "";
    function pushSubscribe() {
      if (!pushOK || !enabled()) return Promise.resolve(false);
      return Promise.all([registration(), fetchVapidKey()]).then(function (parts) {
        var reg = parts[0], key = parts[1];
        return reg.pushManager.getSubscription().then(function (existing) {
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
          if (res.ok) lastPushSig = sig;
          return res.ok;
        });
      }).catch(function () { return false; }); /* Worker unreachable: local layer still works */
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
    function clearAll() {
      timers.forEach(clearTimeout); timers = [];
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
      if (sig === lastSig && day === lastDay && lastEvents.length) return Promise.resolve();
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
      return clearAll().then(function () {
        return registration().then(function (reg) {
          events.forEach(function (item) {
            var p = payload(item.ev, item.when);
            var delay = item.when.getTime() - Date.now();
            if (delay < 2147483647) {
              timers.push(setTimeout(function () {
                if (!enabled()) return;
                alarmSound(p.title);
                reg.showNotification(p.title, p.options).catch(function () {});
              }, delay));
            }
            if (triggersOK) {
              var opts = {};
              for (var k in p.options) opts[k] = p.options[k];
              opts.showTrigger = new window.TimestampTrigger(item.when.getTime());
              reg.showNotification(p.title, opts).catch(function () {});
            }
          });
        });
      }).catch(function () {});
    }


    /* ---------- alarm bell + Arabic speech (open app) ----------
       عبدالله: «جرس ساعة» + «حان وقت الأذان / حان وقت الإقامة».
       Open app: WebAudio bell chime + speechSynthesis. Closed app:
       system notification sound only (iOS/Android do not allow a
       custom push sound from a web app). */
    var audioCtx = null;
    function bell() {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") audioCtx.resume();
        var t0 = audioCtx.currentTime + 0.02;
        [0, 0.55, 1.1].forEach(function (off) {
          [[880, .5], [1318, .28], [1760, .16], [2637, .07]].forEach(function (pr) {
            var o = audioCtx.createOscillator(), g = audioCtx.createGain();
            o.type = "sine"; o.frequency.value = pr[0];
            g.gain.setValueAtTime(0.0001, t0 + off);
            g.gain.exponentialRampToValueAtTime(pr[1], t0 + off + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + off + 0.9);
            o.connect(g); g.connect(audioCtx.destination);
            o.start(t0 + off); o.stop(t0 + off + 0.95);
          });
        });
        return true;
      } catch (e) { return false; }
    }
    function speak(text) {
      try {
        if (!("speechSynthesis" in window)) return false;
        var u = new SpeechSynthesisUtterance(text);
        u.lang = "ar-SA"; u.rate = 0.92;
        var v = speechSynthesis.getVoices().filter(function (x) {
          return /^ar/i.test(x.lang || "");
        })[0];
        if (v) u.voice = v;
        speechSynthesis.cancel();
        setTimeout(function () { try { speechSynthesis.speak(u); } catch (e) {} }, 1750);
        return true;
      } catch (e) { return false; }
    }
    function alarmSound(title) { bell(); speak(title); }

    /* «🔔 اختبار تنبيه الأذان»: bell+speech now, local notification,
       and a real server push (/test) so closed-app delivery is
       proven, with a clear Arabic status card. */
    var testBtn = document.createElement("button");
    testBtn.type = "button"; testBtn.id = "pwaAlarmTest";
    testBtn.textContent = "🔔 اختبار تنبيه الأذان";
    if (!isTV) document.body.appendChild(testBtn);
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
      alarmSound("حان وقت أذان الصلاة");
      var lines = ["🔔 سمعتَ الجرس والنطق الآن؟ هذا صوت التطبيق وهو مفتوح."];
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
        return schedule().then(function () { return registration(); }).then(function (reg) {
          return reg.showNotification("حان وقت أذان الصلاة — اختبار", {
            body: "هذا اختبار تنبيه الأذان والإقامة.",
            tag: "pt-test-local", icon: "icons/icon-192.png",
            badge: "icons/icon-192.png", dir: "rtl", lang: "ar",
            vibrate: [300, 150, 300], renotify: true, data: { url: "./" }
          }).then(function () { return reg; });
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
              lines.push("❌ اشتراك الإشعارات والتطبيق مغلق: لم يتم. تأكد من الإنترنت وحاول مرة أخرى.");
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
                  lines.push("❌ السيرفر: لم يؤكد الإرسال. حاول مرة أخرى بعد لحظات.");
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
    testBtn.addEventListener("click", function () { testAlarm(); });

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
    window.__pwaNotify = {
      schedule: schedule,
      enabled: enabled,
      disable: disable,
      events: function () { return lastEvents; },
      triggersSupported: triggersOK,
      parseTime: parseTime,
      readSchedule: readSchedule,
      test: testAlarm, bell: bell, speak: speak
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
       إسلام صبحي has 109 surahs (missing 37,39,40,45,65) and
       حسام الدين عبادي 52 surahs in the source — UI says so honestly. */
    var RECITERS = [
      ["mp3:islam-sobhi", "إسلام صبحي", 0, "https://cdn.mp3quran.net/audio/islam-sobhi/r1/", [37, 39, 40, 45, 65]],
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
      ["ar.muhammadjibreel", "محمد جبريل", 128, ""]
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
      '</div>' +
      '<div class="qbody"></div>' +
      '<div class="qfoot">المصادر: المصحف العثماني (مجمع الملك فهد)، والتفسير والتلاوات والحديث من مراجع موثوقة. التلاوة والتفسير بالإنترنت.</div>' +
      '<div class="qoffline"></div>';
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
    function surahFileURL() {
      var r = reciterOf(state.reciter);
      return r[3] ? r[3] + ("00" + state.surah).slice(-3) + ".mp3" : "";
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
      else paintPlayer();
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
        body.insertAdjacentHTML("afterbegin",
          '<div class="qerr">تلاوة ' + esc(r[1]) + ' لهذه السورة غير متوفرة في المصدر (متوفرة ' +
          arNum(114 - r[4].length) + ' سورة) — اختر قارئاً آخر لهذه السورة.</div>');
        return;
      }
      state.playing = 0; state.continuous = false; audioLoading = true;
      audio.src = surahFileURL(); warmAudio(audio.src); paintLoading();
      audio.play().catch(function () {
        body.insertAdjacentHTML("afterbegin",
          '<div class="qerr">تعذّر تشغيل الصوت — التلاوة تحتاج اتصالاً بالإنترنت.</div>');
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
        body.insertAdjacentHTML("afterbegin",
          '<div class="qerr">تعذّر تشغيل الصوت — التلاوة تحتاج اتصالاً بالإنترنت.</div>');
      });
      lsSet("qLastRead", { surah: state.surah, ayah: idx + 1 });
      paintPlayer();
      var el = body.querySelector('[data-ayah="' + idx + '"]');
      if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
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
    }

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
      var html = '<div class="qtools"><button type="button" class="qbtn qreadmushaf">📖 مصحف القراءة</button><input type="search" class="qsearch" placeholder="ابحث باسم السورة أو رقمها…" aria-label="بحث عن سورة">' +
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
        else showBooks();
      });
    });
    function open() {
      panel.hidden = false; panel.classList.add("open");
      paintFs(); enterFs();
      paintLibStatus(); precacheLibrary();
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

    /* ----- مصحف القراءة: second mushaf, READING ONLY -----
       عبدالله: «مصحف للقراءة فقط يملي الشاشة، لما تفتحه يطلع من
       المنصة ويملي الشاشة» — in addition to the listening/tafsir
       Quran above. Clean page-like full-screen reader: surah
       list/search, Uthmani text (embedded Amiri Quran), round ayah
       medallions, last-read resume, font size, light/dark, offline
       from the cached full text. No audio/tafsir controls. */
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
    var rstate = { surah: null, font: lsGet("qMushafFont") || 32 };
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
      rstate.surah = null;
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
        var html = '<div class="rtools">' +
          '<button type="button" class="rbtn2 rback">→ كل السور</button>' +
          (n > 1 ? '<button type="button" class="rbtn2 rprev">→ السورة السابقة</button>' : "") +
          (n < 114 ? '<button type="button" class="rbtn2 rnext">السورة التالية ←</button>' : "") +
          '<button type="button" class="rbtn2 rfontdec" aria-label="تصغير الخط">أ−</button>' +
          '<button type="button" class="rbtn2 rfontinc" aria-label="تكبير الخط">أ+</button></div>' +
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
        if (pv) pv.addEventListener("click", function () { rOpenSurah(n - 1); });
        if (nx) nx.addEventListener("click", function () { rOpenSurah(n + 1); });
        function setRFont(f) {
          rstate.font = Math.min(52, Math.max(22, f)); lsSet("qMushafFont", rstate.font);
          rbody.querySelector(".rtext").style.fontSize = rstate.font + "px";
        }
        rbody.querySelector(".rfontinc").addEventListener("click", function () { setRFont(rstate.font + 2); });
        rbody.querySelector(".rfontdec").addEventListener("click", function () { setRFont(rstate.font - 2); });
        rbody.querySelectorAll(".rayah").forEach(function (el) {
          el.addEventListener("click", function () {
            rbody.querySelectorAll(".rayah.mark").forEach(function (m) { m.classList.remove("mark"); });
            el.classList.add("mark");
            lsSet("qMushafLast", { surah: n, ayah: +el.getAttribute("data-ayah") + 1 });
          });
        });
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
      precacheLibrary();
      rShowList();
    }
    function closeMushaf() {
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
    window.__pwaQuran = {
      open: open, close: close, openSurah: openSurah, openMushaf: openMushaf, closeMushaf: closeMushaf, openMushafSurah: rOpenSurah, showTafsir: showTafsir,
      showHadithBooks: showHadithBooks, openHadithSection: openHadithSection,
      reciters: RECITERS, surahs: SURAHS, state: state, audioURL: audioURL,
      precacheLibrary: precacheLibrary, libState: libState,
      libraryURLs: libraryURLs
    };
    /* First online open: save the whole library in the background. */
    setTimeout(function () { precacheLibrary(); }, 4000);
    window.addEventListener("online", function () { precacheLibrary(); });
    return { open: open, close: close, openMushaf: openMushaf, closeMushaf: closeMushaf };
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
    var fx = document.createElement("button");
    fx.type = "button"; fx.className = "pwaMenuEntry"; fx.dataset.id = "pwaFxBtn";
    fx.innerHTML = "<i>🍂</i><span>المؤثرات</span>";
    [head, q, rm, fx].forEach(function (el) {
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
            return Promise.all(keys.filter(function (k) { return k !== "prayer-library-v1"; })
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
    var alarmTest = document.createElement("button");
    alarmTest.type = "button"; alarmTest.className = "pwaMenuEntry pwaAlarmTestEntry";
    alarmTest.innerHTML = "<i>🔔</i><span>اختبار تنبيه الأذان</span>";
    alarmTest.addEventListener("click", function (e) {
      e.stopPropagation();
      if (window.__pwaNotify) window.__pwaNotify.test();
    });
    if (upd.nextSibling) menu.insertBefore(alarmTest, upd.nextSibling);
    else menu.appendChild(alarmTest);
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
    var fx = document.getElementById("pwaFxBtn");
    if (!tcard || !quran || !mushaf || !fx || document.getElementById("pwaBelowTable")) return;
    var row = document.createElement("div");
    row.id = "pwaBelowTable";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "القرآن الكريم ومصحف القراءة والمؤثرات");
    row.appendChild(quran);
    row.appendChild(mushaf);
    row.appendChild(fx);
    tcard.appendChild(row);
    /* عبدالله: icons row NOT always visible — weather strip tap
       shows it, tap again hides it. */
    var wx = document.getElementById("wxc");
    if (wx) {
      wx.setAttribute("aria-controls", "pwaBelowTable");
      wx.title = "إظهار / إخفاء القرآن الكريم ومصحف القراءة والمؤثرات";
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
