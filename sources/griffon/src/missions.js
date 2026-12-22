/* ===== MISSIONS =====
   secteur : direction des robots en degrés par rapport à l'avant (+ = gauche).
   feu : secondes entre deux tirs adverses.
   etoiles : robots à neutraliser pour 1, 2 et 3 étoiles. */
const MISSIONS = [
  { nom: 'Prise en main', texte: "Le Griffon est à l'arrêt. Neutralisez les robots adverses et couvrez le groupe qui avance.", trajet: 'route', depart: 240, sens: 1, vitesse: 0, secteur: 80, ouverture: 40, distance: [50, 120], types: [1, 0, 0, 0], pietons: 3, griffons: 0, feu: 4.4, lumiere: 'jour', etoiles: [8, 14, 20] },
  { nom: 'En avant', texte: "La colonne avance. Les robots ouvrent le feu : visez d'abord ceux qui clignotent.", trajet: 'route', depart: 14, sens: 1, vitesse: 4.5, secteur: 0, ouverture: 40, distance: [55, 140], types: [.6, .4, 0, 0], pietons: 4, griffons: 1, feu: 2.8, lumiere: 'jour', etoiles: [8, 14, 20] },
  { nom: 'De flanc', texte: "Vous longez la ligne de contact. Appuyez les groupes à pied, et gare aux drones.", trajet: 'route', depart: 14, sens: 1, vitesse: 4.5, secteur: 85, ouverture: 38, distance: [55, 140], types: [.4, .3, .3, 0], pietons: 5, griffons: 1, feu: 2.6, lumiere: 'dore', etoiles: [8, 14, 20] },
  { nom: 'Tout-terrain', texte: "La piste secoue, les alliés progressent par bonds. Vérifiez avant chaque tir.", trajet: 'piste', depart: 14, sens: 1, vitesse: 4.2, secteur: 70, ouverture: 42, distance: [50, 130], types: [.3, .3, .3, .1], pietons: 7, griffons: 2, feu: 2.3, lumiere: 'jour', etoiles: [7, 12, 18] },
  { nom: 'Convoi dans la brume', texte: 'La brume avale tout à courte distance. Passez en IR, puis vérifiez les silhouettes.', conseil: 'Brume : passez en IR', trajet: 'route', depart: 466, sens: -1, vitesse: 4.5, secteur: 60, ouverture: 46, distance: [45, 120], types: [.3, .3, .2, .2], pietons: 8, griffons: 3, feu: 2.2, lumiere: 'brume', etoiles: [7, 12, 18] },
  { nom: 'Nuit noire', texte: 'Sans lune, la vue jour ne montre que des lueurs. En IL ou en IR, vous verrez aussi vos alliés.', conseil: 'Nuit : passez en IL ou en IR', trajet: 'route', depart: 14, sens: 1, vitesse: 4.5, secteur: 75, ouverture: 42, distance: [45, 115], types: [.35, .3, .2, .15], pietons: 8, griffons: 2, feu: 2.3, lumiere: 'nuit', etoiles: [6, 11, 16] },
];
