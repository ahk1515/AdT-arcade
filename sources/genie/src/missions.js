/* ===== MISSIONS : lieux, étapes, textes =====
   z : vers l'avant, le long de la route. x : à gauche. temps : [trois chevrons, deux chevrons], en secondes. */
const MISSIONS = (() => {
  const { lisse, bruit, borne } = Outils;
  const rue = (z0, z1, d = 13.5) => { const L = []; for (let z = z0, i = 0; z <= z1; z += 15, i++) for (const s of [-1, 1]) if ((i * 2 + (s > 0 ? 1 : 0)) % 7 !== 3) L.push([s * (d + (i % 3) * .8), z + s * 2, Math.PI / 2 + (i % 2) * .06, 11 + (i % 3) * 1.5, i % 2 ? 5.6 : 6.8, 7.4]); return L; };
  const bosquet = (x0, z0, x1, z1, n, g) => { const a = Outils.tirage(g), L = []; for (let i = 0; i < n; i++) L.push([a.entre(x0, x1), a.entre(z0, z1), a() < .7 ? 1 : 0, a.entre(1.1, 1.7)]); return L; };
  const BOIS = [[-80, 58, -44, 122], [-14, 70, 16, 118], [44, 62, 80, 128], [-36, 0, -8, 34], [24, -6, 56, 30]];
  return [
    {
      nom: 'Ouvrir la route', engin: 'griffon', metier: 'Ouverture d’itinéraire', lumiere: 'jour', temps: [185, 250],
      texte: 'Un convoi de vivres vous suit vers Val-Clair. Roulez doucement, repérez ce qui n’est pas normal et choisissez le bon moyen.',
      savoir: 'Le système d’ouverture d’itinéraire miné travaille à 15 ou 20 km/h et peut ouvrir plus de 100 km de piste dans la journée. Aller vite, ici, c’est ne plus rien voir.',
      lieu: { graine: 3, z0: -40, z1: 560, pentes: 7, vallee: 30, route: [[0, -200], [0, 0], [16, 80], [-14, 170], [-34, 250], [6, 330], [34, 400], [10, 480], [0, 540], [0, 900]], coupures: [{ z: 425, w: 3.6, p: 1.6 }], maisons: rue(515, 575, 15).map(([x, ...r]) => [x, ...r]), hameaux: 4 },
      colonne: ['camion', 'croix', 'camion', 'griffon'], depart: 0,
      etapes: [{ t: 'itineraire', fin: 520, points: [{ z: 58, c: 1.1, g: 'terre' }, { z: 112, c: -6.2, g: 'habitant', revele: 5 }, { z: 158, c: 4.4, g: 'sac' }, { z: 222, c: 0, g: 'abattis' }, { z: 292, c: -4.6, g: 'bidon' }, { z: 352, c: -1.3, g: 'terre' }, { z: 425, c: 0, g: 'ponceau' }, { z: 478, c: 4.5, g: 'caisse' }] }],
    },
    {
      nom: 'Dégager la rue', engin: 'ebg', metier: 'Appui à la mobilité', lumiere: 'dore', temps: [115, 170],
      texte: 'La grand-rue de Val-Clair est bloquée. À la lame pour les gravats et les épaves, au bras pour les troncs et le béton : l’ambulance attend.',
      savoir: 'L’engin blindé du génie pèse 42 tonnes. Sa lame fait 3,55 m de large, et son bras soulève jusqu’à 4 tonnes.',
      lieu: { graine: 5, z0: -30, z1: 190, pentes: 2, vallee: 24, demi: 4.6, route: [[0, -300], [0, 0], [0, 60], [3, 110], [0, 160], [0, 500]], maisons: rue(14, 122, 15), hameaux: 2, vide: [[-24, -10, 24, 140]] },
      colonne: ['croix', 'griffon', 'croix'], depart: -8,
      etapes: [{ t: 'deblai', z0: 18, z1: 116, objets: [['gravats', 1, 26], ['gravats', -1.6, 30], ['epave', 1.8, 40], ['bloc', -1.4, 47], ['tronc', .6, 55], ['gravats', -2, 63], ['epave', 1, 69], ['bloc', 2.4, 76], ['bloc', -.6, 78], ['gravats', 3, 86], ['tronc', 2, 93], ['epave', 3.6, 101], ['gravats', 1, 107], ['bloc', 4.6, 110]] }],
    },
    {
      nom: 'Jeter un pont', engin: 'sprat', metier: 'Franchissement d’assaut', lumiere: 'jour', temps: [60, 95],
      texte: 'Le pont a sauté. Mesurez la brèche, choisissez la bonne longueur, présentez-vous bien droit et lancez : les chars passeront sur votre travail.',
      savoir: 'À deux, sans sortir de la cabine, l’équipage du SPRAT pose un pont de 26 m en 10 minutes environ. Un char Leclerc peut y rouler.',
      lieu: { graine: 8, z0: -50, z1: 220, pentes: 3, vallee: 34, route: [[-10, -300], [-8, -30], [0, 20], [0, 70], [0, 110], [12, 170], [12, 500]], coupures: [{ z: 70, w: 19, p: 6.5 }], hameaux: 3, vide: [[-34, 30, 40, 100]] },
      colonne: ['leclerc', 'leclerc', 'griffon', 'griffon'], depart: -4,
      etapes: [{ t: 'pont', c: 0 }],
    },
    {
      nom: 'Dompter le fleuve', engin: 'efa', metier: 'Franchissement de l’avant', lumiere: 'aube', temps: [190, 270],
      texte: 'Pas de pont sur la Lauze ? Vous l’apportez. Mettez à l’eau trois engins amphibies et amarrez-les bout à bout malgré le courant.',
      savoir: 'L’EFA roule, flotte et navigue. Seul, il sert de bac ; assemblés, plusieurs EFA forment un pont pour des véhicules de 70 tonnes.',
      lieu: { graine: 11, z0: -40, z1: 230, pentes: 1.5, vallee: 30, route: [[0, -300], [0, 0], [0, 80], [0, 160], [-10, 220], [-10, 500]], rivieres: [{ z: 80, w: 50, p: 3, rampes: [{ x: 24, w: 9 }, { x: 0, w: 8 }] }], plats: [{ x: 18, z: 26, rx: 20, rz: 10, bord: 10, terre: .7 }], hameaux: 3, vide: [[-30, 0, 44, 160]] },
      colonne: ['leclerc', 'griffon', 'leclerc', 'griffon'], depart: 12,
      etapes: [{ t: 'fleuve', r: 0, n: 3, courant: -1 }],
    },
    {
      nom: 'Protéger le camp', engin: 'egame', metier: 'Aide au déploiement', lumiere: 'dore', temps: [210, 300],
      texte: 'Un hôpital de campagne s’installe. Poussez la terre pour élever les merlons, puis creusez l’abri du char qui le gardera.',
      savoir: 'Le bouteur EGAME est l’un des premiers engins déployés : 13,5 tonnes, une lame de 3 m et un seul sapeur aux commandes.',
      lieu: { graine: 14, z0: -60, z1: 130, pentes: 1.2, vallee: 26, demi: 3, route: [[-64, -300], [-52, -30], [-46, 40], [-52, 100], [-60, 400]], plats: [{ x: 0, z: 16, rx: 40, rz: 44, bord: 22, terre: .55 }], chantier: [-32, 0, 32, 64], hameaux: 3, camp: 1 },
      depart: 4, etapes: [{ t: 'terrasse', merlons: [[-14, 39, -2, 39, .95], [7, 39, 19, 39, .95]], tas: [[-11.5, 30, 17], [-4.5, 30, 17], [9.5, 30, 17], [16.5, 30, 17]], fosse: [24, 22, 5, 8, -.85], garde: 'leclerc' }],
    },
    {
      nom: 'Barrer la vallée', engin: 'barrage', metier: 'Contre-mobilité', lumiere: 'aube', temps: [60, 120],
      texte: 'Une colonne adverse descend vers Val-Clair. Façonnez le terrain : fossés, abattis et barbelés, sous la garde de vos chars. Tenez jusqu’aux renforts.',
      savoir: 'Un obstacle que personne ne surveille se contourne ou se démonte. Un obstacle battu par les feux arrête vraiment.',
      lieu: { graine: 17, z0: -60, z1: 190, sansRoute: 1, pentes: 1.5, vallee: 8, route: [[0, -400], [0, 700]], chantier: [-96, -32, 96, 160], maille: 1, boise: 1, hameaux: 0, arbres: BOIS.flatMap((b, i) => bosquet(...b, Math.round((b[2] - b[0]) * (b[3] - b[1]) / 26), 50 + i)), maisons: rue(-58, -34, 14), vide: [[-96, -32, 96, 160]],
        forme(x, z, h, S, { profil }) { const y = profil(0); let v = y + (bruit(x * .05, z * .05) - .5) * 1.2 + lisse(74, 130, Math.abs(x)) * 30; for (const [a, b, c, d] of BOIS) v += 2.2 * lisse(0, 9, Math.min(x - a, c - x, z - b, d - z)); const k = lisse(230, 420, Math.hypot(x, z - 60)); const p = Math.abs(x - Math.sin(z * .045) * 26 * lisse(-10, 60, z)); S.piste = Math.max(S.piste, .75 * (1 - lisse(1.8, 3.6, p + (bruit(x * .4, z * .4) - .5) * 2)) * (z < 170 ? 1 : 0)); return v * (1 - k) + (h + 4 * k) * k; } },
      bois: BOIS, depart: 0, etapes: [{ t: 'barrage', bois: BOIS, but: 140, budget: { fosse: 80, abattis: 4, barbele: 4, char: 2 } }],
    },
    {
      nom: 'Tenir la digue', engin: 'egame', metier: 'Secours aux populations', lumiere: 'pluie', temps: [166, 185],
      texte: 'La Lauze déborde et la digue est percée. Bouchez les brèches avant la crue : derrière vous, il y a un village.',
      savoir: 'Chaque année, les sapeurs aident les habitants après les inondations, les tempêtes ou les cyclones, comme à Mayotte en 2025.',
      lieu: { graine: 20, z0: -60, z1: 130, pentes: .6, vallee: 14, demi: 3, route: [[-70, -300], [-62, -40], [-62, 30], [-84, 60], [-160, 90], [-400, 300]], chantier: [-64, -32, 64, 64], hameaux: 0, fond: -.8, sansHerbe: (x, z) => z > 6 && z < 50 && bruit(x * .22 + 9, z * .22) < .72, maisons: [[-34, -22, .1, 12, 5.6, 7], [-17, -26, 0, 11, 3.8, 7], [-1, -21, -.1, 13, 5.6, 7.5], [16, -25, .1, 11, 5.4, 7], [32, -21, .05, 12, 3.8, 7], [-26, -44, 0, 12, 5.6, 7], [8, -44, .1, 12, 5.6, 7], [28, -46, 0, 11, 5.6, 7]], vide: [[-70, -34, 70, 130]],
        forme(x, z, h, S, { profil }) { const y = profil(0), loin = lisse(120, 240, Math.abs(x)) + lisse(130, 210, z) + lisse(60, 140, -z), k = Math.min(1, loin); let v = y + (bruit(x * .08, z * .08) - .5) * .25 - .35 * (1 - lisse(-20, 14, z)); const d = Math.abs(z - 34), trou = Math.min(Math.abs(x + 17), Math.abs(x - 16)); v += 1.75 * (1 - lisse(1.6, 5, d)) * lisse(3.6, 6.4, trou); v -= 3.2 * lisse(48, 62, z) * (1 - lisse(112, 128, z)); S.boue = Math.max(S.boue, lisse(46, 54, z) * (1 - lisse(120, 130, z)) * (1 - k)); return v * (1 - k) + (h + 1.5 * k) * k; } },
      depart: 6, etapes: [{ t: 'crue', domaine: [-60, -42, 60, 66], digue: 34, breches: [[-17, 34, 8], [16, 34, 8]], tas: [[-20, 24, 20], [-14, 23.5, 20], [13, 24, 20], [19, 23.5, 20]], faible: 38 }],
    },
    {
      nom: 'La grande manœuvre', engin: 'ebg', metier: 'Tous sapeurs', lumiere: 'aube', temps: [330, 450],
      texte: 'Une brigade entière attend derrière vous. Dégagez, pontez, franchissez : quand le dernier véhicule passe, c’est votre victoire.',
      savoir: '« Parfois détruire, souvent construire, toujours servir » : c’est la devise du génie.',
      lieu: { graine: 23, z0: -40, z1: 330, pentes: 2, vallee: 34, route: [[0, -300], [0, 0], [0, 50], [0, 105], [0, 150], [0, 215], [0, 270], [14, 320], [14, 700]], coupures: [{ z: 105, w: 10.5, p: 5 }], rivieres: [{ z: 205, w: 34, p: 3, rampes: [{ x: 20, w: 9 }, { x: 0, w: 8 }], berge: 50 }], plats: [{ x: 14, z: 162, rx: 16, rz: 8, bord: 8, terre: .7 }], hameaux: 3, vide: [[-26, 140, 40, 270]] },
      colonne: ['leclerc', 'griffon', 'croix', 'leclerc', 'camion', 'griffon'], depart: -6,
      etapes: [{ t: 'deblai', z0: 14, z1: 62, objets: [['gravats', 1, 22], ['tronc', -1, 30], ['bloc', 1.6, 38], ['epave', -1.2, 44], ['gravats', 1.4, 50], ['tronc', .4, 57]] }, { t: 'pont', c: 0, zd: 74 }, { t: 'fleuve', r: 0, n: 2, courant: 1 }],
    },
  ];
})();
/* Fiches de l'album « Les métiers du génie ». */
const METIERS = [
  ['Sapeur de combat', 'Il marche avec l’infanterie et les chars. Il ouvre la voie, dégage les obstacles et renforce le terrain.'],
  ['Pontonnier', 'Ponts d’assaut, bacs et ponts flottants : grâce à lui, la rivière n’arrête plus personne.'],
  ['Conducteur d’engins', 'Bouteur, pelle, niveleuse : il bâtit pistes, abris et remblais, en opération comme après une catastrophe.'],
  ['Spécialiste de la fouille', 'Il explore bâtiments, galeries et itinéraires, avec méthode, pour trouver ce qui est caché.'],
  ['Démineur', 'Formé pendant des années, il intervient sur les munitions et les pièges. Tous les autres balisent et l’attendent.'],
  ['Plongeur du génie', 'Il reconnaît les berges et le fond des rivières avant le passage des véhicules.'],
  ['Bâtisseur', 'Eau, électricité, routes, voies ferrées, bâtiments : il rend un lieu habitable en quelques jours.'],
  ['Sapeur-sauveteur', 'La brigade de sapeurs-pompiers de Paris et les unités de la sécurité civile appartiennent aussi au génie.'],
];
/* Ce que l'on peut croiser sur l'itinéraire. rep : le bon choix. */
const INDICES = {
  terre: { nom: 'Terre fraîchement remuée', vu: 'Une tache plus sombre sur la piste, sans trace de roue.', rep: 'robot', bien: 'Le robot confirme le danger. Zone balisée, spécialistes prévenus : on passe au large.', danger: 1, signal: 1 },
  sac: { nom: 'Sac abandonné', vu: 'Personne autour, juste au bord de la route.', rep: 'robot', bien: 'Le robot s’approche à notre place. Doute levé : le sac est vide.', danger: 1, signal: .6 },
  bidon: { nom: 'Bidon couché', vu: 'Il semble posé là exprès, face à la piste.', rep: 'robot', bien: 'Doute levé : c’est une vieille épave. Une minute perdue vaut mieux qu’un accident.', danger: 1, signal: 1 },
  caisse: { nom: 'Caisse isolée', vu: 'Neuve, sans propriétaire, à l’entrée du village.', rep: 'robot', bien: 'Le robot confirme le danger. La zone est balisée et le convoi dévié.', danger: 1, signal: .8 },
  abattis: { nom: 'Arbres en travers', vu: 'Les troncs sont coupés net : ce n’est pas la tempête.', rep: 'engin', bien: 'L’équipage reste sous blindage et l’EBG dégage les troncs.', danger: 1, signal: 0 },
  ponceau: { nom: 'Ponceau effondré', vu: 'La chaussée est coupée. Un camion chargé n’y passera pas.', rep: 'contourner', bien: 'Une déviation est reconnue et balisée à travers champ.', danger: 1, signal: 0 },
  habitant: { nom: 'Un habitant fait signe', vu: 'Il s’arrête et lève la main.', rep: 'parler', bien: '« Ils ont creusé la nuit dernière, après le grand virage. » Le lieu est noté sur votre carte.', danger: 0, signal: 0 },
};
const MOYENS = { robot: ['Envoyer le robot', 'Il faut d’abord lever le doute à distance, sans exposer personne.'], engin: ['Appeler l’EBG', 'Un blindé avec lame et bras : idéal pour dégager, pas pour inspecter.'], contourner: ['Contourner', 'Contourner sans savoir, c’est risquer de tomber sur un second piège.'], parler: ['Aller lui parler', 'Il n’y a personne à qui parler ici.'] };

