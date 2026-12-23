/* ===== ARÈNES =====
   Relief, bâtiments, lignes de vue et chemins. Ce fichier ne dépend pas de l'affichage.
   Le terrain est le même vu des deux camps : tout est symétrique par demi-tour autour du centre. */
const Arene = (() => {
  const { lisse, borne, fbm, bruit, hash, MAT } = Relief;
  const LIMITE = 172, PAS = 2, N = 224, BORD = N * PAS / 2;       // bord jouable, maille du sol, demi-côté du sol fin

  const suite = g => () => { g = (g + 0x6D2B79F5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  /* Butte allongée : centre, demi-longueur, demi-largeur, hauteur, orientation. */
  const butte = (x, z, [cx, cz, l, w, h, a = 0]) => { const s = Math.sin(a), c = Math.cos(a), dx = x - cx, dz = z - cz, u = (dx * c - dz * s) / l, v = (dx * s + dz * c) / w, d = u * u + v * v; return d > 6 ? 0 : h * Math.exp(-d * 1.4); };

  const CARTES = [
    {
      nom: 'Le village', lumiere: 'jour', graine: 11, texte: 'Rues étroites et murs de pierre. Les combats se jouent à courte distance, au coin des maisons.', ampleur: 2.4,
      buttes: [[-70, -118, 26, 9, 3.4, .2], [72, -112, 24, 9, 3.2, -.25], [-128, -40, 10, 26, 4, .1], [128, -30, 9, 22, 3.2, 0], [0, -128, 16, 8, 2.6, 0]],
      routes: [[[0, -175], [-4, -118], [-20, -84], [-16, -46], [0, 0]], [[-175, 14], [-104, 10], [-48, 12], [0, 0]], [[-104, 10], [-92, -48], [-52, -76], [-20, -84]], [[-20, -84], [48, -78], [88, -44], [104, -10]]], fixes: [['maison', 5, -58, .12, 16, 9, 5.6, { teinte: 6 }], ['maison', 24, -56, .1, 11, 8, 3.7, { teinte: 3 }], ['maison', -72, 8.5, -.06, 9, 13, 3.7, { teinte: 1 }]],
      maisons: 40, murets: 26, rochers: 4, meules: 8, arbres: [70, 110],
    },
    {
      nom: 'Les collines', lumiere: 'dore', graine: 23, texte: 'Crêtes et vallons. Montrez seulement la tourelle, tirez, puis reculez à l’abri.', ampleur: 5,
      buttes: [[-46, -52, 42, 16.2, 7.6, .35], [58, -62, 34, 15, 6.65, -.4], [0, -98, 30, 13.8, 4.75, 0], [-118, -78, 18.8, 36, 7.6, .3], [122, -58, 17.5, 34, 7.12, -.15], [-104, 6, 24, 16.2, 5.7, .7], [30, -22, 18, 10, 3.42, .8], [-16, -28, 12, 8.75, 2.47, -.4]],
      routes: [[[-20, -175], [-8, -128], [18, -78], [10, -34], [0, 0]], [[-175, -30], [-140, -12], [-70, -14], [-30, 6], [0, 0]]],
      maisons: 4, murets: 8, rochers: 26, meules: 0, arbres: [90, 150],
    },
    {
      nom: 'La plaine enneigée', lumiere: 'neige', graine: 37, texte: 'On se voit de loin. Avancez d’un talus à l’autre et ne traversez jamais à découvert sans raison.', ampleur: 2,
      buttes: [[-6, -84, 22, 8, 3.5, .05], [-62, -98, 24, 8, 3.37, .1], [40, -104, 26, 8, 3.37, -.1], [-20, -62, 22, 8, 3.16, .15], [84, -66, 20, 8, 3.37, -.3], [-110, -52, 8, 22, 3.57, .2], [-66, -28, 20, 8, 3.06, -.3], [34, -36, 18, 8, 3.06, .25], [120, -20, 8, 24, 3.67, 0], [-134, -112, 20, 16, 4.08, .8], [128, -120, 20, 16, 4.08, -.8]],
      routes: [[[0, -175], [-6, -90], [0, 0]], [[-175, 40], [-90, 30], [0, 0]]],
      maisons: 10, murets: 10, rochers: 8, meules: 16, arbres: [60, 90],
    },
  ];

  /* ---------- Rectangles posés au sol ---------- */
  const rect = (x, z, a, dl, dp) => ({ x, z, a, sin: Math.sin(a), cos: Math.cos(a), dl, dp });        // dl : demi-côté selon x local, dp : selon z local
  /* Recouvrement de deux rectangles : null, ou la poussée la plus courte qui sépare A de B. */
  function choc(A, B, marge = 0) {
    const dx = A.x - B.x, dz = A.z - B.z; let m = 1e9, nx = 0, nz = 0;
    for (const [ax, az] of [[A.cos, -A.sin], [A.sin, A.cos], [B.cos, -B.sin], [B.sin, B.cos]]) {
      const ra = A.dl * Math.abs(A.cos * ax - A.sin * az) + A.dp * Math.abs(A.sin * ax + A.cos * az), rb = B.dl * Math.abs(B.cos * ax - B.sin * az) + B.dp * Math.abs(B.sin * ax + B.cos * az);
      const d = dx * ax + dz * az, p = ra + rb + marge - Math.abs(d); if (p <= 0) return null; if (p < m) { m = p; const s = d < 0 ? -1 : 1; nx = ax * s; nz = az * s; }
    }
    return { p: m, nx, nz };
  }

  function creer(no) {
    const D = CARTES[no], alea = suite(D.graine * 977), entre = (a, b) => a + alea() * (b - a);
    /* ---------- Routes ---------- */
    const segs = []; for (const r of D.routes) for (let i = 1; i < r.length; i++) for (const s of [1, -1]) segs.push([r[i - 1][0] * s, r[i - 1][1] * s, r[i][0] * s, r[i][1] * s]);
    const route = (x, z) => { let m = 1e9; for (const [a, b, c, d] of segs) { const u = c - a, v = d - b, t = borne(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1), q = (x - a - u * t) ** 2 + (z - b - v * t) ** 2; if (q < m) m = q; } return Math.sqrt(m); };

    /* ---------- Relief ---------- */
    const G = D.graine, ond = (x, z) => (fbm(x * .011 + G, z * .011 + G * 2) - .5) * D.ampleur, brut = (x, z) => { let h = ond(x, z) + ond(-x, -z); for (const b of D.buttes) h += butte(x, z, b) + butte(-x, -z, b); return h; };
    const DEPARTS = { camps: [[[-20, -150, 0], [20, -150, 0]], [[20, 150, Math.PI], [-20, 150, Math.PI]]], chacun: [[0, -150, 0], [0, 150, Math.PI], [-150, 0, Math.PI / 2], [150, 0, -Math.PI / 2]] };
    const plats = [[0, 0, 15, 14], ...DEPARTS.camps.flat().map(d => [d[0], d[1], 7, 12]), ...DEPARTS.chacun.map(d => [d[0], d[1], 7, 12])];
    function nature(x, z) {
      let h = brut(x, z); for (const [px, pz, r, f] of plats) { const d = Math.hypot(x - px, z - pz); if (d < r + f) h += (brut(px, pz) * .5 - h) * (1 - lisse(r, r + f, d)); }
      const d = Math.max(Math.abs(x), Math.abs(z)); if (d > LIMITE + 8) h += lisse(LIMITE + 8, 1300, d) * (14 + fbm(x * .002 + G, z * .002 + 9) * 165) + lisse(LIMITE + 8, LIMITE + 60, d) * (bruit(x * .03, z * .03) * 5);
      return h + (bruit(x * .16, z * .16) - .5) * .16;
    }
    const W = N + 1, H = new Float32Array(W * W), PI = new Uint8Array(W * W);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = i * PAS - BORD, z = j * PAS - BORD, k = j * W + i, r = route(x, z); H[k] = nature(x, z); PI[k] = 255 * (1 - lisse(3.4, 6.2, r + (bruit(x * .3, z * .3) - .5) * 2.4)); if (no === 0) PI[k] = Math.max(PI[k], 255 * (1 - lisse(15, 20, Math.hypot(x, z) + bruit(x * .3, z * .3) * 3))); }
    /* Hauteur exacte du sol dessiné. */
    function sol(x, z) {
      const u = (x + BORD) / PAS, v = (z + BORD) / PAS; if (u < 0 || v < 0 || u >= N || v >= N) return nature(x, z);
      const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * W + i; return a + b <= 1 ? H[o] + (H[o + 1] - H[o]) * a + (H[o + W] - H[o]) * b : H[o + W + 1] + (H[o + W] - H[o + W + 1]) * (1 - a) + (H[o + 1] - H[o + W + 1]) * (1 - b);
    }
    const piste = (x, z) => { const i = Math.round((x + BORD) / PAS), j = Math.round((z + BORD) / PAS); return i < 0 || j < 0 || i > N || j > N ? 0 : PI[j * W + i]; };

    /* ---------- Bâtiments, rochers, murets ---------- */
    const solides = [], CASE = 16, cases = new Map(), cle = (x, z) => Math.floor(x / CASE) * 4096 + Math.floor(z / CASE);
    const loinDeparts = (x, z, d) => plats.every(([px, pz, r], i) => Math.hypot(x - px, z - pz) > (i ? r + d : r + 4));
    function poser(genre, x, z, a, l, p, h, o = {}) {
      const paire = []; for (const s of [1, -1]) { const q = rect(x * s, z * s, a + (s < 0 ? Math.PI : 0), l / 2, p / 2); let bas = 1e9, haut = -1e9; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const y = sol(q.x + q.cos * i * q.dl + q.sin * j * q.dp, q.z - q.sin * i * q.dl + q.cos * j * q.dp); bas = Math.min(bas, y); haut = Math.max(haut, y); } paire.push(Object.assign(q, { genre, y: genre === 'muret' ? bas : (bas + haut) / 2, bas: bas - 1, h, l, p, casse: 0, pose: sol(q.x, q.z), no: solides.length + paire.length, camp: s, ...o })); }
      if (choc(paire[0], paire[1], 5)) return false; solides.push(...paire); return true;
    }
    const libre = (q, m) => solides.every(s => !choc(q, s, m));
    for (const [g, x, z, a, l, p, h, o] of D.fixes || []) poser(g, x, z, a, l, p, h, o);
    { let n = 0; for (let e = 0; e < 6000 && n < D.maisons; e++) {           // maisons au bord des rues
      const grande = alea() < .3, l = grande ? entre(12, 17) : entre(8, 12), p = entre(7, 9), h = grande || alea() < .4 ? 5.6 : 3.7, x = entre(-112, 112), z = entre(-112, 0), r = route(x, z); if (r < p / 2 + 5.2 || r > (no ? 30 : 24) || !loinDeparts(x, z, 10)) continue; if (no && Math.hypot(x, z) < 34) continue;
      let a = 0, m = 1e9; for (const [q, b, c, d] of segs) { const u = c - q, v = d - b, t = borne(((x - q) * u + (z - b) * v) / (u * u + v * v), 0, 1), k = Math.hypot(x - q - u * t, z - b - v * t); if (k < m) { m = k; a = Math.atan2(u, v) + Math.PI / 2; } }
      a += entre(-.08, .08); const q = rect(x, z, a, l / 2, p / 2); let ok = true; for (const i of [-1, 0, 1]) for (const j of [-1, 1]) if (route(x + q.cos * i * q.dl + q.sin * j * q.dp, z - q.sin * i * q.dl + q.cos * j * q.dp) < 5.6) ok = false; if (!ok || !libre(q, 6.5)) continue; if (poser('maison', x, z, a, l, p, h, { teinte: Math.floor(alea() * 16) })) n += 2; } }
    { let n = 0; for (let e = 0; e < 4000 && n < D.rochers; e++) { const x = entre(-150, 150), z = entre(-140, 0), t = entre(3.2, 6.5); if (route(x, z) < 8 || !loinDeparts(x, z, 9) || Math.hypot(x, z) < 26) continue; if (!libre(rect(x, z, 0, t / 2, t / 2), 7)) continue; if (poser('rocher', x, z, entre(0, 3), t, t * entre(.75, 1), entre(2.4, 4))) n += 2; } }
    { let n = 0; for (let e = 0; e < 4000 && n < D.meules; e++) { const x = entre(-140, 140), z = entre(-140, 0); if (route(x, z) < 8 || !loinDeparts(x, z, 9) || Math.hypot(x, z) < 28 || !libre(rect(x, z, 0, 3.2, 1.6), 7)) continue; if (poser('meule', x, z, entre(0, 3), 6.4, 2.6, 2.5)) n += 2; } }
    { let n = 0; for (let e = 0; e < 4000 && n < D.murets; e++) { const x = entre(-125, 125), z = entre(-125, 0), l = entre(8, 15), a = Math.round(alea() * 2) * Math.PI / 2 + entre(-.15, .15), q = rect(x, z, a, l / 2, .3); if (route(x, z) < 6.5 || route(x + q.cos * l / 2, z - q.sin * l / 2) < 6.5 || route(x - q.cos * l / 2, z + q.sin * l / 2) < 6.5 || !loinDeparts(x, z, 9) || !libre(q, 1.6)) continue; if (poser('muret', x, z, a, l, .5, 1.15)) n += 2; } }
    for (const s of solides) { const R = Math.hypot(s.dl, s.dp) + 6; const vus = new Set(); for (let x = s.x - R; x <= s.x + R + CASE; x += CASE) for (let z = s.z - R; z <= s.z + R + CASE; z += CASE) { const k = cle(x, z); if (vus.has(k)) continue; vus.add(k); if (!cases.has(k)) cases.set(k, []); cases.get(k).push(s); } }
    const VIDE = [], autour = (x, z) => cases.get(cle(x, z)) || VIDE;

    /* ---------- Lignes de tir et de vue ---------- */
    const touche = { t: 0, genre: '', s: null };
    /* Premier obstacle sur le trajet (origine, direction unitaire). Renvoie null si la voie est libre. */
    function rayon(ox, oy, oz, dx, dy, dz, max, pas = 1.5) {
      let ts = max, S = null; for (const s of solides) {
        if (s.casse) continue; const rx = ox - s.x, rz = oz - s.z, R = Math.hypot(s.dl, s.dp), b = rx * dx + rz * dz, hz = dx * dx + dz * dz; if (hz > 1e-6) { const tm = borne(-b / hz, 0, ts), ex = rx + dx * tm, ez = rz + dz * tm; if (ex * ex + ez * ez > R * R) continue; }
        const lx = rx * s.cos - rz * s.sin, lz = rx * s.sin + rz * s.cos, ux = dx * s.cos - dz * s.sin, uz = dx * s.sin + dz * s.cos; let a = 0, c = ts, ok = true;
        for (const [o, u, lo, hi] of [[lx, ux, -s.dl, s.dl], [lz, uz, -s.dp, s.dp], [oy, dy, s.bas, s.y + s.h]]) { if (Math.abs(u) < 1e-9) { if (o < lo || o > hi) { ok = false; break; } continue; } let p = (lo - o) / u, q = (hi - o) / u; if (p > q) { const k = p; p = q; q = k; } if (p > a) a = p; if (q < c) c = q; if (a > c) { ok = false; break; } }
        if (ok && a < ts) { ts = a; S = s; }
      }
      let av = 0; for (let t = pas * .5; t < ts; t += pas) { if (oy + dy * t < sol(ox + dx * t, oz + dz * t)) { let a = av, b = t; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (oy + dy * m < sol(ox + dx * m, oz + dz * m)) b = m; else a = m; } touche.t = b; touche.genre = 'sol'; touche.s = null; return touche; } av = t; if (t > 40) pas = 2.4; if (dy > 0 && oy + dy * t > 60) break; }
      if (S) { touche.t = ts; touche.genre = S.genre; touche.s = S; return touche; } return null;
    }
    function visible(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1; return !rayon(ax, ay, az, dx / L, dy / L, dz / L, L - .5, 2); }

    /* ---------- Chemins : grille de 5 m ---------- */
    const PC = 5, NC = Math.floor(2 * (LIMITE - 6) / PC) + 1, X0 = -(NC - 1) * PC / 2, cout = new Float32Array(NC * NC);
    for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) {
      const x = X0 + i * PC, z = X0 + j * PC; let c = 1; for (const s of autour(x, z)) { const d = choc(rect(x, z, 0, 1, 1), s, 1.6); if (d) c = s.genre === 'muret' ? Math.max(c, 2.2) : 1e9; else if (s.genre !== 'muret' && choc(rect(x, z, 0, 1, 1), s, 3.4)) c = Math.max(c, 1.7); }
      const p = Math.max(Math.abs(sol(x + 3, z) - sol(x - 3, z)), Math.abs(sol(x, z + 3) - sol(x, z - 3))) / 6; if (p > .5) c = 1e9; else c += p * 2.5; if (piste(x, z) > 120) c *= .8; cout[j * NC + i] = c;
    }
    const caseDe = (x, z) => borne(Math.round((z - X0) / PC), 0, NC - 1) * NC + borne(Math.round((x - X0) / PC), 0, NC - 1), centre = k => [X0 + (k % NC) * PC, X0 + Math.floor(k / NC) * PC], ouverte = k => cout[k] < 1e8;
    function proche(k) { if (ouverte(k)) return k; const i = k % NC, j = Math.floor(k / NC); for (let r = 1; r < 9; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < NC && v < NC && ouverte(v * NC + u)) return v * NC + u; } return k; }
    const gs = new Float32Array(NC * NC), de = new Int32Array(NC * NC), vu = new Int32Array(NC * NC); let tour = 0; const VOIS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    /* Chemin A*. danger(x, z) ajoute un coût : sert à éviter les zones battues par l'adversaire. */
    function chemin(x0, z0, x1, z1, danger) {
      const a = proche(caseDe(x0, z0)), b = proche(caseDe(x1, z1)), bi = b % NC, bj = Math.floor(b / NC); tour++; const T = [[0, a]]; gs[a] = 0; de[a] = -1; vu[a] = tour; const clos = new Uint8Array(NC * NC);
      const monter = n => { T.push(n); let i = T.length - 1; while (i) { const p = (i - 1) >> 1; if (T[p][0] <= T[i][0]) break; [T[p], T[i]] = [T[i], T[p]]; i = p; } }, tirer = () => { const r = T[0], f = T.pop(); if (T.length) { T[0] = f; let i = 0; for (; ;) { let m = i; const g = 2 * i + 1, d = g + 1; if (g < T.length && T[g][0] < T[m][0]) m = g; if (d < T.length && T[d][0] < T[m][0]) m = d; if (m === i) break; [T[m], T[i]] = [T[i], T[m]]; i = m; } } return r; };
      while (T.length) {
        const k = tirer()[1]; if (clos[k]) continue; clos[k] = 1; if (k === b) break; const i = k % NC, j = Math.floor(k / NC);
        for (const [u, v, d] of VOIS) { const p = i + u, q = j + v; if (p < 0 || q < 0 || p >= NC || q >= NC) continue; const n = q * NC + p; if (clos[n] || !ouverte(n) || d > 1 && (!ouverte(j * NC + p) || !ouverte(q * NC + i))) continue; let c = cout[n]; if (danger) c += danger(X0 + p * PC, X0 + q * PC); const g = gs[k] + d * c; if (vu[n] !== tour || g < gs[n]) { gs[n] = g; vu[n] = tour; de[n] = k; monter([g + Math.hypot(p - bi, q - bj) * .85, n]); } }
      }
      if (!clos[b]) return null; const L = []; for (let k = b; k !== -1; k = de[k]) L.push(centre(k)); L.reverse();
      const R = [L[0]]; for (let i = 0; i < L.length - 1;) { let j = Math.min(L.length - 1, i + 7); while (j > i + 1 && !droit(L[i], L[j])) j--; R.push(L[j]); i = j; } return R;
    }
    function droit(a, b) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 2.5); let s = 0; for (let i = 0; i <= n; i++) { const c = cout[caseDe(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)]; if (c > 1e8) return false; s = Math.max(s, c); } return s < 1.9; }
    const cellules = []; for (let k = 0; k < NC * NC; k++) if (ouverte(k) && cout[k] < 2) cellules.push(centre(k));

    /* ---------- Le même visage qu'un voie de Leclerc Tout-terrain : la physique du char s'y pose telle quelle ---------- */
    const P = { s: 0, t: 0, i: 0, d: 0 }, voie = { PAS: 1, V: { n: 1, cap: [0] }, depart: { x: 0, z: 0, cap: 0 }, point() { return voie.depart; }, autour() { }, proche(x, z) { P.s = z; P.t = x; return P; }, hauteur: sol, sol, matiere: (z, x) => piste(x, z) > 110 ? MAT.terre : MAT.herbe, eau: () => -1e9 };
    return { no, D, N, W, PAS, BORD, LIMITE, H, PI, sol, piste, route, nature, solides, autour, rayon, visible, chemin, cellules, praticable: (x, z) => ouverte(caseDe(x, z)), trace: voie, DEPARTS, ZONE: { x: 0, z: 0, r: 16 }, remettre() { for (const s of solides) s.casse = 0; } };
  }
  return { creer, CARTES, rect, choc, suite, LIMITE };
})();
