/* ===== CHAR LECLERC =====
   Modèle entièrement construit par le code, aux cotes réelles : caisse 6,88 m, largeur 3,60 m,
   canon de 120 mm dépassant à 9,87 m, galets de 700 mm, chenilles de 635 mm.
   Repère : x à gauche, y depuis le sol, z vers l'avant. */
const Char = (() => {
  const T = THREE, { borne } = Relief, { VOIE, GALETS, RG, CG } = Physique;
  const CAMO = 1, BRUT = 0;
  /* ---------- Outils de modelage ---------- */
  function fini(g, teinte, camo) {
    const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
    const n = q.attributes.position.count, c = new T.Color(teinte || '#fff'), a = new Float32Array(n * 3), m = new Float32Array(n).fill(camo); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    q.setAttribute('color', new T.BufferAttribute(a, 3)); q.setAttribute('camo', new T.BufferAttribute(m, 1)); if (!q.attributes.normal) q.computeVertexNormals(); return q;
  }
  /* Volume tendu entre plusieurs contours de même nombre de points. */
  function loft(C, teinte, camo = CAMO, fermer = true) {
    const P = [], tri = (a, b, c) => P.push(...a, ...b, ...c), n = C[0].length;
    for (let k = 0; k < C.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = C[k][i], b = C[k][j], c = C[k + 1][j], d = C[k + 1][i]; tri(a, b, c); tri(a, c, d); }
    if (fermer) { const cap = (L, inv) => { const o = L.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; inv ? tri(o, L[j], L[i]) : tri(o, L[i], L[j]); } }; cap(C[0], true); cap(C[C.length - 1], false); }
    /* Faces toujours tournées vers l'extérieur : on retourne tout si le volume est négatif. */
    let v = 0; for (let i = 0; i < P.length; i += 9) v += P[i] * (P[i + 4] * P[i + 8] - P[i + 5] * P[i + 7]) - P[i + 1] * (P[i + 3] * P[i + 8] - P[i + 5] * P[i + 6]) + P[i + 2] * (P[i + 3] * P[i + 7] - P[i + 4] * P[i + 6]); if (v < 0) for (let i = 0; i < P.length; i += 9) for (let k = 0; k < 3; k++) { const t = P[i + k]; P[i + k] = P[i + 3 + k]; P[i + 3 + k] = t; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return fini(g, teinte, camo);
  }
  const rect = (w, l, y, x = 0, z = 0) => [[x - w / 2, y, z + l / 2], [x + w / 2, y, z + l / 2], [x + w / 2, y, z - l / 2], [x - w / 2, y, z - l / 2]];
  /* Pavé aux arêtes hautes cassées : accroche la lumière. */
  function pave(w, h, l, x, y, z, o = {}) {
    const c = Math.min(o.c ?? .025, w * .3, h * .45, l * .3), g = loft([rect(w - (o.b ? 2 * c : 0), l - (o.b ? 2 * c : 0), 0), ...(o.b ? [rect(w, l, c)] : []), rect(w, l, h - c), rect(w - 2 * c, l - 2 * c, h)], o.t, o.m ?? CAMO); g.translate(0, -h / 2, 0);
    if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry); return g.translate(x, y, z);
  }
  function cyl(r1, r2, h, x, y, z, o = {}) { const g = new T.CylinderGeometry(r1, r2, h, o.n || 14, 1); if (o.axe === 'z') g.rotateX(Math.PI / 2); if (o.axe === 'x') g.rotateZ(Math.PI / 2); if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry); return fini(g.translate(x, y, z), o.t, o.m ?? CAMO); }
  function tour(profil, n = 22, teinte = '#fff', camo = BRUT) { return fini(new T.LatheGeometry(profil.map(p => new T.Vector2(p[0], p[1])), n).rotateZ(-Math.PI / 2), teinte, camo); }
  const NOIR = '#1c1d1a', CAOUT = '#26272a', ACIER = '#55564f', TOILE = '#5b5a41', VERRE = '#0d1518', SOMBRE = '#101110';
  const miroir = (L, f) => { for (const s of [1, -1]) L.push(...[].concat(f(s))); };

  /* ---------- Caisse ---------- */
  function caisse() {
    const L = [];
    /* Bac central, entre les chenilles */
    const bac = (w, P) => P.map(([z, y]) => [w, y, z]); const prof = [[3.40, 1.06], [2.98, .56], [2.80, .5], [-3.05, .5], [-3.36, .82], [-3.36, 1.24], [2.70, 1.24], [3.1, 1.2]];
    L.push(loft([bac(-1.06, prof), bac(1.06, prof)]));
    /* Dessus de caisse, au-dessus des chenilles */
    const haut = [[3.43, 1.07], [3.36, 1.02], [2.72, 1.23], [-3.36, 1.23], [-3.40, 1.28], [-3.36, 1.63], [-1.5, 1.63], [-1.36, 1.535], [1.35, 1.535], [2.05, 1.47]];
    { const g = [-1.72, -1.66, 1.66, 1.72], k = [.03, 0, 0, .03]; L.push(loft(g.map((w, i) => haut.map(([z, y], j) => [w, y - (j > 4 || !j ? k[i] : 0), z])))); }
    /* Glacis : volet du pilote, épiscopes, crochets */
    L.push(cyl(.33, .36, .09, .66, 1.45, 2.36, { n: 18, rx: .07 }), pave(.1, .04, .3, .66, 1.505, 2.3)); for (const a of [-.55, 0, .55]) L.push(pave(.2, .12, .12, .66 - Math.sin(a) * .46, 1.42, 2.36 + Math.cos(a) * .46, { ry: -a }), pave(.15, .06, .02, .66 - Math.sin(a) * .53, 1.44, 2.36 + Math.cos(a) * .53, { ry: -a, t: VERRE, m: 0 }));
    L.push(pave(1.5, .035, .9, -.55, 1.415, 2.35, { rx: .27 }), pave(.3, .03, .4, 1.22, 1.44, 2.2, { rx: .2 })); for (let i = 0; i < 5; i++) L.push(pave(.05, .035, .5, -1.1 + i * .27, 1.44, 2.37, { rx: .27 }));
    miroir(L, s => [pave(.34, .2, .2, s * 1.3, 1.37, 2.86, { c: .04 }), cyl(.07, .07, .04, s * 1.37, 1.38, 2.97, { axe: 'z', t: '#e9e6d5', m: 0 }), cyl(.05, .05, .04, s * 1.22, 1.38, 2.97, { axe: 'z', t: '#b98a35', m: 0 }), pave(.42, .02, .03, s * 1.3, 1.5, 2.96, { t: NOIR, m: 0 }),
      pave(.1, .2, .16, s * .72, .92, 3.33, { t: ACIER, m: 0, rx: .7 }), cyl(.07, .07, .06, s * .72, .9, 3.42, { axe: 'x', t: ACIER, m: 0, n: 10 }),
      /* garde-boue avant et bavette */ pave(.72, .03, .72, s * 1.37, 1.17, 3.12, { rx: .3 }), pave(.7, .26, .025, s * 1.37, .98, 3.46, { t: CAOUT, m: 0, rx: -.1 })]);
    /* Blindages latéraux : trois épais à l'avant, puis tôles fines et bavettes */
    miroir(L, s => { const q = []; for (let i = 0; i < 3; i++) { const z = 2.62 - i * .98; q.push(loft([rect(.95, .74, 0), rect(.95, .74, .07), rect(.89, .68, .115)]).rotateX(Math.PI / 2).rotateY(Math.PI / 2 * s).translate(s * 1.715, .97, z)); for (const y of [.72, 1.22]) for (const e of [-.34, .34]) q.push(cyl(.028, .028, .03, s * 1.84, y, z + e, { axe: 'x', n: 6, t: ACIER, m: .6 })); q.push(pave(.05, .09, .12, s * 1.8, 1.33, z, { c: .01 })); }
      for (let i = 0; i < 4; i++) { const z = -.33 - i * .72; q.push(pave(.035, .5, .7, s * 1.735, 1.08, z, { c: .012 }), pave(.045, .035, .66, s * 1.745, 1.24, z, { c: .01 }), pave(.045, .035, .66, s * 1.745, .96, z, { c: .01 }), pave(.02, .22, .69, s * 1.728, .74, z, { t: CAOUT, m: 0, c: .005 })); } return q; });
    /* Coffres d'aile, câbles de remorquage, outils */
    miroir(L, s => { const q = [pave(.4, .17, 1.1, s * 1.48, 1.6, .75, { c: .03 }), pave(.4, .17, 1.05, s * 1.48, 1.6, -.4, { c: .03 }), pave(.36, .1, .7, s * 1.48, 1.55, 1.75, { c: .02 })]; for (const z of [.4, 1.1, -.1, -.7]) q.push(pave(.025, .06, .07, s * 1.69, 1.6, z, { t: ACIER, m: .5 }));
      const ct = new T.CatmullRomCurve3([[1.62, 1.66, -1.7], [1.62, 1.67, -2.6], [1.5, 1.67, -3.15], [1.25, 1.67, -3.2], [1.2, 1.67, -2.5], [1.22, 1.67, -1.75]].map(p => new T.Vector3(p[0] * s, p[1], p[2]))); q.push(fini(new T.TubeGeometry(ct, 26, .022, 6), '#3b3a34', 0)); return q; });
    /* Plage arrière : grilles du moteur Hyperbar */
    L.push(pave(2.1, .03, 1.62, 0, 1.645, -2.42, { c: .015 })); for (const [x, w] of [[-.68, .6], [.68, .6], [0, .56]]) { L.push(pave(w, .02, 1.3, x, 1.665, -2.42, { t: SOMBRE, m: 0, c: .005 })); for (let i = 0; i < 13; i++) L.push(pave(w, .035, .045, x, 1.675, -1.84 - i * .097, { rx: .5, c: .008 })); }
    /* Face arrière : échappement à gauche, feux, coffre, fûts */
    L.push(pave(.72, .36, .1, .85, 1.42, -3.41, { c: .02 })); for (let i = 0; i < 7; i++) L.push(pave(.64, .03, .06, .85, 1.29 + i * .045, -3.47, { rx: .5, t: '#2a2723', m: .15, c: .006 })); L.push(pave(.8, .36, .22, -.8, 1.42, -3.47, { c: .03 }), pave(.5, .3, .12, 0, 1.05, -3.4, { c: .02 }), cyl(.09, .09, .16, 0, .9, -3.46, { axe: 'z', t: ACIER, m: 0 }));
    miroir(L, s => [pave(.16, .12, .06, s * 1.5, 1.42, -3.42, { t: NOIR, m: 0 }), pave(.09, .05, .02, s * 1.5, 1.43, -3.46, { t: '#7c1a12', m: 0, c: .005 }), pave(.66, .34, .025, s * 1.4, 1.08, -3.5, { t: CAOUT, m: 0 }), pave(.1, .18, .14, s * .72, .86, -3.4, { t: ACIER, m: 0 }), pave(.05, .3, .5, s * .95, 1.52, -3.66), cyl(.27, .27, .92, s * .56, 1.7, -3.76, { axe: 'x', n: 20 }), cyl(.28, .28, .04, s * .3, 1.7, -3.76, { axe: 'x', n: 20, t: '#8b8d80', m: .8 }), cyl(.28, .28, .04, s * .82, 1.7, -3.76, { axe: 'x', n: 20, t: '#8b8d80', m: .8 })]);
    return T.mergeGeometries(L);
  }

  /* ---------- Tourelle (repère : axe de rotation, au ras de la caisse) ---------- */
  const AXE = [0, 1.55, .12];
  function tourelle() {
    const L = [], plan = (k, y, av = 0) => { const d = [[.44, 1.98 - av], [1.14, 1.74 - av], [1.58, 1.02 - av * .5], [1.62, -1.1], [1.46, -2.36]].map(([x, z]) => [x * k, y, z < -2 ? z + (1 - k) : z]); return [...d, ...d.slice().reverse().map(([x, a, z]) => [-x, a, z])]; };
    L.push(cyl(1.12, 1.16, .1, 0, .02, 0, { n: 28, t: '#4a4b45', m: .4 }), loft([plan(.95, .06, .05), plan(1, .17), plan(.985, .66, .08), plan(.9, .87, .34)].map(c => c.slice().reverse())));
    /* Joues : modules de blindage rapportés, séparés par des joints */
    miroir(L, s => { const q = [], face = (a, b, y0, y1, e) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l * s, nz = dx / l * s, sg = nx * s > 0 || nz > 0 ? 1 : -1, N = [nx * sg, nz * sg]; const P = (p, y, d, r) => [p[0] + N[0] * d + dx / l * r, y, p[1] + N[1] * d + dz / l * r]; const c = [[P(a, y0, -.02, .015), P(b, y0, -.02, -.015), P(b, y1, -.02, -.015), P(a, y1, -.02, .015)], [P(a, y0, e, .03), P(b, y0, e, -.03), P(b, y1, e - .02, -.03), P(a, y1, e - .02, .03)]]; const g = loft(s > 0 ? c.map(k => k.slice().reverse()) : c); q.push(g); };
      face([s * .47, 1.97], [s * 1.13, 1.745], .2, .63, .07); face([s * 1.15, 1.72], [s * 1.575, 1.03], .2, .64, .07);
      for (let i = 0; i < 4; i++) { const z = .62 - i * .8, x = i === 3 ? 1.57 : 1.6; q.push(pave(.2, .5, .76, s * (x + .08), .43, z, { c: .035, b: 1 }), pave(.02, .05, .1, s * (x + .19), .56, z, { t: ACIER, m: .5, c: .005 }), pave(.02, .02, .62, s * (x + .185), .3, z, { c: .005 })); } return q; });
    /* Masque et berceau */
    L.push(pave(.86, .62, .5, 0, .45, 1.62, { t: '#fff', c: .06 }));
    /* Toit : viseur panoramique du chef (gauche), viseur du tireur (droite), tourelleaux */
    L.push(pave(.62, .34, .72, -.78, 1.0, .98, { c: .05 }), pave(.44, .22, .04, -.78, 1.02, 1.35, { t: VERRE, m: 0 }), pave(.08, .3, .3, -1.06, 1.01, 1.42), pave(.08, .3, .3, -.5, 1.01, 1.42), pave(.62, .04, .3, -.78, 1.18, 1.42));
    L.push(cyl(.38, .4, .1, .66, .92, -.32, { n: 20 }), cyl(.3, .32, .06, .66, 1.0, -.32, { n: 18 })); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; L.push(pave(.17, .1, .09, .66 + Math.sin(a) * .4, .95, -.32 + Math.cos(a) * .4, { ry: a, c: .02 }), pave(.13, .05, .015, .66 + Math.sin(a) * .45, .96, -.32 + Math.cos(a) * .45, { ry: a, t: VERRE, m: 0, c: .003 })); }
    L.push(cyl(.33, .35, .08, -.66, .91, -.3, { n: 20 }), pave(.12, .05, .5, -.66, .97, -.3)); for (const a of [-.6, 0, .6]) L.push(pave(.16, .09, .09, -.66 + Math.sin(a) * .42, .93, -.3 + Math.cos(a) * .42, { ry: a }));
    /* Mitrailleuse de 7,62 */
    L.push(cyl(.03, .04, .24, -1.0, 1.02, -.1, { t: NOIR, m: 0, n: 8 }), pave(.08, .1, .5, -1.0, 1.17, .0, { t: NOIR, m: 0 }), cyl(.014, .018, .62, -1.0, 1.18, .52, { axe: 'z', t: NOIR, m: 0, n: 8 }), pave(.14, .14, .16, -1.14, 1.12, .02, { t: '#3f4634', m: 0 }));
    /* Nuque : panneaux d'évacuation, corbeilles, bâches, capteur de vent */
    for (const x of [-.72, 0, .72]) L.push(pave(.66, .035, .8, x, .885, -1.62, { c: .015 }), cyl(.03, .03, .03, x - .25, .91, -1.3, { t: ACIER, m: .4, n: 8 }), cyl(.03, .03, .03, x + .25, .91, -1.3, { t: ACIER, m: .4, n: 8 }));
    { const t = (a, b, r = .018) => { const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new T.CylinderGeometry(r, r, v.length(), 6); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())); L.push(fini(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), '#fff', 1)); };
      for (const y of [.2, .48, .76]) { t([-1.42, y, -2.36], [-1.36, y, -2.98]); t([1.42, y, -2.36], [1.36, y, -2.98]); t([-1.36, y, -2.98], [1.36, y, -2.98]); } for (let i = 0; i <= 8; i++) { const x = -1.36 + i * .34; t([x, .2, -2.98], [x, .76, -2.98], .012); t([x, .2, -2.98], [x, .2, -2.36], .012); }
      L.push(cyl(.19, .19, 1.5, .45, .42, -2.68, { axe: 'x', t: TOILE, m: 0, n: 12 }), cyl(.15, .15, 1.2, .5, .72, -2.66, { axe: 'x', t: '#4d5138', m: 0, n: 12 }), pave(.36, .46, .3, -.95, .46, -2.68, { t: '#4a5237', m: 0, c: .05 }), pave(.3, .4, .32, -.55, .42, -2.68, { t: '#5d5640', m: 0, c: .06 })); for (const x of [-.1, .45, 1]) L.push(cyl(.197, .197, .035, x, .42, -2.68, { axe: 'x', t: '#33321f', m: 0, n: 12 })); }
    /* Lance-pots GALIX : sept tubes de chaque côté, vers l'arrière */
    miroir(L, s => { const q = [pave(.12, .36, .66, s * 1.58, .56, -2.05, { t: '#4c4f45', m: .5 })]; for (let i = 0; i < 7; i++) { const a = (i - 3) * .16; q.push(cyl(.05, .05, .3, s * (1.7 + .01 * (i % 2)), .62 + (i % 2) * .13, -1.8 - i * .083, { rz: -s * .95, ry: s * a, t: '#3c4035', m: .35, n: 10 })); } return q; });
    L.push(cyl(.012, .02, .55, .1, 1.12, -2.1, { t: NOIR, m: 0, n: 6 }), cyl(.05, .05, .07, .1, 1.42, -2.1, { t: NOIR, m: 0, n: 8 }));
    miroir(L, s => cyl(.05, .07, .16, s * 1.2, .93, -2.15, { t: NOIR, m: 0, n: 8 }));
    return T.mergeGeometries(L);
  }
  const TOURILLON = [0, .47, 1.5];
  function canon() {
    const L = [], z = v => v - TOURILLON[2]; const c = (a, b, r1, r2, o) => L.push(cyl(r2, r1, b - a, 0, 0, z((a + b) / 2), { axe: 'z', n: 18, ...o }));
    L.push(pave(.7, .46, .5, 0, 0, z(1.98), { c: .07, b: 1 }), pave(.44, .36, .3, 0, 0, z(2.3), { c: .07, b: 1 })); c(2.4, 2.56, .19, .17); c(2.56, 3.9, .142, .138); c(3.9, 3.95, .15, .15); c(3.95, 5.1, .13, .122); c(5.1, 5.15, .135, .135); c(5.15, 6.2, .112, .102); c(6.2, 6.31, .11, .11, { t: '#5b5c55', m: .5 }); L.push(cyl(.06, .06, .02, 0, 0, z(6.312), { axe: 'z', t: '#050505', m: 0 }), pave(.07, .06, .1, 0, .13, z(6.2), { t: NOIR, m: 0 }), cyl(.03, .03, .3, -.26, .02, z(2.3), { axe: 'z', t: SOMBRE, m: 0, n: 10 }));
    return T.mergeGeometries(L);
  }
  function viseur() { return T.mergeGeometries([cyl(.2, .24, .14, 0, .07, 0, { n: 18 }), pave(.36, .4, .4, 0, .34, 0, { c: .06, b: 1 }), pave(.22, .2, .03, 0, .38, .2, { t: VERRE, m: 0, c: .005 }), pave(.3, .03, .1, 0, .52, .23)]); }

  /* ---------- Train de roulement ---------- */
  function galet() { const d = x => tour([[0, x - .02], [.09, x - .03], [.12, x], [.2, x + .012], [.27, x], [.285, x - .035], [.35, x - .035], [.35, x - .215], [.28, x - .215], [.27, x - .19], [0, x - .19]], 20, '#b8bba9', 1); const p = [d(.27), d(-.065)]; for (const q of p) { const c = q.attributes.color, m = q.attributes.camo, P = q.attributes.position; for (let i = 0; i < c.count; i++) if (Math.hypot(P.getY(i), P.getZ(i)) > .283) { c.setXYZ(i, .021, .021, .023); m.setX(i, 0); } } for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; for (const s of [1, -1]) p.push(cyl(.018, .018, .03, s * .28, Math.cos(a) * .165, Math.sin(a) * .165, { axe: 'x', n: 6, t: ACIER, m: 0 })); } p.push(cyl(.08, .08, .58, 0, 0, 0, { axe: 'x', n: 12, t: ACIER, m: .4 })); return T.mergeGeometries(p); }
  function barbotin() { const p = [tour([[0, .3], [.12, .3], [.16, .26], [.26, .27], [.29, .22], [.29, -.22], [.26, -.27], [.16, -.26], [0, -.3]], 22, '#8d8f82', .8)]; for (const x of [.24, -.24]) for (let i = 0; i < 12; i++) p.push(pave(.05, .1, .07, 0, .32, 0, { t: ACIER, m: .15, c: .02 }).rotateX(i / 12 * 6.283).translate(x, 0, 0)); return T.mergeGeometries(p); }
  function maillon() { const p = [pave(.635, .045, .135, 0, 0, 0, { t: '#4a4640', m: 0, c: .012, b: 1 }), pave(.25, .035, .1, .16, -.036, 0, { t: '#222325', m: 0, c: .01 }), pave(.25, .035, .1, -.16, -.036, 0, { t: '#222325', m: 0, c: .01 }), pave(.05, .1, .07, 0, .06, 0, { t: '#5a564e', m: 0, c: .02 }), cyl(.026, .026, .64, 0, 0, .075, { axe: 'x', n: 6, t: '#57534a', m: 0 })]; return T.mergeGeometries(p); }

  /* ---------- Peinture : camouflage trois tons, poussière et boue ---------- */
  const U = { boue: { value: .12 }, humide: { value: 0 }, grain: { value: null } };
  function peinture(reflets, decal = 0) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .74, metalness: .06, envMap: reflets, envMapIntensity: .6 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uBoue: U.boue, uHumide: U.humide, uGrain: U.grain, uDecal: { value: decal } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float camo; varying float vCamo; varying vec3 vO, vNo; uniform float uDecal;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vCamo = camo; vNo = normal; vO = transformed;
        #ifdef USE_INSTANCING
          vO = (instanceMatrix * vec4(transformed, 1.)).xyz; vNo = mat3(instanceMatrix) * normal;
        #endif
        vO.y += uDecal;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vCamo; varying vec3 vO, vNo; uniform float uBoue, uHumide; uniform sampler2D uGrain;
        float tri(vec3 p, float e){ vec3 n = abs(vNo); n /= n.x + n.y + n.z; return texture2D(uGrain, p.zy * e).r * n.x + texture2D(uGrain, p.xz * e).r * n.y + texture2D(uGrain, p.xy * e).r * n.z; }
        float onde(vec3 p){ return sin(p.x * 1.7 + sin(p.z * 1.3 + p.y) * 1.4) + sin(p.z * 1.55 + sin(p.x * 1.9 - p.y * 1.2) * 1.3) + .6 * sin(p.y * 2.6 + p.z * .8 + p.x); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float g1 = tri(vO, .9), g2 = tri(vO + 3.1, .23), salete;
        { float a = onde(vO * 1.05 + (g2 - .6) * .1), b = onde(vO * .95 + 7.3 + (g2 - .6) * .1); vec3 c = vec3(.092, .118, .058); c = mix(c, vec3(.128, .078, .043), smoothstep(.62, .68, a)); c = mix(c, vec3(.020, .021, .019), smoothstep(1.02, 1.08, b));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * c * (.72 + .5 * g1), vCamo); diffuseColor.rgb *= .8 + .35 * g2;
          float bas = 1. - smoothstep(.35, 1.0 + 1.5 * uBoue, vO.y + (g2 - .6) * 1.5 + (g1 - .6) * .5), pl = smoothstep(.35, .9, vNo.y) * .35; salete = clamp(bas * (.42 + uBoue * .9) * (.55 + .75 * g1) + pl * (.2 + uBoue * .6) * g1, 0., .95);
          vec3 terre = mix(vec3(.235, .175, .1), vec3(.115, .078, .045), smoothstep(.15, .5, uBoue)); diffuseColor.rgb = mix(diffuseColor.rgb, terre * (.55 + .65 * g1), salete); diffuseColor.rgb *= 1. - .35 * uHumide; }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(mix(roughnessFactor + (g1 - .6) * .3, .96, salete) - uHumide * .45, .12, 1.);');
    }; return m;
  }
  function inscription(texte, w, h, fond) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); if (fond) { g.fillStyle = fond; g.fillRect(0, 0, c.width, c.height); } g.fillStyle = '#e6e2d3'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${c.height * (fond ? .78 : .8)}px "Saira Condensed",sans-serif`; g.fillText(texte, 256, c.height * .54, 500); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, opacity: .92 })); }

  function creer(reflets, grain) {
    U.grain.value = grain; const racine = new T.Group(), corps = new T.Group(), tour1 = new T.Group(), arme = new T.Group(), recul = new T.Group(), pano = new T.Group(), M = peinture(reflets), Mt = peinture(reflets, AXE[1]);
    racine.add(corps); corps.position.y = -CG; const mesh = (g, m = M) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; return q; };
    const gC = caisse(), gT = tourelle(), gA = canon(); corps.add(mesh(gC), tour1); tour1.position.set(...AXE); tour1.add(mesh(gT, Mt), arme, pano); arme.position.set(...TOURILLON); arme.add(recul); recul.add(mesh(gA, Mt)); pano.position.set(.66, .87, .42); pano.add(mesh(viseur(), Mt));
    const antennes = [1.2, -1.2].map(x => { const a = new T.Mesh(new T.CylinderGeometry(.006, .014, 2.3, 5).translate(0, 1.15, 0), new T.MeshLambertMaterial({ color: '#1b1c19' })); a.position.set(x, 1, -2.15); tour1.add(a); return a; });
    for (const s of [1, -1]) { const n = inscription('DOMPAIRE - 1944', 1.25, .19); n.position.set(s * 1.788, .46, -.18); n.rotation.y = s * Math.PI / 2; tour1.add(n); }
    { const a = inscription('6954 0082', .62, .12, '#0e0f0d'); a.position.set(-.55, 1.0, 3.40); a.rotation.x = -.35; a.position.y = .93; a.position.z = 3.315; a.rotation.x = .7; corps.add(a); const b = inscription('6954 0082', .62, .12, '#0e0f0d'); b.position.set(-.8, 1.36, -3.592); b.rotation.y = Math.PI; corps.add(b); }
    /* Phares */
    const phares = []; for (const s of [1, -1]) { const l = new T.Mesh(new T.CircleGeometry(.075, 14), new T.MeshBasicMaterial({ color: '#fff4d4', fog: false })); l.position.set(s * 1.37, 1.38, 2.995); l.visible = false; corps.add(l); phares.push(l); }
    /* Galets, barbotins, chenilles */
    const roues = new T.InstancedMesh(galet(), M, 14), barb = new T.InstancedMesh(barbotin(), M, 2), NB = 84, chen = new T.InstancedMesh(maillon(), M, NB * 2), bras = new T.InstancedMesh(pave(.1, .14, .52, 0, 0, 0, { t: '#7d8072', m: .8 }), M, 12); for (const m of [roues, barb, chen, bras]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); corps.add(m); } roues.castShadow = barb.castShadow = bras.castShadow = false;
    const o = new T.Object3D(), cour = [[], []], pts = [], mz = new T.Matrix4();
    /* Tracé de la chenille : tangentes et arcs autour des roues, dans le plan (z, y). */
    function ruban(C, fleche) {
      pts.length = 0; const n = C.length, N = []; for (let i = 0; i < n; i++) { const a = C[i], b = C[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, k = borne((a[2] - b[2]) / l, -1, 1), h = Math.sqrt(1 - k * k); N.push([ux * k - uy * h, uy * k + ux * h]); }
      for (let i = 0; i < n; i++) {
        const c = C[i], e = N[(i + n - 1) % n], s = N[i], a = Math.atan2(e[1], e[0]); let d = Math.atan2(s[1], s[0]) - a; while (d > Math.PI) d -= 6.28318; while (d < -Math.PI) d += 6.28318; if (d > 0 && d < 1.6 && (i === 0 || i === n - 1)) d = d; const m = d < -.02 ? Math.max(1, Math.ceil(-d / .22)) : 0;
        if (!m) { const t = a + d / 2; pts.push(c[0] + Math.cos(t) * c[2], c[1] + Math.sin(t) * c[2]); } else for (let j = 0; j <= m; j++) { const t = a + d * j / m; pts.push(c[0] + Math.cos(t) * c[2], c[1] + Math.sin(t) * c[2]); }
        if (i === n - 1) { const x0 = pts[pts.length - 2], y0 = pts[pts.length - 1], f = C[0], x1 = f[0] + s[0] * f[2], y1 = f[1] + s[1] * f[2]; for (let j = 1; j < 10; j++) { const t = j / 10; pts.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - fleche * Math.sin(Math.PI * t) - .012 * Math.sin(Math.PI * 5 * t) * (t > .1 ? 1 : 0)); } }
      }
      return pts;
    }
    const angle = [0, 0]; let tension = .04;
    function animer(E, dt) {
      const L = [E.chenG, E.chenD]; tension += (.035 + .03 * Math.abs(Math.sin(E.chenG * 1.3)) * Math.min(1, Math.abs(E.vit) / 8) - tension) * .3;
      for (let c = 0; c < 2; c++) {
        const x = c ? -VOIE : VOIE, C = [[3.0, .85, .37]]; for (let i = 0; i < 6; i++) { const g = E.galets[c * 6 + i], y = RG + borne(g.d, -.135, .32); C.push([g.z, y, .385]); o.position.set(x, y, g.z); o.rotation.set(L[c] / .385, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); roues.setMatrixAt(c * 7 + i, o.matrix); const px = g.z + .46, py = .62, a = Math.atan2(y - py, g.z - px); o.position.set(x - Math.sign(x) * .38, (y + py) / 2, (g.z + px) / 2); o.rotation.set(-a, 0, 0); o.updateMatrix(); bras.setMatrixAt(c * 6 + i, o.matrix); }
        C.push([-2.98, .83, .37]); o.rotation.set(L[c] / .37, 0, 0); o.position.set(x, .85, 3.0); o.updateMatrix(); roues.setMatrixAt(c * 7 + 6, o.matrix); o.position.set(x, .83, -2.98); o.updateMatrix(); barb.setMatrixAt(c, o.matrix);
        const P = ruban(C, tension), n = P.length / 2; let tot = 0; const S = cour[c]; S.length = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; S.push(tot); tot += Math.hypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]); } S.push(tot);
        const pas = tot / NB; let d = ((L[c] % pas) + pas) % pas, k = 0; for (let i = 0; i < NB; i++, d += pas) { while (k < n - 1 && S[k + 1] < d) k++; const j = (k + 1) % n, l = S[k + 1] - S[k] || 1, t = (d - S[k]) / l, dz = P[j * 2] - P[k * 2], dy = P[j * 2 + 1] - P[k * 2 + 1]; o.position.set(x, P[k * 2 + 1] + dy * t, P[k * 2] + dz * t); o.rotation.set(-Math.atan2(-dy, -dz), 0, 0); o.scale.set(1, 1, pas / .158); o.updateMatrix(); chen.setMatrixAt(c * NB + i, o.matrix); }
      }
      for (const m of [roues, barb, chen, bras]) m.instanceMatrix.needsUpdate = true;
      antennes.forEach((a, i) => { a.rotation.x = -.12 - borne(E.vit * .006, -.1, .14) + Math.sin(performance.now() * .011 + i) * .012 * Math.min(1, Math.abs(E.vit) / 5) - borne(E.g, 0, 2) * .05; });
    }
    /* Fantôme : la silhouette de votre meilleur passage. */
    function fantome() { const m = new T.MeshBasicMaterial({ color: '#bfe4ff', transparent: true, opacity: .2, depthWrite: false }), g = new T.Group(), a = new T.Mesh(gC, m), b = new T.Mesh(gT, m), c = new T.Mesh(gA, m), t = new T.Mesh(new T.BoxGeometry(.6, .9, 6.2), m), u = t.clone(); a.position.y = -CG; b.position.set(AXE[0], AXE[1] - CG, AXE[2]); c.position.set(b.position.x, b.position.y + TOURILLON[1], b.position.z + TOURILLON[2]); t.position.set(VOIE, .5 - CG, 0); u.position.set(-VOIE, .5 - CG, 0); g.add(a, b, c, t, u); return g; }
    return { racine, corps, tourelle: tour1, arme, recul, pano, animer, fantome, U, phares(v) { phares.forEach(p => { p.visible = v; }); }, reflets(v, e) { M.envMapIntensity = Mt.envMapIntensity = v; if (e) M.envMap = Mt.envMap = e; } };
  }
  return { creer, AXE, TOURILLON };
})();
