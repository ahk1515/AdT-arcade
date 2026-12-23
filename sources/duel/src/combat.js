/* ===== COMBAT =====
   Toute la partie se joue ici, sans affichage : chars, tourelles, obus, blindage, avaries, zone.
   Chaque char reçoit une commande { dir, gaz, frein, vise:[x,y,z], tir, fumee } : peu importe qu'elle vienne
   du joueur, de l'ordinateur ou, plus tard, d'un ami en ligne. */
const Combat = (() => {
  const { borne, lisse } = Relief, { CG } = Physique;
  const REGLES = { duree: 300, zone: 40, vObus: 620, portee: 520, vue: 300, chenille: 6, moteur: 9, blocage: 8, fumee: 11, rayonFumee: 9, hasard: .1, ricochet: 1.2, ecrasement: .42 };
  const ecart = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const NOMS_ZONES = { avant: 'avant', bas: 'bas de caisse', flanc: 'flanc', arriere: 'arrière', tAvant: 'tourelle', tFlanc: 'flanc de tourelle', tArriere: 'arrière de tourelle', toit: 'toit', chenille: 'chenille' };

  function creer({ arene, participants, graine = 1, chacun = false }) {
    const alea = Arene.suite(graine * 7919 + 3), A = arene, X = { t: 0, reste: REGLES.duree, chars: [], obus: [], fumees: [], evts: [], fin: null, zone: { equipe: -1, k: 0, dispute: false }, arene, chacun };
    const dire = (nom, o) => X.evts.push({ nom, ...o });

    const vivants = () => X.chars.filter(c => c.vivant), ennemis = c => X.chars.filter(o => o.vivant && o.equipe !== c.equipe);

    /* ---------- Repères ---------- */
    const versMonde = (E, x, y, z, o) => { const h = y - CG, a = E.gauche, b = E.haut, c = E.avant; o[0] = E.p[0] + a[0] * x + b[0] * h + c[0] * z; o[1] = E.p[1] + a[1] * x + b[1] * h + c[1] * z; o[2] = E.p[2] + a[2] * x + b[2] * h + c[2] * z; return o; };
    const point = (c, x, y, z) => versMonde(c.E, x, y, z, [0, 0, 0]);

    /* ---------- Tourelle stabilisée ---------- */
    function canon(c, dt) {
      const { D, E } = c, [ax, ay, az] = D.axe, [bx, by, bz] = D.tourillon; let sl = Math.sin(c.lw), cl = Math.cos(c.lw); versMonde(E, ax + bx * cl + bz * sl, ay + by, az - bx * sl + bz * cl, c.tour);
      if (dt && c.cmd.vise) {
        const v = c.cmd.vise, dx = v[0] - c.tour[0], dy = v[1] - c.tour[1], dz = v[2] - c.tour[2], w = Math.atan2(dx, dz), h = Math.atan2(dy, Math.hypot(dx, dz)), k = D.tourelle * (c.blocage > 0 ? .22 : 1), e = ecart(w, c.w); c.w += borne(e, -k * dt, k * dt); c.h += borne(h - c.h, -.55 * dt, .55 * dt); c.tw = Math.abs(e);
      }
      /* Débattement : le canon ne descend pas au-dessous de sa limite par rapport à la caisse. */
      const ch = Math.cos(c.h), d = [Math.sin(c.w) * ch, Math.sin(c.h), Math.cos(c.w) * ch], s = q => d[0] * q[0] + d[1] * q[1] + d[2] * q[2], lx = s(E.gauche), ly = borne(s(E.haut), -1, 1), lz = s(E.avant); c.lw = Math.atan2(lx, lz); c.lh = borne(Math.asin(ly), D.site[0], D.site[1]); c.bute = Math.abs(c.lh - Math.asin(ly)) > .004;
      const q = Math.cos(c.lh), X1 = Math.sin(c.lw) * q, Y1 = Math.sin(c.lh), Z1 = Math.cos(c.lw) * q; for (let i = 0; i < 3; i++) c.dir[i] = E.gauche[i] * X1 + E.haut[i] * Y1 + E.avant[i] * Z1;
      c.w = Math.atan2(c.dir[0], c.dir[2]); c.h = Math.asin(borne(c.dir[1], -1, 1)); sl = Math.sin(c.lw); cl = Math.cos(c.lw); versMonde(E, ax + bx * cl + bz * sl, ay + by, az - bx * sl + bz * cl, c.tour); for (let i = 0; i < 3; i++) c.bouche[i] = c.tour[i] + c.dir[i] * D.bouche;
    }

    /* ---------- Obus contre char ---------- */
    const I = { t: 0, zone: '', angle: 0, x: 0, y: 0, z: 0 };
    function boite(o, d, lo, hi) { let a = -1e9, b = 1e9, f = 0; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return null; continue; } let p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i], s = -1; if (p > q) { [p, q] = [q, p]; s = 1; } if (p > a) { a = p; f = (i + 1) * s; } if (q < b) b = q; if (a > b) return null; } return b < 0 ? null : { t: Math.max(0, a), f }; }
    /* Où ce trajet frappe-t-il le char ? Zone de blindage et angle d'arrivée. */
    function impact(c, o, d, max) {
      const E = c.E, r = [o[0] - E.p[0], o[1] - E.p[1], o[2] - E.p[2]], m = r[0] * d[0] + r[1] * d[1] + r[2] * d[2]; if (r[0] * r[0] + r[1] * r[1] + r[2] * r[2] - m * m > 26 || -m > max + 6 || m > 6) return null;
      const L = v => [v[0] * E.gauche[0] + v[1] * E.gauche[1] + v[2] * E.gauche[2], v[0] * E.haut[0] + v[1] * E.haut[1] + v[2] * E.haut[2], v[0] * E.avant[0] + v[1] * E.avant[1] + v[2] * E.avant[2]], ol = L(r), dl = L(d); ol[1] += CG;
      const [cl, cy, cz] = c.D.caisse, a = boite(ol, dl, [-cl, .32, -cz], [cl, cy, cz]), [tl, th, tz0, tz1] = c.D.tour, [ax, ay, az] = c.D.axe, s = Math.sin(c.lw), k = Math.cos(c.lw), ux = ol[0] - ax, uz = ol[2] - az, ot = [ux * k - uz * s, ol[1] - ay, ux * s + uz * k], dt = [dl[0] * k - dl[2] * s, dl[1], dl[0] * s + dl[2] * k], b = boite(ot, dt, [-tl, 0, tz0], [tl, th, tz1]); let h = null, z = '', n = 0;
      if (a && a.t <= max) { h = a; const y = ol[1] + dl[1] * a.t; n = Math.abs(dl[Math.abs(a.f) - 1]); z = a.f === 3 ? (y < .92 ? 'bas' : 'avant') : a.f === -3 ? 'arriere' : Math.abs(a.f) === 1 ? (y < .88 ? 'chenille' : 'flanc') : 'toit'; if (a.f === 0) return null; }
      if (b && b.t <= max && (!h || b.t < h.t)) { h = b; if (b.f === 0) return null; n = Math.abs(dt[Math.abs(b.f) - 1]); z = b.f === 3 ? 'tAvant' : b.f === -3 ? 'tArriere' : Math.abs(b.f) === 1 ? 'tFlanc' : 'toit'; }
      if (!h) return null; I.t = h.t; I.zone = z; I.angle = Math.acos(borne(n, 0, 1)); I.x = o[0] + d[0] * h.t; I.y = o[1] + d[1] * h.t; I.z = o[2] + d[2] * h.t; return I;
    }
    /* Épaisseur traversée : plus l'obus arrive de biais, plus il y a d'acier. */
    function epaisseur(c, i) { const e = c.D.blindage[i.zone === 'chenille' ? 'flanc' : i.zone], toit = i.zone === 'toit'; return i.angle > REGLES.ricochet ? 1e4 : e / Math.max(.34, Math.cos(toit ? Math.min(i.angle, 1.1) : i.angle)); }
    /* Chance de percer, de 0 à 1 : sert au réticule et aux équipages de l'ordinateur. */
    const chance = (tireur, c, i) => { const r = epaisseur(c, i) / tireur.D.perfo; return borne((1 + REGLES.hasard - r) / (2 * REGLES.hasard), 0, 1); };

    function tirer(c) {
      if (!c.vivant || c.recharge > 0 || X.fin) return false; c.recharge = c.D.recharge * c.facteurRecharge; c.recul = 1; c.stats.tirs++;
      const r = c.dispersion * Math.sqrt(alea()) * .01, a = alea() * 6.2832, d = c.dir, k = Math.hypot(d[0], d[2]) || 1, u = [d[2] / k, 0, -d[0] / k], v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]], q = [0, 1, 2].map(i => d[i] + (u[i] * Math.cos(a) + v[i] * Math.sin(a)) * r), l = Math.hypot(...q);
      const o = { de: c, p: [...c.tour], d: q.map(x => x / l), parcouru: 0, id: X.tirs = (X.tirs || 0) + 1 }; X.obus.push(o); c.dispersion = Math.min(c.D.precision * 5, c.dispersion + c.D.precision * 3.2); c.tire = X.t;
      const E = c.E; for (let i = 0; i < 3; i++) E.v[i] -= d[i] * .28; const f = d[0] * E.avant[0] + d[2] * E.avant[2], g = d[0] * E.gauche[0] + d[2] * E.gauche[2]; for (let i = 0; i < 3; i++) E.w[i] -= E.gauche[i] * .16 * f - E.avant[i] * .2 * g; dire('tir', { char: c, obus: o }); return true;
    }
    function frapper(o, c, i) {
      const de = o.de, zone = i.zone, perce = de.D.perfo * (1 + (alea() * 2 - 1) * REGLES.hasard) > epaisseur(c, i), ricochet = i.angle > REGLES.ricochet; let deg = 0; const avaries = []; de.stats.touches++; c.agresseur = de; c.agresse = X.t;
      if (perce) {
        deg = de.D.degats * (.88 + alea() * .24) * (zone === 'arriere' || zone === 'tArriere' ? 1.25 : zone === 'chenille' ? .45 : 1); de.stats.perces++;
        if (zone === 'chenille') { c.chenille = REGLES.chenille; avaries.push('chenille'); } else if ((zone === 'arriere' && alea() < .7) || (zone === 'flanc' && alea() < .22)) { c.moteur = REGLES.moteur; avaries.push('moteur'); } else if (zone[0] === 't' && alea() < .35) { c.blocage = REGLES.blocage; avaries.push('tourelle'); }
      } else { c.stats.bloques++; if (zone === 'chenille') { c.chenille = REGLES.chenille * .6; avaries.push('chenille'); } }
      deg = Math.min(c.pv, Math.round(deg)); c.pv -= deg; de.stats.degats += deg; c.stats.recus += deg; const detruit = c.pv <= 0;
      dire('touche', { de, char: c, zone, nomZone: NOMS_ZONES[zone], perce, ricochet, degats: deg, avaries, detruit, x: i.x, y: i.y, z: i.z, d: o.d }); if (detruit) detruire(c, de);
    }
    function detruire(c, de) { c.pv = 0; c.vivant = false; c.surZone = false; if (de) de.stats.detruits++; c.cmd = { dir: 0, gaz: 0, frein: 1, vise: null }; c.mort = X.t; dire('detruit', { char: c, de }); }
    function obus(dt) {
      for (let n = X.obus.length - 1; n >= 0; n--) {
        const o = X.obus[n], L = REGLES.vObus * dt; let t = L, cible = null, z = null; const r = A.rayon(o.p[0], o.p[1], o.p[2], o.d[0], o.d[1], o.d[2], L, 1.2), solide = r && { ...r }; if (solide) t = solide.t;
        for (const c of X.chars) { if (c === o.de) continue; const i = impact(c, o.p, o.d, t); if (i && i.t <= t) { t = i.t; cible = c; z = { ...i }; } }
        if (cible) { if (cible.vivant) frapper(o, cible, z); else dire('sol', { x: z.x, y: z.y, z: z.z, genre: 'epave', d: o.d }); X.obus.splice(n, 1); continue; }
        if (solide) { const s = solide.s; if (s?.genre === 'muret') { s.casse = 1; dire('casse', { s }); } dire('sol', { x: o.p[0] + o.d[0] * t, y: o.p[1] + o.d[1] * t, z: o.p[2] + o.d[2] * t, genre: solide.genre, de: o.de, d: o.d }); X.obus.splice(n, 1); continue; }
        for (let i = 0; i < 3; i++) o.p[i] += o.d[i] * L; o.parcouru += L; if (o.parcouru > REGLES.portee) X.obus.splice(n, 1);
      }
    }
    /* Point visé par le canon, tel quel : pour le réticule et pour vérifier un tir. */
    function pointer(c, max = REGLES.portee) {
      const r = A.rayon(...c.tour, ...c.dir, max, 1.5); let t = r ? r.t : max, genre = r ? r.genre : 'vide', char = null, ch = 0, zone = ''; for (const o of X.chars) { if (o === c) continue; const i = impact(o, c.tour, c.dir, t); if (i && i.t < t) { t = i.t; char = o; genre = o.vivant ? 'char' : 'epave'; ch = chance(c, o, i); zone = i.zone; } }
      return { t, genre, char, chance: ch, zone, x: c.tour[0] + c.dir[0] * t, y: c.tour[1] + c.dir[1] * t, z: c.tour[2] + c.dir[2] * t };
    }

    /* ---------- Conduite et chocs ---------- */
    function conduire(c, dt) {
      const { D, E } = c, m = c.cmd, v = E.vit; let gaz = borne(m.gaz || 0, -1, 1), dir = borne(m.dir || 0, -1, 1), frein = m.frein || 0; const mot = c.moteur > 0 ? .5 : 1, max = D.vmax * mot, ar = D.recul * mot;
      if (!c.vivant) { gaz = dir = 0; frein = 1; } if (c.chenille > 0) { gaz = 0; dir = 0; frein = Math.max(frein, .8); }
      if (gaz > 0) gaz *= D.nerf * mot * (1 - lisse(max - 1.2, max + .2, v)); else if (gaz < 0) gaz *= 1 - lisse(ar - .7, ar + .1, -v); if (m.gaz && c.vivant && !c.chenille && Math.abs(gaz) < .03) gaz = Math.sign(m.gaz) * .03;
      c.P.pas(dt, { gaz: Math.min(1, gaz), dir: dir * D.giration, frein });
    }
    const emprise = c => { const E = c.E, a = Math.atan2(E.avant[0], E.avant[2]), [l, , p] = c.D.caisse; return Arene.rect(E.p[0], E.p[2], a, l, p - .15); };
    /* Repousse le char et annule la vitesse qui l'enfonce dans l'obstacle. */
    function repousser(c, k, px, pz, part = 1) {
      const E = c.E; E.p[0] += k.nx * k.p * part; E.p[2] += k.nz * k.p * part; const rx = px - E.p[0], rz = pz - E.p[2], vn = E.v[0] * k.nx + E.v[2] * k.nz; if (vn >= 0) return 0; E.v[0] -= k.nx * vn * 1.02 * part; E.v[2] -= k.nz * vn * 1.02 * part;
      const couple = (rz * k.nx - rx * k.nz) * -vn * .035 * part; for (let i = 0; i < 3; i++) E.w[i] += E.haut[i] * borne(couple, -.35, .35); return -vn;
    }
    function contact(A2, B) { let m = 1e9, x = 0, z = 0; for (const i of [-1, 1]) for (const j of [-1, 1]) { const px = A2.x + A2.cos * i * A2.dl + A2.sin * j * A2.dp, pz = A2.z - A2.sin * i * A2.dl + A2.cos * j * A2.dp, dx = px - B.x, dz = pz - B.z, u = Math.max(0, Math.abs(dx * B.cos - dz * B.sin) - B.dl), v = Math.max(0, Math.abs(dx * B.sin + dz * B.cos) - B.dp), d = u * u + v * v; if (d < m) { m = d; x = px; z = pz; } } return [x, z]; }
    function chocs() {
      const B = X.chars.map(emprise); X.chars.forEach((c, i) => {
        for (const s of A.autour(c.E.p[0], c.E.p[2])) { if (s.casse) continue; const k = Arene.choc(B[i], s); if (!k) continue; if (s.genre === 'muret') { if (Math.abs(c.E.vit) > 1.2) { s.casse = 1; c.E.v[0] *= .9; c.E.v[2] *= .9; dire('casse', { s, char: c }); } else c.E.vit; if (s.casse) continue; } const [px, pz] = contact(B[i], s), f = repousser(c, k, px, pz); if (f > 2.5) dire('choc', { char: c, force: f }); B[i] = emprise(c); }
        const p = c.E.p, L = A.LIMITE; for (const a of [0, 2]) if (Math.abs(p[a]) > L) { const s = Math.sign(p[a]); p[a] = s * L; if (c.E.v[a] * s > 0) c.E.v[a] = 0; }
      });
      for (let i = 0; i < X.chars.length; i++) for (let j = i + 1; j < X.chars.length; j++) { const a = X.chars[i], b = X.chars[j]; if (Math.hypot(a.E.p[0] - b.E.p[0], a.E.p[2] - b.E.p[2]) > 9) continue; const k = Arene.choc(B[i], B[j]); if (!k) continue; const [x, z] = contact(B[i], B[j]), pa = b.vivant ? .5 : .75, f = repousser(a, k, x, z, pa) + repousser(b, { p: k.p, nx: -k.nx, nz: -k.nz }, x, z, 1 - pa + (b.vivant ? 0 : .1)); if (f > 2.5) dire('choc', { char: a, autre: b, force: f }); B[i] = emprise(a); B[j] = emprise(b); }
    }

    /* ---------- Qui voit qui ---------- */
    const dansFumee = (ax, az, bx, bz) => X.fumees.some(f => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = borne(((f.x - ax) * dx + (f.z - az) * dz) / l, 0, 1); return Math.hypot(ax + dx * t - f.x, az + dz * t - f.z) < REGLES.rayonFumee; });
    /* Du viseur de A vers le toit, puis la caisse de B. */
    function voit(a, b) {
      const p = a.E.p, q = b.E.p, d = Math.hypot(p[0] - q[0], p[2] - q[2]); if (d > REGLES.vue) return 0; if (dansFumee(p[0], p[2], q[0], q[2])) return 0; const h = a.D.axe[1] + a.D.tour[1] + .3, o = point(a, 0, h, a.D.axe[2]), t = point(b, 0, b.D.axe[1] + b.D.tour[1] - .15, b.D.axe[2]), s = point(b, 0, 1, 0);
      const bas = A.visible(...o, ...s); return bas ? 2 : A.visible(...o, ...t) ? 1 : 0;
    }
    let tVue = 0; X.lignes = {}; function reperer(dt) {
      if ((tVue -= dt) <= 0) { tVue = .2; for (const a of X.chars) for (const b of X.chars) if (a !== b && a.vivant && b.vivant && a.equipe !== b.equipe) X.lignes[a.id * 8 + b.id] = voit(a, b); for (const b of X.chars) { b.vuPar = b.vivant ? X.chars.filter(a => a.vivant && a.equipe !== b.equipe && X.lignes[a.id * 8 + b.id] > 0).map(a => a.equipe) : []; if (b.vuPar.length) { b.vu = 2.2; b.dernier = [b.E.p[0], b.E.p[1], b.E.p[2]]; } } } for (const b of X.chars) b.vu = Math.max(0, b.vu - dt);
    }
    const repere = (c, equipe) => c.vivant && (c.equipe === equipe || c.vu > 0 && (!chacun || c.vuPar?.includes(equipe) || X.t - (c.tire ?? -9) < 2));

    function fumer(c) { if (!c.vivant || !c.fumigenes || X.fin) return false; c.fumigenes--; for (const a of [-.5, 0, .5]) { const w = c.w + a; X.fumees.push({ x: c.E.p[0] + Math.sin(w) * 15, z: c.E.p[2] + Math.cos(w) * 15, t: REGLES.fumee }); } dire('fumee', { char: c }); return true; }

    /* ---------- Zone centrale ---------- */
    function zone(dt) {
      const Z = X.zone, d = new Set(); for (const c of X.chars) { c.surZone = c.vivant && Math.hypot(c.E.p[0] - A.ZONE.x, c.E.p[2] - A.ZONE.z) < A.ZONE.r; if (c.surZone) d.add(c.equipe); } Z.dispute = d.size > 1; if (d.size === 1) { const e = [...d][0]; if (Z.equipe !== e) { Z.k -= dt * 2.5; if (Z.k <= 0) { Z.k = 0; Z.equipe = e; dire('zone', { equipe: e }); } } else Z.k += dt; } else if (!d.size) Z.k = Math.max(0, Z.k - dt * .6); if (!Z.k && !d.size) Z.equipe = -1; if (Z.k >= REGLES.zone) finir(Z.equipe, 'zone');
    }
    function finir(gagnant, raison) { if (X.fin) return; X.fin = { gagnant, raison, t: X.t }; dire('fin', X.fin); }
    function juger() {
      const eq = [...new Set(X.chars.map(c => c.equipe))], v = new Set(vivants().map(c => c.equipe)); if (v.size <= 1) return finir(v.size ? [...v][0] : -1, 'destruction');
      if (X.reste <= 0) { const n = eq.map(e => { const m = X.chars.filter(c => c.equipe === e); return [e, m.reduce((s, c) => s + c.pv, 0) / m.reduce((s, c) => s + c.D.pv, 0)]; }).sort((a, b) => b[1] - a[1]); finir(Math.abs(n[0][1] - n[1][1]) < .01 ? -1 : n[0][0], 'temps'); }
    }

    function pas(dt) {
      X.t += dt; if (!X.fin) X.reste = Math.max(0, X.reste - dt);
      for (const c of X.chars) {
        const b = c.chenille; for (const k of ['chenille', 'moteur', 'blocage', 'recharge']) c[k] = Math.max(0, c[k] - dt); if (b > 0 && !c.chenille && c.vivant) dire('repare', { char: c }); if (c.recharge === 0 && c.pret === false) dire('pret', { char: c }); c.pret = c.recharge === 0; c.recul *= Math.exp(-dt * 5);
        conduire(c, dt); if (c.vivant) { canon(c, dt); const D = c.D, w = D.precision * (1 + Math.min(2.4, Math.abs(c.E.vit) * .16) + Math.min(1.4, Math.abs(c.E.lacet) * 2.2) + Math.min(1.2, c.tw * 5)); c.dispersion += (w - c.dispersion) * (1 - Math.exp(-dt * (w > c.dispersion ? 9 : 2.6 / D.visee))); if (c.cmd.tir) tirer(c); if (c.cmd.fumee) { fumer(c); c.cmd.fumee = false; } if (c.E.renverse > 2.5) { A.trace.depart = { x: c.E.p[0], z: c.E.p[2], cap: Math.atan2(c.E.avant[0], c.E.avant[2]) }; c.P.placer(0); } } else canon(c, 0);
      }
      chocs(); obus(dt); for (let i = X.fumees.length - 1; i >= 0; i--) if ((X.fumees[i].t -= dt) <= 0) X.fumees.splice(i, 1); reperer(dt); if (!X.fin) { zone(dt); juger(); }
    }
    participants.forEach((p, id) => {
      const D = CHARS[p.type], P = Physique.creer(A.trace), [x, z, cap] = p.depart, c = { id, type: p.type, D, equipe: p.equipe, nom: p.nom || D.nom, humain: !!p.humain, P, E: P.E, pv: D.pv, w: cap, h: 0, lw: 0, lh: 0, recharge: D.recharge * .5, facteurRecharge: p.recharge || 1, dispersion: D.precision * 3, vivant: true, chenille: 0, moteur: 0, blocage: 0, fumigenes: 1, vu: 0, surZone: false, recul: 0, tw: 0,
        stats: { tirs: 0, touches: 0, perces: 0, degats: 0, recus: 0, bloques: 0, detruits: 0 }, bouche: [0, 0, 0], tour: [0, 0, 0], dir: [0, 0, 1], cmd: { dir: 0, gaz: 0, frein: 0, vise: null, tir: false } };
      A.trace.depart = { x, z, cap }; P.placer(0); X.chars.push(c); for (let i = 0; i < 60; i++) P.pas(1 / 120, { gaz: 0, dir: 0, frein: 1 }); c.x0 = [x, z]; canon(c, 0);
    });
    return Object.assign(X, { pas, tirer, pointer, impact, epaisseur, chance, voit, repere, ennemis, vivants, point, fumer, dansFumee, detruire });
  }
  return { creer, REGLES, NOMS_ZONES, ecart };
})();
