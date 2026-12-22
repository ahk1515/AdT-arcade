/* ===== DÉCOR : relief, ciel, arbres, bâtiments, herbe =====
   Réutilisable tel quel pour les prochains véhicules. */
const Decor = (() => {
  const T = THREE;
  let graine = 7;
  const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  const entre = (a, b) => a + alea() * (b - a);
  const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  function bruit(x, z) {
    const X = Math.floor(x), Z = Math.floor(z), u = lisse(0, 1, x - X), v = lisse(0, 1, z - Z);
    const a = hash(X, Z), b = hash(X + 1, Z), c = hash(X, Z + 1), d = hash(X + 1, Z + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = (x, z) => bruit(x, z) * .55 + bruit(x * 2.1 + 9, z * 2.1) * .3 + bruit(x * 4.3, z * 4.3 + 5) * .15;

  /* Le véhicule roule sur une crête (z de 0 à 480). Autour : une vallée, puis des
     pentes qui font face au tireur entre 600 et 1 800 m. */
  const CRETE = 480, dCrete = (x, z) => Math.hypot(x, z - Math.min(CRETE, Math.max(0, z)));
  const route = z => 9 * Math.sin(z * .013), piste = z => 40 + 7 * Math.sin(z * .028);
  function relief(x, z) {
    const d = dCrete(x, z), w = lisse(20, 29, x) * (1 - lisse(52, 64, x)) * (1 - lisse(0, 60, d - 60));
    return 17 * (1 - lisse(48, 340, d)) + (fbm(x * .0042 + 5, z * .0042) - .5) * 36 * lisse(70, 430, d)
      + lisse(620, 2100, d) * (38 + fbm(x * .0017 + 2, z * .0017 + 9) * 230)
      + w * ((bruit(x * .085, z * .085) - .5) * 2.7 + (bruit(x * .19, z * .19 + 7) - .5) * 1);
  }
  /* Grille fixe : mailles de 4 m sur le parcours, de plus en plus larges au loin. */
  function axe(a, b, fin, max) {
    const L = []; for (let v = a; v <= b + .01; v += fin) L.push(v);
    for (const s of [-1, 1]) { let p = fin, v = s < 0 ? a : b; while (Math.abs(v) < 4200) { p = Math.min(p * 1.11, Math.abs(v) > 1500 ? 420 : max); v += s * p; L.push(v); } }
    return L.sort((m, n) => m - n);
  }
  let X = [], Z = [], H = null;
  function preparerGrille(max) { X = axe(-64, 72, 4, max); Z = axe(-40, 540, 5, max); H = new Float32Array(X.length * Z.length); Z.forEach((z, j) => X.forEach((x, i) => { H[j * X.length + i] = relief(x, z); })); }
  function chercher(L, v) { let a = 0, b = L.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (L[m] <= v) a = m; else b = m - 1; } return a; }
  /* Hauteur exacte du sol dessiné : rien ne flotte, rien ne s'enfonce. */
  function hauteur(x, z) {
    const i = chercher(X, x), j = chercher(Z, z), n = X.length, u = (x - X[i]) / (X[i + 1] - X[i]), v = (z - Z[j]) / (Z[j + 1] - Z[j]), o = j * n + i;
    const a = H[o], b = H[o + 1], c = H[o + n], d = H[o + n + 1]; return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }

  const obstacles = [];           // {x, z, r, haut} : sert à garder les cibles visibles

  function peindre(geo, couleur, variation = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count;
    const c = new T.Color(couleur), k = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = 1 + (hash(Math.floor(i / 3), n) - .5) * variation;
      k[i * 3] = c.r * v; k[i * 3 + 1] = c.g * v; k[i * 3 + 2] = c.b * v;
    }
    g.setAttribute('color', new T.BufferAttribute(k, 3)); g.deleteAttribute('uv');
    return g;
  }

  const VENT = { value: 0 };
  const SOLEIL = new T.Vector3(.8, .5, .28).normalize();
  function ciel() {
    const L = 768, h = 384, p = document.createElement('canvas'); p.width = L; p.height = h; const q = p.getContext('2d'), I = q.createImageData(L, h), D = I.data, f5 = (x, z) => bruit(x, z) * .5 + bruit(x * 2.03 + 7, z * 2.03) * .26 + bruit(x * 4.1, z * 4.1 + 3) * .14 + bruit(x * 8.3 + 1, z * 8.3) * .1;
    for (let j = 0; j < h; j++) {
      const e = (.5 - (j + .5) / h) * Math.PI, y = Math.sin(e), c = Math.cos(e);
      for (let i = 0; i < L; i++) {
        const a = ((i + .5) / L - .5) * Math.PI * 2, x = Math.cos(a) * c, z = Math.sin(a) * c, o = (j * L + i) * 4, m = lisse(0, .55, y), sol = Math.max(0, x * SOLEIL.x + y * SOLEIL.y + z * SOLEIL.z);
        let R = 200 - 158 * m, G = 214 - 108 * m, B = 218 - 34 * m; const halo = Math.pow(sol, 7) * .5 + Math.pow(sol, 120) * 1.2; R += halo * 78; G += halo * 58; B += halo * 22;
        if (y > .012) { const k = .62 / (y + .09), n = f5(x * k * 1.5 + 11, z * k * 1.5 + 4), d = lisse(.52, .68, n) * lisse(.012, .12, y), ep = lisse(.55, .85, n), cl = 250 - ep * 92 + Math.pow(sol, 6) * 30; R += (cl - R) * d * .92; G += (cl * .985 - G) * d * .92; B += (cl * .96 - B) * d * .92; }
        D[o] = Math.min(255, R); D[o + 1] = Math.min(255, G); D[o + 2] = Math.min(255, B); D[o + 3] = 255;
      }
    }
    q.putImageData(I, 0, 0); const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, 2048, 1024);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.mapping = T.EquirectangularReflectionMapping; return t;
  }

  /* Sol : brins, terre et cailloux, dessinés en petit puis répétés. */
  function grainSol() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#b4b4b0'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) { const v = Math.floor(entre(120, 215)), x = entre(0, 512), y = entre(0, 512), q = entre(6, 34), h = g.createRadialGradient(x, y, 0, x, y, q); h.addColorStop(0, `rgba(${v},${v},${v - 4},.35)`); h.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = h; g.fillRect(x - q, y - q, 2 * q, 2 * q); }
    for (let i = 0; i < 15000; i++) { const v = Math.floor(entre(70, 250)); g.strokeStyle = `rgba(${v},${v},${v - 12},.42)`; g.lineWidth = entre(.5, 1.5); const x = entre(0, 512), y = entre(0, 512), a = entre(-2.2, -.9), l = entre(3, 11); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let i = 0; i < 500; i++) { const v = Math.floor(entre(150, 240)), x = entre(0, 512), y = entre(0, 512), q = entre(.8, 2.8); g.fillStyle = 'rgba(30,28,22,.5)'; g.beginPath(); g.ellipse(x + 1, y + 1, q, q * .7, 0, 0, 7); g.fill(); g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.beginPath(); g.ellipse(x, y, q, q * .7, 0, 0, 7); g.fill(); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
  }

  const COTE = 3200, OX = -1600, OZ = -1360;                     // zone peinte, en mètres
  const foret = (x, z) => dCrete(x, z) > 130 && fbm(x * .0052 + 70, z * .0052 + 11) > .565;
  function carte(taille) {
    const N = 512, p = document.createElement('canvas'); p.width = p.height = N; const q = p.getContext('2d'), I = q.createImageData(N, N), D = I.data;
    const A = new T.Color('#76825a'), B = new T.Color('#a29473'), F = new T.Color('#5a6b42'), k = new T.Color(), px = c => Math.round(255 * Math.pow(Math.max(0, c), 1 / 2.2));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = OX + (i + .5) / N * COTE, z = OZ + (j + .5) / N * COTE, o = (j * N + i) * 4; k.copy(A).lerp(B, lisse(.34, .68, fbm(x * .011 + 40, z * .011)));
      k.lerp(F, lisse(.53, .6, fbm(x * .0052 + 70, z * .0052 + 11)) * lisse(110, 150, dCrete(x, z)) * .85); k.lerp(F, lisse(1050, 1400, Math.max(Math.abs(x), Math.abs(z - 240))) * .7); k.multiplyScalar(.92 + bruit(x * .06, z * .06) * .16);
      D[o] = px(k.r); D[o + 1] = px(k.g); D[o + 2] = px(k.b); D[o + 3] = 255;
    } q.putImageData(I, 0, 0);
    const c = document.createElement('canvas'); c.width = c.height = taille; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, taille, taille); g.scale(taille / COTE, taille / COTE); g.translate(-OX, -OZ);
    /* Champs cultivés : parcelles aux sillons visibles à fort grossissement. */
    const teintes = ['#b09a5e', '#bba670', '#74804a', '#69773f', '#867050', '#a09258', '#7d8850', '#7a6a4e'];
    for (let i = 0, n = 0; n < 95 && i < 3000; i++) {
      const x = entre(-1250, 1250), z = entre(-1000, 1500), l = entre(70, 170), h = entre(45, 110), a = Math.round(fbm(x * .0012, z * .0012) * 5) * .42 + (alea() < .5 ? 0 : 1.571);
      if (dCrete(x, z) < 150 || foret(x, z) || foret(x + 40, z) || foret(x, z + 40)) continue; n++;
      g.save(); g.translate(x, z); g.rotate(a); g.globalAlpha = .82; g.fillStyle = teintes[Math.floor(alea() * teintes.length)]; g.fillRect(-l / 2, -h / 2, l, h);
      g.globalAlpha = .16; g.fillStyle = '#4b4424'; for (let y = -h / 2 + 2; y < h / 2; y += 6) g.fillRect(-l / 2, y, l, 2.4); g.globalAlpha = .55; g.strokeStyle = '#6c7a44'; g.lineWidth = 3; g.strokeRect(-l / 2, -h / 2, l, h); g.restore();
    }
    const voie = (pts, w, k, al = 1) => { g.globalAlpha = al; g.strokeStyle = k; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.stroke(); };
    const axeR = []; for (let z = -1300; z <= 1800; z += 12) axeR.push([route(z) + (z > 540 ? (z - 540) * .16 : z < -60 ? (z + 60) * .2 : 0), z]);
    const axeP = []; for (let z = -30; z <= 520; z += 6) axeP.push([piste(z), z]);
    const chem = (a, b) => { const L = []; for (let i = 0; i <= 40; i++) { const t = i / 40; L.push([a[0] + (b[0] - a[0]) * t + Math.sin(t * 9) * 22 * Math.sin(t * 3.14), a[1] + (b[1] - a[1]) * t + Math.sin(t * 7) * 26 * Math.sin(t * 3.14)]); } return L; };
    [chem([6, 240], [620, 330]), chem([-4, 200], [-560, 180]), chem([620, 330], [900, -120]), chem([620, 330], [420, 980]), chem([-560, 180], [-700, 760]), chem([-560, 180], [-420, -520])].forEach(c => { voie(c, 8, '#a2946f', .5); voie(c, 5, '#b3a47e', .9); });
    voie(axeR, 12, '#94875f', .55); voie(axeR, 7, '#ab9d78'); for (const e of [-1.3, 1.3]) voie(axeR.map(([x, z]) => [x + e, z]), 1.3, '#7e7254', .55); voie(axeP, 8, '#8d7a55', .6);
    /* Traces de combat : impacts et terre brûlée le long de l'axe. */
    for (let i = 0; i < 90; i++) { const z = entre(-20, 510), c = alea() < .5 ? -1 : 1, x = c * entre(16, 140), q = entre(1.5, 5); if (Math.abs(x - piste(z)) < 7) continue; const h = g.createRadialGradient(x, z, 0, x, z, q * 2.4); h.addColorStop(0, 'rgba(58,51,38,.6)'); h.addColorStop(.35, 'rgba(74,64,48,.42)'); h.addColorStop(1, 'rgba(70,60,44,0)'); g.globalAlpha = 1; g.fillStyle = h; g.fillRect(x - q * 2.4, z - q * 2.4, q * 4.8, q * 4.8); } for (const e of [-1.2, 1.2]) voie(axeP.map(([x, z]) => [x + e, z]), 1.2, '#94794c', .7);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t;
  }
  function sol(qualite) {
    const n = X.length, m = Z.length, pos = new Float32Array(n * m * 3), uv = new Float32Array(n * m * 2), idx = [];
    for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k++) { pos.set([X[i], H[k], Z[j]], k * 3); uv.set([(X[i] - OX) / COTE, (Z[j] - OZ) / COTE], k * 2); if (i < n - 1 && j < m - 1) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const mat = new T.MeshLambertMaterial({ map: carte(qualite.carte) }), grain = grainSol();
    mat.onBeforeCompile = s => { s.uniforms.grain = { value: grain }; s.uniforms.vent = VENT; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D grain; uniform float vent;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat g1 = texture2D(grain, vMapUv * 760.).r, g2 = texture2D(grain, vMapUv * 97.).r, g3 = texture2D(grain, vMapUv * 13.).r; diffuseColor.rgb *= (.34 + .98 * g1) * (.52 + .68 * g2) * (.58 + .6 * g3) * 1.16; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, .98, .8), smoothstep(.62, .8, g3)); { float n = texture2D(grain, vMapUv * 2.3 + vent * .0006, 5.).r + .5 * texture2D(grain, vMapUv * 5.1 + vent * .0009, 4.).r; diffuseColor.rgb *= mix(.7, 1.08, smoothstep(.92, 1.12, n)); }'); };
    const s = new T.Mesh(g, mat); s.receiveShadow = true; s.frustumCulled = false; return s;
  }

  function boule(r, x, y, z, couleur, detail, sy = 1) {
    const g = new T.IcosahedronGeometry(r, detail), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getY(i), c = p.getZ(i), q = 1 + (hash(a.toFixed(2) * 7 + b.toFixed(2) * 3, c.toFixed(2) * 5) - .5) * .34;
      p.setXYZ(i, a * q, b * q * sy, c * q);
    }
    g.translate(x, y, z); g.computeVertexNormals();
    return peindre(g, couleur, .22);
  }
  /* Feuillage : des milliers de touches de peinture sur fond transparent,
     posées sur des plans croisés et éclairées comme un volume. */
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
  function plans(l, h, n) {
    const L = []; for (let i = 0; i < n; i++) { const g = new T.PlaneGeometry(l, h).translate(0, h / 2, 0), p = g.attributes.position, N = g.attributes.normal; for (let k = 0; k < p.count; k++) N.setXYZ(k, p.getX(k) / l * 1.1, .55 + p.getY(k) / h * .5, .25); g.rotateY(i * Math.PI / n + .3); L.push(g); } return T.mergeGeometries(L);
  }
  function semer(scene, geo, places, mat) {
    const m = new T.InstancedMesh(geo, mat, places.length), o = new T.Object3D(), c = new T.Color();
    places.forEach((p, i) => {
      o.position.set(p.x, hauteur(p.x, p.z) - .15, p.z); o.rotation.y = p.a; o.scale.set(p.s, p.s * p.e, p.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      const v = .85 + hash(p.x, p.z) * .4, u = hash(p.z, p.x) * .22; m.setColorAt(i, c.setRGB(v * (1 + u), v, v * (.95 - u * .4)));
    });
    m.computeBoundingSphere(); m.castShadow = !!mat.alphaTest; scene.add(m); return m;
  }

  function matBati(grain) {
    const m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    m.onBeforeCompile = s => {
      s.uniforms.grain = { value: grain };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde, vNm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMonde = (modelMatrix * vec4(transformed, 1.)).xyz; vNm = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde, vNm; uniform sampler2D grain;').replace('#include <color_fragment>', `#include <color_fragment>
        vec2 q = abs(vNm.x) > abs(vNm.z) ? vMonde.zy : vMonde.xy; float e = texture2D(grain, q * .21).r, f = texture2D(grain, q * .035 + .3).r;
        if (vNm.y > .3) { float r = fract(vMonde.y * 4.2), c = fract((vMonde.x + vMonde.z) * 2.6 + step(.5, fract(vMonde.y * 2.1)) * .5); diffuseColor.rgb *= (.62 + .38 * smoothstep(.0, .35, r)) * (.86 + .14 * smoothstep(.0, .16, c)) * (.5 + .75 * e); }
        else diffuseColor.rgb *= (.42 + .82 * e) * (.52 + .72 * f);`);
    }; return m;
  }
  /* Maison détruite : pans de mur irréguliers, poutres et gravats. */
  function ruine(l, p, mur) {
    const L = []; for (const [w, d, x, z] of [[l, .35, 0, p / 2], [l, .35, 0, -p / 2], [.35, p, l / 2, 0], [.35, p, -l / 2, 0]]) { const n = Math.round(Math.max(w, d) / 1.1); for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5, h = 3.4 * Math.pow(Math.abs(u) * 2, .8) + entre(.3, 1.6); if (alea() < .13) continue; L.push(peindre(new T.BoxGeometry(w > d ? w / n + .02 : w, h + 1.5, d > w ? d / n + .02 : d).translate(x + (w > d ? u * w : 0), h / 2 - .75, z + (d > w ? u * d : 0)), mur, .12)); } }
    for (let i = 0; i < 26; i++) { const q = entre(.2, .7); L.push(peindre(new T.BoxGeometry(q * 1.6, q, q * 1.2).rotateY(entre(0, 6)).rotateZ(entre(-.6, .6)).translate(entre(-l * .7, l * .7), entre(0, .35), entre(-p * .8, p * .8)), alea() < .3 ? '#7a4a38' : mur, .2)); }
    for (let i = 0; i < 4; i++) L.push(peindre(new T.BoxGeometry(.18, .2, entre(3, 5)).rotateX(entre(.3, .9)).rotateY(entre(0, 6)).translate(entre(-l / 3, l / 3), 1.1, entre(-p / 3, p / 3)), '#2b241d')); return T.mergeGeometries(L);
  }
  function maison(l, h, p, mur, toit) {
    const parts = [], boite = (w, y, d, x, yy, z, c) => parts.push(peindre(new T.BoxGeometry(w, y, d).translate(x, yy, z), c, .05));
    boite(l, h + 3, p, 0, h / 2 - 1.5, 0, mur);
    const hT = p * .36, L = l / 2 + .4, P = p / 2 + .5, y0 = h - .15, g = new T.BufferGeometry();
    const v = [[-L, y0, P], [L, y0, P], [L, h + hT, 0], [-L, h + hT, 0], [-L, y0, -P], [L, y0, -P]];
    const f = [0, 1, 2, 0, 2, 3, 5, 4, 3, 5, 3, 2]; g.setAttribute('position', new T.Float32BufferAttribute(f.flatMap(i => v[i]), 3)); g.computeVertexNormals(); parts.push(peindre(g, toit, .16));
    const pg = new T.BufferGeometry(), e = l / 2, q = p / 2;
    pg.setAttribute('position', new T.Float32BufferAttribute([e, h, q, e, h, -q, e, h + hT * .93, 0, -e, h, -q, -e, h, q, -e, h + hT * .93, 0], 3)); pg.computeVertexNormals(); parts.push(peindre(pg, mur));
    boite(.7, 1.6, .7, l * .28, h + hT * .85, -p * .12, '#a8785a');
    const n = Math.max(2, Math.floor(l / 2.6));
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i < n; i++) {
      const x = -l / 2 + (i + .5) * l / n, z = s * (p / 2 + .03);
      if (i === (s > 0 ? 1 : 0)) boite(1.1, 2.1, .1, x, 1.05, z, '#5c4430');
      else { boite(.95, 1.15, .1, x, 1.6, z, '#2f3a3d'); boite(.38, 1.2, .14, x - .7, 1.6, z, '#55645f'); boite(.38, 1.2, .14, x + .7, 1.6, z, '#55645f'); }
      if (h > 4.4) boite(.95, 1, .1, x, 4, z, '#2f3a3d');
    }
    return T.mergeGeometries(parts);
  }
  function silo(r, h) {
    return T.mergeGeometries([peindre(new T.CylinderGeometry(r, r, h + 3, 14).translate(0, h / 2 - 1.5, 0), '#a7a8a0', .1), peindre(new T.ConeGeometry(r * 1.08, r * .8, 14).translate(0, h + r * .4, 0), '#8f9791', .08)]);
  }
  function chapelle() {
    return T.mergeGeometries([maison(9, 4.6, 6, '#c9bd9f', '#b07560'), peindre(new T.BoxGeometry(3.2, 13, 3.2).translate(-5.4, 3.5, 0), '#bdb092'),
      peindre(new T.ConeGeometry(2.7, 4.4, 4).rotateY(Math.PI / 4).translate(-5.4, 12.1, 0), '#6d737a', .1), peindre(new T.BoxGeometry(1, 1.7, 3.3).translate(-5.4, 7.9, 0), '#37342e')]);
  }

  function eolienne() {
    const g = new T.Group(), m = new T.MeshLambertMaterial({ color: '#eef0ea' }), r = new T.Group();
    g.add(new T.Mesh(new T.CylinderGeometry(1.1, 2.4, 78, 8).translate(0, 37, 0), m), new T.Mesh(new T.BoxGeometry(3, 3, 8).translate(0, 77, 0), m));
    for (let i = 0; i < 3; i++) r.add(new T.Mesh(new T.ConeGeometry(1.5, 38, 4).scale(1, 1, .3).translate(0, 20, 0).rotateZ(i * 2.094), m)); r.position.set(0, 77, 5); g.add(r); g.userData.rotor = r; return g;
  }

  function construire(scene, qualite) {
    preparerGrille(qualite.maille);
    const S = SOLEIL, cielTex = ciel(); scene.background = cielTex; scene.fog = new T.Fog('#b4bcba', 160, 3300);
    const hemi = new T.HemisphereLight('#cdd9e2', '#7d7558', 1.75), soleil = new T.DirectionalLight('#ffe6ba', 3.5); scene.add(hemi, soleil, soleil.target); soleil.castShadow = true;
    const o = soleil.shadow; o.mapSize.set(qualite.ombre, qualite.ombre); o.bias = -.0006; o.normalBias = .03; Object.assign(o.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 20, far: 100 });
    scene.add(sol(qualite));

    const grain = grainSol(), mat = matBati(grain);
    const mats = [], poser = (g, x, z, a, r, h) => { g.rotateY(a).translate(x, hauteur(x, z), z); mats.push(g); obstacles.push({ x, z, r, haut: hauteur(x, z) + h, bati: 1 }); };
    const murs = ['#cfc3a8', '#b9ab8e', '#c6baa0', '#bfb091', '#c9bfa8'], toits = ['#8f5a47', '#784434', '#94604c', '#6d4a3d', '#7c4636'];
    const hameau = (cx, cz, n, eglise) => {
      if (eglise) poser(chapelle(), cx, cz, entre(0, 6), 8, 15);
      for (let i = 0, k = 0; k < n && i < 200; i++) { const t = entre(0, 6.28), d = entre(20, 34 + n * 5), x = cx + Math.sin(t) * d, z = cz + Math.cos(t) * d; if (obstacles.some(b => Math.hypot(b.x - x, b.z - z) < b.r + 11)) continue; const l = entre(8, 15); poser(maison(l, alea() < .5 ? 5.5 : 3.6, entre(6, 8), murs[k % 5], toits[(k * 3) % 5]), x, z, entre(0, 6.28), l * .62, 9); k++; }
    };
    hameau(620, 330, 9, 1); hameau(-560, 180, 7, 1); hameau(420, 980, 6, 0); hameau(900, -120, 5, 0); hameau(-700, 760, 6, 1); hameau(-420, -520, 5, 0);
    for (const [x, z] of [[330, 560], [337, 566], [-350, 420], [-356, 415], [720, 640]]) poser(silo(3, 13), x, z, 0, 3.3, 17);
    poser(maison(20, 5, 10, '#a5947a', '#64453a'), 318, 540, .4, 12, 9); poser(maison(18, 5, 10, '#a5947a', '#8d4d31'), -332, 400, 1.2, 11, 9);
    for (const [x, z, a, l, p] of [[96, 120, .4, 10, 7], [104, 134, 1.2, 8, 6], [-92, 250, .8, 11, 7], [-104, 236, .2, 8, 6], [118, 330, 1, 12, 8], [-98, 92, .5, 9, 6], [-112, 408, 1.1, 11, 7], [106, 442, .3, 9, 7], [128, 226, .9, 8, 6]]) poser(ruine(l, p, murs[Math.floor(alea() * 5)]), x, z, a, l * .55, 3.6);
    const cables = []; let ap = null; for (let z = -120; z < 640; z += 44) { const x = route(z) - 11, y = hauteur(x, z); mats.push(peindre(new T.CylinderGeometry(.1, .15, 9, 6).translate(x, y + 4, z), '#4a3f33', .1), peindre(new T.BoxGeometry(1.9, .12, .14).translate(x, y + 8.1, z), '#4a3f33')); for (const e of [-.8, .8]) if (ap) for (let k = 0; k < 6; k++) { const t = k / 6, u = (k + 1) / 6, f = v => 8.2 - Math.sin(v * Math.PI) * .9; cables.push(ap[0] + (x - ap[0]) * t + e, ap[1] + (y - ap[1]) * t + f(t), ap[2] + 44 * t, ap[0] + (x - ap[0]) * u + e, ap[1] + (y - ap[1]) * u + f(u), ap[2] + 44 * u); } ap = [x, y, z]; }
    { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(cables, 3)); scene.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#2c2a26' }))); }
    { const b = new T.Mesh(T.mergeGeometries(mats), mat); b.castShadow = b.receiveShadow = true; scene.add(b); }

    const libre = (x, z, m) => obstacles.every(b => !b.bati || Math.hypot(b.x - x, b.z - z) > b.r + m);
    const pres = [[], [], []], lointains = Array.from({ length: 16 }, () => []), ombres = [], noter = (x, z, r, h, passage) => { const o = { x, z, r, haut: hauteur(x, z) + h, passage }; ombres.push(o); if (passage || dCrete(x, z) < 300) obstacles.push(o); };
    obstacles.forEach(b => ombres.push(b));
    for (let i = 0, n = 0; n < 74 && i < 4000; i++) { const z = entre(-60, 560), c = alea() < .5, x = c ? entre(-95, -20) : entre(68, 120), e = [0, 0, 1, 2][Math.floor(alea() * 4)], s = entre(1, 1.7); if (fbm(x * .02 + 9, z * .02) < .47 || !libre(x, z, 4) || Math.abs(x - route(z) + 11) < 4) continue; pres[e].push({ x, z, s, e: entre(.9, 1.15), a: entre(0, 6) }); noter(x, z, [2.1, 1.3, 1][e] * s, [5.9, 6.4, 7][e] * s * 1.1, 1); n++; }
    for (let i = 0, n = 0; n < qualite.arbres && i < 60000; i++) {
      const x = entre(-1500, 1500), z = entre(-1250, 1750), d = dCrete(x, z); if (d < 130 || !(foret(x, z) || alea() < .03) || !libre(x, z, 7)) continue;
      const e = d > 750 || alea() < .35 ? 1 : 0, s = entre(1.3, 2.3), q = (Math.floor((Math.atan2(x, z - 240) / 6.2832 + .5) * 8) % 8) * 2 + e; lointains[q].push({ x, z, s, e: entre(.9, 1.25), a: entre(0, 6) }); noter(x, z, [2.4, 1.6][e] * s, [5.6, 6.3][e] * s * 1.2); n++;
    }
    const mF = ['chene', 'pin', 'peuplier'].map(t => matFeuille(dessinArbre(t))), gP = [plans(5.4, 6.4, 4), plans(3.6, 6.8, 3), plans(3.2, 7.4, 3)], gL = [plans(5.2, 6.2, 2), plans(3.6, 7, 2)];
    pres.forEach((l, i) => l.length && semer(scene, gP[i], l, mF[i])); lointains.forEach((l, i) => { if (l.length) semer(scene, gL[i % 2], l, mF[i % 2]).castShadow = false; });
    /* Buissons : ils meublent le premier plan et cachent brièvement ce qui passe derrière. */
    const bu = []; for (let i = 0; bu.length < 130 && i < 4000; i++) { const z = entre(-50, 540), x = (alea() < .5 ? -1 : 1) * entre(15, 170); if (Math.abs(x - piste(z)) < 7 || Math.abs(x - route(z)) < 8 || fbm(x * .03, z * .03 + 30) < .5) continue; const q = entre(.24, .46); bu.push({ x, z, s: q * 1.25, e: .8, a: entre(0, 6) }); noter(x, z, q * 1.9, q * 3.6, 1); }
    semer(scene, plans(5.4, 6.4, 3).translate(0, -1.9, 0), bu, mF[0]);

    /* Ombres douces peintes au sol. */
    const c = document.createElement('canvas'); c.width = c.height = 64; const x2 = c.getContext('2d'), gr = x2.createRadialGradient(32, 32, 4, 32, 32, 32);
    gr.addColorStop(0, 'rgba(36,36,26,.3)'); gr.addColorStop(.55, 'rgba(36,36,26,.18)'); gr.addColorStop(1, 'rgba(30,30,20,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
    const om = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), ombres.length);
    const d = new T.Object3D(), up = new T.Vector3(0, 1, 0), nrm = new T.Vector3(), rot = new T.Quaternion().setFromAxisAngle(up, Math.atan2(-S.x, -S.z));
    ombres.forEach((b, i) => { const px = b.x - S.x * b.r * .9, pz = b.z - S.z * b.r * .9, e = 3; nrm.set(hauteur(px - e, pz) - hauteur(px + e, pz), 2 * e, hauteur(px, pz - e) - hauteur(px, pz + e)).normalize(); d.position.set(px, hauteur(px, pz) + .2, pz); d.quaternion.setFromUnitVectors(up, nrm).multiply(rot); d.scale.set(b.r * (b.passage ? .8 : 1.15), 1, b.r * (b.passage ? .9 : 1.7)); d.updateMatrix(); om.setMatrixAt(i, d.matrix); }); om.frustumCulled = false; scene.add(om);

    /* Herbe : un tapis qui suit le véhicule, donc peu coûteux même sur un long trajet. */
    const ch = document.createElement('canvas'); ch.width = 256; ch.height = 128; { const g = ch.getContext('2d'); for (let i = 0; i < 230; i++) { const x = entre(10, 246), h = entre(30, 118) * (1 - Math.pow(Math.abs(x - 128) / 150, 2)), dx = entre(-26, 26), l = entre(34, 58), deg = g.createLinearGradient(0, 128, 0, 128 - h), t0 = entre(60, 84); deg.addColorStop(0, `hsl(${t0},24%,33%)`); deg.addColorStop(1, `hsl(${t0 - 8},${entre(18, 30)}%,${l + 4}%)`); g.strokeStyle = deg; g.lineWidth = entre(1, 2.4); g.beginPath(); g.moveTo(x, 130); g.quadraticCurveTo(x + dx * .2, 128 - h * .6, x + dx, 128 - h); g.stroke(); } }
    const th = new T.CanvasTexture(ch); th.colorSpace = T.SRGBColorSpace; const hg = plans(1.3, .4, 2);
    const herbe = new T.InstancedMesh(hg, matFeuille(th, .3), qualite.herbe), cail = new T.InstancedMesh(boule(1, 0, .2, 0, '#b3a688', 0), mat, 70), TU = 58; herbe.receiveShadow = true; herbe.frustumCulled = cail.frustumCulled = false; scene.add(herbe, cail);
    const brins = Array.from({ length: qualite.herbe }, () => [alea() * TU, alea() * TU, entre(.6, 1.5), entre(0, 6)]), pier = Array.from({ length: 70 }, () => [alea() * TU, alea() * TU, entre(.1, .42), entre(0, 6)]); let gx = 1e9, gz = 1e9;
    /* Hors de la cabine l'ombre couvre le véhicule ; en mission elle couvre la zone observée. */
    let large = 0, axeO = 0; const cO = new T.Vector3();
    function ombrer(v, cap) { axeO = cap; if (large !== v) { large = v; const q = v || 13; Object.assign(o.camera, { left: -q, right: q, top: q, bottom: -q, near: v ? 1 : 20, far: v ? 320 : 100 }); o.camera.updateProjectionMatrix(); o.normalBias = v ? .12 : .03; o.bias = v ? -.0012 : -.0006; } }
    function suivre(p) {
      cO.copy(p); if (large) { cO.x += Math.sin(axeO) * 72; cO.z += Math.cos(axeO) * 72; cO.x = Math.round(cO.x / 2) * 2; cO.z = Math.round(cO.z / 2) * 2; } soleil.position.copy(S).multiplyScalar(large ? 150 : 60).add(cO); soleil.target.position.copy(cO); if (Math.hypot(p.x - gx, p.z - gz) < 5) return; gx = p.x; gz = p.z;
      for (const [m, L] of [[herbe, brins], [cail, pier]]) { L.forEach(([u, v, s, a], i) => { const x = u + Math.round((gx - u) / TU) * TU, z = v + Math.round((gz - v) / TU) * TU, r = Math.min(Math.abs(x - route(z)), Math.abs(x - piste(z))) < 3.4 ? 0 : s; d.position.set(x, hauteur(x, z) - .02, z); d.rotation.set(0, a, 0); d.scale.setScalar(r); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.instanceMatrix.needsUpdate = true; }
    }
    const eol = [[1500, 500], [1620, 760], [1430, 980], [-1500, 300], [-1580, 620], [300, 1980], [620, 2050]].map(([x, z], i) => { const e = eolienne(); e.position.set(x, hauteur(x, z), z); e.rotation.y = Math.atan2(-x, 240 - z) + .35; e.userData.rotor.rotation.z = i; scene.add(e); return e.userData.rotor; });

    /* Lumière : plein jour, soir brumeux, ou vue thermique. */
    const AMB = {
      jour: ['#bccbd2', 180, 3400, 2.15, 4.1, .92, '#fff0d8'], dore: ['#d8b98a', 90, 2500, 1.7, 4.6, .9, '#ffc88c'], brume: ['#9ba2a4', 4, 88, 1.35, .9, .62, '#ffe3c8'], nuit: ['#070b12', 5, 190, .16, .1, .035, '#9fb8e0'],
      vitrine: ['#a9aeb0', 12, 260, 1.5, 1.6, .62, '#ffd9b8'], soir: ['#26344a', 40, 1500, .75, .8, .16, '#a9c1ea'],
      IR: ['#2f2f2f', 300, 5200, .75, .35, .1, '#ffffff'], IL: ['#6a6a6a', 60, 1100, 1.7, .9, .3, '#ffffff'] };
    function ambiance(n) { const a = AMB[n]; scene.fog.color.set(a[0]); scene.fog.near = a[1]; scene.fog.far = a[2]; hemi.intensity = a[3]; soleil.intensity = a[4]; scene.backgroundIntensity = a[5]; soleil.color.set(a[6]); scene.background = n === 'brume' || n === 'vitrine' ? new T.Color('#a9aeb0') : cielTex; }
    return { soleil, herbe, cielTex, suivre, ombrer, ambiance, hauteurs: hauteur, batis: obstacles.filter(b => b.bati), animer(dt) { VENT.value += dt; eol.forEach(r => { r.rotation.z += dt * .9; }); } };
  }

  /* Vrai si rien ne cache un disque de rayon R placé en (x,y,z), vu depuis l'œil. */
  function degage(oeil, x, y, z, R, passages) {
    const dx = x - oeil.x, dy = y - oeil.y, dz = z - oeil.z, D2 = dx * dx + dz * dz;
    for (let i = 1; i <= 60; i++) { const t = i / 61; if (oeil.y + dy * t - R * t - .3 < hauteur(oeil.x + dx * t, oeil.z + dz * t)) return false; }
    for (const o of obstacles) {
      if (o.passage && !passages) continue; const t = ((o.x - oeil.x) * dx + (o.z - oeil.z) * dz) / D2; if (t < .01 || t > 1.02) continue;
      const k = Math.min(1, t); if (Math.hypot(oeil.x + dx * k - o.x, oeil.z + dz * k - o.z) < o.r + R * k + .5 && oeil.y + dy * k - R * k < o.haut + .5) return false;
    }
    return true;
  }
  /* Carte tactique : courbes de niveau, bois, bâti, axe de progression, secteur de contact. */
  function plan(toile, M) {
    const L = toile.width, h = toile.height, g = toile.getContext('2d'), zc = M.vitesse ? 240 : M.depart, e = 640 / h, vx = x => L / 2 - x / e, vy = z => h / 2 - (z - zc) / e, pas = 2;   // ouest = +x, donc à gauche
    const I = g.createImageData(L, h), D = I.data; for (let j = 0; j < h; j += pas) for (let i = 0; i < L; i += pas) {
      const x = (L / 2 - i) * e, z = zc + (h / 2 - j) * e, a = hauteur(x, z), b = hauteur(x - pas * e, z), c = hauteur(x, z - pas * e), n = Math.floor(a / 2.5), courbe = n !== Math.floor(b / 2.5) || n !== Math.floor(c / 2.5), om = (a - b) * 5 + (a - c) * 4, bois = foret(x, z); let R = 27 + om, G = 35 + om, B = 29 + om; if (bois) { G += 13; R += 2; } if (courbe) { const k = n % 4 === 0 ? 44 : 22; R += k; G += k; B += k * .8; }
      for (let v = 0; v < pas; v++) for (let u = 0; u < pas; u++) { const o = ((j + v) * L + i + u) * 4; D[o] = R; D[o + 1] = G; D[o + 2] = B; D[o + 3] = 255; }
    } g.putImageData(I, 0, 0); const u = h / 400;
    g.strokeStyle = 'rgba(190,215,190,.13)'; g.lineWidth = 1; g.fillStyle = 'rgba(190,215,190,.55)'; g.font = `600 ${11 * u}px "Saira Condensed",sans-serif`; for (let z = -600; z < 1200; z += 100) { const y = vy(z); if (y < 0 || y > h) continue; g.beginPath(); g.moveTo(0, y); g.lineTo(L, y); g.stroke(); g.fillText(String(40 + z / 100), 5, y - 4); } for (let x = -900; x < 900; x += 100) { const q = vx(x); g.beginPath(); g.moveTo(q, 0); g.lineTo(q, h); g.stroke(); }
    const ligne = (f, a, b, w, c, t = []) => { g.setLineDash(t); g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); for (let k = 0; k <= 60; k++) { const z = a + (b - a) * k / 60; g[k ? 'lineTo' : 'moveTo'](vx(f(z)), vy(z)); } g.stroke(); g.setLineDash([]); };
    ligne(route, zc - 320, zc + 320, 3.4, 'rgba(205,198,170,.6)'); ligne(piste, -30, 520, 2, 'rgba(205,198,170,.5)', [7, 5]); g.fillStyle = 'rgba(214,206,182,.75)'; for (const o of obstacles) if (o.bati) g.fillRect(vx(o.x) - 3 * u, vy(o.z) - 2.4 * u, 6 * u, 4.8 * u);
    const f = M.trajet === 'piste' ? piste : route, z1 = M.depart + M.sens * M.vitesse * 88, px = vx(f(M.depart)), py = vy(M.depart), zm = M.vitesse ? (M.depart + z1) / 2 : M.depart, cap = (M.sens > 0 ? 0 : Math.PI) + M.secteur * Math.PI / 180, d = (M.distance[0] + M.distance[1]) / 2 + 12, ex = vx(f(zm) + Math.sin(cap) * d), ey = vy(zm + Math.cos(cap) * d);
    /* secteur de contact, en rouge */ g.save(); g.translate(vx(f(zm)), vy(zm)); g.fillStyle = 'rgba(226,74,52,.13)'; g.strokeStyle = 'rgba(236,92,66,.75)'; g.lineWidth = 1.4 * u; const a0 = -Math.PI / 2 - cap, o = M.ouverture * Math.PI / 180; g.beginPath(); g.arc(0, 0, M.distance[1] / e, a0 - o, a0 + o); g.arc(0, 0, M.distance[0] / e, a0 + o, a0 - o, true); g.closePath(); g.fill(); g.setLineDash([5 * u, 4 * u]); g.stroke(); g.restore(); g.setLineDash([]);
    const cadre = (x, y, ami, t) => { g.lineWidth = 2 * u; g.strokeStyle = ami ? '#86c5ff' : '#ff7458'; g.fillStyle = ami ? 'rgba(36,82,124,.92)' : 'rgba(112,34,24,.92)'; g.beginPath(); if (ami) g.rect(x - 13 * u, y - 8.500 * u, 26 * u, 17 * u); else { g.moveTo(x, y - 13 * u); g.lineTo(x + 13 * u, y); g.lineTo(x, y + 13 * u); g.lineTo(x - 13 * u, y); g.closePath(); } g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `800 ${11 * u}px "Saira Condensed",sans-serif`; g.textAlign = 'center'; g.fillText(t, x, y + 4 * u); g.textAlign = 'left'; };
    if (M.vitesse) { ligne(f, M.depart, z1, 4, '#7fc0ff'); const ox = vx(f(z1)), oy = vy(z1); g.fillStyle = '#7fc0ff'; g.beginPath(); g.moveTo(ox, oy - 10 * u * M.sens); g.lineTo(ox - 8 * u, oy + 5 * u * M.sens); g.lineTo(ox + 8 * u, oy + 5 * u * M.sens); g.fill(); g.fillStyle = '#e8f3ff'; g.font = `800 ${14 * u}px "Saira Condensed",sans-serif`; g.fillText('Objectif', ox + 13 * u, oy + 5 * u); }
    cadre(ex, ey, false, 'ROB'); for (let i = 0; i < M.griffons; i++) cadre(px + (28 + i * 29) * u, py + 22 * u * M.sens, true, 'VBMR'); cadre(px, py, true, 'VOUS'); g.fillStyle = '#e6eadf'; g.font = `800 ${13 * u}px "Saira Condensed",sans-serif`; g.textAlign = 'right'; g.fillText('N', L - 17 * u, 32 * u); g.fillText('100 m', L - 12 * u, h - 18 * u); g.fillRect(L - 12 * u - 100 / e, h - 11 * u, 100 / e, 2.500 * u); g.beginPath(); g.moveTo(L - 21 * u, 6 * u); g.lineTo(L - 27 * u, 19 * u); g.lineTo(L - 15 * u, 19 * u); g.fill(); g.textAlign = 'left';
  }
  return { construire, hauteur, degage, route, piste, plan };
})();
