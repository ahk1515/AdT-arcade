/* ===== LIEUX ET TEXTES des trois niveaux =====
   x : à gauche, z : vers l'avant. */
const NIVEAUX = (() => {
  const rue = (z0, z1) => { const L = []; for (let z = z0, i = 0; z <= z1; z += 16, i++) for (const s of [-1, 1]) L.push([s * (15 + (i % 3)), z + s * 2, Math.PI / 2 + (i % 2) * .06, 11 + (i % 3) * 1.5, i % 2 ? 5.6 : 6.8, 7.4]); return L; };
  /* Un abri : des arbres serrés en fer à cheval, ouverts vers la route. */
  const fer = ([x, z]) => { const s = Math.sign(x) || 1, L = []; for (let i = 0; i < 9; i++) { const a = -1.4 + i * .35, r = 7.4 + (i % 2) * 2.6; L.push([x + s * Math.cos(a) * r, z + Math.sin(a) * r, i % 3 ? 0 : 1, 1.35 + (i % 3) * .16]); } return L; };
  const abris = [[-28, 62], [34, 94], [-36, 163], [34, 210], [-26, 266]], canons = [[26, 34], [-34, 112], [38, 152], [-30, 214], [34, 268]], postes = [[10, 10], [-46, 128], [40, 236]];
  const xz = L => L.map(([x, z]) => ({ x, z }));
  return [
    {
      nom: 'La radio', titre: ['La radio'], lumiere: 'jour', bouton: 'Parler',
      texte: 'Un village doit être évacué. Passez quatre messages pour faire partir les camions.',
      but: ['Passez 4 messages', 'Arrêtez-vous et gardez le bouton Parler appuyé.'], consignes: [['ZQSD ou flèches', 'Pouce gauche', 'Conduire'], ['Espace, sans lâcher', 'Bouton Parler', 'Parler à la radio, à l’arrêt']],
      regle: 'Parlez peu, puis bougez.', astuce: 'La jauge monte quand vous parlez. Si elle est pleine, vous êtes repéré : vous avez deux minutes pour sortir du cercle.',
      lecon: 'Une radio se repère de loin, même si personne ne comprend ce que vous dites. Passez un message court, puis changez de place.',
      savoir: 'Votre téléphone aussi signale sa présence en permanence. C’est pour cela que les soldats l’éteignent près du front.',
      lieu: { graine: 4, z0: -40, z1: 250, pentes: 4, vallee: 16, route: [[0, -400], [0, -20], [12, 60], [-10, 140], [0, 215], [0, 700]], maisons: rue(232, 284), eglise: [-34, 262, .4], hameaux: 2, vide: [[-9, -14, 9, 20]] }, depart: [0, 0, 0], camions: 226,
      paroles: ['Ici Griffon. La route du nord est libre. Le premier camion peut partir, une ambulance l’attend au carrefour.', 'Ici Griffon. Deuxième camion, prenez les familles de l’école. Roulez doucement après le virage.', 'Ici Griffon. Il reste des habitants près de l’église. Envoyez le troisième camion, nous gardons la route.', 'Ici Griffon. Dernier camion, vous pouvez partir. Le village est vide. Merci à tous, terminé.'],
    },
    {
      nom: 'Le poste de commandement', titre: ['Le poste de', 'commandement'], lumiere: 'dore',
      texte: 'Tout le monde a besoin de vous. Répondez aux demandes avant qu’il ne soit trop tard.',
      but: ['Répondez à 11 demandes', 'Par les ondes, c’est rapide. Par la moto, c’est lent.'], consignes: [['Clic', 'Toucher', 'Répondre, allumer, éteindre'], ['Clic', 'Toucher', 'Déménager le poste']],
      regle: 'Éteignez tout ce qui ne sert pas.', astuce: 'Chaque appareil allumé fait monter la jauge. La moto n’émet rien. Démonter le poste prend 40 secondes au chronomètre : partez assez tôt.',
      lecon: 'Un poste de commandement brille comme un phare : radios, satellite, moteurs, téléphones oubliés. N’allumez que le nécessaire, et déménagez avant d’être visé.',
      savoir: 'L’armée de Terre teste des postes plus petits, dispersés, qui se relaient toutes les douze heures. (TerreMag, 2025)',
      lieu: { graine: 11, z0: -40, z1: 280, pentes: 3, vallee: 18, route: [[-14, -400], [-14, 0], [-6, 90], [-16, 170], [10, 260], [10, 700]], plats: postes.map(([x, z]) => ({ x, z, r: 21, terre: .9, bord: 16 })), hameaux: 4 }, sites: xz(postes),
    },
    {
      nom: 'Le CAESAR', titre: ['Le CAESAR'], lumiere: 'aube',
      texte: 'Un groupe ami est encerclé. Tirez quatorze coups pour lui ouvrir un passage.',
      but: ['Tirez 14 coups', 'Roulez jusqu’à un emplacement orange, puis installez-vous.'], consignes: [['ZQSD ou flèches', 'Pouce gauche', 'Conduire, et repartir après un tir'], ['Espace', 'Bouton rond', 'S’installer, puis tirer']],
      regle: 'Tirez, puis partez aussitôt.', astuce: 'Le premier coup vous trahit : deux minutes plus tard, l’ennemi tire au même endroit. Si un drone vous suit, passez sous les arbres.',
      lecon: 'Un canon qui tire révèle aussitôt sa position. Le CAESAR est monté sur un camion pour cela : tirer, puis être déjà loin quand la réponse arrive.',
      savoir: 'Le vrai CAESAR s’installe, tire six coups et repart en deux minutes environ. (ministère des Armées)',
      lieu: { graine: 7, z0: -40, z1: 310, pentes: 4, vallee: 15, route: [[0, -400], [0, 0], [-8, 80], [6, 160], [-4, 240], [4, 320], [4, 700]], plats: canons.map(([x, z]) => ({ x, z, r: 11, terre: 1, bord: 14 })), arbres: abris.flatMap(fer), vide: [[-26, -34, 26, 18], ...[...abris, ...canons].map(([x, z]) => [Math.min(x - 13, 0), z - 12, Math.max(x + 13, 0), z + 12])], hameaux: 3 }, depart: [0, -6, 0], sites: xz(canons), abris: xz(abris),
    },
  ];
})();
