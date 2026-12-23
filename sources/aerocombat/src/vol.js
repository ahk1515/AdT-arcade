/* ===== VOL : comportement des hélicoptères =====
   Le rotor pousse vers le haut de l'appareil : pour avancer, on pique du nez ; pour virer, on s'incline.
   Avec l'aide, les commandes disent où aller. Sans l'aide, elles disent comment incliner l'appareil.
   Calcul pur, sans affichage. Repères : cap 0 = nord (+z), un cap qui augmente tourne vers la gauche. */
const Vol = (() => {
  const { borne, lisse } = Relief, G = 9.81;
  /* vmax en m/s ; bas = distance du centre au bas des roues ; pale = rayon du rotor ; vivacite des commandes. */
  const APPAREILS = {
    caiman: { nom: 'Caïman', vmax: 74, bas: 2.05, haut: 3.1, pale: 8.15, vivacite: 2.5, montee: 10, vire: .78, glisse: 9, roues: 2.2 },
    tigre: { nom: 'Tigre', vmax: 78, bas: 1.75, haut: 2.6, pale: 6.5, vivacite: 3.4, montee: 12.5, vire: 1.02, glisse: 11, roues: 1.6 }
  };
  const ecart = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  function etat(type, x, z, cap = 0, h = 0) { const A = APPAREILS[type]; return { type, x, y: Relief.sol(x, z) + A.bas + h, z, vx: 0, vy: 0, vz: 0, cap, tang: 0, roul: 0, wt: 0, wr: 0, wc: 0, coll: h > 1 ? .5 : 0, pose: h < .5, tenue: null, regime: h > 1 ? 1 : 0, pv: 100, choc: 0, facteur: 1, casse: false }; }
  const avant = E => [Math.sin(E.cap), Math.cos(E.cap)], droite = E => [-Math.cos(E.cap), Math.sin(E.cap)];
  const vitesse = E => Math.hypot(E.vx, E.vz), hauteurSol = E => E.y - APPAREILS[E.type].bas - Relief.sol(E.x, E.z);
  /* Axe du rotor dans le monde. */
  function axe(E) { const sr = Math.sin(E.roul), cr = Math.cos(E.roul), st = Math.sin(E.tang), ct = Math.cos(E.tang), y = cr * ct, a = cr * st, S = Math.sin(E.cap), C = Math.cos(E.cap); return [S * a - C * sr, y, C * a + S * sr]; }
  /* Relief et cimes à venir, pour suivre le terrain sans le toucher. */
  function plancher(E, t = 3.6) { let m = -1e9; const v = vitesse(E); for (let i = 0; i <= 6; i++) { const k = i / 6 * t, x = E.x + E.vx * k, z = E.z + E.vz * k, h = Relief.couvert(x, z) - (i > 1 ? Math.max(0, i - 1) * 1.1 * Math.min(1, v / 30) : 0); if (h > m) m = h; } return m; }

  /* Vitesse qui laisse le temps de passer au-dessus de ce qui arrive. */
  function allure(E, garde = 6) { const A = APPAREILS[E.type], v = vitesse(E); if (v < 5) return 1e9; const ux = E.vx / v, uz = E.vz / v, y = E.y - A.bas; let m = 1e9; for (let d = 25; d <= 60 + v * 8; d += 32) { const b = Relief.couvert(E.x + ux * d, E.z + uz * d) + garde - y; if (b > 0) m = Math.min(m, d * A.montee * .85 / b); } return m; }

  /* c : { av, lat, glis, coll } de -1 à 1. o : { aide, vent: [x, z], turb }. */
  function pas(E, c, dt, o = {}) {
    const A = APPAREILS[E.type], F = avant(E), D = droite(E), vent = o.vent || [0, 0], ax = E.vx - vent[0], az = E.vz - vent[1], vf = ax * F[0] + az * F[1], vl = ax * D[0] + az * D[1], v = Math.hypot(ax, az), h = hauteurSol(E); E.choc = 0;
    E.regime += borne(1 - E.regime, -dt, dt * .32); let tangC, roulC, lacetC, pousse; const av = borne(c.av, -1, 1), lat = borne(c.lat, -1, 1), glis = borne(c.glis, -1, 1), co = borne(c.coll, -1, 1), lent = 1 - lisse(9, 22, Math.abs(vf));
    if (o.aide) {
      /* Vitesse visée : manche lâché, l'appareil ralentit puis tient sa place face au vent. */
      const gf = E.vx * F[0] + E.vz * F[1], gl = E.vx * D[0] + E.vz * D[1], vc = av >= 0 ? Math.min(av * A.vmax * (h < 6 ? .25 + .125 * h : 1), Math.max(6, allure(E))) : av * 11, besoin = vc - gf, trainee = Math.sign(vf) * (.028 * Math.abs(vf) + .00052 * vf * vf);
      tangC = borne(Math.atan((borne(besoin * .42, -5.2, 4.4) + trainee) / G), -.40, .42); const gc = glis * A.glisse, virage = lat * A.vire * (1 - .1 * lisse(30, 70, v));
      roulC = lent * borne((gc - gl) * .09, -.3, .3) + (1 - lent) * borne(lat * .82 + glis * .22, -.95, .95); lacetC = -(lent * virage + (1 - lent) * G * Math.tan(E.roul) / Math.max(14, Math.abs(vf)));
      if (!E.pose) roulC += (1 - lent) * borne(-(gl) * .02, -.12, .12);
      let vyc; if (Math.abs(co) > .06 || E.pose) { E.tenue = null; vyc = co > 0 ? co * A.montee : co * (h > 60 ? 9 : 7); }
      else { /* hauteur tenue : au-dessus du relief en croisière, à plat en stationnaire */ const pl = plancher(E), bas = v > 14 ? pl : 0, y0 = E.y - A.bas; if (!E.tenue || E.tenue.r !== (v > 14)) E.tenue = { r: v > 14, d: Math.max(v > 14 ? 11 : -1e9, y0 - bas) }; vyc = borne((bas + E.tenue.d - y0) * (v > 14 ? 1.15 : .9), -7, A.montee * 1.25); }
      if (!E.pose || co > 0) { const p = v > 14 ? plancher(E, 2.4) - (E.y - A.bas) : -99; if (p > -5 && co < .05) vyc = Math.max(vyc, (p + 5) * 1.6); vyc = Math.max(vyc, -(1.15 + Math.max(0, h) * .42)); }
      const n = axe(E)[1]; pousse = E.pose && co <= .06 ? 0 : borne((G + (vyc - E.vy) * 2.6) / Math.max(.5, n), 0, G * 1.75); if (E.pose && co <= .06) { tangC = roulC = lacetC = 0; } E.coll = borne(pousse / (G * 1.75), 0, 1);
    } else {
      tangC = av * .44; roulC = lat * .85 + glis * .2; lacetC = -(glis * A.vire + (1 - lent) * G * Math.tan(E.roul) / Math.max(14, Math.abs(vf)) * .85); E.coll = borne(E.coll + co * dt * .42, 0, 1); pousse = E.coll * G * 1.75;
      /* petit cran autour de l'équilibre : tenir une hauteur reste possible au clavier */ if (Math.abs(co) < .06 && Math.abs(E.vy) < 2.5) pousse += borne(G / Math.max(.6, axe(E)[1]) - pousse, -.9, .9) * .85;
      /* descente à la verticale trop rapide : l'appareil s'enfonce dans son propre souffle */ if (v < 9 && E.vy < -6.5 && h > 4) pousse *= 1 - .32 * lisse(6.5, 11, -E.vy);
    }
    const r = lisse(.55, 1, E.regime); pousse *= r * (1 + .1 * (1 - lisse(1, 14, h))) * (E.casse ? .25 : 1);
    if (o.turb) { const t = o.t || 0; tangC += o.turb * .035 * (Math.sin(t * 1.7) + Math.sin(t * 2.9 + 1)); roulC += o.turb * .05 * (Math.sin(t * 1.3 + 2) + Math.sin(t * 2.3)); }
    /* Attitude : le fuselage suit avec un léger retard. */
    const k = A.vivacite; E.wt += (borne((tangC - E.tang) * k * 1.15, -.8, .8) - E.wt) * (1 - Math.exp(-dt * k * 2.6)); E.wr += (borne((roulC - E.roul) * k * 1.25, -1.5, 1.5) - E.wr) * (1 - Math.exp(-dt * k * 2.8)); E.wc += (lacetC * r - E.wc) * (1 - Math.exp(-dt * 3.2));
    if (E.pose) { const n = Relief.normale(E.x, E.z), t = Math.atan2(n[0] * F[0] + n[2] * F[1], n[1]), q = Math.atan2(n[0] * D[0] + n[2] * D[1], n[1]), e = 1 - Math.exp(-dt * 7); E.tang += (t - E.tang) * e; E.roul += (q - E.roul) * e; E.wt = E.wr = 0; E.wc *= Math.exp(-dt * 8); } else { E.tang += E.wt * dt; E.roul += E.wr * dt; } E.cap = ecart(E.cap + E.wc * dt, 0);
    /* Forces */
    const n = axe(E), q = .028 + .00052 * v, dl = .16 * (1 - lent) + .02; let fx = n[0] * pousse - ax * q - D[0] * vl * dl, fy = n[1] * pousse - G - E.vy * .12, fz = n[2] * pousse - az * q - D[1] * vl * dl;
    const vx0 = E.vx, vz0 = E.vz; E.facteur += (Math.hypot(fx, fy + G, fz) / G - E.facteur) * (1 - Math.exp(-dt * 6)); E.vx += fx * dt; E.vy += fy * dt; E.vz += fz * dt;
    if (E.pose) { if (pousse * n[1] > G * 1.012) E.pose = false; else { const f = Math.exp(-dt * 3.5); E.vx = vx0 * f; E.vz = vz0 * f; E.vy = 0; } }
    E.x += E.vx * dt; E.y += E.vy * dt; E.z += E.vz * dt; const B = Relief.BORD; if (Math.abs(E.x) > B || Math.abs(E.z) > B) { E.x = borne(E.x, -B, B); E.z = borne(E.z, -B, B); E.vx *= .96; E.vz *= .96; }
    /* Contact avec le sol. choc : violence de l'impact, à traduire en dégâts. */
    const s = Relief.sol(E.x, E.z) + A.bas; if (E.y < s) { const N = Relief.normale(E.x, E.z), vn = -(E.vx * N[0] + E.vy * N[1] + E.vz * N[2]), vt = vitesse(E); if (!E.pose) { E.choc = Math.max(.01, vn > 2.9 ? (vn - 2.9) * 13 : 0) + (vt > 7 ? (vt - 7) * 6 : 0) + (N[1] < .93 ? 25 * (1 - N[1]) * 10 : 0); if (N[1] > .82 && (vt < 12 && vn < 8 || E.choc < 60)) E.pose = true; else { E.vx += N[0] * vn * 1.4; E.vz += N[2] * vn * 1.4; E.vy = Math.max(2, E.vy + vn * 1.4); } } E.y = s; if (E.pose) E.vy = 0; } else if (E.pose) E.y = s;
    return E;
  }

  /* ---------- Pilote automatique : mêmes commandes que le joueur ----------
     but : { x, z, h (hauteur), v (vitesse max), cap, poser, orbite: { r, sens } } */
  function pilote(E, b) {
    const A = APPAREILS[E.type], c = { av: 0, lat: 0, glis: 0, coll: 0 }, F = avant(E), D = droite(E), h = hauteurSol(E); let dx = b.x - E.x, dz = b.z - E.z; const d = Math.hypot(dx, dz), v = vitesse(E);
    if (b.orbite) { const { r, sens } = b.orbite, a = Math.atan2(-dx, -dz), k = borne((d - r) / 60, -1, 1), t = a + sens * (Math.PI / 2 + k * .9), e = ecart(E.cap, t); c.lat = borne(e * 1.8, -1, 1) * .8; c.av = borne(b.v / A.vmax, 0, 1); c.coll = borne((Relief.sol(b.x, b.z) + b.h - (E.y - A.bas)) * .12, -.6, .8); if (plancher(E, 2.5) + 14 > E.y - A.bas) c.coll = 1; return c; }
    const loin = d > 45; if (loin) { const e = ecart(E.cap, Math.atan2(dx, dz)); c.lat = borne(e * 1.9, -1, 1); const vm = Math.min(b.v || 60, Math.sqrt(Math.max(0, d - 14) * 5.2)); c.av = Math.abs(e) > 1.2 ? .08 : borne(vm / A.vmax * (1 - .55 * Math.min(1, Math.abs(e))), 0, 1); c.av = Math.min(c.av, Math.max(.06, allure(E, 12) / A.vmax)); const y = v > 14 ? plancher(E, 4) : Relief.couvert(E.x, E.z), q = y + (b.h || 25) - (E.y - A.bas); c.coll = borne(q * .16, -.75, 1); if (E.pose) c.coll = 1; if (h < 8 && !E.pose) { c.av = Math.min(c.av, .1); c.coll = .8; } }
    else { const vx = borne(dx * .32, -7, 7), vz = borne(dz * .32, -7, 7); c.av = vx * F[0] + vz * F[1]; c.av = c.av > 0 ? c.av / A.vmax / Math.min(1, h < 6 ? .25 + .125 * h : 1) : c.av / 11; c.glis = borne((vx * D[0] + vz * D[1]) / A.glisse, -1, 1); if (b.cap !== undefined) c.lat = borne(ecart(E.cap, b.cap) * 1.6, -1, 1); if (b.poser) c.coll = E.pose ? -1 : d < 7 && v < 4 || h > 26 ? -.7 : h < 12 ? .3 : -.1; else c.coll = borne(((b.y !== undefined ? b.y : Relief.sol(b.x, b.z) + (b.h || 25)) - (E.y - A.bas)) * .2, -.8, 1); if (E.pose && !b.poser) c.coll = 1; }
    return c;
  }
  return { APPAREILS, G, etat, pas, pilote, avant, droite, axe, vitesse, hauteurSol, plancher, ecart };
})();
