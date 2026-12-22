/* ===== RELIEF ET TRACÉ =====
   Ce fichier ne dépend pas de l'affichage : il sert au jeu et aux tests de conduite.
   Repère : x à gauche du char, y en haut, z devant. Unités : mètres. */
const Relief = (() => {
  const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const borne = (x, a, b) => x < a ? a : x > b ? b : x, mele = (a, b, t) => a + (b - a) * t;
  const hash = (x, z) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function bruit(x, z) {
    const X = Math.floor(x), Z = Math.floor(z), u = lisse(0, 1, x - X), v = lisse(0, 1, z - Z);
    const a = hash(X, Z), b = hash(X + 1, Z), c = hash(X, Z + 1), d = hash(X + 1, Z + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = (x, z) => bruit(x, z) * .55 + bruit(x * 2.1 + 9, z * 2.1) * .3 + bruit(x * 4.3, z * 4.3 + 5) * .15;

  const PAS = .5, DEMI = 7;                       // pas du tracé, demi-largeur de la piste
  const MAT = { terre: 0, herbe: 1, boue: 2, beton: 3, eau: 4 };
  const ADHERENCE = [.86, .74, .5, .95, .62], ROULEMENT = [.04, .055, .135, .025, .07];

  /* ---------- Tronçons : longueur, courbure, pente et forme du sol ---------- */
  const bosse = u => .5 - .5 * Math.cos(6.28318 * u);
  const TYPES = {
    droit: { long: p => p.l },
    virage: { long: p => Math.abs(p.a) * Math.PI / 180 * p.r },
    bosses: { long: p => p.n * p.pas, forme: (p, d) => p.h * bosse(d / p.pas) * (.86 + .28 * hash(Math.floor(d / p.pas), 5)) },
    ornieres: { long: p => p.n * p.pas, forme: (p, d, t) => { const e = lisse(0, 5, d) * (1 - lisse(p.n * p.pas - 5, p.n * p.pas, d)), k = lisse(-.7, .7, t); return e * p.h * (mele(bosse(d / p.pas), bosse(d / p.pas + .5), k) - .35); } },
    fosse: { long: p => 22 + p.w, forme: (p, d, t) => Math.abs(d - (11 + p.w / 2)) < p.w / 2 + .4 && Math.abs(t) < 8.6 ? -(p.p || 1.7) : 0 },
    mur: { long: p => 18 + (p.l || 7) },
    gue: { long: p => p.l, large: 34, forme: (p, d, t) => { const b = p.berge || 9, k = lisse(0, b, d) * (1 - lisse(p.l - b, p.l, d)) * (1 - lisse(26, 38, Math.abs(t))); return -k * (p.p + .3); } },
    boue: { long: p => p.l, forme: (p, d, t) => { const k = lisse(0, 5, d) * (1 - lisse(p.l - 5, p.l, d)); return -k * (.22 + .13 * (Math.exp(-Math.pow((t - 1.4) / .5, 2)) + Math.exp(-Math.pow((t + 1.4) / .5, 2))) - .22 * bruit(d * .3, t * .5)); } },
    montee: { long: p => p.h / (p.pente * .75), pente: 1 }, descente: { long: p => p.h / (p.pente * .75), pente: -1 },
    devers: { long: p => p.l, forme: (p, d, t) => { const k = lisse(0, 10, d) * (1 - lisse(p.l - 10, p.l, d)); return k * p.pente * p.cote * borne(t, -8, 8); } },
    saut: { long: p => 34, forme: (p, d) => d < 15 ? p.h * Math.pow(Math.max(0, d) / 15, 1.7) : p.h * (1 - lisse(15, 34, d)) },
    rondins: { long: p => 12 + p.n * p.pas },
    /* Crête : pente douce, sommet arrondi. Le char s'y poste en défilement. */
    crete: { long: p => (p.a || 48) + 42, large: 24, forme: (p, d, t) => { const a = p.a || 48; return p.h * (d < a ? 1 - Math.pow(1 - borne(d / a, 0, 1), 1.6) : 1 - lisse(a, a + 40, d)) * (1 - lisse(24, 38, Math.abs(t))); } },
    /* Levée de terre le long de la piste, percée de brèches. */
    levee: { long: p => p.l, large: 11, forme: (p, d, t) => { const u = t * p.cote; if (u < 7 || u > 24) return 0; let k = lisse(7.5, 12, u) * (1 - lisse(14, 22, u)) * lisse(0, 10, d) * (1 - lisse(p.l - 10, p.l, d)); for (const [m, l] of p.breches) k *= lisse(l / 2 - 1, l / 2 + 4, Math.abs(d - m)); return p.h * k; } },
    chicane: { long: p => p.n * 24 },
  };
  const VITESSE = { bosses: 1, ornieres: 1, fosse: 1, mur: 1, gue: 1, boue: 1, montee: 1, descente: 1, devers: 1, saut: 1, rondins: 1, crete: 1, levee: 1 };

  /* Suit les tronçons comme une tortue : position, cap et altitude tous les 50 cm. */
  function tracer(P) {
    const x = [], z = [], cap = [], y = [], tr = [], L = []; let s = 0, a = (P.cap || 0) * Math.PI / 180, X = 0, Z = 0, C = 0;
    const suite = []; for (const p of P.troncons) {
      if (p.t === 'chicane') { for (let i = 0; i < p.n; i++) { const g = (i % 2 ? -1 : 1) * (p.a || 34); suite.push({ t: 'virage', a: g, r: 18, sec: i > 0 }, { t: 'virage', a: -g, r: 18, sec: 1 }); } } else suite.push(p);
    }
    for (const p of [{ t: 'droit', l: 14, sec: 1 }, ...suite, { t: 'droit', l: 46, sec: 1, fin: 1 }]) {
      const l = Math.max(PAS, TYPES[p.t].long(p)), n = Math.max(1, Math.round(l / PAS)), T = { ...p, i0: x.length, i1: x.length + n, s0: s, l: n * PAS, k: tr.length }; L.push(T);
      for (let i = 0; i < n; i++) {
        const u = (i + .5) / n, tz = v => Math.min(1, v / .25, (1 - v) / .25);          // entrée et sortie progressives
        x.push(X); z.push(Z); cap.push(a); y.push(C); tr.push(L.length - 1);
        if (p.t === 'virage') a -= p.a * Math.PI / 180 * tz(u) / .75 / n;
        if (TYPES[p.t].pente) C += TYPES[p.t].pente * p.h * tz(u) / .75 / n;
        X += Math.sin(a) * PAS; Z += Math.cos(a) * PAS; s += PAS;
      }
    }
    return { n: x.length, x: Float64Array.from(x), z: Float64Array.from(z), cap: Float64Array.from(cap), c: Float64Array.from(y), tr, L, long: s };
  }

  function creer(P) {
    const V = tracer(P), G = P.graine || 1, base = (x, z) => (fbm(x * .0062 + G * 3.1, z * .0062 + G * 1.7) - .5) * 20;
    /* Altitude de la piste : relief naturel très adouci + pentes voulues. */
    { const b = new Float64Array(V.n), F = 60; for (let i = 0; i < V.n; i++) b[i] = base(V.x[i], V.z[i]); let q = 0; V.b = new Float64Array(V.n); const S = new Float64Array(V.n + 1); for (let i = 0; i < V.n; i++) S[i + 1] = S[i] + b[i]; for (let i = 0; i < V.n; i++) { const r = Math.min(F, i, V.n - 1 - i); V.b[i] = (S[i + r + 1] - S[i - r]) / (2 * r + 1); } V.y = V.c.map((c, i) => c + V.b[i]); }
    const jalons = []; for (let i = 0; i < V.n; i += 12) jalons.push(i);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const i of jalons) { x0 = Math.min(x0, V.x[i]); x1 = Math.max(x1, V.x[i]); z0 = Math.min(z0, V.z[i]); z1 = Math.max(z1, V.z[i]); }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    /* Champ de décalage : fait monter les collines là où la piste monte. Calculé en grosses mailles. */
    const PC = 10, M = 260, gx = Math.floor(x0 - M), gz = Math.floor(z0 - M), nx = Math.ceil((x1 + M - gx) / PC) + 2, nz = Math.ceil((z1 + M - gz) / PC) + 2, champ = new Float32Array(nx * nz), dist = new Float32Array(nx * nz);
    { const J = jalons.map(i => [V.x[i], V.z[i], V.y[i] - base(V.x[i], V.z[i])]); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = gx + i * PC, z = gz + j * PC; let a = 0, b = 0, m = 1e9; for (const q of J) { const d = (x - q[0]) ** 2 + (z - q[1]) ** 2, w = 1 / ((d + 160) * (d + 160)); a += q[2] * w; b += w; if (d < m) m = d; } m = Math.sqrt(m); dist[j * nx + i] = m; champ[j * nx + i] = a / b * (1 - lisse(120, 250, m)); } }
    const bil = (T, x, z, hors) => { const u = (x - gx) / PC, v = (z - gz) / PC, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return hors; const a = u - i, b = v - j, o = j * nx + i; return (T[o] * (1 - a) + T[o + 1] * a) * (1 - b) + (T[o + nx] * (1 - a) + T[o + nx + 1] * a) * b; };
    const eloigne = (x, z) => bil(dist, x, z, 400);
    const nature = (x, z) => { const d = Math.max(eloigne(x, z), Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1))); return base(x, z) + bil(champ, x, z, 0) + lisse(260, 1500, d) * (16 + fbm(x * .0019 + G, z * .0019 + 9) * 175) + (bruit(x * .16, z * .16) - .5) * .5 * lisse(8, 16, d) + (bruit(x * .05, z * .05) - .5) * 2.4 * lisse(12, 40, d); };

    /* Point du tracé le plus proche. cands : indices à examiner. */
    const R = { i: 0, s: 0, t: 0, d: 0 };
    function proche(x, z, a, b, pas) {
      let m = 1e18, k = a; for (let i = a; i < b; i += pas) { const d = (x - V.x[i]) ** 2 + (z - V.z[i]) ** 2; if (d < m) { m = d; k = i; } }
      if (pas > 1) { const c = k; for (let i = Math.max(0, c - pas + 1); i < Math.min(V.n, c + pas); i++) { const d = (x - V.x[i]) ** 2 + (z - V.z[i]) ** 2; if (d < m) { m = d; k = i; } } }
      const S = Math.sin(V.cap[k]), C = Math.cos(V.cap[k]), dx = x - V.x[k], dz = z - V.z[k]; R.i = k; R.d = m; R.s = k * PAS + dx * S + dz * C; R.t = dx * C - dz * S; return R;
    }
    function forme(s, t, i) {
      const T = V.L[V.tr[i]], f = TYPES[T.t].forme; let h = f && Math.abs(t) < 40 ? f(T, s - T.s0, t) : 0;
      if (!['gue', 'fosse', 'crete', 'levee'].includes(T.t)) { const k = 1 - lisse(10, 20, Math.abs(t)); h *= T.t === 'boue' ? 1 - lisse(6.5, 8.5, Math.abs(t)) : k; }
      return h;
    }
    const largeur = i => { const T = V.L[V.tr[i]], l = TYPES[T.t].large; return l ? l : DEMI; };
    const larg = new Float32Array(V.n); { for (let i = 0; i < V.n; i++) larg[i] = largeur(i); for (let k = 0; k < 2; k++) { const c = larg.slice(); for (let i = 0; i < V.n; i++) { let m = c[i]; for (let j = Math.max(0, i - 40); j < Math.min(V.n, i + 40); j += 4) m = Math.max(m, c[j] - Math.abs(i - j) * .7); larg[i] = m; } } }
    const sortie = { h: 0, piste: 0, boue: 0, ombre: 0 };
    /* Hauteur idéale du sol, avant découpage en mailles. */
    function brut(x, z, cands) {
      const N = nature(x, z); sortie.piste = sortie.boue = sortie.ombre = 0; if (!cands) return sortie.h = N;
      let m = 1e18, k = -1; for (let c = 0; c < cands.length; c += 2) for (let i = cands[c]; i < cands[c + 1]; i += 6) { const d = (x - V.x[i]) ** 2 + (z - V.z[i]) ** 2; if (d < m) { m = d; k = i; } }
      if (k < 0) return sortie.h = N; const r = proche(x, z, Math.max(0, k - 6), Math.min(V.n, k + 7), 1), T = V.L[V.tr[r.i]], at = Math.abs(r.t), W = larg[r.i];
      if (at > W + 16 || r.s < -10 || r.s > V.long + 10) return sortie.h = N;
      const f = r.i < V.n - 1 ? borne((r.s - r.i * PAS) / PAS, -1, 1) : 0, yi = f >= 0 ? mele(V.y[r.i], V.y[Math.min(V.n - 1, r.i + 1)], f) : mele(V.y[r.i], V.y[Math.max(0, r.i - 1)], -f);
      const w = 1 - lisse(W + .5, W + 15, at), F = forme(r.s, r.t, r.i), rug = (bruit(r.s * .55, r.t * .8 + 40) - .5) * .09 + (bruit(r.s * .17, r.t * .3) - .5) * .16;
      sortie.piste = 1 - lisse(3.8, 6.4, at + (bruit(x * .35, z * .35) - .5) * 3); sortie.ombre = T.t === 'fosse' && F < -.5 ? 1 : 0;
      if (T.t === 'boue' || T.boue) sortie.boue = lisse(-1, 4, r.s - T.s0) * (1 - lisse(T.l - 4, T.l + 1, r.s - T.s0)) * (1 - lisse(6, 8.6, at)); else if (T.t === 'gue') sortie.boue = lisse(.02, .5, -F);
      return sortie.h = mele(N, yi + rug, w) + F;
    }

    /* ---------- Ouvrages : dalles et rondins, posés exactement sur le sol ---------- */
    const dalles = [], eaux = [], pt = (s, t) => { const i = borne(Math.round(s / PAS), 0, V.n - 1), S = Math.sin(V.cap[i]), C = Math.cos(V.cap[i]), d = s - i * PAS; return { x: V.x[i] + S * d + C * t, z: V.z[i] + C * d - S * t, cap: V.cap[i], y: V.y[i] }; };
    const dalle = (s, l, w, haut, bas, genre) => { const p = pt(s, 0); dalles.push({ x: p.x, z: p.z, sin: Math.sin(p.cap), cos: Math.cos(p.cap), cap: p.cap, s, l, w, haut: p.y + haut, bas: p.y + bas, genre }); };
    for (const T of V.L) {
      const m = T.s0 + T.l / 2;
      if (T.t === 'fosse') for (const e of [-1, 1]) dalle(m + e * (T.w / 2 + .45), .9, 16.4, .1, -(T.p || 1.7) - .5, 'beton');
      if (T.t === 'mur') dalle(m, T.l - 18, 11, T.h, -1.2, 'beton');
      if (T.t === 'rondins') for (let i = 0; i < T.n; i++) { const p = pt(T.s0 + 6 + (i + .5) * T.pas, 0), r = T.r || .26; dalles.push({ x: p.x, z: p.z, sin: Math.sin(p.cap), cos: Math.cos(p.cap), cap: p.cap, s: T.s0 + 6 + (i + .5) * T.pas, l: 2 * r, w: 9.5, haut: p.y + r + .05, bas: p.y + .05, r, genre: 'rondin' }); }
      if (T.t === 'gue') { const p = pt(m, 0); let y = 1e9; for (const s of [T.s0, T.s0 + T.l]) y = Math.min(y, pt(s, 0).y); eaux.push({ ...p, y: Math.min(y, p.y) - .3, l: T.l + 6, w: 74, s0: T.s0, s1: T.s0 + T.l }); }
    }
    /* Un gué est horizontal : on aplanit la piste sur sa longueur. */
    for (const E of eaux) { const a = Math.round(E.s0 / PAS), b = Math.round(E.s1 / PAS), y = E.y + .3; for (let i = Math.max(0, a - 40); i < Math.min(V.n, b + 40); i++) { const w = Math.min(lisse(a - 40, a, i), 1 - lisse(b, b + 40, i)); V.y[i] = mele(V.y[i], y, w); } }

    /* ---------- Sol découpé en carreaux : fins près de la piste, larges au loin ---------- */
    const TAILLE = 32, feuilles = [], carte = new Map(), cle = (i, j) => i * 65536 + j, RAC = 4096, ox = Math.round(cx / TAILLE) * TAILLE - RAC / 2, oz = Math.round(cz / TAILLE) * TAILLE - RAC / 2;
    const candidats = (x, z, t, marge) => { const C = []; let a = -1; for (let i = 0; i < V.n; i += 6) { const d = V.x[i] > x - marge && V.x[i] < x + t + marge && V.z[i] > z - marge && V.z[i] < z + t + marge; if (d && a < 0) a = i; if (!d && a >= 0) { C.push(a, Math.min(V.n, i + 6)); a = -1; } } if (a >= 0) C.push(a, V.n); return C; };
    (function diviser(x, z, t) {
      const mx = x + t / 2, mz = z + t / 2; let d = 1e9; for (const i of jalons) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(V.x[i] - mx) - t / 2), Math.max(0, Math.abs(V.z[i] - mz) - t / 2)));
      if (t > TAILLE && d < Math.max(9, t * .55 - 12)) { const h = t / 2; diviser(x, z, h); diviser(x + h, z, h); diviser(x, z + h, h); diviser(x + h, z + h, h); return; }
      const n = t === TAILLE && d < 9 ? 64 : t === TAILLE ? 16 : 32; feuilles.push({ x, z, t, n, d });
    })(ox, oz, RAC);
    function remplir(f) {
      const n = f.n, p = f.t / n, W = n + 3, H = new Float32Array(W * W), col = new Uint8Array((n + 1) * (n + 1) * 4), C = candidats(f.x, f.z, f.t, 60), c = C.length ? C : null;
      for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) { H[(j + 1) * W + i + 1] = brut(f.x + i * p, f.z + j * p, c); if (i >= 0 && j >= 0 && i <= n && j <= n) { const o = (j * (n + 1) + i) * 4; col[o] = sortie.piste * 255; col[o + 1] = sortie.boue * 255; col[o + 2] = sortie.ombre * 255; col[o + 3] = 255; } }
      f.H = H; f.W = W; f.p = p; f.col = col; const a = Math.round((f.x - ox) / TAILLE), b = Math.round((f.z - oz) / TAILLE), k = f.t / TAILLE; if (k <= 8) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) carte.set(cle(a + i, b + j), f); return f;
    }
    /* Hauteur exacte du sol dessiné : rien ne flotte, rien ne s'enfonce. */
    function sol(x, z) {
      const f = carte.get(cle(Math.floor((x - ox) / TAILLE), Math.floor((z - oz) / TAILLE))); if (!f) return nature(x, z);
      const u = (x - f.x) / f.p, v = (z - f.z) / f.p, i = Math.min(f.n - 1, Math.floor(u)), j = Math.min(f.n - 1, Math.floor(v)), a = u - i, b = v - j, o = (j + 1) * f.W + i + 1, H = f.H;
      return a + b <= 1 ? H[o] + (H[o + 1] - H[o]) * a + (H[o + f.W] - H[o]) * b : H[o + f.W + 1] + (H[o + f.W] - H[o + f.W + 1]) * (1 - a) + (H[o + 1] - H[o + f.W + 1]) * (1 - b);
    }
    /* Nature du sol peinte à cet endroit : part de piste et de boue, de 0 à 255. */
    const teinte = [0, 0]; function surface(x, z) { const f = carte.get(cle(Math.floor((x - ox) / TAILLE), Math.floor((z - oz) / TAILLE))); if (!f) { teinte[0] = teinte[1] = 0; return teinte; } const o = (Math.round((z - f.z) / f.p) * (f.n + 1) + Math.round((x - f.x) / f.p)) * 4; teinte[0] = f.col[o]; teinte[1] = f.col[o + 1]; return teinte; }
    let actives = dalles; const autour = s => { actives = dalles.filter(d => Math.abs(d.s - s) < 22); };
    let surDalle = false;
    function hauteur(x, z) {
      let h = sol(x, z); surDalle = false; for (const d of actives) { const dx = x - d.x, dz = z - d.z, l = dx * d.sin + dz * d.cos; if (Math.abs(l) > d.l / 2) continue; const t = dx * d.cos - dz * d.sin; if (Math.abs(t) > d.w / 2) continue; const y = d.r ? d.haut - d.r + Math.sqrt(d.r * d.r - l * l) : d.haut; if (y > h) { h = y; surDalle = true; } } return h;
    }
    function matiere(s, t) {
      if (surDalle) return MAT.beton; const i = borne(Math.round(s / PAS), 0, V.n - 1), T = V.L[V.tr[i]], at = Math.abs(t); if (T.t === 'gue' && at < 36 && s - T.s0 > 5 && T.s0 + T.l - s > 5) return MAT.eau; if (at > 7) return MAT.herbe; return T.t === 'boue' || T.boue ? MAT.boue : MAT.terre;
    }
    const eau = (x, z, s) => { for (const e of eaux) if (s > e.s0 - 4 && s < e.s1 + 4) return e.y; return -1e9; };

    /* ---------- Portes : à la sortie des obstacles, et tous les 55 m au plus ---------- */
    const portes = []; { let der = 20; const fin = V.long - 34; for (const T of V.L) { const s = T.s0 + T.l; if (T.fin) break; const obst = VITESSE[T.t]; for (let q = der + 55; q < T.s0 + (obst ? -6 : T.l * .5); q += 55) { portes.push(q); der = q; } if (obst && s + 5 - der > 22 && s + 5 < fin - 14) { portes.push(s + 5); der = s + 5; } } portes.push(fin); }
    const P2 = portes.map((s, k) => ({ s, k, ...pt(s, 0), arrivee: k === portes.length - 1 }));
    /* Annonces du chef de char : une par obstacle. */
    const obstacles = V.L.filter(T => VITESSE[T.t] && !T.sec).map(T => ({ type: T.t, s: T.s0 + (T.t === 'crete' ? (T.a || 48) - 38 : T.t === 'fosse' || T.t === 'mur' ? T.l / 2 - (T.t === 'mur' ? (T.l - 18) / 2 : T.w / 2) : 0), s0: T.s0, s1: T.s0 + T.l, T }));
    return { P, V, PAS, surface, feuilles, remplir, sol, hauteur, brut, nature, eloigne, autour, matiere, eau, eaux, dalles, portes: P2, obstacles, point: pt, proche, long: V.long, centre: [cx, cz], boite: [x0, x1, z0, z1], tout() { feuilles.forEach(remplir); return this; } };
  }
  return { creer, lisse, borne, mele, hash, bruit, fbm, MAT, ADHERENCE, ROULEMENT, TYPES };
})();
