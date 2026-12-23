/* ===== PARTIE : ce qui se passe pendant une mission =====
   Calcul pur, sans affichage : les tests font jouer un pilote automatique sur les sept missions.
   L'état S ne contient que des données : on peut le copier pour reprendre à une étape. */
const TYPES = {
  /* pv, r = rayon, blinde = 0 léger, 1 véhicule, 3 blindé ; portee en m, cadence en s, degat par coup */
  robot: { nom: 'Robots légers', pv: 1, r: 1.7, h: 1.1, blinde: 0, portee: 360, cadence: 2.8, degat: 3, vit: 3.2 }, pickup: { nom: 'Camion armé', pv: 3, r: 3.4, h: 1.8, blinde: 1, portee: 620, cadence: 3.2, degat: 6, vit: 11 },
  char: { nom: 'Char', pv: 10, r: 3.8, h: 1.8, blinde: 3, portee: 820, cadence: 5.5, degat: 12, vit: 7 }, solair: { nom: 'Poste sol-air', pv: 4, r: 3.4, h: 2.2, blinde: 1, portee: 1600, acq: 4.8, vit: 0 }, bunker: { nom: 'Casemate', pv: 9, r: 4.6, h: 1.6, blinde: 3, portee: 560, cadence: 3.4, degat: 6, vit: 0 },
  soldat: { nom: 'Fantassins', pv: 6, r: 1.1, h: 1, vit: 3.9 }, civil: { nom: 'Habitant', pv: 6, r: 1.1, h: 1, vit: 3.1 }, blesse: { nom: 'Blessé', pv: 6, r: 1.1, h: .4, vit: 0 }, griffon: { nom: 'Griffon', pv: 20, r: 3.6, h: 1.8, vit: 10 }, tracteur: { nom: 'Tracteur', pv: 5, r: 2.2, h: 1.6, vit: 5 }, minibus: { nom: 'Minibus', pv: 5, r: 2.8, h: 1.6, vit: 10 }
};
/* Armes : portée utile, débattement (rad), dégâts selon le blindage, rayon d'effet. */
const ARMES = {
  canon: { nom: 'Canon', detail: '30 mm', portee: 1300, angle: 1.65, cadence: .085, vit: 850, mun: 450, disp: .0042, degat: [1, .62, .02, .04], r: 0, pour: 'Véhicules légers, ou cible proche des nôtres' },
  roquettes: { nom: 'Roquettes', detail: '68 mm', portee: 1700, mini: 220, angle: .17, cadence: .16, vit: 430, mun: 44, disp: .011, degat: [3, 1.5, .5, .35], r: 13, pour: 'Groupe étalé, loin des nôtres' },
  missile: { nom: 'Missile', detail: 'antichar', portee: 3400, mini: 350, angle: .55, cadence: 2.4, vit: 330, mun: 8, disp: 0, degat: [12, 12, 12, 12], r: 5, verrou: 1.3, pour: 'Blindé ou casemate' },
  sabord: { nom: 'Mitrailleuse de sabord', portee: 900, cadence: .075, vit: 780, mun: 9999, disp: .005, degat: [.55, .22, .02, .02], r: 0 }
};
function creerPartie(numero, options = {}) {
  const R = Relief, V = Vol, M = MISSIONS[numero], { borne } = R; let evts = [], repere = null;
  let graine = 977 + numero * 31; const al = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; }, entre = (a, b) => a + al() * (b - a);
  const P = {
    S: null, M, R, V, options, entre, al,
    dire(nom, d = {}) { evts.push({ n: nom, ...d }); }, radio(qui, texte, fort = 0) { evts.push({ n: 'radio', qui, texte, fort }); }, avis(texte, c = '') { evts.push({ n: 'avis', texte, c }); },
    evenements() { const e = evts; evts = []; return e; }, vol: () => V.hauteurSol(P.S.heli), dist: (o, p = P.S.heli) => Math.hypot(o.x - p.x, o.z - p.z), etape: () => M.etapes[P.S.etape],
    par: id => P.S.ents.find(e => e.id === id), groupe: g => P.S.ents.filter(e => e.g === g), vifs: g => P.S.ents.filter(e => e.g === g && e.pv > 0),
    ajouter(type, camp, x, z, o = {}) { const T = TYPES[type], e = { id: ++P.S.suivant, type, camp, x, z, y: R.sol(x, z), cap: 0, pv: T.pv, vu: 0, acq: 0, tir: entre(1, 3), allant: 0, chemin: null, i: 0, vit: T.vit, ...o }; P.S.ents.push(e); return e; },
    monter(type, x, z, cap = 0, h = 0, v = 0) { const S = P.S, E = V.etat(type, x, z, cap, h); if (h) { E.vx = Math.sin(cap) * v; E.vz = Math.cos(cap) * v; } S.heli = E; S.leurres = type === 'tigre' ? 6 : 8; S.leurreT = 0; S.mun = { canon: 450, roquettes: 44, missile: 8 }; S.arme = type === 'tigre' ? 'canon' : null; S.cible = 0; S.verrou = 0; S.recharge = 0; S.bord = 0; S.tireur = null; P.dire('appareil', { type }); return E; },
    lumiere(l) { P.S.lumiere = l; P.dire('lumiere', { l }); },
    perdre(cause) { if (P.S.fini) return; P.S.fini = 'perdu'; P.S.cause = cause; P.dire('fin'); },
    /* Retour au début de l'étape en cours. */
    reprendre() { if (!repere) return false; const n = P.S.stats.reprises; P.S = structuredClone(repere); P.S.stats.reprises = n + 1; P.S.heli.pv = Math.max(P.S.heli.pv, 70); P.S.vie = P.S.vie === null ? null : Math.max(P.S.vie, 45); P.S.sante = Math.max(P.S.sante, 60); evts = []; P.dire('appareil', { type: P.S.heli.type }); P.dire('lumiere', { l: P.S.lumiere }); P.dire('etape'); return true; },
    reussir() { P.S.fini = 'reussi'; P.dire('fin'); }, bilan: () => M.chevrons.map(c => ({ texte: c[0], ok: P.S.fini === 'reussi' && !!c[1](P.S, P) }))
  };
  P.S = { mission: numero, etape: -1, t: 0, te: 0, suivant: 0, ents: [], proj: [], heli: null, allie: null, mun: {}, arme: null, cible: 0, verrou: 0, recharge: 0, leurres: 0, leurreT: 0, alerte: 0, radar: null, bord: 0, vie: null, sante: 100, tireur: null, k: {}, lumiere: M.lumiere, fini: null, cause: '', vent: M.vent || [0, 0], turb: M.turb || 0, secousse: 0, lent: 0, stats: { coups: 0, buts: 0, degats: 0, detruits: 0, reperages: 0, amis: 0, bonChoix: 0, choix: 0, sol: 0, solMax: 0, brusque: 0, reprises: 0, identifies: 0 } };

  function etapeSuivante() { const S = P.S; S.etape++; S.te = 0; S.k = {}; if (S.etape >= M.etapes.length) { P.reussir(); return; } P.etape().debut?.(P); P.dire('etape'); repere = structuredClone(S); }

  /* ---------- Dégâts ---------- */
  function abimer(n, cause) { const S = P.S, E = S.heli; if (S.fini || n <= 0) return; if (options.aide) n *= .7; E.pv = Math.max(0, E.pv - n); S.stats.degats += n; P.dire('touche', { force: n, cause }); if (E.pv <= 0) { E.casse = true; P.perdre(cause); } }
  P.abimer = abimer;
  function blesser(e, n, arme) {
    const S = P.S; if (e.pv <= 0) return; e.pv -= n;
    if (e.camp !== 'ennemi') { if (n > .05 && (S.dernierAmi || -9) < S.t - 1.5) { S.dernierAmi = S.t; S.stats.amis++; P.avis('Attention, tir vers les nôtres !', 'mal'); P.radio('Sol', 'Halte au feu ! Vous tirez sur nous !', 1); if (S.stats.amis >= 3) P.perdre('Trois tirs vers les nôtres.'); } e.pv = Math.max(.5, e.pv); return; }
    S.stats.buts++; e.alarme = 1; if (e.pv <= 0) { e.pv = 0; e.mort = S.t; S.stats.detruits++; P.dire('detruit', { id: e.id, type: e.type, x: e.x, y: e.y, z: e.z }); P.etape()?.detruit?.(P, e, arme); }
  }
  function impact(x, y, z, arme) { const A = ARMES[arme]; P.dire('impact', { x, y, z, arme }); if (A.r) for (const e of P.S.ents) { if (e.pv <= 0 || e.dedans) continue; const d = Math.hypot(e.x - x, e.z - z); if (d < A.r + TYPES[e.type].r) blesser(e, A.degat[TYPES[e.type].blinde || 0] * (1 - .55 * d / (A.r + TYPES[e.type].r)), arme); } }

  /* ---------- Tir du Tigre ---------- */
  const bouche = () => { const E = P.S.heli, F = V.avant(E); return [E.x + F[0] * 3.6, E.y - .9, E.z + F[1] * 3.6]; };
  P.oeil = () => { const E = P.S.heli, F = V.avant(E); return E.type === 'tigre' ? [E.x + F[0] * 1.2, E.y + 1.5, E.z + F[1] * 1.2] : [E.x, E.y, E.z]; };
  /* Peut-on tirer ? Renvoie '' ou la raison. */
  P.empeche = () => {
    const S = P.S, A = ARMES[S.arme], e = P.par(S.cible), E = S.heli; if (!S.mun[S.arme]) return 'Vide'; if (!e || e.pv <= 0) return 'Pas de cible'; const d = P.dist(e), w = Math.abs(V.ecart(Math.atan2(e.x - E.x, e.z - E.z), E.cap)); if (d > A.portee) return 'Trop loin'; if (A.mini && d < A.mini) return 'Trop près'; if (!e.visible) return 'Cible masquée'; if (w > A.angle) return 'Tournez le nez vers la cible'; if (A.verrou && S.verrou < 1) return 'Accrochage'; return '';
  };
  P.conseil = e => { const T = TYPES[e.type]; if (T.blinde === 3) return 'missile'; if (T.blinde === 1) return 'canon'; const pres = P.S.ents.some(a => a.camp === 'ami' && a.pv > 0 && !a.dedans && Math.hypot(a.x - e.x, a.z - e.z) < 95); return pres ? 'canon' : 'roquettes'; };
  function lancer(arme, o, dir, cible) { const A = ARMES[arme]; P.S.proj.push({ g: arme, x: o[0], y: o[1], z: o[2], vx: dir[0] * A.vit, vy: dir[1] * A.vit, vz: dir[2] * A.vit, t: 0, cible: cible || 0 }); P.S.stats.coups++; P.dire('depart', { arme, x: o[0], y: o[1], z: o[2], dx: dir[0], dy: dir[1], dz: dir[2] }); }
  function disperser(d, k) { const a = [d[0] + (al() + al() - 1) * k, d[1] + (al() + al() - 1) * k, d[2] + (al() + al() - 1) * k], l = Math.hypot(...a); return a.map(v => v / l); }
  /* Direction qui touche une cible mobile, chute comprise. */
  function viser(o, e, vit, g) { let t = 0; const T = TYPES[e.type], vx = Math.sin(e.cap) * e.allant, vz = Math.cos(e.cap) * e.allant; let X, Y, Z; for (let i = 0; i < 4; i++) { X = e.x + vx * t - o[0]; Z = e.z + vz * t - o[2]; Y = e.y + T.h * .8 - o[1] + .5 * g * t * t; t = Math.hypot(X, Y, Z) / vit; } const l = Math.hypot(X, Y, Z); return [X / l, Y / l, Z / l]; }
  P.tirer = () => {
    const S = P.S, A = ARMES[S.arme], E = S.heli; if (!A || S.fini || S.recharge > 0) return false; const non = P.empeche(); if (non) { if (S.arme !== 'missile' || non !== 'Accrochage') P.dire('refus', { texte: non }); S.recharge = .25; return false; } const e = P.par(S.cible), o = bouche(); S.recharge = A.cadence; S.mun[S.arme]--;
    if (S.arme === 'canon') lancer('canon', o, disperser(viser(o, e, A.vit, 9.8), A.disp * (1 + Math.abs(E.wc) * 1.5)), 0); else if (S.arme === 'roquettes') { const c = S.mun.roquettes % 2 ? 1 : -1, D = V.droite(E), q = [o[0] + D[0] * 2 * c, o[1] + .3, o[2] + D[1] * 2 * c]; lancer('roquettes', q, disperser(viser(q, e, A.vit, 9.8), A.disp), 0); } else { const D = V.droite(E); lancer('missile', [o[0] + D[0] * 2.4, o[1] + .3, o[2] + D[1] * 2.4], viser(o, e, A.vit, 0), e.id); S.verrou = 0; } return true;
  };
  /* ---------- Mitrailleuse de sabord ---------- */
  P.sabord = () => { const E = P.S.heli, F = V.avant(E), D = V.droite(E); return [E.x - D[0] * 1.75 + F[0] * 1.9, E.y + .15, E.z - D[1] * 1.75 + F[1] * 1.9]; };
  P.tirerSabord = dir => { const S = P.S, q = S.tireur; if (!q || S.fini || S.recharge > 0 || q.surchauffe) return false; S.recharge = ARMES.sabord.cadence; q.chaleur = Math.min(1, q.chaleur + .0145); if (q.chaleur >= 1) { q.surchauffe = 1; P.avis('Arme trop chaude : laissez refroidir', 'mal'); } const E = S.heli, d = disperser(dir, ARMES.sabord.disp), o = P.sabord(); lancer('sabord', o, d, 0); const p = S.proj.at(-1); p.vx += E.vx; p.vy += E.vy; p.vz += E.vz; return true; };
  /* Leurres : ils ne servent que si un missile arrive. */
  P.leurrer = () => { const S = P.S; if (S.fini || S.leurres <= 0 || S.leurreT > 1.2) return false; S.leurres--; S.leurreT = 2.4; P.dire('leurre'); return true; };

  function projectiles(dt) {
    const S = P.S, E = S.heli; for (let i = S.proj.length - 1; i >= 0; i--) {
      const p = S.proj[i], x = p.x, y = p.y, z = p.z; let fin = 0; p.t += dt;
      if (p.g === 'solair') {
        const but = p.cible === -1 ? S.allie : E; if (!p.leurre) { const d = Math.hypot(but.x - x, but.y - y, but.z - z), l = Math.min(1, dt * 3.4), q = 235; p.d = d; p.vx += ((but.x + but.vx * d / q * .8 - x) / d * q - p.vx) * l; p.vy += ((but.y + but.vy * d / q * .8 - y) / d * q - p.vy) * l; p.vz += ((but.z + but.vz * d / q * .8 - z) / d * q - p.vz) * l; if (p.cible !== -1 && S.leurreT > 0 && d < 750) { p.leurre = 1; p.vy -= 60; p.vx += entre(-90, 90); p.vz += entre(-90, 90); P.avis('Missile leurré', 'bien'); P.dire('leurree'); } if (d < 9) { fin = 1; P.dire('impact', { x, y, z, arme: 'solair' }); if (p.cible === -1) P.abimerAllie(45); else abimer(48, 'Touché par un missile.'); } } if (p.t > 14) fin = 1;
      } else if (p.g === 'missile') { const e = P.par(p.cible); if (e) { const d = Math.hypot(e.x - x, e.y + 1 - y, e.z - z), q = ARMES.missile.vit, haut = Math.min(60, d * .12), l = Math.min(1, dt * 6); p.vx += ((e.x - x) / d * q - p.vx) * l; p.vy += ((e.y + 1 + (d > 120 ? haut : 0) - y) / d * q - p.vy) * l; p.vz += ((e.z - z) / d * q - p.vz) * l; } }
      else p.vy -= 9.8 * dt;
      if (fin) { S.proj.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      /* Cibles sur le trajet */
      if (p.g !== 'solair') { const ux = p.x - x, uy = p.y - y, uz = p.z - z, l2 = ux * ux + uy * uy + uz * uz; let best = null, bt = 2; for (const e of S.ents) { if (e.dedans || e.pv <= 0 || e.camp === 'civil' && p.g !== 'sabord') continue; const T = TYPES[e.type], cy = e.y + T.h, t = borne(((e.x - x) * ux + (cy - y) * uy + (e.z - z) * uz) / l2, 0, 1); if (t < bt && Math.hypot(x + ux * t - e.x, y + uy * t - cy, z + uz * t - e.z) < T.r * (p.g === 'missile' ? 1.4 : 1.12)) { best = e; bt = t; } } if (best) { const A = ARMES[p.g]; if (A.r) impact(best.x, best.y + .8, best.z, p.g); else { blesser(best, A.degat[TYPES[best.type].blinde || 0], p.g); P.dire('impact', { x: x + ux * bt, y: y + uy * bt, z: z + uz * bt, arme: p.g, but: 1 }); } fin = 1; } }
      if (!fin) { const s = R.hauteur(p.x, p.z); if (p.y < Math.max(s, 0)) { let a = 0, b = 1; for (let k = 0; k < 5; k++) { const m = (a + b) / 2; if (y + (p.y - y) * m < R.sol(x + (p.x - x) * m, z + (p.z - z) * m)) b = m; else a = m; } const X = x + (p.x - x) * b, Z = z + (p.z - z) * b; if (p.g === 'solair') P.dire('impact', { x: X, y: R.sol(X, Z), z: Z, arme: 'solair' }); else impact(X, R.sol(X, Z), Z, p.g); fin = 1; } }
      if (fin || p.t > 9) S.proj.splice(i, 1);
    }
  }

  /* ---------- Déplacements et tirs au sol ---------- */
  P.abimerAllie = n => { const A = P.S.allie; if (!A || P.S.fini) return; A.pv = Math.max(0, A.pv - n); P.dire('allieTouche'); P.radio('Caïman', A.pv > 50 ? 'On prend des coups, dégagez-nous la route !' : 'On est touchés, on ne tiendra pas !', 1); if (A.pv <= 0) P.perdre('Le Caïman escorté a dû se poser.'); };
  const chrono = { vue: 0 };
  function entites(dt) {
    const S = P.S, E = S.heli, o = P.oeil(), maj = (chrono.vue -= dt) <= 0; if (maj) chrono.vue = .12; const hE = P.vol(), vE = V.vitesse(E); let guet = 0;
    for (const e of S.ents) {
      const T = TYPES[e.type]; if (e.dedans) continue;
      if (e.pv > 0 && e.chemin && e.i < e.chemin.length && !e.halte) { const [bx, bz] = e.chemin[e.i], dx = bx - e.x, dz = bz - e.z, d = Math.hypot(dx, dz); if (d < Math.max(1, e.allant * .12)) { e.i++; if (e.i >= e.chemin.length) { e.allant = 0; if (e.boucle) e.i = 0; else if (e.apres) { P.etape()?.arrive?.(P, e); } } } else { e.allant += (e.vit - e.allant) * Math.min(1, dt * 2); e.cap += borne(V.ecart(Math.atan2(dx, dz), e.cap), -dt * 3, dt * 3); e.x += dx / d * e.allant * dt; e.z += dz / d * e.allant * dt; e.y = R.sol(e.x, e.z); } } else e.allant = 0;
      if (e.pv <= 0) continue; const d = P.dist(e);
      if (maj) { e.visible = d < (E.type === 'tigre' ? 3400 : 1500) && R.voit(o, [e.x, e.y + T.h + .6, e.z]); if (e.visible && (E.type === 'tigre' || d < 900)) e.vu = 1; }
      if (e.camp !== 'ennemi' || S.fini || e.muet) continue;
      if (T.acq) {
        const v = e.visible && d < T.portee && hE > 7, cible = v ? 0 : S.allie && Math.hypot(S.allie.x - e.x, S.allie.z - e.z) < T.portee * .75 && R.voit([e.x, e.y + 3, e.z], [S.allie.x, S.allie.y, S.allie.z]) ? -1 : 1; e.repos = Math.max(0, (e.repos || 0) - dt); e.acq = borne(e.acq + (cible < 1 && !e.repos ? dt / (T.acq * (cible ? 1.6 : .55 + d / T.portee)) : -dt * .5), 0, 1); if (cible === 0) guet = Math.max(guet, e.acq); if (e.acq >= 1) { e.acq = 0; e.repos = 9; S.proj.push({ g: 'solair', x: e.x, y: e.y + 3.2, z: e.z, vx: 0, vy: 160, vz: 0, t: 0, cible }); P.dire('missile', { x: e.x, y: e.y, z: e.z, allie: cible === -1 }); if (!cible) P.radio('Alarme', 'Missile ! Leurres, et cachez-vous derrière le relief !', 1); }
      } else {
        const proie = d < T.portee && e.visible ? E : S.allie && Math.hypot(S.allie.x - e.x, S.allie.z - e.z) < T.portee * .8 ? S.allie : null; e.acq = borne(e.acq + (proie ? dt / 1.6 : -dt), 0, 1); e.tir -= dt; if (proie && e.acq >= 1 && e.tir <= 0) { e.tir = T.cadence * entre(.8, 1.3) * (options.aide ? 1.25 : 1); const dp = Math.hypot(proie.x - e.x, proie.z - e.z), v = proie === E ? vE : V.vitesse(proie), p = .62 * (1 - Math.min(.82, v / 80)) * (1 - .45 * dp / T.portee) * (proie.pose ? .7 : 1) * (S.tireur ? .3 : 1), ok = al() < p; P.dire('rafale', { x: e.x, y: e.y + T.h + .5, z: e.z, tx: proie.x, ty: proie.y, tz: proie.z, ok, gros: T.blinde === 3 }); if (ok) proie === E ? abimer(T.degat, 'Touché par des tirs venus du sol.') : P.abimerAllie(T.degat * .8); }
      }
    }
    S.guet = guet; if (S.radar) { const z = !S.radar.zone || S.radar.zone(E), haut = z && hE > S.radar.h; S.alerte = borne(S.alerte + (haut ? dt * borne((hE - S.radar.h) / 60, .12, .5) : -dt * .3), 0, 1); if (S.alerte >= 1) { S.alerte = .35; S.stats.reperages++; P.avis('Repéré par le radar', 'mal'); P.radio('Chef de bord', 'Ils nous ont vus. Descends !', 1); } } else if (!P.etape()?.alerte) S.alerte = Math.max(0, S.alerte - dt * .2);
    if (S.ents.length > 90) S.ents = S.ents.filter(e => !(e.pv <= 0 && S.t - e.mort > 40));
  }

  /* ---------- Embarquement ---------- */
  P.portes = () => { const E = P.S.heli, F = V.avant(E), D = V.droite(E); return [[E.x - F[0] * 5.2, E.z - F[1] * 5.2], [E.x + D[0] * 2.4 + F[0] * 1.4, E.z + D[1] * 2.4 + F[1] * 1.4], [E.x - D[0] * 2.4 + F[0] * 1.4, E.z - D[1] * 2.4 + F[1] * 1.4]]; };
  P.debarquer = (n, g, r = 24) => { const E = P.S.heli, i = P.S.k.sortis || 0, po = P.portes()[i % 3], a = E.cap + Math.PI + (i / n - .5) * 5.2 + entre(-.1, .1), q = r * entre(.85, 1.15); P.S.k.sortis = i + 1; P.S.bord = Math.max(0, P.S.bord - 1); P.ajouter('soldat', 'ami', po[0], po[1], { g, cap: a, i: 0, chemin: [[(po[0] + E.x + Math.sin(a) * q) / 2 + Math.cos(a) * 2, (po[1] + E.z + Math.cos(a) * q) / 2], [E.x + Math.sin(a) * q, E.z + Math.cos(a) * q]], garde: a }); P.dire('sortie'); };
  P.appeler = g => { const po = P.portes(); let n = 0; for (const e of P.vifs(g)) if (!e.dedans) { n++; const q = po[e.id % 3]; e.chemin = [q]; e.i = 0; if (Math.hypot(e.x - q[0], e.z - q[1]) < 1.8) { e.dedans = 1; P.S.bord++; P.dire('montee'); n--; } } return n; };

  /* ---------- Un pas de temps ----------
     cmd : { av, lat, glis, coll, feu, dir (visée au sabord) } */
  P.pas = (cmd, dt) => {
    const S = P.S, E = S.heli; if (S.fini === 'reussi') { V.pas(E, { av: 0, lat: 0, glis: 0, coll: 0 }, dt, { aide: true, t: S.t }); S.t += dt; entites(dt); return; }
    S.t += dt; S.te += dt; S.recharge = Math.max(0, S.recharge - dt); S.leurreT = Math.max(0, S.leurreT - dt); let c = cmd; if (S.tireur?.orbite) c = V.pilote(E, S.tireur.orbite); const e = P.par(S.cible);
    if (S.arme) { if (e && e.pv <= 0) { S.cible = 0; S.verrou = 0; } const A = ARMES[S.arme]; if (A.verrou) { const n = e && e.pv > 0 && e.visible && P.dist(e) < A.portee && Math.abs(V.ecart(Math.atan2(e.x - E.x, e.z - E.z), E.cap)) < A.angle; const av = S.verrou; S.verrou = borne(S.verrou + (n ? dt / A.verrou : -dt * 2), 0, 1); if (av < 1 && S.verrou >= 1) P.dire('verrou'); }
      /* L'aide tourne le nez vers la cible quand l'arme l'exige. */ if (options.aide && e && e.pv > 0 && cmd.feu && A.angle < 1 && Math.abs(cmd.lat) < .1 && V.vitesse(E) < 45) c = { ...cmd, lat: borne(V.ecart(E.cap, Math.atan2(e.x - E.x, e.z - E.z)) * 2.4, -1, 1) }; if (cmd.feu && !S.tireur) P.tirer(); }
    if (S.tireur) { const q = S.tireur; q.chaleur = Math.max(0, q.chaleur - dt * (cmd.feu && !q.surchauffe ? .02 : .3)); if (q.surchauffe && q.chaleur < .35) q.surchauffe = 0; if (cmd.feu && cmd.dir) P.tirerSabord(cmd.dir); }
    const pose = E.pose; V.pas(E, c, dt, { aide: options.aide || !!S.tireur?.orbite, vent: S.vent, turb: S.turb, t: S.t });
    if (E.choc) { P.dire('contact', { force: E.choc, v: V.vitesse(E) }); if (E.choc > 1) abimer(E.choc * (E.choc > 60 ? 2 : 1), 'Contact trop violent avec le sol.'); if (E.pose && R.hauteur(E.x, E.z) < -.6) { P.perdre('L’appareil s’est posé dans l’eau.'); E.casse = true; } } if (pose && !E.pose) P.dire('decolle');
    if (E.pose) { S.stats.sol += dt; } if (E.facteur > 1.75 && !E.pose) S.stats.brusque += dt;
    /* Arbres et toits */
    S.lent = Math.max(0, S.lent - dt); if (!E.pose && P.vol() < 26 && S.lent <= 0) { const A = V.APPAREILS[E.type], c = Math.max(R.cime(E.x, E.z, A.pale * .5), R.toit(E.x, E.z, A.pale * .55)); if (c > E.y - A.bas + 1) { S.lent = .7; abimer(9 + V.vitesse(E) * .55, 'Les pales ont touché un obstacle.'); E.vx *= .55; E.vz *= .55; E.vy = Math.max(E.vy, 5); P.avis('Obstacle : montez !', 'mal'); P.dire('branches', { x: E.x, y: E.y - 1, z: E.z }); } }
    if (S.vie !== null) { S.vie -= dt * (S.k.repos ? 0 : M.perte || .3) + (E.facteur > 1.7 && S.bord ? dt * 3 : 0); if (S.vie <= 0) P.perdre('Le blessé est arrivé trop tard.'); }
    if (S.allie) { const A = S.allie; V.pas(A, P.etape().allie ? P.etape().allie(P, A, dt) : V.pilote(A, { x: A.x, z: A.z, h: 25, v: 5 }), dt, { aide: true, t: S.t + 9 }); }
    projectiles(dt); entites(dt); if (S.fini) return; const T = P.etape(); if (T.maj?.(P, dt)) etapeSuivante();
  };
  R.creer(); M.debut(P); etapeSuivante(); P.passer = etapeSuivante; return P;
}
