// Hafif 3B araç görüntüleyici: kütüphane yok, WebGL2. Yalnızca bir şey hareket ederken çizer; dururken işlemci ve pil harcamaz.
(() => {
  // Malzeme: [ortam, dağılım, parlama, parlama keskinliği]
  const PAINT = "#B8141E", MD = { matte: [.46, .56, 0, 1], satin: [.46, .56, .14, 10], metal: [.52, .56, .38, 14], paint: [.44, .60, .55, 40], gloss: [.42, .58, .5, 26], rubber: [.5, .5, .07, 5], chrome: [.52, .56, .8, 20], flat: [1, 0, 0, 1], altin: [.36, .70, .85, 14], krom: [.34, .74, .95, 18] };
  const LAMBA = "#E6EEFA #F2F5FF #DFE8F4 #AFC0D6 #D9E3F2 #F2F6FF #A7B0BC #B8C4D6 #F4ECC4 #DCE6F3 #EEF4FD #B8C6D8 #FFF6D6 #F2E6B8 #FFFFFF", STOP = "#C8101A #FF8A80 #C4141D #CF131C";   // farlar açılınca parlayan camlar
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  // Yarım gövde ve tek tekerlek saklanır; T = (x kayması, y yönü) ile aynalanıp çoğaltılır
  const VS = `#version 300 es
  precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec2 o; layout(location=2) in float m; layout(location=3) in float q; layout(location=4) in float t;
  uniform mat4 VP; uniform mat4 PM[16]; uniform float S,kay; uniform vec2 T,aral; uniform vec2 yeni; out vec3 n; out vec3 w; flat out int mi; flat out int pi;
  void main(){ float no=t>127.5?t-128.+kay:t; mi=0; pi=0; n=w=vec3(0); if(no<aral.x||no>=aral.y){ gl_Position=vec4(2.,2.,2.,1.); return; }
    vec3 a=vec3(o,1.-abs(o.x)-abs(o.y)); if(a.z<0.) a.xy=(1.-abs(a.yx))*vec2(a.x>=0.?1.:-1.,a.y>=0.?1.:-1.);
    pi=int(q+.5); mi=int(m+.5); mat4 M=PM[pi]; vec4 g=M*vec4(p/S,1.); g.x+=T.x; g.y*=T.y; if(no==yeni.x)g.z+=yeni.y; n=mat3(M)*a; n.y*=T.y; w=g.xyz; gl_Position=VP*g; }`;
  const FS = `#version 300 es
  precision highp float; in vec3 n; in vec3 w; flat in int mi; flat in int pi; uniform sampler2D K; uniform vec3 L,E; uniform int sec,on,arka; uniform float isik,boyaX;
  layout(location=0) out vec4 c; layout(location=1) out vec4 b;
  vec2 okt(vec3 v){ v/=abs(v.x)+abs(v.y)+abs(v.z); return v.z<0.?(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.):v.xy; }
  void main(){ vec3 N=normalize(n), V=normalize(E-w); if(dot(N,V)<0.) N=-N; vec4 k=texelFetch(K,ivec2(mi,0),0), d=texelFetch(K,ivec2(mi,1),0); vec2 o3=texelFetch(K,ivec2(mi,2),0).rg; float lam=o3.r;
    if(o3.g>.5){ float as=1.-smoothstep(boyaX-.09,boyaX+.09,w.x); k.rgb=mix(k.rgb,vec3(.70,.72,.745),as); d=mix(d,vec4(.46,.56,.14,.2),as); }      // astar: boya sırası gelene kadar
    vec3 H=normalize(L+V);
    float l=max(0.,dot(N,L)); l=mix(l,smoothstep(.10,.9,l),.5); float f=d.x+d.y*l, s=d.z*pow(max(0.,dot(N,H)),d.w*51.), r=0.;
    if(d.z>.45){ vec3 R=reflect(-V,N); r=smoothstep(.0,.08,R.z)*(1.-smoothstep(.13,.25,R.z))*.10+smoothstep(.48,.57,R.z)*(1.-smoothstep(.68,.80,R.z))*.09; if(d.z>.75) r*=2.4; }
    if(k.a<1.) s*=.3; vec3 t=k.rgb*f+s*.5+r; if(pi==sec) t+=.10;
    if(lam>0.&&(pi==on||pi==arka)) t=mix(t,lam>.7?vec3(1.,.97,.84):vec3(1.,.16,.12),isik*(lam>.7?1.:.85));
    float a=1.; if(k.a<1.){ a=min(.92,k.a+s+pow(1.-max(0.,dot(N,V)),3.)*.35); t+=r*1.2; }
    c=vec4(t*a,a); b=vec4(okt(N)*.5+.5,float(pi+1)/32.,float(mi+1)/255.); }`;
  const VQ = `#version 300 es
  out vec2 u; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); u=p; gl_Position=vec4(p*2.-1.,0,1); }`;
  // Mürekkep: dış hat ve parça sınırı kalın, keskin kenar orta, renk sınırı ince
  const FQ = `#version 300 es
  precision highp float; in vec2 u; uniform sampler2D A,B,Z; uniform vec2 px; uniform float yak,uzk,orto; uniform vec4 hat; uniform float gizli,tire; out vec4 c;
  float dz(vec2 p){ float z=texture(Z,p).r; return orto>.5?yak+z*(uzk-yak):yak*uzk/(uzk-z*(uzk-yak)); }
  vec3 ac(vec4 b){ vec2 o=b.xy*2.-1.; vec3 a=vec3(o,1.-abs(o.x)-abs(o.y)); if(a.z<0.) a.xy=(1.-abs(a.yx))*vec2(a.x>=0.?1.:-1.,a.y>=0.?1.:-1.); return normalize(a); }
  void main(){ vec4 a=texture(A,u); float d=dz(u); vec2 X=vec2(px.x,0),Y=vec2(0,px.y); float l=dz(u-X),r=dz(u+X),o=dz(u+Y),y=dz(u-Y), m=min(d,min(min(l,r),min(o,y)));
    float g=smoothstep(.012,.03,max(abs(l+r-2.*d),abs(o+y-2.*d))/m)*.92; vec4 b=texture(B,u);
    if(b.a>0.){ vec4 q[4]=vec4[4](texture(B,u-X),texture(B,u+X),texture(B,u+Y),texture(B,u-Y)); vec3 N=ac(b); float t=1.;
      for(int i=0;i<4;i++) if(q[i].a>0.){ t=min(t,dot(N,ac(q[i]))); if(abs(q[i].z-b.z)>.01) g=max(g,.72); if(abs(q[i].w-b.w)>.002) g=max(g,.26); } g=max(g,(1.-smoothstep(.25,.72,t))*.46); }
    if(m>uzk*.9) g=0.; if(hat.a>0.){ float k=hat.a>1.?1.:step(fract((gl_FragCoord.x*.8+gl_FragCoord.y)*tire),.62); float gor=max(a.a,max(max(texture(A,u-X).a,texture(A,u+X).a),max(texture(A,u+Y).a,texture(A,u-Y).a))); g=smoothstep(.3,.7,g)*min(1.,hat.a)*k*mix(gizli,1.,gor); c=vec4(hat.rgb*g,g); return; } c=mix(a,vec4(.045,.038,.052,1.),g); }`;      // hat: henüz takılmamış parçanın teknik çizimi
  const VZ = `#version 300 es
  precision highp float; uniform mat4 VP; out vec2 g; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; g=p*5.6; gl_Position=VP*vec4(g,-.002,1); }`;
  const FZ = `#version 300 es
  precision highp float; in vec2 g; uniform vec2 yari; uniform float kal,isik,halka; uniform vec3 cizgi; uniform vec4 vurgu; layout(location=0) out vec4 c; layout(location=1) out vec4 b;
  float k(vec2 p,vec2 h,float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
  float hz(float y0){ vec2 q=vec2(g.x-yari.x,g.y-y0); float w=.30+q.x*.34, u=1.-clamp(q.x/2.6,0.,1.); return q.x<0.?0.:smoothstep(0.,.55,q.x)*u*u*(1.-smoothstep(w*.12,w,abs(q.y))); }
  // Gölge + döner platform: derece çizgileri arabayla birlikte döner, halkanın boyalı kısmı arabanın ne kadarının bittiğini gösterir
  void main(){ float s=(1.-smoothstep(-.55,.38,k(g,yari,.3)))*.55*kal, r=length(g), w=max(fwidth(r),.004), an=atan(g.y,g.x)/6.2831853, uz=abs(fract(an*72.+.5)-.5)*.0872665*r, bas=mix(2.38,2.30,step(abs(fract(an*12.+.5)-.5),.05));
    float cz=(1.-smoothstep(.006,.006+w,uz))*smoothstep(bas-w,bas,r)*(1.-smoothstep(2.42,2.42+w,r))*.42, dol=step(fract(an),vurgu.a)*step(.001,vurgu.a), hl=(1.-smoothstep(mix(.009,.021,dol),mix(.009,.021,dol)+w,abs(r-2.5)))*mix(.36,1.,dol);
    float L=max(max(cz,hl),(1.-smoothstep(2.49,2.5,r))*.05)*halka, a=L+s*(1.-L); vec4 z=vec4(mix(cizgi,vurgu.rgb,dol*step(.4,hl))*L,a);
    float i=min(.62,hz(.62)+hz(-.62))*isik; c=z*(1.-i)+vec4(vec3(1.,.95,.74)*i,i); b=vec4(0); }`;

  const ç = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return o; };
  const tasi = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const don = (e, a) => { const m = tasi(0, 0, 0), c = Math.cos(a), s = Math.sin(a), [i, j] = e === "z" ? [0, 1] : [2, 0]; m[i * 5] = m[j * 5] = c; m[i * 4 + j] = s; m[j * 4 + i] = -s; return m; };
  const mentese = (p, e, a) => ç(ç(tasi(...p), don(e, a)), tasi(-p[0], -p[1], -p[2]));
  const TEKER = ["teker_fl", "teker_rl", "teker_fr", "teker_rr"], kok = (p) => p.replace(/(kapi_.)[lr]$|teker_..$/, (t, k) => k || "teker"), sagda = (p) => /^(kapi_.|teker_.)r$/.test(p);
  // Parçala: her parçanın gideceği yön (sol taraf; sağ taraf aynalanır)
  const YON = { govde: [0, 0, 1], cam: [0, 0, 1.35], kaput: [.35, 0, 1.45], on: [.75, 0, .12], arka: [-.75, 0, .12], motor: [.15, 0, .55], egzoz: [-.2, 0, -.05], susp: [0, 0, .08], sasi: [0, 0, 0], ic: [0, 0, .42], ekstra: [0, 0, 1.6], kapi_f: [.1, .75, .25], kapi_r: [-.15, .75, .25], teker: [0, .62, 0] };

  // Dosya: gzip( başlık + farkları saklanmış köşeler + dizinler ), bkz. uretim/uret.py → aktar
  async function yukle(url) {
    const r = await fetch(url); if (!r.ok) throw new Error(url + " " + r.status);
    const h = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), n = new DataView(h).getUint32(0, true), u = JSON.parse(new TextDecoder().decode(new Uint8Array(h, 4, n))), s = new Uint8Array(h, 4 + n);
    const N = u.v, V = new Uint8Array(N * 12), S = new Int16Array(V.buffer), t = u.n.reduce((a, b) => a + b), I = new Uint16Array(t), b = N * 11, c = (z) => (z >>> 1) ^ -(z & 1), o = [0, 0, 0, 0, 0];
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < 3; k++) S[i * 6 + k] = o[k] = (o[k] + c(s[k * 2 * N + i] | s[(k * 2 + 1) * N + i] << 8)) << 16 >> 16;
      for (let k = 3; k < 5; k++) { o[k] = (o[k] + c(s[(k + 3) * N + i])) << 24 >> 24; V[i * 12 + k + 3] = o[k]; }
      for (let k = 8; k < 11; k++) V[i * 12 + k] = s[k * N + i];
    }
    for (let i = 0, e = 0; i < t; i++) { I[i] = e - (s[b + i] | s[b + t + i] << 8); if (I[i] >= e) e = I[i] + 1; }
    return { ...u, V, S, I, boy: Math.max(...u.parca.map((p) => u.kutu[p][3])) - .12 };
  }

  const YAK = 1, UZK = 28;
  // Çizici: ekran kartıyla konuşan tek yer. Dönen ekran da, ana ekran da, küçük resimler de bunu kullanır.
  // ortakMi: farklı boyda çizimler aynı alanı paylaşır; alan yalnızca büyür, her boy değişiminde baştan kurulmaz
  function Cizer(cv, ortakMi) {
    const gl = cv.getContext("webgl2", { antialias: false, premultipliedAlpha: true, powerPreference: "low-power" }); if (!gl) return null;
    let P, Q, Z, bos, fb, W, H, kartlar; const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("3B çizim hazırlanamadı"); const u = {}; return { p, u: (n) => (u[n] ??= gl.getUniformLocation(p, n)) }; };
    function hazirla() { P = prog(VS, FS); Q = prog(VQ, FQ); Z = prog(VZ, FZ); bos = gl.createVertexArray(); fb = null; W = H = 0; kartlar = new Map(); }
    function kart(u) {   // aracı ekran kartına bir kez yükler
      let g = kartlar.get(u); if (g) return g; const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, u.V, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, u.I, gl.STATIC_DRAW);
      [[3, gl.SHORT, false, 0], [2, gl.BYTE, true, 6], [1, gl.UNSIGNED_BYTE, false, 8], [1, gl.UNSIGNED_BYTE, false, 9], [1, gl.UNSIGNED_BYTE, false, 10]].forEach(([n, t, z, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, z, 12, o); });
      kartlar.set(u, g = { vao, pal: gl.createTexture(), boya: "" }); return g;
    }
    function boyala(g, u, b, m) {   // malzeme paleti: 1. satır renk, 2. satır ışık tepkisi, 3. satır far/stop ve boyalı yüzey işareti
      const k = b + m; if (g.boya === k) return; g.boya = k; const C = new Uint8Array(3072); u.mat.forEach(([h, ml, a], i) => { const by = h === PAINT, d = MD[by ? m : ml] || MD.flat, r = by ? b : hex(h); C.set([...r, a].map((x) => x * 255), i * 4); C.set([d[0] * 255, d[1] * 255, d[2] * 255, d[3] * 5], 1024 + i * 4); C[2048 + i * 4] = LAMBA.includes(h) ? 255 : STOP.includes(h) ? 128 : 0; C[2049 + i * 4] = by ? 255 : 0; });
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, C); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);
    }
    function hedef(w, h) {
      if (ortakMi) { w = Math.max(w, W); h = Math.max(h, H); }
      if (w === W && h === H) return; W = cv.width = w; H = cv.height = h; if (fb) { gl.deleteFramebuffer(fb.f); fb.t.forEach((t) => gl.deleteTexture(t)); }
      const tx = (i) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, i, W, H); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v); return x; };
      const f = gl.createFramebuffer(), t = [tx(gl.RGBA8), tx(gl.RGBA8), tx(gl.DEPTH_COMPONENT24)]; gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.DEPTH_ATTACHMENT].forEach((a, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, a, gl.TEXTURE_2D, t[i], 0)); fb = { f, t };
    }
    /* s: { veri, w, h, o: CSS pikseli başına nokta, M, E, isikYon, K: [sol, sağ parça konumları], boya, mal, isik, zemin: [gölge, platform, yayılma], cizgi: platform çizgi rengi, vurgu: [r, g, b, biten oran], sec, orto, boyaX, yeni: [parça no, yükseklik],
            kat: [{ aral: [ilk, son) parça no, hat: teknik çizim rengi ya da yok, ort: onu örten parçalar, gizli: örtülünce görünürlük, sehpa }] } */
    function ciz(s) {
      const u = s.veri; hedef(s.w, s.h); gl.activeTexture(gl.TEXTURE0); const g = kart(u), yon = s.isikYon, ll = Math.hypot(...yon), isik = s.isik || 0, [kal, halka, yay] = s.zemin || [1, 1, 0], si = s.sec ? u.parca.indexOf(kok(s.sec)) : -1;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const k of s.kat || [{ aral: [-1, 999] }]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb.f); gl.viewport(0, 0, s.w, s.h); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.depthMask(true); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]); gl.clearBufferfv(gl.DEPTH, 0, [1]); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
        if (!k.hat && kal + halka > 0) { gl.bindVertexArray(bos); gl.useProgram(Z.p); gl.uniformMatrix4fv(Z.u("VP"), false, s.M); gl.uniform2f(Z.u("yari"), u.boy, 1 + yay * .4); gl.uniform1f(Z.u("kal"), kal); gl.uniform1f(Z.u("halka"), halka); gl.uniform3f(Z.u("cizgi"), ...(s.cizgi || [1, 1, 1])); gl.uniform4f(Z.u("vurgu"), ...(s.vurgu || [1, 1, 1, 0])); gl.uniform1f(Z.u("isik"), isik * (1 - yay)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        gl.enable(gl.DEPTH_TEST); gl.useProgram(P.p); gl.bindVertexArray(g.vao); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.pal); boyala(g, u, s.boya, s.mal || "paint"); gl.uniform1i(P.u("K"), 0); gl.uniformMatrix4fv(P.u("VP"), false, s.M); gl.uniform1f(P.u("S"), u.olcek); gl.uniform3f(P.u("L"), yon[0] / ll, yon[1] / ll, yon[2] / ll); gl.uniform3f(P.u("E"), ...s.E); gl.uniform1f(P.u("isik"), isik);
        gl.uniform1i(P.u("on"), u.parca.indexOf("on")); gl.uniform1i(P.u("arka"), u.parca.indexOf("arka")); gl.uniform1f(P.u("boyaX"), s.boyaX ?? -99); gl.uniform2f(P.u("yeni"), ...(s.yeni || [-9, 0])); let sy = 0, yn = -1;
        const L = gecis(u, s.E, s.K); if (k.sehpa) L.unshift([u.n[0] + u.n[1] + u.n[2] + u.n[3] + u.n[4], u.n[5], 0, 1, 0, 0]);
        const dok = (aral) => { gl.uniform2f(P.u("aral"), ...aral); for (const [o, n, x, y, sag, saydam, tk] of L) {
          if (saydam && k.hat) break; if (saydam && !sy) { sy = 1; gl.enable(gl.BLEND); gl.depthMask(false); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]); } if (yn !== sag) gl.uniformMatrix4fv(P.u("PM"), false, s.K[yn = sag]);
          gl.uniform1f(P.u("kay"), tk != null ? tk * 5 : sag); gl.uniform2f(P.u("T"), x, y); gl.uniform1i(P.u("sec"), si < 0 || tk != null && TEKER[tk] !== s.sec || s.sec.startsWith("kapi") && sagda(s.sec) !== !!sag ? -1 : si); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, o * 2);
        } }; dok(k.aral);
        if (k.ort) { gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.ZERO); gl.depthMask(false); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(0, 14000); dok(k.ort); gl.disable(gl.POLYGON_OFFSET_FILL); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }   // takılı parçaların arkasında kalan çizgiler gizlenir
        gl.depthMask(true); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(Q.p); gl.bindVertexArray(bos); ["A", "B", "Z"].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, fb.t[i]); gl.uniform1i(Q.u(n), i); });
        gl.uniform2f(Q.u("px"), .62 * s.o / W, .62 * s.o / H); gl.uniform1f(Q.u("yak"), YAK); gl.uniform1f(Q.u("uzk"), UZK); gl.uniform1f(Q.u("orto"), s.orto ? 1 : 0); gl.uniform4f(Q.u("hat"), ...(k.hat || [0, 0, 0, 0])); gl.uniform1f(Q.u("gizli"), k.gizli || 0); gl.uniform1f(Q.u("tire"), 38.44 * s.o / s.w); gl.viewport(0, 0, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, s.w, s.h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
      }
    }
    hazirla(); return { cv, gl, ciz, hazirla, al: (x, w, h, W2, H2) => x.drawImage(cv, 0, H - h, w, h, 0, 0, W2, H2), kopuk: () => gl.isContextLost(), kapat: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
  }
  // Bir tarafın (0 sol, 1 sağ) bütün parça konumları. d: { ac: açık kapılar, ayrik, teker }
  function konum(G, d, sag) {
    const O = new Float32Array(256), a = d.ayrik || 0, ac = d.ac || {}; G.parca.forEach((p, i) => {
      const y = YON[p] || [0, 0, 0]; let m = tasi(y[0] * a, y[1] * a, y[2] * a), v;
      if (p === "kaput" && (v = ac.kaput)) m = ç(m, mentese(G.mentese.kaput, "y", -v * .95));
      else if (p.startsWith("kapi") && (v = ac[p + (sag ? "r" : "l")])) m = ç(m, mentese(G.mentese[p], "z", -v * 1.08));
      else if (p === "teker" && d.teker) m = ç(m, mentese([G.aks[0], 0, G.aks[2]], "y", d.teker));
      O.set(m, i * 16);
    }); return O;
  }
  // Çizim geçişleri: [ilk dizin, adet, x kayması, y yönü, sağ mı, saydam mı, tekerlek no]
  function gecis(G, E, K) {
    const [a, b, c] = G.n, dx = G.aks[1] - G.aks[0], L = [[0, a, 0, 1, 0, 0], [0, a, 0, -1, 1, 0]];
    for (let k = 0; k < 4; k++) L.push([a, b, k & 1 ? dx : 0, k > 1 ? -1 : 1, +(k > 1), 0, k]);
    L.push([a + b, c, 0, 1, 0, 0]);
    const C = []; for (const [o, n, p, x, y, z, cift] of G.cam) for (let s = 0; s <= cift; s++) { const m = K[s], i = p * 16, q = [0, 1, 2].map((k) => m[i + k] * x + m[i + 4 + k] * y + m[i + 8 + k] * z + m[i + 12 + k]); C.push([Math.hypot(q[0] - E[0], (s ? -q[1] : q[1]) - E[1], q[2] - E[2]), [o, n, 0, s ? -1 : 1, s, 1]]); }
    return L.concat(C.sort((p, q) => q[0] - p[0]).map((x) => x[1]));   // camlar uzaktan yakına
  }
  // Perspektif bakış: [matris, göz]
  function bakis(g, en, kay = 0) {
    const cp = Math.cos(g.pit), E = [g.h[0] + g.uz * cp * Math.cos(g.yaw), g.h[1] + g.uz * cp * Math.sin(g.yaw), g.h[2] + g.uz * Math.sin(g.pit)];
    const f = [0, 1, 2].map((i) => (g.h[i] - E[i]) / g.uz), sl = Math.hypot(f[0], f[1]), s = [f[1] / sl, -f[0] / sl, 0], u = [s[1] * f[2], -s[0] * f[2], s[0] * f[1] - s[1] * f[0]], d = (a) => -(a[0] * E[0] + a[1] * E[1] + a[2] * E[2]);
    const V = new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, d(s), d(u), -d(f), 1]), y = 1 / Math.tan(.24) * Math.min(1, en / 1.24), M = new Float32Array(16);
    M[0] = y / en; M[5] = y; M[9] = -kay; M[10] = -(UZK + YAK) / (UZK - YAK); M[11] = -1; M[14] = -2 * UZK * YAK / (UZK - YAK); return [ç(M, V), E];
  }
  const isikYonu = (yaw) => [.78 * Math.cos(yaw - .12), .78 * Math.sin(yaw - .12), 1];

  function Arac3B(cv, ops = {}) {
    const C = Cizer(cv); if (!C) return null;
    let G = null, istek = 0, son = 0, boya = [PAINT, "paint"], boyaS = hex(PAINT), kopuk = false;
    const goz = { yaw: .72, pit: .42, uz: 8.4, h: [0, 0, .62] }, hed = { yaw: .72, pit: .42, uz: 8.4, h: [0, 0, .62] }, hiz = { x: 0, y: 0 }, UZ = ops.uzak || 8.4;
    const ac = {}, acH = {}, D = { ayrik: 0, teker: 0, isik: 0 }, DH = { ayrik: 0, teker: 0, isik: 0 }; let nit = 1, hareket = false, yavas = 0, sec = null, secT = 0, sayac = 0, cizgi, vurgu;
    const kon = (sag) => konum(G, { ac, ...D }, sag), bak = () => bakis(goz, cv.clientWidth / cv.clientHeight, ops.kay);
    function ciz() {
      if (!G || kopuk || !cv.clientWidth) return; const o = Math.min(2.4, Math.max(2, devicePixelRatio || 1)) * (hareket ? nit : 1), w = Math.max(2, Math.round(cv.clientWidth * o)), h = Math.max(2, Math.round(cv.clientHeight * o)), [M, E] = bak();
      C.ciz({ veri: G, w, h, o: w / cv.clientWidth, M, E, isikYon: isikYonu(goz.yaw), K: [kon(0), kon(1)], boya: boyaS, mal: boya[1], isik: D.isik, zemin: [1 - D.ayrik * .45, 1, D.ayrik], sec, cizgi, vurgu }); sayac++;
    }
    const uyan = () => { if (!istek && !kopuk) { son = performance.now(); istek = requestAnimationFrame(kare); } };
    function kare(t) {
      istek = 0; const ham = t - son, dt = Math.min(.05, ham / 1000 || .016); if (ham > 24 && ham < 200) { if (++yavas > 10 && nit > .55) { nit *= .8; yavas = 0; } } else if (yavas) yavas -= .5;   // telefon yetişemezse hareket sırasında çözünürlüğü düşür
      son = t; const k = 1 - Math.exp(-dt * 9); let hr = false;
      const yak = (o, a, h, e = .0008) => { const d = h - o[a]; if (Math.abs(d) < e) o[a] = h; else { o[a] += d * k; hr = true; } };
      if (!par.size && (Math.abs(hiz.x) > .02 || Math.abs(hiz.y) > .02)) { hed.yaw += hiz.x * dt; hed.pit = sinir(hed.pit + hiz.y * dt); goz.yaw = hed.yaw; goz.pit = hed.pit; const s = Math.exp(-dt * 3.2); hiz.x *= s; hiz.y *= s; hr = true; }
      yak(goz, "yaw", hed.yaw); yak(goz, "pit", hed.pit); yak(goz, "uz", hed.uz, .004); [0, 1, 2].forEach((i) => yak(goz.h, i, hed.h[i], .002)); for (const p in acH) { ac[p] ??= 0; yak(ac, p, acH[p]); } for (const a in DH) yak(D, a, DH[a], .003);
      const bh = hex(boya[0]); if (bh.some((x, i) => x !== boyaS[i])) { boyaS = boyaS.map((x, i) => (Math.abs(bh[i] - x) < .006 ? bh[i] : x + (bh[i] - x) * k)); hr = true; }
      if (secT && t > secT) { secT = 0; sec = null; } if (secT) hr = true; hareket = hr || par.size > 0; ciz(); if (hr) istek = requestAnimationFrame(kare);
    }
    const sinir = (p) => Math.max(.04, Math.min(1.35, p)), yaklas = (u) => Math.max(3, Math.min(UZ * 1.5, u));

    // Dokunma: tek parmak döndürür, iki parmak yakınlaştırır, kısa dokunuş parça seçer
    const par = new Map(); let bas = null, ara = 0, ta = 0; cv.style.touchAction = "none";
    cv.addEventListener("pointerdown", (e) => { try { cv.setPointerCapture(e.pointerId); } catch (h) {} par.set(e.pointerId, [e.clientX, e.clientY]); hiz.x = hiz.y = 0; bas = par.size === 1 ? { t: e.timeStamp, m: 0 } : null; ara = 0; hed.yaw = goz.yaw; hed.pit = goz.pit; });
    cv.addEventListener("pointermove", (e) => {
      const q = par.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; par.set(e.pointerId, [e.clientX, e.clientY]);
      if (par.size === 1) { const o = 5.2 / Math.min(700, cv.clientWidth), dt = Math.max(.004, (e.timeStamp - ta) / 1000); ta = e.timeStamp; hed.yaw -= dx * o; hed.pit = sinir(hed.pit + dy * o * .7); goz.yaw = hed.yaw; goz.pit = hed.pit; if (dt < .1) { hiz.x = hiz.x * .5 - dx * o / dt * .5; hiz.y = hiz.y * .5 + dy * o * .7 / dt * .5; } if (bas) bas.m += Math.abs(dx) + Math.abs(dy); }
      else { const [a, b] = [...par.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ara) hed.uz = goz.uz = yaklas(goz.uz * ara / d); ara = d; }
      uyan();
    });
    const birak = (e) => { if (!par.delete(e.pointerId)) return; ara = 0; if (e.timeStamp - ta > 60) hiz.x = hiz.y = 0; if (e.type === "pointerup" && bas && bas.m < 8 && e.timeStamp - bas.t < 400) { hiz.x = hiz.y = 0; const r = cv.getBoundingClientRect(); dokun((e.clientX - r.left) * cv.clientWidth / r.width, (e.clientY - r.top) * cv.clientHeight / r.height); } bas = null; uyan(); };
    cv.addEventListener("pointerup", birak); cv.addEventListener("pointercancel", birak);
    cv.addEventListener("wheel", (e) => { e.preventDefault(); hed.uz = yaklas(hed.uz * Math.exp(e.deltaY * .0012)); uyan(); }, { passive: false });
    // Telefon ekran kartını geri alırsa (arka planda bekleme) kendini yeniden kurar
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); kopuk = true; cancelAnimationFrame(istek); istek = 0; }); cv.addEventListener("webglcontextrestored", () => { kopuk = false; C.hazirla(); uyan(); });
    const boyut = new ResizeObserver(uyan); boyut.observe(cv);

    // Seçim işlemcide yapılır: ışın ile üçgen kesişimi (yalnız dokunuşta bir kez)
    function dokun(x, y) {
      if (!G) return; const [M, E] = bak(), nx = x / cv.clientWidth * 2 - 1, ny = 1 - y / cv.clientHeight * 2, S = G.olcek, K = [kon(0), kon(1)]; let iyi = Infinity, bul = null;
      for (const [o, n, tx, ty, sag, , tk] of gecis(G, E, K)) {
        const T = tasi(tx, 0, 0); T[5] = ty; const MM = G.parca.map((_, i) => ç(M, ç(T, K[sag].subarray(i * 16, i * 16 + 16)))), c = new Map();
        const at = (v) => { let r = c.get(v); if (!r) { const m = MM[G.V[v * 12 + 9]], a = G.S[v * 6] / S, b = G.S[v * 6 + 1] / S, d = G.S[v * 6 + 2] / S, w = m[3] * a + m[7] * b + m[11] * d + m[15]; c.set(v, r = [0, 1, 2].map((k) => (m[k] * a + m[4 + k] * b + m[8 + k] * d + m[12 + k]) / w)); } return r; };
        for (let i = o; i < o + n; i += 3) { const a = at(G.I[i]), b = at(G.I[i + 1]), d = at(G.I[i + 2]), k = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]); if (!k) continue; const u = ((nx - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (ny - a[1])) / k, v = ((b[0] - a[0]) * (ny - a[1]) - (nx - a[0]) * (b[1] - a[1])) / k; if (u < 0 || v < 0 || u + v > 1) continue; const z = a[2] + u * (b[2] - a[2]) + v * (d[2] - a[2]); if (z < iyi && z > -1) { iyi = z; const p = G.parca[G.V[G.I[i] * 12 + 9]]; bul = tk != null ? TEKER[tk] : p.startsWith("kapi") ? p + (sag ? "r" : "l") : p; } }
      }
      ops.secildi && ops.secildi(bul);
    }

    const api = {
      async goster(url) {
        const u = typeof url === "string" ? await yukle(url) : url; G = u;
        for (const p in ac) ac[p] = acH[p] = 0; for (const a in D) D[a] = DH[a] = 0; sec = null; api.don(); return u;
      },
      boya(c, m = "paint", hemen) { boya = [c, m]; if (hemen) boyaS = hex(c); uyan(); },
      ac(p, v) { acH[p] = v ? 1 : 0; uyan(); }, acik: (p) => !!acH[p], far(v) { DH.isik = v ? 1 : 0; uyan(); },
      parcala(v) { DH.ayrik = v ? 1 : 0; if (v) for (const p in acH) acH[p] = 0; api.don(); }, get parcali() { return !!DH.ayrik; },
      odak(p) {
        const n = kok(p), k = G.kutu[n]; if (!k) return; const s = sagda(p) ? -1 : 1, yanli = p !== n, h = [(k[0] + k[3]) / 2, yanli ? (k[1] + k[4]) / 2 * s : 0, (k[2] + k[5]) / 2], y = YON[n] || [0, 0, 0]; if (TEKER.indexOf(p) & 1 && n === "teker") h[0] += G.aks[1] - G.aks[0];
        if (DH.ayrik) { h[0] += y[0]; h[1] += y[1] * (yanli ? s : 0); h[2] += y[2]; } hed.h = h; hed.uz = Math.max(3.4, Math.min(DH.ayrik ? 9 : 7.6, 2.2 + Math.hypot(k[3] - k[0], yanli ? k[4] - k[1] : 2 * k[4], k[5] - k[2]) * 1.75)) * UZ / 8.4; uyan();
      },
      yon(yaw, pit) { const T = Math.PI * 2; hiz.x = hiz.y = 0; hed.yaw = goz.yaw + ((((yaw - goz.yaw) % T) + T * 1.5) % T) - Math.PI; if (pit != null) hed.pit = pit; uyan(); },
      parlat(p) { sec = p; secT = p ? performance.now() + 420 : 0; uyan(); }, cevir() { DH.teker += Math.PI * 2; uyan(); },
      don() { hed.uz = DH.ayrik ? UZ * 1.33 : UZ; hed.h = [0, 0, DH.ayrik ? 1 : .62]; uyan(); },
      platform(c, v, oran) { cizgi = hex(c); vurgu = [...hex(v), oran]; uyan(); },
      kamera(y, p, u, h) { hed.yaw = goz.yaw = y; hed.pit = goz.pit = p; if (u) hed.uz = goz.uz = u; if (h) { hed.h = h; goz.h = [...h]; } uyan(); }, get kare() { return sayac; }, get bosta() { return !istek; }, dokun, uyan,
      kapat() { cancelAnimationFrame(istek); istek = 0; boyut.disconnect(); kopuk = true; G = null; C.kapat(); },
    };
    return api;
  }
  // Uygulamanın inceleme ekranı: 2B sahneyle aynı komutlar (renk, far, kapi…), parçaya dokununca adını bildirir
  const AD = { govde: "Kaporta", kaput: "Kaput", motor: "Motor", egzoz: "Egzoz", susp: "Süspansiyon", sasi: "Şasi", ic: "Koltuklar", cam: "Camlar", on: "Ön yüz", arka: "Arka yüz", ekstra: "Donanım", kapi_f: "Ön kapı", kapi_r: "Arka kapı", teker: "Tekerlek" };
  function sahne(kap, veri, { boya, renk, secildi, durum }) {
    const cv = document.createElement("canvas"), az = matchMedia("(prefers-reduced-motion: reduce)").matches; cv.tabIndex = 0; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", veri.ad + ", 3B. Ok tuşlarıyla döner."); kap.appendChild(cv);
    const ip = document.createElement("div"); ip.className = "gr-inc-ip"; ip.textContent = "Döndür, parçalara dokun"; kap.appendChild(ip); cv.addEventListener("pointerdown", () => ip.classList.add("git"), { once: true });
    const kapilar = veri.parca.filter((p) => p.startsWith("kapi")).flatMap((p) => [p + "l", p + "r"]); let secili = null, yaw = .72, pit = .36;
    const v = Arac3B(cv, { kay: -.02, uzak: 8.7, secildi(p) {
      const birak = !p || p === secili && !/kaput|kapi/.test(p); secili = birak ? null : p; secildi(birak ? "" : AD[kok(p)]); if (birak) return v.don(); v.parlat(p); v.odak(p); const n = kok(p);
      if (/kaput|kapi/.test(p) && !v.parcali) { const a = !v.acik(p); v.ac(p, a); if (a) p === "kaput" ? v.yon(.55, .62) : v.yon(sagda(p) ? -1 : 1, .34); else v.don(); durum(); }
      else if (n === "teker") { v.cevir(); v.yon(sagda(p) ? -1.25 : 1.25, .16); } else if (p === "arka") v.yon(2.7, .28); else if (p === "on") v.yon(.45, .24);
    } });
    const birak = () => { secili = null; secildi(""); };
    const [c, m] = boya(renk); v.boya(c, m, true); v.goster(veri); v.kamera(az ? .72 : -.55, az ? .36 : .2); if (!az) v.yon(.72, .36);
    cv.addEventListener("keydown", (e) => { const d = { ArrowLeft: [.35, 0], ArrowRight: [-.35, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[e.key]; if (d) { e.preventDefault(); yaw += d[0]; pit = Math.max(.05, Math.min(1.3, pit + d[1])); v.yon(yaw, pit); } });
    return {
      farAcik: false, get kapiAcik() { return kapilar.some((p) => v.acik(p)); }, get parcali() { return v.parcali; }, kapiVar: () => true,
      renk(i) { birak(); v.boya(...boya(i)); }, far(a) { this.farAcik = !!a; v.far(a); if (a && !v.parcali) v.yon(.62, .3); },
      kapi(a) { birak(); if (v.parcali) v.parcala(false); kapilar.forEach((p) => v.ac(p, a)); v.don(); if (a) v.yon(.95, .42); durum(); },
      parcala(a) { birak(); v.parcala(a); durum(); }, platform: v.platform, yoket() { v.kapat(); cv.remove(); }, dekorAyarla() {}, ciz() {}, olcek() {}, patlat() {}, merkez() {}, v,
    };
  }
  // Ana ekran, garaj ve küçük resimler tek ortak çiziciyi kullanır; sonuç düz bir resme kopyalanır, dururken hiçbir şey çalışmaz
  let ortak = null; const cizici = () => { if (!ortak || ortak.kopuk()) ortak = Cizer(document.createElement("canvas"), true); return ortak && !ortak.kopuk() ? ortak : null; };
  // Aracı kareye ortalar: [büyütme, x, y] (araç başına bir kez hesaplanır)
  function cerceve(u, M) {
    if (u.cer) return u.cer; const [a, b, c] = u.n, dx = u.aks[1] - u.aks[0], S = u.olcek, k = [9, 9, -9, -9];
    const gez = (o, n, kx, ky) => { for (let i = o; i < o + n; i += 4) { const v = u.I[i] * 6, x = u.S[v] / S + kx, y = u.S[v + 1] / S * ky, z = u.S[v + 2] / S, w = M[3] * x + M[7] * y + M[11] * z + M[15], X = (M[0] * x + M[4] * y + M[8] * z + M[12]) / w, Y = (M[1] * x + M[5] * y + M[9] * z + M[13]) / w; if (X < k[0]) k[0] = X; if (X > k[2]) k[2] = X; if (Y < k[1]) k[1] = Y; if (Y > k[3]) k[3] = Y; } };
    gez(0, a, 0, 1); gez(0, a, 0, -1); for (let t = 0; t < 4; t++) gez(a, b, t & 1 ? dx : 0, t > 1 ? -1 : 1); gez(a + b, c, 0, 1);
    return (u.cer = [Math.min(1.84 / (k[2] - k[0]), 1.76 / (k[3] - k[1]), 1.45), (k[0] + k[2]) / 2, (k[1] + k[3]) / 2]);
  }
  function resim(veri, [renk, mal], w = 320) {
    const c = cizici(); if (!c) return null; const h = Math.round(w * 230 / 340), g = { yaw: .72, pit: .33, uz: 7.6, h: [0, 0, veri.kutu.govde[5] * .47] }, [M, E] = bakis(g, w / h), K = [konum(veri, {}, 0), konum(veri, {}, 1)], o = document.createElement("canvas"), x = o.getContext("2d"), [b, cx, cy] = cerceve(veri, M); o.width = w; o.height = h;
    for (let i = 0; i < 16; i += 4) { M[i] = b * (M[i] - cx * M[i + 3]); M[i + 1] = b * (M[i + 1] - cy * M[i + 3]); }
    c.ciz({ veri, w: w * 2, h: h * 2, o: w / 100, M, E, isikYon: isikYonu(g.yaw), K, boya: hex(renk), mal, zemin: [1, 0, 0] }); x.imageSmoothingQuality = "high"; c.al(x, w * 2, h * 2, w, h); return o;
  }

  // Ana ekrandaki halka ve garaj odası: 2B sahneyle aynı izometrik bakış ve aynı komutlar, ama araba 3B. Sahne: araba/garaj.js, BAS: adımların ilk parça numaraları
  const KX = -30, KY = -45, KW = 380, KH = 325, ZEMIN = (() => {   // platform
    const R = 2.55, f = (p, z = 0) => `${(155 + (p[1] - p[0]) * 41.569).toFixed(1)} ${(145 + (p[0] + p[1]) * 24 - z * 48).toFixed(1)}`, yay = (r, a, b, z, n = 48) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n).map((t) => f([r * Math.cos(t), r * Math.sin(t)], z)), T = Math.PI * 2, d = (c, y) => `<path class="${c}" d="${y}"></path>`, tam = "M" + yay(R, 0, T, 0, 72).join(" ") + "Z"; let iz = "";
    for (let g = -2.5; g <= 2.5; g += .5) { const h = Math.sqrt(R * R - g * g) - .04; iz += `M${f([g, -h])} ${f([g, h])}M${f([-h, g])} ${f([h, g])}`; }
    return `<svg width="350" height="250" viewBox="0 0 350 250" aria-hidden="true" style="position:absolute;left:0;top:0;overflow:visible">${d("ps", "M" + yay(R, -T / 8, T * 3 / 8, 0).concat(yay(R, T * 3 / 8, -T / 8, -.14)).join(" ") + "Z")}${d("pt", tam)}${d("pg", iz)}${d("pr", tam)}${d("pr2", "M" + yay(R * .82, 0, T, 0, 72).join(" ") + "Z")}</svg>`;
  })();
  function ev(Sahne, { BAS, boya }) {
    const N = BAS.length - 1, TP = BAS[N], eks = (p) => ({ x: 155 + 41.569 * (p[1] - p[0]), y: 145 + 24 * (p[0] + p[1]) - 48 * p[2] }), az = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.visibilityState !== "visible";
    // İzometrik bakış, 2B çizimlerin birebir aynısı; a: arabanın kendi ekseninde dönüşü
    function izo(a) {
      const r = Math.SQRT1_2, sp = 1 / Math.sqrt(3), cp = Math.sqrt(2 / 3), q = 58.788, s = [-r, r, 0], u = [-sp * r, -sp * r, cp], f = [-cp * r, -cp * r, -sp], M = new Float32Array(16);
      for (let i = 0; i < 3; i++) { M[i * 4] = 2 * q * s[i] / KW; M[i * 4 + 1] = 2 * q * u[i] / KH; M[i * 4 + 2] = 2 * f[i] / (UZK - YAK); } M[12] = 2 * (155 - KX) / KW - 1; M[13] = 1 - 2 * (145 - KY) / KH; M[14] = 2 * (9 - YAK) / (UZK - YAK) - 1; M[15] = 1;
      return [ç(M, don("z", a)), [300 * cp * Math.cos(Math.PI / 4 - a), 300 * cp * Math.sin(Math.PI / 4 - a), 300 * sp], isikYonu(Math.PI / 4 + .12 - a)];
    }
    // Her parçanın ekrandaki ortası (kıvılcım orada çıkar) ve arabanın kapladığı kutu
    function olcu(u) {
      if (u.olcu) return u.olcu; const T = Array.from({ length: TP }, () => [0, 0, 0, 0]), k = [1e9, 1e9, -1e9, -1e9], [a, b, c, d, e, f] = u.n, dx = u.aks[1] - u.aks[0], S = u.olcek, gez = (o, n, x, y, kay, say) => { for (let i = o; i < o + n; i += 3) { const v = u.I[i], t = u.V[v * 12 + 10], no = t > 127 ? t - 128 + kay : t, p = [u.S[v * 6] / S + x, u.S[v * 6 + 1] / S * y, u.S[v * 6 + 2] / S], q = T[no]; if (q) { q[0] += p[0]; q[1] += p[1]; q[2] += p[2]; q[3]++; } if (say) { const g = eks(p); k[0] = Math.min(k[0], g.x); k[1] = Math.min(k[1], g.y); k[2] = Math.max(k[2], g.x); k[3] = Math.max(k[3], g.y); } } };
      gez(0, a, 0, 1, 0, 1); gez(0, a, 0, -1, 1, 1); for (let t = 0; t < 4; t++) gez(a, b, t & 1 ? dx : 0, t > 1 ? -1 : 1, t * 5, 1); gez(a + b, c, 0, 1, 0, 1); gez(a + b + c, d + e, 0, 1, 0); gez(a + b + c + d + e, f, 0, 1, 0); return (u.olcu = { T, k });
    }
    const boyaX = (q) => 2.5 - 5.1 * q;
    function Ev(kap, veri, ops) {
      this.veri = veri; this.p = TP; this.d = { bq: 1, isik: 0, kapi: 0, don: ops && ops.oda && !az() ? -1.15 : 0 }; this.h = { bq: 1, isik: 0, kapi: 0, don: 0 }; this.rs = null;
      Sahne.call(this, kap, { floor: ZEMIN, ghost: "", glow: "", L: [] }, ops);
      const g = document.createElement("div"); g.className = "gr-g gr-uc3"; g.innerHTML = `<canvas style="left:${KX}px;top:${KY}px;width:${KW}px;height:${KH}px"></canvas>`.repeat(2); this.ic.insertBefore(g, this.ghost.nextSibling); [this.tuval, this.sira] = g.children; this.sira.className = "sr3"; this.kap3 = g;
      this.tema = new MutationObserver(() => this.yenile()); this.tema.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    }
    Ev.prototype = Object.assign(Object.create(Sahne.prototype), {
      yoket() { this.tema.disconnect(); cancelAnimationFrame(this.raf); this.bitti = true; Sahne.prototype.yoket.call(this); },
      renk(i) { const [c, m] = boya(i); this.mal = m || "paint"; this.rh = hex(c); this.rs ||= this.rh; if (this.tuval) this.canlan(); },
      ciz(k, kac, yeni) {
        this.adim = k; this.kac = kac = kac || 0; this.p = k < N ? BAS[k] + kac : TP; this.h.bq = Math.max(0, Math.min(1, (this.p - BAS[8]) / (BAS[9] - BAS[8]))); if (this.p < TP) this.h.isik = this.d.isik = 0;
        const no = yeni ? BAS[yeni[0]] + yeni[1] : -9; this.dus = yeni && no < BAS[8] && !az() ? { no, t: performance.now() } : null; if (!yeni) this.d.bq = this.h.bq; this.siraCiz(); this.canlan();
      },
      yenile() { if (this.bitti) return; this.bp = null; this.siraCiz(); this.canlan(); },
      hat() { if (this.bp) return this.bp; const k = getComputedStyle(this.ic), c = k.getPropertyValue("--gr-bp").trim(); this.koyu = +k.getPropertyValue("--gr-koyu") || 1;      // koyu: temanın taslak çizgisi kaç kat belirgin
        return (this.bp = /^#[0-9a-f]{6}$/i.test(c) ? hex(c) : [.56, .69, 1]); },
      sahne3(kat, tuval) {
        const c = cizici(); if (!c) return false; const s = (this.s || 1.1) * (this.hizli ? 2 : Math.min(3, Math.max(2, devicePixelRatio || 1))), w = Math.round(KW * s), h = Math.round(KH * s), D = this.d, [M, E, isikYon] = izo(D.don), ac = {}; if (D.kapi) for (const p of ["kapi_f", "kapi_r"]) ac[p + "l"] = ac[p + "r"] = D.kapi;
        let yeni; if (this.dus) { const t = Math.min(1, (performance.now() - this.dus.t) / 600), e = 1 - (1 - t) ** 3 * (1 - 1.7 * t); yeni = [this.dus.no, .75 * (1 - e)]; }
        c.ciz({ veri: this.veri, w, h, o: s, M, E, isikYon, K: [konum(this.veri, { ac }, 0), konum(this.veri, { ac }, 1)], boya: this.rs, mal: this.mal, isik: D.isik, zemin: [this.p ? .5 + .5 * Math.min(1, this.p / BAS[4]) : 0, 0, 0], orto: true, boyaX: D.bq >= 1 ? -99 : boyaX(D.bq), yeni, kat });
        if (tuval.width !== w || tuval.height !== h) { tuval.width = w; tuval.height = h; } const x = tuval.getContext("2d"); x.clearRect(0, 0, w, h); c.al(x, w, h, w, h); return true;
      },
      // Sıradaki parça: ayrı ince katman, nefes alır gibi yanıp söner (yalnız CSS)
      siraCiz() { const yok = this.p >= TP - 1 || this.p >= BAS[8] && this.p < BAS[9] || !!this.ops.bitmis || this.d.don !== this.h.don; this.sira.classList.toggle("x", yok); if (!yok) this.sahne3([{ aral: [this.p, this.p + 1], hat: [...this.hat(), 1.5], ort: [-1, this.p], gizli: .28, sehpa: 1 }], this.sira); },
      cizdir() {
        const p = this.p, son = BAS[Math.min(N, this.adim + 1)], H = this.hat(), sehpa = p < BAS[4], kat = [];
        if (p < BAS[7]) kat.push({ aral: [son, BAS[9]], hat: [...H, (p < BAS[4] ? .34 : .22) * this.koyu] }); const cizgi = this.dus && this.dus.no === p - 1 && performance.now() - this.dus.t < 130;      // yeni parça bir an teknik çizim, sonra gerçek
        kat.push({ aral: [-1, cizgi ? p - 1 : p], sehpa }); if (cizgi) kat.push({ aral: [p - 1, p], hat: [...H, 1.5], sehpa }); if (p < BAS[8] || p >= BAS[9] && p < TP - 1) kat.push({ aral: [p + 1, son], hat: [...H, .5 * this.koyu], ort: [-1, p], sehpa }); return this.sahne3(kat, this.tuval);
      },
      // Yalnız bir şey değişirken çalışır; hedefe varınca durur
      canlan() {
        if (this.raf || this.bitti) return; let once = performance.now();
        const kare = (t) => {
          this.raf = 0; if (this.bitti) return; const hemen = az(), dt = Math.min(.05, Math.max(0, t - once) / 1000), donuyor = this.d.don !== this.h.don; once = t; let sur = false;
          for (const a in this.h) { const f = this.h[a] - this.d[a]; if (hemen || Math.abs(f) < .002) this.d[a] = this.h[a]; else { this.d[a] += f * (1 - Math.exp(-dt * (a === "don" ? 5 : a === "bq" ? 6 : 9))); sur = true; } }
          if (this.rs !== this.rh) { this.rs = this.rs.map((x, i) => x + (this.rh[i] - x) * (1 - Math.exp(-dt * 10))); if (hemen || this.rs.every((x, i) => Math.abs(this.rh[i] - x) < .008)) this.rs = this.rh; else sur = true; }
          if (this.dus) { if (hemen || performance.now() - this.dus.t > 600) this.dus = null; sur = true; } const dondu = donuyor && this.d.don === this.h.don; this.hizli = sur; this.cizdir(); if (dondu) this.siraCiz(); if (sur) this.raf = requestAnimationFrame(kare);
        };
        if (az()) kare(once); else this.raf = requestAnimationFrame(kare);
      },
      olcek(W, H, o) { const s = this.s; Sahne.prototype.olcek.call(this, W, H, o); if (this.s !== s && this.tuval) this.yenile(); },
      sinir() { if (this.kutu) return this.kutu; const b = Sahne.prototype.sinir.call(this), k = olcu(this.veri).k, x0 = Math.min(b.x - b.w / 2, k[0]), y0 = Math.min(b.y - b.h / 2, k[1]), x1 = Math.max(b.x + b.w / 2, k[2]), y1 = Math.max(b.y + b.h / 2, k[3]); return (this.kutu = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }); },
      parMerkez(k, j) { const no = BAS[k] + j; if (no >= BAS[8] && no < BAS[9]) return eks([boyaX((no + 1 - BAS[8]) / (BAS[9] - BAS[8])), .7, .75]); const q = k < N && olcu(this.veri).T[no]; return q && q[3] ? eks([q[0] / q[3], q[1] / q[3], q[2] / q[3]]) : this.merkez(); },
      merkez() { return eks([-.2, 0, 1.1]); },
      far(a) { this.farAcik = !!a; this.h.isik = a ? 1 : 0; this.canlan(); },
      farlar(kez) { const once = this.farAcik; let i = 0; const t = setInterval(() => { this.h.isik = i % 2 ? 0 : 1; this.canlan(); if (++i >= kez * 2) { clearInterval(t); this.far(once); } }, 180); },
      kapi(a) { if (!this.kapiVar() || this.kapiAcik === a) return Promise.resolve(); this.kapiAcik = a; this.h.kapi = a ? 1 : 0; this.canlan(); return new Promise((r) => setTimeout(r, 520)); },
    });
    return Ev;
  }
  let destek; Arac3B.destek = () => { if (destek == null) { const g = typeof DecompressionStream === "function" && document.createElement("canvas").getContext("webgl2"); destek = !!g; if (g) g.getExtension("WEBGL_lose_context")?.loseContext(); } return destek; };
  window.Arac3B = Arac3B; Arac3B.yukle = yukle; Arac3B.sahne = sahne; Arac3B.resim = resim; Arac3B.ev = ev;
})();
