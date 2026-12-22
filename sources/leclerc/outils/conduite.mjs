// Fait rouler le pilote automatique sur chaque parcours, sans affichage : node outils/conduite.mjs [audace] [parcours]
import { readFileSync as r } from 'fs';
const src = ['relief', 'parcours', 'physique'].map(n => r(new URL(`../src/${n}.js`, import.meta.url), 'utf8')).join('\n');
const { Relief, PARCOURS, Physique, Pilote } = new Function(src + ';return{Relief,PARCOURS,Physique,Pilote}')();
const audace = +(process.argv[2] || 1), seul = process.argv[3]; let ko = 0;
PARCOURS.forEach((P, n) => {
  if (seul !== undefined && +seul !== n) return; const R = Relief.creer(P).tout(), C = Physique.creer(R), E = C.E; C.placer(6); let t = 0, chocs = [], air = 0, vmax = 0, lent = 0, bloque = '', portes = 0, pl = 0; const dt = 1 / 120, par = {};
  while (t < 240 && E.s < R.long - 34) { C.pas(dt, Pilote.conduire(R, E, audace)); t += dt; const T = R.V.L[R.V.tr[Math.max(0, Math.min(R.V.n - 1, Math.round(E.s / R.PAS)))]].t, q = par[T] ||= { g: 0, v: 0, n: 0 }; q.g = Math.max(q.g, E.g); q.v += E.vit; q.n++; if (E.choc) chocs.push(T + ' ' + E.choc.toFixed(1)); air = Math.max(air, E.air); vmax = Math.max(vmax, E.vit); lent = Math.abs(E.vit) < .3 && t > 3 ? lent + dt : 0; while (portes < R.portes.length && E.s >= R.portes[portes].s) { if (Math.abs(E.t) > 5) pl++; portes++; } if (lent > 5 || E.renverse > 2 || !isFinite(E.p[1])) { bloque = `BLOQUÉ à ${E.s.toFixed(0)} m (${T}), t ${E.t.toFixed(1)}, haut ${E.haut[1].toFixed(2)}`; ko++; break; } }
  console.log(`${n + 1} ${P.nom} : ${t.toFixed(1)} s, max ${(vmax * 3.6).toFixed(0)} km/h, saut ${air.toFixed(2)} s, portes ratées ${pl}, chocs [${chocs.join(', ')}] ${bloque}`);
  console.log('   ' + Object.entries(par).map(([k, q]) => `${k} ${(q.v / q.n * 3.6).toFixed(0)}km/h ${q.g.toFixed(1)}g`).join(' | '));
});
process.exit(ko ? 1 : 0);
