/* Garaj: ana ekrandaki araba konsepti.
   - Araba birkaç günlük bir "proje": toplam hedef = günlük hedef x 5. 10 adım, 120 küçük parça (günlük hedef 2 saatse 5 dakikada bir parça).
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
    { ad: "Şasi", par: [["stands", 2], ["chassis", 10]], bitti: "Şasi kuruldu", on: ["gStand", "stands", "chassis"] },
    { ad: "Motor", par: [["engine", 18]], bitti: "Motor yerine oturdu", on: ["engine"] },
    { ad: "Süspansiyon", par: [["susp", 12]], bitti: "Süspansiyon ve direksiyon takıldı", on: ["susp"] },
    { ad: "Tekerlekler", par: [["far", 6], ["tread", 4], ["wface", 10]], bitti: "Tekerlekler takıldı", on: ["far", "tread", "wface", "gCar"], off: ["gStand", "stands"] },
    { ad: "Çamurluklar", par: [["liner", 2]], bitti: "Çamurluklar takıldı", on: ["liner"] },
    { ad: "Koltuklar", par: [["interior", 8]], bitti: "Koltuklar yerleşti", on: ["interior"] },
    { ad: "Alt kaporta", par: [["bodyLoP", 11], ["sideLoPS", 3], ["backP", 2]], bitti: "Alt kaporta takıldı", on: ["bodyLoP", "sideLoPS", "backP"] },
    { ad: "Tavan ve kapılar", par: [["bodyHiP", 8], ["sideHiPS", 2]], bitti: "Tavan ve kapılar takıldı", on: ["bodyHiP", "sideHiPS"] },
    { ad: "Boya", par: [["bodyHiC", 5], ["sideHiCS", 2], ["bodyLoC", 8], ["sideLoCS", 3], ["backC", 1]], bitti: "Boya tamam", on: ["bodyLoC", "sideLoCS", "bodyHiC", "sideHiCS", "backC"], off: ["backP"] },
    { ad: "Camlar ve farlar", par: [["farglass", 2], [null, 1]], bitti: "Araban hazır!", on: ["farglass"] },
  ];
  const N = ADIMLAR.length;
  // Parçalar: her adımın katmanları çizim sırasına göre küçük parçalara bölünür (par: [katman, kaç parça]; null = yalnızca far)
  const BAS = [0]; ADIMLAR.forEach((a, i) => { a.n = a.par.reduce((t, x) => t + x[1], 0); BAS.push(BAS[i] + a.n); });
  const TP = BAS[N];
  function bol(p) { if (p >= TP) return [N, 0]; let k = 0; while (p >= BAS[k + 1]) k++; return [k, p - BAS[k]]; }
  // Boyalar: kırmızı temel boyadan SVG filtresiyle türetilir. seri = açılması için gereken en uzun seri (gün)
  const RENKLER = [
    { ad: "Kırmızı", seri: 0, c: "#B8141E", f: "" },
    { ad: "Mavi", seri: 0, c: "#1F55D0", f: '<feColorMatrix type="hueRotate" values="218"/><feComponentTransfer><feFuncR type="linear" slope="1.05"/><feFuncG type="linear" slope="1.15"/><feFuncB type="linear" slope="1.25"/></feComponentTransfer>' },
    { ad: "Gece siyahı", seri: 0, c: "#1D2027", f: '<feColorMatrix type="saturate" values="0.05"/><feComponentTransfer><feFuncR type="linear" slope="0.56"/><feFuncG type="linear" slope="0.6"/><feFuncB type="linear" slope="0.73"/></feComponentTransfer>' },
    { ad: "Yeşil", seri: 3, c: "#1E7A34", f: '<feColorMatrix type="hueRotate" values="128"/><feColorMatrix type="saturate" values="0.8"/><feComponentTransfer><feFuncG type="linear" slope="1.1"/></feComponentTransfer>' },
    { ad: "Gümüş", seri: 0, c: "#B8BEC7", f: '<feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="1.75" intercept="0.06"/><feFuncG type="linear" slope="1.78" intercept="0.06"/><feFuncB type="linear" slope="1.85" intercept="0.08"/></feComponentTransfer>' },
    { ad: "Turuncu", seri: 5, c: "#E2631C", f: '<feColorMatrix type="hueRotate" values="24"/><feComponentTransfer><feFuncR type="linear" slope="1.25"/><feFuncG type="linear" slope="1.3"/></feComponentTransfer>' },
    { ad: "Mor", seri: 7, c: "#6B2FD2", f: '<feColorMatrix type="hueRotate" values="272"/><feComponentTransfer><feFuncR type="linear" slope="1.1"/><feFuncB type="linear" slope="1.2"/></feComponentTransfer>' },
    { ad: "Sarı", seri: 10, c: "#EFC20F", f: '<feColorMatrix type="hueRotate" values="56"/><feComponentTransfer><feFuncR type="linear" slope="1.9"/><feFuncG type="linear" slope="2.6"/><feFuncB type="linear" slope="0.8"/></feComponentTransfer>' },
    { ad: "Altın", seri: 30, c: "linear-gradient(135deg,#F3DC8A,#B8892C 55%,#7A5714)", f: '<feColorMatrix type="hueRotate" values="40"/><feColorMatrix type="saturate" values="0.62"/><feComponentTransfer><feFuncR type="linear" slope="1.95" intercept="0.04"/><feFuncG type="linear" slope="1.85" intercept="0.02"/><feFuncB type="linear" slope="0.7"/></feComponentTransfer>' },
    { ad: "Krom", seri: 60, c: "linear-gradient(135deg,#FFFFFF,#9AA3B0 45%,#E8ECF2 60%,#5C6470)", f: '<feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="2.6" intercept="-0.12"/><feFuncG type="linear" slope="2.65" intercept="-0.11"/><feFuncB type="linear" slope="2.8" intercept="-0.09"/></feComponentTransfer>' },
  ];
  // Boya değişince sıçrayan kıvılcımların rengi
  const ZEMIN = ["#B01520", "#1D4FC4", "#2A2E37", "#1B7030", "#A3ABB7", "#CC4F0C", "#652BC8", "#E6B60B", "#BC9140", "#AEB7C2"];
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
      const sc = document.createElement("script"); sc.src = `araba/model-${id}.js?v=2`;
      sc.onload = () => res(M[id] || null); sc.onerror = () => { delete yukleniyor[id]; res(null); };
      document.head.appendChild(sc);
    });
    return yukleniyor[id];
  }
  // 3B araçlar (yalnız window.ARABA3B verilmişse): her aracın dosyası ilk gerektiğinde bir kez iner. Açılamazsa null döner, 2B çizimler kullanılır.
  let uc3 = null, Sahne3 = null; const uc3Veri = {}, uc3Hazir = {};
  const boya3 = (i) => (i === 8 ? ["#D2A24A", "altin"] : i === 9 ? ["#C3CBD3", "krom"] : [RENKLER[i].c]);
  function modelYukle3(id) {
    if (!window.ARABA3B) return Promise.resolve(null);
    uc3 = uc3 || (window.Arac3B ? Promise.resolve() : new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = window.ARABA3B + "arac3b.js?v=20261222160857"; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); }));
    uc3Veri[id] = uc3Veri[id] || uc3.then(() => (Arac3B.destek() ? Arac3B.yukle(`${window.ARABA3B}${id}.bin?v=20261222160857`) : null)).then((u) => (uc3Hazir[id] = u));
    return uc3Veri[id].catch(() => { delete uc3Veri[id]; if (!window.Arac3B) uc3 = null; return null; });
  }
  // Aracın çizilecek verisi: 3B varsa o, yoksa 2B çizim
  const modelVeri = (id) => modelYukle3(id).then((u) => u || modelYukle(id)), modelHazir = (id) => uc3Hazir[id] || (window.ARABA_MODELLER || {})[id];
  const yeniSahne = (kap, A, ops) => new (A.V ? (Sahne3 = Sahne3 || Arac3B.ev(Sahne, { BAS, boya: boya3 })) : Sahne)(kap, A, ops);
  const urlOnbellek = {};
  function resim(model, renk) {
    const A = (window.ARABA_MODELLER || {})[model]; if (!A) return "";
    const k = model + ":" + renk;
    if (!urlOnbellek[k]) urlOnbellek[k] = URL.createObjectURL(new Blob([A.thumb.replace("__BOYA__", RENKLER[renk].f || "<feOffset/>")], { type: "image/svg+xml" }));
    return urlOnbellek[k];
  }
  // Küçük resimler: ağır SVG bir kez 2x PNG'ye çevrilir, sonra hep bu bitmap kullanılır (kaydırma akıcı olur)
  const pngOnbellek = {}, BOS = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  let kuyruk = Promise.resolve();      // 3B küçük resimler tek tek çizilir ki açılış takılmasın
  function png(model, renk, W = 320) {
    const k = model + ":" + renk + (W === 320 ? "" : ":" + W);
    if (!pngOnbellek[k]) pngOnbellek[k] = modelVeri(model).then((A) => new Promise((res) => { // model dosyası henüz inmediyse önce onu bekle
      if (A && A.V) return (kuyruk = kuyruk.then(() => new Promise((son) => setTimeout(() => {
        let c = null; try { c = Arac3B.resim(A, boya3(renk), W); } catch (e) {}
        if (c) c.toBlob((b) => res(b ? URL.createObjectURL(b) : ""), "image/png"); else { delete pngOnbellek[k]; res(""); } son();
      }, 12))));
      const u = resim(model, renk); if (!u) { delete pngOnbellek[k]; return res(""); }
      const im = new Image();
      im.onload = () => {
        const H = Math.round(W * 230 / 340), c = document.createElement("canvas"); c.width = W; c.height = H;
        try { c.getContext("2d").drawImage(im, 0, 0, W, H); c.toBlob((b) => res(b ? URL.createObjectURL(b) : u), "image/png"); } catch (e) { res(u); }
      };
      im.onerror = () => res(u);
      im.src = u;
    }));
    return pngOnbellek[k];
  }
  function img(model, renk, W = 320) {
    const k = model + ":" + renk + (W === 320 ? "" : ":" + W), hazir = pngOnbellek[k] && pngOnbellek[k].url;
    return `<img src="${hazir || BOS}" data-rs="${k}" alt="" decoding="async">`;
  }
  // Etkin arabanın bitmiş hali (Hesap'taki tema önizlemeleri)
  function resimKoy(im) { const g = G(); png(g.model, g.renk, 640).then((u) => { if (u && im.dataset.u !== u) { im.dataset.u = u; im.src = u; } }); }
  function pngDoldur(kap) {
    kap.querySelectorAll("img[data-rs]").forEach((im) => {
      const [m, r, W] = im.dataset.rs.split(":"), p = png(m, +r, +W || 320);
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
  const GENIS = 1.1; // ana ekranda platform arabadan biraz geniş: halka arabanın dışında kalsın
  function Sahne(kap, A, ops) {
    this.kap = kap; this.A = A; this.ops = ops || {};
    this.id = ++sahneNo; this.lay = {}; this.adim = 0; this.kapiAcik = false; this.kutu = null; this.dekor = new Set(); this.farAcik = false;
    const ic = (this.ic = document.createElement("div")); ic.className = "gr-ic";
    const ekle = (html, cls) => { const t = document.createElement("template"); t.innerHTML = html; const els = [...t.content.children]; const g = document.createElement("div"); g.className = "gr-g " + (cls || ""); els.forEach((e) => g.appendChild(e)); ic.appendChild(g); return g; };
    const D = window.ARABA_DEKOR || [];
    this.dek = {};
    D.filter((d) => d.arka).forEach((d) => (this.dek[d.ad] = ekle(d.svg, "gr-dek x")));
    const zemin = ekle(A.floor, "gr-zemin");
    // İlerleme halkası: platformun kenarı (bütün modellerde aynı elips). Arkadan (saat 12) başlar, saat yönünde döner; araba ve dekor önünde kalır
    const platform = !this.ops.bitmis && !this.ops.oda;
    if (!platform) zemin.remove();
    if (platform) {
      zemin.classList.add("gr-genis");
      const e = "M155 58.5A150 86.5 0 0 1 155 231.5A150 86.5 0 0 1 155 58.5";
      zemin.firstElementChild.insertAdjacentHTML("beforeend", `<path class="hy" d="${e}"></path><path class="hd" d="${e}" pathLength="100"></path>`);
      this.hd = zemin.querySelector(".hd"); this.hy = zemin.querySelector(".hy"); this.he = e; this.hl = this.hy.getTotalLength(); this.hv = null;
      // Aşama çizgileri: her adımın başladığı yerde halkayı kesen kısa çizgi
      this.hc = BAS.slice(0, N).map((b) => {
        const q = this.halkaNokta(b / TP * 100), n = (t) => `${(155 + (q.x - 155) * t).toFixed(1)} ${(145 + (q.y - 145) * t).toFixed(1)}`;
        const c = document.createElementNS("http://www.w3.org/2000/svg", "path"); c.setAttribute("class", "hc"); c.setAttribute("d", `M${n(.968)}L${n(1.032)}`);
        zemin.firstElementChild.appendChild(c); return [b / TP * 100, c];
      });
      // Kaynak ışığı: dolan kısmın ucunda durur (arabanın arkasına geçince araba önünde kalır)
      this.hi = document.createElement("div"); this.hi.className = "gr-uc x";
      this.hi.innerHTML = '<b></b><i style="--x:-11px;--y:-15px"></i><i style="--x:9px;--y:-18px;--g:.17s"></i><i style="--x:16px;--y:-7px;--g:.34s"></i><i style="--x:-15px;--y:-4px;--g:.46s"></i>';
    }
    this.ghost = ekle(A.ghost, "gr-ghost");
    for (const [n, s] of A.L) {
      const g = ekle(s, "x");
      if (n === "gStand" || n === "gCar") g.classList.add("gr-golge");
      if (BOYALI.has(n)) [...g.children].forEach((e) => (e.style.filter = `url(#gr-boya-${this.id})`));
      g.dataset.ad = n;
      this.lay[n] = g;
    }
    // Halkanın arabanın arkasında kalan kısmı arabanın içinden saydam görünür; ışık her zaman önde
    if (this.hd) this.ho = ekle(`<svg width="350" height="250" viewBox="0 0 350 250" aria-hidden="true" style="position:absolute;left:0;top:0;overflow:visible"><path class="hd" d="${this.he}" pathLength="100"></path></svg>`, "gr-zemin gr-genis gr-on").querySelector(".hd");
    D.filter((d) => !d.arka).forEach((d) => (this.dek[d.ad] = ekle(d.svg, "gr-dek x")));
    if (this.hi) ic.appendChild(this.hi);
    // Dekor, genişleyen platformla birlikte merkezden dışarı kayar
    this.dekYer = {};
    for (const k in this.dek) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      this.dek[k].querySelectorAll("path").forEach((e) => { const n = (e.getAttribute("d").match(/-?[\d.]+/g) || []).map(Number); for (let i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); } });
      this.dekYer[k] = { x: (x0 + x1) / 2, y: y1 };
      if (platform && x1 > x0) this.dek[k].style.transform = `translate(${(((x0 + x1) / 2 - 155) * (GENIS - 1)).toFixed(1)}px, ${((y1 - 6 - 145) * (GENIS - 1)).toFixed(1)}px)`;
    }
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
    halkaNokta(y) { return this.hy.getPointAtLength(this.hl * y / 100); },
    halkaCiz(y) {
      this.hv = y;
      [this.hd, this.ho].forEach((e) => { e.style.strokeDasharray = `${y.toFixed(2)} 200`; e.style.opacity = y < .4 ? 0 : 1; });
      this.hc.forEach(([b, c]) => c.classList.toggle("ok", y >= .4 && y >= b));
      const q = this.halkaNokta(y); this.hi.style.left = (155 + (q.x - 155) * GENIS).toFixed(1) + "px"; this.hi.style.top = (145 + (q.y - 145) * GENIS).toFixed(1) + "px";
      this.hi.classList.toggle("x", y < .4 || y >= 100);
    },
    // Yeni değere yumuşakça yürür; ışık halkanın ucundan ayrılmaz
    halka(y) {
      y = Math.max(0, Math.min(100, y));
      if (!this.hd || y === this.hh) return;
      this.hh = y; cancelAnimationFrame(this.hr);
      const a = this.hv || 0;
      if (Math.abs(y - a) < .3 || document.visibilityState !== "visible" || matchMedia("(prefers-reduced-motion: reduce)").matches) return this.halkaCiz(y);
      let t0 = 0;
      const adimla = (t) => { t0 ||= t; const o = Math.min(1, (t - t0) / 900); this.halkaCiz(a + (y - a) * (1 - (1 - o) ** 3)); if (o < 1) this.hr = requestAnimationFrame(adimla); };
      this.hr = requestAnimationFrame(adimla);
    },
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
    // Bir adımın parçaları: çizim sırası nesne nesne gittiği için ardışık yollar bir parça olur; sınırlar en büyük sıçramaya kaydırılır
    parcalar(k) {
      this.parOn ||= {};
      if (this.parOn[k]) return this.parOn[k];
      const hepsi = [];
      ADIMLAR[k].par.forEach(([ad, n]) => {
        if (!ad) return hepsi.push([]);
        const y = [...this.lay[ad].querySelectorAll("svg > g > path")].map((el) => {
          const s = (el.getAttribute("d").match(/-?[\d.]+/g) || []).map(Number); let x = 0, yy = 0;
          for (let i = 0; i + 1 < s.length; i += 2) { x += s[i]; yy += s[i + 1]; }
          return { el, x: x / (s.length / 2 || 1), y: yy / (s.length / 2 || 1) };
        });
        const boy = y.length / n, pay = Math.floor(boy * .35); let a = 0;
        for (let j = 1; j <= n; j++) {
          let b = Math.round(j * boy);
          if (j < n) {
            let en = -1, iyi = b;
            for (let q = Math.max(a + 1, b - pay); q <= Math.min(y.length - (n - j), b + pay); q++) {
              const d = Math.hypot(y[q].x - y[q - 1].x, y[q].y - y[q - 1].y);
              if (d > en) { en = d; iyi = q; }
            }
            b = iyi;
          }
          hepsi.push(y.slice(a, b)); a = b;
        }
      });
      return (this.parOn[k] = hepsi);
    },
    parMerkez(k, j) {
      const p = k < N ? this.parcalar(k)[j] : null;
      if (!p || !p.length) return this.merkez(["bodyHiC"]);
      return { x: p.reduce((t, o) => t + o.x, 0) / p.length, y: p.reduce((t, o) => t + o.y, 0) / p.length };
    },
    // k: biten adım, kac: sıradaki adımda takılmış parça, yeni: [adım, parça] az önce takılan (yerine oturma animasyonu)
    ciz(k, kac, yeni) {
      this.adim = k; this.kac = kac = kac || 0;
      const on = this.gorunur(k), sonraki = k < N && !this.ops.bitmis ? new Set(ADIMLAR[k].on) : new Set();
      for (const n in this.lay) {
        if (n === "glow" || /^door|O$/.test(n)) continue;
        const el = this.lay[n];
        const golge = el.classList.contains("gr-golge"), sirada = !on.has(n) && sonraki.has(n);
        el.classList.toggle("yarim", sirada); // kontur ancak parçanın tamamı takılınca görünür
        el.classList.toggle("x", !on.has(n) && (!sirada || (golge && !(k === 0 && kac))));
      }
      (this.isaret || []).forEach((e) => e.classList.remove("cz", "sr", "x"));
      this.isaret = [];
      if (sonraki.size) this.parcalar(k).forEach((p, j) => {
        if (j < kac) return;
        p.forEach(({ el }) => {
          // Boyada henüz sürülmemiş yer astar olarak kalır, teknik çizim gösterilmez
          const boya = BOYALI.has(el.closest(".gr-g").dataset.ad);
          el.classList.add(boya ? "x" : "cz"); if (!boya && j === kac) el.classList.add("sr");
          this.isaret.push(el);
        });
      });
      if (this.kapiAcik) this.kapiDurum(true);
      this.ghost.style.opacity = k >= 7 ? 0 : k >= 4 ? .35 : .6;
      if (yeni) this.parcalar(yeni[0])[yeni[1]].forEach(({ el }) => {
        const c = BOYALI.has(el.closest(".gr-g").dataset.ad) ? "boy" : "dus";
        el.classList.add(c); setTimeout(() => el.classList.remove(c), 700);
      });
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
      const p = this.parMerkez(this.adim, this.kac || 0);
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
  function parDk() { return hedef() / TP; }
  function hedef() { return Math.max(60, (S().dailyGoal || 120) * 5); }
  function toplam() { return S().sessions.reduce((a, x) => a + x.minutes, 0); }
  function bugun() { const t = ctx.today(); return S().sessions.filter((x) => x.date === t).reduce((a, x) => a + x.minutes, 0); }
  function G() {
    const s = S();
    if (!s.garaj) s.garaj = { off: Math.max(0, toplam() - bugun()), renk: 0, biten: [] };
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
  const kazanilan = () => Math.floor(S().sessions.reduce((a, x) => a + x.minutes * (x.kat || 1), 0));      // 1 dk çalışma = 1 puan; abonelik açıkken yapılan çalışmanın kaydında kat yazar (Turbo 3, Nitro 10)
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
  // Kodlar: ABONNE Turbo'yu, NITRO Nitro'yu açar (ödeme gelene kadar); PATIPARTI sınırsız puan açar; SIFIRLA, PATIPARTI'den önceki puana ve alınanlara döner, aboneliği de kapatır
  function kod(v) {
    const p = P(), k = String(v || "").trim().toLocaleUpperCase("tr-TR").replace(/İ/g, "I").replace(/\s+/g, "");
    if (k === "ABONNE" || k === "NITRO") {
      const plan = k === "NITRO" ? "nitro" : "turbo"; if (S().abone && (S().abone.plan || "turbo") === plan) return "Aboneliğin zaten açık";
      S().abone = { bas: Date.now(), plan }; ctx.persist();
      return `CAVE ${ctx.plan.ad} açıldı, puanın artık ${ctx.plan.kat} kat`;
    }
    if (k === "PATIPARTI") {
      if (p.sinirsiz) return "Sınırsız puan zaten açık";
      p.yedek = { harcanan: p.harcanan, alinan: [...p.alinan] };
      p.sinirsiz = true; ctx.persist(); garajCiz();
      return "Sınırsız puan açıldı";
    }
    if (k === "SIFIRLA") {
      const turbo = S().abone && ctx.plan.ad; if (!p.sinirsiz && !turbo) return "Zaten normal puandasın";
      S().abone = null; if (!p.sinirsiz) { ctx.persist(); return `CAVE ${turbo} kapandı`; }
      const y = p.yedek || { harcanan: p.harcanan, alinan: p.alinan };
      p.harcanan = y.harcanan; p.alinan = [...y.alinan]; p.sinirsiz = false; p.yedek = null;
      const g = G();
      if (!renkAcik(g.renk)) { g.renk = 0; if (sahne) sahne.renk(0); }
      if (g.sonraki) { if (g.sonraki.model && !modelAcik(g.sonraki.model)) delete g.sonraki.model; if (g.sonraki.renk != null && !renkAcik(g.sonraki.renk)) delete g.sonraki.renk; }
      if (!modelAcik(g.model) && parca === 0) g.model = "spor";
      ctx.persist();
      if (sahne) { sahne.dekorAyarla(dekorSet()); anaOlcek(); havaAyarla(); }
      if (etiket) etiketCiz(aktifDk());
      garajCiz();
      return `Puanın eski haline döndü: ${puanYaz(bakiye())}${turbo ? `, ${turbo} kapandı` : ""}`;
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
    const pd = parDk(), ses = [...S().sessions].sort((a, b) => (a.at || 0) - (b.at || 0));
    const per = Array.from({ length: N }, () => ({}));
    let t = 0;
    for (const x of ses) {
      const a = t, b = t + x.minutes; t = b;
      for (let i = 0; i < N; i++) {
        const s0 = bas + BAS[i] * pd, s1 = bas + BAS[i + 1] * pd, o = Math.min(b, s1) - Math.max(a, s0);
        if (o > 0) per[i][x.courseId || ""] = (per[i][x.courseId || ""] || 0) + o;
      }
    }
    return per.map((m) => { const e = Object.entries(m).sort((p, q) => q[1] - p[1])[0]; if (!e) return null; const c = (S().courses || []).find((k) => k.id === e[0]); return c ? c.name : "Genel çalışma"; });
  }

  /* ---------------- ana ekran ---------------- */
  let kok = null, sahne = null, etiket = null;
  let adim = 0, parca = 0, odakta = false, mesgul = false, bekleyen = null, cizilen = -1, sahneModel = null;
  const son = { m: 0, r: false };

  function anaOlcek() { if (sahne) sahne.olcek(kok.clientWidth, kok.clientHeight - 36, { z: .9 }); }
  async function sahneKur() {
    const g = G();
    let A = await modelVeri(g.model);
    if (!A) { g.model = "spor"; A = await modelVeri("spor"); }
    if (!A) return;
    if (sahne) sahne.yoket();
    sahneModel = g.model;
    sahne = yeniSahne(kok, A, { renk: g.renk });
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

  // Arabanın altındaki yazı ve platform halkası (parça sayısı arabaya dokununca açılan ekranda)
  function etiketCiz(m) {
    const [k] = bol(parca), kalan = `<span>${parca === 0 ? "ilk" : "sonraki"} parça ${dk((parca + 1) * parDk() - m)}</span>`;
    const h = k >= N ? "<b>Araban hazır!</b><span>Garaja gönder</span>"
      : (parca === 0 ? `<b>Yeni ${modelAd(G().model).toLowerCase()}</b>` : `<b>${ADIMLAR[k].ad}</b>`) + kalan;
    if (etiket._h !== h) { etiket._h = h; etiket.innerHTML = h; }
    if (sahne) sahne.halka(k >= N ? 100 : m / hedef() * 100);
  }

  function aktifDk() { return Math.max(0, toplam() + Math.max(0, son.m - bugun()) - G().off); }

  function guncelle(bugunCanli, calisiyor) {
    if (!ctx) return;
    son.m = bugunCanli; son.r = calisiyor;
    if (!sahne || sahneModel !== G().model) { if (!guncelle.kuruluyor) { guncelle.kuruluyor = true; sahneKur().finally(() => (guncelle.kuruluyor = false)); } return; }
    const g = G();
    const m = aktifDk();
    const p = Math.min(TP, Math.floor(m / parDk() + 1e-6));
    const gorunuyor = document.visibilityState === "visible" && kok.offsetParent !== null && !document.getElementById("splash");
    if (g.par == null || p < g.par) { g.par = p; ctx.persist(); }
    let kaynakGerek = calisiyor !== odakta;
    odakta = calisiyor; kok.classList.toggle("odak", odakta);
    if (p > g.par && !mesgul) {
      if (gorunuyor) {
        // Çok birikmişse yalnızca son 12 parça tek tek oturur
        const once = Math.max(g.par, p - 12), adimOnce = bol(g.par)[0]; g.par = p; ctx.persist(); bekleyen = null;
        mesgul = true; sahne.kaynak(false);
        (async () => {
          const ara = p - once > 5 ? 240 : 420;
          for (let i = once; i < p; i++) {
            const yeni = bol(i), [k, kac] = bol(i + 1);
            parca = cizilen = i + 1; adim = k; sahne.ciz(k, kac, yeni); etiketCiz(aktifDk());
            await bekle(260);
            if (yeni[0] !== 8) sahne.patlat(sahne.parMerkez(...yeni), 9, { r: 24 });
            titre(12);
            await bekle(ara);
          }
          mesgul = false;
          if (adim > adimOnce) ctx.toast(ADIMLAR[adim - 1].bitti);
          if (p >= TP) kutla();
          sahne.kaynak(odakta);
        })();
      } else bekleyen = true;
    }
    if (!mesgul && g.par !== cizilen) { parca = cizilen = g.par; const [k, kac] = bol(parca); adim = k; sahne.ciz(k, kac); kaynakGerek = true; havaAyarla(); }
    if (kaynakGerek && !mesgul) sahne.kaynak(odakta && gorunuyor);
    etiketCiz(m);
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
    g.off += hedef(); g.par = 0;
    const sn = g.sonraki || {};
    g.model = sn.model || g.model;
    g.renk = sn.renk != null && renkAcik(sn.renk) ? sn.renk : g.renk;
    g.sonraki = null;
    ctx.persist();
    mesgul = false; adim = parca = 0; cizilen = -1;
    await sahneKur();
    sahne.ic.classList.add("gel"); setTimeout(() => sahne && sahne.ic.classList.remove("gel"), 750);
    ctx.toast(`Garaja eklendi · yeni ${modelAd(g.model).toLowerCase()} başladı`);
    garajCiz();
  }

  function durum() {
    const g = G(), H = hedef(), m = aktifDk(), k = Math.min(adim, N);
    return { adim: k, n: N, parca, parcaN: TP, hazir: k >= N, sayi: g.biten.length, model: g.model, renk: RENKLER[g.renk].ad, sonraki: k < N ? ADIMLAR[k].ad : "", kalan: k < N ? dk(BAS[k + 1] * parDk() - m) : "", yuzde: Math.min(100, Math.round(m / H * 100)) };
  }

  /* ---------------- inceleme ekranı ---------------- */
  // kaynak: { tur: "aktif" }, { tur: "biten", i } ya da { tur: "model", model }: garajda bakılan başka araba (sıradaki ya da henüz alınmamış)
  async function incele(kaynak) {
    const g = G();
    const kayit = kaynak.tur === "biten" ? g.biten[kaynak.i] : null;
    const baska = kaynak.tur === "model", model = baska ? kaynak.model : kayit ? kayit.model : g.model, sahip = !baska || modelAcik(model);
    if (incele.mes) return; incele.mes = true;      // dosya inerken ikinci dokunuş ikinci ekran açmasın
    const U = await modelYukle3(model), A = U || await modelYukle(model); incele.mes = false; if (!A) return;
    const k = kayit ? N : baska ? 0 : Math.min(adim, N);
    const v = (kok && kok.dataset.sabit) || vakit();
    const el = document.createElement("div"); el.className = "gr-inc";
    let bakilan = kayit ? kayit.renk : baska && g.sonraki && g.sonraki.renk != null ? g.sonraki.renk : g.renk;      // ekranda görünen boya; kilitliyse yalnızca bakılır
    const renkI = () => bakilan;
    el.innerHTML = `
      <div class="gr-inc-ust"><button class="gr-inc-geri" type="button" aria-label="Geri">${okSvg("M15 5l-7 7 7 7")}</button><span>${modelAd(model)}</span></div>
      <div class="gr-inc-dev"><span></span></div>
      <div class="gr-inc-sahne"></div>
      <div class="gr-inc-alt">
        <button class="gr-inc-dur" type="button" data-k="liste" aria-expanded="false"><b></b><span></span>${okSvg("M6 9l6 6 6-6")}</button>
        <div class="gr-inc-liste" hidden></div>
        <div class="gr-inc-renk"></div>
        <div class="gr-inc-dug">
          <button type="button" data-k="kapi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20V5l9-2v18H5zM14 4h4v16h-4"/><circle cx="11" cy="12" r=".8" fill="currentColor"/></svg>Kapı</button>
          <button type="button" data-k="far"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M10 6c-4 0-6 3-6 6s2 6 6 6c2 0 3-2 3-6s-1-6-3-6zM16 8h5M16 12h5M16 16h5"/></svg>Farlar</button>
          ${U ? `<button type="button" data-k="parca"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9.5l4 2.2-4 2.3-4-2.3zM12 6V2.5M10 4.3l2-1.8 2 1.8M12 17.5V21M10 19.4l2 1.8 2-1.8M4.5 11.7h-2M21.5 11.7h-2"/></svg>Parçala</button>` : ""}
        </div>
      </div>`;
    (ctx.kap && ctx.kap()) ? ctx.kap().appendChild(el) : document.body.appendChild(el);
    const sh = el.querySelector(".gr-inc-sahne");
    let parcaAd = ""; if (U) el.classList.add("uc");
    const sc = U ? Arac3B.sahne(sh, U, { boya: boya3, renk: renkI(), secildi: (ad) => { parcaAd = ad; bas(); }, durum: () => el.querySelectorAll("[data-k=kapi],[data-k=parca]").forEach((b) => b.classList.toggle("on", b.dataset.k === "kapi" ? sc.kapiAcik : sc.parcali)) }) : new Sahne(sh, A, { renk: renkI(), bitmis: true });
    sc.dekorAyarla(new Set()); // incelemede yalnızca araba, her zaman bitmiş hali
    sc.ciz(N);
    if (v === "gece" || v === "aksam") { sc.far(true); el.querySelector('[data-k="far"]').classList.add("on"); }
    const gor = { z: 1, px: 0, py: 0, ayna: false };
    const olc = () => sc.olcek(sh.clientWidth, sh.clientHeight, { ...gor, pay: 30, max: 2 });
    requestAnimationFrame(() => { el.classList.add("acik"); olc(); bas(); });
    const ro = new ResizeObserver(() => { olc(); sig(); }); ro.observe(sh);
    // Boyanın adı ekranın enine sığacak kadar büyür
    const dev = el.querySelector(".gr-inc-dev"), sig = () => { const y = dev.firstChild; dev.style.fontSize = "80px"; const w = y.offsetWidth; if (w) dev.style.fontSize = Math.min(96, 80 * (dev.clientWidth - 4) / w).toFixed(1) + "px"; };
    const bas = () => {
      const i = renkI(), d = durum(), st = getComputedStyle(el), zem = st.getPropertyValue("--bg-b").trim() || "#0A0A0C", yaz = okunur(boya3(i)[0], zem);
      el.style.setProperty("--bo", yaz); dev.classList.toggle("par", !!parcaAd); if (U) sc.platform(okunur(zem, zem, 9), yaz, kayit ? 1 : baska ? 0 : d.yuzde / 100);
      dev.firstChild.textContent = parcaAd || RENKLER[i].ad; sig();
      const [b, a] = kayit ? ["Garajında", new Date(kayit.t).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })] : baska ? (sahip ? ["Sıradaki araba", `${dk(hedef())} çalışma`] : ["Kilitli araba", `${puanYaz(FIYAT.model[model])} puan`]) : k >= N ? ["Hazır", "Garaja gönderebilirsin"] : [`%${d.yuzde} tamam`, `${d.sonraki}, ${d.kalan}`];
      el.querySelector(".gr-inc-dur b").textContent = b; el.querySelector(".gr-inc-dur span").textContent = a;
    };
    bas();
    const renkCiz = () => { const kr = el.querySelector(".gr-inc-renk"); kr.innerHTML = U ? boyaliArabalar(model, renkI()) : boyalar(renkI()); if (U && el.classList.contains("acik")) pngDoldur(kr); };
    renkCiz(); if (U) setTimeout(() => el.isConnected && pngDoldur(el), 320);      // açılış hareketi bitince
    const dersler = adimDersleri(kayit ? kayit.bas : g.off);
    const liste = () => {
      const pd = parDk(), kac = bol(parca)[1];
      el.querySelector(".gr-inc-liste").innerHTML = ADIMLAR.map((a, i) => {
        const tamam = i < k, simdi = i === k && !kayit && !baska;
        const ders = tamam ? dersler[i] : null;
        return `<div class="gr-par ${tamam ? "ok" : simdi ? "simdi" : ""}"><i>${tamam ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : i + 1}</i>
          <span><b>${a.ad}</b><small>${tamam ? (ders ? `${ders} ile kuruldu` : "Takıldı") : simdi ? `${kac}/${a.n} parça takıldı · ${dk(BAS[i + 1] * pd - aktifDk())} kaldı` : `${a.n} parça · ${dk(a.n * pd)} çalışma`}</small></span></div>`;
      }).join("");
    };
    liste();
    let mes = false;
    el.addEventListener("click", async (e) => {
      if (e.target.closest(".gr-inc-geri")) return kapat();
      const sw = e.target.closest("[data-r]");
      if (sw) {
        const i = +sw.dataset.r, bak = () => { bakilan = i; parcaAd = ""; sc.renk(i); renkCiz(); bas(); };
        bak();      // dokunulan boya hemen arabada görünür; kilitliyse almadan kaydedilmez
        if (!sahip || (!renkAcik(i) && !al("r:" + i, FIYAT.renk[i], RENKLER[i].ad + " boya"))) return;
        if (kayit) kayit.renk = i; else if (baska) g.sonraki = { ...(g.sonraki || {}), model, renk: i }; else { g.renk = i; sahne && sahne.renk(i); }
        ctx.persist(); renkCiz(); if (etiket) etiketCiz(aktifDk()); garajCiz();
        sc.patlat(sc.merkez(["bodyHiC"]), 12, { r: 40, renk: ["#fff"] });
        return;
      }
      const b = e.target.closest("[data-k]"); if (!b || mes) return;
      if (b.dataset.k === "liste") { const l = el.querySelector(".gr-inc-liste"); l.hidden = !l.hidden; return b.setAttribute("aria-expanded", !l.hidden); }
      mes = true;
      if (b.dataset.k === "kapi") {
        if (!sc.kapiVar()) ctx.toast("Kapılar henüz takılmadı");
        else { await sc.kapi(!sc.kapiAcik); b.classList.toggle("on", sc.kapiAcik); }
      } else if (b.dataset.k === "far") {
        sc.far(!sc.farAcik); b.classList.toggle("on", sc.farAcik);
      } else if (b.dataset.k === "parca") {
        sc.parcala(!sc.parcali);
      }
      mes = false;
    });
    let sonDok = 0, surukle = null;
    sh.addEventListener("pointerdown", (e) => {
      if (U) return;      // 3B sahne dokunmayı kendi yönetir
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
    function kapat() {
      el.classList.remove("acik");
      ro.disconnect();
      setTimeout(() => { sc.yoket(); el.remove(); }, 260);
    }
  }

  // Boya rengini zeminde okunur hale getirir: rengi korur, yalnızca açar ya da koyultur
  function okunur(renk, zemin, en = 3.1) {
    const kan = (h) => { h = /^#[0-9a-f]{3}$/i.test(h) ? h.replace(/[0-9a-f]/gi, "$&$&") : h; return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) || 0); };
    const isik = (c) => { const [r, g, b] = c.map((x) => ((x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; }, z = isik(kan(zemin)), hedefB = z > .3 ? 0 : 255; let c = kan(renk);
    for (let n = 0; n < 40; n++) { const l = isik(c); if ((Math.max(l, z) + .05) / (Math.min(l, z) + .05) >= en) break; c = hedefB ? c.map((x) => Math.min(255, x * 1.05 + 2 + (Math.max(...c) > 235 ? 8 : 0))) : c.map((x) => x * .95); }
    return "#" + c.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
  }

  /* ---------------- garaj penceresi: kepenkli oda ---------------- */
  const yildizSvg = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.8l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>';
  const kilitSvg = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2h1v11H6V10h1zm2 0h6V8a3 3 0 0 0-6 0v2z"/></svg>';
  const okSvg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  // Boya noktaları (garaj ve inceleme ortak): seçili olan halkalı, alınmamış olan soluk ve kilitli
  function boyalar(sec) {
    return `<div class="gr-nok">${RENKLER.map((r, i) => {
      const acik = renkAcik(i);
      return `<button type="button" class="gr-nk ${i === sec ? "on" : ""} ${acik ? "" : "kilit"} ${alOnay === "r:" + i ? "onay" : ""}" data-r="${i}" aria-pressed="${i === sec}" aria-label="${r.ad}${acik ? "" : `, ${r.seri} gün seri ya da ${FIYAT.renk[i]} puan`}" style="--c:${r.c}"><i>${acik ? "" : kilitSvg}</i></button>`;
    }).join("")}</div>`;
  }
  // İncelemede boya seçimi: aynı arabanın her boyadaki küçük hali
  function boyaliArabalar(model, sec) {
    return `<div class="gr-arb">${RENKLER.map((r, i) => {
      const acik = renkAcik(i);
      return `<button type="button" class="gr-ar ${i === sec ? "on" : ""} ${acik ? "" : "kilit"}" data-r="${i}" aria-pressed="${i === sec}" aria-label="${r.ad}${acik ? "" : `, kilitli, ${r.seri} gün seri ya da ${FIYAT.renk[i]} puan`}">${img(model, i, 200)}${acik ? "" : `<i>${kilitSvg}</i>`}</button>`;
    }).join("")}</div>`;
  }
  // Oda: arabanın şimdiki hali ve dekorlar gerçek yerinde. "Boyalı": bitmiş hali seçilen renkte
  // bak: modellerden dokunulan araba; "Şimdi"ye dönünce sıfırlanır
  const oda = { s: null, model: null, bak: null, boyali: false, cizim: "", g: 0 };
  const ODA_S = 1.1, odaX = (x) => 195 + (x - 155) * ODA_S, odaY = (y) => 296 + (y - 146) * ODA_S;
  function odaIskelet(kap) {
    const izgara = Array.from({ length: 9 }, (_, i) => `M${195 - 57 * (i + 1)} ${176 + 28.6 * (i + 1)}l500 251M${195 + 57 * (i + 1)} ${176 + 28.6 * (i + 1)}l-500 251`).join("");
    kap.innerHTML = `<div class="gr-oda"><div class="gr-oda-ic">
        <svg width="1390" height="462" viewBox="-500 0 1390 462" aria-hidden="true"><path d="M195 176L-405 477V0H195z" opacity=".13"/><path d="M195 176L795 477V0H195z" opacity=".07"/><path d="M195 176L795 477V900H-405V477z" opacity=".035"/>
          <path d="${izgara}" fill="none" stroke="rgb(var(--on))" opacity=".08"/><path d="M24 214l86-43v-48l-86 43z" opacity=".16"/><path d="M24 190l86-43" stroke="rgb(var(--on))" stroke-width="2" opacity=".28"/></svg>
        <div class="gr-oda-sah"></div><button class="gr-oda-tik" type="button" data-incele="aktif" aria-label="Arabayı incele"></button><div class="gr-fiyatlar"></div></div>
      <div class="gr-oda-alt"></div><div class="gr-kep"></div>
      <div class="gr-kep-bas"><h2>Garaj</h2><span></span><button type="button" data-close aria-label="Garajı kapat">${okSvg("M6 6l12 12M18 6L6 18")}</button></div></div><div class="gr-gar"></div>`;
    new ResizeObserver(() => odaOlcek(kap)).observe(kap);
  }
  function odaOlcek(kap) {
    const W = kap.clientWidth, H = kap.clientHeight; if (!W || !H) return;
    const k = Math.min(W / 390, H * .55 / 462, 1.25), el = kap.querySelector(".gr-oda");
    el.style.height = 462 * k + "px"; el.querySelector(".gr-oda-ic").style.transform = `scale(${k})`;
  }
  function odaCiz(kap) {
    const g = G(), M = (oda.boyali && oda.bak) || g.model, baska = M !== g.model, A = modelHazir(M); if (!A) return;
    if (!oda.s || oda.model !== M) {
      if (oda.s) oda.s.yoket();
      const s = (oda.s = yeniSahne(kap.querySelector(".gr-oda-sah"), A, { renk: g.renk, oda: true })); oda.model = M; oda.cizim = "";
      Object.assign(s.ic.style, { left: odaX(175) + "px", top: odaY(125) + "px", transform: `translate(-50%, -50%) scale(${ODA_S})` }); s.ic.style.setProperty("--s", ODA_S);
      s.dekorAyarla(new Set(Object.keys(s.dek)));
    }
    oda.s.renk(g.renk);
    const [k, kac] = oda.boyali ? [N, 0] : bol(parca), c = k + ":" + kac;
    if (oda.cizim !== c) { oda.cizim = c; oda.s.ciz(k, kac); }
    const var_ = dekorSet();
    for (const d in oda.s.dek) oda.s.dek[d].classList.toggle("kl", !var_.has(d));
    kap.querySelector(".gr-fiyatlar").innerHTML = (window.ARABA_DEKOR || []).filter((d) => !var_.has(d.ad)).map((d) => {
      const y = oda.s.dekYer[d.ad], onay = alOnay === "d:" + d.ad;
      return `<button type="button" class="gr-fiy ${onay ? "onay" : ""}" data-dekor="${d.ad}" aria-label="${DEKOR_AD[d.ad]}, ${d.gun} gün seri ya da ${FIYAT.dekor[d.ad]} puan" style="left:${Math.max(38, Math.min(352, odaX(y.x) + (d.ad === "kriko" ? -26 : d.ad === "dolap" ? -10 : 0))).toFixed(0)}px;top:${(odaY(y.y) + 8).toFixed(0)}px">${yildizSvg}${onay ? "Al" : puanYaz(FIYAT.dekor[d.ad])}</button>`;
    }).join("");
    kap.querySelector(".gr-kep-bas span").innerHTML = yildizSvg + puanYaz(bakiye());
    kap.querySelector(".gr-oda-tik").dataset.incele = baska ? M : "aktif";
    kap.querySelector(".gr-oda-alt").innerHTML = (adim < N || baska ? `<div class="gr-seg"><button type="button" data-oda="0" class="${oda.boyali ? "" : "on"}">Şimdi</button><button type="button" data-oda="1" class="${oda.boyali ? "on" : ""}">Boyalı</button></div>` : "")
      + `<button class="gr-ince" type="button" data-incele="${baska ? M : "aktif"}">İncele${okSvg("M9 5l7 7-7 7")}</button>`;
  }
  const KISA = { spor: "Spor", sedan: "Sedan", hatch: "Hatchback", suv: "Arazi" };
  function garajCiz(zorla) {
    const kap = document.getElementById("garaj-icerik"); if (!kap || !ctx) return;
    const pen = document.getElementById("garaj-modal"), acik = pen && pen.classList.contains("open");
    if (!acik) { oda.boyali = false; oda.bak = null; if (zorla !== true) { if (oda.s) { oda.s.yoket(); oda.s = null; } return; } }
    if (!kap.firstElementChild) odaIskelet(kap);
    odaOlcek(kap);
    const g = G(), d = durum(), [k, kac] = bol(parca);
    const yeniModel = d.parca === 0; // hiç parça yoksa model bu arabaya uygulanır
    const secili = yeniModel ? g.model : (g.sonraki && g.sonraki.model) || g.model;
    MODELLER.forEach((m) => { if (!modelHazir(m.id)) modelVeri(m.id).then((A) => A && garajCiz()); });
    odaCiz(kap);
    const bekleyenBoya = /^r:/.test(alOnay || "") ? +alOnay.slice(2) : -1;
    const html = `
      <div class="gr-ust"><b>${d.hazir ? "Araban hazır!" : `${ADIMLAR[k].ad} ${kac}/${ADIMLAR[k].n}`}</b><span>${d.hazir ? "" : `${d.kalan} kaldı`}</span></div>
      <div class="gr-asama">${ADIMLAR.map((a, i) => `<i style="--d:${i < k ? 100 : i > k ? 0 : Math.round(kac / a.n * 100)}%"></i>`).join("")}</div>
      <div class="gr-lb">${yeniModel ? "Model" : "Sıradaki araba"}</div>
      <div class="gr-modeller">${MODELLER.map((m) => {
        const A = modelHazir(m.id), ac = modelAcik(m.id), onay = alOnay === "m:" + m.id;
        return `<button type="button" class="gr-mod ${m.id === secili ? "on" : ""} ${oda.boyali && m.id === oda.bak ? "bak" : ""} ${A ? "" : "yok"} ${ac ? "" : "kilit"} ${onay ? "onay" : ""}" data-model="${m.id}" aria-pressed="${m.id === secili}">${A ? img(m.id, g.renk) : '<span class="gr-yuk"></span>'}${KISA[m.id]}${ac ? "" : `<em>${yildizSvg}${onay ? "Al" : puanYaz(FIYAT.model[m.id])}</em>`}</button>`;
      }).join("")}</div>
      <div class="gr-lb">Boya<span>${bekleyenBoya >= 0 ? `${RENKLER[bekleyenBoya].ad}, ${puanYaz(FIYAT.renk[bekleyenBoya])} puan` : RENKLER[g.renk].ad}</span></div>
      ${boyalar(g.renk)}
      ${g.biten.length ? `<div class="gr-lb">Bitirdiğin ${g.biten.length} araba</div>
      <div class="gr-raf">${g.biten.map((b, i) => `<button type="button" data-incele="${i}" aria-label="${RENKLER[b.renk].ad} ${modelAd(b.model)}, incele">${img(b.model, b.renk)}</button>`).join("")}</div>`
      : `<div class="gr-raf-bos">Bitirdiğin arabalar burada sergilenir.${d.hazir ? "" : ` İlki ${dk(Math.max(0, hedef() - aktifDk()))} çalışma sonra hazır.`}</div>`}`;
    const alt = kap.querySelector(".gr-gar");
    if (kap._h === html) return;
    const raf = alt.querySelector(".gr-raf"), sol = raf ? raf.scrollLeft : 0;
    kap._h = html; alt.innerHTML = html; pngDoldur(alt);
    if (sol) alt.querySelector(".gr-raf").scrollLeft = sol;
  }
  function garajTik(e) {
    const g = G();
    const inc = e.target.closest("[data-incele]");
    if (inc) { const v = inc.dataset.incele; return incele(v === "aktif" ? { tur: "aktif" } : /^\d+$/.test(v) ? { tur: "biten", i: +v } : { tur: "model", model: v }); }
    const od = e.target.closest("[data-oda]");
    if (od) { oda.boyali = od.dataset.oda === "1"; if (!oda.boyali) oda.bak = null; return garajCiz(); }
    const md = e.target.closest("[data-model]");
    if (md) {
      if (md.classList.contains("yok")) {      // dosyası henüz inmedi: bekle, gelince kendiliğinden aç
        const id = md.dataset.model, bul = () => document.querySelector(`#garaj-modal.open [data-model="${id}"]`); ctx.toast("Araba geliyor…");
        return modelVeri(id).then((A) => { if (!A) return ctx.toast("Araba inemedi, bağlantını kontrol et"); garajCiz(); const b = bul(); if (b) b.click(); });
      }
      // Kilitli olsa da dokunulan araba odada görünür; almadan önce bakılabilir
      oda.bak = md.dataset.model; oda.boyali = true;
      if (!modelAcik(md.dataset.model) && !al("m:" + md.dataset.model, FIYAT.model[md.dataset.model], modelAd(md.dataset.model))) return garajCiz();
      if (durum().parca === 0) { g.model = md.dataset.model; g.sonraki = null; oda.boyali = true; ctx.persist(); sahneKur(); }
      else { g.sonraki = { ...(g.sonraki || {}), model: md.dataset.model }; ctx.persist(); ctx.toast(`Sıradaki araba: ${modelAd(md.dataset.model)}`); }
      return garajCiz();
    }
    const dk_ = e.target.closest("[data-dekor]");
    if (dk_) { const a = dk_.dataset.dekor; if (!dekorSet().has(a)) al("d:" + a, FIYAT.dekor[a], DEKOR_AD[a] || a); return garajCiz(); }
    const sw = e.target.closest("[data-r]");
    if (sw) {
      const i = +sw.dataset.r;
      if (!renkAcik(i) && !al("r:" + i, FIYAT.renk[i], RENKLER[i].ad + " boya")) return garajCiz();
      // Seçilen boya odadaki arabanın üstünde görünür
      g.renk = i; oda.boyali = true; ctx.persist(); if (sahne) sahne.renk(i); etiketCiz(aktifDk()); garajCiz();
      if (oda.s) oda.s.patlat(oda.s.merkez(["bodyHiC"]), 12, { r: 40, renk: [ZEMIN[i], "#fff"] });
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
  .gr-ic .mk { transition: opacity .4s; } .gr-ic .yarim .mk { opacity: 0; }
  .gr-ghost { color: var(--gr-bp); transition: opacity .8s ease; }
  /* Sıradaki adımın takılmamış parçaları teknik çizim; hemen sıradaki parça parlak */
  .gr-ic path.cz { fill: none !important; stroke: var(--gr-bp) !important; stroke-width: .45 !important; stroke-opacity: .42 !important; stroke-dasharray: 2.4 1.6; }
  .gr-ic path.sr { stroke-width: .8 !important; stroke-opacity: .95 !important; stroke-dasharray: none; animation: gr-nefes 1.8s ease-in-out infinite; }
  .gr-uc3 canvas { position: absolute; display: block; } .gr-uc3 canvas:first-child { -webkit-mask-image: linear-gradient(90deg, transparent, #000 36px); mask-image: linear-gradient(90deg, transparent, #000 36px); } .gr-uc3 .sr3:not(.x) { animation: gr-nefes 1.8s ease-in-out infinite; }
  .gr-ic .boy { animation: gr-boy .65s ease both; }
  @keyframes gr-boy { from { opacity: 0; } }
  @keyframes gr-nefes { 50% { opacity: .45; } }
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
  .gr-et { position: absolute; left: 22px; right: 22px; bottom: 8px; display: flex; align-items: baseline; justify-content: center; gap: 7px; pointer-events: none; white-space: nowrap;
    font-family: "Unbounded", "Onest", sans-serif; font-size: 13px; line-height: 1.3; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
  .gr-et b { font-weight: 600; color: var(--text); overflow: hidden; text-overflow: ellipsis; }
  .gr-et span { color: var(--muted); flex-shrink: 0; }
  .gr-zemin .hy, .gr-zemin .hd { fill: none; stroke-width: 3.6; stroke: rgba(var(--on), .15); }
  .gr-zemin .hd { stroke: var(--citrus); stroke-linecap: round; stroke-dasharray: 0 200; }
  .gr-genis { transform: scale(${GENIS}); transform-origin: 155px 145px; }
  .gr-on { opacity: .45; pointer-events: none; }
  .gr-zemin .hc { fill: none; stroke: rgba(var(--on), .5); stroke-width: 1.5; stroke-linecap: round; transition: stroke .4s; }
  .gr-zemin .hc.ok { stroke: var(--citrus); }
  .gr-uc { position: absolute; width: 0; height: 0; transition: opacity .4s; }
  .gr-uc b { position: absolute; left: -13px; top: -13px; width: 26px; height: 26px; border-radius: 50%; animation: gr-uc 2.6s ease-in-out infinite;
    background: radial-gradient(circle, #fff 0 13%, #FFF0C2 20%, rgba(255, 190, 80, .8) 32%, rgba(255, 150, 50, .28) 52%, transparent 70%); }
  :root[data-theme="light"] .gr-uc b { background: radial-gradient(circle, #fff 0 14%, #FFD766 21%, rgba(255, 158, 20, .95) 34%, rgba(255, 128, 0, .4) 52%, transparent 70%); }
  .gr-uc b::before, .gr-uc b::after { content: ""; position: absolute; left: 50%; top: 50%; width: 30px; height: 1.6px; margin: -.8px -15px; border-radius: 9px; background: linear-gradient(90deg, transparent, rgba(255, 214, 130, .95) 40%, #fff 50%, rgba(255, 214, 130, .95) 60%, transparent); }
  .gr-uc b::before { transform: rotate(24deg); } .gr-uc b::after { transform: rotate(114deg) scaleX(.7); }
  .gr-uc i { position: absolute; width: 2.4px; height: 2.4px; margin: -1.2px; border-radius: 50%; background: #FFB53D; opacity: 0; }
  .odak .gr-uc b { animation: gr-uc-k .74s steps(1) infinite; }
  .odak .gr-uc i { animation: gr-kv .62s ease-out var(--g, 0s) infinite; }
  @keyframes gr-uc { 50% { opacity: .72; transform: scale(.84); } }
  @keyframes gr-uc-k { 0% { transform: scale(1.12); } 14% { opacity: .7; transform: scale(.86) rotate(20deg); } 27% { opacity: 1; transform: scale(1.2) rotate(50deg); } 45% { opacity: .82; transform: scale(.95) rotate(8deg); } 60% { opacity: 1; transform: scale(1.1) rotate(70deg); } 78% { opacity: .66; transform: scale(.82) rotate(35deg); } 90% { opacity: 1; transform: scale(1.05); } }
  :root { --gr-bp: #8FB0FF; --gr-isik: rgba(123, 123, 255, .16); --gr-zemin: rgba(167, 182, 242, .06); --gr-yan: rgba(167, 182, 242, .1);
    --gr-cizgi: rgba(167, 182, 242, .12); --gr-kenar: rgba(167, 182, 242, .28); }
  :root[data-theme="light"] { --gr-bp: #5468D4; --gr-zemin: rgba(38, 36, 60, .045); --gr-yan: rgba(38, 36, 60, .09);
    --gr-cizgi: rgba(38, 36, 60, .09); --gr-kenar: rgba(38, 36, 60, .2); }
  @media (prefers-reduced-motion: reduce) { .gr-ic .sr, .gr-uc3 .sr3, .gr-kiv i, .gr-yildiz i, .gr-isin.on, .gr-uc b, .gr-uc i { animation: none !important; } }

  /* ortak: boya noktaları ve aşama çizgisi */
  .gr-nok { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); margin: 0 -5px; }
  .gr-nk { height: 44px; padding: 0; display: grid; place-items: center; }
  .gr-nk i { width: 74%; max-width: 27px; aspect-ratio: 1; border-radius: 50%; display: grid; place-items: center; background: var(--c); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .2), 0 0 0 1px rgba(0, 0, 0, .08); transition: transform .25s cubic-bezier(.3, 1.5, .5, 1), box-shadow .2s; }
  :where(:root[data-theme="light"]) .gr-nk i { box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .2), 0 0 0 1px rgba(var(--on), .22); }
  .gr-nk:active i { transform: scale(.86); }
  .gr-nk.on i { box-shadow: 0 0 0 2.5px var(--zem), 0 0 0 4.5px var(--text); }
  .gr-nk svg { width: 48%; color: #fff; filter: drop-shadow(0 0 2px rgba(0, 0, 0, .9)); }
  .gr-nk.kilit i { opacity: .55; }
  .gr-nk.onay i { opacity: 1; box-shadow: 0 0 0 2.5px var(--zem), 0 0 0 4.5px #F5B72E; }
  .gr-asama { display: flex; gap: 5px; }
  .gr-asama i { flex: 1; height: 5px; border-radius: 9px; background: linear-gradient(90deg, var(--citrus) var(--d), rgba(var(--on), .16) var(--d)); }

  /* inceleme: temanın sakin zemini, üstte tek ışık; renk yalnızca duvardaki yazıda ve platform halkasında */
  .gr-inc { --isik: rgba(255, 255, 255, .13); position: absolute; inset: 0; z-index: 230; display: flex; flex-direction: column; overflow: hidden; color: var(--text);
    background: radial-gradient(92% 40% at 50% 47%, var(--isik), transparent 72%), linear-gradient(var(--bg-a), var(--bg-b) 70%);
    opacity: 0; transform: translateY(18px) scale(.98); transition: opacity .25s ease, transform .3s cubic-bezier(.2,.9,.3,1); }
  :root[data-theme="light"] .gr-inc { --isik: #fff; }
  .gr-inc.acik { opacity: 1; transform: none; }
  .gr-inc-ust { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; padding: calc(50px + env(safe-area-inset-top)) 20px 0; font-size: 16px; font-weight: 600; }
  .gr-inc-geri { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; background: color-mix(in srgb, currentColor 16%, transparent); color: inherit; padding: 0; }
  .gr-inc-geri svg { width: 21px; height: 21px; }
  .gr-inc-dev { position: relative; z-index: 1; color: var(--bo); transition: color .35s; margin: 22px 16px 0; font: 700 80px/1 "Unbounded", "Onest", sans-serif; letter-spacing: -.075em; white-space: nowrap; }
  .gr-inc-dev.par { color: var(--text); }
  .gr-inc-dev span { display: inline-block; }
  .gr-inc-sahne { position: relative; flex: 1; min-height: 0; touch-action: none; cursor: grab; }
  .gr-inc-sahne .gr-ic { transition: opacity .2s ease; }
  .gr-inc-sahne.yumusak .gr-ic { transition: left .3s ease, top .3s ease, transform .3s ease; }
  .gr-inc-alt { --zem: var(--pop); position: relative; z-index: 1; margin: 0 12px calc(22px + env(safe-area-inset-bottom)); padding: 8px 18px 14px; border-radius: 32px; background: var(--pop); box-shadow: 0 0 0 1px rgba(var(--on), .08); display: flex; flex-direction: column; max-height: 66%; }
  .gr-arb { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 4px; margin: 0 -8px; }
  .gr-ar { position: relative; padding: 3px 2px 1px; border-radius: 16px; transition: background .2s; }
  .gr-ar img { display: block; width: 100%; aspect-ratio: 340 / 230; object-fit: contain; }
  .gr-ar.on { background: rgba(var(--on), .12); box-shadow: inset 0 0 0 2px var(--text); }
  .gr-ar.kilit img { opacity: .5; } .gr-ar.kilit.on img { opacity: 1; }
  .gr-ar i { position: absolute; right: 4px; top: 4px; width: 18px; height: 18px; border-radius: 50%; display: grid; place-items: center; color: var(--text); } .gr-ar i svg { width: 13px; height: 13px; }
  .gr-ar:active { transform: scale(.95); }
  .gr-inc-dur { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 48px; padding: 0; color: inherit; text-align: left; flex-shrink: 0; }
  .gr-inc-dur b { flex: 1; font: 600 17px "Unbounded", "Onest", sans-serif; letter-spacing: -.055em; }
  .gr-inc-dur span { font-size: 14.5px; color: var(--muted); } .gr-inc-dur b, .gr-inc-dur span { white-space: nowrap; }
  @media (max-width: 359px) { .gr-inc-dur b { font-size: 14px; } .gr-inc-dur span { font-size: 13px; } }
  .gr-inc-dur svg { width: 18px; height: 18px; color: var(--muted); transition: transform .3s; flex-shrink: 0; }
  .gr-inc-dur[aria-expanded="true"] svg { transform: rotate(180deg); }
  .gr-inc-liste { overflow: auto; scrollbar-width: none; overscroll-behavior: contain; min-height: 0; margin-bottom: 6px; }
  .gr-inc-liste[hidden], .gr-inc-liste:not([hidden]) ~ .gr-inc-renk, .gr-inc-liste:not([hidden]) ~ .gr-inc-dug { display: none; }
  .gr-inc:has(.gr-inc-liste:not([hidden])) .gr-inc-ip { opacity: 0; } .gr-inc-alt:has(.gr-inc-liste:not([hidden])) { max-height: 48%; }
  .gr-inc-liste::-webkit-scrollbar, .gr-gar::-webkit-scrollbar, .gr-raf::-webkit-scrollbar { display: none; }
  .gr-inc.uc .gr-inc-sahne { z-index: 1; } .gr-inc.uc .gr-inc-dev { z-index: 0; }
  .gr-inc-sahne canvas { position: absolute; left: 0; top: -84px; width: 100%; height: calc(100% + 84px); display: block; outline: none; -webkit-mask: linear-gradient(transparent, #000 60px calc(100% - 46px), transparent); mask: linear-gradient(transparent, #000 60px calc(100% - 46px), transparent); } .gr-inc-sahne canvas:focus-visible { outline: 2px solid currentColor; outline-offset: -6px; border-radius: 28px; }
  .gr-inc-ip { position: absolute; left: 0; right: 0; bottom: 12px; text-align: center; font-size: 14.5px; font-weight: 500; pointer-events: none; transition: opacity .3s; } .gr-inc-ip.git { opacity: 0; }
  .gr-inc.uc .gr-inc-dug { grid-template-columns: repeat(3, auto); } .gr-inc.uc .gr-inc-dug button { padding: 0 6px; gap: 7px; font-size: 14.5px; }
  .gr-inc-dug { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; flex-shrink: 0; }
  .gr-inc-dug button { height: 52px; border-radius: 19px; display: flex; align-items: center; justify-content: center; gap: 9px; background: rgba(var(--on), .07); color: inherit; font-weight: 600; font-size: 15.5px; transition: background .2s, color .2s; }
  .gr-inc-dug button svg { width: 22px; height: 22px; }
  .gr-inc-dug button.on { background: var(--ana); color: var(--ana-ink); }
  .gr-inc-dug button:active { transform: scale(.97); }
  .gr-par { display: flex; align-items: center; gap: 12px; padding: 8px 0; }
  .gr-par + .gr-par { border-top: 1px solid rgba(var(--on), .08); }
  .gr-par i { width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0; display: grid; place-items: center; font-weight: 600; font-size: 12.5px; font-style: normal; color: var(--muted); background: rgba(var(--on), .07); }
  .gr-par i svg { width: 15px; height: 15px; }
  .gr-par.ok i { background: #1B1B23; color: #fff; }
  .gr-par.simdi i { color: var(--text); background: none; box-shadow: inset 0 0 0 2px var(--text); }
  .gr-par span { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .gr-par b { font-size: 14.5px; font-weight: 600; } .gr-par small { font-size: 12.5px; color: var(--muted); }
  .gr-par:not(.ok):not(.simdi) b { color: var(--muted); }
  .device .gr-inc { border-radius: 47px; }
  /* Pencere ya da inceleme açıkken ana ekrandaki araba animasyonları durur */
  body:has(.modal.open) .gr *, body:has(.gr-inc) .gr * { animation-play-state: paused !important; }

  /* garaj: kepenkli oda (tam ekran) */
  #garaj-modal { display: block; padding: 0; }
  #garaj-modal .garaj-sheet { position: absolute; inset: 0; max-width: none; max-height: none; height: 100%; margin: 0; padding: 0; gap: 0; border-radius: 0; overflow: hidden; background: linear-gradient(var(--pop-2), var(--bg-b) 78%); box-shadow: none; transform: none; transition: opacity .18s ease; }
  #garaj-icerik { --zem: var(--bg-b); flex: 1; min-height: 0; display: flex; flex-direction: column; }
  .gr-oda { position: relative; flex: none; overflow: hidden; }
  .gr-oda-ic { position: absolute; left: 50%; top: 0; width: 390px; height: 462px; margin-left: -195px; transform-origin: 50% 0; }
  .gr-oda-ic > svg { position: absolute; left: -500px; top: 0; overflow: visible; -webkit-mask: linear-gradient(#000 76%, transparent 98%); mask: linear-gradient(#000 76%, transparent 98%); fill: rgb(var(--on)); }
  .gr-oda-tik { position: absolute; left: 62px; top: 206px; width: 270px; height: 190px; padding: 0; border-radius: 40px; }
  .gr-oda .gr-dek { transition: opacity .4s, filter .4s; }
  .gr-oda .gr-dek.kl { opacity: .5; filter: grayscale(1); }
  .gr-fiy { position: absolute; transform: translate(-50%, -50%); height: 30px; padding: 0 10px 0 8px; border-radius: 99px; display: flex; align-items: center; gap: 4px; background: var(--pop); color: var(--text); font: 600 12px "Unbounded", "Onest", sans-serif; letter-spacing: -.04em; white-space: nowrap; box-shadow: 0 0 0 1px rgba(var(--on), .12), 0 6px 14px -4px rgba(0, 0, 0, .4); }
  .gr-fiy::after { content: ""; position: absolute; inset: -9px -6px; }
  .gr-fiy svg { width: 13px; height: 13px; color: #F5B72E; }
  .gr-fiy.onay { background: #F5B72E; color: #33230A; } .gr-fiy.onay svg { color: inherit; }
  .gr-kep { position: absolute; inset: 0; --kr: color-mix(in srgb, var(--citrus) 34%, var(--pop-2)); border-bottom: 9px solid color-mix(in srgb, var(--kr) 45%, #000);
    background: repeating-linear-gradient(0deg, rgba(0, 0, 0, .3) 0 2px, rgba(255, 255, 255, .1) 2px 4px, transparent 4px 19px), var(--kr); box-shadow: 0 12px 22px -6px rgba(0, 0, 0, .5); }
  :root[data-theme="light"] .gr-kep { border-bottom-color: color-mix(in srgb, var(--kr) 72%, #000); background: repeating-linear-gradient(0deg, rgba(0, 0, 0, .13) 0 2px, rgba(255, 255, 255, .4) 2px 4px, transparent 4px 19px), var(--kr); }
  #garaj-modal.open .gr-kep { transform: translateY(calc(-100% + var(--kh, 108px))); transition: transform .85s cubic-bezier(.65, 0, .2, 1) .16s; }
  .gr-kep-bas { position: absolute; left: 0; right: 0; top: 0; height: var(--kh, 108px); padding: 0 16px 16px 22px; display: flex; align-items: flex-end; gap: 14px; }
  .gr-kep-bas h2 { flex: 1; font: 600 26px/44px "Unbounded", "Onest", sans-serif; letter-spacing: -.055em; }
  .gr-kep-bas span { display: flex; align-items: center; gap: 6px; height: 44px; font: 600 15px "Unbounded", "Onest", sans-serif; letter-spacing: -.045em; font-variant-numeric: tabular-nums; }
  .gr-kep-bas span svg { width: 18px; height: 18px; color: #F5B72E; }
  :root[data-theme="light"] .gr-kep-bas span svg { color: #C98A00; }
  .gr-kep-bas button { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; padding: 0; color: var(--text); background: color-mix(in srgb, var(--bg-a) 55%, transparent); }
  .gr-kep-bas button svg { width: 20px; height: 20px; }
  .gr-oda-alt { position: absolute; z-index: 1; left: 22px; right: 22px; bottom: 4px; display: flex; align-items: center; justify-content: space-between; }
  .gr-seg { display: flex; padding: 3px; border-radius: 99px; background: color-mix(in srgb, var(--bg-a) 70%, rgb(var(--on)) 14%); }
  .gr-seg button, .gr-ince { height: 36px; padding: 0 15px; border-radius: 99px; font-weight: 600; font-size: 13.5px; color: var(--muted); }
  .gr-seg button.on { background: var(--ana); color: var(--ana-ink); }
  .gr-ince { display: flex; align-items: center; gap: 5px; height: 42px; color: var(--text); margin-left: auto; padding-right: 0; }
  .gr-ince svg { width: 16px; height: 16px; }
  .gr-gar { flex: 1; min-height: 0; overflow: auto; scrollbar-width: none; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 16px 22px calc(26px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; }
  .gr-ust { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
  .gr-ust b { font: 600 19px "Unbounded", "Onest", sans-serif; letter-spacing: -.055em; font-variant-numeric: tabular-nums; } .gr-ust span { font-size: 15px; color: var(--muted); } .gr-ust b, .gr-ust span { white-space: nowrap; }
  @media (max-width: 359px) { .gr-ust b { font-size: 16px; } .gr-ust span { font-size: 13.5px; } }
  .gr-lb { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-top: 20px; font-size: 14.5px; font-weight: 600; }
  .gr-lb span { font-weight: 400; color: var(--muted); }
  .gr-modeller { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin: 4px -8px 0; }
  .gr-mod { position: relative; padding: 0 0 9px; font-size: 12.5px; font-weight: 500; color: var(--muted); text-align: center; border-bottom: 3px solid transparent; }
  .gr-mod img { display: block; width: 100%; aspect-ratio: 340 / 230; object-fit: contain; opacity: .5; transition: opacity .25s; }
  .gr-mod.on { color: var(--text); font-weight: 600; border-color: var(--citrus); } .gr-mod.on img { opacity: 1; }
  .gr-mod.kilit img { filter: grayscale(1); }
  .gr-mod.bak { color: var(--text); font-weight: 600; } .gr-mod.bak img { opacity: 1; filter: none; }
  .gr-mod em { position: absolute; left: 50%; top: 40%; transform: translate(-50%, -50%); display: flex; align-items: center; gap: 3px; height: 24px; padding: 0 8px; border-radius: 99px; background: var(--pop); color: var(--text); font: 600 11px "Unbounded", "Onest", sans-serif; letter-spacing: -.04em; white-space: nowrap; box-shadow: 0 0 0 1px rgba(var(--on), .12); }
  .gr-mod em svg { width: 11px; height: 11px; color: #F5B72E; }
  .gr-mod.onay em { background: #F5B72E; color: #33230A; } .gr-mod.onay em svg { color: inherit; }
  .gr-mod.yok { opacity: .45; }
  .gr-yuk { width: 100%; aspect-ratio: 340 / 230; display: block; }
  .gr-raf { display: flex; gap: 4px; margin: 2px -22px 0; padding: 0 18px; overflow-x: auto; scrollbar-width: none; flex-shrink: 0; }
  .gr-raf button { flex: 0 0 92px; padding: 0; }
  .gr-raf img { display: block; width: 100%; aspect-ratio: 340 / 230; object-fit: contain; }
  .gr-raf-bos { margin-top: 12px; font-size: 14.5px; line-height: 1.45; color: var(--muted); }
  /* Bildirim bu iki ekranda boş yerde dursun: garajda kepenğin altı, incelemede boya adının altı */
  body:not(:has(.gr-inc)):has(#garaj-modal.open) .device .ftoast { top: calc(var(--kh, 108px) + 14px); bottom: auto; }
  body:has(.gr-inc) .device .ftoast { top: calc(var(--kh, 108px) + 116px); bottom: auto; }
  @media (prefers-reduced-motion: reduce) { #garaj-modal.open .gr-kep, .gr-inc { transition-duration: .01s; transition-delay: 0s; } }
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
      new ResizeObserver(anaOlcek).observe(kok); // pencere değil alanın kendisi: gizliyken ya da yerleşim oturmadan ölçülmesin
      const tekrar = () => { if (bekleyen && sahne && kok.offsetParent !== null && document.visibilityState === "visible") guncelle(son.m, son.r); };
      document.addEventListener("visibilitychange", tekrar);
      setInterval(tekrar, 1000);
      setInterval(havaAyarla, 60000);
      document.addEventListener("click", (e) => { if (e.target.closest("#garaj-icerik")) garajTik(e); });
      havaAyarla();
    },
    kod, puan: () => ({ bakiye: bakiye(), sinirsiz: P().sinirsiz, kazanilan: kazanilan(), yazi: puanYaz(bakiye()) }),
    guncelle, olcek: anaOlcek, durum, yeniParca: () => { const g = G(); return Math.max(0, Math.min(TP, Math.floor(aktifDk() / parDk() + 1e-6)) - (g.par || 0)); }, gonder: () => gonder(), garajCiz: () => garajCiz(true), rafCiz: () => garajCiz(), incele, resimKoy,
    // Önizleme / test için
    _test: { ADIMLAR, RENKLER, MODELLER, get adim() { return adim; }, get sahne() { return sahne; },
      TP, BAS, ciz: (p) => { parca = cizilen = p; const [k, kac] = bol(p); adim = k; sahne.ciz(k, kac); etiketCiz(p * parDk()); havaAyarla(); },
      vakit: (v) => { if (v) kok.dataset.sabit = v; else delete kok.dataset.sabit; havaAyarla(); } },
  };
})();
