/* ===== ÉQUIPAGES DE L'ORDINATEUR =====
   Ils respectent les mêmes règles que le joueur : ils ne visent que ce qu'ils voient,
   rechargent derrière un abri, présentent leur blindage avant et cherchent les flancs. */
const Equipage = (() => {
  const { borne } = Relief, { ecart } = Combat;
  /* erreur : écart de visée en mètres à 100 m ; reaction : secondes avant d'engager ; ruse : soin du placement. */
  const NIVEAUX = [
    { nom: 'Recrue', erreur: 1.7, reaction: 1.7, recharge: 1.3, ruse: .35, zones: .15 },
    { nom: 'Confirmé', erreur: .85, reaction: .95, recharge: 1.08, ruse: .75, zones: .6 },
    { nom: 'Vétéran', erreur: .38, reaction: .45, recharge: 1, ruse: 1, zones: 1 },
  ];
  function creer(X, c, niveau, graine = 1) {
    const N = NIVEAUX[niveau], A = X.arene, alea = Arene.suite(graine * 131 + c.id * 17 + 5), entre = (a, b) => a + alea() * (b - a), E = c.E;
    const S = { cible: null, depuis: 0, but: null, route: null, i: 0, tPlan: entre(0, .6), tRoute: 0, bloque: 0, degage: 0, sens: 1, ex: 0, ey: 0, tErr: 0, zone: 0, humeur: entre(0, 1), tMvt: 0 };
    const dist = (a, x, z) => Math.hypot(a[0] - x, a[2] - z), portee = { leclerc: 85, leopard: 125, challenger: 100, t90: 70 }[c.type];

    function choisirCible() {
      let m = 1e9, b = null; for (const o of X.ennemis(c)) { if (!X.repere(o, c.equipe)) continue; const v = X.lignes[c.id * 8 + o.id] || 0, d = dist(E.p, o.E.p[0], o.E.p[2]), q = d - v * 60 - (1 - o.pv / o.D.pv) * 50 - (o === S.cible ? 30 : 0) - (o.surZone ? 25 : 0) - (c.agresseur === o && X.t - c.agresse < 5 ? 25 : 0); if (q < m) { m = q; b = o; } } if (b !== S.cible) { S.cible = b; S.depuis = 0; }
    }
    /* Choisit où aller parmi des emplacements tirés au sort, puis notés. */
    function planifier() {
      const p = E.p, T = S.cible, sante = c.pv / c.D.pv, Z = X.zone, presse = Z.equipe >= 0 && Z.equipe !== c.equipe ? Z.k / Combat.REGLES.zone : 0, menaces = X.ennemis(c).filter(o => X.repere(o, c.equipe)), abri = (c.recharge > 1.6 || sante < .3) && menaces.length && presse < .3 && alea() < N.ruse;
      let m = -1e9, b = null; const n = 14 + Math.round(16 * N.ruse); for (let k = 0; k < n; k++) {
        const loin = !menaces.length || k % 4 === 0, q = A.cellules[Math.floor(alea() * A.cellules.length)]; let x = q[0], z = q[1]; if (!loin || abri) { const a = alea() * 6.283, r = abri ? entre(5, 40) : entre(8, 75); x = p[0] + Math.sin(a) * r; z = p[2] + Math.cos(a) * r; } if (k === 0) { x = p[0]; z = p[2]; } if (k === 1) { x = entre(-9, 9); z = entre(-9, 9); } if (Math.abs(x) > A.LIMITE - 10 || Math.abs(z) > A.LIMITE - 10 || !A.praticable(x, z)) continue;
        const d = dist(p, x, z), y = A.sol(x, z); let note = -d * .16 - Math.hypot(x, z) * (menaces.length ? .045 : .22) * (1 + presse * 9) * (1 - Math.min(.8, S.humeur * .5)) + entre(0, 6); if (Math.hypot(x, z) < A.ZONE.r - 4) note += 8 + presse * 130 + (presse > .2 ? 25 : 0) + (Z.equipe === c.equipe ? 10 : 0) + (X.reste < 120 ? 10 : 0);
        for (const o of menaces) {
          const q2 = o.E.p, D = dist(q2, x, z), haut = A.visible(q2[0], q2[1] + 1.4, q2[2], x, y + 2, z), bas = haut && A.visible(q2[0], q2[1] + 1.4, q2[2], x, y + .9, z);
          if (abri) note += haut ? (bas ? -45 : -22) : 26; else if (o === T) { note += haut ? 24 : -8; if (haut && !bas) note += 20 * N.ruse; note -= Math.abs(D - portee) * .14; const f = Math.abs(ecart(Math.atan2(x - q2[0], z - q2[2]), Math.atan2(o.E.avant[0], o.E.avant[2]))); note += f / 3.14 * 20 * N.ruse; } else note += haut ? -20 * N.ruse : 3; if (D < 30) note -= (30 - D) * 1.4;
        }
        for (const o of X.vivants()) if (o !== c && o.equipe === c.equipe) { const D = dist(o.E.p, x, z); note -= D < 14 ? 30 : 0; if (D > 110) note -= 5; }
        if (note > m) { m = note; b = [x, z]; }
      }
      S.abri = !!abri; if (!b) return; if (dist(p, b[0], b[1]) < 6) { S.but = null; S.route = null; } else if (!S.but || Math.hypot(b[0] - S.but[0], b[1] - S.but[1]) > 5) { S.but = b; S.route = A.chemin(p[0], p[2], b[0], b[1]); S.i = 1; if (!S.route) S.but = null; }
    }

    function conduire(dt, m) {
      const p = E.p, cap = Math.atan2(E.avant[0], E.avant[2]), T = S.cible || (c.agresseur?.vivant && X.t - c.agresse < 4 ? c.agresseur : null); m.dir = 0; m.gaz = 0; m.frein = 0;
      if (S.degage > 0) { S.degage -= dt; m.gaz = -.8 * S.sens; m.dir = S.vire; return; }
      if (S.route && S.i < S.route.length) {
        let q = S.route[S.i]; while (S.i < S.route.length - 1 && dist(p, q[0], q[1]) < 5.5) q = S.route[++S.i]; const d = dist(p, q[0], q[1]); if (S.i === S.route.length - 1 && d < 3.5) { S.route = null; S.but = null; m.frein = .6; return; }
        const a = Math.atan2(q[0] - p[0], q[1] - p[2]), e = ecart(a, cap), total = d + (S.route.length - 1 - S.i) * 8, arriere = Math.abs(e) > 2.1 && total < 26 && c.D.recul > 5 && T; S.sens = arriere ? -1 : 1;
        if (arriere) { const e2 = ecart(a + Math.PI, cap); m.gaz = Math.abs(e2) < .8 ? -1 : -.3; m.dir = borne(-e2 * 2.2, -1, 1) * (E.vit < -.7 ? -1 : 1); m.dir = borne(-e2 * 2.4, -1, 1); return; }
        m.dir = borne(-e * 2.4, -1, 1); let v = Math.abs(e) > 1.2 ? 1.5 : Math.abs(e) > .5 ? 6 : 30; if (S.i === S.route.length - 1) v = Math.min(v, 2.5 + d * .55); else { const s = S.route[S.i + 1], g = Math.abs(ecart(Math.atan2(s[0] - q[0], s[1] - q[1]), a)); v = Math.min(v, (g > .9 ? 5 : g > .45 ? 9 : 30) + d * .4); } const dv = v - E.vit; m.gaz = dv > 0 ? borne(dv * .5 + .2, 0, 1) : 0; m.frein = dv < -1.5 ? borne(-dv * .25, 0, 1) : 0;
      } else if (T) { /* À l'arrêt : caisse légèrement de biais face à la menace, pour épaissir l'avant. */
        const a = Math.atan2(T.E.p[0] - p[0], T.E.p[2] - p[2]) + (N.ruse > .5 ? (S.humeur > .5 ? .38 : -.38) : 0), e = ecart(a, cap); m.dir = Math.abs(e) > .12 ? borne(-e * 1.8, -1, 1) : 0; m.frein = .5;
      } else m.frein = .4;
      const veut = Math.abs(m.gaz) > .25; S.bloque = veut && Math.abs(E.vit) < .5 && !c.chenille ? S.bloque + dt : Math.max(0, S.bloque - dt * 2); if (S.bloque > 1.6) { S.bloque = 0; S.degage = entre(1, 1.8); S.vire = alea() < .5 ? -.8 : .8; S.but = null; S.route = null; S.tPlan = S.degage + .1; }
    }

    function viser(dt, m) {
      const T = S.cible; m.tir = false; if (!T) { const a = c.agresseur?.vivant && X.t - c.agresse < 5 ? c.agresseur.E.p : S.route && S.route[Math.min(S.route.length - 1, S.i + 1)]; const q = a ? (a.length === 3 ? a : [a[0], A.sol(a[0], a[1]) + 1.5, a[1]]) : [0, A.sol(0, 0) + 1.5, 0]; m.vise = [q[0], q[1] + .5, q[2]]; return; }
      S.depuis += dt; const d = dist(E.p, T.E.p[0], T.E.p[2]); if ((S.tErr -= dt) <= 0) { S.tErr = entre(.7, 1.5); const r = N.erreur * d * .01 * (1 + .6 / (1 + S.depuis)); S.ex = entre(-1, 1) * r * 1.6; S.ey = entre(-1, 1) * r * .7; S.zone = alea() < N.zones ? 1 : 0; }
      /* Où viser : le bas de caisse de face, le milieu de caisse de côté, la tourelle si elle seule dépasse. */
      const l = X.lignes[c.id * 8 + T.id] || 0, f = Math.abs(ecart(Math.atan2(E.p[0] - T.E.p[0], E.p[2] - T.E.p[2]), Math.atan2(T.E.avant[0], T.E.avant[2]))); let y = 1.2, z = 0; if (l === 1) { y = T.D.axe[1] + .4; z = T.D.axe[2]; } else if (S.zone && f < .6) { y = .68; z = T.D.caisse[2] - .4; } else if (S.zone) { y = 1.15; z = f > 2.4 ? -T.D.caisse[2] + .4 : -1; }
      const q = X.point(T, 0, y, z), tv = d / Combat.REGLES.vObus, V = T.E.v; m.vise = [q[0] + V[0] * tv + S.ex, q[1] + S.ey, q[2] + V[2] * tv + S.ex * .4];
      if (c.recharge > 0 || S.depuis < N.reaction || !l) return; const P = X.pointer(c); if (P.char && P.char.equipe === c.equipe && P.char.vivant) return; const w = c.D.precision, net = c.dispersion < w * (d < 45 ? 3.2 : 1.7 + (1 - N.ruse)); if (!net) return; const allure = Math.hypot(V[0], V[2]) > 3;
      if (P.char === T && (P.chance > .25 || S.depuis > 5 || N.ruse < .5)) { m.tir = true; S.depuis = Math.min(S.depuis, 4); } else if (allure && P.genre !== 'epave' && c.tw < .012 && P.t > d - 6 && !P.char) m.tir = true;
    }
    /* Appelé à chaque pas de jeu. */
    function penser(dt) {
      const m = c.cmd; if (!c.vivant || X.fin) { m.gaz = m.dir = 0; m.frein = 1; m.tir = false; return; } choisir -= dt; if (choisir <= 0) { choisir = .3; choisirCible(); }
      if ((S.tPlan -= dt) <= 0) { S.tPlan = entre(1.6, 3.2) + (S.route ? 1 : 0); planifier(); } if (S.cible && c.recharge > c.D.recharge * c.facteurRecharge - dt * 1.5 && N.ruse > .5) S.tPlan = Math.min(S.tPlan, .15);
      conduire(dt, m); viser(dt, m); if (c.fumigenes && c.pv < c.D.pv * .4 && S.cible && c.recharge > 2 && X.t - (c.agresse ?? -9) < 1.5 && alea() < dt * N.ruse * 2) m.fumee = true;
    }
    let choisir = 0; return { penser, S, N };
  }
  return { creer, NIVEAUX };
})();
