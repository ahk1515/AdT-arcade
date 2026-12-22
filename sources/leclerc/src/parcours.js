/* ===== PARCOURS =====
   Chaque parcours est une suite de tronçons, lue comme un carnet de route.
   virage : a en degrés (+ à droite), r rayon. fosse : w largeur. mur : h hauteur.
   montee / descente : h dénivelé, pente (0,6 = 60 %). devers : cote 1 = penché à droite.
   temps : secondes pour 3, 2 et 1 chevrons. */
const PARCOURS = [
  { nom: 'Prise en main', lumiere: 'jour', meteo: 'Temps clair, terrain sec', graine: 3, cap: 20, texte: 'Sentez le poids des 56 tonnes : virages, bosses et premier saut.', temps: [58, 70, 92],
    troncons: [{ t: 'droit', l: 40 }, { t: 'virage', a: 50, r: 34 }, { t: 'droit', l: 14 }, { t: 'bosses', n: 5, pas: 9, h: .48 }, { t: 'droit', l: 16 }, { t: 'virage', a: -80, r: 30 }, { t: 'montee', h: 7, pente: .28 }, { t: 'droit', l: 12 }, { t: 'virage', a: -45, r: 40 }, { t: 'descente', h: 6, pente: .25 }, { t: 'droit', l: 22 }, { t: 'saut', h: 1.3 }, { t: 'droit', l: 24 }, { t: 'virage', a: 70, r: 28 }, { t: 'rondins', n: 4, pas: 2.6 }, { t: 'chicane', n: 3 }, { t: 'droit', l: 30 }] },
  { nom: 'Fossés et murs', lumiere: 'jour', meteo: 'Ciel couvert, terrain sec', graine: 8, cap: -30, texte: 'Le Leclerc franchit 3 m de vide et grimpe 1 m de béton. De face, et sans brutalité.', temps: [67, 82, 108],
    troncons: [{ t: 'droit', l: 34 }, { t: 'fosse', w: 1.8 }, { t: 'virage', a: -55, r: 32 }, { t: 'mur', h: .55 }, { t: 'virage', a: 80, r: 30 }, { t: 'fosse', w: 2.4 }, { t: 'droit', l: 8 }, { t: 'rondins', n: 6, pas: 2.2, r: .3 }, { t: 'virage', a: 60, r: 26 }, { t: 'mur', h: .8 }, { t: 'droit', l: 20 }, { t: 'virage', a: -90, r: 30 }, { t: 'ornieres', n: 5, pas: 8, h: .7 }, { t: 'droit', l: 14 }, { t: 'fosse', w: 3 }, { t: 'virage', a: -40, r: 34 }, { t: 'mur', h: 1 }, { t: 'droit', l: 24 }] },
  { nom: 'Boue et gué', lumiere: 'brume', meteo: 'Pluie fine, sol détrempé', graine: 14, cap: 60, texte: 'La boue freine et fait glisser. Dans l’eau, avancez sans faire de vague.', temps: [71, 86, 112],
    troncons: [{ t: 'droit', l: 34 }, { t: 'boue', l: 30 }, { t: 'virage', a: 60, r: 34, boue: 1 }, { t: 'ornieres', n: 6, pas: 7.5, h: .8 }, { t: 'droit', l: 16 }, { t: 'gue', l: 44, p: .8 }, { t: 'droit', l: 14 }, { t: 'virage', a: -85, r: 32 }, { t: 'boue', l: 30 }, { t: 'virage', a: -50, r: 40 }, { t: 'montee', h: 6, pente: .35 }, { t: 'droit', l: 10 }, { t: 'descente', h: 7, pente: .35 }, { t: 'droit', l: 14 }, { t: 'gue', l: 52, p: 1.1, berge: 11 }, { t: 'droit', l: 10 }, { t: 'virage', a: 75, r: 30, boue: 1 }, { t: 'boue', l: 44 }, { t: 'droit', l: 20 }] },
  { nom: 'Les crêtes', lumiere: 'dore', meteo: 'Soleil rasant', graine: 21, cap: 0, texte: 'Pente à 60 %, dévers à 30 % et sauts de crête. Prenez votre élan.', temps: [67, 82, 108],
    troncons: [{ t: 'droit', l: 40 }, { t: 'montee', h: 9, pente: .45 }, { t: 'droit', l: 8 }, { t: 'virage', a: 65, r: 34 }, { t: 'devers', l: 52, pente: .3, cote: 1 }, { t: 'droit', l: 8 }, { t: 'descente', h: 9, pente: .5 }, { t: 'droit', l: 30 }, { t: 'montee', h: 14, pente: .6 }, { t: 'droit', l: 12 }, { t: 'virage', a: -95, r: 30 }, { t: 'saut', h: 1.7 }, { t: 'droit', l: 16 }, { t: 'devers', l: 48, pente: .3, cote: -1 }, { t: 'virage', a: -60, r: 34 }, { t: 'descente', h: 13, pente: .55 }, { t: 'droit', l: 22 }, { t: 'saut', h: 2 }, { t: 'droit', l: 30 }] },
  { nom: 'Tir en marche', lumiere: 'jour', meteo: 'Temps clair, vent faible', graine: 33, cap: 15, texte: 'La caisse saute, le canon reste sur la cible. Tirez sans vous arrêter.', temps: [48, 66, 92], cibles: 8,
    troncons: [{ t: 'droit', l: 60 }, { t: 'bosses', n: 4, pas: 11, h: .6 }, { t: 'virage', a: 45, r: 50 }, { t: 'droit', l: 40 }, { t: 'fosse', w: 2.2 }, { t: 'droit', l: 20 }, { t: 'virage', a: -70, r: 40 }, { t: 'ornieres', n: 6, pas: 9, h: .6 }, { t: 'droit', l: 30 }, { t: 'saut', h: 1.6 }, { t: 'droit', l: 40 }, { t: 'virage', a: -60, r: 45 }, { t: 'bosses', n: 6, pas: 8, h: .5 }, { t: 'droit', l: 40 }, { t: 'virage', a: 50, r: 40 }, { t: 'droit', l: 40 }] },
  { nom: 'Raid de nuit', lumiere: 'nuit', meteo: 'Nuit claire, phares de combat', graine: 47, cap: -50, texte: 'Tout le terrain, de nuit. Écoutez le chef de char, il voit plus loin que vous.', temps: [80, 100, 130], cibles: 5,
    troncons: [{ t: 'droit', l: 40 }, { t: 'virage', a: 60, r: 32 }, { t: 'fosse', w: 2.6 }, { t: 'droit', l: 14 }, { t: 'montee', h: 10, pente: .55 }, { t: 'droit', l: 14 }, { t: 'devers', l: 44, pente: .28, cote: -1 }, { t: 'virage', a: -75, r: 30 }, { t: 'descente', h: 10, pente: .5 }, { t: 'droit', l: 16 }, { t: 'gue', l: 46, p: 1 }, { t: 'droit', l: 12 }, { t: 'virage', a: -65, r: 32, boue: 1 }, { t: 'boue', l: 34 }, { t: 'mur', h: .9 }, { t: 'droit', l: 20 }, { t: 'virage', a: 80, r: 34 }, { t: 'bosses', n: 6, pas: 8.5, h: .55 }, { t: 'droit', l: 14 }, { t: 'saut', h: 1.6 }, { t: 'droit', l: 16 }, { t: 'fosse', w: 3 }, { t: 'chicane', n: 2 }, { t: 'droit', l: 30 }] },
];
/* Ce que dit le chef de char : nom, conseil, et vitesse conseillée (km/h). */
const ANNONCES = {
  bosses: T => ['Bosses', 'Levez le pied, sinon le char rebondit', T.h > .5 ? 24 : 30],
  ornieres: T => ['Ornières croisées', 'La suspension travaille, restez droit', 34],
  fosse: T => [`Fossé de ${String(T.w).replace('.', ',')} m`, 'Bien en face, avec de l’élan', T.w > 2.7 ? 34 : 28],
  mur: T => [`Mur de ${T.h >= 1 ? '1 m' : Math.round(T.h * 100) + ' cm'}`, 'Au pas : posez les chenilles, poussez', T.h > .95 ? 12 : T.h > .7 ? 16 : 24],
  gue: T => [`Gué, ${String(T.p).replace('.', ',')} m d’eau`, 'Entrez doucement, gardez les gaz', T.p > .9 ? 26 : 32],
  boue: T => ['Boue', 'De l’élan, et pas de coup de volant', 48],
  montee: T => [`Montée à ${Math.round(T.pente * 100)} %`, T.pente > .4 ? 'Pleins gaz, prenez de l’élan' : 'Gardez les gaz', 60],
  descente: T => [`Descente à ${Math.round(T.pente * 100)} %`, 'Relâchez les gaz, freinez avant', T.pente > .4 ? 30 : 42],
  devers: T => [`Dévers à ${Math.round(T.pente * 100)} %`, T.cote > 0 ? 'Ça tire à droite, contrez à gauche' : 'Ça tire à gauche, contrez à droite', 42],
  saut: T => ['Saut', 'Restez droit, gaz constant', T.h > 1.8 ? 42 : 48],
  rondins: T => ['Rondins', 'Allure modérée', 30],
};
