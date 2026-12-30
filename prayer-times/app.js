/* مواقيت الصلاة — تطبيق قابل للتثبيت: هاتف / حاسوب / تلفاز / TV Box / فلاشة */
(function () {
'use strict';
var Calc = window.PrayerCalc, Cities = window.PrayerCities;
var $ = function (id) { return document.getElementById(id); };
var VERSION = '1.0.0';
var PRAYER_NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
var FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
var WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
var GREG_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
var VERSES = [
  { t: '﴿إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا﴾', s: 'النساء ١٠٣' },
  { t: '﴿حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ وَقُومُوا لِلَّهِ قَانِتِينَ﴾', s: 'البقرة ٢٣٨' },
  { t: '﴿وَأَقِمِ الصَّلَاةَ ۖ إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ﴾', s: 'العنكبوت ٤٥' },
  { t: '﴿إِنَّمَا يَعْمُرُ مَسَاجِدَ اللَّهِ مَنْ آمَنَ بِاللَّهِ وَالْيَوْمِ الْآخِرِ وَأَقَامَ الصَّلَاةَ﴾', s: 'التوبة ١٨' },
  { t: 'قال ﷺ: «أحبُّ الأعمالِ إلى اللهِ الصلاةُ على وقتِها»', s: 'متفق عليه' },
  { t: 'قال ﷺ: «العهدُ الذي بيننا وبينهم الصلاةُ، فمن تركها فقد كفر»', s: 'رواه الترمذي' },
  { t: '﴿فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ﴾', s: 'البقرة ١٥٢' },
  { t: '﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾', s: 'الرعد ٢٨' }
];
var THEMES = [
  { id: 'emerald', name: 'الزمردي الملكي', grad: 'linear-gradient(135deg,#065f46,#04382a)', accent: '#d4af37' },
  { id: 'violet', name: 'البنفسجي المزخرف', grad: 'linear-gradient(135deg,#6d28d9,#2a1454)', accent: '#c4b5fd' },
  { id: 'midnight', name: 'الأزرق الليلي', grad: 'linear-gradient(135deg,#1e3a5f,#0b1226)', accent: '#93c5fd' },
  { id: 'sand', name: 'الذهبي الرملي', grad: 'linear-gradient(135deg,#92600f,#3d2b12)', accent: '#f5c542' },
  { id: 'ruby', name: 'الياقوتي', grad: 'linear-gradient(135deg,#9f1239,#3b0a14)', accent: '#fda4af' },
  { id: 'pearl', name: 'اللؤلؤي النهاري', grad: 'linear-gradient(135deg,#ffffff,#cfe3d6)', accent: '#065f46' }
];
/* الشاشات الخاصة: dur = المدة الافتراضية، unit: s ثانية / m دقيقة / null بلا مدة */
var SCREEN_DEFS = [
  { id: 'adhan', name: 'شاشة أذان', dur: 90, unit: 's', def: true, hint: 'تظهر عند دخول وقت الصلاة' },
  { id: 'counter', name: 'شاشة عدّاد الإقامة', dur: 5, unit: 'm', def: true, hint: 'عدّاد كبير قبل الإقامة' },
  { id: 'iqama', name: 'شاشة إقامة', dur: 60, unit: 's', def: true, hint: 'تظهر عند وقت الإقامة' },
  { id: 'dua', name: 'شاشة دعاء', dur: 120, unit: 's', def: true, hint: 'بعد الأذان بدقيقة' },
  { id: 'curtain', name: 'ستارة متموجة', dur: 60, unit: 's', def: true, hint: 'قبل الإقامة بدقيقة' },
  { id: 'dim', name: 'تعتيم الشاشة', dur: 10, unit: 'm', def: true, hint: 'أثناء الصلاة بعد الإقامة' },
  { id: 'blackout', name: 'إطفاء / سواد الشاشة', dur: 10, unit: 'm', def: false, hint: 'سواد كامل أثناء الصلاة' },
  { id: 'recitation', name: 'تلاوة قرآن', dur: null, unit: null, def: true, hint: 'البقرة بعد الفجر بـ٦ دقائق، ويس قبل المغرب بـ٤٥ دقيقة' },
  { id: 'weather', name: 'شريط الطقس', dur: null, unit: null, def: true, hint: '' },
  { id: 'qibla', name: 'شريط القبلة', dur: null, unit: null, def: true, hint: '' },
  { id: 'verse', name: 'شريط آية / حديث', dur: null, unit: null, def: true, hint: '' },
  { id: 'footer', name: 'تذييل المصمم', dur: null, unit: null, def: true, hint: '' },
  { id: 'hideCursor', name: 'إخفاء المؤشر تلقائيًا', dur: null, unit: null, def: true, hint: '' }
];
var CHANGELOG = [
  { v: '1.0.0', date: '٢٠٢٦', items: [
    'إطلاق النسخة القابلة للتثبيت على iPhone وAndroid وWindows وشاشات التلفاز وTV Box، ونسخة تعمل من فلاشة USB دون تثبيت.',
    'حساب فلكي محلي للمواقيت (الفجر والعشاء بزاوية ١٨°) يعمل دون إنترنت، مع مدن عُمانية وعواصم عالمية.',
    'وضع تلفاز بخط كبير وتنقّل بالريموت، وزر تثبيت واضح، وتحديثات تصل للنسخ المثبتة على نفس الرابط دون إعادة تثبيت.',
    'إصلاح القائمة الشفافة المتداخلة، وفيض شريط الآية، وقصّ أسفل الشاشة، وصِغَر أزرار التحكم.'
  ] }
];

function defaultSettings() {
  var screens = {};
  SCREEN_DEFS.forEach(function (d) { screens[d.id] = { on: d.def, dur: d.dur }; });
  return {
    mosqueName: 'نيابة ليما', cityId: Cities.DEFAULT_ID, customCity: null, cityChosen: false,
    hijriAdjust: 0, theme: 'emerald', fontScale: 1, tvMode: 'auto',
    iqama: { fajr: 25, dhuhr: 8, asr: 25, maghrib: 15, isha: 10 },
    adjust: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    screens: screens
  };
}
var LS_KEY = 'prayer-times-settings-v1';
function loadSettings() {
  var s = defaultSettings();
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (raw) {
      var p = JSON.parse(raw);
      Object.keys(s).forEach(function (k) { if (p[k] !== undefined) s[k] = p[k]; });
      SCREEN_DEFS.forEach(function (d) { if (!s.screens[d.id]) s.screens[d.id] = { on: d.def, dur: d.dur }; });
    }
  } catch (e) {}
  return s;
}
var S = loadSettings();
function saveSettings(showToast) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) {}
  if (showToast) toast('تم حفظ الإعدادات ✓');
}
function city() { return S.customCity || Cities.byId(S.cityId); }

