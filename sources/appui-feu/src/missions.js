/* ===== OPÉRATION BELVÉDÈRE =====
   Six phases, puis un mode sans fin. Chaque phase apporte un ou deux moyens nouveaux.
   Contact : nature, n (nombre), lieu [x, z], quand (secondes, ou plus tôt si tout est traité),
   delai (secondes avant qu'il n'agisse), voie + sens + part (cible qui roule), embusque,
   civils [x, z] (habitants proches), inconnu (trop loin pour être sûr : il faut le drone). */
const OPERATION = 'Opération Belvédère';
const POSTE_AMI = [6, 398];
/* Lieux vérifiés par les tests : à découvert, ou cachés depuis le poste d'observation. */
const LIEUX = {
  pre: { x: 165, z: 725, ou: 'dans le pré, à droite du village' }, champ: { x: -40, z: 800, ou: 'dans les champs, au centre de la vallée' }, est: { x: -430, z: 830, ou: 'dans les champs, à droite de la ferme' },
  lisiere: { x: -330, z: 985, ou: 'au pied de la crête, à droite' }, versant: { x: 60, z: 1010, ou: 'au pied de la crête, au centre' }, sommet: { x: -170, z: 1105, ou: 'sur la crête, à droite du centre' }, verger: { x: 330, z: 690, ou: 'devant le village' },
  nord: { x: 660, z: 1380, ou: 'loin derrière le village' }, plateau: { x: 210, z: 1790, ou: 'très loin, près de la route haute' }, pont: { x: 78, z: 462, ou: 'près du pont, tout près des nôtres' }, gue: { x: -78, z: 432, ou: 'au bord du ruisseau, tout près des nôtres' },
  ferme: { x: -284, z: 636, cache: 1, ou: 'derrière la ferme' }, revers: { x: -210, z: 1275, cache: 1, ou: 'derrière la crête' }, revers2: { x: -430, z: 1290, cache: 1, ou: 'derrière la crête, à droite' }, creux: { x: -20, z: 1262, cache: 1, ou: 'derrière la crête, au centre' },
};
const MISSIONS = [
  { nom: 'Premier regard', heure: '06 h 10', meteo: 'Ciel couvert, visibilité bonne', lumiere: 'jour', moyens: ['drone', 'mortier'], nouveaux: ['mortier', 'drone'], guide: 1,
    texte: 'Observez la vallée. Le mortier et le drone vous répondent.',
    ordre: ['Une section amie tient le pont. Des robots adverses arrivent dans la vallée.', 'Observez aux jumelles, identifiez, puis choisissez le moyen adapté.'],
    contacts: [{ nature: 'leger', n: 5, lieu: 'pre', delai: 95 }, { nature: 'leger', n: 5, lieu: 'ferme', delai: 90, quand: 70 }, { nature: 'civil', engin: 'tracteur', n: 1, voie: 'route', part: [.52, .3], vitesse: 5, quand: 125, delai: 60, inconnu: 1, ou: 'sur la route, vers le village' }, { nature: 'leger', n: 6, lieu: 'versant', quand: 165, delai: 70 }] },
  { nom: 'Blindés en vue', heure: '07 h 00', meteo: 'Soleil rasant', lumiere: 'dore', moyens: ['drone', 'mortier', 'missile', 'char'], nouveaux: ['missile', 'char'],
    texte: 'Un blindé posté, puis plusieurs qui attaquent. Pas la même réponse.',
    ordre: ['L’adversaire engage ses blindés. Certains attendent, postés. D’autres foncent sur le pont.', 'Un blindé isolé : le missile. Plusieurs blindés à découvert : le char.'],
    contacts: [{ nature: 'char', n: 1, lieu: 'lisiere', embusque: 1, delai: 75 }, { nature: 'char', n: 3, voie: 'route', part: [.5, .19], vitesse: 7, quand: 40, delai: 75, ou: 'sur la route, ils foncent vers le pont' }, { nature: 'leger', n: 5, lieu: 'champ', quand: 85, delai: 65 }, { nature: 'char', n: 1, lieu: 'sommet', embusque: 1, quand: 120, delai: 65 }] },
  { nom: 'Frapper loin', heure: '08 h 20', meteo: 'Ciel couvert, visibilité bonne', lumiere: 'jour', moyens: ['drone', 'mortier', 'artillerie', 'missile', 'char'], nouveaux: ['artillerie'],
    texte: 'Des obusiers tirent derrière la crête. Trouvez-les.',
    ordre: ['Des obus tombent sur la section. Les départs viennent de derrière la crête.', 'Le drone trouve, l’artillerie détruit. Attention à qui se trouve autour.'],
    contacts: [{ nature: 'batterie', n: 3, lieu: 'revers', delai: 55, repete: 22 }, { nature: 'depot', n: 5, lieu: 'plateau', quand: 60, delai: 80 }, { nature: 'leger', n: 4, lieu: 'pont', quand: 95, delai: 50 }, { nature: 'bunker', n: 1, lieu: 'sommet', quand: 130, delai: 65 }] },
  { nom: 'Ouvrir le ciel', heure: '10 h 45', meteo: 'Belle éclaircie', lumiere: 'jour', moyens: ['drone', 'mortier', 'artillerie', 'missile', 'char', 'helico'], nouveaux: ['helico'],
    texte: 'Le Tigre arrive. Mais le ciel n’est pas toujours libre.',
    ordre: ['Un convoi adverse roule sur la route haute. Un Tigre est en alerte derrière vous.', 'L’hélicoptère rattrape ce qui roule. Une défense sol-air active le ferait rompre.'],
    contacts: [{ nature: 'convoi', n: 4, voie: 'haute', part: [.27, .6], vitesse: 11, delai: 85, ou: 'sur la route haute, très loin' }, { nature: 'solair', n: 1, lieu: 'nord', quand: 50, delai: 90 }, { nature: 'char', n: 3, voie: 'creux', part: [.72, .2], vitesse: 5, quand: 62, delai: 90, ou: 'derrière la crête, bruit de chenilles' }, { nature: 'char', n: 1, lieu: 'est', quand: 125, embusque: 1, delai: 60 }] },
  { nom: 'Au milieu des habitants', heure: '15 h 30', meteo: 'Lumière chaude, légère brume', lumiere: 'dore', moyens: ['drone', 'mortier', 'artillerie', 'missile', 'char', 'helico'], nouveaux: [],
    texte: 'Le village est habité. Chaque tir se réfléchit.',
    ordre: ['Le village n’est pas évacué. Des amis circulent aussi dans la vallée.', 'Avant de tirer : qui est-ce, et qui se trouve autour ?'],
    contacts: [{ nature: 'bunker', n: 1, lieu: 'verger', civils: [395, 742], delai: 80 }, { nature: 'ami', n: 2, voie: 'ferme', part: [.75, .25], vitesse: 6, quand: 45, delai: 60, inconnu: 1, ou: 'sur le chemin de la ferme' }, { nature: 'leger', n: 4, lieu: 'gue', quand: 80, delai: 50 }, { nature: 'civil', engin: 'minibus', n: 1, voie: 'route', part: [.62, .38], vitesse: 8, quand: 115, delai: 55, inconnu: 1, ou: 'sur la route, au nord du village' }, { nature: 'batterie', n: 3, lieu: 'revers2', quand: 130, delai: 60, repete: 22 }] },
  { nom: 'La nuit', heure: '22 h 15', meteo: 'Nuit sans lune', lumiere: 'nuit', moyens: ['drone', 'mortier', 'artillerie', 'missile', 'char', 'helico'], nouveaux: [], conseil: 'Nuit : passez en infrarouge (IR)',
    texte: 'Tous les moyens, tous les pièges, et la chaleur pour seul indice.',
    ordre: ['L’adversaire lance tout ce qui lui reste, sous couvert de la nuit.', 'En infrarouge, ce qui est chaud apparaît en clair. Tenez le pont jusqu’au bout.'],
    contacts: [{ nature: 'solair', n: 1, lieu: 'plateau', delai: 90 }, { nature: 'char', n: 1, lieu: 'lisiere', embusque: 1, quand: 25, delai: 70 }, { nature: 'char', n: 3, voie: 'route', part: [.5, .19], vitesse: 7, quand: 60, delai: 75, ou: 'sur la route, ils foncent vers le pont' }, { nature: 'leger', n: 5, lieu: 'ferme', quand: 85, delai: 65 }, { nature: 'convoi', n: 4, voie: 'haute', part: [.27, .6], vitesse: 11, quand: 120, delai: 85, ou: 'sur la route haute, très loin' }, { nature: 'civil', engin: 'minibus', n: 1, voie: 'route', part: [.62, .38], vitesse: 8, quand: 150, delai: 55, inconnu: 1, ou: 'sur la route, au nord du village' }, { nature: 'leger', n: 4, lieu: 'pont', quand: 175, delai: 50 }] },
  { nom: 'Alerte sans fin', heure: 'À toute heure', meteo: 'Les contacts arrivent de plus en plus vite', lumiere: 'jour', moyens: ['drone', 'mortier', 'artillerie', 'missile', 'char', 'helico'], nouveaux: [], infini: 1,
    texte: 'Tenez le plus longtemps possible. Visez votre record.', ordre: ['L’adversaire revient sans cesse, de plus en plus vite.', 'Les moyens se réapprovisionnent peu à peu. Tenez tant que la section tient.'], contacts: [] },
];
/* Tirage pour le mode sans fin : le contact k, sur un lieu libre. */
function tirerContact(k, libre, hasard = Math.random) {
  const T = [['leger', ['pre', 'champ', 'est', 'versant', 'ferme', 'creux'], 5], ['char1', ['lisiere', 'sommet', 'est', 'champ'], 1], ['chars', 'route', 3], ['batterie', ['revers', 'revers2'], 3], ['depot', ['plateau'], 5], ['convoi', 'haute', 4], ['solair', ['nord', 'plateau'], 1], ['bunker', ['sommet', 'versant'], 1], ['bunkerCivils', ['verger'], 1], ['pres', ['pont', 'gue'], 4], ['charsCaches', 'creux', 3], ['civil', 'route', 1], ['ami', 'ferme', 2]];
  const d = Math.max(34, 72 - k * 1.6);
  for (let i = 0; i < 60; i++) {
    const [t, l, n] = T[Math.floor(hasard() * Math.min(T.length, 4 + k))], voie = typeof l === 'string', lieu = voie ? 'voie-' + l : l[Math.floor(hasard() * l.length)]; if (!libre(lieu)) continue; const c = { n, delai: d }; if (!voie) c.lieu = lieu;
    if (t === 'char1') return { ...c, nature: 'char', embusque: 1 }; if (t === 'chars') return { ...c, nature: 'char', voie: 'route', part: [.5, .19], vitesse: 7, delai: 75, ou: 'sur la route, ils foncent vers le pont' }; if (t === 'charsCaches') return { ...c, nature: 'char', voie: 'creux', part: [.72, .2], vitesse: 5, delai: 80, ou: 'derrière la crête, bruit de chenilles' };
    if (t === 'convoi') return { ...c, nature: 'convoi', voie: 'haute', part: [.27, .6], vitesse: 11, delai: 80, ou: 'sur la route haute, très loin' }; if (t === 'bunkerCivils') return { ...c, nature: 'bunker', civils: [395, 742] }; if (t === 'pres') return { ...c, nature: 'leger', delai: Math.max(34, d - 14) };
    if (t === 'civil') return { ...c, nature: 'civil', engin: hasard() < .5 ? 'tracteur' : 'minibus', voie: 'route', part: [.62, .38], vitesse: 7, delai: 55, inconnu: 1, ou: 'sur la route, au nord du village' }; if (t === 'ami') return { ...c, nature: 'ami', voie: 'ferme', part: [.75, .25], vitesse: 6, delai: 55, inconnu: 1, ou: 'sur le chemin de la ferme' };
    return { ...c, nature: t, repete: t === 'batterie' ? 22 : 0 };
  } return null;
}
/* Clairières : chaque lieu, et le couloir d'observation quand il doit être visible. */
function degagerLieux() {
  for (const l of Object.values(LIEUX)) { Terrain.clairieres.push({ x: l.x, z: l.z, r: 26 }); if (!l.cache) for (const u of [28, 52, 76, 100, 126, 152, 180]) { const d = Math.hypot(l.x, l.z); Terrain.clairieres.push({ x: l.x * (1 - u / d), z: l.z * (1 - u / d), r: 15 }); } }
  Terrain.clairieres.push({ x: POSTE_AMI[0], z: POSTE_AMI[1], r: 32 }, { x: 395, z: 742, r: 12 }, { x: 150, z: 285, r: 30 });
}
if (typeof module !== 'undefined') module.exports = { MISSIONS, LIEUX, tirerContact };
