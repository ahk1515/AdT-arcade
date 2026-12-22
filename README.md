# AdT Arcade

Collection de mini-jeux 3D gratuits en français, jouables sur ordinateur et smartphone.

- `index.html` : page d'accueil, avec le choix du jeu
- `griffon/index.html` : Griffon Arcade 0.5 (un seul fichier, fonctionne aussi hors connexion)
- `sources/griffon/` : code du jeu, à modifier

## Ajouter un jeu

1. Créer un dossier, par exemple `jaguar/`, avec son `index.html`.
2. Ajouter une image dans `images/`.
3. Ajouter une ligne dans la liste `JEUX` de `index.html`.

## Modifier Griffon Arcade

Dans `sources/griffon/src` : `missions.js` (niveaux), `acteurs.js` (robots et alliés), `jeu.js` (règles, commandes), `decor.js` (paysage), `vehicule.js` (véhicule), `page.html` (textes et commandes), `cabine.html` (habitacle).
Ensuite : `npm install`, `npm run construire`, puis copier `index.html` dans `griffon/`. Tests : `npm test` (Playwright requis).

## Commandes

Sur téléphone, le jeu se joue en paysage. Si la rotation est verrouillée, l'image pivote seule : il suffit de tourner l'appareil.

| | Ordinateur | Smartphone |
|---|---|---|
| Orienter la tourelle | Joystick, glisser la vue ou flèches | Joystick, pouce gauche |
| Tirer | Clic ou barre d'espace | Poignée, pouce droit |
| Vue jour, IR, IL | V, ou 1, 2, 3 | Touches sous l'écran |
| Zoom ×3 | Molette ou Z | Touche ×3 |
| Pause | P ou Échap | Touche pause |

La vue IR (chaleur) traverse la brume du jeu. La vue IL amplifie la lumière la nuit.

Le joystick peut être inversé (haut-bas) à l'accueil ou dans le menu pause.

Chaque robot rapporte de 100 à 300 points × le coefficient de série (de ×1 à ×5). Un tir manqué ramène à ×1.

Les robots ripostent : celui qui clignote s'apprête à tirer. Chaque coup reçu entame le blindage ; à zéro, le Griffon est immobilisé. Les alliés avancent par bonds. Un tir ami coûte 500 points et la série ; au troisième, la mission s'arrête.

## Crédits

- Véhicule : [VBMR Griffon Low Poly](https://sketchfab.com/3d-models/vbmr-griffon-low-poly-6a580a4764a74ee59d3f6403af5e034a) par [Waroxed](https://sketchfab.com/Waroxed), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Modifications : tourelle séparée en deux parties mobiles, texture recompressée. **Ce crédit doit rester visible dans le jeu.**
- Moteur 3D : [Three.js](https://threejs.org), licence MIT
- Police : Saira Condensed, licence SIL Open Font 1.1
- Décor, robots, personnages, sons et interface : créés pour ce jeu

Projet indépendant, sans lien avec l'armée de Terre ni avec les constructeurs du véhicule.