/* ---------- وقت المدينة ---------- */
function cityNow() {
  var tz = city().tz, now = new Date();
  try {
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' }).formatToParts(now);
    var p = {}; parts.forEach(function (x) { p[x.type] = x.value; });
    var wd = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday);
    return { y: +p.year, m: +p.month, d: +p.day, hh: +p.hour % 24, mm: +p.minute, ss: +p.second, weekday: wd < 0 ? 0 : wd };
  } catch (e) {
    return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate(), hh: now.getHours(), mm: now.getMinutes(), ss: now.getSeconds(), weekday: now.getDay() };
  }
}
function dateAdd(date, days) {
  var dt = new Date(Date.UTC(date.y, date.m - 1, date.d + days));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), weekday: dt.getUTCDay() };
}
function sameDate(a, b) { return a.y === b.y && a.m === b.m && a.d === b.d; }
function computeFor(date) {
  var c = city();
  var tz = Calc.tzOffsetHours(c.tz, date);
  var t = Calc.compute(date, c.lat, c.lng, tz, {});
  Calc.PRAYERS.forEach(function (k) { if (!isNaN(t[k])) t[k] += (S.adjust[k] || 0) / 60; });
  return t;
}
function iqamaHours(times, key) { return times[key] + (S.iqama[key] || 0) / 60; }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function fmtCountdown(totalSec) {
  if (totalSec < 0) totalSec = 0;
  var h = Math.floor(totalSec / 3600), m = Math.floor(totalSec % 3600 / 60), s = Math.floor(totalSec % 60);
  return pad(h) + ':' + pad(m) + ':' + pad(s);
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }
var toastTimer = null;
function toast(msg) {
  var el = $('toast'); el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.hidden = true; }, 4200);
}
function directionName(deg) {
  var names = ['الشمال','الشمال الشرقي','الشرق','الجنوب الشرقي','الجنوب','الجنوب الغربي','الغرب','الشمال الغربي'];
  return names[Math.round(deg / 45) % 8];
}

/* ---------- الحالة والعرض ---------- */
var selectedDate = null;      // تاريخ الجدول
var verseIdx = 0, verseTimer = 0;
var dismissed = {};           // مفاتيح شاشات خاصة أُغلقت يدويًا
var recitationFired = {};     // مفاتيح تلاوة اشتغلت اليوم
var previewUntil = 0, previewType = null;
var currentSpecialKey = null;
var pendingUpdate = false;

function applyTheme() {
  document.body.setAttribute('data-theme', S.theme);
  var th = THEMES.filter(function (t) { return t.id === S.theme; })[0];
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta && th) meta.setAttribute('content', th.id === 'pearl' ? '#eef2f0' : '#064e3b');
}
function applyFont() { document.documentElement.style.setProperty('--fs', S.fontScale); }
function isTV() {
  if (/[?&]tv=1/.test(location.search)) return true;
  if (S.tvMode === 'on') return true;
  if (S.tvMode === 'off') return false;
  var ua = navigator.userAgent || '';
  if (/SmartTV|SMART-TV|Tizen|Web0S|WebOS|Android TV|BRAVIA|AFT|GoogleTV|CrKey/i.test(ua)) return true;
  var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  return window.innerWidth >= 1280 && window.innerWidth > window.innerHeight * 1.4 && coarse;
}
function applyTV() { document.body.classList.toggle('tv', isTV()); }

function renderStatic() {
  var c = city();
  $('mosqueName').textContent = S.mosqueName || c.name;
  $('cityLine').textContent = c.name + ' — ' + c.region;
  $('designerFooter').style.display = S.screens.footer.on ? '' : 'none';
  $('weatherStrip').style.display = S.screens.weather.on ? '' : 'none';
  $('qiblaStrip').style.display = S.screens.qibla.on ? '' : 'none';
  $('verseStrip').style.display = S.screens.verse.on ? '' : 'none';
  var q = Calc.qiblaBearing(c.lat, c.lng);
  $('qiblaText').textContent = 'اتجاه القبلة من ' + c.name + ': ' + Math.round(q) + '° (' + directionName(q) + ')';
  $('compassNeedle').style.transform = 'rotate(' + q + 'deg)';
  document.title = 'مواقيت الصلاة — ' + (S.mosqueName || c.name);
}
function renderDates(now) {
  $('gregDate').textContent = WEEKDAYS[now.weekday] + ' ' + now.d + ' ' + GREG_MONTHS[now.m - 1] + ' ' + now.y + 'م';
  var h = Calc.hijri(now, S.hijriAdjust);
  $('hijriDate').textContent = h ? (h.d + ' ' + Calc.HIJRI_MONTHS[h.m - 1] + ' ' + h.y + 'هـ') : '—';
}
function renderTable(today, nowHours, highlightKey) {
  var times = computeFor(selectedDate);
  var isToday = sameDate(selectedDate, today);
  var html = '';
  Calc.PRAYERS.forEach(function (k) {
    var cls = '';
    if (isToday && k === highlightKey) cls = 'next-row';
    else if (isToday && !isNaN(times[k]) && times[k] < nowHours) cls = 'past-row';
    var playable = (k === 'fajr' || k === 'maghrib');
    var nameCell = playable
      ? '<button class="prayer-name playable" data-play="' + k + '" title="تشغيل التلاوة">' + PRAYER_NAMES[k] + ' 🎧</button>'
      : '<span class="prayer-name">' + PRAYER_NAMES[k] + '</span>';
    var iq = (k === 'sunrise') ? '—' : Calc.fmt(iqamaHours(times, k));
    html += '<tr class="' + cls + '"><td>' + nameCell + '</td><td>' + Calc.fmt(times[k]) + '</td><td>' + iq + '</td></tr>';
  });
  $('prayerRows').innerHTML = html;
  Array.prototype.forEach.call(document.querySelectorAll('[data-play]'), function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('data-play') === 'fajr') playRecitation(2, 'سورة البقرة');
      else playRecitation(36, 'سورة يس');
    });
  });
  var dp = $('datePicker');
  var v = selectedDate.y + '-' + pad(selectedDate.m) + '-' + pad(selectedDate.d);
  if (dp.value !== v) dp.value = v;
}
function nextInfo(now, nowHours) {
  var times = computeFor(now);
  // صلاة دخل وقتها ولم تُقم بعد؟
  for (var i = 0; i < FIVE.length; i++) {
    var k = FIVE[i];
    if (times[k] <= nowHours && nowHours < iqamaHours(times, k)) {
      return { key: k, phase: 'iqama-pending', adhanAt: times[k], iqamaAt: iqamaHours(times, k), times: times };
    }
  }
  var tomorrow = computeFor(dateAdd(now, 1));
  var nx = Calc.nextPrayer(times, tomorrow.fajr, nowHours);
  return { key: nx.key, phase: 'waiting', adhanAt: nx.atHours, iqamaAt: nx.atHours + (S.iqama[nx.key] || 0) / 60, times: times };
}
function renderNext(info, nowHours) {
  $('nextName').textContent = PRAYER_NAMES[info.key];
  $('nextAt').textContent = info.phase === 'iqama-pending'
    ? '(دخل وقتها — الإقامة ' + Calc.fmt(info.iqamaAt) + ')'
    : '(' + Calc.fmt(info.adhanAt) + ')';
  $('cdAdhan').textContent = info.phase === 'iqama-pending' ? 'حان الوقت' : fmtCountdown((info.adhanAt - nowHours) * 3600);
  $('cdIqama').textContent = fmtCountdown((info.iqamaAt - nowHours) * 3600);
}
function renderVerse() {
  var v = VERSES[verseIdx % VERSES.length];
  $('verseStrip').innerHTML = '<span>' + esc(v.t) + ' <span class="src">(' + esc(v.s) + ')</span></span>';
}