/* ===== Consignes avant le départ ===== */
const POSTE = { griffon: 'Vous conduisez un Griffon', ebg: 'Vous conduisez l’engin blindé du génie (EBG)', sprat: 'Vous conduisez le SPRAT, poseur de ponts', efa: 'Vous pilotez l’EFA, engin amphibie', egame: 'Vous conduisez l’EGAME, bouteur du génie', barrage: 'Vous commandez la section' };
const CONSIGNE = {
  itineraire: 'Roulez sous 15 km/h. L’écran de bord montre d’où vient l’écho. Quelque chose d’anormal ? Signalez-le, puis choisissez le bon moyen.',
  deblai: 'Poussez les gravats et les épaves sur les côtés. Pour un tronc ou un bloc de béton, prenez-le avec le bras.',
  pont: 'Avancez jusqu’au bord du vide, choisissez la longueur du pont, mettez-vous bien droit, puis lancez.',
  fleuve: 'Descendez dans l’eau, dépliez l’engin, puis placez-le doucement sur l’emplacement orange. Le courant vous pousse.',
  terrasse: 'Poussez les tas de terre jusqu’aux gabarits orange. Ils deviennent verts quand la hauteur est bonne.',
  barrage: 'Choisissez un moyen en bas de l’écran, puis tracez-le en travers de la vallée. La ligne rouge montre le chemin adverse.',
  crue: 'Poussez la terre dans les deux trous de la digue avant que l’eau monte. Une troisième brèche peut s’ouvrir.' };
