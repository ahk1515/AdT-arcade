/* ===== TERRAIN : relief, route, coupures, rivières et terre que l'on déplace =====
   Chaque mission décrit son lieu (missions.js). Le sol est découpé en carreaux, fins près du travail. */
const Terrain = (() => {
  const { borne, mele, lisse, bruit, fbm } = Outils;

  function creer(P) {
    const G = P.graine || 1, Z0 = P.z0 ?? -120, Z1 = P.z1 ?? 260, demi = P.demi ?? 3.6, pts = P.route || [[0, -400], [0, 700]];
    /* Route : courbe douce passant par les points donnés, rangés par z. */
    const route = z => {
      const n = pts.length; if (z <= pts[0][1]) return pts[0][0]; if (z >= pts[n - 1][1]) return pts[n - 1][0]; let i = 0; while (z > pts[i + 1][1]) i++;
      const [a, za] = pts[i], [b, zb] = pts[i + 1], l = zb - za, t = (z - za) / l, p = k => k <= 0 || k >= n - 1 ? 0 : (pts[k + 1][0] - pts[k - 1][0]) / (pts[k + 1][1] - pts[k - 1][1]), t2 = t * t, t3 = t2 * t;
      return a * (2 * t3 - 3 * t2 + 1) + p(i) * l * (t3 - 2 * t2 + t) + b * (3 * t2 - 2 * t3) + p(i + 1) * l * (t3 - t2);
    };
    const cap = z => Math.atan2(route(z + .5) - route(z - .5), 1), pente = P.pentes ?? 5;
    const profil = z => (bruit(z * .0085 + G * 7.3, G) - .5) * pente * 2 + (bruit(z * .021 + G, 4) - .5) * pente * .5;
    const coupures = P.coupures || [], rivieres = (P.rivieres || []).map(r => ({ p: 2.6, ...r, y: r.y ?? profil(r.z) - 1.2 })), plats = (P.plats || []).map(p => ({ ...p, y: p.y ?? profil(p.z) }));
    const axeC = (c, x) => c.z + (bruit(x * .024 + c.z, 3) - .5) * 15 * lisse(9, 60, Math.abs(x - route(c.z))), axeR = (r, x) => r.z + (bruit(x * .008 + r.z, 8) - .5) * 46 * lisse(45, 220, Math.abs(x - route(r.z)));

    const S = { h: 0, piste: 0, boue: 0, ombre: 0 };
    /* Hauteur naturelle, avant les travaux. Remplit aussi la nature du sol. */
    function brut(x, z) {
      const X = route(z), d = Math.abs(x - X) * Math.cos(cap(z)), hors = Math.max(0, Z0 - 60 - z, z - Z1 - 60), loin = Math.max(d, hors), V = P.vallee ?? 20, y = profil(z);
      let h = y + lisse(22, 240, d) * V * (.15 + 1.25 * fbm(x * .0062 + G * 3.1, z * .0062 + G)) + (fbm(x * .021 + G, z * .021) - .5) * 4.4 * lisse(8, 46, d) + (bruit(x * .16, z * .16) - .5) * .4 * lisse(5, 12, d) + lisse(230, 1500, loin) * (14 + fbm(x * .0019 + G, z * .0019 + 9) * 190);
      let piste = P.sansRoute ? 0 : 1 - lisse(demi - .7, demi + 1.8, d + (bruit(x * .35, z * .35) - .5) * 2.4), boue = 0, ombre = 0;
      if (!P.sansRoute) h += (bruit(z * .5, x * .9 + 40) - .5) * .07 * piste - .1 * piste;
      for (const p of plats) { const r = p.rx ? Math.max(Math.abs(x - p.x) - p.rx, Math.abs(z - p.z) - p.rz) : Math.hypot(x - p.x, z - p.z) - p.r, k = 1 - lisse(0, p.bord || 14, r); if (k > 0) { h = mele(h, p.y + (bruit(x * .3, z * .3) - .5) * .06, k); if (p.terre) piste = Math.max(piste, (1 - lisse(-3, 2.5, r + (bruit(x * .2, z * .2) - .5) * 5)) * p.terre); } }
      for (const r of rivieres) {
        const a = Math.abs(z - axeR(r, x)), l = r.w / 2; if (a > l + 80) continue; h = mele(h, r.y + 1.15 + (bruit(x * .1, z * .1) - .5) * .3, 1 - lisse(l + 3, l + (r.berge || 64), a));
        /* rampes : pente douce pour entrer dans l'eau */
        let k = 0; for (const m of r.rampes || []) k = Math.max(k, 1 - lisse(m.w / 2, m.w / 2 + 5, Math.abs(x - m.x))); const f = 1 - lisse(mele(l - 5, l - 13, k), mele(l + 1.2, l + 12, k), a); h -= (r.p + 1.15) * f; boue = Math.max(boue, lisse(.18, .5, f)); if (k > .4) piste = Math.max(piste, (1 - lisse(l + 10, l + 20, a)) * k * .9);
      }
      for (const c of coupures) { const a = Math.abs(z - axeC(c, x)), l = c.w / 2; if (a > l + 6) continue; const f = 1 - lisse(l - 1.1, l + .25, a); h -= (c.p || 3.4) * f + (bruit(x * .6, z * .6) - .5) * .5 * f; piste *= 1 - f; if (f > .5) { ombre = Math.max(ombre, f * .75); boue = Math.max(boue, f * .4); } }
      S.piste = piste; S.boue = boue; S.ombre = ombre; if (P.forme) h = P.forme(x, z, h, S, { profil, route }) ?? h; return S.h = h;
    }

    /* ---------- Chantier : zone où la terre se creuse et s'entasse ---------- */
    const C = P.chantier ? (() => { const [a, b, c, d] = P.chantier.map((v, i) => (i < 2 ? Math.floor : Math.ceil)(v / 32) * 32), p = P.maille || .5, nx = (c - a) / p + 1, nz = (d - b) / p + 1; return { x0: a, z0: b, x1: c, z1: d, p, nx, nz, D: new Float32Array(nx * nz), M: new Float32Array(nx * nz), H: new Float32Array(nx * nz) }; })() : null;
    if (C) for (let j = 0, k = 0; j < C.nz; j++) for (let i = 0; i < C.nx; i++, k++) C.H[k] = brut(C.x0 + i * C.p, C.z0 + j * C.p);
    const noeud = (x, z) => { const i = Math.round((x - C.x0) / C.p), j = Math.round((z - C.z0) / C.p); return i < 0 || j < 0 || i >= C.nx || j >= C.nz ? -1 : j * C.nx + i; };
    const sale = { x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 }, salir = (x, z) => { if (x < sale.x0) sale.x0 = x; if (x > sale.x1) sale.x1 = x; if (z < sale.z0) sale.z0 = z; if (z > sale.z1) sale.z1 = z; };

    /* ---------- Carreaux ---------- */
    const T = 32, feuilles = [], table = new Map(), cle = (i, j) => (i + 4096) * 16384 + j + 4096, RAC = 4096, ox = -RAC / 2, oz = Math.round((Z0 + Z1) / 2 / T) * T - RAC / 2, jal = []; for (let z = Z0 - 60; z <= Z1 + 60; z += 6) jal.push([route(z), z]);
    const fins = [...(P.fins || []), ...coupures.map(c => [route(c.z) - 26, c.z - c.w / 2 - 6, route(c.z) + 26, c.z + c.w / 2 + 6])], croise = (r, x, z, t, m = 0) => r[0] < x + t + m && r[2] > x - m && r[1] < z + t + m && r[3] > z - m;
    (function diviser(x, z, t) {
      let d = 1e9; for (const [a, b] of jal) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(a - x - t / 2) - t / 2), Math.max(0, Math.abs(b - z - t / 2) - t / 2))); const ch = C && croise([C.x0, C.z0, C.x1, C.z1], x, z, t, -.1), fin = fins.some(r => croise(r, x, z, t)); if (ch || fin) d = 0;
      if (t > T && d < Math.max(9, t * .55 - 12)) { const h = t / 2; diviser(x, z, h); diviser(x + h, z, h); diviser(x, z + h, h); diviser(x + h, z + h, h); return; }
      feuilles.push({ x, z, t, d, ch, n: t > T ? 32 : ch ? T / C.p : fin ? 64 : d < 12 ? 32 : 16 });
    })(ox, oz, RAC);
    function remplir(f) {
      const n = f.n, p = f.t / n, W = n + 3, neuf = !f.B; if (neuf) { f.B = new Float32Array(W * W); f.H = new Float32Array(W * W); f.col = new Uint8Array((n + 1) * (n + 1) * 4); f.W = W; f.p = p; }
      for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) {
        const o = (j + 1) * W + i + 1, x = f.x + i * p, z = f.z + j * p, dans = i >= 0 && j >= 0 && i <= n && j <= n, q = (j * (n + 1) + i) * 4; if (neuf) { f.B[o] = brut(x, z); if (dans) { f.col[q] = S.piste * 255; f.col[q + 1] = S.boue * 255; f.col[q + 2] = S.ombre * 255; } }
        let D = 0; if (f.ch) { const k = noeud(x, z); if (k >= 0) { D = C.D[k]; if (dans) f.col[q + 3] = 255 * borne(Math.max(C.M[k] * 7, -D * 6), 0, 1); } } f.H[o] = f.B[o] + D;
      }
      if (neuf) { const a = Math.round((f.x - ox) / T), b = Math.round((f.z - oz) / T), k = f.t / T; if (k <= 16) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) table.set(cle(a + i, b + j), f); } return f;
    }
    /* Hauteur exacte du sol dessiné. */
    function sol(x, z) {
      const f = table.get(cle(Math.floor((x - ox) / T), Math.floor((z - oz) / T))); if (!f) return brut(x, z);
      const u = (x - f.x) / f.p, v = (z - f.z) / f.p, i = borne(Math.floor(u), 0, f.n - 1), j = borne(Math.floor(v), 0, f.n - 1), a = u - i, b = v - j, o = (j + 1) * f.W + i + 1, H = f.H;
      return a + b <= 1 ? H[o] + (H[o + 1] - H[o]) * a + (H[o + f.W] - H[o]) * b : H[o + f.W + 1] + (H[o + f.W] - H[o + f.W + 1]) * (1 - a) + (H[o + 1] - H[o + f.W + 1]) * (1 - b);
    }
    const nat = [0, 0, 0]; function nature(x, z) { const f = table.get(cle(Math.floor((x - ox) / T), Math.floor((z - oz) / T))); if (!f) { nat[0] = nat[1] = nat[2] = 0; return nat; } const o = (borne(Math.round((z - f.z) / f.p), 0, f.n) * (f.n + 1) + borne(Math.round((x - f.x) / f.p), 0, f.n)) * 4; nat[0] = f.col[o]; nat[1] = f.col[o + 1]; nat[2] = f.col[o + 3]; return nat; }

    /* ---------- Terrassement : la terre est conservée, elle glisse quand le tas est trop raide ---------- */
    const TALUS = .72;
    function ajouter(x, z, dh, meuble = true) { const k = noeud(x, z); if (k < 0) return 0; if (dh < 0) dh = Math.max(dh, (P.fond ?? -2.6) - C.D[k]); C.D[k] += dh; C.M[k] = Math.max(0, C.M[k] + (dh > 0 && !meuble ? 0 : dh)); salir(x, z); return dh; }
    function ebouler(x, z, r, tours = 2) {
      if (!C) return; const i0 = Math.max(1, Math.round((x - r - C.x0) / C.p)), i1 = Math.min(C.nx - 2, Math.round((x + r - C.x0) / C.p)), j0 = Math.max(1, Math.round((z - r - C.z0) / C.p)), j1 = Math.min(C.nz - 2, Math.round((z + r - C.z0) / C.p)), m = TALUS * C.p;
      for (let t = 0; t < tours; t++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * C.nx + i; if (C.M[k] < .01) continue; const h = C.H[k] + C.D[k]; for (const q of [1, -1, C.nx, -C.nx]) { const e = h - C.H[k + q] - C.D[k + q] - m; if (e > .02) { const v = Math.min(C.M[k], e * .24); if (v <= 0) break; C.D[k] -= v; C.M[k] -= v; C.D[k + q] += v; C.M[k + q] += v; const n = k + q; salir(C.x0 + n % C.nx * C.p, C.z0 + Math.floor(n / C.nx) * C.p); salir(C.x0 + i * C.p, C.z0 + j * C.p); } } }
    }
    /* Tas de terre livré par un camion : volume en mètres cubes. */
    function tas(x, z, vol, etire = 1, a = 0) { const r = Math.cbrt(vol * 3 / Math.PI / TALUS / etire) , h = r * TALUS, c = Math.cos(a), s = Math.sin(a); for (let i = -r * etire; i <= r * etire; i += C.p) for (let j = -r * etire; j <= r * etire; j += C.p) { const u = (i * c - j * s) / etire, v = i * s + j * c, d = Math.hypot(u, v); if (d < r) ajouter(x + i, z + j, h * (1 - d / r) * (.85 + .3 * bruit((x + i) * 1.3, (z + j) * 1.3))); } }
    /* Lame : coupe ce qui dépasse le tranchant, pousse devant. Renvoie le volume déplacé, en m³. */
    const bac = new Float32Array(24);
    function pousser(x, z, cap, large, bord, haut = 1.25) {
      if (!C) return 0; const s = Math.sin(cap), c = Math.cos(cap), nb = Math.ceil(large / C.p), p2 = C.p * C.p; let vol = 0, bute = 0; bac.fill(0);
      for (let i = 0; i <= nb; i++) for (let j = -1; j <= 1; j++) { const t = -large / 2 + i * large / nb, d = j * C.p * .5, k = noeud(x + s * d + c * t, z + c * d - s * t); if (k < 0) continue; const e = C.H[k] + C.D[k] - bord(t); if (e < .015) continue; if (e > haut) bute += e - haut; const v = -ajouter(C.x0 + k % C.nx * C.p, C.z0 + Math.floor(k / C.nx) * C.p, -Math.min(e, haut)); bac[i] += v; vol += v; }
      if (vol) { for (let i = 0; i <= nb; i++) { if (!bac[i]) continue; const t = -large / 2 + i * large / nb; [.95, 1.4, 1.9].forEach((d, q) => { const kd = noeud(x + s * d + c * t * .86, z + c * d - s * t * .86); if (kd >= 0 && C.D[kd] > 1.9) d += 1.6; return ajouter(x + s * d + c * t * .86, z + c * d - s * t * .86, bac[i] * [.4, .36, .24][q]); }); } ebouler(x + s * 1.2, z + c * 1.2, large / 2 + 2.6, vol * p2 > .05 ? 3 : 2); }
      let mu = 0; for (let i = 0; i <= nb; i++) { const t = -large / 2 + i * large / nb; for (const d of [.8, 1.3, 1.8]) { const k = noeud(x + s * d + c * t, z + c * d - s * t); if (k >= 0) mu += Math.max(0, C.H[k] + C.D[k] - bord(t)) * large / nb * .5; } } return { vol: vol * p2, tas: mu, bute };
    }
    /* Régalage : la terre meuble posée près d'un gabarit se met en forme sous sa crête, à volume constant. */
    function regaler(x, z, nx, nz, base, h) {
      let pris = 0, manque = 0; const A = [], B = []; for (let a = -2.5; a <= 2.5; a += C.p) for (let d = -5.5; d <= 5.5; d += C.p) { const k = noeud(x + nx * d - nz * a, z + nz * d + nx * a); if (k < 0) continue; const e = C.H[k] + C.D[k] - base - Math.max(0, Math.min(h, h + .22 - Math.abs(d) * TALUS * .92)); if (e > .03 && C.M[k] > 0) { const v = Math.min(C.M[k], e) * .16; A.push(k, v); pris += v; } else if (e < -.02 && Math.abs(a) < .8) { B.push(k, -e); manque -= e; } }
      if (pris < .02 || manque < .02) return; const v = Math.min(pris, manque); for (const [L, t, s] of [[A, pris, -1], [B, manque, 1]]) for (let i = 0; i < L.length; i += 2) { const k = L[i]; ajouter(C.x0 + k % C.nx * C.p, C.z0 + Math.floor(k / C.nx) * C.p, s * L[i + 1] * v / t); }
    }
    return { P, C, Z0, Z1, regaler, route, cap, profil, coupures, rivieres, plats, brut, feuilles, remplir, sol, nature, noeud, ajouter, ebouler, tas, pousser, sale, axeR, axeC, demi };
  }
  return { creer };
})();
