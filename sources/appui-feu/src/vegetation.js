/* ===== VÉGÉTATION : arbres en volume =====
   Chaque arbre est fait de petites branches peintes, disposées autour du tronc. Les faces du bas et
   du cœur sont assombries, et l'éclairage suit la forme générale du feuillage. */
const Vegetation = (() => {
  const T = THREE, P = Math.PI; let n = 4242; const al = () => { n = (n * 16807) % 2147483647; return n / 2147483647; }, en = (a, b) => a + al() * (b - a), hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
  /* Image : la branche occupe le haut (v de .125 à 1), l'écorce la bande du bas. */
  function image(dessin, ecorce) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); dessin(g);
    g.clearRect(0, 448, 512, 64); g.fillStyle = hsl(ecorce[0], ecorce[1], ecorce[2]); g.fillRect(0, 452, 512, 60); for (let i = 0; i < 900; i++) { g.fillStyle = hsl(ecorce[0], ecorce[1], ecorce[2] + en(-9, 12), .6); g.fillRect(en(0, 512), en(452, 512), en(6, 40), en(1, 3)); }
    /* La couleur déborde sous la transparence : pas de liseré sombre autour des feuilles. */
    const I = g.getImageData(0, 0, 512, 448), D = I.data; let R = 0, G = 0, B = 0, k = 0; for (let i = 0; i < D.length; i += 4) if (D[i + 3] > 200) { R += D[i]; G += D[i + 1]; B += D[i + 2]; k++; } R /= k; G /= k; B /= k; for (let i = 0; i < D.length; i += 4) { const a = D[i + 3]; if (a < 90) { D[i] = R; D[i + 1] = G; D[i + 2] = B; if (a < 2) D[i + 3] = 2; } } g.putImageData(I, 0, 0);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  /* Rameau d'épicéa : une tige de gauche à droite et des aiguilles serrées. */
  const rameau = g => { const tige = (x, y, a, l, w) => { for (let k = 0; k < l; k += 2.2) { const X = x + Math.cos(a) * k, Y = y + Math.sin(a) * k + k * k * .00025, r = (1 - k / l * .75) * w; for (const s of [-1, 1]) { const q = a + s * en(.5, 1.05), L = r * en(.7, 1.15); g.strokeStyle = hsl(en(86, 112), en(24, 38), en(17, 33) + k / l * 9 + (s < 0 ? 5 : 0)); g.lineWidth = en(1.8, 3.2); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(q) * L, Y + Math.sin(q) * L + 3); g.stroke(); } } g.strokeStyle = hsl(28, 25, 18); g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l * .8, y + Math.sin(a) * l * .8); g.stroke(); };
    for (let i = 0; i < 9; i++) { const x = 18 + i * 46, l = 205 * (1 - i / 10.5); for (const s of [-1, 1]) tige(x, 224, s * en(.72, .98), l, 24); } tige(6, 224, 0, 490, 30); };
  /* Bouquet de feuilles vu de face. */
  const bouquet = (h0, h1, taille) => g => { for (let i = 0; i < 15; i++) { const a = en(0, 6.28), d = en(40, 190); g.strokeStyle = hsl(30, 18, 20); g.lineWidth = en(2, 5); g.beginPath(); g.moveTo(256, 260); g.lineTo(256 + Math.cos(a) * d, 224 + Math.sin(a) * d * .85); g.stroke(); }
    const L = []; for (let i = 0; i < 620; i++) { const a = en(0, 6.28), d = Math.pow(al(), .62) * (188 + 26 * Math.sin(a * 5) + 14 * Math.sin(a * 11)); L.push([256 + Math.cos(a) * d * 1.08, 224 + Math.sin(a) * d * .92, al()]); } L.sort((a, b) => a[2] - b[2]);
    for (const [x, y, k] of L) { g.save(); g.translate(x, y); g.rotate(en(0, 6.28)); const l = taille * en(.7, 1.35); g.fillStyle = hsl(en(h0, h1), en(30, 46), 14 + k * 24 + (224 - y) * .02); g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .75, l, 0); g.quadraticCurveTo(0, l * .75, -l, 0); g.fill(); g.strokeStyle = hsl(h1, 30, 48, .22); g.lineWidth = 1; g.beginPath(); g.moveTo(-l * .8, 0); g.lineTo(l * .8, 0); g.stroke(); g.restore(); } };

  function forme() { const p = [], N = [], u = [], c = []; return {
    face(P4, uv, nor, om) { for (const i of [0, 1, 2, 0, 2, 3]) { p.push(P4[i].x, P4[i].y, P4[i].z); u.push(uv[i][0], uv[i][1]); N.push(nor[i].x, nor[i].y, nor[i].z); const o = om[i]; c.push(o, o, o); } },
    tronc(x0, y0, z0, r0, x1, y1, z1, r1, f = 5, o = .75) { for (let i = 0; i < f; i++) { const a = i / f * 2 * P, b = (i + 1) / f * 2 * P, q = (t, h) => h ? new T.Vector3(x1 + Math.cos(t) * r1, y1, z1 + Math.sin(t) * r1) : new T.Vector3(x0 + Math.cos(t) * r0, y0, z0 + Math.sin(t) * r0), m = t => new T.Vector3(Math.cos(t), .1, Math.sin(t)); this.face([q(a, 0), q(b, 0), q(b, 1), q(a, 1)], [[i / f, .01], [(i + 1) / f, .01], [(i + 1) / f, .11], [i / f, .11]], [m(a), m(b), m(b), m(a)], [o * .8, o * .8, o, o]); } },
    fin() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; } }; }

  /* Conifère : étages de branches qui retombent. */
  function conifere(etages, parEtage, H, R) {
    const f = forme(), V = (x, y, z) => new T.Vector3(x, y, z); f.tronc(0, -.4, 0, .17, 0, H * .93, 0, .02, 5, .5);
    for (let e = 0; e < etages; e++) { const k = e / (etages - 1), y = H * (.13 + .8 * Math.pow(k, .92)), r = R * (1 - k * .9) * en(.9, 1.1), a0 = e * 2.4;
      for (let i = 0; i < parEtage; i++) { const a = a0 + i / parEtage * 2 * P + en(-.2, .2), l = r * en(.85, 1.15), w = l * .40 + .16, dx = Math.sin(a), dz = Math.cos(a), px = dz, pz = -dx, bas = l * en(.34, .52) - k * .30, ch = w * 1.15, q = (t, s) => V(dx * l * t + px * w * s, y + .15 - bas * t * t - Math.abs(s) * ch * (.55 + .45 * t), dz * l * t + pz * w * s), m = (t, s) => V(dx * (.35 + t * .6) + px * s * .35, .55 + k * .25, dz * (.35 + t * .6) + pz * s * .35).normalize(), o = .42 + k * .3;
        for (const s of [-1, 1]) f.face([q(0, 0), q(1, 0), q(1, s), q(0, s)], [[0, .5625], [1, .5625], [1, s < 0 ? .125 : 1], [0, s < 0 ? .125 : 1]], [m(0, 0), m(1, 0), m(1, s), m(0, s)], [o * .7, o + .55, o + .5, o * .75]); } }
    { const y = H * .9, w = .28; for (const a of [0, P / 2]) { const x = Math.cos(a) * w, z = Math.sin(a) * w; f.face([V(-x, y, -z), V(-x, y + H * .13, -z), V(x, y + H * .13, z), V(x, y, z)], [[.45, .2], [1, .2], [1, .92], [.45, .92]], [V(0, 1, 0), V(0, 1, 0), V(0, 1, 0), V(0, 1, 0)], [1, 1.15, 1.15, 1]); } }
    return f.fin();
  }
  /* Feuillu : bouquets posés sur plusieurs masses arrondies. */
  function feuillu(masses, parMasse, taille, tronc) {
    const f = forme(), V = (x, y, z) => new T.Vector3(x, y, z), centre = V(0, 0, 0); let yb = 1e9, yh = 0; masses.forEach(m => { centre.add(V(m[0], m[1], m[2])); yb = Math.min(yb, m[1] - m[4]); yh = Math.max(yh, m[1] + m[4]); }); centre.multiplyScalar(1 / masses.length);
    f.tronc(0, -.4, 0, tronc[0], 0, tronc[1], 0, tronc[0] * .62, 6, .6); masses.forEach(m => f.tronc(0, tronc[1] * en(.7, 1), 0, tronc[0] * .5, m[0] * .8, m[1], m[2] * .8, .03, 3, .5));
    const up = V(0, 0, 1), q = new T.Quaternion(), roul = new T.Quaternion(); for (const [mx, my, mz, r, rh] of masses) for (let i = 0; i < parMasse; i++) { const t = (i + .5) / parMasse, yy = 1 - 1.75 * t, rr = Math.sqrt(Math.max(0, 1 - yy * yy)), a = i * 2.39996 + mx * 5, d = V(Math.cos(a) * rr, yy, Math.sin(a) * rr), c = V(mx + d.x * r * .74, my + d.y * rh * .74, mz + d.z * r * .74), s = taille * en(.85, 1.2);
      const face = d.clone().add(V(en(-.55, .55), en(-.2, .5), en(-.55, .55))).normalize(); q.setFromUnitVectors(up, face); roul.setFromAxisAngle(up, en(0, 6.28)); q.multiply(roul); const co = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => V(x * s * .55, y * s * .5, 0).applyQuaternion(q).add(c)), no = co.map(k => k.clone().sub(centre).multiply(V(1, .8, 1)).normalize().multiplyScalar(.6).add(k.clone().sub(V(mx, my, mz)).normalize().multiplyScalar(.6)).normalize()), om = co.map(k => { const h = Math.min(1, Math.max(0, (k.y - yb) / (yh - yb))), e = Math.min(1, Math.hypot(k.x - mx, (k.y - my) * r / rh, k.z - mz) / r); return .38 + .42 * h + .34 * e * e; });
      f.face(co, [[0, .125], [1, .125], [1, 1], [0, 1]], no, om); }
    return f.fin();
  }
  const CHENE = [[0, 4.5, 0, 1.75, 1.35], [1.45, 3.7, .3, 1.35, 1.05], [-1.35, 3.8, .55, 1.4, 1.1], [.25, 3.6, -1.45, 1.35, 1.05], [-.25, 3.4, 1.45, 1.25, .95]], PEUPLIER = [[0, 2.2, 0, .75, 1.3], [.12, 4.0, 0, .85, 1.5], [-.08, 5.8, .05, .62, 1.4]];
  return {
    pres: () => [feuillu(CHENE, 15, 1.7, [.26, 2.6]), conifere(12, 8, 7, 1.75), feuillu(PEUPLIER, 13, 1.15, [.16, 2.2])],
    loin: riche => [feuillu(CHENE, riche ? 9 : 6, 2.15, [.26, 2.6]), conifere(riche ? 9 : 7, riche ? 6 : 5, 7, 1.85)],
    buisson: () => feuillu([[0, .75, 0, 1.0, .85], [.75, .5, .2, .75, .6], [-.7, .55, -.25, .8, .62]], 7, 1.0, [.05, .4]),
    images: () => [image(bouquet(68, 92, 12), [30, 14, 27]), image(rameau, [22, 22, 22]), image(bouquet(72, 96, 9), [40, 8, 38])]
  };
})();
