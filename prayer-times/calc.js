/* مواقيت الصلاة — حساب فلكي محلي (PrayTimes algorithm, public-domain method)
   Works in browser (window.PrayerCalc) and Node (module.exports) for tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PrayerCalc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var D = Math.PI / 180;
  function fixAngle(a) { a = a - 360 * Math.floor(a / 360); return a < 0 ? a + 360 : a; }
  function fixHour(a) { a = a - 24 * Math.floor(a / 24); return a < 0 ? a + 24 : a; }
  function sinD(d) { return Math.sin(d * D); }
  function cosD(d) { return Math.cos(d * D); }
  function tanD(d) { return Math.tan(d * D); }
  function asinD(x) { return Math.asin(x) / D; }
  function acosD(x) { return Math.acos(Math.max(-1, Math.min(1, x))) / D; }
  function atanD(x) { return Math.atan(x) / D; }
  function atan2D(y, x) { return Math.atan2(y, x) / D; }
  function acotD(x) { return Math.atan(1 / x) / D; }

  function julian(year, month, day) {
    if (month <= 2) { year -= 1; month += 12; }
    var A = Math.floor(year / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
  }
  // Sun declination (deg) and equation of time (hours) for Julian day
  function sunPosition(jd) {
    var d = jd - 2451545.0;
    var g = fixAngle(357.529 + 0.98560028 * d);
    var q = fixAngle(280.459 + 0.98564736 * d);
    var L = fixAngle(q + 1.915 * sinD(g) + 0.020 * sinD(2 * g));
    var e = 23.439 - 0.00000036 * d;
    var RA = fixHour(atan2D(cosD(e) * sinD(L), cosD(L)) / 15);
    var decl = asinD(sinD(e) * sinD(L));
    var eqt = q / 15 - RA;
    if (eqt > 12) eqt -= 24; if (eqt < -12) eqt += 24;
    return { declination: decl, equation: eqt };
  }

  var DEFAULTS = { fajrAngle: 18, ishaAngle: 18, asrFactor: 1, maghribAngle: 0 };

  /* compute(dateObj {y,m,d} in the city's local calendar, lat, lng, tzOffsetHours, opts)
     Returns {fajr,sunrise,dhuhr,asr,maghrib,isha} as fractional local hours (may exceed 24 / be NaN at extreme latitudes). */
  function compute(date, lat, lng, tz, opts) {
    opts = Object.assign({}, DEFAULTS, opts || {});
    var jd = julian(date.y, date.m, date.d) - lng / (15 * 24);
    function midDay(t) { var sp = sunPosition(jd + t); return fixHour(12 - sp.equation); }
    function sunAngleTime(angle, t, direction) {
      var sp = sunPosition(jd + t);
      var noon = midDay(t);
      var cosH = (-sinD(angle) - sinD(sp.declination) * sinD(lat)) / (cosD(sp.declination) * cosD(lat));
      if (cosH < -1 || cosH > 1) return NaN;
      var H = acosD(cosH) / 15;
      return noon + (direction === 'ccw' ? -H : H);
    }
    function asrTime(factor, t) {
      var sp = sunPosition(jd + t);
      var angle = -acotD(factor + tanD(Math.abs(lat - sp.declination)));
      return sunAngleTime(angle, t, 'cw');
    }
    // initial guesses (fraction of day)
    var times = { fajr: 5/24, sunrise: 6/24, dhuhr: 12/24, asr: 15/24, maghrib: 18/24, isha: 18/24 };
    for (var i = 0; i < 2; i++) {
      // dayPortion: sunPosition expects a fraction of the day, not hours
      Object.keys(times).forEach(function (k) { if (!isNaN(times[k])) times[k] = fixHour(times[k]) / 24; });
      times = {
        fajr: sunAngleTime(opts.fajrAngle, times.fajr, 'ccw'),
        sunrise: sunAngleTime(0.833, times.sunrise, 'ccw'),
        dhuhr: midDay(times.dhuhr),
        asr: asrTime(opts.asrFactor, times.asr),
        maghrib: sunAngleTime(0.833 + (opts.maghribAngle || 0), times.maghrib, 'cw'),
        isha: sunAngleTime(opts.ishaAngle, times.isha, 'cw')
      };
    }
    var adjust = tz - lng / 15;
    var out = {};
    Object.keys(times).forEach(function (k) { out[k] = isNaN(times[k]) ? NaN : times[k] + adjust; });
    // High-latitude fallback: portion of night rule if fajr/isha undefined
    if ((isNaN(out.fajr) || isNaN(out.isha)) && !isNaN(out.sunrise) && !isNaN(out.maghrib)) {
      var night = fixHour(out.sunrise - out.maghrib);
      if (isNaN(out.fajr)) out.fajr = out.sunrise - (opts.fajrAngle / 60) * night;
      if (isNaN(out.isha)) out.isha = out.maghrib + (opts.ishaAngle / 60) * night;
    }
    return out;
  }

  function qiblaBearing(lat, lng) {
    var kaabaLat = 21.4225, kaabaLng = 39.8262;
    var dLng = (kaabaLng - lng) * D;
    var y = Math.sin(dLng);
    var x = cosD(lat) * tanD(kaabaLat) - sinD(lat) * Math.cos(dLng);
    return fixAngle(atan2D(y, x));
  }

  function fmt(hours, use24) {
    if (hours == null || isNaN(hours)) return '--:--';
    var total = Math.round(fixHour(hours) * 60);
    if (total === 1440) total = 0;
    var h = Math.floor(total / 60), m = total % 60;
    var mm = (m < 10 ? '0' : '') + m;
    if (use24) return (h < 10 ? '0' : '') + h + ':' + mm;
    var suffix = h < 12 ? ' ص' : ' م';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + mm + suffix;
  }
  // minutes since local midnight for a fractional hour (rounded, wrapped)
  function toMinutes(hours) { return Math.round(fixHour(hours) * 60) % 1440; }

  /* UTC offset (hours) of an IANA timezone on a given local date, via Intl (handles DST). */
  function tzOffsetHours(tzName, date) {
    try {
      var dt = new Date(Date.UTC(date.y, date.m - 1, date.d, 12, 0, 0));
      var parts = new Intl.DateTimeFormat('en-US', { timeZone: tzName, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(dt);
      var p = {}; parts.forEach(function (x) { p[x.type] = x.value; });
      var asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
      return (asUTC - dt.getTime()) / 3600000;
    } catch (e) { return 4; }
  }

  /* Hijri date parts for a Gregorian {y,m,d} plus day adjustment, via Intl Umm al-Qura. */
  function hijri(date, adjustDays) {
    var dt = new Date(Date.UTC(date.y, date.m - 1, date.d + (adjustDays || 0), 12));
    try {
      var parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(dt);
      var p = {}; parts.forEach(function (x) { p[x.type] = parseInt(x.value, 10); });
      return { d: p.day, m: p.month, y: p.year };
    } catch (e) { return null; }
  }
  var HIJRI_MONTHS = ['محرم','صفر','ربيع الأول','ربيع الثاني','جمادى الأولى','جمادى الثانية','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];

  var PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  /* Given today's fractional-hour times, tomorrow's fajr, and now (fractional hour),
     return {key, atHours (may exceed 24 for tomorrow fajr), isTomorrow}. Sunrise is not a prayer target. */
  function nextPrayer(times, tomorrowFajr, nowHours) {
    var keys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    for (var i = 0; i < keys.length; i++) {
      if (!isNaN(times[keys[i]]) && times[keys[i]] > nowHours) return { key: keys[i], atHours: times[keys[i]], isTomorrow: false };
    }
    return { key: 'fajr', atHours: 24 + tomorrowFajr, isTomorrow: true };
  }

  return { compute: compute, qiblaBearing: qiblaBearing, fmt: fmt, toMinutes: toMinutes, tzOffsetHours: tzOffsetHours, hijri: hijri, HIJRI_MONTHS: HIJRI_MONTHS, PRAYERS: PRAYERS, nextPrayer: nextPrayer, DEFAULTS: DEFAULTS, _julian: julian };
});
