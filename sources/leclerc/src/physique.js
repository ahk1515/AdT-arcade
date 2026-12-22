/* ===== CONDUITE DU CHAR =====
   Corps rigide de 56 t porté par 12 galets à suspension oléopneumatique.
   Données réelles : 1 500 ch, 71 km/h, 38 km/h en marche arrière, 0 à 32 km/h en 5 s,
   débattement de 300 mm en compression et 135 mm en détente, garde au sol de 0,5 m. */
const Physique = (() => {
  const { borne, lisse, ADHERENCE, ROULEMENT, MAT } = Relief, G = 9.81, M = 56000, CG = 1.12;
  const INERTIE = [M / 12 * (6.9 * 6.9 + 4.8), M / 12 * (47.6 + 12.9), M / 12 * (12.9 + 4.8)];
  const VOIE = 1.4, GALETS = [2.16, 1.296, .432, -.432, -1.296, -2.16], RG = .41, COMP = .3, DET = .135;
  const F0 = M * G / 12, COL = .42, AMORT = 19000, PUISSANCE = 860e3, FMAX = 345e3, FARR = 230e3;
  /* Roues d'extrémité et pente avant de la chenille : [z, hauteur, rayon] */
  const BOUTS = [[3.0, .84, .36], [2.66, .62, .33], [-2.98, .82, .37], [-2.62, .6, .33]];
  const VENTRE = []; for (const x of [-.95, 0, .95]) for (const z of [-3.2, -1.6, 0, 1.6, 3.1]) VENTRE.push([x, (Math.abs(z) > 3 ? .62 : .48) - CG, z]);
  const TOIT = [[1.4, 2.5 - CG, 1.2], [-1.4, 2.5 - CG, 1.2], [1.3, 2.5 - CG, -2], [-1.3, 2.5 - CG, -2], [1.75, 1.45 - CG, 2.9], [-1.75, 1.45 - CG, 2.9], [1.75, 1.45 - CG, -3], [-1.75, 1.45 - CG, -3]];
  const NS = 9, DZ = Array.from({ length: NS }, (_, i) => (i / (NS - 1) * 2 - 1) * RG * .96), HZ = DZ.map(d => Math.sqrt(RG * RG - d * d));

  function creer(R) {
    const p = [0, 0, 0], q = [0, 0, 0, 1], v = [0, 0, 0], w = [0, 0, 0], m = new Float64Array(9), f = [0, 0, 0], c = [0, 0, 0];
    const galets = []; for (const x of [VOIE, -VOIE]) for (const z of GALETS) galets.push({ x, z, d: 0, dp: 0, charge: 0, sol: 0, mat: 0, y: 0 });
    const bouts = []; for (const x of [VOIE, -VOIE]) for (const b of BOUTS) bouts.push({ x, z: b[0], y: b[1] - CG, r: b[2], charge: 0 });
    const E = { p, q, v, w, galets, bouts, s: 0, t: 0, ecart: 0, vit: 0, regime: 0, gaz: 0, dir: 0, frein: 0, chenG: 0, chenD: 0, vG: 0, vD: 0, patine: 0, air: 0, g: 0, gMax: 0, choc: 0, eau: 0, mat: 0, appui: 1, lacet: 0, avant: [0, 0, 1], haut: [0, 1, 0], gauche: [1, 0, 0], renverse: 0 };
    let gz = 0, prim = true, dernierChoc = 0, pic = 0, dPic = 0;
    function matrice() {
      const [x, y, z, k] = q; m[0] = 1 - 2 * (y * y + z * z); m[1] = 2 * (x * y - z * k); m[2] = 2 * (x * z + y * k); m[3] = 2 * (x * y + z * k); m[4] = 1 - 2 * (x * x + z * z); m[5] = 2 * (y * z - x * k); m[6] = 2 * (x * z - y * k); m[7] = 2 * (y * z + x * k); m[8] = 1 - 2 * (x * x + y * y);
      E.gauche[0] = m[0]; E.gauche[1] = m[3]; E.gauche[2] = m[6]; E.haut[0] = m[1]; E.haut[1] = m[4]; E.haut[2] = m[7]; E.avant[0] = m[2]; E.avant[1] = m[5]; E.avant[2] = m[8];
    }
    const X = E.gauche, U = E.haut, F = E.avant;
    const pousser = (rx, ry, rz, a, b, d) => { f[0] += a; f[1] += b; f[2] += d; c[0] += ry * d - rz * b; c[1] += rz * a - rx * d; c[2] += rx * b - ry * a; };
    function placer(s) {
      const P = R.point(s, 0); R.autour(s); let h = -1e9; const S = Math.sin(P.cap), C = Math.cos(P.cap); for (let i = -4; i <= 4; i++) h = Math.max(h, R.hauteur(P.x + S * i * .7, P.z + C * i * .7));
      p[0] = P.x; p[1] = h + CG + .04; p[2] = P.z; q[0] = q[2] = 0; q[1] = Math.sin(P.cap / 2); q[3] = Math.cos(P.cap / 2); v.fill(0); w.fill(0); E.s = s; E.t = 0; E.dir = E.gaz = E.g = E.gMax = E.air = E.renverse = E.choc = 0; gz = pic = 0; dernierChoc = .8; prim = true; matrice();
    }
    const contacts = Array.from({ length: 12 + bouts.length }, () => ({ on: 0, x: 0, y: 0, z: 0, n: 0, tx: 0, ty: 0, tz: 0, mu: 1, rr: 0, G: 0, lat: 0 }));

    function pas(dt, cmd) {
      f[0] = 0; f[1] = -M * G; f[2] = 0; c.fill(0); matrice(); R.autour(E.s);
      const vf = v[0] * F[0] + v[1] * F[1] + v[2] * F[2]; E.vit = vf;
      /* Commandes progressives */
      E.dir += borne(cmd.dir - E.dir, -dt * 5, dt * 5); gz += borne(cmd.gaz - gz, -dt * 6, dt * 3.4); E.gaz = gz; let frein = cmd.frein || 0, traction = 0; const mu = ADHERENCE[E.mat];
      if (gz > .02) { if (vf < -.6) frein = Math.max(frein, gz); else traction = gz * Math.min(FMAX, PUISSANCE / Math.max(.5, Math.abs(vf))) * (1 - lisse(18.6, 19.8, vf)); }
      else if (gz < -.02) { if (vf > .8) frein = Math.max(frein, -gz); else traction = gz * Math.min(FARR, PUISSANCE * .7 / Math.max(.5, Math.abs(vf))) * (1 - lisse(9.6, 10.6, -vf)); }
      else if (Math.abs(vf) < 4 && Math.abs(E.dir) < .1) frein = Math.max(frein, .1 + .4 * (1 - lisse(1.2, 4, Math.abs(vf))));
      E.frein = frein;
      /* Surface sous le char */
      const s0 = Math.round(E.s / R.PAS), pr = R.proche(p[0], p[2], Math.max(0, s0 - 24), Math.min(R.V.n, s0 + 25), 1); E.s = pr.s; E.t = pr.t; { const cz = R.V.cap[pr.i]; E.ecart = Math.atan2(Math.sin(Math.atan2(F[0], F[2]) - cz), Math.cos(Math.atan2(F[0], F[2]) - cz)); }
      const cosE = Math.cos(E.ecart), sinE = Math.sin(E.ecart); let nG = 0, nD = 0, appui = 0, total = 0, chocs = 0;

      for (let i = 0; i < 12; i++) {
        const g = galets[i], C = contacts[i]; C.on = 0; const bx = g.x, by = RG - CG, bz = g.z;
        const cx = p[0] + X[0] * bx + U[0] * by + F[0] * bz, cy = p[1] + X[1] * bx + U[1] * by + F[1] * bz, cz = p[2] + X[2] * bx + U[2] * by + F[2] * bz, uy = Math.max(.25, U[1]), e = borne(g.d, -DET, COMP);
        let best = -1e9, k = 4, prev = 0, h0 = 0, h1 = 0, h2 = 0; const D = pas.D;
        for (let j = 0; j < NS; j++) { const d = DZ[j], b = e - HZ[j], y = R.hauteur(cx + F[0] * d + U[0] * b, cz + F[2] * d + U[2] * b); D[j] = (y - cy - F[1] * d) / uy + HZ[j]; if (D[j] > best) { best = D[j]; k = j; } }
        g.mat = R.matiere(E.s + g.z * cosE - g.x * sinE, E.t + g.x * cosE + g.z * sinE);
        let dz = DZ[k]; if (k > 0 && k < NS - 1) { h0 = D[k - 1]; h1 = D[k]; h2 = D[k + 1]; const den = h0 - 2 * h1 + h2; if (den < -1e-6) dz += borne(.5 * (h0 - h2) / den, -.5, .5) * (DZ[1] - DZ[0]); }
        prev = g.dp; g.dp = best; g.d = Math.max(-DET, Math.min(best, COMP + .05)); g.sol = best > -DET ? 1 : 0; g.charge = 0; if (!g.sol) continue; appui++;
        const vd = prim ? 0 : borne((best - Math.max(prev, -DET)) / dt, -5, 5), x = Math.min(best, COMP);
        let N = F0 * Math.pow(COL / (COL - Math.min(x, .37)), 1.28) * lisse(-DET, -DET + .05, best) + borne(vd * AMORT * (vd > 0 ? .85 : 1.25), -F0 * 1.2, F0 * 2.4);
        if (best > COMP) { N += (best - COMP) * 1.5e6 + Math.max(0, vd) * 26000; chocs++; }
        N = borne(N, 0, F0 * 14); if (N <= 0) continue; g.charge = N / F0; total += N;
        const hz = Math.sqrt(Math.max(.01, RG * RG - dz * dz)), nf = -dz / RG, nu = hz / RG, k2 = Math.min(1.7, 1 / Math.max(.3, nu)), Nn = N * k2;
        const nx = F[0] * nf + U[0] * nu, ny = F[1] * nf + U[1] * nu, nz = F[2] * nf + U[2] * nu, rx = cx + U[0] * (g.d - hz) + F[0] * dz - p[0], ry = cy + U[1] * (g.d - hz) + F[1] * dz - p[1], rz = cz + U[2] * (g.d - hz) + F[2] * dz - p[2];
        pousser(rx, ry, rz, nx * Nn, ny * Nn, nz * Nn); C.on = 1; C.x = rx; C.y = ry; C.z = rz; C.n = Nn; C.tx = F[0] * nu - U[0] * nf; C.ty = F[1] * nu - U[1] * nf; C.tz = F[2] * nu - U[2] * nf; C.mu = ADHERENCE[g.mat]; C.rr = ROULEMENT[g.mat]; C.G = g.x > 0 ? 1 : 0; C.lz = g.z; if (C.G) nG += Nn; else nD += Nn;
      }
      /* Avant et arrière des chenilles : ils mordent dans les murs et les bords de fossé. */
      for (let i = 0; i < bouts.length; i++) {
        const b = bouts[i], C = contacts[12 + i]; C.on = 0; b.charge = 0; const cx = p[0] + X[0] * b.x + U[0] * b.y + F[0] * b.z, cy = p[1] + X[1] * b.x + U[1] * b.y + F[1] * b.z, cz = p[2] + X[2] * b.x + U[2] * b.y + F[2] * b.z;
        const fh = Math.hypot(F[0], F[2]) || 1, fx = F[0] / fh, fz = F[2] / fh, L = b.r * 1.25, n = 8; let md = 1e9, mx = 0, my = 0, pa = -L, ph = R.hauteur(cx - fx * L, cz - fz * L), dessous = 0;
        for (let j = 1; j <= n; j++) { const a = -L + 2 * L * j / n, h = R.hauteur(cx + fx * a, cz + fz * a), da = a - pa, dh = h - ph, t = borne((-pa * da + (cy - ph) * dh) / (da * da + dh * dh), 0, 1), qx = pa + da * t, qy = ph + dh * t - cy, d = Math.hypot(qx, qy); if (d < md) { md = d; mx = qx; my = qy; } if (pa <= 0 && a >= 0) dessous = ph + dh * (-pa / da) > cy; pa = a; ph = h; }
        if (md > b.r && !dessous) continue; let nx, ny; if (dessous) { nx = 0; ny = 1; md = Math.max(-.25, -md); } else { nx = -mx / (md || 1); ny = -my / (md || 1); }
        const pen = b.r - md, rx = cx + fx * mx - p[0], ry = cy + my - p[1], rz = cz + fz * mx - p[2], wx = nx * fx, wz = nx * fz;
        const vx = v[0] + w[1] * rz - w[2] * ry, vy = v[1] + w[2] * rx - w[0] * rz, vz = v[2] + w[0] * ry - w[1] * rx, vn = vx * wx + vy * ny + vz * wz; const N = borne(pen * 1.5e6 - vn * 95000, 0, 1.25e6); if (N <= 0) continue;
        pousser(rx, ry, rz, wx * N, ny * N, wz * N); total += N * .5; b.charge = N / F0; C.on = 1; C.x = rx; C.y = ry; C.z = rz; C.n = N; C.tx = fx * ny; C.ty = -nx; C.tz = fz * ny; C.mu = Math.max(.8, ADHERENCE[R.matiere(E.s + b.z, E.t)]); C.rr = 0; C.G = b.x > 0 ? 1 : 0; C.lz = b.z; if (C.G) nG += N; else nD += N;
      }
      for (const L of [VENTRE, TOIT]) for (const b of L) {
        const rx = X[0] * b[0] + U[0] * b[1] + F[0] * b[2], ry = X[1] * b[0] + U[1] * b[1] + F[1] * b[2], rz = X[2] * b[0] + U[2] * b[1] + F[2] * b[2], pen = R.hauteur(p[0] + rx, p[2] + rz) - p[1] - ry; if (pen <= 0) continue;
        const vx = v[0] + w[1] * rz - w[2] * ry, vy = v[1] + w[2] * rx - w[0] * rz, vz = v[2] + w[0] * ry - w[1] * rx, N = borne(pen * 1.1e6 - vy * 70000, 0, 7e5), k = .3 * N / (Math.hypot(vx, vz) + .5); pousser(rx, ry, rz, -vx * k, N, -vz * k); if (L === TOIT) appui += .01;
      }
      /* Adhérence : traction répartie selon la charge, freinage, dérapage latéral. */
      const ntot = nG + nD, moteur = traction * (1 - .18 * Math.abs(E.dir)); let glisse = 0;
      const vl0 = v[0] * X[0] + v[1] * X[1] + v[2] * X[2], wy = w[0] * U[0] + w[1] * U[1] + w[2] * U[2];
      if (ntot > 0) for (const C of contacts) {
        if (!C.on) continue; const part = C.n / ntot, vx = v[0] + w[1] * C.z - w[2] * C.y, vy = v[1] + w[2] * C.x - w[0] * C.z, vz = v[2] + w[0] * C.y - w[1] * C.x, vt = vx * C.tx + vy * C.ty + vz * C.tz, vl = vx * X[0] + vy * X[1] + vz * X[2] - wy * C.lz, max = C.mu * C.n;
        let a = moteur * part; if (Math.abs(a) > max) { glisse += (Math.abs(a) - max) / max * part; a = Math.sign(a) * max; }
        const res = C.rr * C.n + (gz === 0 ? .055 * C.n : 0) + .05 * Math.abs(E.dir) * C.n; a -= borne(vt * C.n * .5, -res, res); if (frein) a -= borne(vt * C.n * 3.2, -frein * max * .86, frein * max * .86);
        a = borne(a, -max, max); const reste = Math.sqrt(Math.max(.12 * max * max, max * max - a * a)), l = -borne(vl * C.n * 1.8, -reste, reste);
        pousser(C.x, C.y, C.z, C.tx * a + X[0] * l, C.ty * a + X[1] * l, C.tz * a + X[2] * l);
      }
      /* Direction : les deux chenilles tournent à des vitesses différentes. */
      const app = Math.min(1, total / (M * G * .55)), av = Math.abs(vf), sens = vf < -.7 && gz <= 0 ? -1 : 1, rmax = Math.min(.95 - .02 * av, mu * 9 / Math.max(1, av)), rv = -E.dir * sens * rmax - X[1] * .38 * Math.min(1, av / 4), cp = borne((rv - wy) * INERTIE[1] * 7, -1, 1) * Math.min(Math.abs(rv - wy) * INERTIE[1] * 7, mu * M * G * 1.9) * app;
      c[0] += U[0] * cp; c[1] += U[1] * cp; c[2] += U[2] * cp;
      /* Eau : traînée et légère flottaison */
      const he = R.eau(p[0], p[2], E.s), im = borne(he - (p[1] - CG), 0, 2); E.eau = im; if (im > 0) { const k = 1700 * im * Math.hypot(v[0], v[2]) + 9000 * im; f[0] -= v[0] * k; f[2] -= v[2] * k; f[1] += im * 62000; c[0] -= w[0] * 60000 * im; c[2] -= w[2] * 60000 * im; }

      /* Intégration */
      const ax = f[0] / M, ay = f[1] / M, az = f[2] / M; v[0] += ax * dt; v[1] += ay * dt; v[2] += az * dt;
      const cl = [c[0] * X[0] + c[1] * X[1] + c[2] * X[2], c[0] * U[0] + c[1] * U[1] + c[2] * U[2], c[0] * F[0] + c[1] * F[1] + c[2] * F[2]]; const k0 = cl[0] / INERTIE[0] * dt, k1 = cl[1] / INERTIE[1] * dt, k2 = cl[2] / INERTIE[2] * dt;
      for (let i = 0; i < 3; i++) { w[i] += X[i] * k0 + U[i] * k1 + F[i] * k2; w[i] *= 1 - dt * (appui ? .55 : .12); }
      for (let i = 0; i < 3; i++) p[i] += v[i] * dt;
      { const [a, b, d, k] = q, h = dt / 2; q[0] += h * (w[0] * k + w[1] * d - w[2] * b); q[1] += h * (w[1] * k + w[2] * a - w[0] * d); q[2] += h * (w[2] * k + w[0] * b - w[1] * a); q[3] += h * (-w[0] * a - w[1] * b - w[2] * d); const l = Math.hypot(...q); for (let i = 0; i < 4; i++) q[i] /= l; } prim = false;
      /* Ce que ressent l'équipage */
      const gi = Math.hypot(ax, ay + G, az) / G; E.g += (Math.abs(gi - 1) - E.g) * Math.min(1, dt * 26); E.gMax = Math.max(E.gMax * (1 - dt * .8), E.g); dernierChoc -= dt; E.choc = 0; if (E.g > Physique.SEUIL && dernierChoc <= 0) { pic = Math.max(pic, E.g); dPic = .12; } if (pic && (dPic -= dt) <= 0) { E.choc = pic; pic = 0; dernierChoc = 1.3; }
      E.air = appui < 1 ? E.air + dt : 0; E.appui = appui / 12; let mm = [0, 0, 0, 0, 0]; for (const g of galets) if (g.sol) mm[g.mat]++; E.mat = mm.indexOf(Math.max(...mm)); if (!appui) E.mat = E.mat || 0;
      E.lacet = wy; E.patine = glisse; const sl = Math.min(6, glisse * 5) * Math.sign(traction || 1), vis = appui < 3 && Math.abs(gz) > .1 ? gz * 14 : vf + sl; E.vG = vis - wy * VOIE; E.vD = vis + wy * VOIE; if (appui < 3 && E.air > 0) { E.vG = E.vD = vis; } E.chenG += E.vG * dt; E.chenD += E.vD * dt; E.regime = borne(.16 + .5 * Math.abs(gz) + .34 * Math.min(1, av / 17), 0, 1); E.renverse = U[1] < .35 ? E.renverse + dt : 0; E.derive = vl0;
    }
    pas.D = new Float64Array(NS);
    matrice(); return { E, pas, placer, matrice };
  }
  return { creer, CG, VOIE, GALETS, RG, COMP, DET, BOUTS, SEUIL: 2.6 };
})();