/* [clavier, doigt, effet] */
const CMD = {
  base: [['↑ ↓ ← →', 'Manche à gauche', 'Conduire']], vue: ['C', 'Bouton caméra', 'Changer de vue'],
  itineraire: [['Espace', 'Signaler', 'Signaler ce qui est anormal']], deblai: [['R F', 'Flèches à droite', 'Lever ou baisser la lame'], ['Espace', 'Saisir', 'Prendre et déposer avec le bras']],
  pont: [['Espace', 'Caler, Poser', 'Caler l’engin, puis poser le pont'], ['R F', 'Flèches à droite', 'Avancer ou reculer le pont']], fleuve: [['Espace', 'Déployer', 'Déplier les flotteurs'], ['R F', 'Flèches à droite', 'Pivoter à gauche ou à droite']],
  terrasse: [['R F', 'Flèches à droite', 'Lever ou baisser la lame']], crue: [['R F', 'Flèches à droite', 'Lever ou baisser la lame']], barrage: [['1 2 3 4', 'Boutons du bas', 'Choisir un moyen'], ['Souris', 'Glisser', 'Tracer l’obstacle'], ['Espace', 'Tenir', 'Lancer la défense']] };
const AIDES = {
  itineraire: ['Avancez doucement et regardez les bas-côtés', 'L’écho orange de l’écran indique la direction'], robot: ['Avancez : le robot se dirige vers l’objet'], deblai: ['Lame à ras, poussez l’obstacle vers le côté', 'Suivez le repère orange'],
  pont: ['Avancez vers le bord, puis centrez-vous sur la bande orange'], fleuve: ['Avancez tout droit vers l’eau', 'Petites impulsions : l’engin glisse sur l’eau'], terrasse: ['Placez-vous derrière un tas, puis poussez vers le gabarit', 'Reculez loin avant chaque passe'], crue: ['Placez-vous derrière un tas, puis poussez vers la brèche'], barrage: ['Choisissez un moyen en bas'] };
