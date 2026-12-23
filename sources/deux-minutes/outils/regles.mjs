// Essais des règles, sans affichage : node outils/regles.mjs
import { readFileSync as r } from 'fs';
const L = n => r(n, 'utf8'), { Regles: R, NIVEAUX, Conduite, Outils } = new Function(['../genie/src/outils.js', '../genie/src/conduite.js', 'src/regles.js', 'src/lieux.js'].map(L).join('\n') + ';return{Regles,NIVEAUX,Conduite,Outils}')();
let ko = 0; const ok = (n, v, d = '') => { console.log((v ? '  ok  ' : 'ÉCHEC ') + n + (d !== '' ? ` (${d})` : '')); if (!v) ko++; }, dt = 1 / 30, faux = { position: { set() { } }, rotation: { set() { } } };
const auto = (type, [x, z, c]) => Conduite.creer(type, faux, x, z, c), sol = () => 0;
const va = (e, p) => { const a = Outils.ecart(Math.atan2(p.x - e.x, p.z - e.z), e.cap); return { gaz: Math.abs(a) > .6 ? .5 : 1, dir: Outils.borne(-a * 2.4, -1, 1) }; }, stop = { gaz: 0, dir: 0 };

/* 1. La radio */
{ const G = R.radio(), e = auto('griffon', NIVEAUX[0].depart); while (!G.fini && G.t < 200) G.pas(dt, true, e); ok('radio : tout dire sans bouger, on est détruit avant la fin', !G.fini.gagne && G.faits === 3, `${G.t.toFixed(0)} s, ${G.faits} messages`); }
{ const G = R.radio(), e = auto('griffon', NIVEAUX[0].depart); let but = null; while (!G.fini && G.t < 200) { const m = G.menace.sur(e, 3); if (m && m.reste < 9 && !but) but = { x: e.x, z: e.z + 70 }; if (but && (R.loin(e, but) < 14)) but = null; const c = but ? va(e, but) : stop; Conduite.avancer(e, c, dt, sol); G.pas(dt, !but, e); } ok('radio : parler puis bouger, on gagne', G.fini?.gagne && R.chevrons(0, G) === 3, `${G.t.toFixed(0)} s, ${G.menace.A.length} repérage`); }
{ const G = R.radio(), e = auto('griffon', NIVEAUX[0].depart); let but = null; while (!G.fini && G.t < 300) { if (G.rep > .85 && !but) but = { x: e.x, z: e.z + 64 }; if (but && R.loin(e, but) < 10) but = null; Conduite.avancer(e, but ? va(e, but) : stop, dt, sol); G.pas(dt, !but, e); } ok('radio : messages courts, jamais repéré', G.fini?.gagne && !G.menace.A.length, `${G.t.toFixed(0)} s`); }
{ const G = R.radio(), e = { x: 0, z: 0, v: 5 }; for (let i = 0; i < 300; i++) G.pas(dt, true, e); ok('radio : rien ne passe en roulant', G.dit1 === 0 && G.rep === 0); }

/* 2. Le poste de commandement */
const jouerPoste = f => { const G = R.poste(NIVEAUX[1].sites); while (!G.fini && G.t < 400) { f(G); G.pas(dt); } return G; };
const ondes = G => { for (const d of G.file) if (d.etat === 'attente') { G.repondre(d, 'ondes'); break; } };
{ const G = jouerPoste(ondes); ok('poste : tout laisser allumé, on est détruit', !G.fini.gagne && G.fini.raison === 'frappe', `${G.t.toFixed(0)} s, ${G.traitees} réponses`); }
{ const G = jouerPoste(() => { }); ok('poste : ne rien faire, on perd', !G.fini.gagne); }
{ const G = jouerPoste(G => { for (const k in G.src) if (G.src[k]) G.basculer(k); if (!G.moto) for (const d of G.file) if (d.etat === 'attente') { G.repondre(d, 'moto'); break; } }); ok('poste : la moto seule ne suffit pas à tout traiter', G.ratees > 0 || !G.fini.gagne, `${G.ratees} ratées`); }
{ const G = jouerPoste(G => { if (G.src.tel) G.basculer('tel'); if (G.etat !== 'pret') return; const m = G.menace.sur(G.ici); if (m && m.reste < 12 && !G.moto) return G.demenager(); const seul = m && m.reste < 20; if (!G.moto && !seul) { const d = G.file.filter(d => d.etat === 'attente').at(-1); if (d && G.file.length > 1) G.repondre(d, 'moto'); } ondes(G); const d = G.envoi; for (const k of ['radio', 'sat']) if (G.src[k] && d?.moyen !== k) G.basculer(k); if (!d && G.src.groupe) G.basculer('groupe'); }); ok('poste : éteindre, moto, déménager, on gagne', G.fini?.gagne && R.chevrons(1, G) >= 2, `${G.t.toFixed(0)} s, ${G.ratees} ratée, ${G.demenagements} déménagement`); }

/* 3. Le CAESAR */
{ const N = NIVEAUX[2], G = R.canon(N), s = N.sites[0], e = auto('caesar', [s.x, s.z, 0]); while (!G.fini && G.t < 200) { G.pas(dt, e); G.agir(); } ok('CAESAR : tout tirer sur place, on est détruit', !G.fini.gagne && G.reste > 0, `${G.t.toFixed(0)} s, ${G.tires} coups`); }
for (const [nom, max] of [['cinq coups puis partir', 5], ['trois coups puis partir', 3]]) {
  const N = NIVEAUX[2], G = R.canon(N), e = auto('caesar', N.depart); let vus = 0; while (!G.fini && G.t < 400) { let c = stop; if (G.etat === 'route') { const m = G.menace.sur(e, 4), L = G.S.filter(s => !s.utilise && !G.menace.sur(s, 0)).sort((a, b) => R.loin(a, e) - R.loin(b, e)), s = L[0]; let b = s; if (G.drone.suit) { vus++; b = N.abris.slice().sort((a, b) => R.loin(a, e) - R.loin(b, e))[0]; if (R.loin(b, e) < 5) b = null; } if (b && (R.loin(b, e) > 7)) { c = va(e, b); if (R.loin(b, e) < 20) c.gaz *= .5; } else if (!G.drone.suit) G.agir(); if (!G.reste) c = { gaz: 1, dir: 0 }; } else if (G.etat === 'pret') { if (G.site.tirs >= max || !G.reste || G.drone.suit && !G.site.tirs || (G.menace.sur(e)?.reste ?? 99) < 12) G.replier(); else G.agir(); } Conduite.avancer(e, c, dt, sol); G.pas(dt, e); }
  ok(`CAESAR : ${nom}, on gagne`, G.fini?.gagne, `${G.t.toFixed(0)} s, ${G.sites} emplacements, ${R.chevrons(2, G)} chevrons, suivi ${(vus * dt).toFixed(0)} s`); }
process.exit(ko ? 1 : 0);
