# AdT Arcade

Collection de mini-jeux 3D gratuits en français, jouables sur ordinateur et smartphone.

- `index.html` : page d'accueil, avec le choix du jeu
- `griffon/index.html` : Griffon Arcade 0.6 (un seul fichier, fonctionne aussi hors connexion)
- `sources/griffon/` : code du jeu, à modifier

## Ajouter un jeu

1. Créer un dossier, par exemple `jaguar/`, avec son `index.html`.
2. Ajouter une image dans `images/`.
3. Ajouter un bloc dans la liste `JEUX` de `index.html`.

## Modifier Griffon Arcade

Dans `sources/griffon/src` : `missions.js` (niveaux), `acteurs.js` (robots et alliés), `jeu.js` (règles, commandes), `decor.js` (paysage), `vehicule.js` (véhicule), `rendu.js` (image finale jour, IR, IL), `page.html` (textes et commandes), `cabine.html` (habitacle).
Ensuite : `npm install`, `npm run construire`, puis copier `index.html` dans `griffon/`. Tests : `npm test` (Playwright requis).

## Commandes

Sur téléphone, le jeu se joue en paysage. Si la rotation est verrouillée, l'image pivote seule. Pour le vrai plein écran sur iPhone, ajouter la page à l'écran d'accueil.

| | Ordinateur | Smartphone |
|---|---|---|
| Orienter la tourelle | Glisser la vue, joystick ou flèches | Joystick, pouce gauche, n'importe où à gauche |
| Tirer | Clic ou barre d'espace | Poignée, pouce droit |
| Vue jour, IR, IL | V, ou 1, 2, 3 | Touches en haut à gauche |
| Zoom ×3 | Molette ou Z | Touche ×3 |
| Pause | P ou Échap | Bouton rouge |

Réglages : sensibilité douce, normale ou vive, et inversion haut-bas.

Un robot qui s'illumine s'apprête à tirer : le neutraliser à temps évite le coup. À zéro de blindage, le Griffon est immobilisé. Au troisième tir ami, la mission s'arrête.

## Crédits

- Véhicule : [VBMR Griffon Low Poly](https://sketchfab.com/3d-models/vbmr-griffon-low-poly-6a580a4764a74ee59d3f6403af5e034a) par [Waroxed](https://sketchfab.com/Waroxed), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Modifications : tourelle séparée en deux parties mobiles, texture recompressée. **Ce crédit doit rester visible dans le jeu.**
- Moteur 3D : [Three.js](https://threejs.org), licence MIT
- Police : Saira Condensed, licence SIL Open Font 1.1
- Décor, robots, personnages, sons et interface : créés pour ce jeu

Projet indépendant, sans lien avec l'armée de Terre ni avec les constructeurs du véhicule.
