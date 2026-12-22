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

  function ciel() {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
    const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 512); g.scale(2, 2);
    [[0, '#3f7fae'], [.3, '#76abc4'], [.44, '#b9cfc8'], [.5, '#f3deb4'], [.54, '#d9c79c'], [1, '#8d8159']].forEach(([p, k]) => d.addColorStop(p, k));
    g.fillStyle = d; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 34; i++) {
      const x = entre(0, 1024), y = entre(120, 226), l = entre(18, 62) * (1.4 - y / 260);
      for (let j = 0; j < 46; j++) {
        const u = entre(-1, 1), haut = (1 - u * u) * l * .3, px = x + u * l, py = y - Math.abs(alea() * haut), r = entre(2.5, 4 + haut * .55);
        for (const ox of [-1024, 0, 1024]) {
          const h = g.createRadialGradient(px + ox, py, 0, px + ox, py, r);
          h.addColorStop(0, 'rgba(255,249,236,.3)'); h.addColorStop(1, 'rgba(255,246,226,0)');
          g.fillStyle = h; g.fillRect(px + ox - r, py - r, 2 * r, 2 * r);
        }
      }
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.mapping = T.EquirectangularReflectionMapping;
    return t;
  }

  function grainSol() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) {
      const v = Math.floor(entre(185, 255));
      g.fillStyle = `rgba(${v},${v},${v - 8},.5)`; g.fillRect(entre(0, 256), entre(0, 256), entre(1, 3), entre(1, 4));
    }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }

  const COTE = 3200, OX = -1600, OZ = -1360;                     // zone peinte, en mètres
  const foret = (x, z) => dCrete(x, z) > 130 && fbm(x * .0052 + 70, z * .0052 + 11) > .565;
  function carte(taille) {
    const N = 512, p = document.createElement('canvas'); p.width = p.height = N; const q = p.getContext('2d'), I = q.createImageData(N, N), D = I.data;
    const A = new T.Color('#9a9c56'), B = new T.Color('#c2ab69'), F = new T.Color('#66794a'), k = new T.Color(), px = c => Math.round(255 * Math.pow(Math.max(0, c), 1 / 2.2));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = OX + (i + .5) / N * COTE, z = OZ + (j + .5) / N * COTE, o = (j * N + i) * 4; k.copy(A).lerp(B, lisse(.34, .68, fbm(x * .011 + 40, z * .011)));
      k.lerp(F, lisse(.53, .6, fbm(x * .0052 + 70, z * .0052 + 11)) * lisse(110, 150, dCrete(x, z)) * .85); k.lerp(F, lisse(1050, 1400, Math.max(Math.abs(x), Math.abs(z - 240))) * .7); k.multiplyScalar(.92 + bruit(x * .06, z * .06) * .16);
      D[o] = px(k.r); D[o + 1] = px(k.g); D[o + 2] = px(k.b); D[o + 3] = 255;
    } q.putImageData(I, 0, 0);
    const c = document.createElement('canvas'); c.width = c.height = taille; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, taille, taille); g.scale(taille / COTE, taille / COTE); g.translate(-OX, -OZ);
    /* Champs cultivés : parcelles aux sillons visibles à fort grossissement. */
    const teintes = ['#cdb163', '#d9c27a', '#8fa04e', '#7f9546', '#a98a5c', '#b9a864', '#9aa85a', '#8c7bb0'];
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
    [chem([6, 240], [620, 330]), chem([-4, 200], [-560, 180]), chem([620, 330], [900, -120]), chem([620, 330], [420, 980]), chem([-560, 180], [-700, 760]), chem([-560, 180], [-420, -520])].forEach(c => { voie(c, 8, '#cdb789', .5); voie(c, 5, '#dcc899', .9); });
    voie(axeR, 11, '#c9b382', .5); voie(axeR, 7, '#dbc698'); voie(axeP, 8, '#b79a68', .55); for (const e of [-1.2, 1.2]) voie(axeP.map(([x, z]) => [x + e, z]), 1.2, '#94794c', .7);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t;
  }
  function sol(qualite) {
    const n = X.length, m = Z.length, pos = new Float32Array(n * m * 3), uv = new Float32Array(n * m * 2), idx = [];
    for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k++) { pos.set([X[i], H[k], Z[j]], k * 3); uv.set([(X[i] - OX) / COTE, (Z[j] - OZ) / COTE], k * 2); if (i < n - 1 && j < m - 1) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const mat = new T.MeshLambertMaterial({ map: carte(qualite.carte) }), grain = grainSol();
    mat.onBeforeCompile = s => { s.uniforms.grain = { value: grain }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D grain;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= texture2D(grain, vMapUv * 640.).rgb * (.55 + .6 * texture2D(grain, vMapUv * 71.).r);'); };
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
  const chene = () => T.mergeGeometries([
    peindre(new T.CylinderGeometry(.13, .27, 2.4, 6).translate(0, 1.1, 0), '#5b4632'),
    boule(1.6, 0, 3.3, 0, '#8a9a50', 1, .85), boule(1.15, 1.1, 2.8, .35, '#768a46', 1, .85),
    boule(1.05, -1, 2.9, -.4, '#7e9149', 1, .85), boule(1, .1, 4.3, .2, '#9caa5c', 1, .85)]);
  const pin = () => T.mergeGeometries([
    peindre(new T.CylinderGeometry(.11, .2, 1.6, 6).translate(0, .7, 0), '#4e3c2c'),
    ...[[1.5, 2.2, 1.9], [1.2, 2, 3.05], [.85, 1.8, 4.15], [.5, 1.4, 5.1]].map(([r, h, y], i) =>
      peindre(new T.ConeGeometry(r, h, 8).rotateY(i).translate(0, y, 0), ['#557250', '#5e7c55', '#68875b', '#769363'][i], .2))]);
  const cypres = () => T.mergeGeometries([
    peindre(new T.CylinderGeometry(.1, .14, 1, 5).translate(0, .4, 0), '#4e3c2c'), boule(.75, 0, 3.4, 0, '#64805a', 1, 3.9)]);

  const loin = [
    () => T.mergeGeometries([peindre(new T.CylinderGeometry(.16, .28, 2.2, 4, 1, true).translate(0, 1, 0), '#5b4632'), boule(2, 0, 3.4, 0, '#7f9249', 0, .9), boule(1.35, 1, 4.3, .4, '#96a558', 0, .85)]),
    () => T.mergeGeometries([peindre(new T.ConeGeometry(1.7, 3.4, 6, 1, true).translate(0, 2.5, 0), '#5a7752', .2), peindre(new T.ConeGeometry(1.1, 3.1, 6, 1, true).translate(0, 4.7, 0), '#6d8a5e', .2)])];
  function semer(scene, geo, places, mat) {
    const m = new T.InstancedMesh(geo, mat, places.length), o = new T.Object3D(), c = new T.Color();
    places.forEach((p, i) => {
      o.position.set(p.x, hauteur(p.x, p.z) - .15, p.z); o.rotation.y = p.a; o.scale.set(p.s, p.s * p.e, p.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      const v = .82 + hash(p.x, p.z) * .34; m.setColorAt(i, c.setRGB(v * 1.05, v, v * .92));
    });
    m.computeBoundingSphere(); scene.add(m); return m;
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
      else { boite(.95, 1.15, .1, x, 1.6, z, '#2f3a3d'); boite(.38, 1.2, .14, x - .7, 1.6, z, '#6f8379'); boite(.38, 1.2, .14, x + .7, 1.6, z, '#6f8379'); }
      if (h > 4.4) boite(.95, 1, .1, x, 4, z, '#2f3a3d');
    }
    return T.mergeGeometries(parts);
  }
  function silo(r, h) {
    return T.mergeGeometries([peindre(new T.CylinderGeometry(r, r, h + 3, 14).translate(0, h / 2 - 1.5, 0), '#c3c2b4', .1), peindre(new T.ConeGeometry(r * 1.08, r * .8, 14).translate(0, h + r * .4, 0), '#8f9791', .08)]);
  }
  function chapelle() {
    return T.mergeGeometries([maison(9, 4.6, 6, '#d8c8a6', '#b07560'), peindre(new T.BoxGeometry(3.2, 13, 3.2).translate(-5.4, 3.5, 0), '#cfbe9a'),
      peindre(new T.ConeGeometry(2.7, 4.4, 4).rotateY(Math.PI / 4).translate(-5.4, 12.1, 0), '#6d737a', .1), peindre(new T.BoxGeometry(1, 1.7, 3.3).translate(-5.4, 7.9, 0), '#37342e')]);
  }

  function eolienne() {
    const g = new T.Group(), m = new T.MeshLambertMaterial({ color: '#eef0ea' }), r = new T.Group();
    g.add(new T.Mesh(new T.CylinderGeometry(1.1, 2.4, 78, 8).translate(0, 37, 0), m), new T.Mesh(new T.BoxGeometry(3, 3, 8).translate(0, 77, 0), m));
    for (let i = 0; i < 3; i++) r.add(new T.Mesh(new T.ConeGeometry(1.5, 38, 4).scale(1, 1, .3).translate(0, 20, 0).rotateZ(i * 2.094), m)); r.position.set(0, 77, 5); g.add(r); g.userData.rotor = r; return g;
  }

  function construire(scene, qualite) {
    preparerGrille(qualite.maille);
    const S = new T.Vector3(.78, .66, .3).normalize(), cielTex = ciel(); scene.background = cielTex; scene.fog = new T.Fog('#cfd0b8', 500, 4200);
    const hemi = new T.HemisphereLight('#dbe8ee', '#a08e5c', 1.9), soleil = new T.DirectionalLight('#ffe6ba', 3.5); scene.add(hemi, soleil, soleil.target); soleil.castShadow = true;
    const o = soleil.shadow; o.mapSize.set(qualite.ombre, qualite.ombre); o.bias = -.0006; o.normalBias = .03; Object.assign(o.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 20, far: 100 });
    scene.add(sol(qualite));

    const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const mats = [], poser = (g, x, z, a, r, h) => { g.rotateY(a).translate(x, hauteur(x, z), z); mats.push(g); obstacles.push({ x, z, r, haut: hauteur(x, z) + h, bati: 1 }); };
    const murs = ['#e0d0ac', '#cdb88f', '#dccaa2', '#d5c193', '#d9c7a0'], toits = ['#b5735a', '#96502f', '#ba7c62', '#9d5636', '#8d4d31'];
    const hameau = (cx, cz, n, eglise) => {
      if (eglise) poser(chapelle(), cx, cz, entre(0, 6), 8, 15);
      for (let i = 0, k = 0; k < n && i < 200; i++) { const t = entre(0, 6.28), d = entre(20, 34 + n * 5), x = cx + Math.sin(t) * d, z = cz + Math.cos(t) * d; if (obstacles.some(b => Math.hypot(b.x - x, b.z - z) < b.r + 11)) continue; const l = entre(8, 15); poser(maison(l, alea() < .5 ? 5.5 : 3.6, entre(6, 8), murs[k % 5], toits[(k * 3) % 5]), x, z, entre(0, 6.28), l * .62, 9); k++; }
    };
    hameau(620, 330, 9, 1); hameau(-560, 180, 7, 1); hameau(420, 980, 6, 0); hameau(900, -120, 5, 0); hameau(-700, 760, 6, 1); hameau(-420, -520, 5, 0);
    for (const [x, z] of [[330, 560], [337, 566], [-350, 420], [-356, 415], [720, 640]]) poser(silo(3, 13), x, z, 0, 3.3, 17);
    poser(maison(20, 5, 10, '#bda583', '#7e4a33'), 318, 540, .4, 12, 9); poser(maison(18, 5, 10, '#bda583', '#8d4d31'), -332, 400, 1.2, 11, 9);
    scene.add(new T.Mesh(T.mergeGeometries(mats), mat));

    const libre = (x, z, m) => obstacles.every(b => !b.bati || Math.hypot(b.x - x, b.z - z) > b.r + m);
    const pres = [[], [], []], lointains = Array.from({ length: 16 }, () => []), noter = (x, z, r, h, passage) => obstacles.push({ x, z, r, haut: hauteur(x, z) + h, passage });
    for (let i = 0, n = 0; n < 46 && i < 2000; i++) { const z = entre(-60, 560), c = alea() < .5, x = c ? entre(-95, -20) : entre(68, 120), e = [0, 0, 1, 2][Math.floor(alea() * 4)], s = entre(.9, 1.6); if (fbm(x * .02 + 9, z * .02) < .47) continue; pres[e].push({ x, z, s, e: entre(.9, 1.15), a: entre(0, 6) }); noter(x, z, [2.3, 1.4, .9][e] * s, [5.6, 6, 6.6][e] * s * 1.1, 1); n++; }
    for (let i = 0, n = 0; n < qualite.arbres && i < 60000; i++) {
      const x = entre(-1500, 1500), z = entre(-1250, 1750), d = dCrete(x, z); if (d < 130 || !(foret(x, z) || alea() < .03) || !libre(x, z, 7)) continue;
      const e = d > 750 || alea() < .35 ? 1 : 0, s = entre(1.3, 2.3), q = (Math.floor((Math.atan2(x, z - 240) / 6.2832 + .5) * 8) % 8) * 2 + e; lointains[q].push({ x, z, s, e: entre(.9, 1.25), a: entre(0, 6) }); noter(x, z, [2.4, 1.6][e] * s, [5.6, 6.3][e] * s * 1.2); n++;
    }
    [chene(), pin(), cypres()].forEach((g, i) => pres[i].length && semer(scene, g, pres[i], mat)); const gl = loin.map(f => f()); lointains.forEach((l, i) => l.length && semer(scene, gl[i % 2], l, mat));

    /* Ombres douces peintes au sol. */
    const c = document.createElement('canvas'); c.width = c.height = 64; const x2 = c.getContext('2d'), gr = x2.createRadialGradient(32, 32, 4, 32, 32, 32);
    gr.addColorStop(0, 'rgba(44,42,24,.6)'); gr.addColorStop(.55, 'rgba(44,42,24,.4)'); gr.addColorStop(1, 'rgba(44,42,24,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
    const om = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), obstacles.length);
    const d = new T.Object3D(), up = new T.Vector3(0, 1, 0), nrm = new T.Vector3(), rot = new T.Quaternion().setFromAxisAngle(up, Math.atan2(-S.x, -S.z));
    obstacles.forEach((b, i) => { const px = b.x - S.x * b.r * .9, pz = b.z - S.z * b.r * .9, e = 3; nrm.set(hauteur(px - e, pz) - hauteur(px + e, pz), 2 * e, hauteur(px, pz - e) - hauteur(px, pz + e)).normalize(); d.position.set(px, hauteur(px, pz) + .2, pz); d.quaternion.setFromUnitVectors(up, nrm).multiply(rot); d.scale.set(b.r * 1.15, 1, b.r * 1.7); d.updateMatrix(); om.setMatrixAt(i, d.matrix); }); om.frustumCulled = false; scene.add(om);

    /* Herbe : un tapis qui suit le véhicule, donc peu coûteux même sur un long trajet. */
    const br = [], bc = []; for (let i = 0; i < 6; i++) { const a = i * 1.05, h = .19 + (i % 3) * .07, w = .024, dx = Math.cos(a), dz = Math.sin(a), q = .05 + (i % 2) * .05; br.push(dx * q - dz * w, 0, dz * q + dx * w, dx * q + dz * w, 0, dz * q - dx * w, dx * (q + .15), h, dz * (q + .15)); bc.push(.4, .4, .18, .4, .4, .18, .66, .6, .32); }
    const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(br, 3)); hg.setAttribute('color', new T.Float32BufferAttribute(bc, 3)); hg.setAttribute('normal', new T.Float32BufferAttribute(br.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const herbe = new T.InstancedMesh(hg, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), qualite.herbe), cail = new T.InstancedMesh(boule(1, 0, .2, 0, '#b3a688', 0), mat, 70), TU = 76; herbe.frustumCulled = cail.frustumCulled = false; scene.add(herbe, cail);
    const brins = Array.from({ length: qualite.herbe }, () => [alea() * TU, alea() * TU, entre(.7, 1.7), entre(0, 6)]), pier = Array.from({ length: 70 }, () => [alea() * TU, alea() * TU, entre(.1, .42), entre(0, 6)]); let gx = 1e9, gz = 1e9;
    function suivre(p) {
      soleil.position.copy(S).multiplyScalar(60).add(p); soleil.target.position.copy(p); if (Math.hypot(p.x - gx, p.z - gz) < 5) return; gx = p.x; gz = p.z;
      for (const [m, L] of [[herbe, brins], [cail, pier]]) { L.forEach(([u, v, s, a], i) => { const x = u + Math.round((gx - u) / TU) * TU, z = v + Math.round((gz - v) / TU) * TU, r = Math.min(Math.abs(x - route(z)), Math.abs(x - piste(z))) < 3.4 ? 0 : s; d.position.set(x, hauteur(x, z) - .02, z); d.rotation.set(0, a, 0); d.scale.setScalar(r); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.instanceMatrix.needsUpdate = true; }
    }
    const eol = [[1500, 500], [1620, 760], [1430, 980], [-1500, 300], [-1580, 620], [300, 1980], [620, 2050]].map(([x, z], i) => { const e = eolienne(); e.position.set(x, hauteur(x, z), z); e.rotation.y = Math.atan2(-x, 240 - z) + .35; e.userData.rotor.rotation.z = i; scene.add(e); return e.userData.rotor; });

    /* Lumière : plein jour, soir brumeux, ou vue thermique. */
    const AMB = {
      jour: ['#cfd0b8', 500, 4200, 1.9, 3.5, 1, '#ffe6ba'], dore: ['#dcc39a', 420, 3900, 1.55, 3.7, .92, '#ffd092'], brume: ['#a9aeb0', 4, 88, 1.35, 1.1, .62, '#ffd9b8'], nuit: ['#070b12', 5, 190, .16, .1, .035, '#9fb8e0'],
      vitrine: ['#a9aeb0', 12, 260, 1.5, 1.6, .62, '#ffd9b8'], soir: ['#26344a', 40, 1500, .75, .8, .16, '#a9c1ea'],
      IR: ['#2f2f2f', 300, 5200, .75, .35, .1, '#ffffff'], IL: ['#6a6a6a', 60, 1100, 1.7, .9, .3, '#ffffff'] };
    function ambiance(n) { const a = AMB[n]; scene.fog.color.set(a[0]); scene.fog.near = a[1]; scene.fog.far = a[2]; hemi.intensity = a[3]; soleil.intensity = a[4]; scene.backgroundIntensity = a[5]; soleil.color.set(a[6]); scene.background = n === 'brume' || n === 'vitrine' ? new T.Color('#a9aeb0') : cielTex; }
    return { soleil, herbe, cielTex, suivre, ambiance, animer(dt) { eol.forEach(r => { r.rotation.z += dt * .9; }); } };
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
  return { construire, hauteur, degage, route, piste };
})();
