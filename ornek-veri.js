/* Örnek veri üretici: index.html?ornek ile açılınca çalışır.
   Gerçekçi bir üniversite öğrencisi verisini localStorage'a yazar, onboarding'i bitmiş sayar,
   sayfayı ?ornek olmadan yeniden yükler. Tüm tarihler bugüne göre hesaplanır. */
(function () {
  var KEY = "todo-app-v1", ONB_KEY = "todo-onboarded-v1";

  // --- Yardımcılar (index.html ile aynı biçimler) ---
  var iso = function (d) { return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }; // yerel YYYY-MM-DD
  var addDays = function (n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return iso(d); };
  var pad = function (n) { return String(n).padStart(2, "0"); };
  var hm = function (m) { m = Math.min(Math.max(m, 0), 1439); return pad(Math.floor(m / 60)) + ":" + pad(m % 60); };
  var seq = 0;
  var uid = function () { return "o" + (++seq).toString(36) + Math.random().toString(36).slice(2, 7); };
  var d0 = new Date(), nowM = d0.getHours() * 60 + d0.getMinutes();
  var dayIdx = (d0.getDay() + 6) % 7;            // 0 = Pazartesi
  var atDay = function (n, hour, min) {            // n gün önce, yerel saat hour:min zaman damgası
    var d = new Date(); d.setDate(d.getDate() + n); d.setHours(hour, min || 0, 0, 0); return d.getTime();
  };

  // Eski tema seçimini koru
  var eski = {};
  try { eski = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}

  // --- Dersler (renkler uygulamadaki COLORS paletinden) ---
  var C = function (name, color, absLimit) { return { id: uid(), name: name, color: color, absLimit: absLimit }; };
  var mat = C("Matematik", "#5b5bf0", 8), fiz = C("Fizik", "#f0507a", 6), kim = C("Kimya", "#10b981", 6),
      ede = C("Edebiyat", "#f59e0b", 4), tar = C("Tarih", "#0ea5e9", 4), prg = C("Programlama", "#8b5cf6", 6);
  var courses = [mat, fiz, kim, ede, tar, prg];

  // --- Haftalık program ---
  var slot = function (c, day, start, end, room) { return { id: uid(), courseId: c.id, day: day, start: start, end: end, room: room }; };
  var t = Math.min(Math.max(nowM, 130), 1300);
  var slots = [
    // Bugün: önceki / şu anki / sıradaki ders şimdiki saate göre
    slot(mat, dayIdx, hm(t - 110), hm(t - 60), "B-201"),
    slot(fiz, dayIdx, hm(t - 25), hm(t + 25), "Lab 2"),
    slot(kim, dayIdx, hm(t + 40), hm(t + 90), "A-105"),
  ];
  var week = [
    [[mat, "09:00", "10:30", "B-201"], [ede, "10:40", "12:10", "C-12"], [prg, "14:00", "15:30", "Bilg-1"]],
    [[fiz, "09:00", "10:30", "Lab 2"], [tar, "13:00", "14:30", "C-14"]],
    [[kim, "10:00", "11:30", "A-105"], [mat, "13:00", "14:30", "B-201"], [prg, "15:00", "16:30", "Bilg-1"]],
    [[ede, "09:00", "10:30", "C-12"], [fiz, "11:00", "12:30", "Lab 2"]],
    [[tar, "09:30", "11:00", "C-14"], [kim, "13:00", "14:30", "A-105"], [prg, "15:00", "16:30", "Bilg-2"]],
    [], [],
  ];
  week.forEach(function (list, d) { if (d !== dayIdx) list.forEach(function (x) { slots.push(slot(x[0], d, x[1], x[2], x[3])); }); });

  // --- Devamsızlık ---
  var abs = function (c, n) { return { id: uid(), courseId: c.id, slotId: null, date: addDays(-n) }; };
  var absences = [abs(mat, 6), abs(mat, 13), abs(fiz, 2), abs(fiz, 9), abs(fiz, 16), abs(ede, 4), abs(ede, 11), abs(ede, 18), abs(prg, 7), abs(kim, 15)];

  // --- Sınav dönemleri ve sınavlar ---
  var periods = [
    { id: uid(), name: "Vize haftası", start: addDays(-40), end: addDays(-30) },
    { id: uid(), name: "Final haftası", start: addDays(14), end: addDays(25) },
  ];
  var exams = [
    { id: uid(), courseId: fiz.id, title: "", type: "Quiz", date: addDays(2), time: "13:30" },
    { id: uid(), courseId: prg.id, title: "", type: "Vize", date: addDays(6), time: "11:00" },
    { id: uid(), courseId: mat.id, title: "", type: "Final", date: addDays(15), time: "10:00" },
    { id: uid(), courseId: kim.id, title: "", type: "Final", date: addDays(18), time: "14:00" },
    { id: uid(), courseId: tar.id, title: "", type: "Vize", date: addDays(-33), time: "09:30" },
    { id: uid(), courseId: ede.id, title: "", type: "Vize", date: addDays(-31), time: "10:30" },
  ];

  // --- Görevler (tarihsiz, bugün, gecikmiş, yaklaşan, tamamlanmış) ---
  var T = function (title, c, due, time, done, doneAgo) {
    var o = { id: uid(), title: title, courseId: c ? c.id : "", due: due, time: time || "", done: !!done };
    if (done) o.doneAt = addDays(-(doneAgo || 0));
    return o;
  };
  var tasks = [
    T("Türev soruları (20 adet)", mat, addDays(0), "18:00", false),
    T("Algoritma ödevi: sıralama", prg, addDays(0), "23:59", false),
    T("Kimya laboratuvar raporu", kim, addDays(-2), "", false),
    T("Edebiyat kompozisyonu", ede, addDays(-1), "", false),
    T("Fizik quiz'ine hazırlan", fiz, addDays(1), "09:00", false),
    T("Tarih sunumu slaytları", tar, addDays(4), "", false),
    T("Matematik formül kartları hazırla", mat, "", "", false),
    T("Kütüphaneden kitap iade et", null, "", "", false),
    T("Kitap özeti oku", ede, addDays(0), "", true, 0),
    T("Fizik problem seti 3", fiz, addDays(-3), "", true, 3),
    T("Proje taslağını gönder", prg, addDays(-5), "", true, 5),
  ];

  // --- Çalışma oturumları: son 21 gün, her gün en az 1 (art arda seri) ---
  var kinds = ["pomo", "timer", "watch"], courseList = [mat, fiz, kim, ede, tar, prg];
  var dur = [25, 40, 55, 30, 75, 45, 90, 35, 60, 20, 50, 65];
  var sessions = [];
  for (var g = 20; g >= 1; g--) {
    var n = 1 + ((g * 7 + 3) % 4);               // 1-4 oturum (sabit düzen, rastgele değil)
    for (var k = 0; k < n; k++) {
      var m = dur[(g * 3 + k * 5) % dur.length];
      var c = courseList[(g + k * 2) % courseList.length];
      sessions.push({ id: uid(), date: addDays(-g), minutes: m, courseId: c.id, at: atDay(-g, 9 + k * 3 + (g % 3), 20 + k * 7), kind: kinds[(g + k) % 3] });
    }
  }
  // Bugün: 2 oturum, toplam 70 dk (zaman damgası geçmişte kalsın)
  sessions.push({ id: uid(), date: addDays(0), minutes: 35, courseId: mat.id, at: Date.now() - 3 * 3600000, kind: "pomo" });
  sessions.push({ id: uid(), date: addDays(0), minutes: 35, courseId: prg.id, at: Date.now() - 1.5 * 3600000, kind: "timer" });
  sessions.sort(function (a, b) { return a.at - b.at; });

  // --- Garaj: 3 bitmiş araba, aktif araba 6. adımda (toplam - off = 390 dk; hedef 600, adım 60) ---
  var toplam = sessions.reduce(function (a, x) { return a + x.minutes; }, 0);
  var DAK = 390;
  var garaj = {
    off: Math.max(0, toplam - DAK),
    renk: 3,
    gor: 6,                                       // açılışta animasyon patlamasın
    biten: [
      { renk: 2, t: atDay(-3, 20, 15) },          // en yeni başta (garaj.js unshift ediyor)
      { renk: 1, t: atDay(-11, 18, 40) },
      { renk: 0, t: atDay(-19, 21, 5) },
    ],
  };

  var state = {
    name: "Samet",
    theme: eski.theme || "dark",
    dailyGoal: 120,
    exam: { name: "Final haftası", date: addDays(14) },   // sınav sayacı
    city: { name: "İstanbul", lat: 41.01384, lon: 28.94966 },
    courses: courses, slots: slots, absences: absences, periods: periods, exams: exams,
    tasks: tasks, sessions: sessions, garaj: garaj,
  };
  if (eski.photo) state.photo = eski.photo;

  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    localStorage.setItem(ONB_KEY, "1");
  } catch (e) { /* depolama kapalıysa yapacak bir şey yok */ }
  location.replace(location.pathname);              // ?ornek olmadan yeniden yükle
})();
