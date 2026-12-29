
/* ===== قسم متابعة الطلبة — خاص بأخصائي التوجيه المهني =====
   بوابة مفتاح المعلم: لا تُعرض أسماء الطلاب ولا تُجلب النتائج قبل
   إدخال المفتاح الصحيح والتحقق منه لدى خدمة الاستقبال في حساب المعلم.
   المفتاح يُحفظ على جهاز المعلم فقط (localStorage) ولا يوجد في الكود. */
(function () {
  'use strict';
  var TEMPLATE = `
<header class="fu-hero">
  <div class="hero-in">
    <div class="hero-top">
      <div class="logo" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5"/><path d="m8.6 12.2 1.7 1.7 3-3.2" stroke="#5eead4"/><path d="M8.6 17.4h6.8"/></svg></div>
      <div>
        <h1>منصة متابعة اختيار المواد</h1>
        <p class="sub">مدرسة حمزة بن عبدالمطلب للبنين (٥-١٢) • أخصائي التوجيه المهني: عبدالله بن أحمد بن محمد الشحي</p>
      </div>
      <div class="hero-actions"><button class="btn ghost" id="fu-back" type="button">عودة إلى منصة الاختبار</button>
        <button class="btn gold" id="fu-sync-btn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/></svg>مزامنة النتائج</button>
        
        <button class="btn ghost" id="fu-settings-btn" type="button" aria-label="الإعدادات"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/></svg>الإعدادات</button>
      </div>
    </div>
    <div class="sync-line"><span class="sync-dot" id="fu-sync-dot"></span><span id="fu-sync-status">المزامنة التلقائية غير مضبوطة بعد — افتح «الإعدادات» لربط المنصة بنتائج الطلاب.</span></div>
  </div>
</header>

<div class="fu-main">
  <section class="stats" id="fu-stats" aria-label="ملخص المتابعة"></section>

  <section class="panel no-print" aria-label="البحث والتصفية والإجراءات">
    <div class="toolbar">
      <div class="search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
        <input id="fu-q" type="search" placeholder="ابحث باسم الطالب أو المادة أو التخصص…" aria-label="بحث">
      </div>
      <select id="fu-f-grade" aria-label="تصفية بالصف"><option value="">كل الصفوف</option></select>
      <select id="fu-f-section" aria-label="تصفية بالشعبة"><option value="">كل الشعب</option></select>
      <select id="fu-f-status" aria-label="تصفية بالحالة"><option value="">كل الحالات</option></select>
      <select id="fu-sort" aria-label="الترتيب">
        <option value="updated">الأحدث تحديثاً</option>
        <option value="name">الاسم أ-ي</option>
        <option value="grade">الصف ثم الاسم</option>
        <option value="due">موعد المتابعة الأقرب</option>
      </select>
    </div>
    <div class="grade-chips" id="fu-grade-chips" aria-label="أعداد الطلاب حسب الصف"></div>
    <div class="actions-row">
      <button class="btn primary" id="fu-add-btn" type="button">+ إضافة طالب</button>
      <button class="btn plain" id="fu-import-btn" type="button">استيراد نتيجة طالب</button>
      <button class="btn plain" id="fu-bulk-btn" type="button">إضافة أسماء دفعة واحدة</button>
      <button class="btn plain" id="fu-export-btn" type="button">تصدير ونسخ احتياطي</button>
      <button class="btn plain" id="fu-print-btn" type="button">طباعة</button>
    </div>
  </section>

  <section id="fu-list" aria-live="polite"></section>
  <section class="print-only" id="fu-print-area"></section>
</div>

<div class="fu-footer">
  بيانات الطلاب تُحفظ على هذا الجهاز فقط (في متصفحك) ولا تُرسل إلى أي جهة. عند تفعيل المزامنة، تُقرأ النتائج التي أرسلها الطلاب بأنفسهم من جدولك الخاص في حسابك على Google بمفتاحك السري.
  <br>منصة الاختبار للطلاب: <a href="https://abdullahalshehi180-creator.github.io/subject-test/" target="_blank" rel="noopener">abdullahalshehi180-creator.github.io/subject-test</a>
</div>

<div id="fu-toast" hidden><div class="in"><span id="fu-toast-text"></span><button id="fu-toast-btn" type="button" hidden></button></div></div>


<!-- ===== student form ===== -->
<dialog id="fu-dlg-student" aria-labelledby="fu-dlg-student-t">
  <div class="dlg-head"><h2 id="fu-dlg-student-t">إضافة طالب</h2><button class="x" data-close aria-label="إغلاق">✕</button></div>
  <form id="fu-student-form" method="dialog">
    <div class="dlg-body">
      <div class="form-grid">
        <div class="field full"><label for="fu-sf-name">اسم الطالب *</label><input id="fu-sf-name" type="text" required autocomplete="off"></div>
        <div class="field"><label for="fu-sf-grade">الصف</label><select id="fu-sf-grade"></select></div>
        <div class="field"><label for="fu-sf-section">الشعبة</label><input id="fu-sf-section" type="text" inputmode="numeric" placeholder="مثال: 1"></div>
        <div class="field"><label for="fu-sf-session">تاريخ الجلسة</label><input id="fu-sf-session" type="date"></div>
        <div class="field"><label for="fu-sf-status">الحالة</label><select id="fu-sf-status"></select></div>
        <div class="field full"><label for="fu-sf-subjects">المواد المختارة</label><textarea id="fu-sf-subjects" placeholder="مثال: الرياضيات المتقدمة، الأحياء، الكيمياء، الفيزياء"></textarea></div>
        <div class="field full"><label for="fu-sf-majors">التخصصات / البرامج المهتم بها</label><textarea id="fu-sf-majors"></textarea></div>
        <div class="field full"><label for="fu-sf-summary">نتيجة الاختبار أو ملخصها</label><textarea id="fu-sf-summary"></textarea></div>
        <div class="field"><label for="fu-sf-due">موعد المتابعة</label><input id="fu-sf-due" type="date"></div>
        <div class="field"><label for="fu-sf-phone">رقم الهاتف / واتساب (اختياري)</label><input id="fu-sf-phone" type="tel" dir="ltr" placeholder="968…"></div>
        <div class="field full"><label for="fu-sf-link">رابط النتيجة (اختياري)</label><input id="fu-sf-link" type="url" dir="ltr" placeholder="https://…#r=…"></div>
        <div class="field full"><label for="fu-sf-notes">ملاحظات</label><textarea id="fu-sf-notes"></textarea></div>
        <div class="field full"><label class="check"><input id="fu-sf-followed" type="checkbox"> تمت المتابعة</label></div>
      </div>
    </div>
    <div class="dlg-foot">
      <button class="btn primary" type="submit">حفظ الطالب</button>
      <button class="btn plain" type="button" data-close>إلغاء</button>
    </div>
  </form>
</dialog>

<!-- ===== import result ===== -->
<dialog id="fu-dlg-import" aria-labelledby="fu-dlg-import-t">
  <div class="dlg-head"><h2 id="fu-dlg-import-t">استيراد نتيجة طالب</h2><button class="x" data-close aria-label="إغلاق">✕</button></div>
  <div class="dlg-body">
    <div class="notice info">الصق هنا <b>رابط نتيجة الطالب</b> من منصة الاختبار (الرابط الذي ينتهي بـ <bdi>#r=…</bdi>) أو <b>نص ملخص واتساب</b> الذي أرسله الطالب، وستتعرف المنصة على اسمه ومواده وتضيفه إلى السجل تلقائياً.</div>
    <div class="field full"><label for="fu-imp-text">رابط النتيجة أو نص واتساب</label>
      <textarea id="fu-imp-text" rows="6" placeholder="الصق الرابط أو النص هنا…"></textarea></div>
    <div id="fu-imp-msg"></div>
    <div id="fu-imp-preview"></div>
  </div>
  <div class="dlg-foot">
    <button class="btn plain" id="fu-imp-check" type="button">معاينة الاستيراد</button>
    <button class="btn primary" id="fu-imp-go" type="button" disabled>إضافة إلى السجل</button>
    <button class="btn plain" type="button" data-close>إغلاق</button>
  </div>
</dialog>

<!-- ===== bulk names ===== -->
<dialog id="fu-dlg-bulk" aria-labelledby="fu-dlg-bulk-t">
  <div class="dlg-head"><h2 id="fu-dlg-bulk-t">إضافة أسماء دفعة واحدة</h2><button class="x" data-close aria-label="إغلاق">✕</button></div>
  <div class="dlg-body">
    <div class="notice info">اكتب اسماً في كل سطر. ويمكنك إضافة الصف والشعبة بعد الاسم بفاصلة، مثال:<br><b>أحمد محمد السعيدي، 11، 2</b><br>الأسماء الموجودة أصلاً في السجل (نفس الاسم والصف) لن تُكرَّر.</div>
    <div class="field full"><label for="fu-bulk-text">أسماء الطلاب</label>
      <textarea id="fu-bulk-text" rows="9" placeholder="اسم الطالب الأول&#10;اسم الطالب الثاني، 10، 1"></textarea></div>
    <div class="form-grid" style="margin-top:12px">
      <div class="field"><label for="fu-bulk-grade">صف افتراضي لمن لم يُكتب صفه</label><select id="fu-bulk-grade"></select></div>
      <div class="field"><label for="fu-bulk-section">شعبة افتراضية</label><input id="fu-bulk-section" type="text" inputmode="numeric"></div>
    </div>
    <div id="fu-bulk-msg"></div>
  </div>
  <div class="dlg-foot">
    <button class="btn primary" id="fu-bulk-go" type="button">إضافة الأسماء</button>
    <button class="btn plain" type="button" data-close>إغلاق</button>
  </div>
</dialog>

<!-- ===== settings / sync ===== -->
<dialog id="fu-dlg-settings" aria-labelledby="fu-dlg-settings-t">
  <div class="dlg-head"><h2 id="fu-dlg-settings-t">إعدادات المزامنة التلقائية</h2><button class="x" data-close aria-label="إغلاق">✕</button></div>
  <div class="dlg-body">
    <div class="notice info">عندما يضغط الطالب في منصة الاختبار زر <b>«إرسال النتيجة إلى أخصائي التوجيه»</b> تصل نتيجته إلى جدولك الخاص في حسابك على Google. الصق هنا <b>رابط خدمة الاستقبال</b> و<b>مفتاحك السري</b> مرة واحدة، وستصل النتائج إلى هذه المنصة تلقائياً عند فتحها أو بضغطة «مزامنة النتائج». المفتاح يُحفظ على هذا الجهاز فقط ولا يظهر في أي كود منشور.</div>
    <div class="field full"><label for="fu-set-endpoint">رابط خدمة الاستقبال (Apps Script)</label>
      <input id="fu-set-endpoint" type="url" dir="ltr" placeholder="https://script.google.com/macros/s/…/exec"></div>
    <div class="field full" style="margin-top:12px"><label for="fu-set-key">مفتاح المعلم السري</label>
      <input id="fu-set-key" type="password" dir="ltr" autocomplete="off" placeholder="••••••••••••"></div>
    <div id="fu-set-msg" style="margin-top:12px"></div>
    <hr style="border:none;border-top:1px solid var(--line);margin:18px 0">
    <div class="menu-list">
      <button class="btn plain" id="fu-demo-btn" type="button">عرض بيانات تجريبية للتجربة</button>
      <button class="btn plain" id="fu-clear-demo-btn" type="button" hidden>حذف البيانات التجريبية</button>
      <button class="btn plain" id="fu-clear-all-btn" type="button" style="color:var(--red)">حذف كل بيانات الطلاب من هذا الجهاز</button>
    </div>
  </div>
  <div class="dlg-foot">
    <button class="btn primary" id="fu-set-save" type="button">حفظ ومزامنة الآن</button>
    <button class="btn plain" type="button" data-close>إغلاق</button>
  </div>
</dialog>

<!-- ===== export / backup ===== -->
<dialog id="fu-dlg-export" aria-labelledby="fu-dlg-export-t">
  <div class="dlg-head"><h2 id="fu-dlg-export-t">تصدير ونسخ احتياطي</h2><button class="x" data-close aria-label="إغلاق">✕</button></div>
  <div class="dlg-body">
    <div class="notice info">بياناتك محفوظة على هذا الجهاز فقط، فاحتفظ بنسخة احتياطية من وقت لآخر، خاصة قبل تغيير الهاتف أو المتصفح.</div>
    <div class="menu-list">
      <button class="btn plain" id="fu-exp-csv" type="button">تصدير إلى Excel (ملف CSV بالعربية)</button>
      <button class="btn plain" id="fu-exp-json" type="button">تنزيل نسخة احتياطية (JSON)</button>
      <button class="btn plain" id="fu-imp-json-btn" type="button">استعادة نسخة احتياطية…</button>
      <input id="fu-imp-json" type="file" accept="application/json,.json" hidden>
    </div>
    <div id="fu-exp-msg" style="margin-top:12px"></div>
  </div>
  <div class="dlg-foot"><button class="btn plain" type="button" data-close>إغلاق</button></div>
</dialog>

<!-- ===== confirm / help ===== -->
<dialog id="fu-dlg-confirm" aria-labelledby="fu-dlg-confirm-t">
  <div class="dlg-head"><h2 id="fu-dlg-confirm-t">تأكيد</h2><button class="x" data-close aria-label="إغلاق">✕</button></div>
  <div class="dlg-body"><p id="fu-confirm-text" style="margin:0"></p><div id="fu-confirm-extra"></div></div>
  <div class="dlg-foot" id="fu-confirm-foot"></div>
</dialog>

`;
  var SET_KEY = 'follow-up-sync-v1', HASH_KEY = 'follow-up-key-hash-v1';
  function loadSettings() {
    try { return JSON.parse(localStorage.getItem(SET_KEY) || '{}'); } catch (e) { return {}; }
  }
  function hashKey(key) {
    if (window.crypto && crypto.subtle) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)).then(function (buf) {
        return 'sha256:' + [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
      }).catch(function () { return 'fnv:' + fnv(key); });
    }
    return Promise.resolve('fnv:' + fnv(key));
  }
  function fnv(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16); }
  window.__fuRememberKey = function (key) {
    hashKey(key).then(function (h) { try { localStorage.setItem(HASH_KEY, h); } catch (e) {} });
  };
  function mainEl() { return document.getElementById('r'); }
  function back() {
    try { sessionStorage.removeItem('fu-unlocked'); } catch (e) {}
    var r = mainEl(); r.classList.remove('fu-wide');
    if (window.__goHome) window.__goHome(); else location.reload();
    window.scrollTo(0, 0);
  }
  function showGate(msg, endpointValue) {
    var r = mainEl(); r.classList.add('fu-wide');
    var s = loadSettings();
    r.innerHTML = '<div class="fu-root"><div class="fu-gate">'
      + '<div class="art"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.6" fill="currentColor"/></svg></div>'
      + '<h2>متابعة الطلبة</h2><p>قسم خاص بأخصائي التوجيه المهني. أدخل مفتاحك السري لعرض نتائج الطلاب ومتابعتها. لن تظهر أي أسماء قبل التحقق من المفتاح.</p>'
      + (msg ? '<div class="notice err" style="text-align:right">' + msg + '</div>' : '')
      + '<form id="fu-gate-form">'
      + '<div class="field"><label for="fu-gate-endpoint">رابط خدمة الاستقبال (Apps Script)</label>'
      + '<input id="fu-gate-endpoint" type="url" dir="ltr" placeholder="https://script.google.com/macros/s/…/exec" value="' + String(endpointValue != null ? endpointValue : (s.endpoint || 'https://script.google.com/macros/s/AKfycbxlird8RMeTXT6jHq7NnR_WDUvECq6-7Z7vTUCFc7yb6SwcSe2ZEXtmOhPH6YrQBph41Q/exec')).replace(/"/g, '&quot;') + '">'
      + '<span class="hint">يُدخل مرة واحدة عند الإعداد، ويُحفظ على هذا الجهاز فقط.</span></div>'
      + '<div class="field"><label for="fu-gate-key">مفتاح المعلم السري</label>'
      + '<input id="fu-gate-key" type="password" dir="ltr" autocomplete="off" placeholder="••••••••••••"></div>'
      + '<button class="btn primary" type="submit" id="fu-gate-go">فتح قسم المتابعة</button>'
      + '<button class="btn plain" type="button" id="fu-gate-back">عودة إلى منصة الاختبار</button>'
      + '</form></div></div>';
    document.getElementById('fu-gate-back').onclick = back;
    document.getElementById('fu-gate-form').onsubmit = function (e) {
      e.preventDefault();
      var endpoint = document.getElementById('fu-gate-endpoint').value.trim();
      var key = document.getElementById('fu-gate-key').value.trim();
      var btn = document.getElementById('fu-gate-go');
      if (!/^https:\/\/[^\s]+$/.test(endpoint) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/\S*)?$/.test(endpoint)) {
        showGate('أدخل رابط خدمة الاستقبال كاملاً كما نُشر من حسابك على Google (ينتهي بـ /exec).', endpoint); return;
      }
      if (!key) { showGate('أدخل مفتاحك السري.', endpoint); return; }
      btn.disabled = true; btn.textContent = 'جارٍ التحقق…';
      var url = endpoint + (endpoint.includes('?') ? '&' : '?') + 'action=list&key=' + encodeURIComponent(key);
      fetch(url, { method: 'GET', redirect: 'follow' })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data && data.ok === true) {
            try {
              localStorage.setItem(SET_KEY, JSON.stringify({ endpoint: endpoint, key: key, lastSync: '' }));
              sessionStorage.setItem('fu-unlocked', '1');
            } catch (e2) {}
            window.__fuRememberKey(key);
            showDashboard();
          } else {
            showGate('المفتاح السري غير صحيح، ولم تُعرض أي بيانات. راجع المفتاح وجرّب من جديد.', endpoint);
          }
        })
        .catch(function () {
          /* دون إنترنت: اسمح بالفتح فقط إن طابق المفتاح بصمة آخر تحقق ناجح على هذا الجهاز */
          hashKey(key).then(function (h) {
            var saved = null, s2 = loadSettings();
            try { saved = localStorage.getItem(HASH_KEY); } catch (e2) {}
            if (saved && saved === h && s2.endpoint === endpoint) {
              try { sessionStorage.setItem('fu-unlocked', '1'); } catch (e3) {}
              showDashboard();
            } else {
              showGate('تعذر التحقق من المفتاح — تحقق من اتصال الإنترنت ومن رابط خدمة الاستقبال، ثم جرّب من جديد. لم تُعرض أي بيانات.', endpoint);
            }
          });
        });
    };
    window.scrollTo(0, 0);
    var k = document.getElementById('fu-gate-key'); if (k) k.focus();
  }
  function showDashboard() {
    var r = mainEl(); r.classList.add('fu-wide');
    r.innerHTML = '<div class="fu-root">' + TEMPLATE + '</div>';
    initFu(r.querySelector('.fu-root'));
    var b = document.getElementById('fu-back'); if (b) b.onclick = back;
    window.scrollTo(0, 0);
  }
  function open() {
    var unlocked = false;
    try { unlocked = sessionStorage.getItem('fu-unlocked') === '1'; } catch (e) {}
    if (unlocked && loadSettings().endpoint) showDashboard(); else showGate('');
  }
  window.FollowUp = { open: open };

  function initFu(root) {

'use strict';
/* ================= constants (carried over from the Excel tracker) ================= */
const STATUSES=['جديد','تم الاختيار','يحتاج متابعة','بانتظار ولي الأمر','مكتمل'];
const STATUS_CLASS={'جديد':'new','تم الاختيار':'chosen','يحتاج متابعة':'follow','بانتظار ولي الأمر':'parent','مكتمل':'done'};
const GRADES=[5,6,7,8,9,10,11,12];
const GRADE_NAMES={5:'الخامس',6:'السادس',7:'السابع',8:'الثامن',9:'التاسع',10:'العاشر',11:'الحادي عشر',12:'الثاني عشر'};
/* subject codes exactly as in the test app */
const SUBJECTS={MA:'الرياضيات المتقدمة',MB:'الرياضيات الأساسية',EN:'اللغة الإنجليزية',AR:'اللغة العربية',ISL:'التربية الإسلامية',SOC:'الدراسات الاجتماعية',ENS:'مهارات اللغة الإنجليزية',DE:'اللغة الألمانية',FR:'اللغة الفرنسية',ZH:'اللغة الصينية',BIO:'الأحياء',PHY:'الفيزياء',CHE:'الكيمياء',ENV:'العلوم البيئية',IT:'تقنية المعلومات',GEO:'الجغرافيا الاقتصادية',HIS:'التاريخ (الحضارة الإسلامية)',ART:'الفنون التشكيلية',MUS:'المهارات الموسيقية',SPO:'الرياضة المدرسية',xBUS:'إدارة الأعمال',xHEA:'العلوم الصحية',xGEOL:'الجيولوجيا',xENG:'الهندسة'};
const STORE_KEY='follow-up-students-v1', SET_KEY='follow-up-sync-v1';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arNum=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const normName=s=>String(s||'').trim().replace(/\s+/g,' ').replace(/[ً-ٰٟ]/g,'').replace(/إ|أ|آ/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').toLowerCase();
const todayStr=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const fmtDate=s=>{if(!s)return'';const d=new Date(s+'T00:00:00');return isNaN(d)?s:d.toLocaleDateString('ar-OM-u-ca-gregory',{year:'numeric',month:'long',day:'numeric'})};

/* ================= state ================= */
let students=[];
try{students=JSON.parse(localStorage.getItem(STORE_KEY)||'[]');if(!Array.isArray(students))students=[]}catch(e){students=[]}
let settings={endpoint:'https://script.google.com/macros/s/AKfycbxlird8RMeTXT6jHq7NnR_WDUvECq6-7Z7vTUCFc7yb6SwcSe2ZEXtmOhPH6YrQBph41Q/exec',key:'',lastSync:''};
try{Object.assign(settings,JSON.parse(localStorage.getItem(SET_KEY)||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem(STORE_KEY,JSON.stringify(students))}catch(e){toast('تعذر الحفظ على الجهاز. صدّر نسخة احتياطية ثم جرّب من جديد.')}};
const saveSettings=()=>{try{localStorage.setItem(SET_KEY,JSON.stringify(settings))}catch(e){}};
const isOverdue=s=>!!(s.followUpDate&&s.followUpDate<todayStr()&&!s.followed);
const findDup=(name,grade)=>students.find(s=>normName(s.name)===normName(name)&&String(s.grade)===String(grade));

let toastTimer=null;
function toast(msg,btnLabel,btnFn){
  const t=$('fu-toast');$('fu-toast-text').textContent=msg;
  const b=$('fu-toast-btn');
  if(btnLabel){b.textContent=btnLabel;b.hidden=false;b.onclick=()=>{t.hidden=true;btnFn&&btnFn()}}else b.hidden=true;
  t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,6000);
}


/* ================= dialogs ================= */
function openDlg(id){const d=$(id);if(d&&!d.open)d.showModal()}
function closeDlg(el){const d=el.closest('dialog');if(d)d.close()}
root.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeDlg(b)));
root.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));
let confirmResolve=null;
function showConfirm(title,text,buttons){
  return new Promise(res=>{
    confirmResolve=res;
    $('fu-dlg-confirm-t').textContent=title;
    $('fu-confirm-text').textContent=text;
    $('fu-confirm-extra').innerHTML='';
    const foot=$('fu-confirm-foot');foot.innerHTML='';
    (buttons||[{label:'حسناً',cls:'primary',value:true}]).forEach(b=>{
      const btn=document.createElement('button');btn.type='button';
      btn.className='btn '+(b.cls||'plain');btn.textContent=b.label;
      btn.onclick=()=>{$('fu-dlg-confirm').close();res(b.value===undefined?b.label:b.value)};
      foot.append(btn);
    });
    openDlg('dlg-confirm');
  });
}


