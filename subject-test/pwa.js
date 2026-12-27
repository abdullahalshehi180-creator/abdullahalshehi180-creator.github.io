/* Install prompt + service worker registration.
   Works from any subpath (e.g. /subject-test/): all URLs are relative. */
(function () {
  'use strict';
  var bar = document.getElementById('pwa-install');
  var btn = document.getElementById('pwa-install-btn');
  var help = document.getElementById('pwa-install-help');
  var toast = document.getElementById('pwa-toast');
  var toastBtn = document.getElementById('pwa-toast-btn');
  var deferred = null;

  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches ||
           window.navigator.standalone === true;
  }
  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) ||
           (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function showHelp(html) {
    if (!help) return;
    help.innerHTML = html;
    help.hidden = false;
  }

  function syncBar() { if (bar && isStandalone()) bar.hidden = true; }
  syncBar();
  try {
    var mql = window.matchMedia('(display-mode: standalone)');
    if (mql.addEventListener) mql.addEventListener('change', syncBar);
  } catch (e) { /* older browsers: initial check above is enough */ }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    if (bar && !isStandalone()) bar.hidden = false;
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    if (bar) bar.hidden = true;
  });

  if (btn) btn.addEventListener('click', function () {
    if (deferred) {
      deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; });
      return;
    }
    if (isIOS()) {
      showHelp('لتثبيت التطبيق على آيفون أو آيباد: اضغط زر <b>المشاركة</b> ' +
               '(المربع الذي يخرج منه سهم) في متصفح سفاري، ثم اختر ' +
               '<b>«إضافة إلى الشاشة الرئيسية»</b>، ثم <b>«إضافة»</b>. ' +
               'سيظهر التطبيق على شاشتك ويعمل بضغطة واحدة، حتى دون إنترنت.');
    } else {
      showHelp('لتثبيت التطبيق: افتح قائمة المتصفح (⋮) في كروم أو إيدج، ' +
               'ثم اختر <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>. ' +
               'إذا لم يظهر الخيار، حدّث الصفحة مرة واحدة ثم جرّب من جديد.');
    }
  });

  if ('serviceWorker' in navigator &&
      (location.protocol === 'https:' || location.hostname === 'localhost' ||
       location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        reg.addEventListener('updatefound', function () {
          var sw = reg.installing;
          if (!sw) return;
          sw.addEventListener('statechange', function () {
            if (sw.state === 'installed' && navigator.serviceWorker.controller && toast) {
              toast.hidden = false; // never auto-reload mid-test
            }
          });
        });
      }).catch(function () { /* app still works online without the worker */ });
    });
    if (toastBtn) toastBtn.addEventListener('click', function () { location.reload(); });
  }
})();
