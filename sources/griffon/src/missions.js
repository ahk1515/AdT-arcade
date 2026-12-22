/* ===== OPÉRATION CRÉCERELLE =====
   Six phases, de l'aube à la nuit.
   secteur : direction du contact, en degrés par rapport à l'avant (+ = gauche).
   feu : secondes entre deux tirs adverses. etoiles : seuils d'évaluation (robots neutralisés). */
const OPERATION = 'Opération Crécerelle';
const MISSIONS = [
  { nom: 'Prise de poste', heure: '06 h 10', meteo: 'Ciel couvert, visibilité bonne', texte: 'Tenez la crête pendant que le premier groupe se déploie.',
    ordre: ['Des robots adverses ont été repérés dans la vallée. Aucun civil dans la zone.', 'Depuis la crête, tenez le secteur gauche et couvrez le déploiement du premier groupe.', 'Le groupe est devant vous. Identifiez avant chaque tir.'],
    trajet: 'route', depart: 240, sens: 1, vitesse: 0, secteur: 80, ouverture: 40, distance: [50, 125], types: [1, 0, 0, 0], pietons: 3, griffons: 0, feu: 4.6, lumiere: 'jour', etoiles: [9, 16, 24] },
  { nom: 'Axe Nord', heure: '06 h 40', meteo: 'Ciel couvert, visibilité bonne', texte: "Ouvrez la route à la colonne jusqu'au carrefour.",
    ordre: ['La colonne quitte la crête par la route. L’adversaire tient les abords.', "Ouvrez l'axe jusqu'au carrefour, à 400 mètres.", "Un robot qui s'illumine s'apprête à tirer : traitez-le en premier."],
    trajet: 'route', depart: 14, sens: 1, vitesse: 4.6, secteur: 0, ouverture: 40, distance: [55, 140], types: [.6, .4, 0, 0], pietons: 4, griffons: 1, feu: 3, lumiere: 'jour', etoiles: [9, 16, 24] },
  { nom: 'Flanc de vallée', heure: '07 h 25', meteo: 'Soleil rasant, brume de chaleur', texte: 'Longez la ligne de contact et appuyez les groupes à pied.',
    ordre: ["Le contact s'étend sur votre gauche. Des drones appuient l'adversaire.", 'Longez la vallée et appuyez les deux groupes, qui progressent par bonds.', 'Les groupes traversent votre champ de tir. Gardez votre calme.'],
    trajet: 'route', depart: 14, sens: 1, vitesse: 4.6, secteur: 85, ouverture: 38, distance: [55, 140], types: [.4, .3, .3, 0], pietons: 5, griffons: 1, feu: 2.8, lumiere: 'dore', etoiles: [9, 16, 24] },
  { nom: 'Piste des Crêtes', heure: '09 h 50', meteo: 'Ciel couvert, sol défoncé', texte: "Contournez par la piste et rejoignez le point d'appui.",
    ordre: ['La route est coupée. La colonne passe par la piste.', "Rejoignez le point d'appui avec deux Griffon et deux groupes à pied.", "La caisse bouge, l'image aussi. Tirez entre deux secousses."],
    trajet: 'piste', depart: 14, sens: 1, vitesse: 4.4, secteur: 70, ouverture: 42, distance: [50, 130], types: [.3, .3, .3, .1], pietons: 7, griffons: 2, feu: 2.5, lumiere: 'jour', etoiles: [8, 15, 22] },
  { nom: 'Retour dans la brume', heure: '17 h 30', meteo: 'Brume épaisse, visibilité 80 m', texte: 'Ramenez le convoi. Sans infrarouge, vous êtes aveugle.', conseil: 'Visibilité réduite : passez en IR',
    ordre: ["La brume s'est levée. L'adversaire en profite pour s'approcher.", 'Ramenez le convoi au point de départ.', 'En IR, le brassard bleu ne se voit plus. Reconnaissez les silhouettes.'],
    trajet: 'route', depart: 466, sens: -1, vitesse: 4.6, secteur: 60, ouverture: 46, distance: [45, 120], types: [.3, .3, .2, .2], pietons: 8, griffons: 3, feu: 2.5, lumiere: 'brume', etoiles: [8, 15, 22] },
  { nom: 'Nuit noire', heure: '22 h 15', meteo: 'Nuit sans lune', texte: 'Dernière percée, tous feux éteints.', conseil: 'Nuit : passez en IL ou en IR',
    ordre: ["Dernière tentative adverse. Elle vient de l'ouest.", 'Franchissez la crête tous feux éteints, avec les deux groupes.', 'En vue jour, vous ne verrez que des lueurs, pas vos alliés.'],
    trajet: 'route', depart: 14, sens: 1, vitesse: 4.6, secteur: 75, ouverture: 42, distance: [45, 115], types: [.35, .3, .2, .15], pietons: 8, griffons: 2, feu: 2.6, lumiere: 'nuit', etoiles: [7, 14, 20] },
];
