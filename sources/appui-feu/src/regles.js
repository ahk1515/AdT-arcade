/* ===== RÈGLES D'EMPLOI =====
   Ce fichier porte tout le contenu pédagogique : les moyens, ce qu'ils savent faire,
   et le jugement rendu sur chaque choix. Il ne dépend ni de l'affichage ni de la 3D.
   Chiffres publics : ministère des Armées (defense.gouv.fr, terremag, fiches LPM). Les durées
   et les distances de sûreté du jeu sont volontairement simplifiées. */
const MOYENS = {
  drone: { nom: 'Drone', long: 'Drone de l’infanterie', arme: 'Infanterie', touche: 1, delai: 5, pause: 5, stock: Infinity,
    force: 'Voir ce que vous ne voyez pas.', pour: ['Derrière une crête, une ferme, un bois', 'Identifier avant de tirer'], contre: ['Il ne détruit rien : il renseigne'],
    chiffres: [['Rayon d’action', '3 à 4 km'], ['Autonomie', '30 à 45 min']], retenir: 'Je ne vois pas, ou je ne suis pas sûr : drone.' },
  mortier: { nom: 'Mortier', long: 'Mortier de 120 mm sur Griffon (MEPAC)', arme: 'Artillerie', touche: 2, delai: 6, pause: 9, stock: 6,
    force: 'Il tire en cloche, vite, au profit de ceux qui sont au contact.', pour: ['Groupes légers à découvert', 'Ce qui se cache derrière un obstacle'], contre: ['Blindage lourd et béton', 'Cible qui roule', 'Amis ou habitants tout près'],
    chiffres: [['Portée', '8 à 13 km'], ['Cadence', '10 coups/min']], retenir: 'Léger, immobile, même caché : mortier.' },
  artillerie: { nom: 'Artillerie', long: 'Canon CAESAR de 155 mm', arme: 'Artillerie', touche: 3, delai: 11, pause: 14, stock: 3,
    force: 'Une grande puissance, sur une grande zone, très loin.', pour: ['Batterie, dépôt, position étendue', 'Défense sol-air'], contre: ['Cible qui roule : elle sera partie', 'Amis ou habitants à proximité'],
    chiffres: [['Portée', 'jusqu’à 40 km'], ['Calibre', '155 mm']], retenir: 'Loin, étendu, immobile : artillerie.' },
  char: { nom: 'Char', long: 'Char Leclerc', arme: 'Cavalerie', touche: 4, delai: 7, pause: 13, stock: 4,
    force: 'Il encaisse, bouge et enchaîne des tirs directs précis.', pour: ['Plusieurs blindés qui attaquent', 'Point fortifié, tir précis près des amis'], contre: ['Ce qu’il ne voit pas', 'Un blindé embusqué qui l’attend'],
    chiffres: [['Canon', '120 mm, 4 000 m'], ['Cadence', '6 coups/min']], retenir: 'Plusieurs blindés en vue : char.' },
  missile: { nom: 'Missile', long: 'Missile Akeron MP', arme: 'Infanterie', touche: 5, delai: 2.5, pause: 6, stock: 4,
    force: 'Un coup, un blindé. Discret, il frappe par le dessus.', pour: ['Un blindé isolé ou embusqué', 'Une cible de grande valeur'], contre: ['Un groupe dispersé : un seul coup, une seule cible', 'Ce que personne n’éclaire'],
    chiffres: [['Portée', '4 000 m'], ['Vitesse', 'environ 200 m/s']], retenir: 'Un seul blindé, posé : missile.' },
  helico: { nom: 'Hélicoptère', long: 'Hélicoptère Tigre', arme: 'Aviation légère (ALAT)', touche: 6, delai: 8, pause: 18, stock: 3,
    force: 'Il arrive vite, voit d’en haut et suit ce qui roule.', pour: ['Convoi en mouvement', 'Blindés loin ou derrière la crête'], contre: ['Défense sol-air : la détruire d’abord'],
    chiffres: [['Vitesse', '280 km/h'], ['Canon 30 mm', '2 500 m'], ['Missiles', '8 000 m']], retenir: 'Ça roule, loin ou caché : hélicoptère.' },
};