/* ---------- الطقس ---------- */
var WEATHER_CODES = { 0:'صافٍ ☀️',1:'غائم جزئيًا 🌤️',2:'غائم جزئيًا ⛅',3:'غائم ☁️',45:'ضباب 🌫️',48:'ضباب 🌫️',51:'رذاذ 🌦️',53:'رذاذ 🌦️',55:'رذاذ 🌦️',61:'مطر خفيف 🌧️',63:'مطر 🌧️',65:'مطر غزير 🌧️',71:'ثلج ❄️',73:'ثلج ❄️',75:'ثلج ❄️',80:'زخات 🌦️',81:'زخات 🌦️',82:'زخات غزيرة ⛈️',95:'عواصف رعدية ⛈️',96:'عواصف رعدية ⛈️',99:'عواصف رعدية ⛈️' };
function seasonalFallback() {
  var c = city(), now = cityNow();
  var seasonal = Math.cos((now.m - 7) / 12 * 2 * Math.PI) * (c.lat >= 0 ? 7 : -7);
  var temp = Math.round(31 - Math.abs(c.lat) * 0.38 + seasonal);
  return '🌡️ الطقس في ' + c.name + ': نحو ' + temp + '°م — تقديرات موسمية تقريبية (لا يوجد اتصال)';
}
function loadWeather() {
  if (!S.screens.weather.on) return;
  var c = city(), el = $('weatherStrip');
  var cacheKey = 'weather-' + c.id;
  try {
    var cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
    if (cached && Date.now() - cached.at < 3600000) { el.textContent = cached.text; return; }
  } catch (e) {}
  if (!navigator.onLine) { el.textContent = seasonalFallback(); return; }
  var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lng +
    '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m' +
    '&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1';
  fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
    var cur = j.current || {}, daily = j.daily || {};
    var desc = WEATHER_CODES[cur.weather_code] || '🌤️';
    var text = desc + ' الطقس في ' + c.name + ': ' + Math.round(cur.temperature_2m) + '°م' +
      (daily.temperature_2m_max ? ' (العظمى ' + Math.round(daily.temperature_2m_max[0]) + '° / الصغرى ' + Math.round(daily.temperature_2m_min[0]) + '°)' : '') +
      ' — الرطوبة ' + Math.round(cur.relative_humidity_2m) + '٪ — الرياح ' + Math.round(cur.wind_speed_10m) + ' كم/س';
    el.textContent = text;
    try { localStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), text: text })); } catch (e) {}
  }).catch(function () { el.textContent = seasonalFallback(); });
}

/* ---------- التلاوة ---------- */
var audioUnlocked = false;
function playRecitation(surah, label) {
  var player = $('player');
  player.src = 'https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/' + surah + '.mp3';
  $('audioLabel').textContent = '🎧 ' + label + ' — مشاري راشد العفاسي';
  $('audioBar').hidden = false;
  var p = player.play();
  if (p && p.catch) p.catch(function () {
    $('audioBar').hidden = true;
    toast('تعذّر تشغيل التلاوة: تأكد من الاتصال بالإنترنت، واضغط أي مكان في الشاشة مرة واحدة لتفعيل الصوت ثم أعد المحاولة.');
  });
}
function stopRecitation() {
  var player = $('player');
  player.pause(); player.removeAttribute('src'); player.load();
  $('audioBar').hidden = true;
}

/* ---------- الشاشات الخاصة ---------- */
function specialHTML(type, ctx) {
  var name = ctx && ctx.prayer ? PRAYER_NAMES[ctx.prayer] : '';
  switch (type) {
    case 'adhan': return '<div class="big">🕌 حان الآن وقت صلاة</div><div class="huge">' + name + '</div><div class="big muted">الله أكبر، الله أكبر</div>';
    case 'iqama': return '<div class="huge">إقامة صلاة ' + name + '</div><div class="big">استووا يرحمكم الله — سوّوا صفوفكم</div>';
    case 'counter': return '<div class="big">المتبقي لإقامة صلاة ' + name + '</div><div class="count" id="specialCount">--:--</div>';
    case 'dua': return '<div class="big">🤲 دعاء بين الأذان والإقامة</div><div class="big" style="margin-top:.6em">اللهم ربَّ هذه الدعوة التامة، والصلاة القائمة، آتِ محمدًا الوسيلة والفضيلة، وابعثه مقامًا محمودًا الذي وعدتَه</div><div class="muted">الدعاء بين الأذان والإقامة لا يُردّ — فادعوا</div>';
    case 'curtain': return '<div class="curtain"></div><div class="over-curtain"><div class="huge">🕌</div><div class="big">تُقام صلاة ' + name + ' بعد قليل</div></div>';
    case 'dim': return '<div class="big">🕌 صلاة ' + name + '</div><div class="muted">يرجى إغلاق الهواتف</div>';
    case 'blackout': return '';
    case 'weather': return '<div class="big">' + esc($('weatherStrip').textContent) + '</div>';
    case 'qibla': return '<div class="big">🧭 ' + esc($('qiblaText').textContent) + '</div>';
    case 'verse': { var v = VERSES[verseIdx % VERSES.length]; return '<div class="big">' + esc(v.t) + '</div><div class="muted">(' + esc(v.s) + ')</div>'; }
    case 'footer': return '<div class="big">تصميم: عبدالله أحمد الشحي</div>';
    case 'hideCursor': return '<div class="big">سيختفي مؤشر الفأرة تلقائيًا بعد ثوانٍ من عدم الحركة</div>';
    case 'recitation': return '<div class="big">🎧 تلاوة قرآن</div><div class="muted">سورة البقرة بعد الفجر بـ٦ دقائق، وسورة يس قبل المغرب بـ٤٥ دقيقة. اضغط «الفجر» أو «المغرب» في الجدول للتشغيل اليدوي.</div>';
    default: return '';
  }
}
function showSpecial(type, ctx, key) {
  var el = $('special');
  el.className = 'special' + (type === 'blackout' ? ' blackout' : type === 'dim' ? ' dim' : '');
  $('specialBody').innerHTML = specialHTML(type, ctx);
  el.hidden = false;
  currentSpecialKey = key || ('preview-' + type);
  if (type !== 'blackout') { var b = $('specialClose'); if (b) b.focus(); }
}
function hideSpecial() {
  $('special').hidden = true;
  currentSpecialKey = null; previewType = null; previewUntil = 0;
}
function previewScreen(type) {
  closePanel();
  if (type === 'recitation') { playRecitation(36, 'سورة يس'); toast('بدأت تلاوة سورة يس — زر الإيقاف أسفل الشاشة'); return; }
  previewType = type;
  previewUntil = Date.now() + 20000;
  var info = nextInfo(cityNow(), cityNow().hh + cityNow().mm / 60);
  showSpecial(type, { prayer: info.key }, 'preview-' + type);
  toast('معاينة — تُغلق بـ ✕ أو Escape أو زر الرجوع في الريموت');
}
/* جدولة الشاشات حول مواقيت اليوم (بالثواني منذ منتصف ليل المدينة) */
function scheduledScreen(now, secOfDay) {
  var times = computeFor(now);
  var candidates = [];
  FIVE.forEach(function (k) {
    var adhan = times[k] * 3600, iqama = iqamaHours(times, k) * 3600;
    function add(type, start, durSec, prio) {
      if (!S.screens[type].on || !(durSec > 0)) return;
      if (secOfDay >= start && secOfDay < start + durSec) {
        candidates.push({ type: type, prayer: k, prio: prio, key: now.y + '-' + now.m + '-' + now.d + '-' + k + '-' + type });
      }
    }
    add('adhan', adhan, S.screens.adhan.dur, 60);
    add('dua', adhan + 60, Math.min(S.screens.dua.dur, Math.max(0, iqama - adhan - 90)), 30);
    add('curtain', iqama - 60, Math.min(S.screens.curtain.dur, 60), 40);
    add('counter', iqama - S.screens.counter.dur * 60, S.screens.counter.dur * 60, 50);
    add('iqama', iqama, S.screens.iqama.dur, 70);
    add('dim', iqama + S.screens.iqama.dur, S.screens.dim.dur * 60, 80);
    add('blackout', iqama + S.screens.iqama.dur, S.screens.blackout.dur * 60, 90);
  });
  candidates = candidates.filter(function (c) { return !dismissed[c.key]; });
  candidates.sort(function (a, b) { return b.prio - a.prio; });
  return candidates[0] || null;
}
function checkRecitation(now, secOfDay) {
  if (!S.screens.recitation.on) return;
  var times = computeFor(now);
  var jobs = [
    { key: 'baqarah', start: times.fajr * 3600 + 6 * 60, surah: 2, label: 'سورة البقرة' },
    { key: 'yasin', start: times.maghrib * 3600 - 45 * 60, surah: 36, label: 'سورة يس' }
  ];
  jobs.forEach(function (j) {
    var key = now.y + '-' + now.m + '-' + now.d + '-' + j.key;
    if (secOfDay >= j.start && secOfDay < j.start + 180 && !recitationFired[key]) {
      recitationFired[key] = true;
      if (!audioUnlocked) toast('حان وقت ' + j.label + ' — اضغط أي مكان مرة واحدة لتفعيل الصوت');
      playRecitation(j.surah, j.label);
    }
  });
}

