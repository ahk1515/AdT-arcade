// Fait jouer des équipages de l'ordinateur les uns contre les autres, sans affichage : node outils/equilibre.mjs [parties] [niveau] [arène] [niveau du second camp]
import { readFileSync as r } from 'fs';
const lire = (d, L) => L.map(n => r(new URL(`../${d}/${n}.js`, import.meta.url), 'utf8')).join('\n');
const src = lire('../leclerc/src', ['relief', 'physique']) + '\n' + lire('src', ['chars', 'arene', 'combat', 'ia']);
const { Arene, Combat, Equipage, CHARS, ORDRE_CHARS } = new Function(src + ';return{Arene,Combat,Equipage,CHARS,ORDRE_CHARS}')();
const NB = +(process.argv[2] || 2), niveau = +(process.argv[3] ?? 1), niveau2 = +(process.argv[5] ?? niveau), G = {}, F = {}; let ko = 0, total = 0, duree = 0, camp = [0, 0, 0], debut = Date.now();
const jouer = (arene, parts, graine, chacun) => {
  arene.remettre(); const X = Combat.creer({ arene, participants: parts, graine, chacun }), ia = X.chars.map(c => Equipage.creer(X, c, c.equipe === 1 ? niveau2 : niveau, graine)), dt = 1 / 60, chemin = X.chars.map(() => 0), av = X.chars.map(c => [...c.E.p]);
  while (!X.fin && X.t < 330) { ia.forEach(e => e.penser(dt)); X.pas(dt / 2); X.pas(dt / 2); X.evts.length = 0; X.chars.forEach((c, i) => { const p = c.E.p; if (!p.every(isFinite)) throw Error('position perdue : ' + c.nom + ' t=' + X.t); chemin[i] += Math.hypot(p[0] - av[i][0], p[2] - av[i][2]); av[i] = [...p]; }); }
  X.chemin = chemin; return X;
};
const seule = process.argv[4];
for (let m = 0; m < Arene.CARTES.length; m++) {
  if (seule !== undefined && +seule !== m) continue;
  const arene = Arene.creer(m), S = { n: 0, t: 0, tirs: 0, touches: 0, perces: 0, km: 0 }; console.log(`${arene.D.nom} : ${arene.solides.length} obstacles, ${arene.cellules.length} cases`);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i !== j) for (let k = 0; k < NB; k++) {
    const D = arene.DEPARTS.camps, a = ORDRE_CHARS[i], b = ORDRE_CHARS[j], X = jouer(arene, [{ type: a, equipe: 0, depart: D[0][k % 2] }, { type: b, equipe: 1, depart: D[1][k % 2] }], 100 * m + 10 * i + j + k * 1000), g = X.fin?.gagnant;
    camp[g === 0 ? 0 : g === 1 ? 1 : 2]++; for (const [t, w] of [[a, g === 0], [b, g === 1]]) { G[t] ||= [0, 0]; G[t][1]++; if (w) G[t][0]++; } F[X.fin?.raison || 'aucune'] = (F[X.fin?.raison || 'aucune'] || 0) + 1; total++; S.n++; S.t += X.t; X.chars.forEach((c, q) => { S.tirs += c.stats.tirs; S.touches += c.stats.touches; S.perces += c.stats.perces; S.km += X.chemin[q]; if (X.chemin[q] < 40) { console.log('  immobile :', c.nom, 'graine', k, a, b, X.chemin[q].toFixed(0)); ko++; } });
  }
  console.log(`  ${S.n} duels, ${(S.t / S.n).toFixed(0)} s en moyenne, ${(S.tirs / S.n / 2).toFixed(1)} tirs par char, ${(100 * S.touches / S.tirs).toFixed(0)} % au but, ${(100 * S.perces / S.touches).toFixed(0)} % percent, ${(S.km / S.n / 2).toFixed(0)} m parcourus`);
}
console.log('Victoires :', Object.entries(G).map(([k, [a, b]]) => `${k} ${(100 * a / b).toFixed(0)} %`).join(', '), '| fins :', JSON.stringify(F), '| camps', camp.join('/'), `| ${((Date.now() - debut) / total).toFixed(0)} ms par partie`);
process.exit(ko ? 1 : 0);