'use strict';
/* ================= rendering ================= */
const filters={q:'',grade:'',section:'',status:'',sort:'updated',overdueOnly:false,newOnly:false};
function filtered(){
  let list=students.filter(s=>{
    if(filters.grade&&String(s.grade)!==filters.grade)return false;
    if(filters.section&&String(s.section||'')!==filters.section)return false;
    if(filters.status&&s.status!==filters.status)return false;
    if(filters.overdueOnly&&!isOverdue(s))return false;
    if(filters.newOnly&&!s.unseen)return false;
    if(filters.q){
      const hay=normName([s.name,s.subjects,s.majors,s.summary,s.notes,s.section].join(' '));
      if(!hay.includes(normName(filters.q)))return false;
    }
    return true;
  });
  const byName=(a,b)=>String(a.name).localeCompare(String(b.name),'ar');
  if(filters.sort==='name')list.sort(byName);
  else if(filters.sort==='grade')list.sort((a,b)=>(a.grade-b.grade)||byName(a,b));
  else if(filters.sort==='due')list.sort((a,b)=>String(a.followUpDate||'9999').localeCompare(String(b.followUpDate||'9999'))||byName(a,b));
  else list.sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
  return list;
}
function renderStats(){
  const total=students.length;
  const done=students.filter(s=>s.status==='مكتمل').length;
  const follow=students.filter(s=>s.status==='يحتاج متابعة').length;
  const parent=students.filter(s=>s.status==='بانتظار ولي الأمر').length;
  const over=students.filter(isOverdue).length;
  const unseen=students.filter(s=>s.unseen).length;
  const card=(n,t,cls,act)=>'<button type="button" class="stat '+cls+'" data-stat="'+act+'" title="اضغط للتصفية"><div class="n">'+arNum(n)+'</div><div class="t">'+t+'</div></button>';
  $('fu-stats').innerHTML=
    card(total,'إجمالي الطلاب المسجلين','','all')+
    card(unseen,'نتائج جديدة لم تُراجع','new','new')+
    card(over,'متابعات فات موعدها','alert','overdue')+
    card(follow,'يحتاجون متابعة','warn','follow')+
    card(parent,'بانتظار ولي الأمر','','parent')+
    card(done,'حالات مكتملة','good','done');
  $('fu-stats').querySelectorAll('[data-stat]').forEach(b=>b.onclick=()=>{
    const a=b.dataset.stat;
    filters.overdueOnly=a==='overdue';filters.newOnly=a==='new';
    filters.status=a==='follow'?'يحتاج متابعة':a==='parent'?'بانتظار ولي الأمر':a==='done'?'مكتمل':'';
    $('fu-f-status').value=filters.status;render();
  });
  $('fu-grade-chips').innerHTML=GRADES.map(g=>{
    const c=students.filter(s=>String(s.grade)===String(g)).length;
    return '<button type="button" class="chip" data-grade="'+g+'" aria-pressed="'+(filters.grade===String(g))+'">الصف '+GRADE_NAMES[g]+' <span class="c">('+arNum(c)+')</span></button>';
  }).join('');
  $('fu-grade-chips').querySelectorAll('[data-grade]').forEach(b=>b.onclick=()=>{
    filters.grade=filters.grade===b.dataset.grade?'':b.dataset.grade;
    $('fu-f-grade').value=filters.grade;render();
  });
  /* section filter options */
  const secs=[...new Set(students.map(s=>String(s.section||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar',{numeric:true}));
  const sel=$('fu-f-section'),cur=sel.value;
  sel.innerHTML='<option value="">كل الشعب</option>'+secs.map(x=>'<option value="'+esc(x)+'">شعبة '+esc(x)+'</option>').join('');
  sel.value=secs.includes(cur)?cur:'';filters.section=sel.value;
}
const ICON={
  cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4Z"/></svg>',
  del:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/></svg>',
  wa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 1-13.2 8L3 21l1.1-4.6A9 9 0 1 1 21 12Z"/><path d="M9 9.5c.5 2.5 3 5 5.5 5.5l1.5-1.5 3 1.5c-.5 1.5-1.5 2-3 1.8C11 15.9 8.1 13 7.2 8c-.2-1.5.3-2.5 1.8-3L10.5 8Z" fill="currentColor" stroke="none"/></svg>',
  link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7L12.5 19"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.5 5 5 10-11"/></svg>',
  clip:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5"/><path d="m8.6 12.2 1.7 1.7 3-3.2"/><path d="M8.6 17.4h6.8"/></svg>'
};
function dueHtml(s){
  if(!s.followUpDate)return '';
  const t=todayStr();
  if(s.followed)return '<div class="due done">'+ICON.check+'تمت المتابعة — كان موعدها '+esc(fmtDate(s.followUpDate))+'</div>';
  if(s.followUpDate<t)return '<div class="due over">'+ICON.cal+'فات موعد المتابعة: '+esc(fmtDate(s.followUpDate))+'</div>';
  if(s.followUpDate===t)return '<div class="due today">'+ICON.cal+'موعد المتابعة اليوم</div>';
  return '<div class="due">'+ICON.cal+'موعد المتابعة: '+esc(fmtDate(s.followUpDate))+'</div>';
}
function cardHtml(s){
  const tags=String(s.subjects||'').split(/[،,]/).map(x=>x.trim()).filter(Boolean);
  const phone=String(s.phone||'').replace(/[^\d]/g,'');
  return '<article class="card st-'+(STATUS_CLASS[s.status]||'new')+(isOverdue(s)?' overdue':'')+'" data-id="'+s.id+'">'
    +'<div class="card-head"><div class="avatar" aria-hidden="true">'+esc(String(s.name||'؟').trim().charAt(0))+'</div>'
    +'<div style="flex:1;min-width:0"><h3>'+esc(s.name)+'</h3><div class="meta">الصف '+esc(GRADE_NAMES[s.grade]||s.grade||'')+(s.section?' • شعبة '+esc(s.section):'')+(s.sessionDate?' • جلسة '+esc(fmtDate(s.sessionDate)):'')+'</div></div>'
    +(s.unseen?'<span class="badge-new">جديد</span>':'')
    +'<span class="pill '+(STATUS_CLASS[s.status]||'new')+'">'+esc(s.status||'جديد')+'</span></div>'
    +(tags.length?'<div><div class="lbl">المواد المختارة</div><div class="row" style="margin-top:4px">'+tags.map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+'</div></div>':'')
    +(s.majors?'<div><div class="lbl">التخصصات / البرامج المهتم بها</div><div class="txt">'+esc(s.majors)+'</div></div>':'')
    +(s.summary?'<div class="summary">'+esc(s.summary)+'</div>':'')
    +(s.notes?'<div><div class="lbl">ملاحظات</div><div class="txt">'+esc(s.notes)+'</div></div>':'')
    +dueHtml(s)
    +'<div class="card-foot">'
    +'<button type="button" class="icon-btn" data-act="edit">'+ICON.edit+'تعديل</button>'
    +(!s.followed&&s.followUpDate?'<button type="button" class="icon-btn" data-act="followed">'+ICON.check+'تمت المتابعة</button>':'')
    +(phone?'<a class="icon-btn wa" target="_blank" rel="noopener" href="https://wa.me/'+phone+'">'+ICON.wa+'واتساب</a>':'')
    +(s.resultLink?'<a class="icon-btn" target="_blank" rel="noopener" href="'+esc(s.resultLink)+'">'+ICON.link+'النتيجة</a>':'')
    +'<button type="button" class="icon-btn del" data-act="del" style="margin-inline-start:auto">'+ICON.del+'حذف</button>'
    +'</div></article>';
}
function renderList(){
  const list=filtered(),box=$('fu-list');
  if(!students.length){
    box.innerHTML='<div class="empty"><div class="art">'+ICON.clip+'</div>'
      +'<h2>سجلّك فارغ حتى الآن</h2>'
      +'<p>عندما يرسل الطالب نتيجته من منصة الاختبار بضغطة زر، سيظهر اسمه هنا تلقائياً بعد المزامنة. ويمكنك أيضاً استيراد نتيجة وصلتك برابط أو واتساب، أو إضافة أسماء فصل كامل دفعة واحدة.</p>'
      +'<div class="actions-row"><button class="btn primary" type="button" data-empty="sync">مزامنة النتائج الآن</button>'
      +'<button class="btn plain" type="button" data-empty="import">استيراد نتيجة طالب</button>'
      +'<button class="btn plain" type="button" data-empty="bulk">إضافة أسماء دفعة واحدة</button>'
      +'<button class="btn plain" type="button" data-empty="demo">عرض بيانات تجريبية</button></div></div>';
    box.querySelectorAll('[data-empty]').forEach(b=>b.onclick=()=>{
      const a=b.dataset.empty;
      if(a==='sync')syncNow(true);else if(a==='import')openDlg('dlg-import');
      else if(a==='bulk')openDlg('dlg-bulk');else loadDemo();
    });
  }else if(!list.length){
    box.innerHTML='<div class="empty"><div class="art">'+ICON.clip+'</div><h2>لا توجد نتائج مطابقة</h2><p>جرّب تغيير كلمة البحث أو إلغاء عوامل التصفية.</p></div>';
  }else{
    box.innerHTML='<div class="grid">'+list.map(cardHtml).join('')+'</div>';
    box.querySelectorAll('.card').forEach(card=>{
      const s=students.find(x=>x.id===card.dataset.id);if(!s)return;
      card.querySelectorAll('[data-act]').forEach(b=>b.onclick=async()=>{
        const act=b.dataset.act;
        if(act==='edit')openStudentForm(s);
        else if(act==='followed'){s.followed=true;s.unseen=false;s.updatedAt=new Date().toISOString();save();render();toast('سُجّلت متابعة '+s.name+' كمُنجزة.')}
        else if(act==='del'){
          const ok=await showConfirm('حذف طالب','سيُحذف سجل «'+s.name+'» من هذا الجهاز نهائياً. هل أنت متأكد؟',
            [{label:'نعم، احذف',cls:'danger',value:true},{label:'إلغاء',value:false}]);
          if(ok){students=students.filter(x=>x.id!==s.id);save();render();toast('حُذف سجل '+s.name+'.')}
        }
      });
    });
  }
  /* print table (all students, Excel columns) */
  $('fu-print-area').innerHTML='<h2 style="color:var(--navy)">سجل متابعة اختيار المواد والتخصصات</h2>'
    +'<p>مدرسة حمزة بن عبدالمطلب للبنين (٥-١٢) • أخصائي التوجيه المهني: عبدالله بن أحمد بن محمد الشحي • '+esc(fmtDate(todayStr()))+'</p>'
    +'<table><thead><tr><th>#</th><th>اسم الطالب</th><th>الصف</th><th>الشعبة</th><th>تاريخ الجلسة</th><th>المواد المختارة</th><th>التخصصات / البرامج</th><th>نتيجة الاختبار</th><th>الحالة</th><th>موعد المتابعة</th><th>تمت؟</th><th>ملاحظات</th></tr></thead><tbody>'
    +students.slice().sort((a,b)=>(a.grade-b.grade)||String(a.name).localeCompare(String(b.name),'ar')).map((s,i)=>
      '<tr><td>'+(i+1)+'</td><td>'+esc(s.name)+'</td><td>'+esc(s.grade)+'</td><td>'+esc(s.section)+'</td><td>'+esc(s.sessionDate)+'</td><td>'+esc(s.subjects)+'</td><td>'+esc(s.majors)+'</td><td>'+esc(s.summary)+'</td><td>'+esc(s.status)+'</td><td>'+esc(s.followUpDate)+'</td><td>'+(s.followed?'نعم':'لا')+'</td><td>'+esc(s.notes)+'</td></tr>').join('')
    +'</tbody></table>';
}
function render(){renderStats();renderList();$('fu-clear-demo-btn').hidden=!students.some(s=>s.demo)}
/* filter controls */
$('fu-q').addEventListener('input',e=>{filters.q=e.target.value;renderList()});
$('fu-f-grade').addEventListener('change',e=>{filters.grade=e.target.value;render()});
$('fu-f-section').addEventListener('change',e=>{filters.section=e.target.value;renderList()});
$('fu-f-status').addEventListener('change',e=>{filters.status=e.target.value;filters.overdueOnly=false;filters.newOnly=false;renderList()});
$('fu-sort').addEventListener('change',e=>{filters.sort=e.target.value;renderList()});
$('fu-print-btn').onclick=()=>window.print();


'use strict';
/* ================= student form ================= */
let editingId=null;
function fillSelects(){
  const gradeOpts=GRADES.map(g=>'<option value="'+g+'">الصف '+GRADE_NAMES[g]+' ('+g+')</option>').join('');
  $('fu-sf-grade').innerHTML=gradeOpts;$('fu-bulk-grade').innerHTML=gradeOpts;
  $('fu-f-grade').innerHTML='<option value="">كل الصفوف</option>'+gradeOpts;
  $('fu-sf-status').innerHTML=STATUSES.map(s=>'<option>'+s+'</option>').join('');
  $('fu-f-status').innerHTML='<option value="">كل الحالات</option>'+STATUSES.map(s=>'<option>'+s+'</option>').join('');
}
function openStudentForm(s){
  editingId=s?s.id:null;
  $('fu-dlg-student-t').textContent=s?'تعديل بيانات الطالب':'إضافة طالب';
  $('fu-sf-name').value=s?s.name:'';$('fu-sf-grade').value=s?s.grade:10;
  $('fu-sf-section').value=s?s.section||'':'';$('fu-sf-session').value=s?s.sessionDate||'':todayStr();
  $('fu-sf-status').value=s?s.status||'جديد':'جديد';
  $('fu-sf-subjects').value=s?s.subjects||'':'';$('fu-sf-majors').value=s?s.majors||'':'';
  $('fu-sf-summary').value=s?s.summary||'':'';$('fu-sf-due').value=s?s.followUpDate||'':'';
  $('fu-sf-phone').value=s?s.phone||'':'';$('fu-sf-link').value=s?s.resultLink||'':'';
  $('fu-sf-notes').value=s?s.notes||'':'';$('fu-sf-followed').checked=!!(s&&s.followed);
  openDlg('dlg-student');setTimeout(()=>$('fu-sf-name').focus(),60);
}
$('fu-add-btn').onclick=()=>openStudentForm(null);
$('fu-student-form').addEventListener('submit',e=>{
  e.preventDefault();
  const name=$('fu-sf-name').value.trim();if(!name)return;
  const data={name,grade:+$('fu-sf-grade').value,section:$('fu-sf-section').value.trim(),
    sessionDate:$('fu-sf-session').value,status:$('fu-sf-status').value,
    subjects:$('fu-sf-subjects').value.trim(),majors:$('fu-sf-majors').value.trim(),
    summary:$('fu-sf-summary').value.trim(),followUpDate:$('fu-sf-due').value,
    phone:$('fu-sf-phone').value.trim(),resultLink:$('fu-sf-link').value.trim(),
    notes:$('fu-sf-notes').value.trim(),followed:$('fu-sf-followed').checked,
    updatedAt:new Date().toISOString()};
  if(editingId){
    const s=students.find(x=>x.id===editingId);
    if(s){Object.assign(s,data);s.unseen=false}
    toast('حُفظت بيانات '+name+'.');
  }else{
    students.unshift(Object.assign({id:uid(),createdAt:new Date().toISOString(),source:'manual'},data));
    toast('أُضيف '+name+' إلى السجل.');
  }
  save();$('fu-dlg-student').close();render();
});

/* ================= bulk names ================= */
$('fu-bulk-btn').onclick=()=>{$('fu-bulk-msg').innerHTML='';openDlg('dlg-bulk')};
$('fu-bulk-go').onclick=()=>{
  const lines=$('fu-bulk-text').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  if(!lines.length){$('fu-bulk-msg').innerHTML='<div class="notice warn" style="margin-top:12px">اكتب اسماً واحداً على الأقل.</div>';return}
  let added=0,skipped=0;
  lines.forEach(line=>{
    const parts=line.split(/[،,;\t]/).map(x=>x.trim()).filter(Boolean);
    const name=parts[0];if(!name)return;
    let grade=+$('fu-bulk-grade').value,section=$('fu-bulk-section').value.trim();
    parts.slice(1).forEach(p=>{
      const n=parseInt(p.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)),10);
      if(GRADES.includes(n)&&String(n)===p.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)))grade=n;
      else if(p)section=p.replace(/^شعبة\s*/,'');
    });
    if(findDup(name,grade)){skipped++;return}
    students.unshift({id:uid(),name,grade,section,status:'جديد',subjects:'',majors:'',summary:'',
      sessionDate:'',followUpDate:'',followed:false,notes:'',phone:'',resultLink:'',
      source:'bulk',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
    added++;
  });
  save();render();
  $('fu-bulk-msg').innerHTML='<div class="notice ok" style="margin-top:12px">أُضيف '+arNum(added)+' طالباً'+(skipped?'، وتُخطّي '+arNum(skipped)+' موجود أصلاً':'')+'.</div>';
  if(added)$('fu-bulk-text').value='';
  toast('أُضيف '+arNum(added)+' طالباً إلى السجل.');
};

/* ================= demo data ================= */
function loadDemo(){
  if(students.some(s=>s.demo)){toast('البيانات التجريبية موجودة أصلاً.');return}
  const d=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
  const demo=[
    {name:'مثال: سالم بن خالد الهنائي',grade:11,section:'2',status:'يحتاج متابعة',subjects:'الرياضيات المتقدمة، الأحياء، الكيمياء، الفيزياء',majors:'الطب، علم الطب الحيوي',summary:'وصلت نتيجته من منصة الاختبار — تسمح مواده بالتقدم إلى برامج صحية وهندسية.',followUpDate:d(-2),unseen:true},
    {name:'مثال: يوسف بن علي البلوشي',grade:10,section:'1',status:'تم الاختيار',subjects:'الرياضيات المتقدمة، الفيزياء، تقنية المعلومات، اللغة الألمانية',majors:'هندسة الحاسوب، تقنية المعلومات',summary:'',followUpDate:d(3)},
    {name:'مثال: ماجد بن سعيد الحبسي',grade:12,section:'3',status:'بانتظار ولي الأمر',subjects:'الرياضيات الأساسية، الجغرافيا الاقتصادية، التاريخ (الحضارة الإسلامية)، مهارات اللغة الإنجليزية',majors:'إدارة الأعمال، المحاسبة',summary:'',followUpDate:d(0)},
    {name:'مثال: عمر بن محمد الشكيلي',grade:11,section:'2',status:'مكتمل',subjects:'الرياضيات المتقدمة، الكيمياء، العلوم البيئية، الفنون التشكيلية',majors:'الهندسة الكيميائية',summary:'',followUpDate:d(-7),followed:true},
    {name:'مثال: حمد بن ناصر العامري',grade:9,section:'4',status:'جديد',subjects:'',majors:'',summary:'',followUpDate:''}
  ];
  demo.forEach((s,i)=>students.unshift(Object.assign({id:uid()+i,sessionDate:todayStr(),notes:'بيانات تجريبية — احذفها من الإعدادات',phone:'',resultLink:'',followed:false,source:'demo',demo:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},s)));
  save();render();toast('عُرضت بيانات تجريبية. احذفها من «الإعدادات» متى شئت.');
}
$('fu-demo-btn').onclick=()=>{$('fu-dlg-settings').close();loadDemo()};
$('fu-clear-demo-btn').onclick=()=>{students=students.filter(s=>!s.demo);save();render();toast('حُذفت البيانات التجريبية.')};
$('fu-clear-all-btn').onclick=async()=>{
  const ok=await showConfirm('حذف كل البيانات','سيُحذف سجل كل الطلاب من هذا الجهاز نهائياً ('+arNum(students.length)+' طالباً). صدّر نسخة احتياطية أولاً إن احتجتها. هل أنت متأكد؟',
    [{label:'نعم، احذف الكل',cls:'danger',value:true},{label:'إلغاء',value:false}]);
  if(ok){students=[];save();render();$('fu-dlg-settings').close();toast('حُذفت كل البيانات من هذا الجهاز.')}
};

/* ================= export / backup ================= */
function download(name,content,type){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([content],{type}));
  a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
$('fu-export-btn').onclick=()=>{$('fu-exp-msg').innerHTML='';openDlg('dlg-export')};
$('fu-exp-csv').onclick=()=>{
  const head=['#','اسم الطالب','الصف','الشعبة','تاريخ الجلسة','المواد المختارة','التخصصات / البرامج المهتم بها','نتيجة الاختبار أو ملخصها','الحالة','موعد المتابعة','تمت المتابعة؟','رقم الهاتف','رابط النتيجة','ملاحظات'];
  const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  const rows=students.map((s,i)=>[i+1,s.name,s.grade,s.section,s.sessionDate,s.subjects,s.majors,s.summary,s.status,s.followUpDate,s.followed?'نعم':'لا',s.phone,s.resultLink,s.notes].map(q).join(','));
  download('سجل-متابعة-اختيار-المواد.csv','\ufeff'+head.map(q).join(',')+'\n'+rows.join('\n'),'text/csv;charset=utf-8');
  toast('نُزّل ملف Excel (CSV).');
};
$('fu-exp-json').onclick=()=>{
  download('نسخة-احتياطية-متابعة-المواد.json',JSON.stringify({app:'follow-up-platform',version:1,exportedAt:new Date().toISOString(),students},null,2),'application/json');
  toast('نُزّلت النسخة الاحتياطية.');
};
$('fu-imp-json-btn').onclick=()=>$('fu-imp-json').click();
$('fu-imp-json').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    const data=JSON.parse(await f.text());
    const arr=Array.isArray(data)?data:data.students;
    if(!Array.isArray(arr)||!arr.every(s=>s&&s.name))throw 0;
    const mode=students.length?await showConfirm('استعادة نسخة احتياطية',
      'في النسخة '+arNum(arr.length)+' طالباً، وفي سجلّك الحالي '+arNum(students.length)+'. كيف تريد الاستعادة؟',
      [{label:'دمج مع الحالي',cls:'primary',value:'merge'},{label:'استبدال الحالي',cls:'danger',value:'replace'},{label:'إلغاء',value:false}]):'replace';
    if(!mode)return;
    const clean=arr.map(s=>Object.assign({id:s.id||uid(),status:'جديد',followed:false},s));
    if(mode==='replace')students=clean;
    else clean.forEach(s=>{const ex=findDup(s.name,s.grade);if(ex)Object.assign(ex,s,{id:ex.id});else students.unshift(s)});
    save();render();$('fu-dlg-export').close();toast('استُعيدت النسخة الاحتياطية بنجاح.');
  }catch(err){
    $('fu-exp-msg').innerHTML='<div class="notice err">هذا الملف ليس نسخة احتياطية صحيحة من المنصة.</div>';
  }
});