/* ---------- اللوحات ---------- */
var currentPanel = null;
function openPanel(name) {
  currentPanel = name;
  $('menu').hidden = true;
  var titles = { settings: '⚙️ الإعدادات والشاشات', themes: '🎨 الثيمات', location: '📍 الموقع', qibla: '🧭 القبلة', help: '📖 التعليمات', changelog: '🆕 سجل التحديثات', install: '⬇ تثبيت التطبيق' };
  $('panelTitle').textContent = titles[name] || name;
  var body = $('panelBody');
  if (name === 'settings') body.innerHTML = settingsHTML(), bindSettings();
  else if (name === 'themes') body.innerHTML = themesHTML(), bindThemes();
  else if (name === 'location') body.innerHTML = locationHTML(), bindLocation();
  else if (name === 'qibla') body.innerHTML = qiblaHTML(), bindQibla();
  else if (name === 'help') body.innerHTML = helpHTML();
  else if (name === 'changelog') body.innerHTML = changelogHTML();
  else if (name === 'install') body.innerHTML = installHTML(), bindInstallPanel();
  $('panelOverlay').hidden = false;
  var first = body.querySelector('button,input,select') || $('panelClose');
  if (first) first.focus();
}
function closePanel() { $('panelOverlay').hidden = true; currentPanel = null; }

