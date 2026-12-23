/* ===== MISSIONS : les sept missions, étape par étape =====
   Une étape : titre, but (lieu à rejoindre), debut(P), maj(P, dt) qui renvoie true quand c'est fait.
   Pour en ajouter une : copier un bloc de MISSIONS. Les noms de lieux viennent de relief.js. */
const MISSIONS = (() => {
  const L = Relief.LIEUX, en = (l, r) => ({ x: l.x, z: l.z, r: r || l.r }), d2 = (a, x, z) => Math.hypot(a.x - x, a.z - z);
  const CHEF = 'Chef de bord', MEC = 'Mécanicien navigant', SOL = 'Troupes au sol', PC = 'Poste de commandement';

  /* ---------- Étapes types ---------- */
  const decoller = (titre, radio) => ({ titre, aide: 'monter', debut: P => radio && P.radio(...radio), maj: P => P.vol() > 9 });
  const aller = (titre, x, z, r, o = {}) => ({ titre, but: () => ({ x, z, r }), ...o, debut: P => { o.radio && P.radio(...o.radio); o.debut?.(P); }, maj: (P, dt) => { o.pendant?.(P, dt); return d2(P.S.heli, x, z) < r && (!o.si || o.si(P)); } });
  /* Se poser, puis débarquer n fantassins, ou embarquer le groupe g. */
  const poser = (titre, lieu, o = {}) => ({
    titre, poser: 1, but: () => en(lieu, Math.min(lieu.r, 26)), debut: P => { o.radio && P.radio(...o.radio); o.debut?.(P); },
    maj: (P, dt) => {
      const S = P.S, k = S.k, E = S.heli, ici = E.pose && d2(E, lieu.x, lieu.z) < Math.min(lieu.r, 30) + 4; if (!ici) { if (k.fini && !E.pose && P.vol() > 5) return true; if (E.pose && !k.loin) { k.loin = 1; P.avis('Trop loin du point de poser', 'mal'); } if (!E.pose) k.loin = 0; return false; }
      if (o.simple) return (k.t = (k.t || 0) + dt) > 1.2; if (!k.touche) { k.touche = 1; k.t = 0; P.dire('pose'); P.radio(MEC, o.n ? 'Posés ! Débarquez, débarquez !' : 'Posés ! On embarque !'); o.auSol?.(P); }
      k.t += dt; k.sol = (k.sol || 0) + dt; S.stats.solMax = Math.max(S.stats.solMax, k.sol); if (k.fini) return false; o.pendant?.(P, dt);
      if (o.n) { if (k.t > .95 && (k.sortis || 0) < o.n) { k.t = 0; P.debarquer(o.n, o.g || 'poses'); } k.part = (k.sortis || 0) / o.n; if (k.sortis >= o.n) { k.fini = 1; P.radio(MEC, 'Tout le monde est sorti. On décolle !', 1); P.dire('bien'); } }
      else { const n = P.vifs(o.g).length, r = P.appeler(o.g); k.part = 1 - r / Math.max(1, n); if (!r) { k.fini = 1; P.radio(MEC, o.pret || 'Tout le monde est à bord. On décolle !', 1); P.dire('bien'); } } return false;
    }
  });
  const ennemis = (P, type, g, places, o = {}) => places.map(([x, z, cap]) => P.ajouter(type, 'ennemi', x, z, { g, cap: cap ?? P.entre(0, 6), ...o }));
  const autour = (P, type, g, x, z, n, r, o = {}) => ennemis(P, type, g, Array.from({ length: n }, (_, i) => { const a = i * 2.4 + 1, q = r * Math.sqrt((i + .5) / n); return [x + Math.cos(a) * q, z + Math.sin(a) * q]; }), o);
  const amis = (P, g, x, z, n, r) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return P.ajouter('soldat', 'ami', x + Math.sin(a) * r, z + Math.cos(a) * r, { g, cap: a, garde: a }); });
  const nettoyer = (titre, g, x, z, o = {}) => ({ titre, but: P => { const v = P.vifs(g), e = v.find(e => e.vu) || v[0]; return e ? { x: e.x, z: e.z, r: 0, cible: 1 } : { x, z, r: 0 }; }, ...o, debut: P => { o.radio && P.radio(...o.radio); o.debut?.(P); P.S.k.n = P.vifs(g).length; }, maj: (P, dt) => { o.pendant?.(P, dt); P.S.k.part = 1 - P.vifs(g).length / Math.max(1, P.S.k.n); return !P.vifs(g).length; } });
  /* Demande d'appui : le choix de l'arme est noté à la première cible détruite. */
  const demande = (titre, g, radio, places) => nettoyer(titre, g, 0, 0, { radio, demande: 1, debut: P => { places(P); P.S.stats.choix++; P.S.k.conseil = P.conseil(P.vifs(g)[0]); P.vifs(g).forEach(e => { e.vu = 1; }); }, detruit: (P, e, arme) => { if (e.g !== g || P.S.k.note) return; P.S.k.note = 1; const ok = arme === P.S.k.conseil; if (ok) { P.S.stats.bonChoix++; P.avis('Arme bien choisie', 'bien'); } else P.avis(`Ici, l’arme adaptée était : ${ARMES[P.S.k.conseil].nom.toLowerCase()}`, 'mal'); } });

  /* Mission 4 : points d'où l'on voit tout en montant de 25 à 40 m, et rien en restant plus bas. Trouvés par calcul. */
  const POINTS = [{ x: 600, z: 1840 }, { x: 880, z: 2240 }];
  const OBS1 = [['solair', 1560, 1700, -2], ['char', 1700, 1880, 2], ['pickup', 1480, 1790, 1.2], ['tracteur', 1760, 1720, .4]], OBS2 = [['solair', -200, 2520, 2], ['char', -250, 2700, 2.4], ['pickup', -420, 2560, 1.5], ['minibus', -60, 2350, 3]];

  return [
    /* ---------- 1 ---------- */
    { nom: 'Poser d’assaut', appareil: 'caiman', lumiere: 'dore', duree: '5 min', role: 'Déploiement',
      texte: 'Douze fantassins à bord. Volez bas pour échapper au radar, posez-les en deux endroits, repartez vite.',
      debut: P => { P.monter('caiman', L.base.x, L.base.z, 0); P.S.bord = 12; },
      etapes: [
        decoller('Décollez', [CHEF, 'Rotor lancé, soute fermée. À toi, on décolle.']),
        aller('Remontez la vallée', -330, -640, 190, { radio: [PC, 'Douze hommes à déposer au nord. Suivez la rivière.'] }),
        aller('Restez sous 45 m : radar', 480, 900, 190, { radio: [CHEF, 'Radar au nord. Reste sous quarante-cinq mètres, le relief nous cache.'], debut: P => { P.S.radar = { h: 45 }; } }),
        poser('Posez-vous à Épervier', L.epervier, { n: 6, g: 'un', radio: [SOL, 'Zone Épervier libre. Fumigène vert.'], pendant: P => { if (P.S.k.sol > 9 && !P.S.k.vus) { P.S.k.vus = 1; P.radio(CHEF, 'Ça tire depuis la lisière, dépêche !', 1); autour(P, 'robot', 'lisiere', 930, 1330, 4, 22); } } }),
        aller('Filez vers La Combe', -120, 2280, 170, { radio: [CHEF, 'Bien joué. Deuxième groupe à La Combe, toujours bas.'] }),
        poser('Posez-vous à La Combe', L.combe, { n: 6, g: 'deux', radio: [SOL, 'La Combe, zone libre. On vous attend.'], pendant: P => { if (P.S.k.sol > 9 && !P.S.k.vus) { P.S.k.vus = 1; P.radio(CHEF, 'On est repérés, on dégage !', 1); autour(P, 'robot', 'lisiere2', -90, 2790, 4, 22); } } }),
        aller('Rentrez vers le lac', 130, 560, 260, { radio: [PC, 'Deux groupes au sol, parfait. Rentrez.'] })
      ],
      chevrons: [['Les deux groupes sont déposés', () => true], ['Jamais repéré par le radar', S => !S.stats.reperages], ['Moins de 12 s au sol à chaque poser', S => S.stats.solMax < 12]] },
    /* ---------- 2 ---------- */
    { nom: 'L’heure qui compte', appareil: 'caiman', lumiere: 'jour', duree: '6 min', role: 'Évacuation', vent: [3.5, -2], turb: .5, perte: .2,
      texte: 'Deux blessés en montagne. L’un est sur une pente trop raide : il faut le treuiller. Volez vite, mais en douceur.',
      debut: P => { P.monter('caiman', L.base.x + 150, L.base.z + 420, 0, 30, 30); P.S.vie = 100; P.ajouter('blesse', 'ami', L.barre.x, L.barre.z, { g: 'pente' }); amis(P, 'garde', L.barre.x, L.barre.z, 2, 4); P.ajouter('blesse', 'ami', L.clairiere.x + 15, L.clairiere.z + 9, { g: 'blesse2', vit: 2.6 }); for (const [a, b] of [[14, 11], [17, 8]]) P.ajouter('soldat', 'ami', L.clairiere.x + a, L.clairiere.z + b, { g: 'blesse2', vit: 2.6 }); },
      etapes: [
        aller('Rejoignez La Barre', L.barre.x, L.barre.z, 130, { radio: [PC, 'Blessé grave à La Barre. Chaque minute compte.'] }),
        { titre: 'Treuillez : stationnaire au-dessus du blessé', treuil: 1, but: () => ({ x: L.barre.x, z: L.barre.z, r: 7 }), hmin: 12, hmax: 30, debut: P => P.radio(MEC, 'Pente trop raide pour se poser, on treuille. Place-toi au-dessus et ne bouge plus.'),
          maj: (P, dt) => { const S = P.S, k = S.k, h = P.vol(), d = d2(S.heli, L.barre.x, L.barre.z), ok = d < 7 && h > 12 && h < 30 && Vol.vitesse(S.heli) < 3.5; k.ok = ok; k.d = d; k.part = Math.max(0, Math.min(1, (k.part || 0) + (ok ? dt / 17 : -dt * .02))); k.dit = (k.dit || 0) - dt; if (k.dit <= 0) { k.dit = 5; if (d > 7 && d < 60) P.radio(MEC, 'Reviens au-dessus du blessé.'); else if (d < 7 && h <= 12) P.radio(MEC, 'Trop bas, monte un peu.'); else if (d < 7 && h >= 30) P.radio(MEC, 'Trop haut, descends.'); else if (ok) P.radio(MEC, k.part < .3 ? 'Parfait, tiens la place. Le câble descend.' : k.part < .6 ? 'Le blessé est accroché. Ne bouge plus.' : 'Il remonte, encore un peu.'); else k.dit = .6; }
            if (k.part >= 1) { P.groupe('pente').forEach(e => { e.dedans = 1; }); S.bord++; P.radio(MEC, 'Blessé à bord ! On y va.', 1); P.dire('bien'); return true; } return false; } },
        aller('Rejoignez la clairière', L.clairiere.x, L.clairiere.z, 170, { radio: [PC, 'Second blessé, clairière à l’ouest. Attention aux arbres.'] }),
        poser('Posez-vous dans la clairière', L.clairiere, { g: 'blesse2', pret: 'Blessé installé, médecin à bord. On rentre !', radio: [CHEF, 'C’est étroit. Arrive au-dessus, puis descends droit.'] }),
        aller('Retour au poste médical', L.base.x, L.base.z, 260, { radio: [MEC, 'Vol souple, s’il te plaît, ils souffrent.'] }),
        poser('Posez-vous à la base', L.base, { simple: 1, radio: [PC, 'Équipe médicale prête. Posez-vous.'] })
      ],
      chevrons: [['Les deux blessés sont pris en charge', () => true], ['Arrivés avec plus de 40 % de forces', S => S.vie > 40], ['Vol souple, sans choc', S => S.stats.degats < 1 && S.stats.brusque < 4]] },
    /* ---------- 3 ---------- */
    { nom: 'Feu en sabord', appareil: 'caiman', lumiere: 'jour', duree: '5 min', role: 'Appui en sabord',
      texte: 'Un groupe est encerclé dans une ferme. Tournez autour, couvrez-le à la mitrailleuse de porte, puis récupérez-le.',
      debut: P => { const F = L.ferme; P.monter('caiman', -620, 60, -1.3, 40, 45); amis(P, 'groupe', F.x + 8, F.z + 2, 7, 9); },
      etapes: [
        aller('Rejoignez la ferme', L.ferme.x, L.ferme.z, 330, { radio: [SOL, 'On est encerclés dans la ferme ! Il nous faut un appui, vite !'] }),
        { titre: 'Couvrez le groupe', tireur: 1, but: () => ({ x: L.ferme.x, z: L.ferme.z, r: 0 }),
          debut: P => { P.S.tireur = { chaleur: 0, surchauffe: 0, orbite: { x: L.ferme.x, z: L.ferme.z, h: 62, v: 27, orbite: { r: 165, sens: 1 } } }; P.S.arme = 'sabord'; P.S.sante = 100; P.radio(CHEF, 'Je tiens le virage. Tireur, à toi : écarte-les de la ferme.'); P.S.k.n = 0; P.S.k.att = 2; },
          maj: (P, dt) => { const S = P.S, k = S.k, F = L.ferme, VAGUES = [[5, 0, .6], [6, 1, 2.4], [7, 1, 4.3], [8, 2, 5.5]], reste = P.vifs('assaut'); k.att -= reste.length < 2 ? dt : dt * .25;
            if (k.n < 4 && k.att <= 0) { const [n, p, a] = VAGUES[k.n++]; k.att = 9; P.radio(SOL, ['Ils arrivent par le nord-ouest !', 'Autre groupe, avec un camion !', 'Ça vient de l’autre côté !', 'Dernière vague, tenez bon !'][k.n - 1], 1); for (let i = 0; i < n + p; i++) { const b = a + (i - (n + p) / 2) * .13, q = P.entre(185, 235), t = i < p ? 'pickup' : 'robot', fin = t === 'pickup' ? 85 : P.entre(26, 38); P.ajouter(t, 'ennemi', F.x + Math.sin(b) * q, F.z + Math.cos(b) * q, { g: 'assaut', chemin: [[F.x + Math.sin(b) * fin, F.z + Math.cos(b) * fin]], vit: t === 'pickup' ? 6 : P.entre(3, 4.4), vu: 1, cap: b + Math.PI }); } }
            for (const e of reste) if (e.i >= (e.chemin?.length || 0)) { S.sante -= dt * (e.type === 'pickup' ? 2.4 : 1.25); S.secousse = .3; } if (S.sante < 45 && !k.dit) { k.dit = 1; P.radio(SOL, 'On ne tiendra plus longtemps !', 1); } if (S.sante <= 0) { P.perdre('Le groupe encerclé a été débordé.'); return false; } k.part = (k.n - Math.min(1, P.vifs('assaut').length / 6)) / 4; return k.n >= 4 && !P.vifs('assaut').length; } },
        poser('Récupérez le groupe', L.ferme, { g: 'groupe', radio: [SOL, 'Zone calme. Venez nous chercher !'], debut: P => { P.S.tireur = null; P.S.arme = null; }, auSol: P => { P.S.k.piege = 0; } }),
        aller('Repartez vers la vallée', -560, 130, 230, { radio: [CHEF, 'Tout le monde est là. On rentre à la maison.'] })
      ],
      chevrons: [['Le groupe est récupéré', () => true], ['Le groupe garde plus de 65 % de forces', S => S.sante > 65], ['Aucun tir vers les nôtres', S => !S.stats.amis]] },
    /* ---------- 4 ---------- */
    { nom: 'Voir sans être vu', appareil: 'tigre', lumiere: 'nuit', duree: '5 min', role: 'Reconnaissance',
      texte: 'De nuit, approchez caché derrière une crête. Montez juste assez pour que le viseur de toit dépasse, identifiez, redescendez.',
      debut: P => { P.monter('tigre', 560, 260, 0, 28, 25);
        for (const [t, x, z, c] of OBS1) P.ajouter(t, t === 'tracteur' || t === 'minibus' ? 'civil' : 'ennemi', x, z, { g: 'un', cap: c, muet: 1, aIdentifier: 1 }); for (const [t, x, z, c] of OBS2) P.ajouter(t, t === 'tracteur' || t === 'minibus' ? 'civil' : 'ennemi', x, z, { g: 'deux', cap: c, muet: 1, aIdentifier: 1 }); },
      etapes: [
        aller('Rejoignez la première crête', POINTS[0].x, POINTS[0].z, 45, { radio: [PC, 'Un convoi est signalé au Verney. Il nous faut savoir ce que c’est. Ne vous faites pas voir.'] }), observer(0, 'un'),
        aller('Changez de crête, en restant bas', POINTS[1].x, POINTS[1].z, 45, { debut: P => P.S.ents.forEach(e => { e.muet = 1; }), radio: [CHEF, 'Bien reçu. On redescend et on change de place : jamais deux fois au même endroit.'] }), observer(1, 'deux'),
        aller('Repartez vers le lac', 420, 300, 260, { radio: [PC, 'Renseignement reçu, excellent travail. Rentrez discrètement.'] })
      ],
      chevrons: [['Tous les véhicules sont identifiés', () => true], ['Jamais repéré', S => !S.stats.reperages], ['En moins de 4 min 30', S => S.t < 270]] },
    /* ---------- 5 ---------- */
    { nom: 'Ouvrir la voie', appareil: 'tigre', lumiere: 'dore', duree: '5 min', role: 'Escorte',
      texte: 'Un Caïman chargé de fantassins vous suit. Volez devant, trouvez les menaces et neutralisez-les avant qu’il n’arrive.',
      debut: P => { P.monter('tigre', 60, -1500, .4, 30, 40); const A = P.S.allie = Vol.etat('caiman', 170, -1900, .2, 28); A.vz = 30; A.pv = 100; A.i = 0;
        ennemis(P, 'pickup', 'a', [[-500, -330, 3], [-455, -290, 3]]); autour(P, 'robot', 'a', -430, -350, 4, 16); ennemis(P, 'solair', 'b', [[610, 850, 3]]); ennemis(P, 'pickup', 'b', [[560, 800, 3]]); autour(P, 'robot', 'b', 590, 880, 4, 16); ennemis(P, 'pickup', 'c', [[-20, 2210, 3], [40, 2300, 3]]); ennemis(P, 'char', 'c', [[-230, 2440, 3]]); autour(P, 'robot', 'c', -180, 2560, 5, 20); },
      etapes: [
        { titre: 'Précédez le Caïman jusqu’au village', ...escorte('a', 3), radio0: [ 'Caïman', 'On est derrière vous. Ouvrez-nous la route.' ] },
        { titre: 'Sécurisez le passage du lac', ...escorte('b', 6), radio0: ['Caïman', 'Merci pour le ménage. Un sol-air est signalé au bord du lac.'] },
        { titre: 'Dégagez La Combe', ...escorte('c', 99), radio0: ['Caïman', 'Dernière ligne droite. On se pose à La Combe.'] }
      ],
      chevrons: [['Le Caïman est posé à La Combe', () => true], ['Le Caïman garde plus de 75 % de blindage', S => S.allie.pv > 75], ['Toutes les menaces sont neutralisées', (S, P) => !['a', 'b', 'c'].some(g => P.vifs(g).length)]] },
    /* ---------- 6 ---------- */
    { nom: 'La bonne arme', appareil: 'tigre', lumiere: 'jour', duree: '5 min', role: 'Appui-feu',
      texte: 'Canon, roquettes ou missile : les troupes au sol décrivent la cible, à vous de choisir l’arme qui convient.',
      debut: P => { P.monter('tigre', 380, 420, 0, 45, 30); amis(P, 'nous', 690, 1210, 8, 11); P.ajouter('griffon', 'ami', 668, 1196, { g: 'nous', cap: .4 }); P.ajouter('griffon', 'ami', 716, 1190, { g: 'nous', cap: 1 }); },
      etapes: [
        aller('Rejoignez les troupes au sol', 640, 960, 200, { radio: [SOL, 'Tigre, ici le groupe Épervier. On est accrochés, on a besoin de vous.'] }),
        demande('Groupe étalé à la lisière', 'q1', [SOL, 'Une dizaine de robots, étalés dans le pré, à trois cents mètres de nous. Personne d’autre autour.'], P => autour(P, 'robot', 'q1', 960, 1430, 10, 24, { muet: 0 })),
        demande('Camions sur la route', 'q2', [SOL, 'Trois camions armés arrivent sur la route, à l’est !'], P => { const r = Relief.ROUTES[2].filter(([x]) => x > 760 && x < 1560).reverse(); [0, 1, 2].forEach(i => P.ajouter('pickup', 'ennemi', r[0][0] + i * 16, r[0][1] + i * 6, { g: 'q2', chemin: r, vit: 7.5, cap: 1.5 })); }),
        demande('Deux blindés derrière la haie', 'q3', [SOL, 'Du lourd ! Deux blindés prennent position, nos armes ne leur font rien.'], P => ennemis(P, 'char', 'q3', [[1190, 1660, -2.2], [1240, 1620, -2.2]])),
        demande('Robots tout près des nôtres', 'q4', [SOL, 'Ils sont à cinquante mètres de nous ! Attention, pas d’explosion ici !'], P => autour(P, 'robot', 'q4', 746, 1262, 5, 9, { muet: 0 })),
        demande('Casemate sur la hauteur', 'q5', [SOL, 'Dernière chose : une casemate en béton nous barre la route du nord.'], P => { ennemis(P, 'bunker', 'q5', [[430, 1960, 2.6]]); }),
        aller('Dégagez vers le lac', 330, 560, 260, { radio: [SOL, 'Zone calme. Merci le Tigre, on vous doit une fière chandelle !'] })
      ],
      chevrons: [['Les cinq demandes sont traitées', () => true], ['La bonne arme à chaque fois', S => S.stats.bonChoix >= S.stats.choix], ['Aucun tir vers les nôtres', S => !S.stats.amis]] },
    /* ---------- 7 ---------- */
    { nom: 'Opération Aurore', appareil: 'tigre', lumiere: 'nuit', duree: '9 min', role: 'Opération complète',
      texte: 'Huit habitants sont retenus à La Combe. De nuit, le Tigre ouvre la voie. Puis, au lever du jour, le Caïman va les chercher.',
      debut: P => { P.monter('tigre', 420, 150, 0, 30, 35); Array.from({ length: 8 }, (_, i) => P.ajouter('civil', 'ami', L.combe.x - 44 + (i % 4) * 2.2, L.combe.z + 24 + (i >> 2) * 2.4, { g: 'habitants', vit: 3.3 + (i % 3) * .3 }));
        ennemis(P, 'solair', 'sa', [[470, 1690, 3], [-560, 2130, 2]]); ennemis(P, 'pickup', 'garde', [[-40, 2330, 3]]); ennemis(P, 'char', 'garde', [[-250, 2475, 3]]); ennemis(P, 'bunker', 'garde', [[-180, 2700, 2.6]]); autour(P, 'robot', 'garde', -120, 2520, 7, 24); },
      etapes: [
        aller('Remontez le lac, tous feux éteints', 330, 860, 200, { radio: [PC, 'Opération Aurore, c’est parti. Tigre, vous ouvrez la voie.'] }),
        nettoyer('Neutralisez les deux postes sol-air', 'sa', 470, 1690, { radio: [CHEF, 'Deux postes sol-air couvrent la vallée. Tant qu’ils sont là, le Caïman ne passe pas.'] }),
        nettoyer('Dégagez La Combe', 'garde', -250, 2475, { radio: [CHEF, 'Un char, une casemate, des robots. Les habitants sont dans la ruine, à l’ouest : fais attention.'] }),
        { titre: 'Le Caïman prend le relais', debut: P => P.radio(PC, 'Voie libre. Caïman, à vous !', 1), maj: P => { if (P.S.te < 3.2) return false; P.monter('caiman', 330, 800, 0, 30, 40); P.lumiere('dore'); P.S.arme = null; P.S.radar = { h: 60 }; P.S.bord = 4; return true; } },
        aller('Filez à La Combe, sous 60 m', 40, 2150, 190, { radio: [CHEF, 'Le jour se lève. Reste bas, il reste un radar plus au nord.'] }),
        poser('Embarquez les habitants', L.combe, { g: 'habitants', pret: 'Huit habitants à bord ! Décolle !', radio: [SOL, 'Les habitants vous attendent près de la ruine.'], auSol: P => { P.radio(CHEF, 'Robots en approche par l’est. Dépêchons !', 1); for (let i = 0; i < 6; i++) P.ajouter('robot', 'ennemi', 60 + i * 9, 2660 + (i % 3) * 22, { g: 'renfort', chemin: [[L.combe.x + 95, L.combe.z - 12 + i * 9]], vit: 4 }); } }),
        aller('Sortez de la vallée', 330, 1250, 190, { radio: [CHEF, 'Attention, un poste sol-air s’est réveillé derrière nous. Prépare les leurres !'], debut: P => ennemis(P, 'solair', 'fin', [[-560, 2130, 2]], { vu: 1, acq: .35 }) }),
        aller('Rejoignez le lac', 130, 420, 220, { radio: [PC, 'Beau travail. La base vous attend.'] }),
        poser('Posez-vous près du lac', { ...L.epervier, x: L.epervier.x, z: L.epervier.z }, { simple: 1, radio: [PC, 'Posez-vous à Épervier, les Griffon prendront le relais.'], debut: P => { P.S.radar = null; P.ajouter('griffon', 'ami', L.epervier.x + 34, L.epervier.z - 22, { cap: 2 }); P.ajouter('griffon', 'ami', L.epervier.x + 42, L.epervier.z - 10, { cap: 2 }); } })
      ],
      chevrons: [['Les huit habitants sont en sécurité', () => true], ['Jamais repéré par le radar', S => !S.stats.reperages], ['Appareil peu abîmé', S => S.stats.degats < 45]] },
    /* ---------- École ---------- */
    { nom: 'Premier vol', appareil: 'caiman', lumiere: 'jour', duree: '3 min', role: 'École de pilotage',
      texte: 'Pas à pas : décoller, avancer, virer, s’arrêter et se poser. À faire en premier.',
      debut: P => { P.monter('caiman', L.base.x, L.base.z, 0); },
      etapes: [
        { titre: 'Décollez', conseil: ['Maintenez Espace.', 'Poussez le manche droit vers le haut.'], debut: P => P.radio(CHEF, 'Bienvenue à bord. Tire doucement, on monte.'), maj: P => P.vol() > 14 },
        { titre: 'Avancez', conseil: ['Maintenez Z ou la flèche du haut. Lâchez pour ralentir.', 'Poussez le manche gauche vers le haut. Lâchez pour ralentir.'], porte: 24, but: () => ({ x: -110, z: -2110, r: 34 }), debut: P => P.radio(CHEF, 'Pique un peu du nez. Passe dans le cercle.'), maj: P => d2(P.S.heli, -110, -2110) < 34 },
        { titre: 'Virez vers le cercle', conseil: ['Gardez Z et ajoutez Q ou D pour tourner.', 'Gardez le manche gauche poussé et inclinez-le de côté.'], porte: 26, but: () => ({ x: 60, z: -1820, r: 36 }), debut: P => P.radio(CHEF, 'Bien. Maintenant incline, l’appareil tourne tout seul.'), maj: P => d2(P.S.heli, 60, -1820) < 36 },
        { titre: 'Revenez vers la base', conseil: ['Faites demi-tour : Q ou D, sans lâcher Z.', 'Faites demi-tour avec le manche gauche.'], porte: 26, but: () => ({ x: -20, z: -2170, r: 36 }), debut: P => P.radio(CHEF, 'Demi-tour, on rentre.'), maj: P => d2(P.S.heli, -20, -2170) < 36 },
        { titre: 'Arrêtez-vous au-dessus de la base', conseil: ['Lâchez tout : l’appareil s’arrête seul. Tenez trois secondes.', 'Lâchez les manches : l’appareil s’arrête seul. Tenez trois secondes.'], but: () => ({ x: L.base.x, z: L.base.z, r: 70 }), debut: P => P.radio(CHEF, 'Approche, et lâche tout. Il va s’arrêter seul.'), maj: (P, dt) => { const k = P.S.k, ok = d2(P.S.heli, L.base.x, L.base.z) < 70 && Vol.vitesse(P.S.heli) < 5; k.part = Math.max(0, (k.part || 0) + (ok ? dt / 3 : -dt)); return k.part >= 1; } },
        poser('Posez-vous', L.base, { simple: 1, radio: [CHEF, 'Descends doucement. Si tu préfères, demande le poser assisté.'] })
      ],
      chevrons: [['Le tour est bouclé', () => true], ['Appareil intact', S => S.heli.pv > 98], ['En moins de 3 minutes', S => S.t < 180]] }
  ];

  /* ---------- Observation derrière une crête ---------- */
  function observer(n, g) {
    const p = POINTS[n]; return { titre: 'Montez doucement et identifiez', observer: 1, alerte: 1, g, but: () => ({ x: p.x, z: p.z, r: 60, fixe: 1 }), debut: P => { P.S.ents.forEach(e => { if (e.type === 'solair') { e.muet = e.g !== g; e.acq = 0; } }); P.radio(CHEF, 'Reste derrière la crête et monte doucement. Dès que le viseur dépasse, on observe.'); },
      maj: (P, dt) => { const S = P.S, k = S.k, liste = P.groupe(g).filter(e => e.aIdentifier && !e.identifie); const danger = S.guet; S.alerte = Math.max(0, Math.min(1, danger ? danger : S.alerte - dt * .35)); if (danger > .55 && !k.dit) { k.dit = 1; P.radio(CHEF, 'Ils nous cherchent. Redescends !', 1); } if (danger < .1) k.dit = 0; const m = S.proj.some(p => p.g === 'solair'); if (m && !k.tire) { S.stats.reperages++; P.avis('Repéré', 'mal'); } k.tire = m;
        const e = liste.find(e => e.id === S.cible); if (e && e.visible && S.regard > .985) { e.suivi = (e.suivi || 0) + dt / 1.7; if (e.suivi >= 1) { e.identifie = 1; e.vu = 1; S.stats.identifies++; P.dire('identifie', { id: e.id, nom: TYPES[e.type].nom }); P.avis(`Identifié : ${TYPES[e.type].nom.toLowerCase()}`, 'bien'); S.cible = 0; } } const T = P.groupe(g).filter(e => e.aIdentifier).length; k.part = 1 - liste.length / T; return !liste.length; } };
  }
  /* ---------- Escorte : le Caïman avance, et ralentit si la voie n'est pas libre ---------- */
  function escorte(g, jusque) {
    const T = [[100, -1400], [-330, -760], [-250, -250], [0, 200], [150, 520], [340, 900], [290, 1500], [60, 1950], [-170, 2300]];
    return { but: P => { const v = P.vifs(g), e = v.find(e => e.vu) || v[0]; return e ? { x: e.x, z: e.z, r: 0, cible: 1 } : { x: P.S.allie.x, z: P.S.allie.z, r: 0, ami: 1 }; }, debut(P) { P.radio(...this.radio0); },
      allie: (P, A) => { const m = P.S.ents.some(e => e.camp === 'ennemi' && e.pv > 0 && d2(e, A.x, A.z) < 1000 && P.R.voit([e.x, e.y + 3, e.z], [A.x, A.y, A.z])); const att = m && (A.att = (A.att || 0) + 1 / 60) < 42; if (!m) A.att = Math.max(0, (A.att || 0) - 1 / 200); while (A.i < T.length && d2(A, ...T[A.i]) < 90) A.i++; const F = A.i >= T.length; if (att && !A.dit) { A.dit = 1; P.radio('Caïman', 'Menace devant. J’attends que la voie soit libre.'); } if (!m) A.dit = 0; return F ? Vol.pilote(A, { x: L.combe.x, z: L.combe.z, h: 16, v: 30, poser: 1 }) : Vol.pilote(A, { x: T[A.i][0], z: T[A.i][1], h: 24, v: att ? 5 : 40 }); },
      maj: P => { const A = P.S.allie, n = P.vifs(g).length; P.S.k.n = Math.max(P.S.k.n || 0, n); P.S.k.part = P.S.k.n ? 1 - n / P.S.k.n : 1; return jusque > 50 ? A.pose && d2(A, L.combe.x, L.combe.z) < 40 : !n && A.i >= jusque; } };
  }
})();
