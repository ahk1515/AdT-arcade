/* ===== CONDUITE : engins pilotés, colonnes, objets poussés ===== */
const Conduite = (() => {
  const { borne, lisse, vers, pasVers, ecart } = Outils;
  const FICHES = {
    ebg: { nom: 'EBG', chenilles: 1, vmax: 11, recul: 5, acc: 4.2, tourne: .95, L: 2.4, l: 1.33, large: 3.55, lame: 3.95, haut: 1.15, son: 1 },
    egame: { nom: 'EGAME', chenilles: 0, vmax: 9, recul: 7, acc: 5.2, tourne: 1.75, L: 1.7, l: 1.05, large: 3, lame: 3.2, haut: 1.5, son: .7 },
    sprat: { nom: 'SPRAT', chenilles: 0, vmax: 12, recul: 4, acc: 2.6, tourne: .5, L: 4.6, l: 1.24, large: 2.9, son: .8 },
    efa: { nom: 'EFA', chenilles: 0, vmax: 9, recul: 4, acc: 2.8, tourne: .6, L: 3.6, l: 1.45, large: 3.6, son: .75 },
    griffon: { nom: 'Griffon', chenilles: 0, vmax: 14, recul: 5, acc: 3.6, tourne: .72, L: 2.5, l: 1.1, large: 2.6, son: .6 },
  };
  /* Assiette d'un engin posé sur le sol : hauteur, tangage et roulis lissés. */
  function poser(e, sol, dt, neuf) {
    const s = Math.sin(e.cap), c = Math.cos(e.cap), { L, l } = e.f, h = (x, z) => sol(e.x + s * z + c * x, e.z + c * z - s * x), a = h(l, L), b = h(-l, L), d = h(l, -L), g = h(-l, -L), m = Math.max(h(0, 0), h(l, 0) * .5 + h(-l, 0) * .5), moy = (a + b + d + g) / 4;
    const y = Math.max(moy, m * .75 + moy * .25), t = Math.atan2((a + b - d - g) / 2, 2 * L), r = Math.atan2((a + d - b - g) / 2, 2 * l), k = neuf ? 1 : 1 - Math.exp(-dt * 11); e.y += (y - e.y) * k; e.tangage += (t - e.tangage) * k; e.roulis += (r - e.roulis) * k;
    e.g.position.set(e.x, e.y, e.z); e.g.rotation.set(-e.tangage + (e.plonge || 0), e.cap, e.roulis, 'YXZ');
  }
  function creer(type, g, x, z, cap) { return { type, f: FICHES[type], g, x, z, cap, y: 0, v: 0, tangage: 0, roulis: 0, d: 0, dg: 0, dd: 0, braque: 0, gaz: 0, regime: 0, lame: .6, mode: 2, charge: 0, plonge: 0, bloque: 0, frein: 0 }; }
  /* cmd : gaz de -1 à 1, dir de -1 (gauche) à 1 (droite). libre(x, z) dit si le passage est possible. */
  function avancer(e, cmd, dt, sol, libre) {
    const f = e.f, ch = 1 / (1 + e.charge * .55), gaz = e.arret ? 0 : cmd.gaz, but = gaz > 0 ? gaz * f.vmax * ch * (e.lent || 1) : gaz * f.recul; e.gaz = Math.abs(gaz);
    const frein = Math.sign(but) !== Math.sign(e.v) && e.v ? 3 : 1; e.v = pasVers(e.v, but - Math.sin(e.tangage) * 2.2 * (gaz ? 1 : 0), dt * f.acc * (gaz ? frein : 1.7)); if (!gaz && Math.abs(e.v) < .05) e.v = 0;
    const dir = e.arret ? 0 : cmd.dir; e.braque = vers(e.braque, dir, 7, dt); const w = f.chenilles ? -e.braque * f.tourne * (1 - Math.abs(e.v) / f.vmax * .35) * (Math.abs(e.v) > .3 || Math.abs(dir) > .1 ? 1 : 0) * (gaz < 0 && e.v < 0 ? -1 : 1) : -e.braque * f.tourne * borne(e.v / 4.2, -1, 1);
    let cap = e.cap + w * dt; const s = Math.sin(cap), c = Math.cos(cap), nx = e.x + s * e.v * dt, nz = e.z + c * e.v * dt; e.bloque = 0;
    if (libre && !libre(nx, nz, cap, e.v)) { /* on glisse le long de l'obstacle plutôt que de rester collé */ const G = [[nx, nz, e.cap], [e.x, nz, cap], [nx, e.z, cap], [e.x, nz, e.cap], [nx, e.z, e.cap]].find(q => libre(...q)); if (G && Math.abs(e.v) > .2) { [e.x, e.z, e.cap] = G; e.v *= 1 - Math.min(1, dt * 3); } else { e.bloque = 1; e.v *= -.12; if (libre(e.x, e.z, cap, 0)) e.cap = cap; } } else { e.x = nx; e.z = nz; e.cap = cap; }
    e.d += e.v * dt; e.dg += (e.v + w * f.l) * dt; e.dd += (e.v - w * f.l) * dt; e.regime = vers(e.regime, borne(Math.abs(e.v) / f.vmax * .6 + e.gaz * .4 + e.charge * .1, 0, 1), 3, dt); poser(e, sol, dt);
  }
  /* Position d'un point du repère de l'engin dans le monde. */
  const point = (e, x, z) => ({ x: e.x + Math.sin(e.cap) * z + Math.cos(e.cap) * x, z: e.z + Math.cos(e.cap) * z - Math.sin(e.cap) * x });
  const dansEngin = (e, x, z) => { const dx = x - e.x, dz = z - e.z, s = Math.sin(e.cap), c = Math.cos(e.cap); return { x: dx * c - dz * s, z: dx * s + dz * c }; };

  /* ---------- Colonne : véhicules qui se suivent sur un itinéraire ---------- */
  function itineraire(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const n = pts.length, long = L[n - 1]; return { long, pts, en(s) { s = borne(s, -80, long + 200); let i = 0; if (s >= long) i = n - 2; else if (s > 0) { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; L[m] <= s ? a = m : b = m; } i = a; } const t = (s - L[i]) / (L[i + 1] - L[i]), [a, b] = pts[i], [c, d] = pts[i + 1]; return { x: a + (c - a) * t, z: b + (d - b) * t, cap: Math.atan2(c - a, d - b) }; } }; }
  function colonne(scene, chemin, liste, s0, ecartV = 13) {
    let s = s0; const V = liste.map((g, i) => { scene.add(g); const f = { L: Math.min(2.6, (g.userData.long || 3.5) * .72), l: 1.1 }; return { g, f, s: s0 - i * ecartV, v: 0, x: 0, y: 0, z: 0, cap: 0, tangage: 0, roulis: 0, d: 0, i }; });
    const K = { V, vit: 0, chemin, v: 0, limite: 1e9, place(q, sol) { V.forEach((c, i) => { c.s = q - i * ecartV; c.v = 0; const p = chemin.en(c.s); c.x = p.x; c.z = p.z; c.cap = p.cap; poser(c, sol, 0, 1); }); },
      /* Chaque véhicule garde sa distance avec celui qui le précède et s'arrête à la limite. */
      pas(dt, sol, vmax) { let av = 1e9; for (const c of V) { const but = Math.min(vmax, Math.sqrt(Math.max(0, 2 * 1.6 * (K.limite - c.s))), Math.max(0, (av - ecartV * .8 - c.s) * 1.1)); c.v = pasVers(c.v, but, dt * (but < c.v ? 5 : 1.8)); const ds = c.v * dt; c.s += ds; c.d += ds; av = c.s; const p = chemin.en(c.s), q = chemin.en(c.s + 2.4); c.x = p.x; c.z = p.z; c.cap += ecart(Math.atan2(q.x - p.x, q.z - p.z) || p.cap, c.cap) * (1 - Math.exp(-dt * 6)); poser(c, sol, dt); c.g.userData.maj?.({ d: c.d, dg: c.d, dd: c.d }); } K.v = V[0].v; },
      get tete() { return V[0].s; }, get queue() { return V[V.length - 1].s; }, liberer() { V.forEach(c => scene.remove(c.g)); } }; return K;
  }

  /* ---------- Objets poussés ---------- */
  function pousserObjets(e, O, dt, sol, libre) {
    let masse = 0, choc = null; const f = e.f, W = f.large / 2, front = e.type === 'ebg' ? 4.15 : 3.4, bas = e.lame < .5;
    for (const o of O) {
      if (o.tenu || o.pris) continue; const p = dansEngin(e, o.x, o.z); if (Math.abs(p.x) > W + o.r + 1 || p.z > front + o.r + 1 || p.z < -4.6 - o.r) continue; let dx = 0, dz = 0;
      const px = W + o.r * .75 - Math.abs(p.x), av = front + o.r * .8 - p.z, ar = p.z + 3.6 + o.r * .8; if (px <= 0 || av <= 0 || ar <= 0) continue;
      if (av < px + 1.1 && p.z > 1) { if (!bas && o.h > .35 && e.v > 0) { choc = o; } dz = av; dx = p.x / W * Math.max(0, e.v) * dt * .55; } else if (ar < px && e.v < 0) dz = -ar; else dx = Math.sign(p.x) * Math.min(px, 3 * dt);
      const s = Math.sin(e.cap), c = Math.cos(e.cap); o.x += s * dz + c * dx; o.z += c * dz - s * dx; masse += o.masse; o.bouge = .4; if (o.genre === 'tronc') { const cible = e.cap + (Math.abs(p.x) > 1.2 ? Math.sign(p.x) * .5 : 0); o.a += Math.sin((cible - o.a) * 2) / 2 * Math.min(1, Math.abs(e.v) * dt * .5); } else o.a += p.x * e.v * dt * .12;
    }
    for (let t = 0; t < 2; t++) for (let i = 0; i < O.length; i++) for (let j = i + 1; j < O.length; j++) { const a = O[i], b = O[j]; if (a.tenu || b.tenu || !a.bouge && !b.bouge) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01, m = (a.r + b.r) * .78 - d; if (m > 0) { const k = m / d * .5; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; a.bouge = b.bouge = .3; if (a.bouge) masse += b.masse * .3; } }
    for (const o of O) if (o.bouge > 0) { o.bouge -= dt; if (!o.tenu) { o.g.position.set(o.x, sol(o.x, o.z) + (o.dy || 0), o.z); o.g.rotation.set(0, o.a, 0); } }
    return { masse, choc };
  }
  return { creer, avancer, poser, point, dansEngin, itineraire, colonne, pousserObjets, FICHES };
})();
