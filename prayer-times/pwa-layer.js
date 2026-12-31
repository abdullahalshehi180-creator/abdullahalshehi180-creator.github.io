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
