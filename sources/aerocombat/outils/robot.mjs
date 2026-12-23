// Fait jouer un pilote automatique sur les sept missions, sans affichage : node outils/robot.mjs [mission] [bavard]
import { readFileSync as r } from 'fs';
const src = ['relief', 'vol', 'partie', 'missions'].map(n => r(new URL(`../src/${n}.js`, import.meta.url), 'utf8')).join('\n');
const { Relief: R, Vol: V, MISSIONS, ARMES, creerPartie } = new Function(src + ';return{Relief,Vol,MISSIONS,ARMES,creerPartie}')();
const seule = process.argv[2], bavard = process.argv[3]; let ko = 0;
/* Le robot joue comme un débutant appliqué : il suit la flèche, choisit l'arme conseillée et lâche ses leurres à temps. */
function jouer(P, m) {
  const S = P.S, E = S.heli, T = P.etape(), b = T.but?.(P) || { x: E.x, z: E.z + 300, r: 0 }; let c;
  if (S.proj.some(p => p.g === 'solair' && !p.leurre && p.cible === 0 && p.d < 520)) P.leurrer();
  if (S.tireur) { const o = P.sabord(), e = P.vifs('assaut').filter(e => e.visible).sort((a, z) => P.dist(a, R.LIEUX.ferme) - P.dist(z, R.LIEUX.ferme))[0]; c = { av: 0, lat: 0, glis: 0, coll: 0 }; if (e && !S.tireur.surchauffe) { let t = 0, X, Y, Z; for (let i = 0; i < 4; i++) { X = e.x + Math.sin(e.cap) * e.allant * t - o[0] - E.vx * t; Z = e.z + Math.cos(e.cap) * e.allant * t - o[2] - E.vz * t; Y = e.y + .9 - o[1] - E.vy * t + 4.9 * t * t; t = Math.hypot(X, Y, Z) / 780; } const l = Math.hypot(X, Y, Z), F = V.avant(E); if ((X * F[1] - Z * F[0]) / l > .2 && S.tireur.chaleur < .85) { c.feu = 1; c.dir = [X / l, Y / l, Z / l]; } } return c; }
  if (T.observer) { const l = P.groupe(T.g).filter(e => !e.identifie), v = l.find(e => e.visible); S.cible = v?.id || 0; S.regard = 1; m.h ??= 16; if (S.alerte > .5) m.cache = 1; if (S.alerte < .05) m.cache = 0; m.h = m.cache ? Math.max(9, m.h - .4) : v ? m.h : Math.min(62, m.h + .06); return V.pilote(E, { x: b.x, z: b.z, h: m.h, v: 20 }); } m.h = undefined;
  if (b.cible && E.type === 'tigre') {
    const v = S.ents.filter(e => e.camp === 'ennemi' && e.pv > 0 && e.visible).sort((a, z) => P.dist(a) - P.dist(z)); let e = v.find(e => e.type === 'solair') || v.find(e => T.g === undefined || e.g === T.g) || v[0]; S.cible = e?.id || 0; const d = e ? P.dist(e) : 1e9; if (e) { let a = P.conseil(e); if (!S.mun[a]) a = 'canon'; if (S.arme !== a) S.arme = a; }
    const A = ARMES[S.arme], bon = e && d < A.portee * .85; if (bon) { c = V.pilote(E, { x: E.x, z: E.z, h: 34, v: 10, cap: Math.atan2(e.x - E.x, e.z - E.z) }); if (A.mini && d < A.mini) c.av = -.6; c.feu = 1; } else c = V.pilote(E, { x: b.x, z: b.z, h: 38, v: 42 }); return c;
  }
  if (T.poser) { c = V.pilote(E, { x: b.x, z: b.z, h: 13, v: 62, poser: 1 }); if (S.k.fini) c = { av: 0, lat: 0, glis: 0, coll: 1 }; return c; }
  if (T.treuil) return V.pilote(E, { x: b.x + S.vent[0] * -.1, z: b.z, h: 20, v: 30 }); if (!T.but) return { av: .2, lat: 0, glis: 0, coll: 1 };
  return V.pilote(E, { x: b.x, z: b.z, h: 13, v: 60 });
}
MISSIONS.forEach((M, n) => {
  if (seule && +seule !== n + 1) return; const P = creerPartie(n, { aide: true }), m = {}; let t = 0, et = -1; const dt = 1 / 60, temps = [];
  while (!P.S.fini && t < 900) { if (P.S.etape !== et) { et = P.S.etape; temps.push(t.toFixed(0)); m.h = undefined; m.cache = 0; } P.pas(jouer(P, m), dt); t += dt; for (const e of P.evenements()) if (bavard && ['radio', 'avis', 'detruit', 'touche', 'missile', 'fin', 'leurree', 'identifie'].includes(e.n)) console.log(`  ${t.toFixed(1)} ${e.n} ${e.qui || ''} ${e.texte || e.type || e.cause || e.nom || ''} ${e.force ? e.force.toFixed(0) : ''}`); if (!isFinite(P.S.heli.x)) { console.log('NaN'); break; } }
  const S = P.S; if (S.fini !== 'reussi') ko++; console.log(`${n + 1} ${M.nom} : ${S.fini || 'BLOQUÉ'} ${S.cause} en ${t.toFixed(0)} s, étape ${S.etape}/${M.etapes.length} [${temps.join(' ')}], pv ${S.heli.pv.toFixed(0)}, ${P.bilan().map(b => b.ok ? '▲' : '·').join('')} ${JSON.stringify(S.stats, (k, v) => typeof v === 'number' ? Math.round(v * 10) / 10 : v)} vie ${S.vie?.toFixed(0)} sante ${S.sante.toFixed(0)} allie ${S.allie?.pv.toFixed(0)}`);
});
process.exit(ko ? 1 : 0);
