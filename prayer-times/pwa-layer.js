/* Install / update / TV-remote layer around the original platform.
   The original design, themes and behaviour are untouched. */
(function () {
  "use strict";
  var PWA_VERSION = "v2.0.47";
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
    function bellStrike() {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") audioCtx.resume();
        var t0 = audioCtx.currentTime + 0.02;
        [[880, .5], [1318, .28], [1760, .16], [2637, .07]].forEach(function (pr) {
          var o = audioCtx.createOscillator(), g = audioCtx.createGain();
          o.type = "sine"; o.frequency.value = pr[0];
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(pr[1], t0 + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);
          o.connect(g); g.connect(audioCtx.destination);
          o.start(t0); o.stop(t0 + 0.95);
        });
        return true;
      } catch (e) { return false; }
    }
    function bell() { bellStrike(); setTimeout(bellStrike, 550); setTimeout(bellStrike, 1100); return true; }
    /* Embedded real Arabic voice clips (حان وقت أذان/إقامة + prayer),
       generated TTS AAC ~9KB each. speechSynthesis on iOS silently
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
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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"
      ]
    };
    var PRAYER_NAMES = ["الفجر", "الظهر", "العصر", "المغرب", "العشاء", "الجمعة", "الصلاة"];
    var voiceEl = null;
    function speak(text) {
      var kind = /إقامة/.test(text) ? "iqama" : "adhan";
      var idx = 6;
      for (var i = 0; i < 6; i++) if (text.indexOf(PRAYER_NAMES[i]) >= 0) idx = i;
      try {
        if (!voiceEl) { voiceEl = new Audio(); voiceEl.preload = "auto"; }
        voiceEl.pause();
        voiceEl.src = VOICE[kind][idx];
        voiceEl.volume = 1;
        var pr = voiceEl.play();
        if (pr && pr.catch) pr.catch(function () { speakFallback(text); });
        return true;
      } catch (e) { return speakFallback(text); }
    }
    function speakFallback(text) {
      try {
        if (!("speechSynthesis" in window)) return false;
        speechSynthesis.resume();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = "ar-SA"; u.rate = 0.92; u.volume = 1;
        var v = speechSynthesis.getVoices().filter(function (x) {
          return /^ar/i.test(x.lang || "");
        })[0];
        if (v) u.voice = v;
        speechSynthesis.speak(u); /* immediately, inside the gesture */
        return true;
      } catch (e) { return false; }
    }
    if ("speechSynthesis" in window) {
      speechSynthesis.getVoices();
      speechSynthesis.onvoiceschanged = function () { speechSynthesis.getVoices(); };
    }
    /* Alarm ringing عبدالله asked for: adhan bell rings a full
       minute, pauses (غفوة), rings again, repeating until he taps
       «إيقاف المنبه». Iqama bell rings half a minute only. */
    var alarm = null;
    var stopBtn = document.createElement("button");
    stopBtn.type = "button"; stopBtn.id = "pwaAlarmStop"; stopBtn.hidden = true;
    if (!isTV) document.body.appendChild(stopBtn);
    function stopAlarm() {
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
      alarm.phase = "ringing"; alarm.cycle++;
      stopBtn.textContent = "🔕 إيقاف المنبه — " + title;
      stopBtn.hidden = false;
      speak(title);
      alarm.timers.push(setTimeout(function () {
        if (!alarm) return;
        bellStrike();
        alarm.timers.push(setInterval(bellStrike, 1100));
      }, 3000));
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
    }
    function alarmSound(title) {
      stopAlarm();
      var kind = /إقامة/.test(title) ? "iqama" : "adhan";
      alarm = { kind: kind, title: title, phase: "ringing", cycle: 0, timers: [] };
      ringCycle(kind, title);
    }

    /* «🔔 اختبار تنبيه الأذان»: bell+speech now, local notification,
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
      alarmSound("حان وقت أذان الصلاة");
      var lines = ["🔔 النطق «حان وقت أذان الصلاة» ثم جرس يرن دقيقة، غفوة، ويرن مرة أخرى حتى تضغط «إيقاف المنبه»."];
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
      test: testAlarm, bell: bell, speak: speak, stopAlarm: stopAlarm, alarmSound: alarmSound,
      alarmState: function () { return alarm ? { kind: alarm.kind, phase: alarm.phase, cycle: alarm.cycle } : null; }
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