function settingsHTML() {
  var h = '';
  h += '<div class="field"><label for="setMosque">اسم المسجد / المكان</label><input type="text" id="setMosque" value="' + esc(S.mosqueName) + '"></div>';
  h += '<div class="field"><label>المدينة الحالية: <strong>' + esc(city().name) + '</strong></label><button id="goLocation">تغيير الموقع 📍</button></div>';
  h += '<h3>فروق الإقامة بعد الأذان (بالدقائق)</h3>';
  FIVE.forEach(function (k) {
    h += '<div class="field"><label for="iq-' + k + '">إقامة ' + PRAYER_NAMES[k] + '</label><input type="number" id="iq-' + k + '" min="0" max="90" value="' + S.iqama[k] + '"></div>';
  });
  h += '<h3>تعديل يدوي للمواقيت (بالدقائق، + أو −) لمطابقة مسجدك</h3>';
  Calc.PRAYERS.forEach(function (k) {
    h += '<div class="field"><label for="adj-' + k + '">' + PRAYER_NAMES[k] + '</label><input type="number" id="adj-' + k + '" min="-30" max="30" value="' + (S.adjust[k] || 0) + '"></div>';
  });
  h += '<h3>التاريخ الهجري وحجم الخط والشاشة</h3>';
  h += '<div class="field"><label for="setHijri">تعديل التاريخ الهجري (أيام)</label><input type="number" id="setHijri" min="-3" max="3" value="' + S.hijriAdjust + '"></div>';
  h += '<div class="field"><label>حجم الخط (أو مفاتيح + و − و 0)</label><button id="fontMinus">−</button><strong id="fontVal">' + Math.round(S.fontScale * 100) + '٪</strong><button id="fontPlus">+</button><button id="fontReset">0</button></div>';
  h += '<div class="field"><label for="setTv">وضع التلفاز</label><select id="setTv">' +
    '<option value="auto"' + (S.tvMode === 'auto' ? ' selected' : '') + '>تلقائي</option>' +
    '<option value="on"' + (S.tvMode === 'on' ? ' selected' : '') + '>تشغيل دائمًا</option>' +
    '<option value="off"' + (S.tvMode === 'off' ? ' selected' : '') + '>إيقاف</option></select></div>';
  h += '<h3>الشاشات الخاصة والأشرطة</h3>';
  SCREEN_DEFS.forEach(function (d) {
    var sc = S.screens[d.id];
    h += '<div class="field"><label for="scr-' + d.id + '">' + d.name + (d.hint ? ' <span class="muted">(' + d.hint + ')</span>' : '') + '</label>' +
      '<input type="checkbox" id="scr-' + d.id + '"' + (sc.on ? ' checked' : '') + '>';
    if (d.unit) h += '<input type="number" id="dur-' + d.id + '" min="1" max="120" value="' + sc.dur + '" aria-label="المدة"><span class="muted">' + (d.unit === 's' ? 'ثانية' : 'دقيقة') + '</span>';
    h += '<button data-preview="' + d.id + '">معاينة</button></div>';
  });
  h += '<div class="save-row"><button id="saveBtn" class="primary">💾 حفظ الإعدادات</button>' +
    '<button id="resetBtn">استعادة الافتراضي</button></div>' +
    '<p class="muted">تُحفظ الإعدادات تلقائيًا عند كل تغيير، وتبقى بعد إغلاق التطبيق. البيانات على هذا الجهاز فقط.</p>';
  return h;
}
function bindSettings() {
  function refresh() { renderStatic(); renderDates(cityNow()); }
  $('setMosque').addEventListener('input', function (e) { S.mosqueName = e.target.value; saveSettings(); renderStatic(); });
  $('goLocation').addEventListener('click', function () { openPanel('location'); });
  FIVE.forEach(function (k) {
    $('iq-' + k).addEventListener('change', function (e) { S.iqama[k] = Math.max(0, Math.min(90, +e.target.value || 0)); saveSettings(); });
  });
  Calc.PRAYERS.forEach(function (k) {
    $('adj-' + k).addEventListener('change', function (e) { S.adjust[k] = Math.max(-30, Math.min(30, +e.target.value || 0)); saveSettings(); });
  });
  $('setHijri').addEventListener('change', function (e) { S.hijriAdjust = Math.max(-3, Math.min(3, +e.target.value || 0)); saveSettings(); refresh(); });
  function font(delta, reset) {
    S.fontScale = reset ? 1 : Math.max(0.7, Math.min(1.8, Math.round((S.fontScale + delta) * 100) / 100));
    $('fontVal').textContent = Math.round(S.fontScale * 100) + '٪'; applyFont(); saveSettings();
  }
  $('fontPlus').addEventListener('click', function () { font(0.1); });
  $('fontMinus').addEventListener('click', function () { font(-0.1); });
  $('fontReset').addEventListener('click', function () { font(0, true); });
  $('setTv').addEventListener('change', function (e) { S.tvMode = e.target.value; saveSettings(); applyTV(); });
  SCREEN_DEFS.forEach(function (d) {
    $('scr-' + d.id).addEventListener('change', function (e) { S.screens[d.id].on = e.target.checked; saveSettings(); refresh(); if (d.id === 'weather') loadWeather(); });
    if (d.unit) $('dur-' + d.id).addEventListener('change', function (e) { S.screens[d.id].dur = Math.max(1, Math.min(120, +e.target.value || d.dur)); saveSettings(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-preview]'), function (b) {
    b.addEventListener('click', function () { previewScreen(b.getAttribute('data-preview')); });
  });
  $('saveBtn').addEventListener('click', function () { saveSettings(true); });
  $('resetBtn').addEventListener('click', function () {
    var keepCity = { cityId: S.cityId, customCity: S.customCity, cityChosen: S.cityChosen };
    S = defaultSettings(); S.cityId = keepCity.cityId; S.customCity = keepCity.customCity; S.cityChosen = keepCity.cityChosen;
    saveSettings(true); applyTheme(); applyFont(); applyTV(); renderStatic(); openPanel('settings');
  });
}
function themesHTML() {
  var h = '<div class="theme-grid">';
  THEMES.forEach(function (t) {
    h += '<button class="theme-card" data-theme-id="' + t.id + '" aria-current="' + (S.theme === t.id) + '" style="background:' + t.grad + ';border-color:' + t.accent + '">' +
      '<span style="font-size:1.6em">🕌</span><br><strong>' + t.name + '</strong>' + (S.theme === t.id ? '<br>✓ الحالي' : '') + '</button>';
  });
  h += '</div><div class="theme-nav"><button id="themePrev">‹ السابق</button><button id="themeNext">التالي ›</button></div>' +
    '<p class="muted center">يُطبَّق الثيم فورًا ويُحفظ على الجهاز.</p>';
  return h;
}
function setTheme(id) { S.theme = id; saveSettings(); applyTheme(); if (currentPanel === 'themes') openPanel('themes'); }
function bindThemes() {
  Array.prototype.forEach.call(document.querySelectorAll('[data-theme-id]'), function (b) {
    b.addEventListener('click', function () { setTheme(b.getAttribute('data-theme-id')); });
  });
  function step(d) {
    var i = THEMES.map(function (t) { return t.id; }).indexOf(S.theme);
    setTheme(THEMES[(i + d + THEMES.length) % THEMES.length].id);
  }
  $('themePrev').addEventListener('click', function () { step(-1); });
  $('themeNext').addEventListener('click', function () { step(1); });
}
function locationHTML() {
  var h = '<div class="field"><label for="citySearch">ابحث عن مدينة</label><input type="text" id="citySearch" placeholder="مثال: مسقط، صلالة، القاهرة…"></div>' +
    '<div class="field"><button id="geoBtn">📍 استخدام موقعي الحالي</button><span class="muted" id="geoStatus"></span></div>' +
    '<p class="muted">الحالية: <strong>' + esc(city().name) + ' — ' + esc(city().region) + '</strong>. تغيير المدينة يحدّث المواقيت والعدّاد والقبلة فورًا.</p>' +
    '<div class="city-grid" id="cityGrid"></div>';
  return h;
}
function bindLocation() {
  function draw(filter) {
    var html = '';
    Cities.CITIES.forEach(function (c) {
      if (filter && (c.name + c.region).indexOf(filter) < 0) return;
      html += '<button data-city="' + c.id + '" aria-current="' + (!S.customCity && S.cityId === c.id) + '">' + esc(c.name) + '<small>' + esc(c.region) + '</small></button>';
    });
    $('cityGrid').innerHTML = html || '<p class="muted">لا توجد مدينة مطابقة</p>';
    Array.prototype.forEach.call(document.querySelectorAll('[data-city]'), function (b) {
      b.addEventListener('click', function () { chooseCity(Cities.byId(b.getAttribute('data-city')), false); });
    });
  }
  draw('');
  $('citySearch').addEventListener('input', function (e) { draw(e.target.value.trim()); });
  $('geoBtn').addEventListener('click', function () { geolocate(true); });
}
function chooseCity(c, isCustom) {
  if (isCustom) { S.customCity = c; } else { S.cityId = c.id; S.customCity = null; }
  S.cityChosen = true;
  if (!S.mosqueName || S.mosqueName === 'نيابة ليما') S.mosqueName = c.name;
  saveSettings(); dismissed = {}; recitationFired = {};
  selectedDate = cityNow();
  renderStatic(); loadWeather(); closePanel();
  toast('تم تعيين الموقع: ' + c.name);
}
function geolocate(manual) {
  if (!navigator.geolocation) { if (manual) toast('تحديد الموقع غير متاح على هذا الجهاز'); return; }
  var status = $('geoStatus'); if (status) status.textContent = 'جارٍ تحديد الموقع…';
  navigator.geolocation.getCurrentPosition(function (pos) {
    var lat = pos.coords.latitude, lng = pos.coords.longitude;
    var near = Cities.nearest(lat, lng);
    var dist = Math.hypot(near.lat - lat, near.lng - lng);
    if (dist < 0.6) chooseCity(near, false);
    else chooseCity({ id: 'custom', name: 'موقعي الحالي', region: lat.toFixed(3) + '، ' + lng.toFixed(3), lat: lat, lng: lng, tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Muscat') }, true);
  }, function () {
    if (status) status.textContent = '';
    if (manual) toast('تعذّر تحديد الموقع — اختر مدينتك من القائمة');
  }, { timeout: 8000, maximumAge: 600000 });
}
function qiblaHTML() {
  var c = city(), q = Calc.qiblaBearing(c.lat, c.lng);
  return '<div class="qibla-big">اتجاه القبلة من ' + esc(c.name) + '</div>' +
    '<div class="qibla-big" style="color:var(--accent2);font-weight:800">' + Math.round(q) + '° — ' + directionName(q) + '</div>' +
    '<div class="big-compass"><span class="kaaba">🕋</span><span class="needle-big" id="qiblaNeedle" style="transform:rotate(' + q + 'deg)">⬆</span></div>' +
    '<p class="center muted">الشمال أعلى البوصلة. على الهاتف فعّل بوصلة الجهاز لتدور مع اتجاهك:</p>' +
    '<div class="center"><button id="compassBtn">🧭 تفعيل بوصلة الجهاز</button> <span class="muted" id="compassStatus"></span></div>';
}
function bindQibla() {
  $('compassBtn').addEventListener('click', function () {
    var c = city(), q = Calc.qiblaBearing(c.lat, c.lng);
    function onOrient(e) {
      var heading = (e.webkitCompassHeading != null) ? e.webkitCompassHeading : (e.alpha != null ? 360 - e.alpha : null);
      if (heading == null) return;
      $('qiblaNeedle').style.transform = 'rotate(' + (q - heading) + 'deg)';
      $('compassStatus').textContent = 'اتجاه الجهاز الآن: ' + Math.round(heading) + '°';
    }
    if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
      DeviceOrientationEvent.requestPermission().then(function (r) {
        if (r === 'granted') window.addEventListener('deviceorientation', onOrient);
        else $('compassStatus').textContent = 'لم يُسمح بالبوصلة';
      }).catch(function () {});
    } else if (typeof DeviceOrientationEvent !== 'undefined') {
      window.addEventListener('deviceorientationabsolute', onOrient);
      window.addEventListener('deviceorientation', onOrient);
      $('compassStatus').textContent = 'حرّك الجهاز ببطء…';
    } else $('compassStatus').textContent = 'لا توجد بوصلة في هذا الجهاز';
  });
}
function helpHTML() {
  return '<h3>التثبيت على أي شاشة</h3><ul>' +
    '<li><strong>Android وWindows:</strong> اضغط زر «تثبيت التطبيق» داخل التطبيق، فتظهر أيقونته على الشاشة الرئيسية أو سطح المكتب.</li>' +
    '<li><strong>iPhone وiPad:</strong> افتح الرابط في Safari، ثم زر المشاركة ⬆، ثم «إضافة إلى الشاشة الرئيسية».</li>' +
    '<li><strong>تلفاز Android / Google TV وTV Box:</strong> افتح الرابط في متصفح التلفاز واضغط «تثبيت التطبيق» إن ظهر، أو أضفه إلى الشاشة الرئيسية من قائمة المتصفح، ثم فعّل وضع التلفاز وملء الشاشة ⛶.</li>' +
    '<li><strong>Samsung وLG:</strong> افتح الرابط في متصفح التلفاز، وأضفه إلى المفضلة/الرئيسية، ثم افتحه بملء الشاشة. يعمل بوضع التلفاز والريموت.</li>' +
    '<li><strong>فلاشة USB:</strong> انسخ ملف «مواقيت-الصلاة.html» إلى الفلاشة وافتحه في متصفح التلفاز أو الحاسوب — يعمل دون تثبيت ودون إنترنت (عدا الطقس والتلاوة).</li></ul>' +
    '<h3>الريموت ولوحة المفاتيح</h3><ul>' +
    '<li>الأسهم للتنقّل بين الأزرار، وOK/Enter للاختيار، وزر الرجوع/Escape للإغلاق.</li>' +
    '<li>مفاتيح + و − لتكبير الخط وتصغيره، و0 للعودة للحجم الافتراضي.</li></ul>' +
    '<h3>التلاوة والصوت</h3><p>سورة البقرة بعد الفجر بـ٦ دقائق وسورة يس قبل المغرب بـ٤٥ دقيقة (تحتاج إنترنت). المتصفحات تمنع الصوت التلقائي قبل أول لمسة، فاضغط أي مكان في الشاشة مرة واحدة بعد فتح التطبيق لتفعيل الصوت. لا يوجد صوت أذان أو إقامة — الشاشات بصرية فقط.</p>' +
    '<h3>المواقيت والتحديثات</h3><p>المواقيت تُحسب فلكيًا على الجهاز نفسه (الفجر والعشاء بزاوية ١٨°) وتعمل دون إنترنت، ويمكن تعديلها بالدقائق من الإعدادات لمطابقة مسجدك. النسخة المثبتة من الرابط تستقبل التحديثات على نفس الرابط والأيقونة دون إعادة تثبيت، ويظهر تنبيه «يتوفر تحديث» داخل التطبيق. نسخة الفلاشة تُحدَّث باستبدال ملفها.</p>' +
    '<p class="muted">الإصدار ' + VERSION + ' — إعداداتك محفوظة على هذا الجهاز فقط.</p>';
}
function changelogHTML() {
  return CHANGELOG.map(function (c) {
    return '<h3>الإصدار ' + c.v + ' — ' + c.date + '</h3><ul>' + c.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>';
  }).join('');
}
function platformKind() {
  var ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/.test(ua)) return 'ios';
  if (/Tizen|SMART-TV|SmartTV/.test(ua)) return 'samsung';
  if (/Web0S|WebOS/.test(ua)) return 'lg';
  if (/Android TV|GoogleTV|AFT|BRAVIA/.test(ua)) return 'androidtv';
  if (/Android/.test(ua)) return 'android';
  if (/Windows/.test(ua)) return 'windows';
  return 'other';
}
function installHTML() {
  var kind = platformKind();
  var steps = {
    ios: 'في Safari: اضغط زر المشاركة ⬆ أسفل الشاشة، ثم «إضافة إلى الشاشة الرئيسية»، ثم «إضافة». ستظهر أيقونة «مواقيت الصلاة» على شاشتك.',
    android: 'اضغط زر «تثبيت التطبيق» أدناه، ثم «تثبيت». ستظهر الأيقونة على الشاشة الرئيسية وتفتح بملء الشاشة.',
    windows: 'اضغط زر «تثبيت التطبيق» أدناه (أو أيقونة التثبيت في شريط عنوان المتصفح)، ثم «تثبيت». ستظهر الأيقونة على سطح المكتب وقائمة ابدأ.',
    androidtv: 'اضغط «تثبيت التطبيق» إن ظهر الزر، أو من قائمة متصفح التلفاز اختر «إضافة إلى الشاشة الرئيسية». ثم افتحه من الرئيسية وفعّل ملء الشاشة ⛶ ووضع التلفاز 📺.',
    samsung: 'من متصفح التلفاز أضف الصفحة إلى المفضلة/الرئيسية، ثم افتحها وفعّل ملء الشاشة ووضع التلفاز. بعض موديلات Samsung لا تدعم تثبيت التطبيقات من المتصفح، لكن التطبيق يعمل كاملًا بملء الشاشة بالريموت، أو من فلاشة USB.',
    lg: 'من متصفح التلفاز أضف الصفحة إلى المفضلة/الرئيسية، ثم افتحها وفعّل ملء الشاشة ووضع التلفاز. بعض موديلات LG لا تدعم التثبيت من المتصفح، لكن التطبيق يعمل كاملًا بملء الشاشة بالريموت، أو من فلاشة USB.',
    other: 'اضغط زر «تثبيت التطبيق» إن ظهر، أو أضف الصفحة إلى الشاشة الرئيسية/المفضلة من قائمة المتصفح.'
  };
  return '<p>' + steps[kind] + '</p>' +
    '<div class="center"><button id="panelInstallBtn" class="pill-btn" style="font-size:1.15em;padding:.7em 1.6em">⬇ تثبيت التطبيق</button></div>' +
    '<p class="muted center">بعد التثبيت تصل التحديثات تلقائيًا على نفس الأيقونة دون إعادة تثبيت.</p>';
}
function bindInstallPanel() { $('panelInstallBtn').addEventListener('click', doInstall); }

/* ---------- التثبيت والتحديث ---------- */
var deferredPrompt = null;
function isStandalone() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
}
function refreshInstallUI() {
  var show = !isStandalone();
  $('installBtn').hidden = !show;
  $('installBar').hidden = !show || sessionStorage.getItem('installBarClosed') === '1';
  if (platformKind() === 'ios') $('installBarText').textContent = 'للتثبيت على iPhone: مشاركة ⬆ ثم «إضافة إلى الشاشة الرئيسية»';
}
function doInstall() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function (choice) {
      if (choice.outcome === 'accepted') toast('تم التثبيت ✓ ابحث عن أيقونة «مواقيت الصلاة» على شاشتك');
      deferredPrompt = null; refreshInstallUI();
    });
  } else if (isStandalone()) toast('التطبيق مثبت ويعمل الآن من أيقونته ✓');
  else openPanel('install');
}
window.addEventListener('beforeinstallprompt', function (e) {
  e.preventDefault(); deferredPrompt = e; refreshInstallUI();
});
window.addEventListener('appinstalled', function () { deferredPrompt = null; refreshInstallUI(); toast('تم تثبيت التطبيق ✓'); });

