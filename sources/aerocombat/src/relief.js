/* ===== RELIEF : la vallée, ses lieux et ses arbres =====
   Calcul pur, sans affichage : sert au jeu, au pilote automatique et aux tests.
   Repères, en mètres : z = vers le nord, x = vers l'ouest, y = altitude. La rivière et le lac sont à y = 0. */
const Relief = (() => {
  const DEMI = 3400, PAS = 16, N = DEMI * 2 / PAS + 1, BORD = 3050;
  const borne = (v, a, b) => v < a ? a : v > b ? b : v, lisse = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  const hash = (x, z) => { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function bruit(x, z) { const X = Math.floor(x), Z = Math.floor(z); let u = x - X, v = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = hash(X, Z), b = hash(X + 1, Z), c = hash(X, Z + 1), d = hash(X + 1, Z + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const fbm = (x, z) => bruit(x, z) * .55 + bruit(x * 2.1 + 9, z * 2.1) * .3 + bruit(x * 4.3, z * 4.3 + 5) * .15;
  /* Bruit à arêtes vives : c'est lui qui dessine les crêtes. */
  const aretes = (x, z) => { let s = 0, a = .55, p = 1; for (let i = 0; i < 4; i++) { const r = 1 - Math.abs(2 * bruit(x, z) - 1); s += a * r * r * p; p = r; a *= .5; const X = x * 1.62 + z * 1.29 + 13.1; z = z * 1.62 - x * 1.29 + 7.7; x = X; } return s; };

  /* Courbe douce par des points (Catmull-Rom), n points par tronçon. */
  function courbe(P, n = 4) { const L = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); L.push([f(0), f(1)]); } } L.push(P.at(-1).slice(0, 2)); return L; }
  /* Distance à une courbe, et chemin parcouru le long d'elle. */
  function ecart(L, x, z) { let m = 1e18, s = 0, av = 0; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], u = b[0] - a[0], v = b[1] - a[1], q = u * u + v * v, t = borne(((x - a[0]) * u + (z - a[1]) * v) / q, 0, 1), X = x - a[0] - u * t, Z = z - a[1] - v * t, d = X * X + Z * Z, l = Math.sqrt(q); if (d < m) { m = d; s = av + l * t; } av += l; } return [Math.sqrt(m), s]; }

  const RIVIERE = courbe([[-500, -9000], [-300, -4200], [-150, -3000], [250, -2200], [100, -1400], [-350, -700], [-150, 100], [350, 800], [250, 1600], [-250, 2300], [-100, 3200], [200, 4400], [0, 9000]]);
  /* Vallées : tracé, demi-largeur du fond plat, altitude du fond, pente le long du tracé. */
  const VALLEES = [
    { L: RIVIERE, w: 250, h: 7, p: 0 },
    { L: courbe([[-150, 100], [-900, 350], [-1700, 200], [-2400, 700], [-3400, 900], [-6000, 1200]]), w: 105, h: 7, p: .045 },
    { L: courbe([[250, 1600], [1000, 1500], [1700, 1900], [2400, 1700], [3400, 2200], [6000, 2500]]), w: 125, h: 7, p: .035 },
    { L: courbe([[100, -1400], [900, -1500], [1700, -1100], [2200, -300], [3400, -100], [6000, 0]]), w: 95, h: 7, p: .055 },
    { L: courbe([[-350, -700], [-1100, -1000], [-1900, -1500], [-2600, -2300], [-5000, -3200]]), w: 85, h: 7, p: .06 }
  ];
  const LAC = { x: 130, z: 480, a: 300, b: 430 };
  /* Lieux aplanis : r = rayon tout plat, sans arbre. */
  const LIEUX = {
    base: { nom: 'Base', x: -110, z: -2430, r: 120 },
    village: { nom: 'Saint-Aubin', x: 20, z: -760, r: 105 },
    ferme: { nom: 'Ferme des Aulnes', x: -1640, z: 330, r: 80 },
    hameau: { nom: 'Le Verney', x: 1620, z: 1790, r: 80 },
    epervier: { nom: 'Épervier', x: 700, z: 1230, r: 38 },
    faucon: { nom: 'Faucon', x: -900, z: 1330, r: 34 },
    clairiere: { nom: 'Clairière', x: -1240, z: -1130, r: 30 },
    milan: { nom: 'Milan', x: 1880, z: -870, r: 34 },
    combe: { nom: 'La Combe', x: -330, z: 2620, r: 70 },
    /* naturel : on garde la pente, on enlève seulement les arbres */
    barre: { nom: 'La Barre', x: 1230, z: -520, r: 20, naturel: 1 },
    crete1: { nom: 'Crête sud', x: 600, z: 1840, r: 26, naturel: 1 }, crete2: { nom: 'Crête nord', x: 880, z: 2240, r: 26, naturel: 1 }
  };
  const ROUTES = [
    courbe([[-60, -3400], [-20, -2700], [70, -2430], [60, -2050], [-110, -1500], [-90, -1050], [10, -800], [60, -480], [470, 60], [640, 640], [640, 1180], [480, 1700], [60, 2300], [-250, 2600], [-330, 3400]], 6),
    courbe([[10, -800], [-330, -640], [-560, -420], [-620, 60], [-900, 290], [-1300, 330], [-1640, 290], [-2100, 470], [-2700, 790], [-3400, 880]], 6),
    courbe([[480, 1700], [900, 1560], [1300, 1690], [1620, 1750], [2050, 1830], [2600, 1760], [3400, 2160]], 6),
    courbe([[-110, -1500], [330, -1530], [900, -1450], [1500, -1210], [1880, -930], [2150, -400], [2700, -190], [3400, -90]], 6)
  ];

  function brut(x, z) {
    const g = (fbm(x * .0021 + 31, z * .0021) - .5) * 230; let h = 0, k = 0, dr = 0;
    const M = 150 + 640 * aretes(x * .00092 + 3.7, z * .00092 + 1.2) + 60 * fbm(x * .0032, z * .0032 + 20);
    /* minimum adouci entre les vallées */
    for (let i = 0; i < VALLEES.length; i++) { const v = VALLEES[i], [d, s] = ecart(v.L, x, z); if (!i) dr = d; const large = v.w + (i ? 0 : 110 * Math.exp(-((z - LAC.z) ** 2) / 260000)), t = lisse(-60, 1250, d - large + g * lisse(large * .6, large + 260, d)), y = v.h + v.p * s + M * Math.pow(t, 1.18) + borne(d - 60, 0, large) * .03 + Math.max(0, d - large - 700) * .05, e = Math.exp(-y / 34); h += y * e; k += e; }
    h /= k; h += (fbm(x * .007 + 5, z * .007) - .5) * 13 * lisse(60, 240, dr) + (bruit(x * .03, z * .03) - .5) * 3 * lisse(90, 300, dr);
    return h;
  }
  const altLieu = {}; for (const [k, l] of Object.entries(LIEUX)) { let s = 0; for (let i = 0; i < 8; i++) s += brut(l.x + Math.cos(i * .785) * l.r * .5, l.z + Math.sin(i * .785) * l.r * .5); altLieu[k] = l.y = l.naturel ? brut(l.x, l.z) : Math.max(3.2, s / 8); }
  function relief(x, z) { let h = brut(x, z); for (const k in LIEUX) { const l = LIEUX[k], d = Math.hypot(x - l.x, z - l.z); if (d < l.r * 2.6 && !l.naturel) h = mix(altLieu[k], h, lisse(l.r + 8, l.r * 2.6, d)); }
    /* le lit de la rivière, puis le lac */
    const dr = ecart(RIVIERE, x, z)[0]; if (dr < 90) h = mix(-3.2, Math.max(h, 2), lisse(12, 34 + 14 * bruit(x * .01, z * .01), dr));
    const ld = Math.hypot((x - LAC.x) / LAC.a, (z - LAC.z) / LAC.b); return ld < 1.4 ? mix(-7, h, lisse(.8, 1.1, ld + (bruit(x * .008, z * .008 + 3) - .5) * .3)) : h; }

  let H = null; const arbres = { cases: new Map(), n: 0 }, CASE = 200;
  const ecartRoutes = (x, z) => { let m = 1e9; for (const L of ROUTES) m = Math.min(m, ecart(L, x, z)[0]); return m; };
  /* Hauteur exacte du sol dessiné : rien ne flotte, rien ne s'enfonce. */
  function hauteur(x, z) { let u = (x + DEMI) / PAS, v = (z + DEMI) / PAS; if (u < 0 || v < 0 || u >= N - 1 || v >= N - 1) return relief(x, z); const i = u | 0, j = v | 0, o = j * N + i; u -= i; v -= j; const a = H[o], b = H[o + 1], c = H[o + N], d = H[o + N + 1]; return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); }
  /* Surface sur laquelle on peut se poser : le sol, ou l'eau. */
  const sol = (x, z) => Math.max(0, hauteur(x, z));
  const pente = (x, z) => Math.hypot(hauteur(x + 6, z) - hauteur(x - 6, z), hauteur(x, z + 6) - hauteur(x, z - 6)) / 12;
  function normale(x, z, e = 4) { const a = sol(x - e, z) - sol(x + e, z), b = sol(x, z - e) - sol(x, z + e), l = Math.hypot(a, 2 * e, b); return [a / l, 2 * e / l, b / l]; }
  const auLieu = (x, z, m = 0) => { for (const k in LIEUX) { const l = LIEUX[k]; if (Math.hypot(x - l.x, z - l.z) < l.r + m) return true; } return false; };
  const plaine = (x, z) => { const h = hauteur(x, z); return h > 2 && h < 60 && pente(x, z) < .13; };
  /* Densité de la forêt, de 0 à 1. */
  function foret(x, z, h = hauteur(x, z), p = pente(x, z)) { if (h < 2.5 || h > 400 || p > .95) return 0; const n = fbm(x * .0042 + 70, z * .0042 + 11), k = lisse(.05, .24, p); return lisse(.56 - .22 * k, .64 - .16 * k, n + .07 * bruit(x * .03, z * .03)) * (1 - lisse(300, 395, h + 70 * (n - .5))); }
  function planter() {
    const pas = 11.5; for (let j = 0, z0 = -BORD - 250; z0 < BORD + 250; z0 += pas, j++) for (let i = 0, x0 = -BORD - 250; x0 < BORD + 250; x0 += pas, i++) {
      const a = hash(i, j * 3 + 1), b = hash(i * 5 + 2, j), c = hash(i + 91, j + 17), x = x0 + a * 9, z = z0 + b * 9, h = hauteur(x, z); if (h < 2 || h > 405) continue; const p = pente(x, z), f = foret(x, z, h, p), isole = h < 200 && c > .991 && p < .5; if (!(c < f * .8) && !isole) continue; if (auLieu(x, z, 14) || ecartRoutes(x, z) < 9) continue;
      const res = lisse(40, 210, h + 120 * (bruit(x * .006, z * .006) - .5)), e = isole ? 0 : hash(i * 7, j * 11) < res * .93 + .05 ? 1 : 0, s = (e ? 1.5 : 1.35) + hash(j, i * 13) * .85, cle = Math.floor((x + DEMI) / CASE) + 100 * Math.floor((z + DEMI) / CASE); let L = arbres.cases.get(cle); if (!L) arbres.cases.set(cle, L = []); L.push(x, z, h - .2, s, e); arbres.n++;
    }
  }
  /* Arbre le plus gênant autour d'un point : renvoie la hauteur de sa cime, ou -1. */
  function cime(x, z, r) { let m = -1; const i0 = Math.floor((x - r + DEMI) / CASE), i1 = Math.floor((x + r + DEMI) / CASE), j0 = Math.floor((z - r + DEMI) / CASE), j1 = Math.floor((z + r + DEMI) / CASE); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const L = arbres.cases.get(i + 100 * j); if (!L) continue; for (let k = 0; k < L.length; k += 5) { const dx = L[k] - x, dz = L[k + 1] - z, R = r + L[k + 3] * .9; if (dx * dx + dz * dz < R * R) m = Math.max(m, L[k + 2] + L[k + 3] * (L[k + 4] ? 7.2 : 5.8)); } } return m; }
  /* Bâtiments : { t: type, x, z, a: angle, l: longueur, p: profondeur, h: hauteur, r: rayon, y: faîte }. Les centres des lieux restent libres pour se poser. */
  const batis = [];
  function batir() {
    const mettre = (t, x, z, a, l, p, h, k = 0) => batis.push({ t, x, z, a, l, p, h, k, r: Math.hypot(l, p) * .42, y: sol(x, z) + h + (t === 'maison' ? p * .36 : 0) });
    const hameau = (lieu, n, r0, r1, g) => { const c = LIEUX[lieu]; for (let i = 0, f = 0; f < n && i < 400; i++) { const a = hash(i, g) * 6.283, d = r0 + (r1 - r0) * hash(g, i * 3), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d, l = 9 + hash(i, g + 5) * 6; if (ecartRoutes(x, z) < 11 || batis.some(b => Math.hypot(b.x - x, b.z - z) < b.r + 11)) continue; mettre('maison', x, z, Math.round(hash(i, g + 9) * 4) * .785 + a, l, 6.5 + hash(i, g + 2) * 2, hash(i, g + 7) < .55 ? 5.6 : 3.7, f); f++; } };
    const V = LIEUX.village; mettre('chapelle', V.x - 28, V.z + 6, .4, 13, 7, 12); hameau('village', 24, 22, 98, 3); hameau('hameau', 9, 44, 78, 8); const F = LIEUX.ferme; mettre('grange', F.x + 52, F.z + 16, 1.5, 26, 12, 6); mettre('maison', F.x + 44, F.z - 32, .3, 15, 8, 5.6, 1); mettre('silo', F.x + 60, F.z + 44, 0, 6, 6, 14); mettre('silo', F.x + 53, F.z + 47, 0, 6, 6, 14); mettre('ruine', F.x - 38, F.z - 34, .7, 11, 8, 3.4);
    const B = LIEUX.base; for (let i = 0; i < 5; i++) mettre('tente', B.x + 62, B.z - 56 + i * 24, 1.571, 16, 8, 4.2, i); mettre('hangar', B.x - 74, B.z - 36, 0, 26, 30, 10); mettre('hangar', B.x - 74, B.z + 8, 0, 26, 30, 10); mettre('tour', B.x - 62, B.z + 58, 0, 5, 5, 13); mettre('medical', B.x + 40, B.z + 72, .5, 16, 8, 4.2); mettre('ruine', LIEUX.combe.x - 50, LIEUX.combe.z + 34, .4, 12, 8, 3.4); mettre('maison', LIEUX.combe.x - 58, LIEUX.combe.z - 22, 1.2, 14, 8, 5.6, 3);
  }
  function toit(x, z, r) { let m = -1; for (const b of batis) if (Math.hypot(b.x - x, b.z - z) < b.r + r) m = Math.max(m, b.y); return m; }
  const couvert = (x, z) => sol(x, z) + (foret(x, z) > .35 ? 9 : 0);
  /* Ligne de vue entre deux points [x, y, z] : le relief et la forêt cachent. */
  function voit(a, b, marge = 0) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dz), n = Math.min(90, Math.max(6, d / 18 | 0)); for (let i = 1; i < n; i++) { const t = i / n, x = a[0] + dx * t, z = a[2] + dz * t, y = a[1] + dy * t; const h = hauteur(x, z) + marge; if (h > y || h + 9 > y && t * d > 70 && (1 - t) * d > 70 && foret(x, z) > .4) return false; } return true; }
  function creer() { if (H) return; H = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = relief(i * PAS - DEMI, j * PAS - DEMI); batir(); planter(); }
  return { DEMI, PAS, N, BORD, CASE, RIVIERE, LAC, LIEUX, ROUTES, arbres, batis, borne, lisse, mix, hash, bruit, fbm, courbe, ecart, ecartRoutes, relief, creer, hauteur, sol, pente, normale, foret, plaine, auLieu, cime, toit, couvert, voit, get H() { return H; } };
})();
