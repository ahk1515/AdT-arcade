/* ===== DÉCOR : ciel, sol, végétation, ouvrages, eau =====
   Le ciel, les arbres et les maisons viennent de Griffon Arcade, adaptés au tout-terrain. */
const Decor = (() => {
  const T = THREE, { lisse, bruit, fbm, hash, borne } = Relief;
  let graine = 7; const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; }, entre = (a, b) => a + alea() * (b - a);
  const VENT = { value: 0 }, SOLEIL = new T.Vector3(.62, .52, .42).normalize(), LUM = { sol: { value: new T.Color(1, 1, 1) }, dir: { value: new T.Vector3() }, eclat: { value: 0 } };

  function peindre(geo, couleur, variation = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new T.Color(couleur), k = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const v = 1 + (hash(Math.floor(i / 3), n) - .5) * variation; k[i * 3] = c.r * v; k[i * 3 + 1] = c.g * v; k[i * 3 + 2] = c.b * v; }
    g.setAttribute('color', new T.BufferAttribute(k, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g;
  }
  function ciel() {
    const L = 768, h = 384, p = document.createElement('canvas'); p.width = L; p.height = h; const q = p.getContext('2d'), I = q.createImageData(L, h), D = I.data, f5 = (x, z) => bruit(x, z) * .5 + bruit(x * 2.03 + 7, z * 2.03) * .26 + bruit(x * 4.1, z * 4.1 + 3) * .14 + bruit(x * 8.3 + 1, z * 8.3) * .1;
    for (let j = 0; j < h; j++) {
      const e = (.5 - (j + .5) / h) * Math.PI, y = Math.sin(e), c = Math.cos(e);
      for (let i = 0; i < L; i++) {
        const a = ((i + .5) / L - .5) * Math.PI * 2, x = Math.cos(a) * c, z = Math.sin(a) * c, o = (j * L + i) * 4, m = lisse(0, .55, y), sol = Math.max(0, x * SOLEIL.x + y * SOLEIL.y + z * SOLEIL.z);
        let R = 200 - 158 * m, G = 214 - 108 * m, B = 218 - 34 * m; const halo = Math.pow(sol, 7) * .5 + Math.pow(sol, 120) * 1.2; R += halo * 78; G += halo * 58; B += halo * 22;
        if (y > .012) { const k = .62 / (y + .09), n = f5(x * k * 1.5 + 31, z * k * 1.5 + 14), d = lisse(.52, .68, n) * lisse(.012, .12, y), ep = lisse(.55, .85, n), cl = 250 - ep * 92 + Math.pow(sol, 6) * 30; R += (cl - R) * d * .92; G += (cl * .985 - G) * d * .92; B += (cl * .96 - B) * d * .92; }
        D[o] = Math.min(255, R); D[o + 1] = Math.min(255, G); D[o + 2] = Math.min(255, B); D[o + 3] = 255;
      }
    }
    q.putImageData(I, 0, 0); const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, 2048, 1024);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.mapping = T.EquirectangularReflectionMapping; return t;
  }
  function grainSol() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#b4b4b0'; g.fillRect(0, 0, 512, 512);
    const tuile = (x, y, r, f) => { for (const a of [0, x < r ? 512 : x > 512 - r ? -512 : 0]) for (const b of [0, y < r ? 512 : y > 512 - r ? -512 : 0]) { if (a || b || (a === 0 && b === 0)) f(x + a, y + b); } };
    for (let i = 0; i < 900; i++) { const v = Math.floor(entre(120, 215)), q = entre(6, 34); tuile(entre(0, 512), entre(0, 512), q, (x, y) => { const h = g.createRadialGradient(x, y, 0, x, y, q); h.addColorStop(0, `rgba(${v},${v},${v - 4},.35)`); h.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = h; g.fillRect(x - q, y - q, 2 * q, 2 * q); }); }
    for (let i = 0; i < 13000; i++) { const v = Math.floor(entre(70, 250)); g.strokeStyle = `rgba(${v},${v},${v - 12},.42)`; g.lineWidth = entre(.5, 1.5); const x = entre(0, 512), y = entre(0, 512), a = entre(-2.6, 0), l = entre(2, 8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let i = 0; i < 700; i++) { const v = Math.floor(entre(150, 245)), x = entre(4, 508), y = entre(4, 508), q = entre(.8, 3.2); g.fillStyle = 'rgba(30,28,22,.5)'; g.beginPath(); g.ellipse(x + 1, y + 1, q, q * .7, 0, 0, 7); g.fill(); g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.beginPath(); g.ellipse(x, y, q, q * .7, 0, 0, 7); g.fill(); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
  }

  /* ---------- Végétation ---------- */
  function dessinArbre(type) {
    const c = document.createElement('canvas'); c.width = type === 'chene' ? 384 : 256; c.height = 512; const g = c.getContext('2d'), L = c.width, teinte = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
    const branche = (x, y, a, l, w, n) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; g.strokeStyle = teinte(28, 14, 17 + n * 1.5); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); if (n < 4) for (let i = 0; i < 3; i++) branche(X, Y, a + entre(-.75, .75), l * entre(.58, .82), w * .6, n + 1); };
    if (type === 'pin') {
      g.fillStyle = teinte(25, 18, 17); g.fillRect(L / 2 - 6, 60, 12, 452);
      for (let y = 26; y < 462; y += 7) { const l = 10 + (y - 26) * .235 + entre(-10, 10); for (const s of [-1, 1]) for (let k = 0; k < 11; k++) { const t = Math.pow(alea(), .7), x = L / 2 + s * t * l, yy = y + t * l * .32 + entre(-4, 6); g.strokeStyle = teinte(entre(82, 104), entre(14, 23), 21 + 15 * t + 10 * (1 - y / 480) + (s > 0 ? 6 : 0) + entre(-4, 5)); g.lineWidth = entre(1.6, 3.4); g.beginPath(); g.moveTo(x, yy); g.lineTo(x + s * entre(5, 15), yy + entre(3, 11)); g.stroke(); } }
    } else {
      const haut = type === 'peuplier'; branche(L / 2, 512, -Math.PI / 2, haut ? 105 : 118, haut ? 13 : 20, 1); const am = [];
      for (let i = 0; i < (haut ? 34 : 30); i++) { const a = entre(0, 6.28), d = Math.sqrt(alea()); am.push(haut ? [L / 2 + Math.cos(a) * d * 48, 225 + Math.sin(a) * d * 180, entre(24, 42)] : [L / 2 + Math.cos(a) * d * 130, 178 + Math.sin(a) * d * 118, entre(34, 64)]); }
      am.sort((m, n) => n[1] - m[1]); for (const [x, y, q] of am) for (let k = 0; k < (haut ? 150 : 215); k++) { const a = entre(0, 6.28), d = Math.sqrt(alea()) * q, dx = Math.cos(a) * d, dy = Math.sin(a) * d * .8, lum = 31 - dy / q * 13 + dx / q * 7 + (300 - y) * .022 + entre(-4, 5); g.fillStyle = teinte(entre(62, 84), entre(22, 36), Math.max(13, lum)); g.beginPath(); g.ellipse(x + dx, y + dy, entre(1.8, 4.4), entre(1.2, 2.8), entre(0, 3), 0, 7); g.fill(); }
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function matFeuille(map, seuil = .42) {
    const m = new T.MeshLambertMaterial({ map, alphaTest: seuil, side: T.DoubleSide });
    m.onBeforeCompile = s => {
      s.uniforms.vent = VENT; const k = seuil < .4 ? '.34 * position.y' : '.0045 * position.y * position.y';
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float vent;').replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 o = instanceMatrix[3].xyz; float a = vent * 1.7 + o.x * .11 + o.z * .07, raf = .55 + .45 * sin(vent * .6 + o.x * .02 + o.z * .031); transformed.x += (sin(a) + .4 * sin(a * 2.7 + position.x * 2.)) * ${k} * raf; transformed.z += cos(a * .8) * ${k} * raf * .6; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    }; return m;
  }
  function plans(l, h, n) { const L = []; for (let i = 0; i < n; i++) { const g = new T.PlaneGeometry(l, h).translate(0, h / 2, 0), p = g.attributes.position, N = g.attributes.normal; for (let k = 0; k < p.count; k++) N.setXYZ(k, p.getX(k) / l * 1.1, .55 + p.getY(k) / h * .5, .25); g.rotateY(i * Math.PI / n + .3); L.push(g); } return T.mergeGeometries(L); }

  function matBati(grain, tuiles) {
    const m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    m.onBeforeCompile = s => {
      s.uniforms.grain = { value: grain }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde, vNm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMonde = (modelMatrix * vec4(transformed, 1.)).xyz; vNm = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde, vNm; uniform sampler2D grain;').replace('#include <color_fragment>', `#include <color_fragment>
        vec2 q = abs(vNm.y) > .7 ? vMonde.xz : abs(vNm.x) > abs(vNm.z) ? vMonde.zy : vMonde.xy; float e = texture2D(grain, q * .21).r, f = texture2D(grain, q * .035 + .3).r;
        ${tuiles ? 'if (vNm.y > .3) { float r = fract(vMonde.y * 4.2), c = fract((vMonde.x + vMonde.z) * 2.6 + step(.5, fract(vMonde.y * 2.1)) * .5); diffuseColor.rgb *= (.62 + .38 * smoothstep(.0, .35, r)) * (.86 + .14 * smoothstep(.0, .16, c)) * (.5 + .75 * e); } else' : ''} diffuseColor.rgb *= (.42 + .82 * e) * (.52 + .72 * f);`);
    }; return m;
  }
  function maison(l, h, p, mur, toit) {
    const parts = [], boite = (w, y, d, x, yy, z, c) => parts.push(peindre(new T.BoxGeometry(w, y, d).translate(x, yy, z), c, .05)); boite(l, h + 3, p, 0, h / 2 - 1.5, 0, mur);
    const hT = p * .36, L = l / 2 + .4, P = p / 2 + .5, y0 = h - .15, g = new T.BufferGeometry(), v = [[-L, y0, P], [L, y0, P], [L, h + hT, 0], [-L, h + hT, 0], [-L, y0, -P], [L, y0, -P]], f = [0, 1, 2, 0, 2, 3, 5, 4, 3, 5, 3, 2]; g.setAttribute('position', new T.Float32BufferAttribute(f.flatMap(i => v[i]), 3)); g.computeVertexNormals(); parts.push(peindre(g, toit, .16));
    const pg = new T.BufferGeometry(), e = l / 2, q = p / 2; pg.setAttribute('position', new T.Float32BufferAttribute([e, h, q, e, h, -q, e, h + hT * .93, 0, -e, h, -q, -e, h, q, -e, h + hT * .93, 0], 3)); pg.computeVertexNormals(); parts.push(peindre(pg, mur)); boite(.7, 1.6, .7, l * .28, h + hT * .85, -p * .12, '#a8785a');
    const n = Math.max(2, Math.floor(l / 2.6)); for (let s = -1; s <= 1; s += 2) for (let i = 0; i < n; i++) { const x = -l / 2 + (i + .5) * l / n, z = s * (p / 2 + .03); if (i === (s > 0 ? 1 : 0)) boite(1.1, 2.1, .1, x, 1.05, z, '#5c4430'); else { boite(.95, 1.15, .1, x, 1.6, z, '#2f3a3d'); boite(.38, 1.2, .14, x - .7, 1.6, z, '#55645f'); boite(.38, 1.2, .14, x + .7, 1.6, z, '#55645f'); } } return T.mergeGeometries(parts);
  }

  let C = null;                                   // matériaux et textures partagés entre parcours
  function commun() {
    if (C) return C; graine = 7; const grain = grainSol(), mF = ['chene', 'pin', 'peuplier'].map(t => matFeuille(dessinArbre(t)));
    const ch = document.createElement('canvas'); ch.width = 256; ch.height = 128; { const g = ch.getContext('2d'); for (let i = 0; i < 230; i++) { const x = entre(10, 246), h = entre(30, 118) * (1 - Math.pow(Math.abs(x - 128) / 150, 2)), dx = entre(-26, 26), l = entre(34, 58), deg = g.createLinearGradient(0, 128, 0, 128 - h), t0 = entre(56, 82); deg.addColorStop(0, `hsl(${t0},24%,33%)`); deg.addColorStop(1, `hsl(${t0 - 8},${entre(18, 30)}%,${l + 4}%)`); g.strokeStyle = deg; g.lineWidth = entre(1, 2.4); g.beginPath(); g.moveTo(x, 130); g.quadraticCurveTo(x + dx * .2, 128 - h * .6, x + dx, 128 - h); g.stroke(); } }
    const th = new T.CanvasTexture(ch); th.colorSpace = T.SRGBColorSpace;
    /* Sol : herbe, terre battue, boue et parois, mélangés selon la nature du terrain. */
    const mSol = new T.MeshLambertMaterial({ color: '#fff' }); mSol.onBeforeCompile = s => {
      Object.assign(s.uniforms, { grain: { value: grain }, vent: VENT, uDir: LUM.dir, uEclat: LUM.eclat, uSol: LUM.sol });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 nature; varying vec4 vNat; varying vec3 vMonde, vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNat = nature; vMonde = position; vNo = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vNat; varying vec3 vMonde, vNo; uniform sampler2D grain; uniform float vent, uEclat; uniform vec3 uDir, uSol; float fBoue;')
        .replace('#include <map_fragment>', `
        vec2 p = vMonde.xz; float d = length(vViewPosition), pr = 1. - smoothstep(30., 120., d);
        float g0 = texture2D(grain, p * .52).r, g1 = texture2D(grain, p * .19 + .37).r, g2 = texture2D(grain, p * .031).r, g3 = texture2D(grain, p * .0052 + .6).r, g4 = texture2D(grain, p * .0013).r;
        float n = (g1 - .68) * 1.1 + (g0 - .68) * .8 * pr, pi = smoothstep(.3, .62, vNat.x + n * .55), raide = smoothstep(.86, .74, vNo.y + n * .12); fBoue = smoothstep(.3, .6, vNat.y + n * .7);
        vec3 h = mix(vec3(.165, .2, .085), vec3(.36, .29, .155), smoothstep(.6, .78, g3 * .6 + g2 * .4)); h = mix(h, vec3(.115, .15, .06), smoothstep(.66, .8, g4)); h *= .55 + .72 * g1 * (.6 + .6 * g0); h = mix(h, h * vec3(1.15, .95, .7), smoothstep(.7, .85, g2));
        vec3 t = mix(vec3(.40, .315, .19), vec3(.50, .42, .29), smoothstep(.55, .8, g2)); t *= .42 + .5 * g1 + .42 * g0; vec3 paroi = vec3(.27, .2, .12) * (.4 + .5 * g1 + .5 * g0);
        vec3 b = vec3(.085, .058, .034) * (.45 + .7 * g1 + .5 * g0); vec3 c = mix(h, t, max(pi, 0.)); c = mix(c, paroi, raide * (1. - fBoue)); c = mix(c, b, fBoue); c *= 1. - .62 * vNat.z;
        { float o = texture2D(grain, p * .0007 + vent * .0006, 5.).r + .5 * texture2D(grain, p * .0016 + vent * .0009, 4.).r; c *= mix(.76, 1.06, smoothstep(.92, 1.12, o)); }
        diffuseColor.rgb = c * 1.5;`)
        .replace('#include <opaque_fragment>', `{ vec3 V = normalize(vViewPosition), H = normalize(V + uDir); float rel = (texture2D(grain, vMonde.xz * .9).r - .68), sp = pow(max(0., dot(normalize(normal + vec3(rel, 0., rel) * .5), H)), 42.), fr = pow(1. - max(0., dot(normal, V)), 3.); float fl = smoothstep(.62, .8, texture2D(grain, vMonde.xz * .07).r + .02) * .8; outgoingLight = mix(outgoingLight, outgoingLight * .55, fBoue * fl); outgoingLight += fBoue * fl * (sp * uEclat * .4 + fr * uEclat * .13) * vec3(.95, .96, .94); }\n#include <opaque_fragment>`);
    };
    /* Eau trouble : reflets du ciel et rides. */
    const mEau = new T.MeshStandardMaterial({ color: '#3d3a28', roughness: .1, metalness: 0, transparent: true, opacity: .86 }); mEau.onBeforeCompile = s => { s.uniforms.vent = VENT; s.uniforms.uChar = C.uChar; s.uniforms.grain = { value: grain }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMonde = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde; uniform float vent; uniform vec4 uChar; uniform sampler2D grain;\nvec2 ride(vec2 p, vec2 d, float k, float w){ return d * cos(dot(p, d) * k + vent * w); }').replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        { vec2 p = vMonde.xz; p += .7 * vec2(sin(p.y * .37 + vent * .3), sin(p.x * .29 - vent * .23)); vec2 g = ride(p, vec2(.8, .6), 2.1, 1.6) + ride(p, vec2(-.5, .86), 3.4, 2.1) * .8 + ride(p, vec2(.97, -.24), 6.3, 3.2) * .6 + ride(p, vec2(-.9, -.43), 10.1, 4.1) * .4; g *= .35 + .65 * smoothstep(-.6, .9, sin(p.x * .21 + vent * .35) + sin(p.y * .17 - vent * .28)); vec2 e = vMonde.xz - uChar.xy; float r = length(e); g += normalize(e + .001) * cos(r * 3.2 - vent * 7.) * uChar.z * 6. * exp(-r * .16) * smoothstep(1., 3.5, r); vec3 nm = normalize(vec3(-g.x * .035, 1., -g.y * .035)); normal = normalize((viewMatrix * vec4(nm, 0.)).xyz); }`).replace('#include <color_fragment>', `#include <color_fragment>
 { float r = length(vMonde.xz - uChar.xy), k = texture2D(grain, vMonde.xz * .23 + vent * .02).r + texture2D(grain, vMonde.zx * .41 - vent * .03).r; float ec = uChar.z * smoothstep(1.28, 1.5, k + .22 * smoothstep(5., 2., r)) * smoothstep(6.4, 2.6, r) ; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .62, .55), ec * .75); diffuseColor.a = mix(diffuseColor.a, .95, ec); }`); };
    return C = { grain, mF, th, mSol, mEau, uChar: { value: new T.Vector4() }, ciel: ciel(), mBati: matBati(grain, true), mBeton: matBati(grain, false), gP: [plans(5.4, 6.4, 4), plans(3.6, 6.8, 3), plans(3.2, 7.4, 3)], gL: [plans(5.2, 6.2, 2), plans(3.6, 7, 2)], gB: plans(5.4, 6.4, 3).translate(0, -1.9, 0), gH: plans(1.05, .5, 2), mH: matFeuille(th, .3), index: {} };
  }

  function indexCarreau(n, pas) {                  // triangles d'un carreau, avec jupes contre les fentes
    const k = n + '/' + pas; if (C.index[k]) return C.index[k]; const I = [], W = n + 1, S = W * W; for (let j = 0; j < n; j += pas) for (let i = 0; i < n; i += pas) { const o = j * W + i, a = o + pas, b = o + W * pas, d = b + pas; I.push(o, b, a, a, b, d); }
    for (let i = 0; i < n; i += pas) { const j = i + pas; for (const [a, b, c] of [[i, j, 0], [n * W + j, n * W + i, 1], [j * W, i * W, 2], [i * W + n, j * W + n, 3]]) { const A = S + c * W + (c < 2 ? a % W : Math.floor(a / W)), B = S + c * W + (c < 2 ? b % W : Math.floor(b / W)); I.push(a, b, A, b, B, A); } }
    return C.index[k] = new T.BufferAttribute(new Uint16Array(I), 1);
  }
  function carreau(f) {
    const n = f.n, W = n + 1, N = W * W + 4 * W, pos = new Float32Array(N * 3), nor = new Int8Array(N * 3), nat = new Uint8Array(N * 4); let lo = 1e9, hi = -1e9;
    for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k++) { const o = (j + 1) * f.W + i + 1, y = f.H[o], dx = f.H[o - 1] - f.H[o + 1], dz = f.H[o - f.W] - f.H[o + f.W], l = Math.hypot(dx, 2 * f.p, dz); pos[k * 3] = f.x + i * f.p; pos[k * 3 + 1] = y; pos[k * 3 + 2] = f.z + j * f.p; nor[k * 3] = dx / l * 127; nor[k * 3 + 1] = 2 * f.p / l * 127; nor[k * 3 + 2] = dz / l * 127; for (let c = 0; c < 4; c++) nat[k * 4 + c] = f.col[k * 4 + c]; if (y < lo) lo = y; if (y > hi) hi = y; }
    const j0 = f.t * .05 + .6; for (let i = 0; i <= n; i++) [i, n * W + i, i * W, i * W + n].forEach((a, c) => { const b = W * W + c * W + i; for (let q = 0; q < 3; q++) { pos[b * 3 + q] = pos[a * 3 + q]; nor[b * 3 + q] = nor[a * 3 + q]; } pos[b * 3 + 1] -= j0; for (let q = 0; q < 4; q++) nat[b * 4 + q] = nat[a * 4 + q]; });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3, true)); g.setAttribute('nature', new T.BufferAttribute(nat, 4, true)); g.setIndex(indexCarreau(n, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(f.x + f.t / 2, (lo + hi) / 2, f.z + f.t / 2), Math.hypot(f.t * .7072, (hi - lo) / 2 + j0));
    const m = new T.Mesh(g, C.mSol); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData = { f, pas: 1 }; return m;
  }

  const AMB = {                                    // brume : couleur, début, fin ; lumière du ciel, soleil, fond, teinte, reflets, éclat
    jour: ['#bccbd2', 160, 2600, 2.15, 4.1, .92, '#fff0d8', .6, 1], dore: ['#d8b98a', 80, 1900, 1.7, 4.7, .9, '#ffc88c', .55, 1.1], brume: ['#a3abad', 18, 330, 2.0, 1.1, .7, '#f1ead9', .5, 1.5], nuit: ['#0c1420', 30, 480, .5, .75, .08, '#9fb8e6', .1, .2] };

  /* Assemble un parcours. suite(p) reçoit l'avancement de 0 à 1. */
  async function construire(scene, R, Q, lumiere, suite = () => { }) {
    commun(); graine = 1000 + (R.P.graine || 1) * 37; const G = new T.Group(); scene.add(G); const pause = () => new Promise(r => setTimeout(r)), jeter = [], obj = new T.Object3D();
    { let t = performance.now(); for (let i = 0; i < R.feuilles.length; i++) { R.remplir(R.feuilles[i]); if (performance.now() - t > 40) { suite(i / R.feuilles.length * .6); await pause(); t = performance.now(); } } }
    const carreaux = R.feuilles.map(f => { const m = carreau(f); G.add(m); jeter.push(m.geometry); return m; }); suite(.7); await pause();
    const mur = scene.userData.lum ||= (() => { const hemi = new T.HemisphereLight('#cdd9e2', '#7d7558', 1.75), s = new T.DirectionalLight('#ffe6ba', 3.5); s.castShadow = true; s.shadow.mapSize.set(Q.ombre, Q.ombre); s.shadow.bias = -.0005; s.shadow.normalBias = .05; Object.assign(s.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 190 }); scene.add(hemi, s, s.target); return { hemi, s }; })(), { hemi, s: soleil } = mur;

    /* Ouvrages de franchissement */
    const beton = [], bois = []; for (const d of R.dalles) {
      const pose = g => g.rotateY(d.cap).translate(d.x, 0, d.z); if (d.genre === 'rondin') { bois.push(pose(peindre(new T.CylinderGeometry(d.r, d.r * .96, d.w, 12, 1).rotateZ(Math.PI / 2), '#7a5d3f', .3)).translate(0, d.haut - d.r, 0)); for (const e of [-1, 1]) bois.push(pose(peindre(new T.CircleGeometry(d.r * .96, 12).rotateY(e * Math.PI / 2).translate(e * (d.w / 2 + .01), 0, 0), '#c7a778')).translate(0, d.haut - d.r, 0)); continue; }
      const h = d.haut - d.bas; beton.push(pose(peindre(new T.BoxGeometry(d.w, h, d.l), '#b9b5a8', .04)).translate(0, d.haut - h / 2, 0)); const petit = d.l < 1.5; for (const e of petit ? [0] : [-1, 1]) for (let i = 0; i < Math.round(d.w / .8); i++) beton.push(pose(peindre(new T.BoxGeometry(.8, .012, petit ? .26 : .3).translate(-d.w / 2 + .4 + i * .8, 0, e * (d.l / 2 - .2)), i % 2 ? '#e8e3d2' : '#d9571a')).translate(0, d.haut + .004, 0)); if (!petit) for (const e of [-1, 1]) for (let i = 0; i < Math.round(d.w / .8); i++) beton.push(pose(peindre(new T.BoxGeometry(.8, .3, .012).translate(-d.w / 2 + .4 + i * .8, 0, e * d.l / 2), i % 2 ? '#e8e3d2' : '#d9571a')).translate(0, d.haut - .15, 0));
    }
    for (const L of [beton, bois]) if (L.length) { const g = T.mergeGeometries(L), m = new T.Mesh(g, C.mBeton); m.castShadow = m.receiveShadow = true; G.add(m); jeter.push(g); }
    for (const e of R.eaux) { const g = new T.PlaneGeometry(e.w, e.l).rotateX(-Math.PI / 2), m = new T.Mesh(g, C.mEau); m.rotation.y = e.cap; m.position.set(e.x, e.y, e.z); m.receiveShadow = true; m.renderOrder = 1; G.add(m); jeter.push(g); }

    /* Hameaux, loin de la piste */
    const murs = ['#cfc3a8', '#b9ab8e', '#c6baa0', '#bfb091'], toits = ['#8f5a47', '#784434', '#94604c', '#6d4a3d'], bati = [], batis = []; const [bx0, bx1, bz0, bz1] = R.boite;
    for (let h = 0; h < 4; h++) { let cx, cz, k = 0; do { cx = entre(bx0 - 190, bx1 + 190); cz = entre(bz0 - 190, bz1 + 190); } while ((R.eloigne(cx, cz) < 95 || R.eloigne(cx, cz) > 210) && k++ < 80); if (k >= 80) continue; for (let i = 0; i < 6; i++) { const a = entre(0, 6.28), d = 6 + i * 6, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (R.eloigne(x, z) < 70 || batis.some(b => Math.hypot(b[0] - x, b[1] - z) < 15)) continue; batis.push([x, z]); bati.push(maison(entre(8, 15), alea() < .4 ? 5.5 : 3.6, entre(6, 8), murs[i % 4], toits[(i * 3 + h) % 4]).rotateY(entre(0, 6.28)).translate(x, R.sol(x, z), z)); } }
    if (bati.length) { const g = T.mergeGeometries(bati), m = new T.Mesh(g, C.mBati); m.castShadow = m.receiveShadow = true; G.add(m); jeter.push(g); } suite(.78); await pause();

    /* Cibles d'exercice : silhouettes de char en contreplaqué */
    const cibles = []; if (R.P.cibles) for (let i = 0; i < R.P.cibles; i++) { const s = 95 + (R.long - 150) * (i + .5) / R.P.cibles; let best = null, note = -1e9; for (let e = 0; e < 24; e++) { const c = R.point(borne(s + entre(-10, 18), 0, R.long - 4), (i + e) % 2 ? entre(18, 42) : -entre(18, 42)), y = R.sol(c.x, c.z), v = R.point(Math.max(8, s - 55), 0); let vu = 0; for (let k = 1; k < 12; k++) { const t = k / 12; if (R.sol(v.x + (c.x - v.x) * t, v.z + (c.z - v.z) * t) < v.y + 2 + (y + 1.2 - v.y - 2) * t) vu++; } const n = vu * 3 + y * .1 - (R.eloigne(c.x, c.z) < 14 ? 60 : 0) + alea(); if (n > note) { note = n; best = { x: c.x, z: c.z, y, s, cap: Math.atan2(v.x - c.x, v.z - c.z), vue: v }; } } best.y = R.sol(best.x, best.z); cibles.push(best); }
    const degage = (x, z, m) => { for (const c of cibles) { const dx = c.vue.x - c.x, dz = c.vue.z - c.z, l = dx * dx + dz * dz, t = borne(((x - c.x) * dx + (z - c.z) * dz) / l, 0, 1); if (Math.hypot(x - c.x - dx * t, z - c.z - dz * t) < 5 + m * t) return false; } return true; };

    /* Arbres et buissons, rangés par secteurs pour n'afficher que le visible */
    const lots = new Map(), props = [], semer = (genre, x, z, s, e, prop) => { const near = prop ? 1 : 0, k = genre + '|' + near + '|' + (near ? Math.floor(x / 70) + ',' + Math.floor(z / 70) : Math.floor((Math.atan2(x - R.centre[0], z - R.centre[1]) / 6.2832 + .5) * 7.99)); if (!lots.has(k)) lots.set(k, { genre, near, L: [] }); const o = { x, z, s, e, a: entre(0, 6.28), prop }; lots.get(k).L.push(o); return o; };
    const libre = (x, z, r) => batis.every(b => Math.hypot(b[0] - x, b[1] - z) > r + 7), bois2 = (x, z) => fbm(x * .013 + 70 + (R.P.graine || 0), z * .013 + 11);
    for (let i = 0, n = 0; n < Q.arbres && i < 40000; i++) { const s = entre(-10, R.long + 40), c = alea() < .5 ? 1 : -1, t = c * (10.5 + Math.pow(alea(), 1.6) * 80), p = R.point(s, t), d = R.eloigne(p.x, p.z), b = bois2(p.x, p.z); if (R.eaux.some(e => Math.hypot(p.x - e.x, p.z - e.z) < 48) && d < 42) continue; if (!libre(p.x, p.z, 3)) continue; const r = R.surface(p.x, p.z); if (r[0] > 20 || r[1] > 20) continue; let vraie = 1e9; { const a = Math.max(0, Math.round(s / R.PAS) - 180), b2 = Math.min(R.V.n, a + 360); for (let j = 0; j < R.V.n; j += 10) vraie = Math.min(vraie, (R.V.x[j] - p.x) ** 2 + (R.V.z[j] - p.z) ** 2); vraie = Math.sqrt(vraie); } if (vraie < 10) continue; if (b < .5 && alea() < .72) continue;
      if (alea() < .42) { const q = entre(.26, .5); semer(3, p.x, p.z, q * 1.2, .8, { masse: .2, r: 1 }); } else { if (!degage(p.x, p.z, 3)) continue; const g = b > .58 ? (alea() < .6 ? 1 : 0) : [0, 0, 2, 1][Math.floor(alea() * 4)]; semer(g, p.x, p.z, entre(.85, 1.6), entre(.9, 1.2), { masse: 1, r: .7 }); } n++; }
    for (let i = 0, n = 0; n < Q.loin && i < 30000; i++) { const x = entre(bx0 - 620, bx1 + 620), z = entre(bz0 - 620, bz1 + 620), d = R.eloigne(x, z); if (d < 92 || (bois2(x * .6, z * .6) < .54 && alea() < .95) || !libre(x, z, 5)) continue; semer(alea() < .5 ? 5 : 4, x, z, entre(1.2, 2.2), entre(.9, 1.25)); n++; }
    const couleur = new T.Color(), geoF = [C.gP[0], C.gP[1], C.gP[2], C.gB, C.gL[0], C.gL[1]], matF = [C.mF[0], C.mF[1], C.mF[2], C.mF[0], C.mF[0], C.mF[1]];
    for (const { genre, near, L } of lots.values()) { const m = new T.InstancedMesh(geoF[genre], matF[genre], L.length); L.forEach((p, i) => { p.y = R.sol(p.x, p.z) - .15; obj.position.set(p.x, p.y, p.z); obj.rotation.set(0, p.a, 0); obj.scale.set(p.s, p.s * p.e, p.s); obj.updateMatrix(); m.setMatrixAt(i, obj.matrix); const v = .85 + hash(p.x, p.z) * .4, u = hash(p.z, p.x) * .22; m.setColorAt(i, couleur.setRGB(v * (1 + u), v, v * (.95 - u * .4))); if (p.prop) props.push({ ...p.prop, x: p.x, y: p.y, z: p.z, a: p.a, sx: p.s, sy: p.s * p.e, m, i, chute: 0, arbre: genre !== 3 }); }); m.computeBoundingSphere(); m.castShadow = !!near; G.add(m); } suite(.9); await pause();

    /* Piquets de balisage, bottes de paille, caisses : tout s'écrase */
    { const pq = [], paille = [], caisse = []; for (let s = 10; s < R.long - 30; s += 9) for (const c of [-1, 1]) { const p = R.point(s, c * 7.6), T0 = R.V.L[R.V.tr[Math.min(R.V.n - 1, Math.round(s / R.PAS))]]; if (T0.t === 'gue' || T0.t === 'fosse') continue; pq.push({ x: p.x, z: p.z, a: p.cap, masse: .02, r: .1 }); } for (const T0 of R.V.L) if (T0.t === 'virage' && Math.abs(T0.a) > 40) for (let i = 0; i < 6; i++) { const p = R.point(T0.s0 + T0.l * (.3 + i * .12), Math.sign(T0.a) * entre(8.6, 9.8)); paille.push({ x: p.x, z: p.z, a: entre(0, 3), masse: .3, r: .9 }); } for (let i = 0; i < 26; i++) { const p = R.point(entre(30, R.long - 50), (alea() < .5 ? -1 : 1) * entre(8.5, 12)); caisse.push({ x: p.x, z: p.z, a: entre(0, 3), masse: .15, r: .6 }); }
      const mPeint = C.mPeint ||= new T.MeshLambertMaterial({ vertexColors: true }), gPq = C.gPq ||= T.mergeGeometries([peindre(new T.CylinderGeometry(.035, .045, 1.25, 6).translate(0, .55, 0), '#d8cfb8'), peindre(new T.CylinderGeometry(.05, .05, .3, 6).translate(0, 1.05, 0), '#e2611c')]), gPa = C.gPa ||= peindre(new T.CylinderGeometry(.72, .72, 1.25, 16).rotateZ(Math.PI / 2).translate(0, .7, 0), '#c9ab5f', .22), gCa = C.gCa ||= T.mergeGeometries([peindre(new T.BoxGeometry(1.15, .7, .8).translate(0, .35, 0), '#5d6442', .08), peindre(new T.BoxGeometry(1.19, .07, .84).translate(0, .62, 0), '#474d33'), peindre(new T.BoxGeometry(1.19, .07, .84).translate(0, .1, 0), '#474d33')]);
      for (const [g, L] of [[gPq, pq], [gPa, paille], [gCa, caisse]]) { if (!L.length) continue; const m = new T.InstancedMesh(g, g === gPa ? C.mBeton : mPeint, L.length); L.forEach((p, i) => { p.y = R.hauteur(p.x, p.z) - .03; obj.position.set(p.x, p.y, p.z); obj.rotation.set(0, p.a, 0); obj.scale.set(1, 1, 1); obj.updateMatrix(); m.setMatrixAt(i, obj.matrix); props.push({ ...p, sx: 1, sy: 1, m, i, chute: 0, leger: g !== gPa }); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); G.add(m); } }
    /* Portes : deux jalons, et un portique à l'arrivée */
    const portes = R.portes.map(p => { const g = new T.Group(), mat = new T.MeshLambertMaterial({ vertexColors: true }), L = []; for (const c of [-1, 1]) { const q = R.point(p.s, c * 5.6), y = R.hauteur(q.x, q.z), h = p.arrivee ? 6.2 : 3; for (let i = 0; i < 6; i++) L.push(peindre(new T.CylinderGeometry(p.arrivee ? .13 : .07, p.arrivee ? .13 : .07, h / 6, 8).translate(c * 5.6, y - p.y + h * (i + .5) / 6, 0), i % 2 ? '#f0ead8' : '#e05a18')); if (!p.arrivee) L.push(peindre(new T.BoxGeometry(.62, .62, .04).rotateZ(Math.PI / 4).translate(c * 5.6, y - p.y + 3.15, 0), '#e05a18')); }
      const m = new T.Mesh(T.mergeGeometries(L), mat); m.castShadow = true; g.add(m); jeter.push(m.geometry, mat); if (p.arrivee) { const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const k = c.getContext('2d'); k.fillStyle = '#e9e4d2'; k.fillRect(0, 0, 1024, 128); k.fillStyle = '#d9571a'; k.fillRect(0, 0, 1024, 12); k.fillRect(0, 116, 1024, 12); k.fillStyle = '#1a1c16'; k.font = '800 92px "Saira Condensed",sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('ARRIVÉE', 512, 68); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; for (const e of [0, Math.PI]) { const b = new T.Mesh(new T.PlaneGeometry(11.2, 1.4), new T.MeshLambertMaterial({ map: t })); b.position.y = 5.5; b.rotation.y = e; b.position.z = e ? -.02 : .02; g.add(b); jeter.push(b.geometry, b.material); } jeter.push(t); }
      g.position.set(p.x, p.y, p.z); g.rotation.y = p.cap; G.add(g); return { ...p, g, mat, passee: 0 }; });
    cibles.forEach(c => { const g = new T.Group(), f = '#c2581f', L = [new T.BoxGeometry(3.4, .75, .07).translate(0, 1.0, 0), new T.BoxGeometry(1.8, .55, .07).translate(-.1, 1.65, 0), new T.BoxGeometry(1.7, .12, .07).translate(1.5, 1.72, 0)].map(b => peindre(b, f)); L.push(peindre(new T.CircleGeometry(.3, 18).translate(0, 1.25, .045), '#f3eddb'), peindre(new T.CircleGeometry(.13, 14).translate(0, 1.25, .05), '#1b1b18')); for (const x of [-1.2, 1.2]) L.push(peindre(new T.BoxGeometry(.09, 1.1, .09).translate(x, .5, -.08), '#7b664a')); const m = new T.Mesh(T.mergeGeometries(L), C.mPeint); m.castShadow = true; g.add(m); g.position.set(c.x, c.y, c.z); g.scale.setScalar(1.35); g.rotation.y = c.cap; G.add(g); jeter.push(m.geometry); c.g = g; c.touche = 0; c.chute = 0; });

    /* Tapis d'herbe : il suit le char, on ne déplace que les touffes qui changent de côté */
    const TU = Q.tapis, NH = Q.herbe, herbe = new T.InstancedMesh(C.gH, C.mH, NH), H = new Float32Array(NH * 6); herbe.frustumCulled = false; herbe.receiveShadow = true; G.add(herbe); for (let i = 0; i < NH; i++) { H[i * 6] = alea() * TU; H[i * 6 + 1] = alea() * TU; H[i * 6 + 2] = entre(.7, 1.7); H[i * 6 + 3] = entre(0, 6); H[i * 6 + 4] = H[i * 6 + 5] = 1e9; }
    let hx = 1e9, hz = 1e9, curseur = NH; function tapis(x, z, tout) { if (Math.hypot(x - hx, z - hz) > 3) { hx = x; hz = z; curseur = 0; } if (curseur >= NH) return; const fin = tout ? NH : Math.min(NH, curseur + 900); let ch = 0; for (let i = curseur; i < fin; i++) { const o = i * 6, X = H[o] + Math.round((hx - H[o]) / TU) * TU, Z = H[o + 1] + Math.round((hz - H[o + 1]) / TU) * TU; if (X === H[o + 4] && Z === H[o + 5]) continue; H[o + 4] = X; H[o + 5] = Z; const s = R.surface(X, Z), r = s[0] > 95 || s[1] > 60 ? 0 : H[o + 2] * (1 - s[0] / 190); obj.position.set(X, R.sol(X, Z) - .03, Z); obj.rotation.set(0, H[o + 3], 0); obj.scale.set(r, r, r); obj.updateMatrix(); herbe.setMatrixAt(i, obj.matrix); ch = 1; } curseur = fin; if (ch) herbe.instanceMatrix.needsUpdate = true; }

    const a = AMB[lumiere]; scene.fog = new T.Fog(a[0], a[1], a[2]); scene.background = lumiere === 'brume' ? new T.Color('#a3abad') : C.ciel; scene.backgroundIntensity = a[5]; hemi.intensity = a[3]; soleil.intensity = a[4]; soleil.color.set(a[6]); LUM.eclat.value = a[8]; C.mEau.envMapIntensity = lumiere === 'nuit' ? .08 : lumiere === 'brume' ? .8 : .9; C.mEau.envMap = lumiere === 'brume' ? C.gris : C.bleu; const S = SOLEIL.clone(); if (lumiere === 'dore') S.set(.72, .3, .5).normalize(); hemi.color.set(lumiere === 'nuit' ? '#7f97c4' : '#cdd9e2');
    const vd = new T.Vector3(); let tri = 11;
    /* À chaque image : ombres centrées sur le char, finesse du sol selon la distance */
    function suivre(p, cam) { const e = 60 / Q.ombre * 4, cx = Math.round(p.x / e) * e, cz = Math.round(p.z / e) * e; soleil.position.set(cx, p.y, cz).addScaledVector(S, 95); soleil.target.position.set(cx, p.y, cz); LUM.dir.value.copy(vd.copy(S).transformDirection(cam.matrixWorldInverse)); tapis(p.x, p.z); if (++tri % 12 === 0) for (const m of carreaux) { const f = m.userData.f; if (f.n < 32) continue; const d = Math.hypot(cam.position.x - f.x - f.t / 2, cam.position.z - f.z - f.t / 2) - f.t * .7, k = f.n === 64 ? (d < Q.fin ? 1 : d < Q.fin * 2.6 ? 2 : 4) : d < f.t * Q.fin * .035 ? 1 : d < f.t * Q.fin * .09 ? 2 : 4; if (k !== m.userData.pas) { m.userData.pas = k; m.geometry.setIndex(indexCarreau(f.n, k)); } } }
    const couche = new T.Matrix4(), axe = new T.Vector3(), rot = new T.Quaternion(), rot2 = new T.Quaternion(), pos = new T.Vector3(), ech = new T.Vector3(), HAUT = new T.Vector3(0, 1, 0), tombants = [];
    /* Le char renverse ce qu'il touche. Renvoie la masse heurtée. */
    function heurter(E) { let m = 0; const F = E.avant, L = E.gauche; for (const p of props) { if (p.chute) continue; const dx = p.x - E.p[0], dz = p.z - E.p[2]; if (dx * dx + dz * dz > 22) continue; const a = dx * F[0] + dz * F[2], b = dx * L[0] + dz * L[2]; if (Math.abs(a) > 3.5 + p.r * .5 || Math.abs(b) > 1.8 + p.r * .5) continue; p.chute = .001; const s = Math.sign(E.vit) || 1; p.dx = F[0] * s + L[0] * b * .25; p.dz = F[2] * s + L[2] * b * .25; const l = Math.hypot(p.dx, p.dz); p.dx /= l; p.dz /= l; p.v = 1.2 + Math.abs(E.vit) * .22; tombants.push(p); m = Math.max(m, p.masse); heurter.x = p.x; heurter.y = p.y; heurter.z = p.z; } return m; }
    function chutes(dt) { for (let i = tombants.length - 1; i >= 0; i--) { const p = tombants[i]; p.v += dt * (p.arbre ? 3 : 9); p.chute = Math.min(1.5, p.chute + p.v * dt); axe.set(p.dz, 0, -p.dx); rot.setFromAxisAngle(axe, p.chute).multiply(rot2.setFromAxisAngle(HAUT, p.a)); pos.set(p.x + p.dx * (p.leger ? p.chute * 1.2 : 0), p.y - (p.arbre ? .1 : 0) * p.chute, p.z + p.dz * (p.leger ? p.chute * 1.2 : 0)); ech.set(p.sx, p.sy * (p.arbre ? 1 : 1 - p.chute * .3), p.sx * (p.leger || p.arbre ? 1 : 1 - p.chute * .25)); p.m.setMatrixAt(p.i, couche.compose(pos, rot, ech)); p.m.instanceMatrix.needsUpdate = true; if (p.chute >= 1.5) tombants.splice(i, 1); } for (const c of cibles) if (c.touche && c.chute < 1.5) { c.chute = Math.min(1.5, c.chute + dt * 4); c.g.rotation.x = -c.chute; } }
    function redresser() { tombants.length = 0; for (const p of props) if (p.chute) { p.chute = 0; obj.position.set(p.x, p.y, p.z); obj.rotation.set(0, p.a, 0); obj.scale.set(p.sx, p.sy, p.sx); obj.updateMatrix(); p.m.setMatrixAt(p.i, obj.matrix); p.m.instanceMatrix.needsUpdate = true; } for (const c of cibles) { c.touche = c.chute = 0; c.g.rotation.x = 0; } for (const p of portes) { p.passee = 0; p.mat.color.set('#fff'); } }
    suite(1);
    return { G, R, suivre, heurter, chutes, redresser, portes, cibles, props, soleil, amb: a, tapis, animer(dt) { VENT.value += dt; }, eau(x, z, v) { C.uChar.value.set(x, z, v, 0); }, liberer() { scene.remove(G); G.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); jeter.forEach(j => j.dispose()); } };
  }
  return { construire, commun, SOLEIL, VENT };
})();