var swRegistration = null;
function registerSW() {
  if (window.__USB__ || !('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('sw.js').then(function (reg) {
    swRegistration = reg;
    function checkWaiting() { if (reg.waiting && navigator.serviceWorker.controller) pendingUpdate = true; }
    checkWaiting();
    reg.addEventListener('updatefound', function () {
      var nw = reg.installing;
      if (!nw) return;
      nw.addEventListener('statechange', function () {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) pendingUpdate = true;
      });
    });
    setInterval(function () { reg.update().catch(function () {}); }, 3600000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) reg.update().catch(function () {});
    });
  }).catch(function () {});
  var reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (reloading) return; reloading = true; location.reload();
  });
}
function applyUpdate() {
  if (swRegistration && swRegistration.waiting) swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
  else location.reload();
}

/* ---------- إبقاء الشاشة مضيئة وإخفاء المؤشر ---------- */
var wakeLock = null;
function requestWakeLock() {
  if (!('wakeLock' in navigator)) return;
  navigator.wakeLock.request('screen').then(function (wl) { wakeLock = wl; }).catch(function () {});
}
var cursorTimer = null;
function pokeCursor() {
  document.body.classList.remove('hide-cursor');
  clearTimeout(cursorTimer);
  if (S.screens.hideCursor.on) cursorTimer = setTimeout(function () { document.body.classList.add('hide-cursor'); }, 3000);
}