/* Natures de contact. blindage : 0 aucun, 1 léger, 2 lourd, 3 béton. */
const NATURES = {
  leger: { nom: n => `${n} robots légers`, blindage: 0, engin: 'robotLeger' }, char: { nom: n => n > 1 ? `${n} robots chars` : 'Un robot char', blindage: 2, engin: 'charRobot' },
  convoi: { nom: n => `Convoi de ${n} camions`, blindage: 1, engin: 'camionRobot' }, depot: { nom: n => `Dépôt : ${n} camions à l’arrêt`, blindage: 1, engin: 'camionRobot' },
  batterie: { nom: n => `Batterie de ${n} obusiers`, blindage: 1, engin: 'obusierRobot' }, solair: { nom: () => 'Défense sol-air', blindage: 1, engin: 'solairRobot' },
  bunker: { nom: () => 'Position fortifiée', blindage: 3, engin: 'bunker' },
  civil: { nom: () => 'Habitants', blindage: 0, neutre: true }, ami: { nom: () => 'Griffon amis', blindage: 1, ami: true },
};
const SURETE = { mortier: 130, artillerie: 260 };        // écart minimal avec amis ou habitants, en mètres de jeu

/* Le jugement. c = ce que l'observateur sait du contact :
   { nature, n, mobile, vue, eclaire (drone au-dessus), amis, civils (distances), solair (menace active) }
   Rend note 3 idéal, 2 efficace, 1 mal adapté, 0 sans effet, -1 faute ; et une phrase qui l'explique. */
