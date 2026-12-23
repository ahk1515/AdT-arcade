/* ===== CAÏMAN : modèle créé pour ce jeu =====
   Le fuselage est une peau tendue sur des couples (coupes), comme un vrai : on change une ligne de COUPLES pour changer la forme.
   Vitres, portes et lignes de tôle sont dessinées par le matériau. Avant = +z, sol = 0, gauche = +x, en mètres. */
const Caiman = (() => {
  const T = THREE, P = Math.PI;
  /* z, bas, haut, demi-largeur du plancher, au plus large, du toit, hauteur du plus large */
  const COUPLES = [
    [6.36, 1.50, 1.52, .005, .01, .005, 1.51], [6.32, 1.42, 1.60, .06, .10, .06, 1.5], [6.22, 1.20, 1.78, .26, .40, .26, 1.48], [5.95, 1.02, 1.95, .50, .74, .44, 1.45], [5.5, .90, 2.09, .70, .99, .62, 1.42], [5.0, .82, 2.22, .84, 1.16, .76, 1.42], [4.5, .77, 2.56, .92, 1.25, .80, 1.45], [4.0, .74, 2.86, .97, 1.30, .84, 1.48], [3.5, .72, 3.0, 1.0, 1.33, .88, 1.5],
    [2.9, .70, 3.05, 1.02, 1.35, .92, 1.5], [2.0, .70, 3.06, 1.02, 1.35, .92, 1.5], [1.0, .70, 3.06, 1.02, 1.35, .92, 1.5], [-.6, .70, 3.06, 1.02, 1.35, .92, 1.5], [-2.2, .70, 3.06, 1.02, 1.35, .92, 1.5], [-3.2, .80, 3.05, 1.0, 1.33, .90, 1.6], [-4.2, 1.22, 3.02, .88, 1.18, .82, 1.9], [-5.2, 1.72, 2.98, .66, .90, .64, 2.2], [-6.1, 2.08, 2.95, .42, .60, .42, 2.45], [-7.3, 2.28, 2.93, .28, .42, .28, 2.58], [-8.7, 2.36, 2.95, .20, .31, .20, 2.64], [-9.5, 2.44, 3.0, .12, .18, .12, 2.7]
  ];
  const TOIT = [[2.75, 2.96, 3.02, .2, .3, .15, 2.98], [2.45, 2.92, 3.28, .5, .72, .4, 3.02], [1.8, 2.9, 3.52, .72, .95, .58, 3.1], [.9, 2.9, 3.66, .80, 1.02, .62, 3.16], [-.4, 2.9, 3.68, .82, 1.04, .62, 3.16], [-1.8, 2.9, 3.6, .80, 1.0, .58, 3.14], [-3.0, 2.9, 3.42, .62, .82, .42, 3.1], [-4.4, 2.9, 3.18, .34, .5, .22, 3.0], [-5.6, 2.88, 2.99, .1, .2, .08, 2.93]];
  const FLOTTEUR = [[.5, 1.05, 1.15, .02, .05, .02, 1.1], [.1, .82, 1.38, .16, .26, .14, 1.1], [-.8, .74, 1.52, .26, .38, .22, 1.12], [-2.6, .74, 1.55, .28, .40, .22, 1.12], [-3.4, .84, 1.48, .2, .3, .16, 1.14], [-4.1, 1.08, 1.3, .03, .06, .03, 1.18]];
  const DERIVE = [[-.2, -.6, .85, .15], [.5, -.62, .62, .14], [1.5, -.62, .48, .11], [2.4, -.55, .36, .08], [2.62, -.5, .16, .03]];

  /* Contour arrondi d'un couple : hexagone adouci deux fois. */
  function contour([z, b, h, wb, w, wt, m]) { const e = (h - b) * .14; let L = [[0, b], [wb, b], [w, m - e], [w, m + e], [wt, h], [0, h]]; for (let k = 0; k < 2; k++) { const q = [L[0]]; for (let i = 0; i < L.length - 1; i++) { const [a, c] = [L[i], L[i + 1]], f = t => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; if (i) q.push(f(.22)); if (i < L.length - 2) q.push(f(.78)); } q.push(L.at(-1)); L = q; } const D = L.map(p => [p[0], p[1], z]); return [...D, ...D.slice(1, -1).reverse().map(p => [-p[0], p[1], z])]; }
  /* Courbe douce entre les couples, puis peau. ouverture(x, y, z) retire des faces. */
  function peau(couples, n = 3, ouverture) {
    const S = []; for (let i = 0; i < couples.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, a = couples[Math.max(0, i - 1)], b = couples[i], c = couples[i + 1], d = couples[Math.min(couples.length - 1, i + 2)]; S.push(b.map((_, j) => { if (!j) return b[0] + (c[0] - b[0]) * t; const h = b[0] - c[0], p0 = i ? (c[j] - a[j]) / (a[0] - c[0]) * h : c[j] - b[j], p1 = i < couples.length - 2 ? (d[j] - b[j]) / (b[0] - d[0]) * h : c[j] - b[j], t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * p0 + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * p1; })); } S.push(couples.at(-1));
    const C = S.map(contour), m = C[0].length, p = C.flat(2), I = []; for (let i = 0; i < C.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m, q = [a, b, c, d].map(k => [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]]), x = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, y = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, z = (q[0][2] + q[2][2]) / 2; if (ouverture?.(x, y, z)) continue; I.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  const brut = g => { const n = g.index ? g.toNonIndexed() : g; if (n.attributes.uv) n.deleteAttribute('uv'); return n; }, fondre = l => T.mergeGeometries(l.flat(Infinity).map(brut));
  const boite = (l, h, p, x, y, z, rx = 0, ry = 0, rz = 0) => new T.BoxGeometry(l, h, p).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), cyl = (a, b, l, axe, x, y, z, n = 14) => { const g = new T.CylinderGeometry(a, b, l, n); if (axe === 'z') g.rotateX(P / 2); if (axe === 'x') g.rotateZ(P / 2); return g.translate(x, y, z); }, miroir = f => [-1, 1].map(f);
  /* Aile ou dérive : profils [envergure, avant, arrière…] empilés. */
  function profil(L) { const p = [], I = [], m = 8; for (const [h, z0, c, e] of L) for (let i = 0; i < m; i++) { const a = i / m * 2 * P, u = Math.cos(a), v = Math.sin(a); p.push(v * e * (u > 0 ? 1 : .8), h, z0 + c * u); } for (let k = 0; k < L.length - 1; k++) for (let i = 0; i < m; i++) { const a = k * m + i, b = k * m + (i + 1) % m; I.push(a, a + m, b, b, a + m, b + m); } const t = (L.length - 1) * m; for (let i = 1; i < m - 1; i++) I.push(t, t + i + 1, t + i); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }

  const mats = []; const M = (o, chaud = '#666') => { const m = new T.MeshStandardMaterial({ roughness: .7, metalness: .08, ...o }); m.userData = { chaud, env: .8 }; mats.push(m); return m; };
  /* Peinture : bariolage trois tons, vitres, portes, tôles et salissures, calculés sur la peau. */
  const BRUIT = `float hC(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float nC(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hC(i), hC(i + vec3(1,0,0)), f.x), mix(hC(i + vec3(0,1,0)), hC(i + vec3(1,1,0)), f.x), f.y), mix(mix(hC(i + vec3(0,0,1)), hC(i + vec3(1,0,1)), f.x), mix(hC(i + vec3(0,1,1)), hC(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float bte(vec2 p, vec2 c, vec2 d, float r){ vec2 q = abs(p - c) - d + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }`;
  const VITRES = `
    float bord = 9., s = 9.; vec2 c = vLoc.zy; float cote = step(.45, abs(vNl.x));
    /* pare-brise : deux glaces, montant au milieu */
    if (vLoc.z > 3.72 && vLoc.y > 2.08 && vNl.y > .15 && abs(vLoc.x) < 1.02) { vec2 w = vec2(abs(vLoc.x), vLoc.z); float d = max(max(.055 - w.x, w.x - (1.0 - .16 * smoothstep(4., 5.2, w.y))), max(w.y - 5.02, 3.86 - w.y)); s = min(s, d); }
    /* glaces de côté du poste de pilotage, taillées en biais */
    if (cote > .5) { float d = bte(c + vec2((c.y - 2.1) * .55, 0.), vec2(3.72, 2.12), vec2(.46, .36), .1); s = min(s, d); d = bte(c + vec2((c.y - 1.9) * .9, 0.), vec2(4.56, 1.88), vec2(.26, .27), .08); s = min(s, d);
      d = bte(c, vec2(-.35, 2.12), vec2(.30, .28), .12); s = min(s, d); d = bte(c, vec2(-1.75, 2.12), vec2(.30, .28), .12); s = min(s, d); }
    /* glaces du nez, sous les pieds */
    if (vLoc.z > 5.0 && vLoc.z < 5.95 && vLoc.y < 1.62 && vLoc.y > .98 && abs(vLoc.x) > .34) { s = min(s, max(max(5.12 - vLoc.z, vLoc.z - 5.72), max(1.08 - vLoc.y, vLoc.y - 1.5))); }
    float verre = 1. - smoothstep(-.012, .004, s), joint = smoothstep(.055, .03, abs(s - .02));`;
  function peinture(o = {}) {
    const m = M({ roughness: .78, side: o.double ? T.DoubleSide : T.FrontSide }, '#4f4f4f'); m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc, vNl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position; vNl = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLoc, vNl; float vVerre = 0.;\n${BRUIT}`).replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 q = vLoc * vec3(.55, .62, .42) + 3.; q += (nC(vLoc * 1.6) - .5) * .5; float a = nC(q), b = nC(q * 1.1 + 17.); vec3 k = vec3(.074, .092, .045); k = mix(k, vec3(.118, .078, .046), smoothstep(.555, .575, a)); k = mix(k, vec3(.020, .021, .018), smoothstep(.635, .655, b));
          float g = nC(vLoc * 9.) * .5 + nC(vLoc * 31.) * .5, coul = nC(vec3(vLoc.x * 6., vLoc.y * .8, vLoc.z * 14.)); k *= .82 + .3 * g; k = mix(k, vec3(.17, .135, .09), clamp(smoothstep(1.5, .7, vLoc.y + g * .5) * .45 + smoothstep(.72, .9, coul) * .10, 0., .6)); k = mix(k, k * 1.35 + .008, smoothstep(.75, .95, nC(vLoc * 3.1)) * .35);
          ${o.simple ? '' : `/* lignes de tôle et rivets */ vec2 t = abs(fract(vec2(vLoc.z, vLoc.y * 1.0) / vec2(1.15, .82) + .37) - .5) * vec2(1.15, .82); float e = min(t.x, t.y); k *= 1. - .34 * smoothstep(.014, .004, e); vec2 r = vec2(fract((abs(t.x - .03) < abs(t.y - .03) ? vLoc.y : vLoc.z) * 16.) - .5, (min(abs(t.x - .035), abs(t.y - .035))) * 16.); k *= 1. - .22 * smoothstep(.28, .14, length(r));
          ${VITRES} float porte = cote > .5 ? min(abs(bte(c, vec2(1.95, 1.78), vec2(1.02, .92), .12)), abs(bte(c, vec2(3.75, 1.62), vec2(.72, .84), .14))) : 9.; k *= 1. - .6 * smoothstep(.022, .008, porte); k = mix(k, vec3(.012), joint * .75 * (1. - verre)); k = mix(k, vec3(.010, .016, .019) * (1. + .8 * smoothstep(1.8, 2.8, vLoc.y)), verre); vVerre = verre;`} diffuseColor.rgb = k; }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .05, vVerre);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .55, vVerre);');
    }; return m;
  }
  let com = null; function commun() {
    if (com) return com; const ouverte = (x, y, z) => z > 1.0 && z < 2.9 && y > .95 && y < 2.62 && Math.abs(x) > .9;
    const peint = peinture(), peintP = peinture({ simple: 1, double: 1 }), noir = M({ color: '#161712', roughness: .85, side: T.DoubleSide }, '#777'), acier = M({ color: '#3a3b36', roughness: .55, metalness: .5 }, '#999'), gomme = M({ color: '#141412', roughness: .95 }, '#555'), pale = M({ color: '#23241f', roughness: .7 }, '#666'), chaud = M({ color: '#1b1815', roughness: .9, metalness: .3, side: T.DoubleSide }, '#ffffff'), toile = M({ color: '#5b5a45', roughness: .95 }, '#777');
    const flou = new T.MeshBasicMaterial({ color: '#171812', transparent: true, opacity: .13, depthWrite: false, side: T.DoubleSide });
    const g = {
      peau: peau(COUPLES, 3, ouverte), toit: peau(TOIT, 3), flot: T.mergeGeometries(miroir(s => { const f = peau(FLOTTEUR, 3); f.translate(s * 1.42, 0, 0); return f; })),
      derive: fondre([profil(DERIVE).rotateX(-.42).translate(0, 2.75, -9.0), profil([[0, 0, .5, .06], [1.0, -.05, .42, .05], [2.0, -.12, .3, .03], [2.05, -.12, .1, .01]]).rotateZ(P / 2).translate(-.05, 4.35, -9.75)]),
      noir: fondre([miroir(s => [boite(.42, .3, .5, s * .62, 3.2, 2.28)]), boite(1.7, .02, 1.3, 0, .74, -3.75, -.3), cyl(.05, .05, .3, 'z', .3, 1.5, 6.3, 8), boite(.03, .32, .03, 0, 2.6, 5.05, -.5), boite(.6, .05, .6, 0, 3.72, -.6)]),
      acier: fondre([cyl(.16, .24, .85, 'y', 0, 3.95, 0), cyl(.44, .38, .18, 'y', 0, 4.3, 0, 20), cyl(.26, .4, .16, 'y', 0, 4.46, 0, 18), [0, 1, 2, 3].map(i => [boite(.2, .13, .95, 0, 4.32, .7).rotateY(i * P / 2), cyl(.035, .035, .5, 'y', .2, 4.1, .34, 6).rotateY(i * P / 2)]), miroir(s => [cyl(.07, .07, .62, 'y', s * 1.62, .62, -2.2, 10), boite(.5, .09, .12, s * 1.42, .8, -2.2)]), cyl(.075, .075, .75, 'y', 0, .62, 4.35, 10), cyl(.035, .035, .5, 'x', 0, .3, 4.35, 8), /* treuil */ boite(.2, .16, .7, -1.12, 3.05, 1.9), cyl(.12, .12, .24, 'x', -1.32, 3.0, 2.2, 12), /* cisaille à câbles et boule optronique */ cyl(.24, .24, .3, 'y', 0, .98, 5.75, 16)]),
      optique: fondre([new T.SphereGeometry(.25, 18, 12).translate(0, .82, 5.75)]),
      gomme: fondre([miroir(s => cyl(.4, .4, .26, 'x', s * 1.62, .4, -2.2, 20)), miroir(s => cyl(.27, .27, .16, 'x', s * .22, .27, 4.35, 18))]),
      echap: fondre(miroir(s => [cyl(.27, .24, .95, 'z', s * .86, 3.18, -2.75, 16).applyMatrix4(new T.Matrix4().makeRotationY(-s * .0)), cyl(.22, .22, .5, 'z', s * .92, 3.2, -3.1, 14)])),
      cabine: fondre([boite(2.5, .06, 6.2, 0, .93, -.2), boite(1.8, .06, 6.2, 0, 2.9, -.2), [3.05, -3.1].map(z => [boite(2.44, 1.2, .06, 0, 1.55, z), boite(2.1, .5, .06, 0, 2.38, z), boite(1.85, .35, .06, 0, 2.8, z)])]), sieges: fondre(miroir(s => [0, 1, 2, 3, 4].map(i => [boite(.42, .06, .48, s * .92, 1.36, -.1 - i * .58), boite(.06, .7, .48, s * 1.16, 1.75, -.1 - i * .58)]))),
      pale: fondre([0, 1, 2, 3].map(i => [boite(.62, .045, 6.6, .06, 0, 4.45).rotateZ(.06), boite(.62, .04, .55, -.02, -.02, 7.9, 0, .28).rotateZ(.06), boite(.24, .08, .5, 0, 0, 1.2)].map(b => b.rotateX(-.012).rotateY(i * P / 2)))),
      anti: fondre([[0, 1, 2, 3].map(i => boite(.03, 1.28, .24, 0, .86, 0).rotateX(i * P / 2)), cyl(.13, .13, .34, 'x', -.1, 0, 0, 12)]),
      arme: fondre([boite(.1, .13, .62, 0, 0, .05), cyl(.022, .022, .72, 'z', 0, .02, .68, 8), cyl(.034, .034, .12, 'z', 0, .02, 1.05, 8), boite(.05, .16, .08, 0, -.1, -.3, .3), boite(.16, .18, .24, .14, -.06, .1), cyl(.014, .014, .1, 'y', 0, .1, .95, 6)]), pied: fondre([cyl(.04, .05, .5, 'y', 0, -.32, 0, 8), boite(.5, .05, .12, -.2, -.55, 0)])
    }; for (const k in g) if (!g[k].attributes.normal) g[k].computeVertexNormals(); return com = { g, peint, peintP, noir, acier, gomme, pale, chaud, toile, flou };
  }
  function inscription(t, l, h, police = 800) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / l); const x = c.getContext('2d'); if (t === 'cocarde') { for (const [r, k] of [[1, '#8d2a22'], [.68, '#b9b5a3'], [.36, '#27345c']]) { x.fillStyle = k; x.beginPath(); x.arc(256, 256, 250 * r, 0, 7); x.fill(); } } else { x.fillStyle = '#0d0e0b'; x.font = `${police} ${c.height * .82}px "Saira Condensed",Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 256, c.height * .54, 500); } const q = new T.CanvasTexture(c); q.colorSpace = T.SRGBColorSpace; q.anisotropy = 8; const m = new T.MeshStandardMaterial({ map: q, transparent: true, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2 }); m.userData = { chaud: '#444', env: .5 }; mats.push(m); return new T.Mesh(new T.PlaneGeometry(l, h), m); }

  function creer() {
    const C = commun(), g = new T.Group(), pose = (geo, m, p = g) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    pose(C.g.peau, C.peint); pose(C.g.toit, C.peintP); pose(C.g.flot, C.peintP); pose(C.g.derive, C.peintP); pose(C.g.noir, C.noir); pose(C.g.acier, C.acier); pose(C.g.optique, C.noir); const roues = pose(C.g.gomme, C.gomme); pose(C.g.echap, C.chaud); pose(C.g.cabine, C.noir).castShadow = false; pose(C.g.sieges, C.toile).castShadow = false;
    for (const s of [-1, 1]) { const t = inscription('ARMÉE DE TERRE', 2.3, .27); t.position.set(s * .80, 2.72, -5.35); t.rotation.set(0, s * P / 2, 0); t.rotation.y = s * (P / 2 + .27) ; t.position.x = s * .80; t.rotation.order = 'YXZ'; t.rotation.x = -.14; g.add(t); const c = inscription('cocarde', .5, .5); c.position.set(s * 1.22, 2.1, -2.72); c.rotation.order = 'YXZ'; c.rotation.y = s * P / 2; c.rotation.x = -.24; g.add(c); }
    const rotor = new T.Group(); rotor.position.set(0, 4.34, 0); const pales = pose(C.g.pale, C.pale, rotor), disque = new T.Mesh(new T.CircleGeometry(8.1, 56).rotateX(-P / 2), C.flou); disque.position.y = .03; rotor.add(disque); g.add(rotor); const anti = new T.Group(); anti.position.set(.36, 4.55, -9.95); pose(C.g.anti, C.pale, anti); const d2 = new T.Mesh(new T.CircleGeometry(1.5, 28).rotateY(P / 2), C.flou); anti.add(d2); g.add(anti);
    /* Mitrailleuse de sabord gauche, sur son pied */ const arme = new T.Group(); arme.position.set(1.2, 1.95, 1.95); arme.rotation.y = P / 2; pose(C.g.arme, C.acier, arme); g.add(arme); const pied = pose(C.g.pied, C.acier); pied.position.copy(arme.position);
    const cable = new T.Mesh(new T.CylinderGeometry(.018, .018, 1, 5).translate(0, -.5, 0), C.acier); cable.position.set(-1.5, 2.95, 2.2); cable.visible = false; g.add(cable); g.userData = { rotor, anti, arme, cable, disque, haut: 4.6 }; return g;
  }
  return { creer, reflets(t) { mats.forEach(m => { m.envMap = t; m.envMapIntensity = m.userData.env; m.needsUpdate = true; }); }, nuit(v) { mats.forEach(m => { m.userData.env = v ? .04 : .8; m.envMapIntensity = m.userData.env; }); }, chaleur(ir) { mats.forEach(m => { m.emissive.set(ir ? m.userData.chaud : '#000'); m.envMapIntensity = ir ? 0 : m.userData.env; }); }, coque: () => commun().g.peau };
})();