/* ---------- الحلقة الرئيسية ---------- */
var lastMinuteKey = '';
function tick() {
  var now = cityNow();
  var nowHours = now.hh + now.mm / 60 + now.ss / 3600;
  var secOfDay = now.hh * 3600 + now.mm * 60 + now.ss;
  var h12 = now.hh % 12; if (h12 === 0) h12 = 12;
  $('clock').textContent = h12 + ':' + pad(now.mm) + ':' + pad(now.ss) + ' ' + (now.hh < 12 ? 'ص' : 'م');
  var minuteKey = now.y + '-' + now.m + '-' + now.d + '-' + now.hh + '-' + now.mm;
  var info = nextInfo(now, nowHours);
  renderNext(info, nowHours);
  if (minuteKey !== lastMinuteKey) {
    lastMinuteKey = minuteKey;
    if (!selectedDate) selectedDate = now;
    renderDates(now);
    renderTable(now, nowHours, info.key);
    checkRecitation(now, secOfDay);
  }
  // تدوير الآية كل ٢٠ ثانية
  if (S.screens.verse.on && secOfDay - verseTimer >= 20) { verseTimer = secOfDay; verseIdx++; renderVerse(); }
  // الشاشات الخاصة
  if (previewType) {
    if (Date.now() > previewUntil) hideSpecial();
    else if (previewType === 'counter') updateSpecialCount(info, nowHours);
  } else {
    var sched = scheduledScreen(now, secOfDay);
    if (sched) {
      if (currentSpecialKey !== sched.key) showSpecial(sched.type, { prayer: sched.prayer }, sched.key);
      if (sched.type === 'counter') updateSpecialCount(info, nowHours);
    } else if (currentSpecialKey && currentSpecialKey.indexOf('preview-') !== 0) hideSpecial();
  }
  // تنبيه التحديث لا يقاطع شاشة صلاة
  $('updateBar').hidden = !(pendingUpdate && $('special').hidden);
}
function updateSpecialCount(info, nowHours) {
  var el = $('specialCount');
  if (el) el.textContent = fmtCountdown((info.iqamaAt - nowHours) * 3600);
}

