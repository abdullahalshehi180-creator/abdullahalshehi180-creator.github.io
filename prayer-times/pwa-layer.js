/* Install / update / TV-remote layer around the original platform.
   The original design, themes and behaviour are untouched. */
(function () {
  "use strict";
  var PWA_VERSION = "v2.0.48";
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
    /* Embedded real Arabic voice clips («حان وقت أذان صلاة الظهر» /
       «حان وقت إقامة صلاة الظهر», each prayer named),
       generated TTS AAC ~9KB each. speechSynthesis on iOS silently
       failed for عبدالله (cancel()+delay left the user-gesture
       context), so the voice is a real audio file played directly;
       speechSynthesis remains only as a fallback. */
    var VOICE = {
      adhan: [
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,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",
        "data:audio/mp4;base64,AAAAHGZ0eXBNNEEgAAACAE00QSBpc29taXNvMgAAAAhmcmVlAAAu721kYXTeAgBMYXZjNjMuMjQuMTAwAAAAQA4AqDMDdhANlAViec8z3B8n/H2Xnj85tx4NgkLv9OST539T+353ETIX8XGX1z8hrRy23PdtzG1xnzetTZMF981u5+SP2/ncHg61hmdCWYSowExAJgMTgSSc2Tgb7oMQUf7iTSy99EbMgOLubjTWle5DATEMmMV3g1XN+Y7/0h982Rlv/X/Xx2xz25vOP1n3z1zsjuD9J/E2Bov1/C3nKHFjp7f/p/Z+L+N/uf5P1/R/ANg3r5BLFAWHAWJA2Ci+K2Froq8RzrF+8dW96sikDRgDGNTfEhN5sle39Hxp9j5q/Ee7563j1H6x9bosHrGuc/fGZDHwLkj6XlLYvE8gA0bvfNG6+euoPqb6hLijRt/SONfp/THSO+vYN/7y9k7juK2dRfiLrF23tzP/QnJP3v6Dl3oP5jXdzdYfw7yhrq2ZcbufE9onPCviO0+BvzSdLTbeeIO2MpAVvgNg/a8yRWQuyOh9p9qRGJQXW+UMN9LcmlMu7c4DOgxGHAANDD3cYhORaLUsTBkL2PAiXwMQgDBJSrzP+LmPKdJ0f9zmKPKbkSjYtxZfc9aoeswaz4r7gisGqjMfImYngJLYhfMNbbVQGDAwICRmbMZ2UkAiU6L6uUK4AxmoLYoCqFfBGKMqoF9QEUMegGAhvBWJyKO7lXp6EL/9VX9LkLJasojyzoF0AUWSghZTnnnnL35Rk1fUb5HE+dc6lfn39WU8ZTf10FAPs6PBZNLdOJAKdn9yqVCqfSWFAAiIgyySGqEZ9B7B9isLuKgDASxuWOhETSIWpdWUQm+GmVMXBMbfMcADDG5ygAYeLQk446ZYaZa0qhEqowpRKcq0MgZTFDgZh5DMfIiAIWp5M5TWIKIgLvLPEApQZIpQqgEcAPZXrbD7DArDAiDCxC+qFng63DF7zztrxx8e869TnpV1VXvrOxlLz8nclcvk1RKHUQELcOjyYCai+f8yxxxv5P+LRz2/08AfEPaGf5S5cOqnR9ww9L3ou3rm6sozp/GgxaLuMxsqgadWDGcA3AMc5Wwu8er74EBoXCINJaAYZrpLceCZYwHUYwBgCZNss1RwHoHxnVWR+4+z1WB8YUak3PuCYIjUVufYTagcvI2NfBZ1T4zD718KyjSXyEM1ZbPVZbjnhQZKmvqNrBvw2XewwTat0+oNAiWLbm7WnnEnVEKM+wSGPHRsqgZcbEW6DaElGLGcg7CgioDhKWOru6rAbSJEqWdZZr6cuyIskLMT0lbmY9Q1MFVwjmBXniUnAm284kFBly4VBREaFMaMBGXfbjIpXkbhHV7ee/wKwdONAQEYsjMrLvLlixKhmE4HAhgmGJjuQdgbx66DIDdmwvsCCp4kchNB59cci728sKBAnKBILMsQxKTLcqE5aBBlBEGHQBMtJkQG74eJ9eGyITfWgCcSaJZz8LdSBMp5pCgg/IxHmtpEUsTiA1byb9amW2+ocIxkN7OA+1n82d2eCvAA6p/WzGssybG+W4vqHZhJcqX1729J1XR7Xt7pumvDCqUb4wK0DDf1Lss8d/m5VyqmVHGHd2AqhbVuKclSdUyVLLJ3pBDQxFgxKmMMb6SU6mCQqMmTniQoxW3ZkZakJzxjqlFIOgyF3pM/sbD1XzJIGcsXXDfPy9GFZnEzylEnv8JQkhb89EFu9UpEGPzeeF3wzrznMwgD3oZjWt+molKgUD2ueSDI6PfZVEdmCWSx1/nPGauoyZoQENCQ5ZxE4ANyhBJDg2DjyR2tBmnL3H/4KD5lIPdYqd9l9nuR+yL4Jmz7jBPz/krugX4uY6ug3m1VU/nuy/Y9j7ttwfMDZrd/x7M7Os8UUL9uZAyAqUAX7URfaCAzE/d/kl4hZIQWINKxAGvffh8e6WS2aYIB7o5/ULN/jvnwIUpAtDCVLc70/MnwftOY9X/+Vbm8j/UE5M4njJ/WirL4awLYex7rJ/Cf71RZP6Dsiuk438lyGT4v0ORHAxsWTg1gdT4u/wtEDRWn8gG/fcAFp3PSAqe4Z2AL2Fb1Nl7s/Kej4uMaYzY67PqypAUxNmjN770O50F6hJ4zudIeu+1rpZ4Hjuu8cR6g+HiOvr+VNNwBDJ/e+mdlSJvtjaYiXtv542X4k+PXj+W/frKTj3++d+hilG+N2BS+9XZi1tesbb31yp3lZPFMwODuO5768m6r7hiMes9ZU54buLsGemOGzFjjka23U8zXQJ6f08/B8gTMmyo4m5qq+3xG5IgmyxNulH5svHdt018srdC2U63CzDnyLoWfxvb0EshZxy3Y0Q4QhBH5+Ja03ajJAA0GyUCEdST8BquPZSgIkIyElCnQTyLrQcD6L3HNHItuRWSww/ZVxrbC1n9YtFhwds9QVQqOuyNK86MHR3v3xoahqhXlm8DHfLgOx0UAsQS5Bmeox8sOK+n9mSnInX2lPB4z900X6bFbbfuhrl5De3IsYdXOTETNzaB3XVffV501oSOnLonk+8dz8YfDxJg7fyPEafmzVPS6b5pYdkZQfXnW/iWFc85fw6OXF9zy50F5y7dkTftajn6sQ4/nKmOWeIRlV7rajiPje5tHxLU2O9icU/y589jnuLKL7Fnupdh68pypjbjG+nvnICtKSY5ode9E6Hy6gr+FtW1N0xb3jjdvUNXUpYcNz4cVlBAfcE5nnRuiWCNW+/nbPFkyLm+CZb/X4tqeM5o2sVlQCFjE0AHF5oQD6TRmWyGiSm+JNMmmbF1TgAEE968RJwsR2/h1ezl5e55UXz6jFXKk0mTJnlXAif2z8RWQfjPAqNwchNZ6zDdAv3H+S8F09uNZ8b2+5J4bCGBuL/8zZxfxnye5cp8CijkWEcTcZrXAIItplDuv0D8nw9T7ZzdoX79bErs0LPoKIB0/9wlct48l8DlUWllrsj7X/hiGF7lwQSnVWZOjo+BAyUxRr8NvO1rwOdKRppcqp0mPE6siQegOdpP1uLbwsiou6Wlu0PbuFSV+5VxZ6miL8aeR2OjSEellqlRZ2wz5qGiwKvI4UZtOBDfoZFfuO1ST0MV6npG6Zir0c7MvDmN2d4rehaUJvxZUmhfU5ykmhOEI4p1Zj7nBrtfPibqk0Jgzhg0UivuH6vGk2rTQgOc7KwyG5EEkY7eYknNSlIqbrzrc7RjVtYzVboqgStqvSCGXSyy1pzLajvLMG5QDgmUk6dKdRUavjZiqUS377t+9OzC42bZTe+zOtIL790Ghsx2FfiYRcj1XoceFo4riMI4fB360hllkE46Sb+vcA+wa9dlfVPwaaQo8jWHuVkLtp8xOP3avPwn8gNNq9vw+e7/vh3Dbt7sk2xt6EcSYwMz01TFgLJemfn6zbuvhwFtuUj8eAbofTXkMwAForQDhWbIM5DNwASI3rxElCxDfZbPnzE78pj47OZrtdwrzyvd1q61YnLCnmrRDzbdJQEQnkWVO9jiLhFm31QmU31TZkgCLk8Yxx+GtVOF0lTUWdcM0/c3Mv6fH5+V6qkHKwqhNKRMJ/B6Pa1jsLVPmUupJmHkIBAYZYB/w7OrEfr3GPF1iE6X/p/140vufA2+HDCAgatu8nF+jmGK8EhfCpO1tdNn6RQ3pnBqJfirrGpBClTpUOkEGz2dLy7WqB5ExqPjTPFRr3S53KtKVhkkspTmqprUgUKZpo+Pq8zvq3+JEijU5yJqJD4TOnIYSI9XHqSc2ezSHRm5kRhkQnnJlt0xnhybUmnV1eXbncpznXGIZznIqU0dbJJhHnaxSLIVukT0TJ064ysMqKs7kmmmmnBJM4CHHkyaymRtG5Ot7ws9pVUrJFXpWlRfvtsbCjbVolKanZWbSMoYL1Am2xJ64KVPi1lXRPFA3Tq59UpXC3R3Bq6rINKW3bg2BBI19t/8/1ArOc5gABWctTid2wnJMceeedV2U5vhgK7f7rnC7vyy7/RZt7L+/vo+aa+NBlW4vs3V22jLnmrz9nj2+X/3lnicFLLLvpxTCRTCRANqZj0OGfmmPGakCJAACFhBLoEKZnbgBHDeu0KcMDcMFUMDUJno0D5+P2n1p3u2TretzL4rL68VUeeavgMTdQNUQdqy+pPWQlbLKxVYx8wxP7+fSS9TI7ZUymTNLufEZRO6wklDizE/HawioHJo30J/DnXbPIzkrodmjdS0roG83I5z7idmmskoY8eTOqD8ic1e1l/LZ2PCf8P6vCq+9ORLqOw8Gge6t9b3wwtfZ4juC0ZW+7xRp8y4yWcXZ83KLtKp6qyonSubXTV+LOl7TmdveFLC0AY4hUG/lRmNS+5y4anUdl99pAHGc5yM1sq4qq/gWeNpcavn7lvI0zOCiQBiBOrOp/Q3SRR66JPG4ZStlb/D0wAvqfemcafUZUhBC5nyDpRY7GDe0deTRuQuc5yqa04Exo1JMmR39NOEeUyllRqLLNHVZyspN5l6GfFKI4NudgJ4cmaZSNwwwHKxK3ZET582CL4qBRkLMo59K2CWFzjxytS3eYLzf+3+sgAGtFbL0HOcnkSAtttnx5k+KELCDekqL2XV1+i05TmJkTbpp70c+nfBNrLxNtV08erqkKFwjWt6QAnCEkhkEVFBOvOikVtLw4pzuVCU8o8wznOc53/d/j1wDf4dEC+Ng1O9z9HABIjeukHI0DERHETl3600wcfPHDpPFs4rZzx0y+TaXucGlG2gByjbI4JYcbkYZqfYPJMEVdrvsuprIdaOOOMbSMReKpUUnFIfIEPfPW5Eyf8H8cdsCnIGwrR1VDFAOjRwDKTbOijt82N3NmX+Lt24xmilRafBmk1Ue2q6jV+CWy9Usx4HbLXDAWdtQj3PckuccxzPDypzZDfk/xmhbh5XgaGoid94QOeEABznOMUxJjCqNJH09/QzrR9CY3AiTxsPcd2ylpy6L9ndtJJWiAJ9Ih5T5gCCVPT9Pd2ptAdDn5PoeAEY8/LK+3oZTw1+DE6HErhhzu+4zhja2jwJgMpMYPdBRy2BNwA8Pvk4UQeGflTjR7taonNfucz4hMzqAFPcrPbfhqHYOnM14sJAy+jDwARw3rfCUGI4EQYEKCI75HJGA4MxeTWSuL9+HP13vL8771I0ozeDyUAeYmwlLjCm7HMT11iXJrU+5sdsbfdMmJIzV9S19Nsfwh0+d+30ZGg7AcLzx+A4gKYcWtP5/D0MULMGw7jaehniDDl8P/PpkMjUC42H2O18NqItWRxe3HQc3w/AWZABEQAEQ70dot6n3EvjqfQCNrIp7dymKFRuItK0Rfl24zJxgR+FXckQm3AQCQsEvXyopbFTnmmSyxCSIONEr4U+P+9MkIqeuAAP2j82rgaeddc4C6stSdpbfwjTqYRKIAxHhweJlDBEy9fl+md8Mjw6LFp6akwPYD2Q909lAuwKcAJ19xLgkmqYgwAYhBgNXgMJN4HhNcwcBNjeQVxoyLNCBISdfKOzhy1q6bQ47vruu+FW43msuub0BQ09zjfl0x8QWxC4H+r/B+TXsIyQLqU+ydv+w4SqYh8B4J7fyJm+KyBhD4jOBR3JLgpDav7e4uPeKs19D/p7yzRou2GLjnef75gcVhTWhNIVfMfa883nDY7KmS6UNX4OqwJlrGiCooAvWqFTvbnGLwvYOYuIsmSXHk167V5KRYBYmui5IQZEx4ZzqgLvZQZWNVows7lidvEdnUdjY+eAGt21Wr9Fp9NSrgLxa1c1odK2I8rU6RpcVPlWAr0+Veh6Gyx9jvoAAAtGeHpUTyVTdW33aYZ8ymKW9dvtFwPvNOOdDTOO1CQPP8A2PvkC/j71Ow9K/hske7AEYytjgATY3lHa2IhRloRKrPUHtsl797x5k4wrTcvw8muZ2/JrvqmlAKNsj/slvLqTClYAZwfyxMBo2sbvP7bs18sitwcC+R9haINub0DLTFUOUlOOOMWjT5sVvQ+Nd0sF0KiS8aamKxqCCYWEATBA4AlEoABQBSUgAAUBNZFJcAmARIAIBEBEADiYwAAAFplwADgEON64w4gwIRMFQwPQsMhH/Q42mcuLL30tLk1vJzvrOX3r31uI6u/RpQCjMXADRHn/2b7OLR11jIJH+Evxj975Iuk2kcg5OAFxxx6RQPBlyi4nEJGTZj/iWG62++UzwOZiZ1PkAt1uJBGQa+ZDRH6D7R9sqzjPrPn1Y26ojRcNPdmy9tQw7dsd/PkGTq7d+THFkTGaYAMIMTACiiBtJiCMAGG50yoIXKgjnShAmS8FNyNTcgWyOjRwVzUafZY7zJ6eREeJTPpXeq7OIgMEDJsdqQmeJbTLbLjT9OzV2taQlKK52oTRrbK6a4/1+mO2fVcWLydrVjFLABSQX0Q3fKPv/3G4Z1lqctUsshOCoR2FoZM6e0JpWh45Wz3pKn20rVurLGMVDaDITXfeSmK1iLaDFM7YmiIEJ4zliok5qN2U4LKOXlnHq6qWKpelG/4EHpU6vL9CsszPXUYAYhCAYgQpKqts4l1bsvPNwyRRuynMYiIAgUVVQQaQmoRxfO+MJAWzBnnfIl6RjLpPmBwEmN64wdEQIiQFBaFAiGAkJjvbZGS2b830s5zWHLrCmvdCLvrvQRNx7kFphLo7QIgXlKNF4yVnRkoi9AwtQeqNukJE7SLx1sCq1tI6sS39611tTqBDI3MX9L+lwP0nZz5M9G5eB3X4FbfJAgTwrGo11bv2l0WXQ11yMhIptC2InBWYEOyL1SS4YwbOtVNmpIY6GFZ4ludsBgpLhvYh+/mQTFqHDRaf0GXWakMzdSd5O6NOapxLZTr1PQANACZswM2H8unzzSXx1AAYfMZw05ctb5EMpudOnJBdSk7KWyyBzexRb6+9WNriX7LasgN1qybFlZxb1kzs6GL2HaupCzUYE5jHGBNe+fazbTbifoUISkUkop3OSqMRNFI5qAX03OeV5dVnO1dV174N810gTva7/KBQOlXkYewHAASxXoMR4MRRgQdCJW0GXRv4wYu71lh4HXHf5d+YFtjppQCjCkH74RwmWGLst1hiicf+/0IP/n32sVIpYQmCFEKPy7khYbnazTOF8GtGYbi5/eJ93BkKRYYiUAXGUEhlVIgJAmAgVAVMQDKDAZf4fwp4fCBIBT5lBp/4PBD7kYsVAAATAAAmACgAC2AAlBwD4nji4Ai0kYDXN/m5BZ22NpTdBVWSkXuzEnLoNrvGSt52daxDE/pNc78s63r3+Hz7adIczxhOOxdAcCqPskvjJvUJxx1LESM+/LFUQ9JuGNcXD/nqPAxAdTozwqHDDRVp7PW7Hjzi0kqzw+IfD1vB2tXGQMfMhAuOMGRGHxdOxxbBLI4t/o+Ds4ihOfsvyvm7sz4Pb8lfqPxD49H/Fw65LZym61KkYfsv9/mu8Yf4z/r7X7fiUiWwyxbHG3NB8G7Ff9wdl/IdRe9pLmrUvdOyPU6Rxxuz+h8R8J+I6Q+4bMr/Mbsz5FYM6egs+0CB6900XSzDoVAmRTj/p1BoFHZfbKfqH93pLZsR7pSsXcP1ipphGs9YgaA3BVeCc0Ju3GRpLJkMWI31YPdXyMjRjrhXZJ3C5VdyL0uwutY3vmPlFxJFtkvZpgXjaqfkh3FhvL+R25ml/Hll7mFMce1JZghoqFZ1U8vd+QqQ6/XgISFKAhMDg/PqGt+aPO2N/186GjSP1+ntE/VdhvSnup25dOYU9l1fCUCdFPbYkZ1DzDc/cXV+j6RdEism/HvFCvNGOLBjXxjoQ6mkEMa4WEXy38afX+Hy3Hf+dcmMe6ThUn18pOVQVqXVys8DM2nKDFNFhkbWzYba+LOgekQ1USkhBOw3CPLDHhCW85Nm05IGriHKrBKzXgcMnAQ6eYst5aY0WgIcqkj+CwEeT/LdpBLCyVlZ8V46DMxjqW6yNd43SX+46bCmuQaxsSeBrIDNfsgcdpIAHHLP/8Qf0lbXQnZ5wzcSAzizFMaUfzBNsnYAIR775yaeTeHRtr1OowIR144R+Fv2fjxT26AKpUDkD5RbIGeSlFG2FsjJxazCzD6+2Zv6e/kucZf4FzduTCIPCVKkLFgXDAAAqvkA4lwCwAEQADVLDKPBqQLEQkUQDu2hq23Fs2KMllltwpMJoAtkpjlOAWZyrLCZX9w9U8mVUwP0wj80KtvcxAT6BTA9LQcABIp7tiBJ1B0EicAmlI2GRDxyeSduOZP0q+O9VntzvTvL6PHLLwERAOqKpJF8hOTikFmrbt15fXRmOF5bazLElMyoW0DLi/XG0tUafsRGXK2dz+NHaqYnZgfcsIg+7/XhvWdbFQR2oIRAkAHt93Dh8N054tttKPmNPt2sFdZg3SrkAkAAdWve+f1NgQbkv/mILLaJTzSJXATqf3tUT9tigRsCLAluLrxn09HGeNamyA2tr6n/sO1/Nn5ENctjmY9aoUfealZX1qqnIS4mNDa+FgIiISASAgAgABIBCgAEwACQREAAALm29p/dy5UaIL3MNq1t9NIm++LKKjxDjB0TRmno+YzLJsww9r6uhkwAK2IgATAAuAAcBPPeANwhCLEuhEoCm2tMvMlntPDOVudW+MzW3vJ29hJEZMV5urYyek9lWRSl7QTtCq336NZXa2PiPrtTzXKXk/4DpDOPX6e8Epie2Cjmt/z09WF1tlr07gv7YkXbfH2A7T7+07jT+Hbyv4UdvG2HgLbQQMpXAYTYUjntoHHIAW4ywBgxXtWAXoQ9gd0D6ec7+xXTvYYpZdGUsxi72uQz4SHgexNDVvnDaomaGhJAEolyPo1215VAaAFZBgAAJRKV+2L4z8eX/39YWBTp01b+mrJlW6sniLCvut8PR59nwqpYAv0CAAAoCTJZA4AE0N4A2xlHLQiUw+co45cC653aRXPS+159Trnl9dc20Lm/cRXgLV/4f9HT9K7IQJ0gqFOqIB1pzXA7Xz5vsikKerx7R3E6zwxpF5AMpSMuNEwnW+AsyDyCiwjyic6XFVywTFJfcvp26nW5YJxAXkqAC4SBEAL6YBMAABYOIAAUqAAJAFAAC4AAvcAA4AVI3gDbGJSEGZ9EItGZXlaeCaZGfqO1uZPtp9fn6j114+vjv2513nlpQCjbRI40/5e+DIf/e3C46+vjgawwDT0UoPjl7k3f35LD/1uzX6XWUjhTOMmFiFg4MXmqScbYa7AYWw4mQgcS1qptaCEa4FrnNBAkyVszvEUzbOcMrEp4x/4pr617PrgdZzUP7mdCSWnD78wynUI/1PkLQsNoVjTpATrDNl3H2MUAaABoQ1b/0Mq6K8s1rE6Nl2U+DhAAAF6IAACpYAHABRFeAMFHukEOiErYMHUatyMkLeNKs9PbnvOa3rGgR92lfHrbykyaY7/x8OJUhxXVILLVbIUkYgnCYTsgSFhUMgFIUACQoAAWAAQABMC9AJgBcsABMAAcBMJ/eCUPklaJQiZ4lDdNObkm71mZFzmYM8cx/Vv3BJhToBp8Tr6NAoeOfgIXawW3EbgsuIAJmc3ojPiNiDZJwLo1twJzSt1rvns6+w+RHSG/gkl8IagMMzrRDlqBhbQswuelPWNo+vUn2jWZH4O+FuVCsrvE/wg0pTN9hkQDXYtcA5iz3Au4rBtT/DqSIc3R9gkh2zY/Oij75ZMCVQngnLkUTJmUnOfr3lbLYyyRsihfdMXb5UZRwwaIAADgBQp/e2kgohtqCihohIEW158Tnq9443M1XHOdZrsvxYciGD4Sq4njD2KBpp8+ateeI2U0TUF/TtYkZJAbvcKAFKxyT7LPruMojUsqJrtBGl3dW3DRiLqwkoViKMgKzxxYA8OYAKgEyYAkBDzXfD4TZ/8f4ENwAATGv/tM8+l8EvCP90+pVbS797RS7J3dOfwMZg2WSQenRctCJKfKuZlhOnZNsIa01DCSTdbmk2GwwUdTak4OPWgrJVB9l9oE/a5Un/orITkWUKAsAASmAAAsAAcABRPedg30Yi0ImevDQG3CzQxmaF22e95+vMza1ha3ryRHzusZZZdbndt3PR/Ni9RqU2JdVKDvTfjMBjd+bCFIiuItWcwiIBKAAXIg7gAAygmAAABUBIAAACkQAFhQAA4ABRDeAVoYZ20Yi0QlNZRbvp1O04bnbJffxI8Hev781vedZoY2uz5SeT4672y1GxJxJoFXmf78dLZUPg7v/VPC5u9fKPp/3TruHlTsklP5yJAEkhQC/4/mdfa9hlQXALAvxhYLAAACoCFAAALBxAAkABACpeidwHAFIN4BWlEnHQiHSCQsPCV+DDjnOJfru3pqD/R3vj9L5/rOuBEPBVY1Bnj/h/r+VfkA15SOahhBGjUi6jkvidDcBnEqfIecejtEhKxQglHN0XZtusaILwn5xyOh/GNn3vQiDInYEBMAJcN6hMuAAFwkJgqAAKgAAJgAXABwBOFeszFHGjIOkEOiELvY2MXOm3DhjN+FnF84/fPj7+l57tcNKM3gAFADAaf5GNUBHvxrQzEnZ8ANNvVgNf4XQXhhxYiPmrBocu6QpIoiDFEVUBYQDLAIAXSLrAAJ+u1AiZ9va64gAGkAA4AE2n93I9oYKJSPcQ6zaX3vXPXedfQyZM3x3qh6euJtzcVEEyZIQAkqT4yCwXA7I7aPJLZ/9DWoWycy57brZgUtK8GU1OJkyjzLdLNzNHJG3qES7HgMQVGDN6eI1RZfC8Kyw9HnwJ6IUaIBehbqBb2llsPY5IKxu9CrTOri0lSoKCkZ1OYmKgAKTTZGk83rs4RMbhQ1rWFU5xDFUxUx0pNBT+wAJU5LZIplPo4rNWjkoWHbpy6/LsrR+vbLwAkUdVWTiO319wIBbPIfj3eAFqOjhyJhRBHP0hNDUJhpjx5+ZjJbQVS2m+1jV5pAcKkEkLbifs9JqkKD6ekuI/2ik3nyjcAE495Sj8GhEehEOhEOiEIpNrijNAVSabwUQP7Vv87yaqw1mnt1G7jOML/H+h0ikRh1kbczUVmoIkxAXSlEmBIYQK1EYSJA5AADKAJAUAANCiQkZCm3CA1bgwjCFwHABPjeuLDN+kEOhEOhEOiEIBMU7m+ktd4Lzd7zI/bm87lS66aUYUQARKANQIXJ4xhtsRanPBKfiEkc2RpSeERxhCOM8wQ/4S8fsfpfregpDUDNkcAQdgXGCRPTtGOC/DY+SPPEBb47y6e1oVkElKJAkEY3Gfp+49BLoEAqIixAXLgAqAIVXWEAAACpYBwE8N4A2xkG7RiLQiHQiHRCEI3gr1RfXS4SV433rby/eP585/RxwGlG2gCCgFLyicv0fp7RsY6/7So3KNP14OlQ5ExTYGudDd37J6g5L2TPXWSwwHxpcdHhulHkc6ucwvfQLnQGpjlGUeJJKJIWssmLAkiuCgFAEZfFeSiC4AAiCVgAAiAAAqBwBQleANohJx0Yi0Yh0QhC6Hp9Ru6Q4tGZnd7Hdft/33+er6qctKMs/8FAH6TXAz/2SLvRYup5FuJ0QrcXuYgDFDRDA+QNmDtmmvKnJCG+P1cytJ+IlhD93XbxNFIWTKheomCYuEyAQCQE1VABYAASmAVC4ACIgcAEuno4geXDwIXcjLbkYbdRQzosZo8K9lNWd5GumbBEJbk21WyIdzQ5lZmGLhWrzuzR5owmpyO3sBRQTHPcDSFvkuF42lxS6Yvx6ug+1SAKhEAoHyZEwsgW/1ukP12PTWuKpUcLhBQ2dArJ10241dwOwA3U7qa8vtgGM3uABAAyCRyc/sPC5Groz/x0gAW2Khwakuhcj43tDh5BHjn4fKEGuOgf1nV/BqdEmEfEpmx4WkZdRbortT+GzV6JNOl7KffmCX8nEm0rDWWr5KPwwGDXQz9KVciOhwLhlMcSdGl2tZDPq4j7RqV9GsOCUuaTYgxHinJAG52mtx9Uq3GTZ3vUxN7BkwHbZo0EQiHABSveANmaAs0Qj0Qh0Ii0KA2LcXEreJocsIe/H+/9c5PN2AyZqGlQD2zQwndMkOF/J25/6oU/v1dk027tG2qsaYkA6UeljrGmMHkZKxBgCmZmxxR3OuQ6Hg8M8OJkLgpyJQDDSLzeIoAIGO66RSI80AGYFggAgAxqsNgBIAAQAAHABQFeZg30Qj0Qk0LB0Yi55LG8cL05jbp39O549zcjSjCB3/xRhQ//4FazbtWvzYslfaszUzFhI74SBF5jm8NsUSEyuKKEWULjAWCKiUJhAAKhIJWuoxAAOQBUArIB0WAAABrAJgAAAO7gBKJ/eEcRG3MFVaRsziEUF4bvEplrZGS1YCLeITopWpntjQNfAgrp+6mx/rRza2N9ZemupZtP4aiSe6Feo5u2RqQ0fvzBLem4vp/dbc+cOf1SFcjDC8Nbl+vp4jgzkVLgIMGGNxRYg620CWY8VGz2rTYSBrvRUi9QGtTUk30/9x75e/Ub4JXGIvQDj356+t0Ztvj1delGe7WM8LthNih5Q7tj+48y/15oPiJ+ZxDS2GQ3Z0SEPmZ2mzO98fBgBHs7BgSmrzzKAQSNqbdpqr3AY7GWG+x/9BRudF04ndKm/ae6eYM9V0+2/QAOyjqKyRQEuxWMXh4SjslanmmhXiV2QhFKY8ugaBwFG94A2KkM4kIIWINoONBgTFFINfv82568Mv/8gDR9s5urRuC+JTVp/hrCpmN9TjZCzeE5RikyV1ObBKAmwq9pk0XGhoggqsKiSZTi/YEX7pTfG1Xemh3f3e+V33AhDg8TZcg8cz/xzimzewYLBCA6lbSwLT6dhviDEeEJ8hLMIx/xwAAK6lwAEAADp15sABQAApkS9DIZHTdg9bH6LeH+GCOXVABSIAB5oLPD5kQAlAAHAAUg3gDS2UakGLASgxLvF93fQvPEgvzn+P28eb5PIG9dSgSfB6CgLb5QKgDJVZk8W+02NdeGWmuedVZTMMwIrBcGlzzEsqB5vkyKMSTmJhKj7bQ5bod6LNMLqW5ldJVyXMe7yvmb0bSvO4M8jM5xDx6huYVyKilwv0kWJ20aIwfHilMBIAXCIAAAoAokARAAAYU+jYgmWAAJJlpb55067ZaAAAJgcAUg3gDFEMZBgEMChSTq3BjsFfdfO78vs9gf54ofjzBIdxbHXfcNu1AC8dypzRU/g0U9gUDAyRQwhXVinwQQo2WKFConAVDNMt23i6EPYi3W8iCerXLMKWmC7WZrgvx/4vD+6tLxcvFCWU4YdPitpx7v7wRj18VPTrudgrhKEL58zQXBKbY3tX5zAAC8KgiuJRAAEwWAGIAAAAjcMgABAJBE4AUhXgDEbEhCQLxcde6YeLcaJ0ajfa99Yvibb+v3/8OhDwFB9UIORllp2BSeExkKIXSgOwlKQ2KcNfeMhCN2AQ8IAO1qaun6RfMQexwMuStA6yekqXU5qQAooFIjcMrlb7AAbQe+Tdy6DituyE9ufL4UAYxh+2z2sMkxGzLR2tSP30gLgTAAARRC6Mmpg4JgA/YANsQAATAAFoRKxAAIhcBwBKp/S3BHoCJswx8uASQFIyMwSgEXFMpm5raHG10jQViIQM71EmNGTu02Jt+P6msrsjaHzWfc1t2RfpJyl9i4Ypz14b8LIjTFox4Y6xefMKXsexYUGOGJrY2IBIByPJENQCZULTAAQUAJWAcQqj9vhEe9RjD0yJOgGEr8tWvfOn+4xKVYJA+CwsBnzANNlAQHhsgohlk8aCalY/DxIevWDBDQZR5Yp057+pVVbM3/+/6wcM58Scrbi6rBJhMpzkqF2eq17N7gd2fQBjSd/haX/hMjeNR/N+OT4ATqf3EhyKZqQ7NMkJTFa2QTRTAUUCkSKAaLZBIdhurmeLEBt2WaTmreSpZdR9MZxlvkwJLsLQi+VeNlBgkXufPS5qYSQGMxAcb4stw2WWWAMgoY5vjjhNJxO8YQnBo5MkDWNU9fEnt26x63Yv2AGMU0aZ2MlKAQnoMGZjSRytG02UxGeyIFAN6xUbE4lPtOvgyHAL70zF77Qt1B3yo9nR33h/uksvAE494AosdmRBiE+n39Nxi08BeAZTk7juu2cb4g1rjiuwdXtE2MC1v92ZZ4nB3bIKuAmkG3atOd/rqTM6wIC0ZkQKFBYRjQJgDPasADL4sR5JeTf3hCACnB6MzdFT5mauKLsUOJiyuWHTXO3kZdD1mrXHx/C7fjhrQuVoWkLZu7lbF0Gq1yAkuwlQgCbaj1GD56Zce0WJ7sW32qYnuBqZqU/r8/o0YSfTlaypwEyN4fk0IjIKnGn12Y2SVhGabA8NwJ2zbd51B8+uGscN8W/JvfK1UE1ZkeHSC0olBInOQEZCiA0kCgBIQAITC7GnYgKAC6PeneBhS2H82VNJhzK3Y6JxOa1aLmLGmVc8qgZUuoayCnbUouMRi5EYWulyhZVtY0dlUIAAYshCCpsCjlqdFtUiKVfXvONhnGRV61bMbkuNVJhWMU2RYzCcoERJwEqN5hj8OhEamIQ4BjtHXo0G1LnLaoNfru+5kLBqG1Ux2jPXHTipJDaThZe6CrEhpeTuhAre4gLAhREnJAHxACYIgvfS4U/nzgAf9iJFw1+xnGbZjAVfGlznVbRFWwmy7gkZhUgVmDd6u4GsulN723lnGcRjmtJnIMc41PJiOmpFgqQKS0Y2NhTkxG8zWtxwNbYXPlI6wcWJKCa33mMrOPH5fW5KR4wABBcAS43lYN9CYhSWwAhjwL67QMEC5dsnPWThpRpCEQ8oBP8dTaKK2bc/lnrwid/iepj/dmq/NLQfP5FE55ORwzuW2CU+q37bVqXRC/VJcepWoTKPFj8kZyStq8naR6GWQHvZYMnQDOtE0xA/xzg56Pk+O2kLRSuvebFpbPYb7zy4a6CdACKBrgB69sCX0flgLeFC1WVtRtgC/lBKJr/g8mLwzpyH8f48AE2N5NCnQis8463gx0x2zONCFEHttM54qw0o0ogIAUbdAAd7kEdOdqM2s6S3W1Snae1Qp4c3FZgqJ7Eux0HD3hyejisNJkogrllUqkUCoFwYhEAMBsbConUBcXMdlAIAAnECIERUAExJEAuiAABAxACoAGAJDyC7gEyN4Ap0S6EVjjTrbbQ8DkFMuFx7svBcQbI2yCsoq9+yqldTvZhQNCqzspyVMndRb6aK5ind3tJQ41mlVSTs02aZjIwJAQxRcIjmyzN0viT/ztSSjSBf42fNd9yRcuAAKlgKAAW11AnAVqAXTATACY4IyfOpoubYAAACYEAADgBODeAKVJQj0IrfDyMAcnhbh4OXli3nqqxJJDSjbSJ5RtojhqrJoYlZtgyqJnfFhdkSiD0bT1mYizMl1UR2ELV/i8czr4AAz9rPjn8bF7Ik02Pg7Ul+cD5UQqxEqEQndBG4AK0uBcAAskAAAKqgAAJgFAACwAgAAKASLAAcAEqN5iFIW6EVk6Pp6QadvDpa6yc6mg6Yw0S40oBRpC4P8a21jHeVv06u19PG700D3JML+TIDmGfmbGV2wqUqkWPID+IjSIVFATkAFwqEAAFhQAALCAAADGmIhIARAAEAACIAALACwABwAEmN5GDfQisX0GEW4MQ6Cm2o5kytN2BwXwVk6FFVAtUaKhAmGDxIrPCS97ExRwLqkpzuFkxdAJAWFQRBeYEABIATACIDEJTAAKiuIAASAJBEAmuGIAAAiAWAAOAAQQ3lMPdCKw6aL8MhWuu1XgUws98DELHshWWDDOvXghiggUoiVRZ+hYkUvgVFwQmJAqFQWBEFAIAFAACqsAARACYAAAsAFAAQCoJgBMAAIABEAOAAPg3oCTB+MHWDZiw+vkYZM6ZiLVk24jSjaRJJQGyhL9soT69ERPq82Wai+ExqwYoSoZNkXWFilwnWS4iAigFAAuCYJABeKwAsALgQAIhmqBdQAqAAIAAACBcAAADACAAA4AA5jeAQhBAmAI9F8AAZvzs21ObG70E5EZ3ZKRkxsvojKEWKIp4STKYCAwAMbCCwAWAUKAAwlwBcYQAKAEQGKIAACQAygAAQAAMABhALgAAJcAA5iAHAOYgBwDmIAcA5iAHAOYgBwDmIAcA5iAHAOYgBwDmIAcA5iAHAOYgBwDmIAcA5iAHAOYgBwDmIAcA5iAHAAAEF21vb3YAAABsbXZoZAAAAAAAAAAAAAAAAAAAViIAAR1FAAEAAAEAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAANBdHJhawAAAFx0a2hkAAAAAwAAAAAAAAAAAAAAAQAAAAAAAR1FAAAAAAAAAAAAAAABAQAAAAABAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAJGVkdHMAAAAcZWxzdAAAAAAAAAABAAEdRQAABAAAAQAAAAACuW1kaWEAAAAgbWRoZAAAAAAAAAAAAAAAAAAAViIAASQAVcQAAAAAAC1oZGxyAAAAAAAAAABzb3VuAAAAAAAAAAAAAAAAU291bmRIYW5kbGVyAAAAAmRtaW5mAAAAEHNtaGQAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAihzdGJsAAAAanN0c2QAAAAAAAAAAQAAAFptcDRhAAAAAAAAAAEAAAAAAAAAAAABABAAAAAAViIAAAAAADZlc2RzAAAAAAOAgIAlAAEABICAgBdAFQAAAAAAbq4AAG6uBYCAgAUTiFblAAaAgIABAgAAABhzdHRzAAAAAAAAAAEAAABJAAAEAAAAABxzdHNjAAAAAAAAAAEAAAABAAAASQAAAAEAAAE4c3RzegAAAAAAAAAAAAAASQAAABUAAACvAAAB5gAAAb4AAAHIAAAB3wAAAeIAAAHZAAABywAAATAAAAEcAAABHgAAAI4AAAGMAAABOgAAAI4AAAIGAAAA5gAAAJcAAACAAAAA7AAAAIwAAADIAAAAVwAAAL0AAADSAAAAYAAAAHcAAAB8AAAAawAAAQIAAABeAAAAjAAAAIgAAAB3AAABDAAAAIEAAABpAAABBwAAALMAAAClAAAAogAAAKEAAADZAAAApgAAAKsAAACiAAAAqgAAAKYAAAB4AAAAfwAAAH0AAABpAAAAXAAAAFQAAABiAAAAUQAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAUc3RjbwAAAAAAAAABAAAALAAAABpzZ3BkAQAAAHJvbGwAAAACAAAAAf//AAAAHHNiZ3AAAAAAcm9sbAAAAAEAAABJAAAAAQAAAGJ1ZHRhAAAAWm1ldGEAAAAAAAAAIWhkbHIAAAAAAAAAAG1kaXJhcHBsAAAAAAAAAAAAAAAALWlsc3QAAAAlqXRvbwAAAB1kYXRhAAAAAQAAAABMYXZmNjMuMTYuMTAw",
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
        var u = new SpeechSynthesisUtterance(text);
        u.lang = "ar-SA"; u.rate = 0.92; u.volume = 1;
        var v = speechSynthesis.getVoices().filter(function (x) {
          return /^ar/i.test(x.lang || "");
        })[0];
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
    /* Alarm ringing عبدالله asked for: adhan bell rings a full
       minute, pauses (غفوة), rings again, repeating until he taps
       «إيقاف المنبه». Iqama bell rings half a minute only. */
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
      /* Announcement ×3 first, THEN the bell: adhan bell a full
         minute, snooze, repeat until dismissed; iqama bell half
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
      var rows = readSchedule() || [], nowMin = new Date().getHours() * 60 + new Date().getMinutes();
      var nextRow = rows.filter(function (r) { return r.kind === "adhan" && r.min > nowMin; })[0];
      var testTitle = "حان وقت أذان صلاة " + (nextRow ? nextRow.name : "الظهر");
      alarmSound(testTitle);
      var lines = ["🔔 النطق «" + testTitle + "» ثلاث مرات، ثم جرس يرن دقيقة، غفوة، ويرن مرة أخرى حتى تضغط «إيقاف المنبه»."];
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
          return reg.showNotification(testTitle + " — اختبار", {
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
