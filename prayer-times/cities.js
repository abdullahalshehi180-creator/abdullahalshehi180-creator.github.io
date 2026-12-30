/* مدن مضمّنة: إحداثيات ومناطق زمنية — تعمل دون إنترنت */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PrayerCities = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // [id, الاسم, الدولة/المحافظة, lat, lng, tz]
  var RAW = [
    // عُمان
    ['lima-om','نيابة ليما','مسندم — عُمان',25.9421,56.4242,'Asia/Muscat'],
    ['khasab','خصب','مسندم — عُمان',26.1986,56.2461,'Asia/Muscat'],
    ['dibba','دبا','مسندم — عُمان',25.6167,56.2667,'Asia/Muscat'],
    ['madha','مدحاء','مسندم — عُمان',25.2833,56.3333,'Asia/Muscat'],
    ['muscat','مسقط','عُمان',23.5880,58.4080,'Asia/Muscat'],
    ['seeb','السيب','عُمان',23.6700,58.1900,'Asia/Muscat'],
    ['salalah','صلالة','ظفار — عُمان',17.0151,54.0924,'Asia/Muscat'],
    ['nizwa','نزوى','الداخلية — عُمان',22.9333,57.5333,'Asia/Muscat'],
    ['sohar','صحار','شمال الباطنة — عُمان',24.3500,56.7333,'Asia/Muscat'],
    ['sur','صور','جنوب الشرقية — عُمان',22.5667,59.5289,'Asia/Muscat'],
    ['ibri','عبري','الظاهرة — عُمان',23.2250,56.5167,'Asia/Muscat'],
    ['rustaq','الرستاق','جنوب الباطنة — عُمان',23.3900,57.4230,'Asia/Muscat'],
    ['ibra','إبراء','شمال الشرقية — عُمان',22.6833,58.5333,'Asia/Muscat'],
    ['buraimi','البريمي','عُمان',24.2500,55.7833,'Asia/Muscat'],
    ['haima','هيماء','الوسطى — عُمان',19.9500,56.2833,'Asia/Muscat'],
    ['duqm','الدقم','الوسطى — عُمان',19.6667,57.7000,'Asia/Muscat'],
    ['bahla','بهلاء','الداخلية — عُمان',22.9667,57.3000,'Asia/Muscat'],
    ['saham','صحم','شمال الباطنة — عُمان',24.1667,56.8833,'Asia/Muscat'],
    ['shinas','شناص','شمال الباطنة — عُمان',24.7333,56.4667,'Asia/Muscat'],
    ['samail','سمائل','الداخلية — عُمان',23.3000,57.9833,'Asia/Muscat'],
    ['adam','أدم','الداخلية — عُمان',22.3833,57.5333,'Asia/Muscat'],
    ['jalan','جعلان بني بو علي','جنوب الشرقية — عُمان',22.0167,59.1167,'Asia/Muscat'],
    ['masirah','مصيرة','جنوب الشرقية — عُمان',20.6667,58.8667,'Asia/Muscat'],
    ['thumrait','ثمريت','ظفار — عُمان',17.6667,54.0333,'Asia/Muscat'],
    ['kuraimi','الكامل والوافي','جنوب الشرقية — عُمان',22.2167,59.2167,'Asia/Muscat'],
    // الخليج والجزيرة
    ['makkah','مكة المكرمة','السعودية',21.4225,39.8262,'Asia/Riyadh'],
    ['madinah','المدينة المنورة','السعودية',24.4672,39.6111,'Asia/Riyadh'],
    ['riyadh','الرياض','السعودية',24.7136,46.6753,'Asia/Riyadh'],
    ['jeddah','جدة','السعودية',21.4858,39.1925,'Asia/Riyadh'],
    ['dammam','الدمام','السعودية',26.4207,50.0888,'Asia/Riyadh'],
    ['abudhabi','أبوظبي','الإمارات',24.4539,54.3773,'Asia/Dubai'],
    ['dubai','دبي','الإمارات',25.2048,55.2708,'Asia/Dubai'],
    ['sharjah','الشارقة','الإمارات',25.3463,55.4209,'Asia/Dubai'],
    ['doha','الدوحة','قطر',25.2854,51.5310,'Asia/Qatar'],
    ['kuwait','مدينة الكويت','الكويت',29.3759,47.9774,'Asia/Kuwait'],
    ['manama','المنامة','البحرين',26.2285,50.5860,'Asia/Bahrain'],
    ['sanaa','صنعاء','اليمن',15.3694,44.1910,'Asia/Aden'],
    // عواصم عربية وإسلامية
    ['cairo','القاهرة','مصر',30.0444,31.2357,'Africa/Cairo'],
    ['amman','عمّان','الأردن',31.9454,35.9284,'Asia/Amman'],
    ['jerusalem','القدس','فلسطين',31.7683,35.2137,'Asia/Jerusalem'],
    ['damascus','دمشق','سوريا',33.5138,36.2765,'Asia/Damascus'],
    ['beirut','بيروت','لبنان',33.8938,35.5016,'Asia/Beirut'],
    ['baghdad','بغداد','العراق',33.3152,44.3661,'Asia/Baghdad'],
    ['khartoum','الخرطوم','السودان',15.5007,32.5599,'Africa/Khartoum'],
    ['tripoli-ly','طرابلس','ليبيا',32.8966,13.1930,'Africa/Tripoli'],
    ['tunis','تونس','تونس',36.8065,10.1815,'Africa/Tunis'],
    ['algiers','الجزائر','الجزائر',36.7372,3.0865,'Africa/Algiers'],
    ['rabat','الرباط','المغرب',33.9716,-6.8498,'Africa/Casablanca'],
    ['nouakchott','نواكشوط','موريتانيا',18.0858,-15.9785,'Africa/Nouakchott'],
    ['mogadishu','مقديشو','الصومال',2.0469,45.3182,'Africa/Mogadishu'],
    ['djibouti','جيبوتي','جيبوتي',11.5721,43.1456,'Africa/Djibouti'],
    ['moroni','موروني','جزر القمر',-11.7172,43.2473,'Indian/Comoro'],
    ['istanbul','إسطنبول','تركيا',41.0082,28.9784,'Europe/Istanbul'],
    ['ankara','أنقرة','تركيا',39.9334,32.8597,'Europe/Istanbul'],
    ['tehran','طهران','إيران',35.6892,51.3890,'Asia/Tehran'],
    ['kabul','كابل','أفغانستان',34.5553,69.2075,'Asia/Kabul'],
    ['islamabad','إسلام آباد','باكستان',33.7294,73.0931,'Asia/Karachi'],
    ['karachi','كراتشي','باكستان',24.8608,67.0011,'Asia/Karachi'],
    ['delhi','نيودلهي','الهند',28.6139,77.2090,'Asia/Kolkata'],
    ['dhaka','دكا','بنغلاديش',23.8103,90.4125,'Asia/Dhaka'],
    ['kathmandu','كاتماندو','نيبال',27.7172,85.3240,'Asia/Kathmandu'],
    ['colombo','كولومبو','سريلانكا',6.9271,79.8612,'Asia/Colombo'],
    ['kualalumpur','كوالالمبور','ماليزيا',3.1390,101.6869,'Asia/Kuala_Lumpur'],
    ['jakarta','جاكرتا','إندونيسيا',-6.2088,106.8456,'Asia/Jakarta'],
    ['singapore','سنغافورة','سنغافورة',1.3521,103.8198,'Asia/Singapore'],
    ['bangkok','بانكوك','تايلاند',13.7563,100.5018,'Asia/Bangkok'],
    ['beijing','بكين','الصين',39.9042,116.4074,'Asia/Shanghai'],
    ['tokyo','طوكيو','اليابان',35.6762,139.6503,'Asia/Tokyo'],
    ['seoul','سيول','كوريا الجنوبية',37.5665,126.9780,'Asia/Seoul'],
    ['tashkent','طشقند','أوزبكستان',41.2995,69.2401,'Asia/Tashkent'],
    ['almaty','ألماتي','كازاخستان',43.2220,76.8512,'Asia/Almaty'],
    ['baku','باكو','أذربيجان',40.4093,49.8671,'Asia/Baku'],
    ['male','ماليه','المالديف',4.1755,73.5093,'Indian/Maldives'],
    // عواصم عالمية
    ['london','لندن','بريطانيا',51.5074,-0.1278,'Europe/London'],
    ['paris','باريس','فرنسا',48.8566,2.3522,'Europe/Paris'],
    ['berlin','برلين','ألمانيا',52.5200,13.4050,'Europe/Berlin'],
    ['madrid','مدريد','إسبانيا',40.4168,-3.7038,'Europe/Madrid'],
    ['rome','روما','إيطاليا',41.9028,12.4964,'Europe/Rome'],
    ['amsterdam','أمستردام','هولندا',52.3676,4.9041,'Europe/Amsterdam'],
    ['stockholm','ستوكهولم','السويد',59.3293,18.0686,'Europe/Stockholm'],
    ['oslo','أوسلو','النرويج',59.9139,10.7522,'Europe/Oslo'],
    ['moscow','موسكو','روسيا',55.7558,37.6173,'Europe/Moscow'],
    ['athens','أثينا','اليونان',37.9838,23.7275,'Europe/Athens'],
    ['washington','واشنطن','أمريكا',38.9072,-77.0369,'America/New_York'],
    ['newyork','نيويورك','أمريكا',40.7128,-74.0060,'America/New_York'],
    ['chicago','شيكاغو','أمريكا',41.8781,-87.6298,'America/Chicago'],
    ['losangeles','لوس أنجلوس','أمريكا',34.0522,-118.2437,'America/Los_Angeles'],
    ['toronto','تورونتو','كندا',43.6532,-79.3832,'America/Toronto'],
    ['mexicocity','مكسيكو سيتي','المكسيك',19.4326,-99.1332,'America/Mexico_City'],
    ['saopaulo','ساو باولو','البرازيل',-23.5505,-46.6333,'America/Sao_Paulo'],
    ['buenosaires','بوينس آيرس','الأرجنتين',-34.6037,-58.3816,'America/Argentina/Buenos_Aires'],
    ['lagos','لاغوس','نيجيريا',6.5244,3.3792,'Africa/Lagos'],
    ['nairobi','نيروبي','كينيا',-1.2921,36.8219,'Africa/Nairobi'],
    ['johannesburg','جوهانسبرغ','جنوب أفريقيا',-26.2041,28.0473,'Africa/Johannesburg'],
    ['addisababa','أديس أبابا','إثيوبيا',8.9806,38.7578,'Africa/Addis_Ababa'],
    ['sydney','سيدني','أستراليا',-33.8688,151.2093,'Australia/Sydney'],
    ['auckland','أوكلاند','نيوزيلندا',-36.8485,174.7633,'Pacific/Auckland']
  ];
  var CITIES = RAW.map(function (r) {
    return { id: r[0], name: r[1], region: r[2], lat: r[3], lng: r[4], tz: r[5] };
  });
  function byId(id) { for (var i = 0; i < CITIES.length; i++) if (CITIES[i].id === id) return CITIES[i]; return CITIES[0]; }
  function nearest(lat, lng) {
    var best = null, bd = 1e9;
    CITIES.forEach(function (c) {
      var d = Math.pow(c.lat - lat, 2) + Math.pow((c.lng - lng) * Math.cos(lat * Math.PI / 180), 2);
      if (d < bd) { bd = d; best = c; }
    });
    return best;
  }
  return { CITIES: CITIES, byId: byId, nearest: nearest, DEFAULT_ID: 'lima-om' };
});