/* ---------- التنقّل بالريموت ولوحة المفاتيح ---------- */
function visibleFocusables() {
  var root = !$('special').hidden ? $('special') : !$('panelOverlay').hidden ? $('panelOverlay') : !$('menu').hidden ? $('menu') : document.body;
  return Array.prototype.filter.call(root.querySelectorAll('button,input,select,[tabindex]'), function (el) {
    if (el.disabled) return false;
    var st = window.getComputedStyle(el);
    return st.display !== 'none' && st.visibility !== 'hidden';
  });
}
function moveFocus(dir) {
  var els = visibleFocusables();
  if (!els.length) return;
  var active = document.activeElement;
  if (!active || els.indexOf(active) < 0) { els[0].focus(); return; }
  var a = active.getBoundingClientRect(), best = null, bestScore = Infinity;
  els.forEach(function (el) {
    if (el === active) return;
    var r = el.getBoundingClientRect();
    var dx = (r.left + r.width / 2) - (a.left + a.width / 2);
    var dy = (r.top + r.height / 2) - (a.top + a.height / 2);
    // ملاحظة: الاتجاه البصري — يمين/يسار كما يراها المستخدم على الشاشة
    var ok = dir === 'up' ? dy < -8 : dir === 'down' ? dy > 8 : dir === 'left' ? dx < -8 : dx > 8;
    if (!ok) return;
    var primary = (dir === 'up' || dir === 'down') ? Math.abs(dy) : Math.abs(dx);
    var secondary = (dir === 'up' || dir === 'down') ? Math.abs(dx) : Math.abs(dy);
    var score = primary + secondary * 2.5;
    if (score < bestScore) { bestScore = score; best = el; }
  });
  if (best) { best.focus(); return; }
  // بديل ترتيبي إن تعذّرت الهندسة (بعض متصفحات التلفاز)
  var idx = els.indexOf(active);
  var next = (dir === 'down' || dir === 'right') ? els[idx + 1] : els[idx - 1];
  if (next) next.focus();
}
function handleBack() {
  if (!$('special').hidden) {
    if (currentSpecialKey && currentSpecialKey.indexOf('preview-') !== 0) dismissed[currentSpecialKey] = true;
    hideSpecial(); return true;
  }
  if (!$('panelOverlay').hidden) { closePanel(); return true; }
  if (!$('menu').hidden) { $('menu').hidden = true; return true; }
  return false;
}
document.addEventListener('keydown', function (e) {
  var tag = (e.target && e.target.tagName) || '';
  var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  if (e.key === 'Escape' || e.key === 'BrowserBack' || e.keyCode === 461 || e.keyCode === 10009 || (e.key === 'Backspace' && !typing)) {
    if (handleBack()) e.preventDefault();
    return;
  }
  if (typing) return;
  var dirs = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  if (dirs[e.key]) { moveFocus(dirs[e.key]); e.preventDefault(); return; }
  if (e.key === '+' || e.key === '=') { S.fontScale = Math.min(1.8, Math.round((S.fontScale + 0.1) * 100) / 100); applyFont(); saveSettings(); toast('حجم الخط ' + Math.round(S.fontScale * 100) + '٪'); }
  else if (e.key === '-' || e.key === '_') { S.fontScale = Math.max(0.7, Math.round((S.fontScale - 0.1) * 100) / 100); applyFont(); saveSettings(); toast('حجم الخط ' + Math.round(S.fontScale * 100) + '٪'); }
  else if (e.key === '0') { S.fontScale = 1; applyFont(); saveSettings(); toast('حجم الخط ١٠٠٪'); }
});

/* ---------- التهيئة ---------- */
function init() {
  applyTheme(); applyFont(); applyTV();
  selectedDate = cityNow();
  renderStatic(); renderDates(cityNow()); renderVerse(); loadWeather(); refreshInstallUI();
  verseTimer = cityNow().hh * 3600 + cityNow().mm * 60;
  tick();
  setInterval(tick, 1000);
  registerSW();
  requestWakeLock();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) requestWakeLock(); });
  pokeCursor();
  ['mousemove', 'touchstart', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () { pokeCursor(); if (!audioUnlocked) { audioUnlocked = true; requestWakeLock(); } }, { passive: true });
  });
  window.addEventListener('resize', applyTV);

  $('menuBtn').addEventListener('click', function () {
    var m = $('menu'); m.hidden = !m.hidden;
    if (!m.hidden) { var b = m.querySelector('button'); if (b) b.focus(); }
  });
  Array.prototype.forEach.call(document.querySelectorAll('#menu [data-panel]'), function (b) {
    b.addEventListener('click', function () { openPanel(b.getAttribute('data-panel')); });
  });
  $('menuInstall').addEventListener('click', function () { $('menu').hidden = true; doInstall(); });
  $('panelClose').addEventListener('click', closePanel);
  $('panelOverlay').addEventListener('click', function (e) { if (e.target === $('panelOverlay')) closePanel(); });
  $('specialClose').addEventListener('click', handleBack);
  $('installBtn').addEventListener('click', doInstall);
  $('installBarBtn').addEventListener('click', doInstall);
  $('installBarClose').addEventListener('click', function () {
    sessionStorage.setItem('installBarClosed', '1'); $('installBar').hidden = true;
  });
  $('updateBtn').addEventListener('click', applyUpdate);
  $('updateClose').addEventListener('click', function () { pendingUpdate = false; $('updateBar').hidden = true; });
  $('audioStop').addEventListener('click', stopRecitation);
  $('player').addEventListener('ended', function () { $('audioBar').hidden = true; });
  $('player').addEventListener('error', function () {
    if (!$('audioBar').hidden) { $('audioBar').hidden = true; toast('تعذّر تحميل التلاوة — تحتاج اتصالًا بالإنترنت'); }
  });
  $('fsBtn').addEventListener('click', function () {
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () { toast('ملء الشاشة غير متاح في هذا المتصفح'); });
  });
  $('tvBtn').addEventListener('click', function () {
    S.tvMode = isTV() ? 'off' : 'on'; saveSettings(); applyTV();
    toast(isTV() ? 'وضع التلفاز: يعمل 📺' : 'وضع التلفاز: متوقف');
  });
  $('prevDay').addEventListener('click', function () { selectedDate = dateAdd(selectedDate, -1); lastMinuteKey = ''; tick(); });
  $('nextDay').addEventListener('click', function () { selectedDate = dateAdd(selectedDate, 1); lastMinuteKey = ''; tick(); });
  $('todayBtn').addEventListener('click', function () { selectedDate = cityNow(); lastMinuteKey = ''; tick(); });
  $('datePicker').addEventListener('change', function (e) {
    var p = e.target.value.split('-');
    if (p.length === 3) { selectedDate = { y: +p[0], m: +p[1], d: +p[2] }; lastMinuteKey = ''; tick(); }
  });
  $('hijriPlus').addEventListener('click', function () { S.hijriAdjust = Math.min(3, S.hijriAdjust + 1); saveSettings(); renderDates(cityNow()); });
  $('hijriMinus').addEventListener('click', function () { S.hijriAdjust = Math.max(-3, S.hijriAdjust - 1); saveSettings(); renderDates(cityNow()); });

  // محاولة تحديد الموقع عند أول تشغيل (غير التلفاز) مع الرجوع لنيابة ليما
  if (!S.cityChosen && !isTV() && navigator.geolocation && navigator.permissions) {
    navigator.permissions.query({ name: 'geolocation' }).then(function (st) {
      if (st.state === 'granted') geolocate(false);
    }).catch(function () {});
  }
  // واجهة للاختبارات الآلية
  window.__prayerApp = { settings: function () { return S; }, city: city, computeFor: computeFor, nextInfo: nextInfo, previewScreen: previewScreen, openPanel: openPanel, VERSION: VERSION };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
