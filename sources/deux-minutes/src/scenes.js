/* ===== SCÈNES : ce que l'on voit de chaque niveau, ondes et explosions ===== */
const Scenes = (() => {
  const T = THREE, { borne, lisse, vers, ecart } = Outils, al = (a, b) => a + Math.random() * (b - a);

  /* ---------- Ondes : cercles qui s'élargissent autour de ce qui émet ---------- */
  function ondes(G, R, n = 10) { const L = Array.from({ length: n }, () => { const m = Materiels.cercle(56, '#ffae5c', 0); G.add(m); return { m, t: 1, d: 1 }; }); let k = 0; return { lancer(x, z, r = 60, d = 1.8, c = '#ffae5c') { const o = L[k = (k + 1) % n]; Object.assign(o, { x, z, r, d, t: 0 }); o.m.teinte(c); }, pas(dt, on) { for (const o of L) { if (o.t >= 1 || !on) { o.m.visible = false; o.t = on ? o.t : 1; continue; } o.t += dt / o.d; const q = 3 + (o.r - 3) * Math.sqrt(Math.min(1, o.t)); o.m.poser(R, o.x, o.z, q, .5 + q * .035, .5); o.m.material.opacity = .6 * (1 - o.t); } } }; }

  /* ---------- Tir d'artillerie : une salve sur le cercle ---------- */
  function salves(G, R, fx, son, ecoute) {
    const F = [], traces = [], eclairs = [];
    function coup(x, z, gros = 1) {
      const y = R.sol(x, z), j = fx.jet; j({ x, y: y + 1.6, z, vie: .22, t0: 4, t1: 15 * gros, a: 1, dur: 0, c: '#fff1c4' }); j({ x, y: y + 1.4, z, vie: .42, t0: 3, t1: 11 * gros, a: 1, c: '#ff9a3a' });
      for (let i = 0; i < 16; i++) { const a = al(0, 6.28), v = al(2, 11); j({ x, y: y + .3, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: al(9, 21), g: 14, f: .5, vie: al(.9, 1.9), t0: al(.15, .45), a: 1, dur: 1, c: Math.random() < .5 ? '#3b2a1a' : '#54402a' }); }
      for (let i = 0; i < 9; i++) j({ x: x + al(-1, 1), y: y + al(.5, 2), z: z + al(-1, 1), vx: al(-1.5, 1.5), vz: al(-1.5, 1.5), vy: al(5, 15), g: 3, f: 1.3, vie: al(1.6, 3.2), t0: 1.6, t1: al(5, 9) * gros, a: .62, c: i % 3 ? '#4a3d2e' : '#2b2721' });
      for (let i = 0; i < 6; i++) { const a = al(0, 6.28); j({ x, y: y + .6, z, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, vy: al(.2, 1), f: 1.9, vie: al(1.4, 2.6), t0: 1.5, t1: al(5, 8), a: .4, c: '#a08c6c' }); }
      const t = Materiels.trace(R, x, z, 4.2 * gros); G.add(t); traces.push(t); const d = ecoute(x, z); son.explosion(borne(1.15 - d / 260, .12, 1)); return borne(3.4 - d / 45, .15, 3.4);
    }
    return { F, traces, lancer(x, z, but) { F.push({ t: 0, x, z, n: 0, but }); }, coup, pas(dt) { let s = 0; for (const f of F) { f.t += dt; while (f.n < 8 && f.t > f.n * .17) { const der = f.but && f.n === 2, a = f.n * 2.4, r = 5 + f.n * 3.1; s = Math.max(s, coup(der ? f.but.x : f.x + Math.sin(a) * r, der ? f.but.z : f.z + Math.cos(a) * r, der ? 1.35 : 1)); f.n++; } } while (F.length && F[0].n >= 8) F.shift(); return s; }, effacer() { traces.forEach(t => { G.remove(t); t.geometry.dispose(); }); traces.length = 0; } };
  }

  /* ---------- Niveau 1 : le Griffon et les camions ---------- */
  function radio(J) {
    const N = J.N, [x, z, cap] = N.depart, g = Engins.griffon(); Engins.piece(g, [Engins.cyl(.012, .022, 3.4, 'y', .85, 4.1, -2.5, 6), Engins.cyl(.012, .022, 2.6, 'y', -.85, 3.7, -2.5, 6)], Engins.noir); J.G.add(g); J.e = Conduite.creer('griffon', g, x, z, cap); Conduite.poser(J.e, J.R.sol, 0, 1);
    const pts = []; for (let q = 120; q <= 620; q += 3) pts.push([J.R.route(q) - 1.7, q]); const ch = Conduite.itineraire(pts), s0 = N.camions - 120, C = ['bache', 'croix', 'bache', 'bache'].map((t, i) => { const c = Conduite.colonne(J.G, ch, [Engins.camion(t)]); c.place(s0 - i * 12, J.R.sol); c.limite = s0 - i * 12; return c; });
    for (const [a, b, r] of [[6, 236, 2.6], [8, 238, 3.4], [-7, 232, .6], [-9, 246, 1.2]]) { const h = Engins.civil(); h.position.set(a + J.R.route(b), J.R.sol(a + J.R.route(b), b), b); h.rotation.y = r; J.G.add(h); }
    let tO = 0; return {
      partir(i) { C[i].limite = 1e9; },
      maj(dt, P) { for (const c of C) { const v = c.V[0]; const d = Math.hypot(v.x - J.e.x, v.z - J.e.z), dev = (J.e.x - v.x) * Math.sin(v.cap) + (J.e.z - v.z) * Math.cos(v.cap); const l = c.limite; if (d < 13 && dev > 0) c.limite = c.tete; c.pas(dt, J.R.sol, 13); c.limite = l; } if (P?.parle) { Son.parole(dt); if ((tO -= dt) < 0) { tO = .42; J.ondes.lancer(J.e.x, J.e.z, 70, 1.9); } } },
    };
  }

  /* ---------- Niveau 2 : le poste de commandement ---------- */
  function poste(J) {
    const camp = new T.Group(); J.G.add(camp); const P2 = Math.PI / 2, tentes = [], pose = (g, x, z, a = 0) => { g.position.set(x, 0, z); g.rotation.y = a; camp.add(g); return g; };
    const tA = pose(Engins.tente(10), -5, 0, .1), tB = pose(Engins.tente(7), 5.5, -7.5, P2 + .1); tentes.push(tA, tB); for (const [t, l] of [[tA, 10], [tB, 7]]) for (const s of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(1.35, 1.75), Materiels.lampe); m.position.set(0, .9, s * (l / 2 + .05)); if (s < 0) m.rotation.y = Math.PI; t.add(m); }
    const vehicules = [pose(Engins.griffon(), 11, 4, 2.6), pose(Engins.camion(), 13, -4, -.4), pose(Engins.camion(), -14, 9, .9)], mat = pose(Materiels.mat(9.5), 2.6, 5), par = pose(Materiels.parabole(), -1, 9.5, .5), gen = pose(Materiels.generateur(), -13, -5, .5);
    const gens = [[1, 1.5, .4, 1], [2.2, 2.4, 3.6], [-9.5, 6, 2], [8, 0, -1, 1], [-1.5, -6.5, 1.2], [5.6, 7.6, 2.8], [-9, -8.5, .3]].map(([x, z, a, r], i) => pose(Engins.soldat(i % 3 ? 'fusil' : 'jumelles', r), x, z, a)), tels = gens.map(s => { const m = new T.Mesh(new T.PlaneGeometry(.34, .5), Materiels.ecran); m.position.set(0, 2.35, 0); s.add(m); return m; });
    const moto = Materiels.moto(); J.G.add(moto); J.e = null; const SRC = { radio: [mat, 80, '#ffae5c', 1.0], sat: [par, 80, '#ff8a5c', 1.15], groupe: [gen, 26, '#ffd27a', 1.5], tel: [gens[0], 34, '#8fd0ff', 1.3] }, tO = { radio: 0, sat: .3, groupe: .6, tel: .8 }; let place = -1, deploie = 1, m = { t: 0, x: 0, z: 0, cap: 0 }, fum = 0;
    const p3 = new T.Vector3(); return {
      camp, SRC, abriter(on) { gens.forEach(g => { g.userData.cache = on; g.visible = !on; }); moto.userData.cache = on; }, position(k) { return SRC[k][0].getWorldPosition(p3); },
      maj(dt, P) {
        const s = P ? P.site : 0; if (s !== place) { place = s; const c = J.N.sites[s]; camp.position.set(c.x, J.R.sol(c.x, c.z), c.z); camp.rotation.y = s * 1.3; camp.updateMatrixWorld(true); }
        const but = !P || P.etat === 'pret' ? 1 : P.etat === 'demonte' ? 1 - P.p / Regles.POSTE.demonte : P.etat === 'monte' ? P.p / Regles.POSTE.monte : 0; deploie = but; tentes.forEach((t, i) => { const k = lisse(.1 + i * .2, .7 + i * .25, but); t.scale.set(1, Math.max(.05, k), 1); t.visible = k > .02; }); mat.scale.y = Math.max(.1, lisse(0, .6, but)); par.scale.setScalar(Math.max(.05, lisse(.1, .5, but))); gens.forEach((g, i) => { g.visible = !g.userData.cache && but > .1 + i * .06; });
        const on = P ? P.src : { tel: 1, groupe: 1, radio: 1, sat: 1 }, pret = !P || P.etat === 'pret'; tels.forEach(q => { q.visible = !!on.tel; q.quaternion.copy(q.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(J.cam.quaternion); }); for (const t of tentes) t.children.forEach(q => { if (q.material === Materiels.lampe) q.visible = !!on.groupe && pret; });
        if (pret) for (const k in SRC) { if (!on[k]) continue; if ((tO[k] -= dt) < 0) { const [o, r, c, d] = SRC[k]; tO[k] = d; o.getWorldPosition(p3); J.ondes.lancer(p3.x, p3.z, r, 2.1, c); } } if (on.groupe && pret && (fum -= dt) < 0) { fum = .16; gen.localToWorld(p3.set(.4, 2.3, -.8)); J.fx.jet({ x: p3.x, y: p3.y, z: p3.z, vx: .5, vy: 1.4, vz: .2, f: .5, vie: 1.8, t0: .25, t1: 1.5, a: .3, c: '#6b675e' }); } if (P?.envoi) Son.parole(dt);
        /* la moto part vers la route et revient */
        const tour = P && P.moto > 0 ? 1 - P.moto / Regles.POSTE.moto : 0; const c = J.N.sites[s], a0 = s % 2 ? P2 : -P2, D = 95 * Math.sin(Math.min(1, tour) * Math.PI), dir = tour < .5 ? 1 : -1, x = c.x + Math.sin(a0) * (15 + D), z = c.z + Math.cos(a0) * (15 + D) + Math.sin(D * .07) * 5; moto.visible = but > .5 && !moto.userData.cache; moto.position.set(x, J.R.sol(x, z), z); moto.rotation.y = a0 + (tour ? dir < 0 ? Math.PI : 0 : .6); if (tour && Math.random() < dt * 22) J.fx.jet({ x, y: moto.position.y + .2, z, vy: .6, f: 1, vie: 1.4, t0: .4, t1: 2, a: .25, c: '#cdb58a' });
      },
    };
  }

  /* ---------- Niveau 3 : le CAESAR ---------- */
  function canon(J) {
    const N = J.N, [x, z, cap] = N.depart, g = Materiels.caesar(); J.G.add(g); const e = J.e = Conduite.creer('caesar', g, x, z, cap); Conduite.poser(e, J.R.sol, 0, 1); const et = g.userData.et, dr = Materiels.drone(); dr.visible = false; J.G.add(dr); const vue = Materiels.cercle(56, '#ff6a4a', .8), cone = Materiels.faisceau(); J.G.add(vue, cone); cone.visible = false; const sites = N.sites.map(s => { const m = Materiels.cercle(64, '#ff8a2a', .8); J.G.add(m); return m; }), p3 = new T.Vector3(), lueurs = []; let v = 0;
    return {
      drone: dr, tirer() { et.recul = 1.05; v = 0; g.userData.bouche.getWorldPosition(p3); const d = new T.Vector3(0, 0, 1).applyQuaternion(g.userData.bouche.getWorldQuaternion(new T.Quaternion())), j = J.fx.jet; j({ x: p3.x, y: p3.y, z: p3.z, vie: .16, t0: 3, t1: 9, a: 1, c: '#fff0bf' }); for (let i = -2; i < 4; i++) j({ x: p3.x + d.x * i * .7, y: p3.y + d.y * i * .7, z: p3.z + d.z * i * .7, vx: d.x * 12, vy: d.y * 12, vz: d.z * 12, f: 5, vie: .3, t0: 1.4, t1: 3.6, a: .95, c: '#ff9b3d' }); for (let i = 0; i < 14; i++) j({ x: p3.x, y: p3.y, z: p3.z, vx: d.x * al(3, 18) + al(-2, 2), vy: d.y * al(3, 14) + al(-1, 1), vz: d.z * al(3, 18) + al(-2, 2), f: 2.2, vie: al(1.2, 2.6), t0: 1, t1: al(3.5, 6.5), a: .5, c: '#b9b3a4' }); for (let i = 0; i < 14; i++) { const a = al(0, 6.28); j({ x: e.x + Math.sin(a) * 3, y: e.y + .4, z: e.z + Math.cos(a) * 3, vx: Math.sin(a) * 7, vz: Math.cos(a) * 7, vy: .5, f: 1.8, vie: al(1, 2), t0: 1, t1: al(3, 5), a: .34, c: '#cdb58a' }); } lueurs.push(1.6); },
      maj(dt, P) {
        const E = P?.etat || 'route', but = E === 'route' ? 0 : E === 'installe' ? lisse(.25, 1, P.p / Regles.CANON.installe) : E === 'replie' ? 1 - lisse(.0, .8, P.p / Regles.CANON.replie) : 1; et.leve = but; et.beche = E === 'route' ? 0 : E === 'installe' ? lisse(0, .45, P.p / Regles.CANON.installe) : E === 'replie' ? 1 - lisse(.4, 1, P.p / Regles.CANON.replie) : 1; if (et.recul > 0) { v = Math.min(1.1, v + dt * 1.4); et.recul = Math.max(0, et.recul - v * dt * 1.6); } if (E === 'installe' || E === 'replie') Son.verin();
        for (let i = lueurs.length - 1; i >= 0; i--) if ((lueurs[i] -= dt) < 0) { lueurs.splice(i, 1); const X = e.x + Math.sin(e.cap) * 460 + al(-60, 60), Z = e.z + Math.cos(e.cap) * 460, Y = J.R.sol(X, Z) + 6; J.fx.jet({ x: X, y: Y, z: Z, vie: .3, t0: 14, t1: 34, a: 1, c: '#ffcf8a' }); for (let k = 0; k < 5; k++) J.fx.jet({ x: X + al(-8, 8), y: Y, z: Z, vy: al(3, 8), f: .5, vie: 4, t0: 9, t1: 26, a: .5, c: '#5a5348' }); Son.explosion(.14); }
        sites.forEach((m, i) => { const s = P?.S[i]; m.visible = !s || !s.utilise && E === 'route' && P.reste > 0; if (m.visible) { m.poser(J.R, N.sites[i].x, N.sites[i].z, 10 + Math.sin(J.temps * 2.4) * .5, .7, .35); } });
        const d = P?.drone; dr.visible = !!d?.la; vue.visible = cone.visible = dr.visible; if (d?.la) { const y = J.R.sol(d.x, d.z), h = 26; dr.position.set(d.x, y + h + Math.sin(J.temps * 1.7) * .5, d.z); dr.rotation.set(0, d.cap, 0); const c = d.suit ? '#ff3a1c' : '#ffb04a'; vue.teinte(c); cone.material.color.set(c); vue.poser(J.R, d.x, d.z, Regles.CANON.vueDrone, .8, .5); cone.visible = Math.hypot(J.cam.position.x - d.x, J.cam.position.z - d.z) > 27; cone.position.copy(dr.position); cone.scale.set(Regles.CANON.vueDrone, h, Regles.CANON.vueDrone); Son.drone(borne(.16 - Math.hypot(d.x - e.x, d.z - e.z) / 700, 0, .13)); } else Son.drone(0);
      },
    };
  }
  return { ondes, salves, monter: (n, J) => [radio, poste, canon][n](J) };
})();