/* ===== PILOTE AUTOMATIQUE =====
   Il anime l'écran d'accueil et vérifie que chaque parcours est franchissable. */
const Pilote = (() => {
  const { borne } = Relief;
  function allure(R, E, audace) {
    let v = 19; const a = 4.2; for (const o of R.obstacles) { if (o.s1 < E.s - 2) continue; const d = Math.max(0, o.s - 4.5 - E.s); if (d > 90) break; const c = ANNONCES[o.type](o.T)[2] / 3.6 * audace; v = Math.min(v, Math.sqrt(c * c + 2 * a * d)); }
    for (let d = 2; d < 60; d += 4) { const i = Math.round((E.s + d) / R.PAS); if (i >= R.V.n - 4) break; const k = Math.abs(Math.atan2(Math.sin(R.V.cap[i + 3] - R.V.cap[i]), Math.cos(R.V.cap[i + 3] - R.V.cap[i]))) / (3 * R.PAS), c = Math.sqrt(4.4 * audace / Math.max(.004, k)); v = Math.min(v, Math.sqrt(c * c + 2 * a * d)); } return v;
  }
  /* vise : allure imposée (m/s), négative pour reculer. Sert à l'approche des crêtes. */
  function conduire(R, E, audace = 1, vise = null) {
    const v = vise === null ? allure(R, E, audace) : Math.min(vise, allure(R, E, audace)), l = 5 + Math.abs(E.vit) * .75, q = R.point(Math.min(R.long - 1, E.s + l), 0), dx = q.x - E.p[0], dz = q.z - E.p[2], e = Math.atan2(Math.sin(Math.atan2(dx, dz) - Math.atan2(E.avant[0], E.avant[2])), Math.cos(Math.atan2(dx, dz) - Math.atan2(E.avant[0], E.avant[2])));
    const dv = v - E.vit; if (vise !== null) return { dir: borne(-e * 2.6, -1, 1), gaz: Math.abs(v) < .3 ? 0 : borne(dv * .6 + Math.sign(v) * .12, -1, 1), frein: Math.abs(v) < .3 ? 1 : 0 }; return { dir: borne(-e * 2.6, -1, 1), gaz: dv > 0 ? borne(dv * .7 + .25, 0, 1) : dv < -1.5 ? 0 : .12, frein: dv < -1.2 ? borne(-dv * .3, 0, 1) : 0 };
  }
  return { conduire, allure };
})();
