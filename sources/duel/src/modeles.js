/* ===== MODÈLES 3D =====
   Leclerc : modèle d'andertan (voir char.js du jeu Leclerc Tout-terrain).
   Leopard 2, Challenger 2 et T-90 : construits ici, pièce par pièce, à partir de volumes simples.
   Repère : x à gauche, y depuis le sol, z vers l'avant. La tourelle est décrite depuis son axe. */
const Modeles = (() => {
  const T = THREE, { borne } = Relief, { CG, GALETS } = Physique, { loft, pave, cyl, fini, maillon } = Char, VOIE = 1.42;
  const fusion = L => T.mergeGeometries(L), NOIR = '#1b1c1a', ACIER = '#4b4c47', CAOUT = '#232322', VERRE = '#0e1a20';
  /* Volume de profil constant : points [z, y] du côté droit au côté gauche. */
  const profil = (P, x0, x1, t, m) => loft([P.map(([z, y]) => [x0, y, z]), P.map(([z, y]) => [x1, y, z])], t, m);
  const p0 = (w, h, l, x, y, z, t, o = {}) => pave(w, h, l, x, y, z, { t, m: 0, ...o });             // pièce sans camouflage
  const deux = f => [f(1), f(-1)].flat();
  const tube = (pts, r, t) => fini(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), pts.length * 6, r, 6), t, 0);
  const feu = (x, y, z, t) => cyl(.07, .07, .05, x, y, z, { axe: 'z', t, m: 0, n: 12 });
  /* Canon : manchons thermiques, évacuateur de fumée, bouche. */
  function canon(L, r, ev, o = {}) {
    const G = [cyl(r * .92, r * 1.12, L - .4, 0, 0, .4 + (L - .4) / 2, { axe: 'z', n: 18, m: o.nu ? 0 : 1, t: o.t })]; for (const [a, b] of o.manchons || [[.5, ev - .35], [ev + .4, L - .5]]) { G.push(cyl(r * 1.3, r * 1.38, b - a, 0, 0, (a + b) / 2, { axe: 'z', n: 18 })); for (const z of [a + .03, (a + b) / 2, b - .03]) G.push(cyl(r * 1.46, r * 1.46, .05, 0, 0, z, { axe: 'z', n: 18, t: ACIER, m: .5 })); }
    G.push(cyl(r * 1.75, r * 1.75, .5, 0, 0, ev, { axe: 'z', n: 18 }), cyl(r * 1.3, r * 1.75, .14, 0, 0, ev + .32, { axe: 'z', n: 18 }), cyl(r * 1.75, r * 1.3, .14, 0, 0, ev - .32, { axe: 'z', n: 18 }), cyl(r * 1.12, r * 1.12, .16, 0, 0, L - .08, { axe: 'z', n: 18 }), cyl(r * .7, r * .7, .02, 0, 0, L + .005, { axe: 'z', n: 14, t: '#050505', m: 0 }), p0(.05, .07, .12, 0, r * 1.35, L - .12, ACIER)); return G;
  }
  const mitrailleuse = (x, y, z, l = 1) => [cyl(.018, .022, .7 * l, x, y, z + .45 * l, { axe: 'z', t: NOIR, m: 0, n: 8 }), p0(.09, .11, .45, x, y, z, NOIR), p0(.12, .14, .2, x + .11, y - .02, z + .02, '#4a4e3a'), cyl(.03, .04, .18, x, y - .14, z, { t: ACIER, m: 0, n: 8 })];
  const pots = (x, y, z, n, s, lacet) => Array.from({ length: n }, (_, i) => { const g = cyl(.042, .042, .24, 0, 0, 0, { n: 10, t: '#33352c', m: .3 }); g.rotateX(1.0); g.rotateY(s * (lacet + i * .12)); g.translate(x + s * (i % 4) * .035, y + (i >= 4 ? .11 : 0), z - (i % 4) * .115); return g; });
  const trappe = (x, y, z, r = .3) => [cyl(r + .06, r + .08, .07, x, y + .03, z, { n: 22 }), cyl(r - .02, r, .06, x, y + .09, z, { n: 22 }), p0(.05, .04, .16, x, y + .13, z - r * .5, ACIER)];
  const episcopes = (x, y, z, r, n) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return [p0(.13, .07, .06, 0, 0, 0, ACIER).rotateY(a).translate(x + Math.sin(a) * r, y, z + Math.cos(a) * r), p0(.1, .045, .012, 0, 0, .035, VERRE).rotateY(a).translate(x + Math.sin(a) * r, y, z + Math.cos(a) * r)]; }).flat();
  const grille = (w, l, x, y, z, n) => [p0(w, .03, l, x, y, z, '#24251f'), ...Array.from({ length: n }, (_, i) => pave(w * .97, .035, l / n * .42, x, y + .02, z - l / 2 + (i + .5) * l / n, { rx: .35, m: .5, t: '#7d8070' }))];
  const panier = (w, l, h, x, y, z) => { const L = [], b = (a, c) => L.push(tube([a, a.map((v, i) => (v + c[i]) / 2), c], .014, '#54564a')); for (const k of [0, .5, 1]) { const Y = y + h * k; b([x - w / 2, Y, z], [x - w / 2, Y, z - l]); b([x + w / 2, Y, z], [x + w / 2, Y, z - l]); b([x - w / 2, Y, z - l], [x + w / 2, Y, z - l]); } for (let i = 0; i <= 6; i++) b([x - w / 2 + w * i / 6, y, z - l], [x - w / 2 + w * i / 6, y + h, z - l]); return L; };
  const jupes = (y, h, z0, z1, n, x, lourd, o = {}) => deux(s => Array.from({ length: n }, (_, i) => { const l = (z0 - z1) / n, z = z0 - (i + .5) * l, e = i < lourd ? .13 : .035; return pave(e, i < lourd ? h * (o.k || 1) : h, l - .025, s * (x + (i < lourd ? .02 : 0)), y - (i < lourd ? h * ((o.k || 1) - 1) / 2 : 0), z, { c: .02, b: 1 }); }));

  /* ---------- Leopard 2 : tourelle en flèche, sept galets ---------- */
  function leopard() {
    const caisse = [
      profil([[3.05, .46], [3.82, 1.02], [3.72, 1.14], [1.95, 1.62], [-3.75, 1.62], [-3.85, 1.0], [-3.3, .46]], -1.08, 1.08),
      ...deux(s => profil([[3.45, 1.16], [3.42, 1.22], [1.95, 1.6], [-3.72, 1.6], [-3.78, 1.22], [-3.4, 1.16]], s * 1.07, s * 1.82)),
      ...jupes(1.17, .62, 3.35, -3.5, 7, 1.84, 2, { k: 1.12 }), ...deux(s => p0(.72, .03, .42, s * 1.44, 1.13, 3.58, CAOUT, { rx: .35 })), ...deux(s => p0(.66, .36, .03, s * 1.46, .98, -3.8, CAOUT)),
      ...deux(s => [pave(.3, .13, .16, s * 1.3, 1.36, 3.32), feu(s * 1.3, 1.37, 3.42, '#e9e2c4'), p0(.1, .16, .2, s * .75, .82, 3.68, ACIER)]), ...trappe(.62, 1.6, 1.55, .27), ...episcopes(.62, 1.66, 1.55, .36, 1), pave(1.5, .04, .5, 0, 1.62, 2.02),
      tube([[1.2, 1.66, 1.7], [1.3, 1.67, .2], [1.25, 1.66, -1.6]], .022, '#3b3a34'), tube([[-1.2, 1.66, 1.7], [-1.3, 1.67, .2], [-1.25, 1.66, -1.6]], .022, '#3b3a34'),
      pave(3.0, .05, 1.0, 0, 1.63, -1.95), ...deux(s => [cyl(.47, .49, .07, s * .78, 1.66, -2.85, { n: 28 }), ...[.4, .3, .2, .1].map((r, i) => cyl(r, r, .02, s * .78, 1.7 + i * .004, -2.85, { n: 28, t: i % 2 ? '#3f423a' : NOIR, m: 0 }))]), ...grille(.5, .85, 0, 1.64, -2.85, 9), ...grille(1.2, .42, .9, 1.65, -1.95, 6), ...grille(1.2, .42, -.9, 1.65, -1.95, 6),
      ...Array.from({ length: 9 }, (_, i) => pave(2.9, .035, .05, 0, 1.1 + i * .052, -3.86, { rx: .5 })), ...deux(s => [feu(s * 1.62, 1.42, -3.8, '#7c1a14'), p0(.12, .18, .12, s * .8, .8, -3.72, ACIER), pave(.34, .24, .5, s * 1.6, 1.74, -3.35)]),
    ];
    const coin = (s, xi, xe) => loft([[[s * xi, .42, 2.5], [s * xi, .84, 1.15], [s * xi, .05, 1.55]], [[s * xe, .42, 1.55], [s * xe, .82, .62], [s * xe, .07, .8]]]);
    const tour = [
      cyl(1.08, 1.12, .12, 0, -.02, 0, { n: 36, t: ACIER, m: .4 }), loft([[[-1.22, .04, 1.35], [1.22, .04, 1.35], [1.4, .04, .4], [1.4, .04, -2.1], [1.2, .04, -2.3], [-1.2, .04, -2.3], [-1.4, .04, -2.1], [-1.4, .04, .4]], [[-1.12, .84, 1.15], [1.12, .84, 1.15], [1.3, .84, .3], [1.3, .84, -2.1], [1.12, .84, -2.3], [-1.12, .84, -2.3], [-1.3, .84, -2.1], [-1.3, .84, .3]]]),
      coin(1, .4, 1.5), coin(-1, .4, 1.5), ...deux(s => loft([[[s * 1.36, .07, .8], [s * 1.36, .82, .62], [s * 1.36, .8, -1.0], [s * 1.36, .09, -1.0]], [[s * 1.55, .3, .85], [s * 1.52, .6, .8], [s * 1.5, .6, -1.0], [s * 1.5, .3, -1.0]]])),
      pave(2.5, .56, .72, 0, .5, -2.62), pave(2.3, .03, .6, 0, .8, -2.6), ...deux(s => [pave(.12, .5, .95, s * 1.4, .46, -1.65), ...pots(s * 1.42, .55, -1.05, 8, s, 1.1)]), ...panier(2.5, .34, .42, 0, .3, -2.98), p0(1.7, .22, .26, .1, .44, -3.14, '#5b5a45', { m: .3 }), p0(.5, .26, .24, -.9, .46, -3.13, '#4c4a3a'),
      ...trappe(-.52, .84, -.35, .33), ...episcopes(-.52, .92, -.35, .42, 8), ...trappe(.55, .84, -.45, .3), ...mitrailleuse(.62, 1.13, .05), pave(.52, .22, .72, -.68, .92, .62), p0(.36, .13, .02, -.68, .93, .99, VERRE), pave(.6, .05, .5, .2, .86, -1.5), ...grille(.7, .5, .1, .86, -1.95, 6),
    ];
    const pano = [cyl(.15, .19, .2, 0, .1, 0, { n: 18 }), cyl(.17, .17, .26, 0, .32, 0, { n: 18 }), pave(.26, .2, .2, 0, .36, .07), p0(.16, .11, .02, 0, .36, .175, VERRE)];
    const arme = [pave(.72, .62, .7, 0, 0, .12), pave(.5, .44, .35, 0, 0, .55), cyl(.17, .19, .3, 0, 0, .78, { axe: 'z', n: 20 }), cyl(.02, .02, .3, -.27, .02, .6, { axe: 'z', t: NOIR, m: 0, n: 8 })];
    return { caisse, tour, pano, posePano: [-.5, .86, .28], arme, recul: canon(5.35, .083, 2.75), roues: { n: 7, z0: 2.42, z1: -2.42, r: .35 }, av: [3.02, .84, .31], ar: [-3.12, .84, .33], antennes: [[1.05, .84, -2.1], [-1.05, .84, -2.1]] };
  }

  /* ---------- Challenger 2 : tourelle anguleuse, caisse longue, couleur sable ---------- */
  function challenger() {
    const F = [[3.2, .48], [3.98, .98], [3.9, 1.12], [2.0, 1.55], [-3.85, 1.55], [-3.98, 1.1], [-3.4, .48]];
    const caisse = [
      profil(F, -1.06, 1.06), ...deux(s => profil([[3.55, 1.14], [3.5, 1.2], [2.0, 1.53], [-3.8, 1.53], [-3.88, 1.2], [-3.5, 1.14]], s * 1.05, s * 1.74)),
      ...jupes(1.08, .78, 3.5, -3.55, 6, 1.76, 6), ...deux(s => p0(.68, .03, .5, s * 1.42, 1.1, 3.72, CAOUT, { rx: .3 })), ...deux(s => p0(.66, .42, .03, s * 1.42, .92, -3.95, CAOUT)),
      ...deux(s => [pave(.34, .2, .2, s * 1.38, 1.36, 3.3), feu(s * 1.31, 1.37, 3.42, '#efe8cc'), feu(s * 1.46, 1.37, 3.42, '#a85c1c'), p0(.1, .16, .2, s * .7, .8, 3.8, ACIER)]), ...trappe(0, 1.54, 1.72, .28), ...episcopes(0, 1.6, 1.72, .36, 1),
      ...[-.7, 0, .7].flatMap(x => [2.55, 3.15].map(z => pave(.64, .1, .52, x, 1.55 - (z - 2.0) * .226 + .03, z, { rx: .222 }))),
      ...grille(1.35, 1.2, .8, 1.57, -2.0, 11), ...grille(1.35, 1.2, -.8, 1.57, -2.0, 11), pave(2.9, .06, .9, 0, 1.57, -3.2), ...deux(s => [cyl(.31, .31, 1.15, s * .72, 1.42, -4.22, { axe: 'x', n: 22 }), ...[-.4, 0, .4].map(k => cyl(.325, .325, .05, s * .72 + k, 1.42, -4.22, { axe: 'x', n: 22, t: ACIER, m: .4 })), feu(s * 1.55, 1.36, -3.92, '#7c1a14'), pave(.36, .3, 1.5, s * 1.52, 1.68, -2.6)]),
      tube([[-1.3, 1.6, 1.6], [-1.42, 1.61, .2], [-1.3, 1.6, -1.2]], .024, '#3b3a34'),
    ];
    const C = [[-2.35, .06], [-2.35, .7], [-1.1, .86], [.25, .86], [1.85, .46], [1.55, .05]], O = [[-2.2, .1], [-2.2, .6], [-1.1, .72], [.05, .7], [1.05, .42], [.95, .08]];
    const tour = [
      cyl(1.1, 1.14, .12, 0, -.02, 0, { n: 36, t: ACIER, m: .4 }), profil(C, -.92, .92), ...deux(s => loft([C.map(([z, y]) => [s * .91, y, z]), O.map(([z, y]) => [s * 1.46, y, z])])),
      ...deux(s => [...pots(s * 1.36, .42, .98, 5, s, .7), pave(.24, .42, 1.15, s * 1.52, .38, -1.35), pave(.2, .34, .7, s * 1.5, .36, -.35)]), ...panier(2.5, .62, .5, 0, .16, -2.35), p0(1.9, .3, .46, 0, .34, -2.68, '#6d6248', { m: .2 }), cyl(.16, .16, 2.0, 0, .58, -2.62, { axe: 'x', n: 14, t: '#7c7050', m: 0 }),
      ...trappe(-.5, .85, -.45, .34), ...episcopes(-.5, .93, -.45, .43, 9), ...trappe(.55, .85, -.4, .3), ...mitrailleuse(.6, 1.14, .1), pave(.5, .3, .62, -.62, .9, .42), p0(.34, .16, .02, -.62, .95, .74, VERRE), pave(.9, .06, .5, 0, .85, -1.55),
    ];
    const pano = [cyl(.19, .22, .16, 0, .08, 0, { n: 20 }), pave(.36, .3, .32, 0, .32, 0), p0(.22, .16, .02, 0, .34, .165, VERRE)];
    const arme = [pave(.62, .46, .7, 0, .0, .22), cyl(.2, .24, .4, 0, 0, .7, { axe: 'z', n: 20 }), pave(.62, .32, .86, 0, .46, .35), p0(.44, .2, .02, 0, .47, .79, VERRE), pave(.66, .04, .3, 0, .64, .68)];
    return { caisse, tour, pano, posePano: [-.42, .87, .12], arme, recul: canon(5.2, .088, 2.55, { manchons: [[.6, 2.2], [2.95, 4.1], [4.16, 4.85]] }), roues: { n: 6, z0: 2.35, z1: -2.35, r: .39 }, av: [3.12, .84, .31], ar: [-3.22, .84, .34], antennes: [[1.1, .7, -2.0], [-1.1, .7, -2.0]] };
  }

  /* ---------- T-90 : bas, tourelle ronde hérissée de briques ---------- */
  function t90() {
    const rond = (r, y, k = 1.02, dz = 0) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.2832, s = Math.sin(a), c = Math.cos(a); return [s * r, y, c * r * k + dz]; });
    const caisse = [
      profil([[2.75, .44], [3.42, .86], [3.38, .98], [1.75, 1.33], [-3.3, 1.33], [-3.42, .95], [-3.0, .44]], -1.02, 1.02), ...deux(s => profil([[3.1, 1.08], [3.05, 1.14], [2.2, 1.28], [-3.2, 1.28], [-3.28, 1.08]], s * 1.01, s * 1.74)),
      ...jupes(.99, .5, 3.0, -3.2, 8, 1.77, 0), ...deux(s => [2.35, 1.55, .75].map(z => pave(.1, .6, .72, s * 1.84, 1.02, z, { c: .03, b: 1 }))), ...deux(s => p0(.66, .03, .45, s * 1.4, 1.02, 3.25, CAOUT, { rx: .45 })),
      ...[-.76, -.255, .255, .76].flatMap(x => [2.1, 2.62, 3.1].map(z => pave(.48, .09, .46, x, 1.33 - (z - 1.75) * .215 + .03, z, { rx: .21 }))), ...deux(s => [feu(s * 1.2, 1.26, 3.0, '#e9e2c4'), p0(.03, .2, .03, s * 1.32, 1.26, 3.02, ACIER), tube([[s * .5, .8, 3.4], [s * .5, .7, 3.52], [s * .5, .6, 3.36]], .035, ACIER)]), ...trappe(0, 1.32, 1.5, .24), ...episcopes(0, 1.37, 1.5, .32, 1),
      ...grille(2.3, .75, 0, 1.34, -2.75, 9), pave(2.2, .05, .8, 0, 1.34, -1.85), ...deux(s => [pave(.6, .22, 1.3, s * 1.42, 1.4, -.6), pave(.6, .2, 1.3, s * 1.42, 1.39, -2.05), cyl(.29, .29, .86, s * .62, 1.3, -3.72, { axe: 'x', n: 20, rx: 0 }), ...[-.3, .3].map(k => cyl(.305, .305, .045, s * .62 + k, 1.3, -3.72, { axe: 'x', n: 20, t: ACIER, m: .4 })), feu(s * 1.5, 1.16, -3.3, '#7c1a14')]),
      cyl(.12, .13, 2.9, 0, .84, -3.56, { axe: 'x', n: 12, t: '#6a5236', m: 0 }), pave(.7, .2, .5, 1.35, 1.22, -.2),
    ];
    const brique = (a, y, incl) => pave(.5, .07, .52, 0, 0, 0, { c: .02 }).rotateX(incl).translate(0, y, 1.52).rotateY(a), arc = [.36, .7, 1.04];
    const tour = [
      cyl(1.1, 1.12, .1, 0, -.02, 0, { n: 36, t: ACIER, m: .4 }), loft([rond(1.18, .02), rond(1.34, .16), rond(1.33, .3), rond(1.14, .5, 1, -.04), rond(.86, .62, 1, -.1), rond(.5, .66, 1, -.12)]),
      ...deux(s => arc.flatMap(a => [brique(s * a, .4, .5), brique(s * a, .2, -.42)])), ...deux(s => [pave(.34, .3, .26, s * .58, .4, 1.5), p0(.24, .2, .02, s * .58, .4, 1.64, '#a51208'), p0(.3, .26, .02, s * .58, .4, 1.632, NOIR)]),
      ...deux(s => [...pots(s * 1.28, .36, .25, 6, s, 1.15), pave(.4, .34, .8, s * 1.12, .34, -.95, { ry: s * -.35 })]), pave(1.5, .36, .46, 0, .32, -1.42), cyl(.13, .13, 1.9, 0, .56, -1.52, { axe: 'x', n: 16 }), ...[-.6, .6].map(x => cyl(.145, .145, .05, x, .56, -1.52, { axe: 'x', n: 16, t: ACIER, m: 0 })),
      ...trappe(-.45, .63, -.25, .3), ...episcopes(-.45, .72, -.25, .36, 6), ...trappe(.45, .63, -.2, .27), ...mitrailleuse(-.45, 1.0, .1, 1.35), pave(.34, .24, .42, .48, .72, .42), p0(.24, .13, .02, .48, .74, .64, VERRE), cyl(.025, .03, .55, .15, .85, -1.0, { t: ACIER, m: 0, n: 8 }), cyl(.05, .05, .12, .15, 1.16, -1.0, { t: NOIR, m: 0, n: 10 }),
    ];
    const pano = [cyl(.12, .15, .14, 0, .07, 0, { n: 16 }), pave(.24, .2, .22, 0, .22, 0), p0(.15, .1, .02, 0, .23, .115, VERRE)];
    const arme = [pave(.5, .42, .6, 0, 0, .15), cyl(.17, .21, .42, 0, 0, .6, { axe: 'z', n: 18 }), cyl(.02, .02, .3, .22, .02, .55, { axe: 'z', t: NOIR, m: 0, n: 8 })];
    return { caisse, tour, pano, posePano: [-.12, .64, .35], arme, recul: canon(5.1, .08, 3.2, { manchons: [[.6, 1.7], [1.76, 2.85], [3.6, 4.7]] }), roues: { n: 6, z0: 2.16, z1: -2.16, r: .36 }, av: [2.82, .78, .27], ar: [-2.88, .78, .31], antennes: [[.8, .5, -1.2]] };
  }

  /* ---------- Camouflage : taches dessinées sur une image qui se répète ---------- */
  const TONS = { leopard: ['#4d5839', '#54412e', '#1e211d', .5], challenger: ['#988762', '#7f6f4f', '#a6956f', .55], t90: ['#50573b', '#85785a', '#22251f', .3] };
  function camouflage(type) {
    const [fond, a, b, part] = TONS[type], c = document.createElement('canvas'), N = c.width = c.height = 512, g = c.getContext('2d'), al = Arene.suite(type.length * 91 + 3); g.fillStyle = fond; g.fillRect(0, 0, N, N);
    for (const [t, n] of [[a, Math.round(18 * part)], [b, Math.round(15 * part)]]) for (let k = 0; k < n; k++) {
      const x = al() * N, y = al() * N, w = al() * 3.14, L = 70 + al() * 90, P = []; for (let i = 0; i < 12; i++) { const u = i / 12 * 6.283, r = (.55 + al() * .75), px = Math.cos(u) * L * r, py = Math.sin(u) * 34 * r; P.push([px * Math.cos(w) - py * Math.sin(w), px * Math.sin(w) + py * Math.cos(w)]); }
      g.fillStyle = t; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.beginPath(); for (let i = 0; i <= 12; i++) { const p = P[i % 12], q = P[(i + 1) % 12], mx = x + dx + (p[0] + q[0]) / 2, my = y + dy + (p[1] + q[1]) / 2; i ? g.quadraticCurveTo(x + dx + p[0], y + dy + p[1], mx, my) : g.moveTo(mx, my); } g.fill(); }
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
  }
  function peinture(reflets, grain, camo, U, decal) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .05, envMap: reflets, envMapIntensity: .6 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uBoue: U.boue, uTerre: U.terre, uGrain: { value: grain }, uCamo: { value: camo }, uDecal: { value: decal } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float camo; varying float vCamo; varying vec3 vO, vNo; uniform float uDecal;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vCamo = camo; vNo = normal; vO = transformed;
        #ifdef USE_INSTANCING
          vO = (instanceMatrix * vec4(transformed, 1.)).xyz; vNo = mat3(instanceMatrix) * normal;
        #endif
        vO.y += uDecal;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vCamo; varying vec3 vO, vNo; uniform float uBoue; uniform vec3 uTerre; uniform sampler2D uGrain, uCamo;
        float tri(vec3 p, float e){ vec3 n = abs(vNo); n /= n.x + n.y + n.z; return texture2D(uGrain, p.zy * e).r * n.x + texture2D(uGrain, p.xz * e).r * n.y + texture2D(uGrain, p.xy * e).r * n.z; }`)
        .replace('#include <color_fragment>', `
        float g1 = tri(vO, .9), g2 = tri(vO + 3.1, .23), salete; vec3 na = abs(vNo); vec2 pc = na.y > .72 ? vO.xz : na.x > .62 ? vO.zy : vO.xy + vec2(.0, vO.z * .4);
        diffuseColor.rgb = mix(vColor.rgb, vColor.rgb * texture2D(uCamo, pc * .27).rgb, vCamo) * (.74 + .34 * g1) * (.82 + .32 * g2);
        { float bas = 1. - smoothstep(.35, 1.0 + 1.5 * uBoue, vO.y + (g2 - .6) * 1.5 + (g1 - .6) * .5), pl = smoothstep(.35, .9, vNo.y) * .3; salete = clamp(bas * (.5 + uBoue * .8) * (.55 + .75 * g1) + pl * (.25 + uBoue * .5) * g1, 0., .92); diffuseColor.rgb = mix(diffuseColor.rgb, uTerre * (.55 + .65 * g1), salete); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(mix(roughnessFactor + (g1 - .6) * .3, .96, salete), .2, 1.);');
    }; return m;
  }

  /* ---------- Assemblage : même interface que le Leclerc ---------- */
  function monter(type, reflets, grain) {
    const D = CHARS[type], K = { leopard, challenger, t90 }[type](), U = { boue: { value: .14 }, terre: { value: new T.Color(.235, .175, .1) } }, camo = camouflage(type), M = peinture(reflets, grain, camo, U, 0), Mt = peinture(reflets, grain, camo, U, D.axe[1]);
    const racine = new T.Group(), corps = new T.Group(), tour1 = new T.Group(), arme = new T.Group(), recul = new T.Group(), pano = new T.Group(), mesh = (L, m) => { const q = new T.Mesh(fusion(L), m); q.castShadow = q.receiveShadow = true; return q; };
    racine.add(corps); corps.position.y = -CG; corps.add(mesh(K.caisse, M), tour1); tour1.position.set(...D.axe); tour1.add(mesh(K.tour, Mt), arme, pano); arme.position.set(...D.tourillon); arme.add(mesh(K.arme, Mt), recul); recul.add(mesh(K.recul, Mt)); pano.position.set(...K.posePano); pano.add(mesh(K.pano, Mt));
    const mAnt = new T.MeshLambertMaterial({ color: '#15160f' }), antennes = K.antennes.map(p => { const a = new T.Mesh(new T.CylinderGeometry(.006, .013, 2.1, 5).translate(0, 1.05, 0), mAnt); a.position.set(...p); tour1.add(a); return a; });
    /* Train de roulement */
    const NG = K.roues.n, r = K.roues.r, roue = (R, dents) => fusion([...deux(s => [cyl(R, R, .17, s * .14, 0, 0, { axe: 'x', n: 26, t: dents ? ACIER : CAOUT, m: 0 }), cyl(R * .8, R * .8, .012, s * .23, 0, 0, { axe: 'x', n: 26, m: .85, t: '#b9b9ac' }), cyl(R * .62, R * .66, .03, s * .238, 0, 0, { axe: 'x', n: 26, m: .8, t: '#8a8a7c' }), cyl(R * .3, R * .34, .09, s * .25, 0, 0, { axe: 'x', n: 16, m: .85 })]), ...Array.from({ length: dents ? 12 : 8 }, (_, i) => { const a = i / (dents ? 12 : 8) * 6.283, k = dents ? R * 1.04 : R * .48; return deux(s => p0(dents ? .07 : .03, dents ? .09 : .035, dents ? .07 : .035, s * (dents ? .14 : .262), Math.cos(a) * k, Math.sin(a) * k, ACIER)); }).flat(), cyl(.09, .09, .5, 0, 0, 0, { axe: 'x', n: 10, t: ACIER, m: 0 })]);
    const NB = 82, roues = new T.InstancedMesh(roue(r), M, NG * 2), ext = new T.InstancedMesh(roue(.33, 1), M, 4), chen = new T.InstancedMesh(maillon(), M, NB * 2); for (const m of [roues, ext, chen]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); corps.add(m); } ext.castShadow = false;
    const Z = Array.from({ length: NG }, (_, i) => K.roues.z0 + (K.roues.z1 - K.roues.z0) * i / (NG - 1)), o = new T.Object3D(), pts = [], cumul = [];
    /* Tracé de la chenille : tangentes et arcs autour des roues, dans le plan (z, y). */
    function ruban(C, fleche) {
      pts.length = 0; const n = C.length, Nn = C.map((a, i) => { const b = C[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, k = borne((a[2] - b[2]) / l, -1, 1), h = Math.sqrt(1 - k * k); return [ux * k - uy * h, uy * k + ux * h]; });
      for (let i = 0; i < n; i++) {
        const c = C[i], e = Nn[(i + n - 1) % n], s = Nn[i], a = Math.atan2(e[1], e[0]); let d = Math.atan2(s[1], s[0]) - a; while (d > Math.PI) d -= 6.28318; while (d < -Math.PI) d += 6.28318; const m = d < -.02 ? Math.max(1, Math.ceil(-d / .22)) : 0; if (!m) { const t = a + d / 2; pts.push(c[0] + Math.cos(t) * c[2], c[1] + Math.sin(t) * c[2]); } else for (let j = 0; j <= m; j++) { const t = a + d * j / m; pts.push(c[0] + Math.cos(t) * c[2], c[1] + Math.sin(t) * c[2]); }
        if (i === n - 1) { const x0 = pts[pts.length - 2], y0 = pts[pts.length - 1], f = C[0], x1 = f[0] + s[0] * f[2], y1 = f[1] + s[1] * f[2]; for (let j = 1; j < 10; j++) { const t = j / 10; pts.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - fleche * Math.sin(Math.PI * t)); } }
      }
    }
    /* Enfoncement d'un galet, déduit des six suspensions simulées. */
    const enfonce = (G, c, z) => { let i = 0; while (i < 4 && z < GALETS[i + 1]) i++; const t = borne((GALETS[i] - z) / (GALETS[i] - GALETS[i + 1]), -.4, 1.4), a = G[c * 6 + i].d, b = G[c * 6 + i + 1].d; return borne(a + (b - a) * t, -.13, .3); };
    function animer(E) {
      const L = [E.chenG, E.chenD]; for (let c = 0; c < 2; c++) {
        const x = c ? -VOIE : VOIE, C = [[K.av[0], K.av[1], K.av[2] + .02]]; Z.forEach((z, i) => { const y = r + .05 + enfonce(E.galets, c, z); C.push([z, y, r + .025]); o.position.set(x, y, z); o.rotation.set(L[c] / r, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); roues.setMatrixAt(c * NG + i, o.matrix); }); C.push([K.ar[0], K.ar[1], K.ar[2] + .02]);
        [K.av, K.ar].forEach((q, i) => { o.position.set(x, q[1], q[0]); o.rotation.set(L[c] / q[2], 0, 0); o.scale.set(1, q[2] / .33, q[2] / .33); o.updateMatrix(); ext.setMatrixAt(c * 2 + i, o.matrix); });
        ruban(C, .05); const n = pts.length / 2; let tot = 0; cumul.length = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; cumul.push(tot); tot += Math.hypot(pts[j * 2] - pts[i * 2], pts[j * 2 + 1] - pts[i * 2 + 1]); } cumul.push(tot);
        const pas = tot / NB; let d = ((L[c] % pas) + pas) % pas, k = 0; for (let i = 0; i < NB; i++, d += pas) { while (k < n - 1 && cumul[k + 1] < d) k++; const j = (k + 1) % n, l = cumul[k + 1] - cumul[k] || 1, t = (d - cumul[k]) / l, dz = pts[j * 2] - pts[k * 2], dy = pts[j * 2 + 1] - pts[k * 2 + 1]; o.position.set(x, pts[k * 2 + 1] + dy * t, pts[k * 2] + dz * t); o.rotation.set(-Math.atan2(-dy, -dz), 0, 0); o.scale.set(1, 1, pas / .158); o.updateMatrix(); chen.setMatrixAt(c * NB + i, o.matrix); }
      }
      for (const m of [roues, ext, chen]) m.instanceMatrix.needsUpdate = true; antennes.forEach((a, i) => { a.rotation.x = -.1 - borne(E.vit * .008, -.12, .16) + Math.sin(performance.now() * .011 + i) * .012 * Math.min(1, Math.abs(E.vit) / 5) - borne(E.g, 0, 2) * .05; });
    }
    return { racine, corps, tourelle: tour1, arme, recul, pano, animer, U, reflets(v, e) { for (const m of [M, Mt]) { m.envMapIntensity = v; if (e) m.envMap = e; } } };
  }

  let mEpave; function creer(type, reflets, grain, camo) {
    const M = type === 'leclerc' ? Char.creer(reflets, grain, camo) : monter(type, reflets, grain); mEpave ||= new T.MeshStandardMaterial({ color: '#1d1a17', roughness: .95, metalness: .1 }); M.type = type; M.phares?.(false);
    const L = []; M.racine.traverse(o => { if (o.isMesh) L.push([o, o.material]); }); M.epave = v => { for (const [o, m] of L) o.material = v ? mEpave : m; M.tourelle.position.y = CHARS[type].axe[1] + (v ? .06 : 0); M.tourelle.rotation.z = v ? .07 : 0; M.tourelle.rotation.x = v ? .05 : 0; }; return M;
  }
  return { creer };
})();