'use strict';
/* ================= import: result link / WhatsApp summary =================
   Test-app share formats (verified in subject-test-pwa/index.html):
   - #r=<base64url JSON>  OPEN link: {n,g,m,e,d,q?,b?,w?}
       n=name, g=grade 5-12, m=math code, e=3 elective codes, d=date text,
       q={subjectCode:grade}, b={m,e} grade-12 choice, w=[program codes]
   - #s=<iters>.<salt>.<nonce>.<cipher>  PIN-encrypted (ChaCha20-Poly1305,
       PBKDF2 key from the student's personal code) — intentionally NOT
       decodable here; we never ask for or weaken the student's code.
   - WhatsApp summary text with name/grade/subjects/counts/wishes + link. */
const FIXED=['ISL','AR','EN','SOC'];
function decodeOpenLink(token){
  try{
    let t=token.replace(/-/g,'+').replace(/_/g,'/');
    while(t.length%4)t+='=';
    const o=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t),c=>c.charCodeAt(0))));
    if(!o||!o.n||!(o.g>=5&&o.g<=12)||!SUBJECTS[o.m]||!Array.isArray(o.e))return null;
    return o;
  }catch(e){return null}
}
function subjectsText(m,e){return [m,...(e||[])].map(c=>SUBJECTS[c]||c).join('، ')}
function recordFromPayload(o,link){
  const lines=[];
  if(o.d)lines.push('أجرى الاختبار بتاريخ: '+o.d);
  let subjects=subjectsText(o.m,o.e);
  if(o.b&&SUBJECTS[o.b.m])subjects='الحادي عشر: '+subjectsText(o.b.m,o.b.e)+' | الثاني عشر: '+subjects;
  if(o.q&&typeof o.q==='object'){
    const entries=Object.entries(o.q).filter(([,v])=>typeof v==='number');
    if(entries.length){
      lines.push('درجاته: '+entries.map(([c,v])=>(SUBJECTS[c]||c)+' '+v+'٪').join('، '));
      const eight=[...FIXED,o.m,...o.e];
      if(eight.every(c=>typeof o.q[c]==='number')){
        const avg=eight.reduce((a,c)=>a+o.q[c],0)/8;
        lines.push('المعدل: '+(Math.round(avg*100)/100)+'٪');
      }
    }
  }
  const majors=Array.isArray(o.w)&&o.w.length?'رغباته (رموز البرامج): '+o.w.join('، '):'';
  return {name:String(o.n).trim(),grade:+o.g,section:'',subjects,majors,
    summary:lines.join('\n'),resultLink:link||'',sessionDate:todayStr()};
}
const GRADE_BY_NAME=Object.fromEntries(Object.entries(GRADE_NAMES).map(([k,v])=>[v,+k]));
function parseWhatsApp(text){
  const out={};
  const m=text.match(/الطالب:\s*(.+?)[،,]\s*الصف:\s*([^\n]+)/);
  if(m){out.name=m[1].trim();const g=m[2].trim();
    out.grade=GRADE_BY_NAME[g]||parseInt(g.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)),10)||'';}
  const lines=text.split(/\r?\n/).map(x=>x.trim());
  const after=label=>{const i=lines.findIndex(x=>x.includes(label));if(i<0)return'';
    for(let j=i+1;j<lines.length;j++)if(lines[j])return lines[j];return''};
  const subj=after('المواد المختارة');if(subj)out.subjects=subj;
  const sum=[];
  const prog=text.match(/التقدم إلى\s*([٠-٩\d]+)\s*برنامج/);
  const meet=text.match(/الحد الأدنى في\s*([٠-٩\d]+)\s*منها/);
  if(prog)sum.push('تسمح مواده بالتقدم إلى '+prog[1]+' برنامجاً'+(meet?'، وتستوفي درجاته الحد الأدنى في '+meet[1]+' منها':'')+'.');
  const avg=text.match(/متوسط درجاتي:\s*([٠-٩\d٫.]+)/);
  if(avg)sum.push('متوسط درجاته: '+avg[1]+'٪');
  if(sum.length)out.summary=sum.join('\n');
  const wi=lines.findIndex(x=>x.includes('رغباتي'));
  if(wi>=0){
    const wishes=[];
    for(let j=wi+1;j<lines.length;j++){
      if(!lines[j]||lines[j].startsWith('*')||lines[j].includes('النتيجة كاملة'))break;
      wishes.push(lines[j].replace(/^[٠-٩\d]+[.、)]\s*/,''));
    }
    if(wishes.length)out.majors='رغباته: '+wishes.join(' | ');
  }else{
    const fi=lines.findIndex(x=>x.includes('المجالات'));
    if(fi>=0){
      const fields=[];
      for(let j=fi+1;j<lines.length;j++){
        if(!lines[j]||lines[j].startsWith('*')||lines[j].includes('النتيجة كاملة'))break;
        fields.push(lines[j]);
      }
      if(fields.length)out.majors='المجالات المتاحة له: '+fields.join('، ');
    }
  }
  return out;
}
function parseResultText(text){
  text=String(text||'').trim();
  if(!text)return{ok:false,error:'الصق رابط النتيجة أو نص واتساب أولاً.'};
  const urlMatch=text.match(/https?:\/\/[^\s<>"']+/);
  const link=urlMatch?urlMatch[0]:'';
  const rMatch=text.match(/#r=([A-Za-z0-9_-]+)/);
  const sMatch=text.match(/#s=([A-Za-z0-9_.-]+)/);
  const wa=parseWhatsApp(text);
  if(rMatch){
    const payload=decodeOpenLink(rMatch[1]);
    if(payload){
      const rec=recordFromPayload(payload,link);
      if(wa.majors&&wa.majors.includes('رغباته:'))rec.majors=wa.majors; /* names beat codes */
      if(wa.summary)rec.summary=(rec.summary?rec.summary+'\n':'')+wa.summary;
      return{ok:true,record:rec,source:'رابط نتيجة مفتوح من منصة الاختبار'};
    }
    return{ok:false,error:'هذا الرابط تالف أو ناقص. اطلب من الطالب نسخ رابط النتيجة كاملاً وإرساله من جديد.'};
  }
  if(wa.name&&wa.grade){
    return{ok:true,record:Object.assign({section:'',subjects:'',majors:'',summary:'',resultLink:link,sessionDate:todayStr()},wa),
      source:'ملخص واتساب من منصة الاختبار'};
  }
  if(sMatch)return{ok:false,encrypted:true,
    error:'هذا الرابط محمي بكود الطالب الشخصي، ولا يمكن فتحه هنا — وهذا مقصود لحماية خصوصيته. اطلب من الطالب إما إلغاء خيار «لا يفتح الرابط إلا بكودي الشخصي» عند المشاركة ثم إرسال الرابط من جديد، أو إرسال ملخص واتساب، أو استخدام زر «إرسال النتيجة إلى أخصائي التوجيه» في منصة الاختبار.'};
  return{ok:false,error:'لم أتعرف على اسم طالب في هذا النص. تأكد أنك لصقت رابط النتيجة كاملاً أو ملخص واتساب كما أرسله الطالب.'};
}
let pendingImport=null;
$('fu-import-btn').onclick=()=>{$('fu-imp-msg').innerHTML='';$('fu-imp-preview').innerHTML='';$('fu-imp-go').disabled=true;pendingImport=null;openDlg('dlg-import')};
function previewImport(){
  const res=parseResultText($('fu-imp-text').value);
  pendingImport=res.ok?res:null;
  $('fu-imp-go').disabled=!res.ok;
  if(!res.ok){
    $('fu-imp-preview').innerHTML='';
    $('fu-imp-msg').innerHTML='<div class="notice '+(res.encrypted?'warn':'err')+'" style="margin-top:12px">'+esc(res.error)+'</div>';
    return res;
  }
  $('fu-imp-msg').innerHTML='';
  const r=res.record,ex=findDup(r.name,r.grade);
  const row=(k,v)=>v?'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>':'';
  $('fu-imp-preview').innerHTML='<div class="preview"><h3>'+esc(r.name)+' — الصف '+esc(GRADE_NAMES[r.grade]||r.grade)+'</h3><dl>'
    +row('المصدر',res.source)+row('المواد المختارة',r.subjects)+row('التخصصات / الرغبات',r.majors)+row('الملخص',r.summary)
    +'</dl>'+(ex?'<p style="margin:9px 0 0;font-weight:700;color:var(--amber)">هذا الطالب موجود أصلاً في السجل — سيُحدَّث سجلّه الحالي ولن يُكرَّر، مع الحفاظ على شعبته وحالته وموعد متابعته وملاحظاتك.</p>':'')
    +'</div>';
  return res;
}
$('fu-imp-check').onclick=previewImport;
$('fu-imp-text').addEventListener('input',()=>{if($('fu-imp-text').value.trim().length>20)previewImport()});
function upsertStudent(rec,opts){
  opts=opts||{};
  const ex=findDup(rec.name,rec.grade);
  const now=new Date().toISOString();
  if(ex){
    ['subjects','majors','summary','resultLink','sessionDate'].forEach(k=>{if(rec[k])ex[k]=rec[k]});
    if(rec.section&&!ex.section)ex.section=rec.section;
    if(rec.phone&&!ex.phone)ex.phone=rec.phone;
    if(opts.submissionId){ex.submissionIds=ex.submissionIds||[];if(!ex.submissionIds.includes(opts.submissionId))ex.submissionIds.push(opts.submissionId)}
    if(opts.unseen)ex.unseen=true;
    ex.updatedAt=now;return{student:ex,created:false};
  }
  const s=Object.assign({id:uid(),status:'جديد',section:'',subjects:'',majors:'',summary:'',
    followUpDate:'',followed:false,notes:'',phone:'',resultLink:'',sessionDate:todayStr(),
    source:opts.source||'import',unseen:!!opts.unseen,
    submissionIds:opts.submissionId?[opts.submissionId]:[],
    createdAt:now,updatedAt:now},rec);
  students.unshift(s);return{student:s,created:true};
}
$('fu-imp-go').onclick=()=>{
  if(!pendingImport)return;
  const {student,created}=upsertStudent(pendingImport.record,{source:'import'});
  save();render();$('fu-dlg-import').close();
  toast(created?'أُضيف '+student.name+' إلى السجل.':'حُدّث سجل '+student.name+'.');
  $('fu-imp-text').value='';pendingImport=null;
};

/* ================= sync with teacher's Google Sheet =================
   Submissions are POSTed by the test app (explicit student tap) to an
   Apps Script web app in the teacher's own Google account. This platform
   reads them back with the teacher key (localStorage only, never in code). */
function syncConfigured(){return !!(settings.endpoint&&settings.key)}
function setSyncStatus(state,msg){
  $('fu-sync-dot').className='sync-dot'+(state?' '+state:'');
  $('fu-sync-status').textContent=msg;
}
function refreshSyncLine(){
  if(!syncConfigured())setSyncStatus('','المزامنة التلقائية غير مضبوطة بعد — افتح «الإعدادات» لربط المنصة بنتائج الطلاب.');
  else if(settings.lastSync)setSyncStatus('ok','المزامنة مفعّلة — آخر مزامنة: '+new Date(settings.lastSync).toLocaleString('ar-OM-u-ca-gregory'));
  else setSyncStatus('ok','المزامنة مفعّلة — اضغط «مزامنة النتائج» لجلب نتائج الطلاب.');
}
async function syncNow(manual){
  if(!syncConfigured()){
    if(manual){openSettings();toast('اربط المنصة أولاً برابط خدمة الاستقبال ومفتاحك السري.')}
    refreshSyncLine();return{ok:false,reason:'not-configured'};
  }
  const btn=$('fu-sync-btn');btn.disabled=true;
  setSyncStatus('busy','جارٍ مزامنة نتائج الطلاب…');
  try{
    const url=settings.endpoint+(settings.endpoint.includes('?')?'&':'?')+'action=list&key='+encodeURIComponent(settings.key);
    const res=await fetch(url,{method:'GET',redirect:'follow'});
    if(!res.ok)throw new Error('http-'+res.status);
    const data=await res.json();
    if(!data||data.ok!==true){
      const code=data&&data.error;
      throw new Error(code==='unauthorized'?'bad-key':(code||'bad-response'));
    }
    const subs=Array.isArray(data.submissions)?data.submissions:[];
    let added=0,updated=0,skipped=0;
    subs.forEach(sub=>{
      if(!sub||!sub.name||!sub.grade)return;
      const sid=sub.submissionId||sub.id||'';
      if(sid&&students.some(s=>(s.submissionIds||[]).includes(sid))){skipped++;return}
      const subjects=[sub.subjects11,sub.subjects12?'الثاني عشر: '+sub.subjects12:''].filter(Boolean).join(' | ');
      const rec={name:String(sub.name).trim(),grade:+sub.grade,section:String(sub.section||''),
        subjects:subjects||String(sub.subjects||''),
        majors:String(sub.wishes||sub.majors||''),
        summary:String(sub.summary||''),
        resultLink:String(sub.resultLink||''),phone:String(sub.phone||''),
        sessionDate:String(sub.receivedAt||'').slice(0,10)||todayStr()};
      const r=upsertStudent(rec,{source:'sync',submissionId:sid,unseen:true});
      if(r.created)added++;else updated++;
    });
    settings.lastSync=new Date().toISOString();saveSettings();save();render();refreshSyncLine();
    const msg=added||updated
      ?'وصلت نتائج جديدة: '+arNum(added)+' طالباً جديداً'+(updated?' وحُدّث '+arNum(updated):'')+'.'
      :'لا توجد نتائج جديدة — سجلّك محدّث.';
    if(manual||added||updated)toast(msg);
    return{ok:true,added,updated,skipped,total:subs.length};
  }catch(err){
    const msg=String(err&&err.message||err);
    const friendly=msg==='bad-key'?'المفتاح السري غير صحيح. راجعه في «الإعدادات».'
      :msg.startsWith('http-')?'تعذر الوصول إلى خدمة الاستقبال (رمز '+msg.slice(5)+'). تأكد من الرابط في «الإعدادات».'
      :'تعذرت المزامنة. تحقق من اتصال الإنترنت ثم جرّب من جديد — بياناتك الحالية محفوظة كما هي.';
    setSyncStatus('err',friendly);
    if(manual)toast(friendly);
    return{ok:false,reason:msg};
  }finally{btn.disabled=false}
}
$('fu-sync-btn').onclick=()=>syncNow(true);
function openSettings(){
  $('fu-set-endpoint').value=settings.endpoint||'';
  $('fu-set-key').value=settings.key||'';
  $('fu-set-msg').innerHTML='';
  openDlg('dlg-settings');
}
$('fu-settings-btn').onclick=openSettings;
$('fu-set-save').onclick=async()=>{
  const endpoint=$('fu-set-endpoint').value.trim(),key=$('fu-set-key').value.trim();
  const okUrl=/^https:\/\/[^\s]+$/.test(endpoint)||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/\S*)?$/.test(endpoint);
  if(!okUrl||!key){
    $('fu-set-msg').innerHTML='<div class="notice err">أدخل رابط خدمة الاستقبال كاملاً (يبدأ بـ https) ومفتاحك السري.</div>';
    return;
  }
  settings.endpoint=endpoint;settings.key=key;saveSettings();refreshSyncLine();if(window.__fuRememberKey)window.__fuRememberKey(key);
  $('fu-set-msg').innerHTML='<div class="notice info">حُفظت الإعدادات على هذا الجهاز. جارٍ المزامنة للتجربة…</div>';
  const r=await syncNow(false);
  $('fu-set-msg').innerHTML=r.ok
    ?'<div class="notice ok">تم الربط بنجاح. النتائج الجديدة ستظهر هنا تلقائياً عند فتح المنصة.</div>'
    :'<div class="notice err">'+esc($('fu-sync-status').textContent)+'</div>';
};

fillSelects();
render();
refreshSyncLine();
syncNow(false); /* auto-sync on opening the section (already key-gated) */
window.__FUP={parseResultText,syncNow,upsertStudent,get students(){return students},settings};

  }
})();
