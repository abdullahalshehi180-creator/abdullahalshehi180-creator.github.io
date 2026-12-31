/* Install / update / TV-remote layer around the original platform.
   The original design, themes and behaviour are untouched. */
(function () {
  "use strict";
  var standalone = window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  var params = new URLSearchParams(location.search);
  var isTV = params.get("tv") === "1" ||
    /SmartTV|SMART-TV|GoogleTV|Android TV|BRAVIA|Web0S|webOS|Tizen/i.test(navigator.userAgent) ||
    (window.innerWidth >= 1400 && window.innerWidth > window.innerHeight * 1.4 &&
     window.matchMedia("(hover: none)").matches);
  if (isTV) document.body.classList.add("tv-mode");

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
    } else if (mode === "update" && window.__pwaWaiting) {
      window.__pwaWaiting.postMessage({ type: "SKIP_WAITING" });
      bar.hidden = true;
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

  /* ---------- service worker: one registration, update notice ---------- */
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    var reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (reloading) return; reloading = true; location.reload();
    });
    navigator.serviceWorker.register("sw.js").then(function (reg) {
      window.__pwaReg = reg;
      setInterval(function () { reg.update().catch(function () {}); }, 1800000);
      function offer(worker) {
        if (!worker) return;
        window.__pwaWaiting = worker;
        show("يتوفر تحديث جديد للتطبيق.", "تحديث الآن", "update");
      }
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener("updatefound", function () {
        var w = reg.installing;
        if (!w) return;
        w.addEventListener("statechange", function () {
          if (w.state === "installed" && navigator.serviceWorker.controller) offer(w);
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
     iPhone has no triggers: closed-app delivery there needs Web Push
     from a server, which this layer does not provide. */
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
                if (enabled()) reg.showNotification(p.title, p.options).catch(function () {});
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

    btn.addEventListener("click", function () {
      if (!supported) {
        show(isIOS && !standalone
          ? "إشعارات الآيفون تعمل بعد التثبيت: «مشاركة» في Safari ثم «إضافة إلى الشاشة الرئيسية»، ثم افتح التطبيق من الأيقونة وفعّل الإشعارات."
          : "هذا المتصفح لا يدعم إشعارات التطبيق.", "حسناً", "ios");
        return;
      }
      if (Notification.permission === "denied") {
        show("الإشعارات محظورة لهذا التطبيق. فعّلها من إعدادات المتصفح أو الهاتف ثم عد واضغط الزر.", "حسناً", "ios");
        return;
      }
      if (enabled()) {
        try { localStorage.setItem("pwaNotify", "0"); } catch (e) {}
        lastSig = ""; schedule();
        show("تم إيقاف إشعارات الأذان والإقامة.", "حسناً", "ios");
        return;
      }
      Notification.requestPermission().then(function (perm) {
        if (perm === "granted") {
          try { localStorage.setItem("pwaNotify", "1"); } catch (e) {}
          lastSig = "";
          schedule().then(function () {
            return registration().then(function (reg) {
              return reg.showNotification("تم تفعيل إشعارات الأذان والإقامة", {
                body: triggersOK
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
      events: function () { return lastEvents; },
      triggersSupported: triggersOK,
      parseTime: parseTime,
      readSchedule: readSchedule
    };
    return { schedule: schedule };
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
    var scope = document.querySelector("dialog[open]") || document;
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