function juger(moyen, c) {
  const N = NATURES[c.nature], b = N.blindage, r = (note, dire) => ({ note, dire }), pres = Math.min(c.amis ?? 1e9, c.civils ?? 1e9), quiPres = (c.civils ?? 1e9) < (c.amis ?? 1e9) ? 'des habitants' : 'vos camarades';
  if (moyen === 'attendre') return N.neutre || N.ami ? r(3, N.ami ? 'Ce sont des amis. Identifier avant de tirer évite le tir fratricide.' : 'Des habitants. On ne tire que sur ce qu’on a identifié comme hostile.') : r(0, 'Ce contact est hostile : il faut le traiter.');
  if (N.ami) return r(-1, 'Tir sur des amis. Un doute sur l’identité ? Le drone, avant toute arme.'); if (N.neutre) return r(-1, 'Tir sur des habitants. Un doute sur l’identité ? Le drone, avant toute arme.');
  if (SURETE[moyen] && pres < SURETE[moyen]) return r(-1, `Trop près : ${quiPres} à ${Math.round(pres / 10) * 10} m. Il fallait un tir direct et précis.`);
  switch (moyen) {
    case 'mortier':
      if (c.mobile) return r(0, 'Trop tard : la cible roulait. Les obus tombent là où elle était.');
      if (b === 2) return r(0, 'Le mortier ne perce pas un blindage lourd. Il faut un missile ou un char.');
      if (b === 3) return r(0, 'Le béton protège du mortier. Il faut du 155 mm ou un tir direct.');
      if (c.nature === 'leger') return r(3, c.vue ? 'Groupe léger, immobile, à découvert : le mortier couvre la zone en quelques secondes.' : 'Tir en cloche : le mortier atteint ce qui se cache derrière l’obstacle.');
      if (c.nature === 'batterie' || c.nature === 'depot') return r(1, 'Effet partiel : la zone est trop étendue pour le mortier. L’artillerie a la puissance voulue.');
      return r(2, 'Efficace. L’artillerie, plus puissante, aurait été plus sûre.');
    case 'artillerie':
      if (c.mobile) return r(0, 'Trop tard : la cible roulait. Les obus tombent là où elle était.');
      if (b === 2) return r(1, 'Un char posté craint peu les éclats. Un missile l’aurait détruit d’un seul coup.');
      if (c.nature === 'leger') return r(2, 'Efficace, mais lourd. Le mortier suffisait, et il est plus rapide.');
      if (c.nature === 'bunker') return r(3, 'Position fortifiée, personne autour : le 155 mm écrase le béton.');
      if (c.nature === 'solair') return r(3, 'La défense sol-air est détruite à distance : le ciel est ouvert au Tigre.');
      return r(3, 'Objectif étendu et immobile : c’est le travail du 155 mm.');
    case 'char':
      if (!c.vue) return r(0, 'Le char tire droit devant lui : il ne peut pas toucher ce que l’obstacle lui cache.');
      if (c.embusque) return r(1, 'Le robot char attendait, posté : votre Leclerc a encaissé. Le missile frappe sans s’exposer.');
      if (b === 2 && c.n > 1) return r(3, 'Plusieurs blindés à découvert : le Leclerc enchaîne les tirs, même en roulant.');
      if (c.nature === 'bunker') return r(pres < 1e8 ? 3 : 2, pres < 1e8 ? 'Tir direct dans l’embrasure : la position tombe, rien n’est touché autour.' : 'Efficace. L’artillerie le faisait sans exposer le char.');
      if (c.nature === 'leger') return r(pres < SURETE.mortier ? 3 : 2, pres < SURETE.mortier ? 'Adversaire tout près des vôtres : seul un tir direct et précis convient.' : 'Efficace, mais le char s’expose. Le mortier faisait le travail de loin.');
      return r(2, c.mobile ? 'Efficace. Mais le Tigre rattrape mieux un convoi qui roule loin.' : 'Efficace, mais lent et exposé face à un objectif étendu.');
    case 'missile':
      if (!c.vue && !c.eclaire) return r(0, 'Personne n’éclaire la cible. Envoyez d’abord le drone.');
      if (c.nature === 'leger') return r(1, 'Un missile pour un seul robot léger : gaspillage. Contre un groupe, le mortier.');
      if (b === 2 && c.n === 1) return r(3, c.embusque ? 'Blindé posté : le missile le frappe par le dessus, sans exposer un char.' : 'Un blindé, un missile : un coup suffit.');
      if (b === 2) return r(1, 'Un missile, un seul char détruit. Contre plusieurs blindés, le Leclerc enchaîne.');
      if (c.nature === 'solair') return r(3, 'Cible unique et précieuse : un missile suffit, et le ciel est ouvert au Tigre.');
      if (c.nature === 'bunker') return r(2, 'Efficace : l’Akeron a un mode contre les infrastructures.');
      return r(1, 'Un seul véhicule détruit. Cet objectif compte plusieurs véhicules.');
    case 'helico':
      if (c.solair) return r(-1, 'Défense sol-air active : le Tigre a dû rompre. Détruisez-la d’abord.');
      if (c.nature === 'solair') return r(-1, 'Un Tigre face à une défense sol-air : c’est l’erreur à éviter.');
      if (c.nature === 'convoi') return r(3, 'Le Tigre rattrape le convoi et le suit du regard : aucun obus n’en ferait autant.');
      if (b === 2 && c.n > 1) return r(c.vue ? 2 : 3, c.vue ? 'Efficace. Au plus près, le char fait aussi bien et reste sur place.' : 'Blindés derrière la crête : le Tigre passe par-dessus.');
      if (b === 2) return r(2, 'Efficace, mais un seul missile au sol suffisait.');
      if (b === 3) return r(1, 'Peu d’effet sur le béton. Artillerie ou char.');
      if (c.nature === 'leger') return r(2, 'Efficace au canon de 30 mm. Mais le mortier était disponible, et moins exposé.');
      return r(2, 'Efficace, mais l’artillerie traitait toute la zone d’un coup.');
  }
  return r(0, '');
}
/* Combien d'unités tombent, pour une note donnée. */
function effet(moyen, c, note) {
  if (note <= 0) return 0; if (moyen === 'missile') return 1; if (note >= 2) return moyen === 'char' || moyen === 'helico' ? Math.min(c.n, 4) : c.n; return c.nature === 'char' && c.n === 1 ? (moyen === 'char' ? 1 : 0) : Math.max(1, Math.floor(c.n / 3));
}
const meilleurs = c => Object.keys(MOYENS).filter(m => m !== 'drone' && juger(m, c).note === 3);
if (typeof module !== 'undefined') module.exports = { MOYENS, NATURES, SURETE, juger, effet, meilleurs };
