/* ===== TERRAIN : la vallée observée par le fantassin =====
   Adapté du décor de Griffon Arcade (mêmes arbres, maisons, ciel et herbe), avec un relief
   propre à ce jeu. Repères, en mètres, depuis le poste : z = vers le nord, x = vers l'ouest.
   Une crête coupe la vallée : son versant nord est invisible depuis le poste. */
const Terrain = (() => {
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

  /* Suites de points reliées par une courbe douce : routes et ruisseau. */
  const courbe = pts => new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal').getSpacedPoints(90).map(p => [p.x, p.z]);
  const VOIES = {
    route: courbe([[40, 250], [52, 380], [30, 480], [90, 640], [250, 780], [330, 960], [300, 1180], [380, 1450], [300, 1760], [420, 2300]]),
    ferme: courbe([[60, 560], [-90, 600], [-220, 640], [-400, 720], [-640, 760]]),
    haute: courbe([[1500, 1980], [900, 1870], [420, 1800], [120, 1720], [-250, 1740], [-700, 1830], [-1100, 1790], [-1700, 1900]]),
    creux: courbe([[300, 1180], [120, 1330], [-120, 1370], [-380, 1360], [-700, 1480], [-900, 1700]])
  };
  const RUISSEAU = courbe([[1600, 640], [1000, 540], [520, 500], [240, 470], [31, 486], [-180, 440], [-460, 500], [-900, 430], [-1700, 520]]);
  const ecartVoie = (L, x, z) => { let m = 1e9; for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, d] = L[i + 1], u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); m = Math.min(m, Math.hypot(x - a - u * t, z - b - v * t)); } return m; };
  const dRoute = (x, z) => Math.min(...Object.values(VOIES).map(L => ecartVoie(L, x, z)));
  const VILLAGE = [470, 860], FERME = [-270, 600];
  function relief(x, z) {
    const ax = Math.abs(x), pente = Math.exp(-Math.max(0, z - 7 + (bruit(x * .012, 3) - .5) * 8 * lisse(20, 90, ax)) / 150);
    let h = 47 * pente * (1 - .35 * lisse(300, 900, ax)) - lisse(60, 500, -z) * 9;
    h += (fbm(x * .004 + 5, z * .004) - .5) * 11 * lisse(260, 480, z) + (bruit(x * .02, z * .02) - .5) * 1.2 * lisse(60, 200, z);
    /* la crête, puis la contre-pente */
    const zc = 1120 + 60 * Math.sin(x * .0042 + 1), large = 1 - lisse(120, 330, x), long = lisse(-1050, -760, x), dz = z - zc; h += large * long * (31 + 5 * Math.sin(x * .011)) * Math.exp(-dz * dz / (2 * (dz < 0 ? 105 * 105 : 85 * 85)));
    h += lisse(1390, 2650, z + (fbm(x * .0016, 7) - .5) * 260) * (62 + fbm(x * .0017 + 2, z * .0017 + 9) * 215);
    h += lisse(760, 2000, ax - z * .12) * (30 + fbm(x * .002 + 8, z * .002) * 170) * lisse(-200, 500, z);
    const dr = Math.abs(z - 480) < 200 ? ecartVoie(RUISSEAU, x, z) : 99; return h - 2.6 * (1 - lisse(3, 26, dr));
  }
  /* Grille fixe : mailles de 4 m sur le parcours, de plus en plus larges au loin. */
  function axe(a, b, fin, max) {
    const L = []; for (let v = a; v <= b + .01; v += fin) L.push(v);
    for (const s of [-1, 1]) { let p = fin, v = s < 0 ? a : b; while (Math.abs(v) < 4600) { p = Math.min(p * 1.09, Math.abs(v) > 2300 ? 420 : Math.abs(v) > 1500 ? max * 1.6 : max); v += s * p; L.push(v); } }
    return L.sort((m, n) => m - n);
  }
  let X = [], Z = [], H = null;
  function preparerGrille(max) { X = axe(-60, 60, 5, max); Z = axe(-30, 90, 4, max); H = new Float32Array(X.length * Z.length); Z.forEach((z, j) => X.forEach((x, i) => { H[j * X.length + i] = relief(x, z); })); }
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
  const SOLEIL = new T.Vector3(.72, .52, -.42).normalize();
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

  const COTE = 3000, OX = -1500, OZ = -650;                     // zone peinte, en mètres
  const clairieres = [];          // zones tenues dégagées : {x, z, r}
  const bois = (x, z) => fbm(x * .0052 + 70, z * .0052 + 11) + .16 * Math.exp(-((x + 560) ** 2 + (z - 900) ** 2) / 26000) + .15 * lisse(1500, 2000, z) * (bruit(x * .004, z * .004 + 40) - .3);
  const foret = (x, z) => z > 330 && Math.hypot(x - VILLAGE[0], z - VILLAGE[1]) > 150 && Math.hypot(x - FERME[0], z - FERME[1]) > 80 && bois(x, z) > .585;
  function carte(taille) {
    const N = 512, p = document.createElement('canvas'); p.width = p.height = N; const q = p.getContext('2d'), I = q.createImageData(N, N), D = I.data;
    const A = new T.Color('#76825a'), B = new T.Color('#a29473'), F = new T.Color('#5a6b42'), k = new T.Color(), px = c => Math.round(255 * Math.pow(Math.max(0, c), 1 / 2.2));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = OX + (i + .5) / N * COTE, z = OZ + (j + .5) / N * COTE, o = (j * N + i) * 4; k.copy(A).lerp(B, lisse(.34, .68, fbm(x * .011 + 40, z * .011)));
      k.lerp(F, lisse(.55, .62, bois(x, z)) * lisse(300, 380, z) * .85); k.lerp(F, lisse(1050, 1400, Math.max(Math.abs(x), Math.abs(z - 850))) * .7); k.multiplyScalar(.92 + bruit(x * .06, z * .06) * .16);
      D[o] = px(k.r); D[o + 1] = px(k.g); D[o + 2] = px(k.b); D[o + 3] = 255;
    } q.putImageData(I, 0, 0);
    const c = document.createElement('canvas'); c.width = c.height = taille; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, taille, taille); g.scale(taille / COTE, taille / COTE); g.translate(-OX, -OZ);
    /* Champs cultivés : parcelles aux sillons visibles à fort grossissement. */
    const teintes = ['#b09a5e', '#bba670', '#74804a', '#69773f', '#867050', '#a09258', '#7d8850', '#7a6a4e'];
    for (let i = 0, n = 0; n < 110 && i < 3500; i++) {
      const x = entre(-1300, 1300), z = entre(330, 1950), l = entre(70, 170), h = entre(45, 110), a = Math.round(fbm(x * .0012, z * .0012) * 5) * .42 + (alea() < .5 ? 0 : 1.571);
      if (Math.hypot(x - VILLAGE[0], z - VILLAGE[1]) < 120 || foret(x, z) || foret(x + 40, z) || foret(x, z + 40)) continue; n++;
      g.save(); g.translate(x, z); g.rotate(a); g.globalAlpha = .82; g.fillStyle = teintes[Math.floor(alea() * teintes.length)]; g.fillRect(-l / 2, -h / 2, l, h);
      g.globalAlpha = .16; g.fillStyle = '#4b4424'; for (let y = -h / 2 + 2; y < h / 2; y += 6) g.fillRect(-l / 2, y, l, 2.4); g.globalAlpha = .55; g.strokeStyle = '#6c7a44'; g.lineWidth = 3; g.strokeRect(-l / 2, -h / 2, l, h); g.restore();
    }
    const voie = (pts, w, k, al = 1) => { g.globalAlpha = al; g.strokeStyle = k; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.stroke(); };
    voie(RUISSEAU, 26, '#5f7040', .5); voie(RUISSEAU, 9, '#6b6a4c', .8); voie(RUISSEAU, 6, '#5d7f8a'); voie(RUISSEAU, 2.2, '#9db9bd', .5);
    for (const n of ['ferme', 'creux', 'haute', 'route']) { const L = VOIES[n], p = n === 'route' || n === 'haute'; voie(L, p ? 12 : 8, p ? '#94875f' : '#a2946f', .55); voie(L, p ? 7 : 5, p ? '#b0a27c' : '#b3a47e'); for (const e of [-1.3, 1.3]) voie(L.map(([x, z]) => [x + e, z]), 1.2, '#7e7254', .5); }
    /* Traces de combat : impacts et terre brûlée le long de l'axe. */
    for (let i = 0; i < 70; i++) { const z = entre(380, 1100), x = entre(-420, 420), q = entre(1.5, 5), h = g.createRadialGradient(x, z, 0, x, z, q * 2.4); h.addColorStop(0, 'rgba(58,51,38,.6)'); h.addColorStop(.35, 'rgba(74,64,48,.42)'); h.addColorStop(1, 'rgba(70,60,44,0)'); g.globalAlpha = 1; g.fillStyle = h; g.fillRect(x - q * 2.4, z - q * 2.4, q * 4.8, q * 4.8); }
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
    hameau(VILLAGE[0], VILLAGE[1], 11, 1); hameau(-1050, 1250, 5, 0); hameau(900, 1550, 6, 1); hameau(-640, 2050, 5, 0);
    poser(maison(24, 5.5, 11, '#a5947a', '#64453a'), FERME[0], FERME[1], .12, 13, 10); poser(maison(16, 5, 9, '#b9ab8e', '#8d4d31'), FERME[0] - 27, FERME[1] + 6, 1.5, 10, 9); poser(silo(3, 13), FERME[0] + 19, FERME[1] + 5, 0, 3.3, 17); poser(silo(3, 13), FERME[0] + 26, FERME[1] + 7, 0, 3.3, 17);
    for (const [x, z, a, l, p] of [[150, 560, .4, 10, 7], [-60, 700, 1.2, 9, 6], [205, 640, .8, 10, 7]]) poser(ruine(l, p, murs[Math.floor(alea() * 5)]), x, z, a, l * .55, 3.6);
    /* le pont */ { const [x, z] = [30, 484], y = hauteur(x, z - 22) - .2; for (const [w, h, d, dx, dy] of [[8, .7, 40, 0, 0], [.5, 1, 40, -3.9, .7], [.5, 1, 40, 3.9, .7], [7, 5, 2.4, 0, -2.8]]) mats.push(peindre(new T.BoxGeometry(w, h, d).translate(x + dx, y + dy, z), '#b3a78c', .1)); }
    { const b = new T.Mesh(T.mergeGeometries(mats), mat); b.castShadow = b.receiveShadow = true; scene.add(b); }

    const libre = (x, z, m) => obstacles.every(b => !b.bati || Math.hypot(b.x - x, b.z - z) > b.r + m);
    const pres = [[], [], []], lointains = Array.from({ length: 16 }, () => []), ombres = [], noter = (x, z, r, h, passage) => { const o = { x, z, r, haut: hauteur(x, z) + h, passage }; ombres.push(o); if (passage || true) obstacles.push(o); };
    obstacles.forEach(b => ombres.push(b));
    const degageVoie = (x, z, m) => dRoute(x, z) > m && clairieres.every(c => Math.hypot(c.x - x, c.z - z) > c.r);
    for (let i = 0, n = 0; n < 60 && i < 4000; i++) { const z = entre(280, 1000), x = entre(-420, 640), e = [0, 0, 1, 2][Math.floor(alea() * 4)], s = entre(1, 1.7); if (!libre(x, z, 4) || !degageVoie(x, z, 9)) continue; pres[e].push({ x, z, s, e: entre(.9, 1.15), a: entre(0, 6) }); noter(x, z, [2.1, 1.3, 1][e] * s, [5.9, 6.4, 7][e] * s * 1.1, 1); n++; }
    /* rideau d'arbres au bord du ruisseau */ RUISSEAU.forEach(([x, z], i) => { if (Math.abs(x) > 1100 || i % 2 || Math.abs(x - 30) < 60) return; const X = x + entre(-9, 9), Z = z + (alea() < .5 ? 1 : -1) * entre(7, 13); if (!degageVoie(X, Z, 8)) return; const s = entre(.8, 1.3), e = alea() < .5 ? 2 : 0; pres[e].push({ x: X, z: Z, s, e: 1, a: entre(0, 6) }); noter(X, Z, 1.4 * s, 7 * s, 1); });
    for (let i = 0, n = 0; n < qualite.arbres && i < 60000; i++) {
      const x = entre(-1500, 1500), z = entre(330, 2350), d = Math.hypot(x, z); if (!(foret(x, z) || alea() < .012) || !libre(x, z, 7) || !degageVoie(x, z, 10)) continue;
      const e = d > 750 || alea() < .35 ? 1 : 0, s = entre(1.3, 2.3), q = (Math.floor((Math.atan2(x, z) / 6.2832 + .5) * 8) % 8) * 2 + e; lointains[q].push({ x, z, s, e: entre(.9, 1.25), a: entre(0, 6) }); noter(x, z, [2.4, 1.6][e] * s, [5.6, 6.3][e] * s * 1.2); n++;
    }
    const mF = ['chene', 'pin', 'peuplier'].map(t => matFeuille(dessinArbre(t))), gP = [plans(5.4, 6.4, 4), plans(3.6, 6.8, 3), plans(3.2, 7.4, 3)], gL = [plans(5.2, 6.2, 2), plans(3.6, 7, 2)];
    pres.forEach((l, i) => l.length && semer(scene, gP[i], l, mF[i])); lointains.forEach((l, i) => { if (l.length) semer(scene, gL[i % 2], l, mF[i % 2]).castShadow = false; });
    /* Buissons : ils meublent le premier plan et cachent brièvement ce qui passe derrière. */
    const bu = []; for (let i = 0; bu.length < 130 && i < 4000; i++) { const z = entre(30, 420), x = entre(-260, 260); if (fbm(x * .03, z * .03 + 30) < .5 || !degageVoie(x, z, 6)) continue; const q = entre(.24, .46); bu.push({ x, z, s: q * 1.25, e: .8, a: entre(0, 6) }); noter(x, z, q * 1.9, q * 3.6, 1); }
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
    function ombrer(v, cap) { axeO = cap; if (large !== v) { large = v; const q = v || 13; Object.assign(o.camera, { left: -q, right: q, top: q, bottom: -q, near: v ? 1 : 20, far: v ? 620 : 100 }); o.camera.updateProjectionMatrix(); o.normalBias = v ? .12 : .03; o.bias = v ? -.0012 : -.0006; } }
    function suivre(p, sansHerbe) {
      cO.copy(p); if (large) {  cO.x = Math.round(cO.x / 2) * 2; cO.z = Math.round(cO.z / 2) * 2; } soleil.position.copy(S).multiplyScalar(large ? 260 : 60).add(cO); soleil.target.position.copy(cO); if (sansHerbe || Math.hypot(p.x - gx, p.z - gz) < 5) return; gx = p.x; gz = p.z;
      for (const [m, L] of [[herbe, brins], [cail, pier]]) { L.forEach(([u, v, s, a], i) => { const x = u + Math.round((gx - u) / TU) * TU, z = v + Math.round((gz - v) / TU) * TU, r = Math.hypot(x, z) < 1.1 || Math.abs(x) < 5 && z > 0 && z < 9 ? s * .55 : s; d.position.set(x, hauteur(x, z) - .02, z); d.rotation.set(0, a, 0); d.scale.setScalar(r); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.instanceMatrix.needsUpdate = true; }
    }
    const eol = [[1250, 2150], [1500, 2350], [980, 2420], [-1250, 2300], [-1500, 2150]].map(([x, z], i) => { const e = eolienne(); e.position.set(x, hauteur(x, z), z); e.rotation.y = Math.atan2(-x, -z) + .35; e.userData.rotor.rotation.z = i; scene.add(e); return e.userData.rotor; });

    /* Lumière : plein jour, soir brumeux, ou vue thermique. */
    const AMB = {
      jour: ['#b4c6d0', 420, 6800, 2.15, 4.1, .92, '#fff0d8'], dore: ['#d8b98a', 160, 3800, 1.7, 4.6, .9, '#ffc88c'], brume: ['#a6adaf', 40, 900, 1.35, .9, .62, '#ffe3c8'], nuit: ['#0c121c', 60, 2600, .3, .22, .07, '#9fb8e0'],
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
  return { construire, hauteur, degage, VOIES, VILLAGE, FERME, clairieres, ecartVoie };
})();
