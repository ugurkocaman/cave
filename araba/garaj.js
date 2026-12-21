/* Garaj: ana ekrandaki araba konsepti.
   - Araba birkaç günlük bir "proje": toplam hedef = günlük hedef x 5. 10 adımda parça parça kurulur.
   - Kurulmamış bir sonraki parça mavi teknik çizim (blueprint) olarak görünür; odak sürerken orada kaynak kıvılcımı.
   - Yeni parça yukarıdan oturur; bitince farlar yanar, kapı açılır. Garaj butonu arabayı rafa gönderir.
   - Modeller (spor, sedan, hatch, suv) ve boyalar garajdan seçilir; bazı boyalar ve garaj dekoru en uzun seriyle açılır.
   - Arabaya dokununca inceleme ekranı: büyük görünüm, kapı/far/çevir, boya, parça listesi (hangi dersle kuruldu).
   - Sahnenin ışığı saate göre değişir (sabah, gündüz, akşam, gece).
   Veri: araba/model-<ad>.js (kaynak/araba_uret.py), araba/dekor.js (kaynak/dekor.py). */
(function () {
  const MODELLER = [
    { id: "spor", ad: "Spor coupe" },
    { id: "sedan", ad: "Klasik sedan" },
    { id: "hatch", ad: "Hatchback" },
    { id: "suv", ad: "Arazi aracı" },
  ];
  const ADIMLAR = [
    { ad: "Şasi", bitti: "Şasi kuruldu", on: ["gStand", "stands", "chassis"] },
    { ad: "Motor", bitti: "Motor yerine oturdu", on: ["engine"] },
    { ad: "Süspansiyon", bitti: "Süspansiyon ve direksiyon takıldı", on: ["susp"] },
    { ad: "Tekerlekler", bitti: "Tekerlekler takıldı", on: ["far", "tread", "wface", "gCar"], off: ["gStand", "stands"] },
    { ad: "Çamurluklar", bitti: "Çamurluklar takıldı", on: ["liner"] },
    { ad: "Koltuklar", bitti: "Koltuklar yerleşti", on: ["interior"] },
    { ad: "Alt kaporta", bitti: "Alt kaporta takıldı", on: ["bodyLoP", "sideLoPS", "backP"] },
    { ad: "Tavan ve kapılar", bitti: "Tavan ve kapılar takıldı", on: ["bodyHiP", "sideHiPS"] },
    { ad: "Boya", bitti: "Boya tamam", on: ["bodyLoC", "sideLoCS", "bodyHiC", "sideHiCS", "backC"], off: ["backP"] },
    { ad: "Camlar ve farlar", bitti: "Araban hazır!", on: ["farglass"] },
  ];
  const N = ADIMLAR.length;
  // Boyalar: kırmızı temel boyadan SVG filtresiyle türetilir. seri = açılması için gereken en uzun seri (gün)
  const RENKLER = [
    { ad: "Kırmızı", seri: 0, c: "#B8141E", f: "" },
    { ad: "Mavi", seri: 0, c: "#1F55D0", f: '<feColorMatrix type="hueRotate" values="218"/><feComponentTransfer><feFuncR type="linear" slope="1.05"/><feFuncG type="linear" slope="1.15"/><feFuncB type="linear" slope="1.25"/></feComponentTransfer>' },
    { ad: "Gece siyahı", seri: 0, c: "#1D2027", f: '<feColorMatrix type="saturate" values="0.05"/><feComponentTransfer><feFuncR type="linear" slope="0.42"/><feFuncG type="linear" slope="0.44"/><feFuncB type="linear" slope="0.5"/></feComponentTransfer>' },
    { ad: "Yeşil", seri: 3, c: "#1E7A34", f: '<feColorMatrix type="hueRotate" values="128"/><feColorMatrix type="saturate" values="0.8"/><feComponentTransfer><feFuncG type="linear" slope="1.1"/></feComponentTransfer>' },
    { ad: "Gümüş", seri: 0, c: "#B8BEC7", f: '<feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="1.75" intercept="0.06"/><feFuncG type="linear" slope="1.78" intercept="0.06"/><feFuncB type="linear" slope="1.85" intercept="0.08"/></feComponentTransfer>' },
    { ad: "Turuncu", seri: 5, c: "#E2631C", f: '<feColorMatrix type="hueRotate" values="24"/><feComponentTransfer><feFuncR type="linear" slope="1.25"/><feFuncG type="linear" slope="1.3"/></feComponentTransfer>' },
    { ad: "Mor", seri: 7, c: "#6B2FD2", f: '<feColorMatrix type="hueRotate" values="272"/><feComponentTransfer><feFuncR type="linear" slope="1.1"/><feFuncB type="linear" slope="1.2"/></feComponentTransfer>' },
    { ad: "Sarı", seri: 10, c: "#EFC20F", f: '<feColorMatrix type="hueRotate" values="56"/><feComponentTransfer><feFuncR type="linear" slope="1.9"/><feFuncG type="linear" slope="2.6"/><feFuncB type="linear" slope="0.8"/></feComponentTransfer>' },
    { ad: "Altın", seri: 30, c: "linear-gradient(135deg,#F3DC8A,#B8892C 55%,#7A5714)", f: '<feColorMatrix type="hueRotate" values="40"/><feColorMatrix type="saturate" values="0.62"/><feComponentTransfer><feFuncR type="linear" slope="1.95" intercept="0.04"/><feFuncG type="linear" slope="1.85" intercept="0.02"/><feFuncB type="linear" slope="0.7"/></feComponentTransfer>' },
    { ad: "Krom", seri: 60, c: "linear-gradient(135deg,#FFFFFF,#9AA3B0 45%,#E8ECF2 60%,#5C6470)", f: '<feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="2.6" intercept="-0.12"/><feFuncG type="linear" slope="2.65" intercept="-0.11"/><feFuncB type="linear" slope="2.8" intercept="-0.09"/></feComponentTransfer>' },
  ];
  const BOYALI = new Set(["bodyLoC", "sideLoCS", "sideLoCO", "bodyHiC", "sideHiCS", "sideHiCO", "backC", "doorC0", "doorC1", "doorC2", "doorC3", "doorC4"]);
  // Puan mağazası: 1 dk çalışma = 1 puan. Seriyle açılmamış boya/dekor ve ek modeller puanla alınır.
  const FIYAT = {
    model: { sedan: 400, hatch: 600, suv: 900 },
    renk: { 3: 150, 5: 200, 6: 250, 7: 300, 8: 1500, 9: 3000 },
    dekor: { koni: 50, lastik: 100, dolap: 150, lamba: 200, varil: 300, kriko: 400 },
  };
  const DEKOR_AD = { koni: "Trafik konisi", lastik: "Lastik yığını", dolap: "Alet dolabı", lamba: "Çalışma lambası", varil: "Yağ varili", kriko: "Kriko" };

  const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
  const modelAd = (id) => (MODELLER.find((m) => m.id === id) || MODELLER[0]).ad;
  function titre(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
  function dk(m) { m = Math.max(1, Math.ceil(m)); return m < 60 ? `${m} dk` : `${Math.floor(m / 60)} sa${m % 60 ? " " + (m % 60) + " dk" : ""}`; }

  /* ---------------- model verisi ---------------- */
  const yukleniyor = {};
  function modelYukle(id) {
    const M = (window.ARABA_MODELLER = window.ARABA_MODELLER || {});
    if (M[id]) return Promise.resolve(M[id]);
    if (!yukleniyor[id]) yukleniyor[id] = new Promise((res) => {
      const sc = document.createElement("script"); sc.src = `araba/model-${id}.js`;
      sc.onload = () => res(M[id] || null); sc.onerror = () => { delete yukleniyor[id]; res(null); };
      document.head.appendChild(sc);
    });
    return yukleniyor[id];
  }
  const urlOnbellek = {};
  function resim(model, renk) {
    const A = (window.ARABA_MODELLER || {})[model]; if (!A) return "";
    const k = model + ":" + renk;
    if (!urlOnbellek[k]) urlOnbellek[k] = URL.createObjectURL(new Blob([A.thumb.replace("__BOYA__", RENKLER[renk].f || "<feOffset/>")], { type: "image/svg+xml" }));
    return urlOnbellek[k];
  }
  // Küçük resimler: ağır SVG bir kez 2x PNG'ye çevrilir, sonra hep bu bitmap kullanılır (kaydırma akıcı olur)
  const pngOnbellek = {}, BOS = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  function png(model, renk) {
    const k = model + ":" + renk;
    if (!pngOnbellek[k]) pngOnbellek[k] = new Promise((res) => {
      const u = resim(model, renk); if (!u) { delete pngOnbellek[k]; return res(""); }
      const im = new Image();
      im.onload = () => {
        const W = 320, H = Math.round(W * 230 / 340), c = document.createElement("canvas"); c.width = W; c.height = H;
        try { c.getContext("2d").drawImage(im, 0, 0, W, H); c.toBlob((b) => res(b ? URL.createObjectURL(b) : u), "image/png"); } catch (e) { res(u); }
      };
      im.onerror = () => res(u);
      im.src = u;
    });
    return pngOnbellek[k];
  }
  function img(model, renk) {
    const k = model + ":" + renk, hazir = pngOnbellek[k] && pngOnbellek[k].url;
    return `<img src="${hazir || BOS}" data-rs="${k}" alt="" decoding="async">`;
  }
  function pngDoldur(kap) {
    kap.querySelectorAll("img[data-rs]").forEach((im) => {
      const [m, r] = im.dataset.rs.split(":"), p = png(m, +r);
      p.then((u) => { p.url = u; if (u && im.isConnected) im.src = u; });
    });
  }
  function defs() {
    let d = document.getElementById("gr-defs");
    if (!d) { d = document.createElementNS("http://www.w3.org/2000/svg", "svg"); d.id = "gr-defs"; d.setAttribute("width", "0"); d.setAttribute("height", "0"); d.style.position = "absolute"; document.body.appendChild(d); }
    return d;
  }

  /* ---------------- sahne: bir arabanın çizimi ---------------- */
  let sahneNo = 0;
  function Sahne(kap, A, ops) {
    this.kap = kap; this.A = A; this.ops = ops || {};
    this.id = ++sahneNo; this.lay = {}; this.adim = 0; this.kapiAcik = false; this.kutu = null; this.dekor = new Set(); this.farAcik = false;
    const ic = (this.ic = document.createElement("div")); ic.className = "gr-ic";
    const ekle = (html, cls) => { const t = document.createElement("template"); t.innerHTML = html; const els = [...t.content.children]; const g = document.createElement("div"); g.className = "gr-g " + (cls || ""); els.forEach((e) => g.appendChild(e)); ic.appendChild(g); return g; };
    const D = window.ARABA_DEKOR || [];
    this.dek = {};
    D.filter((d) => d.arka).forEach((d) => (this.dek[d.ad] = ekle(d.svg, "gr-dek x")));
    ekle(A.floor, "gr-zemin");
    this.ghost = ekle(A.ghost, "gr-ghost");
    for (const [n, s] of A.L) {
      const g = ekle(s, "x");
      if (n === "gStand" || n === "gCar") g.classList.add("gr-golge");
      if (BOYALI.has(n)) [...g.children].forEach((e) => (e.style.filter = `url(#gr-boya-${this.id})`));
      g.dataset.ad = n;
      this.lay[n] = g;
    }
    D.filter((d) => !d.arka).forEach((d) => (this.dek[d.ad] = ekle(d.svg, "gr-dek x")));
    this.lay.glow = ekle(A.glow, "gr-glow x");
    this.isin = document.createElement("div"); this.isin.className = "gr-isin"; ic.appendChild(this.isin);
    this.kiv = document.createElement("div"); this.kiv.className = "gr-kiv"; ic.appendChild(this.kiv);
    kap.appendChild(ic);
    this.filtre = document.createElementNS("http://www.w3.org/2000/svg", "filter");
    this.filtre.id = `gr-boya-${this.id}`; this.filtre.setAttribute("color-interpolation-filters", "sRGB");
    defs().appendChild(this.filtre);
    this.renk(this.ops.renk || 0);
  }
  Sahne.prototype = {
    yoket() { this.ic.remove(); this.filtre.remove(); },
    renk(i) { this.filtre.innerHTML = RENKLER[i % RENKLER.length].f || "<feOffset/>"; },
    dekorAyarla(set) {
      this.dekor = set; this.kutu = null;
      for (const k in this.dek) this.dek[k].classList.toggle("x", !set.has(k));
    },
    gorunur(k) {
      const on = new Set();
      for (let i = 0; i < k; i++) { ADIMLAR[i].on.forEach((n) => on.add(n)); (ADIMLAR[i].off || []).forEach((n) => on.delete(n)); }
      return on;
    },
    ciz(k, yeni) {
      this.adim = k;
      const on = this.gorunur(k), sonraki = k < N && !this.ops.bitmis ? new Set(ADIMLAR[k].on) : new Set();
      for (const n in this.lay) {
        if (n === "glow" || /^door|O$/.test(n)) continue;
        const el = this.lay[n];
        el.classList.toggle("x", !on.has(n) && !sonraki.has(n));
        el.classList.toggle("bp", !on.has(n) && sonraki.has(n));
      }
      if (this.kapiAcik) this.kapiDurum(true);
      this.ghost.style.opacity = k >= 7 ? 0 : k >= 4 ? .35 : .6;
      if (yeni) yeni.forEach((n) => { const el = this.lay[n]; if (!el || el.classList.contains("x")) return; el.classList.remove("dus"); void el.offsetWidth; el.classList.add("dus"); });
    },
    // Ölçek: araba + zemin (+ açık dekor) kutusu alana sığar ve ortalanır. z/px/py: inceleme yakınlaştırması
    olcek(W, H, o) {
      o = o || {};
      if (!W || !H) return;
      const k = this.sinir(), z = o.z || 1;
      const s = Math.min((W - (o.pay ?? 24)) / k.w, (H - 8) / k.h, o.max || 1.35) * z;
      this.s = s;
      this.ic.style.setProperty("--s", s);
      this.ic.style.left = W / 2 + (175 - k.x) * s + (o.px || 0) + "px";
      this.ic.style.top = H / 2 + (125 - k.y) * s + (o.py || 0) + "px";
      this.ic.style.transform = `translate(-50%, -50%) scale(${s})${o.ayna ? " scaleX(-1)" : ""}`;
    },
    sinir() {
      if (this.kutu) return this.kutu;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      this.ic.querySelectorAll(":scope > .gr-g:not(.gr-golge):not(.gr-ghost):not(.gr-glow)").forEach((g) => {
        if (g.classList.contains("gr-dek") && g.classList.contains("x")) return;
        if (/^door|O$/.test(g.dataset.ad || "")) return;
        [...g.querySelectorAll(":scope > svg")].forEach((sv) => {
          if (/blur/.test(sv.getAttribute("style") || "")) return;
          [...sv.children].forEach((e) => { try { const b = e.getBBox(); if (!b.width) return; x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); } catch (er) {} });
        });
      });
      if (x0 > x1) return { x: 175, y: 125, w: 340, h: 215 };
      return (this.kutu = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 });
    },
    merkez(adlar) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      adlar.forEach((n) => {
        const el = this.lay[n]; if (!el || n === "gStand" || n === "gCar") return;
        el.querySelectorAll("svg > g").forEach((g) => { try { const b = g.getBBox(); if (!b.width) return; x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); } catch (e) {} });
      });
      return x0 > x1 ? { x: 160, y: 130 } : { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    },
    patlat(p, adet, ops) {
      ops = ops || {};
      for (let i = 0; i < adet; i++) {
        const e = document.createElement("i"), a = Math.random() * Math.PI * 2, r = (ops.r || 26) * (0.5 + Math.random());
        e.style.left = p.x + (Math.random() - .5) * (ops.yay || 10) + "px"; e.style.top = p.y + (Math.random() - .5) * (ops.yay || 10) + "px";
        e.style.setProperty("--x", Math.cos(a) * r + "px"); e.style.setProperty("--y", Math.sin(a) * r - (ops.yukari || 6) + "px");
        e.style.setProperty("--d", (ops.d || .6) + Math.random() * .4 + "s"); e.style.setProperty("--g", (ops.g || 0) + Math.random() * (ops.gy || .1) + "s");
        if (ops.renk) { const c = ops.renk[i % ops.renk.length]; e.style.background = c; e.style.boxShadow = `0 0 6px 1px ${c}`; }
        this.kiv.appendChild(e); setTimeout(() => e.remove(), ((ops.d || .6) + .5 + (ops.g || 0) + (ops.gy || .1)) * 1000);
      }
    },
    kaynak(ac) {
      this.kiv.querySelectorAll("i.sur").forEach((e) => e.remove());
      if (!ac || this.adim >= N) return;
      const p = this.merkez(ADIMLAR[this.adim].on);
      for (let i = 0; i < 7; i++) {
        const e = document.createElement("i"), a = -Math.PI / 2 + (Math.random() - .5) * 2.4, r = 10 + Math.random() * 16;
        e.className = "sur"; e.style.left = p.x + "px"; e.style.top = p.y + "px";
        e.style.setProperty("--x", Math.cos(a) * r + "px"); e.style.setProperty("--y", Math.sin(a) * r + 6 + "px");
        e.style.setProperty("--d", .45 + Math.random() * .4 + "s"); e.style.setProperty("--g", Math.random() * 1.2 + "s");
        this.kiv.appendChild(e);
      }
    },
    kapiDurum(acik) {
      const on = this.gorunur(this.adim);
      ["sideLoP", "sideHiP", "sideLoC", "sideHiC"].forEach((b) => {
        const var_ = on.has(b + "S");
        this.lay[b + "S"].classList.toggle("x", !var_ || acik);
        this.lay[b + "O"].classList.toggle("x", !var_ || !acik);
      });
    },
    kapiVar() { return this.adim >= 8; },
    kapi(ac) {
      return new Promise((res) => {
        if (!this.kapiVar() || this.kapiAcik === ac) return res();
        const X = this.adim >= 9 ? "C" : "P";
        if (ac) { this.kapiAcik = true; this.kapiDurum(true); }
        const sira = ac ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0];
        let i = 0;
        const t = setInterval(() => {
          for (let k = 0; k < 5; k++) this.lay["door" + X + k].classList.toggle("x", k !== sira[i]);
          i++;
          if (i >= sira.length) {
            clearInterval(t);
            if (!ac) setTimeout(() => { for (let k = 0; k < 5; k++) this.lay["door" + X + k].classList.add("x"); this.kapiAcik = false; this.kapiDurum(false); res(); }, 70);
            else res();
          }
        }, 55);
      });
    },
    far(acik) { this.lay.glow.classList.toggle("x", !acik); this.farAcik = acik; },
    farlar(kez) {
      let i = 0; const once = this.farAcik;
      const t = setInterval(() => { this.lay.glow.classList.toggle("x", i % 2 === 1); if (++i >= kez * 2) { clearInterval(t); this.far(!!once); } }, 180);
    },
  };

  /* ---------------- ortak durum ---------------- */
  let ctx = null;
  function S() { return ctx.state; }
  function hedef() { return Math.max(60, (S().dailyGoal || 120) * 5); }
  function toplam() { return S().sessions.reduce((a, x) => a + x.minutes, 0); }
  function bugun() { const t = ctx.today(); return S().sessions.filter((x) => x.date === t).reduce((a, x) => a + x.minutes, 0); }
  function G() {
    const s = S();
    if (!s.garaj) s.garaj = { off: Math.max(0, toplam() - bugun()), renk: 0, gor: -1, biten: [] };
    const g = s.garaj;
    g.model ||= "spor"; g.biten ||= []; g.biten.forEach((b) => (b.model ||= "spor"));
    return g;
  }
  /* ---------------- puan ---------------- */
  function P() {
    const s = S();
    s.puan ||= { harcanan: 0, alinan: [], sinirsiz: false, yedek: null };
    s.puan.alinan ||= [];
    return s.puan;
  }
  const kazanilan = () => Math.floor(toplam());                       // 1 dk çalışma = 1 puan
  const bakiye = () => (P().sinirsiz ? Infinity : Math.max(0, kazanilan() - P().harcanan));
  const alindi = (k) => P().alinan.includes(k);
  const modelAcik = (id) => !FIYAT.model[id] || alindi("m:" + id);
  const puanYaz = (n) => (n === Infinity ? "Sınırsız" : n.toLocaleString("tr-TR"));
  // İki dokunuşla satın alma: ilk dokunuş fiyatı gösterir, 5 sn içinde ikinci dokunuş alır
  let alOnay = null, alOnayT = 0;
  function al(k, fiyat, ad) {
    const p = P();
    if (alindi(k)) return true;
    if (!p.sinirsiz && bakiye() < fiyat) { alOnay = null; ctx.toast(`${ad}: ${puanYaz(fiyat - bakiye())} puan daha lazım`); return false; }
    if (!p.sinirsiz && (alOnay !== k || Date.now() - alOnayT > 5000)) {
      alOnay = k; alOnayT = Date.now();
      ctx.toast(`${ad} · ${puanYaz(fiyat)} puan. Almak için tekrar dokun`);
      return false;
    }
    alOnay = null;
    if (!p.sinirsiz) p.harcanan += fiyat;
    p.alinan.push(k); ctx.persist(); titre([15, 40, 15]);
    ctx.toast(`${ad} alındı`);
    if (sahne) { sahne.dekorAyarla(dekorSet()); anaOlcek(); havaAyarla(); }
    return true;
  }
  // Kodlar: PATIPARTI sınırsız puan açar; SIFIRLA, PATIPARTI'den önceki puana ve alınanlara döner
  function kod(v) {
    const p = P(), k = String(v || "").trim().toLocaleUpperCase("tr-TR").replace(/İ/g, "I").replace(/\s+/g, "");
    if (k === "PATIPARTI") {
      if (p.sinirsiz) return "Sınırsız puan zaten açık";
      p.yedek = { harcanan: p.harcanan, alinan: [...p.alinan] };
      p.sinirsiz = true; ctx.persist(); garajCiz();
      return "Sınırsız puan açıldı";
    }
    if (k === "SIFIRLA") {
      if (!p.sinirsiz) return "Zaten normal puandasın";
      const y = p.yedek || { harcanan: p.harcanan, alinan: p.alinan };
      p.harcanan = y.harcanan; p.alinan = [...y.alinan]; p.sinirsiz = false; p.yedek = null;
      const g = G();
      if (!renkAcik(g.renk)) { g.renk = 0; if (sahne) sahne.renk(0); }
      if (g.sonraki) { if (g.sonraki.model && !modelAcik(g.sonraki.model)) delete g.sonraki.model; if (g.sonraki.renk != null && !renkAcik(g.sonraki.renk)) delete g.sonraki.renk; }
      if (!modelAcik(g.model) && durum().adim === 0) g.model = "spor";
      ctx.persist();
      if (sahne) { sahne.dekorAyarla(dekorSet()); anaOlcek(); havaAyarla(); }
      if (etiket) etiketCiz(Math.min(adim, N), aktifDk());
      garajCiz();
      return `Puanın eski haline döndü: ${puanYaz(bakiye())}`;
    }
    return null;
  }

  // En uzun seri (art arda çalışılan gün): boya ve dekor kilitleri buna bağlı
  let seriOnbellek = { n: -1, v: 0, s: null };
  function enSeri() {
    const ses = S().sessions;
    if (seriOnbellek.n === ses.length && seriOnbellek.s === S()) return seriOnbellek.v;
    const gunler = [...new Set(ses.map((x) => x.date))].sort();
    let en = 0, cur = 0, onceki = null;
    for (const d of gunler) {
      const t = new Date(d + "T12:00").getTime();
      cur = onceki !== null && Math.round((t - onceki) / 864e5) === 1 ? cur + 1 : 1;
      en = Math.max(en, cur); onceki = t;
    }
    const g = G(); g.enSeri = Math.max(g.enSeri || 0, en);
    seriOnbellek = { n: ses.length, v: g.enSeri, s: S() };
    return g.enSeri;
  }
  const renkAcik = (i) => enSeri() >= RENKLER[i].seri || alindi("r:" + i);
  function dekorSet() { const s = enSeri(); return new Set((window.ARABA_DEKOR || []).filter((d) => s >= d.gun || alindi("d:" + d.ad)).map((d) => d.ad)); }
  // Hangi dersle kuruldu: oturumlar zamana göre sıralanır, her adımın dakika aralığında en çok çalışılan ders
  function adimDersleri(bas) {
    if (bas == null) return [];
    const H = hedef(), adimDk = H / N, ses = [...S().sessions].sort((a, b) => (a.at || 0) - (b.at || 0));
    const per = Array.from({ length: N }, () => ({}));
    let t = 0;
    for (const x of ses) {
      const a = t, b = t + x.minutes; t = b;
      for (let i = 0; i < N; i++) {
        const s0 = bas + i * adimDk, s1 = s0 + adimDk, o = Math.min(b, s1) - Math.max(a, s0);
        if (o > 0) per[i][x.courseId || ""] = (per[i][x.courseId || ""] || 0) + o;
      }
    }
    return per.map((m) => { const e = Object.entries(m).sort((p, q) => q[1] - p[1])[0]; if (!e) return null; const c = (S().courses || []).find((k) => k.id === e[0]); return c ? c.name : "Genel çalışma"; });
  }

  /* ---------------- ana ekran ---------------- */
  let kok = null, sahne = null, etiket = null;
  let adim = 0, odakta = false, mesgul = false, bekleyen = null, cizilen = -1, sahneModel = null;
  const son = { m: 0, r: false };

  function anaOlcek() { if (sahne) sahne.olcek(kok.clientWidth, kok.clientHeight - 44); }
  async function sahneKur() {
    const g = G();
    let A = await modelYukle(g.model);
    if (!A) { g.model = "spor"; A = await modelYukle("spor"); }
    if (!A) return;
    if (sahne) sahne.yoket();
    sahneModel = g.model;
    sahne = new Sahne(kok, A, { renk: g.renk });
    kok.insertBefore(sahne.ic, etiket);
    sahne.dekorAyarla(dekorSet());
    cizilen = -1; anaOlcek(); havaAyarla();
    guncelle(son.m, son.r);
  }

  // Saate göre ışık
  function vakit() { const h = new Date().getHours(); return h >= 6 && h < 11 ? "sabah" : h >= 11 && h < 17 ? "gun" : h >= 17 && h < 20 ? "aksam" : "gece"; }
  function havaAyarla() {
    if (!kok) return;
    const v = kok.dataset.sabit || vakit();
    kok.dataset.vakit = v;
    if (sahne) {
      sahne.isin.classList.toggle("on", sahne.dekor.has("lamba") && (v === "aksam" || v === "gece"));
      if (adim >= N && !mesgul) sahne.far(v === "gece" || v === "aksam");
    }
  }

  function etiketCiz(k, m) {
    const H = hedef(), adimDk = H / N;
    const bar = ADIMLAR.map((_, i) => i < k ? '<i class="ok"></i>' : i === k ? `<i style="--w:${Math.max(0, Math.min(100, ((m - i * adimDk) / adimDk) * 100)).toFixed(1)}%"></i>` : "<i></i>").join("");
    let h;
    if (k >= N) h = `<div class="gr-et-ust"><b>Araban hazır!</b><span>Garaj butonuyla gönder</span></div><div class="gr-bar">${bar}</div>`;
    else {
      const ust = k === 0 ? `<b>Yeni ${modelAd(G().model).toLowerCase()} · ${RENKLER[G().renk].ad}</b>` : `<b>${ADIMLAR[k - 1].bitti}</b>`;
      h = `<div class="gr-et-ust">${ust}<span>${ADIMLAR[k].ad} · ${dk((k + 1) * adimDk - m)}</span></div><div class="gr-bar">${bar}</div>`;
    }
    if (etiket._h !== h) { etiket._h = h; etiket.innerHTML = h; }
  }

  function aktifDk() { return Math.max(0, toplam() + Math.max(0, son.m - bugun()) - G().off); }

  function guncelle(bugunCanli, calisiyor) {
    if (!ctx) return;
    son.m = bugunCanli; son.r = calisiyor;
    if (!sahne || sahneModel !== G().model) { if (!guncelle.kuruluyor) { guncelle.kuruluyor = true; sahneKur().finally(() => (guncelle.kuruluyor = false)); } return; }
    const g = G();
    const m = aktifDk();
    const k = Math.min(N, Math.floor(m / (hedef() / N)));
    const gorunuyor = document.visibilityState === "visible" && kok.offsetParent !== null;
    if (g.gor < 0 || k < g.gor) { g.gor = k; ctx.persist(); }
    let kaynakGerek = calisiyor !== odakta;
    odakta = calisiyor; kok.classList.toggle("odak", odakta);
    if (k > g.gor && !mesgul) {
      if (gorunuyor) {
        const once = g.gor; g.gor = k; ctx.persist(); bekleyen = null;
        mesgul = true; sahne.kaynak(false);
        (async () => {
          for (let i = once; i < k; i++) {
            adim = i + 1; sahne.ciz(adim, ADIMLAR[i].on); cizilen = adim;
            await bekle(380);
            sahne.patlat(sahne.merkez(ADIMLAR[i].on), 12, { r: 30 });
            titre(18);
            await bekle(380);
          }
          mesgul = false;
          ctx.toast(ADIMLAR[k - 1].bitti);
          if (k >= N) kutla();
          sahne.kaynak(odakta);
        })();
      } else bekleyen = true;
    }
    if (!mesgul && g.gor !== cizilen) { adim = g.gor; sahne.ciz(adim); cizilen = adim; kaynakGerek = true; havaAyarla(); }
    if (kaynakGerek && !mesgul) sahne.kaynak(odakta && gorunuyor);
    etiketCiz(Math.min(adim, N), m);
    if (ctx.onDurum) { const d = durum(); const a = JSON.stringify(d); if (a !== guncelle._d) { guncelle._d = a; ctx.onDurum(d); } }
  }

  async function kutla() {
    mesgul = true;
    await bekle(500);
    sahne.farlar(3);
    sahne.patlat(sahne.merkez(["bodyHiC"]), 26, { r: 70, d: .9, gy: .4, yay: 60, renk: ["#FFD98A", "#8FB0FF", "#FF8FA3", "#9BE8B0", "#fff"] });
    titre([20, 60, 30]);
    await sahne.kapi(true); await bekle(1200); await sahne.kapi(false);
    mesgul = false; havaAyarla();
  }

  async function gonder() {
    const g = G();
    if (adim < N || mesgul) return;
    mesgul = true;
    sahne.far(true);
    sahne.ic.classList.add("git");
    await bekle(1100);
    g.biten.unshift({ model: g.model, renk: g.renk, t: Date.now(), bas: g.off });
    g.off += hedef(); g.gor = 0;
    const sn = g.sonraki || {};
    g.model = sn.model || g.model;
    g.renk = sn.renk != null && renkAcik(sn.renk) ? sn.renk : g.renk;
    g.sonraki = null;
    ctx.persist();
    mesgul = false; adim = 0; cizilen = -1;
    await sahneKur();
    sahne.ic.classList.add("gel"); setTimeout(() => sahne && sahne.ic.classList.remove("gel"), 750);
    ctx.toast(`Garaja eklendi · yeni ${modelAd(g.model).toLowerCase()} başladı`);
    garajCiz();
  }

  function durum() {
    const g = G(), H = hedef(), m = aktifDk(), k = Math.min(adim, N);
    return { adim: k, n: N, hazir: k >= N, sayi: g.biten.length, model: g.model, renk: RENKLER[g.renk].ad, sonraki: k < N ? ADIMLAR[k].ad : "", kalan: k < N ? dk((k + 1) * H / N - m) : "", yuzde: Math.min(100, Math.round(m / H * 100)) };
  }

  /* ---------------- inceleme ekranı ---------------- */
  // kaynak: { tur: "aktif" } ya da { tur: "biten", i }
  async function incele(kaynak) {
    const g = G();
    const kayit = kaynak.tur === "aktif" ? null : g.biten[kaynak.i];
    const model = kayit ? kayit.model : g.model;
    const A = await modelYukle(model); if (!A) return;
    const k = kayit ? N : Math.min(adim, N);
    const v = (kok && kok.dataset.sabit) || vakit();
    const el = document.createElement("div"); el.className = "gr-inc"; el.dataset.vakit = v;
    const renkI = () => (kayit ? kayit.renk : g.renk);
    el.innerHTML = `
      <div class="gr-inc-ust">
        <button class="gr-inc-geri" type="button" aria-label="Kapat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div class="gr-inc-bas"><b></b><small></small></div>
      </div>
      <div class="gr-inc-sahne"></div>
      <div class="gr-inc-alt">
        <div class="gr-inc-dug">
          <button type="button" data-k="kapi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20V5l9-2v18H5zM14 4h4v16h-4"/><circle cx="11" cy="12" r=".8" fill="currentColor"/></svg>Kapı</button>
          <button type="button" data-k="far"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M10 6c-4 0-6 3-6 6s2 6 6 6c2 0 3-2 3-6s-1-6-3-6zM16 8h5M16 12h5M16 16h5"/></svg>Farlar</button>
        </div>
        <div class="gr-inc-lb">Boya</div>
        <div class="gr-inc-renk gr-renkler"></div>
        <div class="gr-inc-liste"></div>
      </div>`;
    (ctx.kap && ctx.kap()) ? ctx.kap().appendChild(el) : document.body.appendChild(el);
    const sh = el.querySelector(".gr-inc-sahne");
    const sc = new Sahne(sh, A, { renk: renkI(), bitmis: true });
    sc.dekorAyarla(new Set()); // incelemede yalnızca araba, her zaman bitmiş hali
    sc.ciz(N);
    if (v === "gece" || v === "aksam") { sc.far(true); el.querySelector('[data-k="far"]').classList.add("on"); }
    const gor = { z: 1, px: 0, py: 0, ayna: false };
    const olc = () => sc.olcek(sh.clientWidth, sh.clientHeight, { ...gor, pay: 10, max: 2 });
    requestAnimationFrame(() => { el.classList.add("acik"); olc(); });
    const bas = () => {
      el.querySelector(".gr-inc-bas b").textContent = `${modelAd(model)} · ${RENKLER[renkI()].ad}`;
      el.querySelector(".gr-inc-bas small").textContent = kayit
        ? `Garajda · ${new Date(kayit.t).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}`
        : k >= N ? "Hazır · garaja gönderebilirsin" : `%${durum().yuzde} · Adım ${k + 1}/${N}: ${ADIMLAR[k].ad}`;
    };
    bas();
    const renkCiz = () => { el.querySelector(".gr-inc-renk").innerHTML = boyalar(renkI()); };
    renkCiz();
    const dersler = adimDersleri(kayit ? kayit.bas : g.off);
    const liste = () => {
      const adimDk = hedef() / N;
      el.querySelector(".gr-inc-liste").innerHTML = `<div class="gr-inc-lb">Parçalar</div>` + ADIMLAR.map((a, i) => {
        const tamam = i < k, simdi = i === k && !kayit;
        const ders = tamam ? dersler[i] : null;
        return `<div class="gr-par ${tamam ? "ok" : simdi ? "simdi" : ""}"><i>${tamam ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : i + 1}</i>
          <span><b>${a.ad}</b><small>${tamam ? (ders ? `${ders} ile kuruldu` : "Takıldı") : simdi ? `Şu an kuruluyor · ${dk((i + 1) * adimDk - aktifDk())} kaldı` : `${dk(adimDk)} çalışma`}</small></span></div>`;
      }).join("");
    };
    liste();
    let mes = false;
    el.addEventListener("click", async (e) => {
      if (e.target.closest(".gr-inc-geri")) return kapat();
      const sw = e.target.closest("[data-r]");
      if (sw) {
        const i = +sw.dataset.r;
        if (!renkAcik(i) && !al("r:" + i, FIYAT.renk[i], RENKLER[i].ad + " boya")) return renkCiz();
        if (kayit) kayit.renk = i; else { g.renk = i; sahne && sahne.renk(i); }
        ctx.persist(); sc.renk(i); renkCiz(); bas(); if (etiket) etiketCiz(Math.min(adim, N), aktifDk()); garajCiz();
        sc.patlat(sc.merkez(["bodyHiC"]), 12, { r: 40, renk: [RENKLER[i].c.startsWith("#") ? RENKLER[i].c : "#F3DC8A", "#fff"] });
        return;
      }
      const b = e.target.closest("[data-k]"); if (!b || mes) return;
      mes = true;
      if (b.dataset.k === "kapi") {
        if (!sc.kapiVar()) ctx.toast("Kapılar henüz takılmadı");
        else { await sc.kapi(!sc.kapiAcik); b.classList.toggle("on", sc.kapiAcik); }
      } else if (b.dataset.k === "far") {
        sc.far(!sc.farAcik); b.classList.toggle("on", sc.farAcik);
      }
      mes = false;
    });
    let sonDok = 0, surukle = null;
    sh.addEventListener("pointerdown", (e) => {
      const t = Date.now(), r = sh.getBoundingClientRect();
      if (t - sonDok < 300) {
        if (gor.z > 1) Object.assign(gor, { z: 1, px: 0, py: 0 });
        else { gor.z = 1.9; gor.px = (r.width / 2 - (e.clientX - r.left)) * .9; gor.py = (r.height / 2 - (e.clientY - r.top)) * .9; }
        sh.classList.add("yumusak"); olc(); setTimeout(() => sh.classList.remove("yumusak"), 320);
        sonDok = 0; return;
      }
      sonDok = t;
      if (gor.z > 1) { surukle = { x: e.clientX, y: e.clientY, px: gor.px, py: gor.py }; try { sh.setPointerCapture(e.pointerId); } catch (er) {} }
    });
    sh.addEventListener("pointermove", (e) => { if (!surukle) return; gor.px = surukle.px + e.clientX - surukle.x; gor.py = surukle.py + e.clientY - surukle.y; olc(); });
    sh.addEventListener("pointerup", () => (surukle = null));
    window.addEventListener("resize", olc);
    function kapat() {
      el.classList.remove("acik");
      window.removeEventListener("resize", olc);
      setTimeout(() => { sc.yoket(); el.remove(); }, 260);
    }
  }

  /* ---------------- garaj penceresi ---------------- */
  const yildizSvg = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.8l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>';
  const kilitSvg = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V8a5 5 0 0 1 10 0v2h1v11H6V10h1zm2 0h6V8a3 3 0 0 0-6 0v2z"/></svg>';
  // Boya seçici (garaj ve inceleme ortak): köşeli kare boya kutuları, altında adı ya da kilit günü
  const tikSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function boyalar(sec) {
    return RENKLER.map((r, i) => {
      const acik = renkAcik(i), on = i === sec;
      const f = FIYAT.renk[i], onay = alOnay === "r:" + i;
      return `<button type="button" class="gr-sw ${on ? "on" : ""} ${acik ? "" : "kilit"} ${onay ? "onay" : ""}" data-r="${i}" aria-label="${r.ad}${acik ? "" : ` · ${r.seri} gün seri ya da ${f} puan`}" style="--c:${r.c}"><i>${acik ? (on ? tikSvg : "") : kilitSvg}</i><small>${acik ? r.ad : onay ? "Onayla" : puanYaz(f) + " p"}</small></button>`;
    }).join("");
  }
  function garajCiz(zorla) {
    const kap = document.getElementById("garaj-icerik"); if (!kap || !ctx) return;
    const pen = document.getElementById("garaj-modal");
    if (zorla !== true && pen && !pen.classList.contains("open")) return;
    const g = G(), d = durum(), seri = enSeri(), dek = window.ARABA_DEKOR || [];
    const say = document.getElementById("garaj-say"); if (say) say.textContent = g.biten.length ? `${g.biten.length} araba` : "";
    const yeniModel = d.adim === 0; // hiç parça yoksa model bu arabaya uygulanır
    const secili = yeniModel ? g.model : (g.sonraki && g.sonraki.model) || g.model;
    MODELLER.forEach((m) => { if (!(window.ARABA_MODELLER || {})[m.id]) modelYukle(m.id).then((A) => A && garajCiz()); });
    const bk = bakiye(), sin = P().sinirsiz;
    const html = `
      <div class="gr-puan ${sin ? "sinirsiz" : ""}"><i>${yildizSvg}</i><span><b>${puanYaz(bk)}</b><small>${sin ? "PATIPARTI açık · harcadıkça azalmaz" : "puan · 1 dk çalışma = 1 puan"}</small></span></div>
      <button class="gr-simdi ${d.hazir ? "hazir" : ""}" type="button" data-incele="aktif">
        ${img(g.model, g.renk)}
        <span><b>${d.hazir ? "Araban hazır!" : `${modelAd(g.model)} · %${d.yuzde}`}</b>
        <small>${d.hazir ? "Göndermek için garaj butonuna dokun" : `Adım ${d.adim + 1}/${N}: ${d.sonraki} · ${d.kalan} kaldı`}</small><em>İncele ›</em></span>
      </button>
      <div class="gr-lb">${yeniModel ? "Model" : "Sıradaki araba"}<small>${yeniModel ? "Henüz parça takılmadı" : "Bu araba bitince başlar"}</small></div>
      <div class="gr-modeller">${MODELLER.map((m) => {
        const A = (window.ARABA_MODELLER || {})[m.id];
        const acik = modelAcik(m.id), onay = alOnay === "m:" + m.id;
        return `<button type="button" class="gr-mod ${m.id === secili ? "on" : ""} ${A ? "" : "yok"} ${acik ? "" : "kilit"} ${onay ? "onay" : ""}" data-model="${m.id}">${A ? img(m.id, g.renk) : '<span class="gr-yuk"></span>'}<b>${m.ad}</b>${acik ? "" : `<em>${kilitSvg}${onay ? "Onayla" : puanYaz(FIYAT.model[m.id]) + " p"}</em>`}</button>`;
      }).join("")}</div>
      <div class="gr-lb">Boya<small>En uzun serin: ${seri} gün</small></div>
      <div class="gr-renkler">${boyalar(g.renk)}</div>
      <div class="gr-lb">Garaj dekoru<small>Seriyle açılır ya da puanla alınır</small></div>
      <div class="gr-dekor">${dek.map((x) => {
        const ok = dekorSet().has(x.ad), onay = alOnay === "d:" + x.ad;
        return `<button type="button" data-dekor="${x.ad}" class="${ok ? "ok" : ""} ${onay ? "onay" : ""}">${ok ? "✓" : kilitSvg} ${DEKOR_AD[x.ad] || x.ad}<small>${ok ? "" : onay ? "Onayla" : `${x.gun} gün · ${puanYaz(FIYAT.dekor[x.ad])} p`}</small></button>`;
      }).join("")}</div>
      <div class="gr-lb">Raf<small>${g.biten.length ? "Dokun: incele" : ""}</small></div>
      <div class="gr-raf">${g.biten.length ? g.biten.map((b, i) => `<button type="button" data-incele="${i}">${img(b.model, b.renk)}<b>${RENKLER[b.renk].ad}</b><small>${modelAd(b.model)} · ${new Date(b.t).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })}</small></button>`).join("")
        : `<div class="bos">Bitirdiğin arabalar burada sergilenir. İlk araban ${dk(Math.max(0, hedef() - aktifDk()))} çalışma sonra hazır.</div>`}</div>`;
    if (kap._h === html) return;
    kap._h = html; kap.innerHTML = html; pngDoldur(kap);
  }
  function garajTik(e) {
    const g = G();
    const inc = e.target.closest("[data-incele]");
    if (inc) return incele(inc.dataset.incele === "aktif" ? { tur: "aktif" } : { tur: "biten", i: +inc.dataset.incele });
    const md = e.target.closest("[data-model]");
    if (md) {
      if (md.classList.contains("yok")) return ctx.toast("Bu model henüz hazır değil");
      if (!modelAcik(md.dataset.model) && !al("m:" + md.dataset.model, FIYAT.model[md.dataset.model], modelAd(md.dataset.model))) return garajCiz();
      if (durum().adim === 0) { g.model = md.dataset.model; g.sonraki = null; ctx.persist(); sahneKur(); }
      else { g.sonraki = { ...(g.sonraki || {}), model: md.dataset.model }; ctx.persist(); ctx.toast(`Sıradaki araba: ${modelAd(md.dataset.model)}`); }
      return garajCiz();
    }
    const dk_ = e.target.closest("[data-dekor]");
    if (dk_) { const a = dk_.dataset.dekor; if (!dekorSet().has(a)) al("d:" + a, FIYAT.dekor[a], DEKOR_AD[a] || a); return garajCiz(); }
    const sw = e.target.closest("[data-r]");
    if (sw) {
      const i = +sw.dataset.r;
      if (!renkAcik(i) && !al("r:" + i, FIYAT.renk[i], RENKLER[i].ad + " boya")) return garajCiz();
      g.renk = i; ctx.persist(); if (sahne) sahne.renk(i); etiketCiz(Math.min(adim, N), aktifDk()); garajCiz();
    }
  }

  /* ---------------- stil ---------------- */
  const css = `
  .gr { position: relative; height: 100%; touch-action: manipulation; -webkit-tap-highlight-color: transparent; cursor: pointer; }
  .gr::before { content: ""; position: absolute; left: 50%; top: 46%; width: 330px; height: 220px; transform: translate(-50%, -50%); border-radius: 50%;
    background: radial-gradient(closest-side, var(--gr-isik), transparent); pointer-events: none; transition: background 1s; }
  [data-vakit="sabah"] { --gr-isik: rgba(255, 186, 140, .2); }
  [data-vakit="gun"] { --gr-isik: rgba(150, 180, 255, .17); }
  [data-vakit="aksam"] { --gr-isik: rgba(255, 128, 104, .22); }
  [data-vakit="gece"] { --gr-isik: rgba(88, 96, 255, .15); }
  [data-vakit="gece"] .gr-ic > .gr-g:not(.gr-glow) { filter: brightness(.8) saturate(.9); }
  [data-vakit="aksam"] .gr-ic > .gr-g:not(.gr-glow) { filter: sepia(.12) saturate(1.05); }
  .gr-yildiz { position: absolute; inset: 0 0 45% 0; pointer-events: none; opacity: 0; transition: opacity 1s; }
  [data-vakit="gece"] > .gr-yildiz { opacity: 1; }
  .gr-yildiz i { position: absolute; width: 2px; height: 2px; border-radius: 50%; background: #fff; animation: gr-pirilti 3s ease-in-out infinite; }
  :root[data-theme="light"] .gr-yildiz i { background: #8a8fb8; }
  @keyframes gr-pirilti { 50% { opacity: .15; } }
  .gr-ic { position: absolute; left: 50%; top: 44%; width: 350px; height: 250px; }
  .gr-ic > .gr-g { position: absolute; inset: 0; transition: opacity .5s ease; }
  .gr-ic > .gr-g > svg { overflow: visible; }
  .gr-ic .x { opacity: 0; pointer-events: none; }
  .gr-zemin .pt { fill: var(--gr-zemin); } .gr-zemin .ps { fill: var(--gr-yan); }
  .gr-zemin .pg { fill: none; stroke: var(--gr-cizgi); stroke-width: .5; }
  .gr-zemin .pr { fill: none; stroke: var(--gr-kenar); stroke-width: .8; } .gr-zemin .pr2 { fill: none; stroke: var(--gr-cizgi); stroke-width: .6; stroke-dasharray: 2 3; }
  .gr-ghost { color: var(--gr-bp); transition: opacity .8s ease; }
  .gr-ic .bp { opacity: 1; animation: gr-nefes 2.4s ease-in-out infinite; }
  .gr-ic .bp * { fill: none !important; stroke: var(--gr-bp) !important; stroke-width: .45 !important; stroke-opacity: .55 !important; stroke-dasharray: 2.4 1.6; filter: none !important; }
  .gr-ic .bp.gr-golge { display: none; }
  @keyframes gr-nefes { 50% { opacity: .45; } }
  .gr.odak .gr-ic .bp { animation-duration: 1.1s; }
  .gr-ic .dus { animation: gr-dus .62s cubic-bezier(.3,1.5,.55,1) both; }
  @keyframes gr-dus { 0% { transform: translateY(-34px); opacity: 0; } 55% { opacity: 1; } 100% { transform: none; opacity: 1; } }
  .gr-ic.git { animation: gr-git 1.1s cubic-bezier(.55,0,.8,.4) forwards; }
  @keyframes gr-git { 15% { transform: translate(-50%, -50%) scale(var(--s)) translate(-6px, 4px); } 100% { transform: translate(-50%, -50%) scale(var(--s)) translate(330px, -190px); opacity: 0; } }
  .gr-ic.gel { animation: gr-gel .7s ease both; }
  @keyframes gr-gel { from { opacity: 0; transform: translate(-50%, -50%) scale(var(--s)) translateY(12px); } }
  .gr-glow { transition: opacity .25s ease; }
  .gr-isin { position: absolute; left: 110px; top: 55px; width: 250px; height: 200px; border-radius: 50%; pointer-events: none; opacity: 0; transition: opacity 1s;
    background: radial-gradient(closest-side at 62% 62%, rgba(255, 226, 150, .32), rgba(255, 226, 150, .08) 60%, transparent); mix-blend-mode: screen; }
  .gr-isin.on { opacity: 1; animation: gr-titrek 6s ease-in-out infinite; }
  @keyframes gr-titrek { 40% { opacity: .9; } 42% { opacity: .65; } 45% { opacity: .95; } }
  .gr-kiv { position: absolute; left: 0; top: 0; width: 0; height: 0; pointer-events: none; }
  .gr-kiv i { position: absolute; width: 3px; height: 3px; margin: -1.5px; border-radius: 50%; background: #FFD98A; box-shadow: 0 0 6px 1px #FFB347; opacity: 0;
    animation: gr-kv var(--d, .7s) ease-out var(--g, 0s) both; }
  .gr-kiv i.sur { animation-iteration-count: infinite; }
  @keyframes gr-kv { 0% { opacity: 1; transform: translate(0, 0) scale(1); } 100% { opacity: 0; transform: translate(var(--x), var(--y)) scale(.4); } }
  .gr-et { position: absolute; left: 22px; right: 22px; bottom: 6px; display: flex; flex-direction: column; gap: 7px; pointer-events: none; }
  .gr-et-ust { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; font-size: 12.5px; line-height: 1.25; }
  .gr-et-ust b { font-weight: 600; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .gr-et-ust span { color: var(--muted); white-space: nowrap; font-size: 11.5px; }
  .gr-bar { display: grid; grid-template-columns: repeat(${N}, 1fr); gap: 3px; }
  .gr-bar i { height: 4px; border-radius: 2px; background: rgba(var(--on), .1); overflow: hidden; position: relative; }
  .gr-bar i::after { content: ""; position: absolute; inset: 0; width: var(--w, 0%); background: var(--gr-bp); border-radius: 2px; transition: width .6s ease; }
  .gr-bar i.ok::after { width: 100%; background: var(--accent); }
  :root { --gr-bp: #8FB0FF; --gr-isik: rgba(123, 123, 255, .16); --gr-zemin: rgba(167, 182, 242, .06); --gr-yan: rgba(167, 182, 242, .1);
    --gr-cizgi: rgba(167, 182, 242, .12); --gr-kenar: rgba(167, 182, 242, .28); }
  :root[data-theme="light"] { --gr-bp: #5468D4; --gr-zemin: rgba(38, 36, 60, .045); --gr-yan: rgba(38, 36, 60, .09);
    --gr-cizgi: rgba(38, 36, 60, .09); --gr-kenar: rgba(38, 36, 60, .2); }
  @media (prefers-reduced-motion: reduce) { .gr-ic .bp, .gr-kiv i, .gr-yildiz i, .gr-isin.on { animation: none !important; } }

  /* inceleme */
  .gr-inc { position: absolute; inset: 0; z-index: 230; display: flex; flex-direction: column; overflow: hidden;
    background: radial-gradient(120% 60% at 50% 28%, rgba(var(--on), .08), transparent 70%), linear-gradient(var(--bg-a, #0F1534), var(--bg-b, #070A1C));
    opacity: 0; transform: translateY(18px) scale(.98); transition: opacity .25s ease, transform .3s cubic-bezier(.2,.9,.3,1); }
  .gr-inc.acik { opacity: 1; transform: none; }
  :root[data-theme="light"] .gr-inc { background: linear-gradient(#F5F4FA, #E8E7F1); }
  .gr-inc-ust { display: flex; align-items: center; gap: 12px; padding: calc(54px + env(safe-area-inset-top)) 18px 4px; }
  .gr-inc-geri { width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; background: rgba(var(--on), .08); color: var(--text); flex-shrink: 0; padding: 0; }
  .gr-inc-geri svg { width: 20px; height: 20px; }
  .gr-inc-bas { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .gr-inc-bas b { font-size: 17px; font-weight: 700; color: var(--text); }
  .gr-inc-bas small { font-size: 12.5px; color: var(--muted); }
  .gr-inc-sahne { position: relative; flex: 0 0 40%; overflow: hidden; touch-action: none; cursor: grab; }
  .gr-inc-sahne::before { content: ""; position: absolute; left: 50%; top: 50%; width: 92%; height: 78%; transform: translate(-50%, -50%); border-radius: 50%; background: radial-gradient(closest-side, var(--gr-isik), transparent); pointer-events: none; }
  .gr-inc-sahne .gr-ic { transition: opacity .2s ease; }
  .gr-inc-sahne.yumusak .gr-ic { transition: left .3s ease, top .3s ease, transform .3s ease; }
  .gr-inc-sahne.donuyor .gr-ic { opacity: 0; }
  .gr-inc-alt { flex: 1; overflow: auto; scrollbar-width: none; overscroll-behavior: contain; padding: 6px 18px calc(28px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 12px; }
  .gr-inc-dug { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
  .gr-inc-dug button { display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 10px 4px; border-radius: 18px; background: rgba(var(--on), .06); color: var(--text); font: 600 12px/1 inherit; font-family: inherit; }
  .gr-inc-dug button svg { width: 22px; height: 22px; }
  .gr-inc-dug button.on { background: var(--accent); color: #fff; }
  .gr-inc-dug button:active { transform: scale(.96); }
  /* Boya: 5 sütunlu köşeli kutular; seçili olan çerçeveli ve tikli, kilitli olan sönük ve kilitli */
  .gr-renkler { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
  .gr-sw { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 7px 2px 8px; border-radius: 14px;
    background: rgba(var(--on), .04); color: var(--muted); font-family: inherit; transition: background .2s, box-shadow .2s, transform .15s; }
  .gr-sw:active { transform: scale(.94); }
  .gr-sw i { position: relative; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 11px; background: var(--c); color: #fff;
    box-shadow: inset 0 -5px 9px rgba(0, 0, 0, .3), inset 0 2px 3px rgba(255, 255, 255, .35), 0 5px 12px -5px rgba(0, 0, 0, .6); }
  .gr-sw i::before { content: ""; position: absolute; left: 5px; right: 12px; top: 4px; height: 7px; border-radius: 5px; background: linear-gradient(rgba(255, 255, 255, .5), transparent); pointer-events: none; }
  .gr-sw i svg { position: relative; width: 15px; height: 15px; filter: drop-shadow(0 1px 1px rgba(0, 0, 0, .45)); }
  .gr-sw small { font-size: 9.5px; font-weight: 600; line-height: 1.15; text-align: center; letter-spacing: -.01em; max-width: 100%; overflow-wrap: anywhere; }
  .gr-sw.on { background: rgba(var(--on), .1); color: var(--text); box-shadow: inset 0 0 0 1.5px var(--bar-pill, #fff); }
  .gr-sw.kilit i { background: rgba(var(--on), .1); box-shadow: inset 0 0 0 1px rgba(var(--on), .12); }
  .gr-sw.kilit i::before { background: var(--c); inset: auto 0 0 0; height: 4px; border-radius: 0 0 11px 11px; opacity: .8; left: 0; right: 0; }
  .gr-sw.kilit i svg { width: 13px; height: 13px; color: var(--muted); filter: none; }
  .gr-sw.kilit small { opacity: .75; }
  .gr-inc-lb, .gr-lb { font-size: 12px; font-weight: 600; color: var(--muted); letter-spacing: .02em; display: flex; justify-content: space-between; align-items: baseline; margin-bottom: -4px; }
  .gr-lb small { font-weight: 500; font-size: 11.5px; opacity: .8; }
  .gr-inc-liste { display: flex; flex-direction: column; gap: 6px; }
  .gr-inc-liste .gr-inc-lb { margin: 4px 0 2px; }
  .gr-par { display: flex; align-items: center; gap: 12px; padding: 9px 12px; border-radius: 16px; background: rgba(var(--on), .04); }
  .gr-par i { width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0; display: grid; place-items: center; font-weight: 600; font-size: 12px; font-style: normal; color: var(--muted); background: rgba(var(--on), .07); }
  .gr-par i svg { width: 15px; height: 15px; }
  .gr-par.ok i { background: var(--accent); color: #fff; }
  .gr-par.simdi { box-shadow: inset 0 0 0 1.5px var(--gr-bp); }
  .gr-par.simdi i { color: var(--gr-bp); background: transparent; box-shadow: inset 0 0 0 1.5px var(--gr-bp); }
  .gr-par span { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .gr-par b { font-size: 13.5px; font-weight: 600; color: var(--text); }
  .gr-par small { font-size: 11.5px; color: var(--muted); }
  .gr-par:not(.ok):not(.simdi) b { color: var(--muted); }

  .gr-inc-alt::-webkit-scrollbar, .garaj-sheet::-webkit-scrollbar { display: none; }
  .garaj-sheet { scrollbar-width: none; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
  /* Telefon çerçevesinde inceleme ekranı köşelerden taşmasın */
  .device .gr-inc { border-radius: 47px; }
  /* Pencere ya da inceleme açıkken ana ekrandaki araba animasyonları durur (arkadaki bulanıklık her karede yeniden hesaplanmasın) */
  body:has(.modal.open) .gr *, body:has(.gr-inc) .gr * { animation-play-state: paused !important; }
  #garaj-modal .modal-bg { -webkit-backdrop-filter: none; backdrop-filter: none; background: rgba(3, 5, 16, .8); }
  :root[data-theme="light"] #garaj-modal .modal-bg { background: rgba(38, 36, 60, .5); }
  .gr-simdi img, .gr-mod img, .gr-raf img { aspect-ratio: 340 / 230; object-fit: contain; }

  /* puan ve mağaza */
  .gr-puan { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 18px; background: linear-gradient(135deg, rgba(245, 197, 66, .16), rgba(245, 197, 66, .04)); box-shadow: inset 0 0 0 1px rgba(245, 197, 66, .22); }
  .gr-puan i { width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; background: #F5C542; color: #5A3E00; flex-shrink: 0; box-shadow: inset 0 -3px 6px rgba(0,0,0,.18), inset 0 2px 3px rgba(255,255,255,.5); }
  .gr-puan i svg { width: 22px; height: 22px; }
  .gr-puan span { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .gr-puan b { font-family: "Unbounded", "Onest", sans-serif; font-size: 20px; font-weight: 600; letter-spacing: -.02em; color: var(--text); font-variant-numeric: tabular-nums; }
  .gr-puan small { font-size: 11.5px; color: var(--muted); }
  .gr-puan.sinirsiz { background: linear-gradient(135deg, rgba(167, 120, 255, .22), rgba(245, 197, 66, .14)); box-shadow: inset 0 0 0 1px rgba(200, 160, 255, .35); }
  .gr-mod { position: relative; }
  .gr-mod.kilit img { filter: grayscale(.85) brightness(.6); }
  .gr-mod em { display: inline-flex; align-items: center; gap: 3px; margin-top: 2px; padding: 2px 7px; border-radius: 8px; font-style: normal; font-size: 9.5px; font-weight: 700; color: #F5C542; background: rgba(245, 197, 66, .12); }
  .gr-mod em svg { width: 9px; height: 9px; }
  .gr-mod.onay, .gr-sw.onay { box-shadow: inset 0 0 0 1.5px #F5C542; }
  .gr-mod.onay em, .gr-sw.onay small { color: #1a1200; background: #F5C542; }
  .gr-sw.onay small { padding: 1px 5px; border-radius: 6px; }
  .gr-sw.kilit small { color: #F5C542; opacity: 1; }
  .gr-dekor button { display: inline-flex; align-items: center; gap: 5px; padding: 6px 10px; border-radius: 12px; font-size: 12px; font-family: inherit; color: var(--muted); background: rgba(var(--on), .04); }
  .gr-dekor button svg { width: 11px; height: 11px; }
  .gr-dekor button.ok { color: var(--text); background: rgba(var(--on), .08); }
  .gr-dekor button:not(.ok) small { color: #F5C542; opacity: 1; }
  .gr-dekor button.onay { box-shadow: inset 0 0 0 1.5px #F5C542; }
  .gr-dekor button.onay small { color: #1a1200; background: #F5C542; padding: 1px 5px; border-radius: 6px; }
  .gr-dekor small { font-size: 10.5px; opacity: .7; }

  /* garaj penceresi */
  #garaj-icerik { display: flex; flex-direction: column; gap: 12px; }
  .gr-simdi { display: flex; align-items: center; gap: 10px; padding: 6px 12px 6px 4px; border-radius: 20px; background: rgba(var(--on), .05); text-align: left; color: var(--text); font-family: inherit; width: 100%; }
  .gr-simdi img { width: 96px; flex-shrink: 0; }
  .gr-simdi span { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .gr-simdi b { font-size: 14px; font-weight: 600; } .gr-simdi small { font-size: 11.5px; color: var(--muted); } .gr-simdi em { font-style: normal; font-size: 11.5px; font-weight: 600; color: var(--accent); margin-top: 2px; }
  .gr-simdi.hazir { background: var(--accent); color: #fff; } .gr-simdi.hazir small, .gr-simdi.hazir em { color: rgba(255,255,255,.85); }
  .gr-modeller { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .gr-mod { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 4px 2px 7px; border-radius: 16px; background: rgba(var(--on), .04); color: var(--muted); font-family: inherit; }
  .gr-mod img { width: 100%; display: block; }
  .gr-mod b { font-size: 10.5px; font-weight: 600; line-height: 1.2; text-align: center; }
  .gr-mod.on { box-shadow: inset 0 0 0 1.5px var(--accent); color: var(--text); background: rgba(var(--on), .07); }
  .gr-mod.yok { opacity: .45; }
  .gr-yuk { width: 100%; aspect-ratio: 340 / 230; display: block; }
  .gr-dekor { display: flex; flex-wrap: wrap; gap: 6px; }
  .gr-dekor span { display: inline-flex; align-items: baseline; gap: 5px; padding: 6px 10px; border-radius: 999px; font-size: 12px; color: var(--muted); background: rgba(var(--on), .04); }
  .gr-dekor span.ok { color: var(--text); background: rgba(var(--on), .08); }
  .gr-dekor small { font-size: 10.5px; opacity: .7; }
  .gr-raf { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .gr-raf button { display: flex; flex-direction: column; align-items: center; margin: 0; padding: 6px 4px 8px; border-radius: 18px; background: rgba(var(--on), .05); text-align: center; font-family: inherit; color: var(--text); }
  .gr-raf img { width: 100%; display: block; }
  .gr-raf b { font-size: 11.5px; font-weight: 600; } .gr-raf small { font-size: 10.5px; color: var(--muted); }
  .gr-raf .bos { grid-column: 1 / -1; padding: 16px; font-size: 13px; color: var(--muted); text-align: center; }
  `;

  window.Garaj = {
    kur(el, c) {
      ctx = c; kok = el;
      const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
      kok.innerHTML = ""; kok.classList.add("gr");
      const y = document.createElement("div"); y.className = "gr-yildiz";
      y.innerHTML = Array.from({ length: 22 }, () => `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;animation-delay:${(Math.random() * 3).toFixed(2)}s;opacity:${(.3 + Math.random() * .6).toFixed(2)}"></i>`).join("");
      kok.appendChild(y);
      etiket = document.createElement("div"); etiket.className = "gr-et"; kok.appendChild(etiket);
      kok.addEventListener("click", () => { if (!mesgul && sahne) incele({ tur: "aktif" }); });
      window.addEventListener("resize", anaOlcek);
      const tekrar = () => { if (bekleyen && sahne && kok.offsetParent !== null && document.visibilityState === "visible") guncelle(son.m, son.r); };
      document.addEventListener("visibilitychange", tekrar);
      setInterval(tekrar, 1000);
      setInterval(havaAyarla, 60000);
      document.addEventListener("click", (e) => { if (e.target.closest("#garaj-icerik")) garajTik(e); });
      havaAyarla();
    },
    kod, puan: () => ({ bakiye: bakiye(), sinirsiz: P().sinirsiz, kazanilan: kazanilan(), yazi: puanYaz(bakiye()) }),
    guncelle, olcek: anaOlcek, durum, gonder: () => gonder(), garajCiz: () => garajCiz(true), rafCiz: () => garajCiz(), incele,
    // Önizleme / test için
    _test: { ADIMLAR, RENKLER, MODELLER, get adim() { return adim; }, get sahne() { return sahne; },
      ciz: (k) => { adim = k; cizilen = k; sahne.ciz(k); etiketCiz(k, k * hedef() / N); havaAyarla(); },
      vakit: (v) => { if (v) kok.dataset.sabit = v; else delete kok.dataset.sabit; havaAyarla(); } },
  };
})();
