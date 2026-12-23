# AdT Arcade

Collection de mini-jeux 3D gratuits en français, jouables sur ordinateur et smartphone.

- `index.html` : page d'accueil, avec le choix du jeu
- `griffon/index.html` : Griffon Arcade 0.6 (un seul fichier, fonctionne aussi hors connexion)
- `appui-feu/index.html` : Appui Feu 0.3
- `leclerc/index.html` : Leclerc Tout-terrain, version 2
- `aerocombat/index.html` : Aérocombat, une école de pilotage et 7 missions en Caïman et en Tigre, à la première personne
- `genie/index.html` : Ouvrir la voie, 8 missions du génie
- `duel/index.html` : Duel de chars, 4 chars et 3 terrains, contre l'ordinateur
- `deux-minutes/index.html` : Deux minutes, 3 niveaux pour comprendre qu'il faut émettre peu et bouger vite (radio, poste de commandement, CAESAR)
- `sources/` : code de chaque jeu, à modifier

## Publier une mise à jour

Le site https://ahk1515.github.io/AdT-arcade/ reprend automatiquement la branche `main`.

1. Ouvrir la proposition de mise à jour (« pull request ») dans l'onglet **Pull requests**.
2. Cliquer sur **Merge pull request**, puis **Confirm merge**.
3. Attendre quelques minutes, puis recharger le site. L'avancement est visible dans l'onglet **Actions**.

Pour revenir en arrière : rouvrir la proposition fusionnée, cliquer sur **Revert**, puis fusionner la nouvelle proposition.

## Ajouter un jeu

1. Créer un dossier, par exemple `jaguar/`, avec son `index.html`.
2. Ajouter une image dans `images/`.
3. Ajouter un bloc dans la liste `JEUX` de `index.html`.
4. Reprendre le bouton « Accueil » commun, `sources/commun/accueil.html` : marqueur `<!--ACCUEIL-->` au début de la scène dans `page.html`, remplacé par `construire.mjs`, puis affiché par `jeu.js` (`$('collection').hidden = false`). Il ramène au menu du site ; « Menu du jeu » ramène au début du jeu.

## Modifier Griffon Arcade

Dans `sources/griffon/src` : `missions.js` (niveaux), `acteurs.js` (robots et alliés), `jeu.js` (règles, commandes), `decor.js` (paysage), `vehicule.js` (véhicule), `rendu.js` (image finale jour, IR, IL), `page.html` (textes et commandes), `cabine.html` (habitacle).
Ensuite : `npm install`, `npm run construire`, puis copier `index.html` dans `griffon/`. Tests : `npm test` (Playwright requis).

## Modifier Appui Feu

Dans `sources/appui-feu/src` : `missions.js` (phases), `regles.js` (choix du bon moyen), `terrain.js` et `vegetation.js` (vallée), `atmosphere.js` (ciel et lumière), `optique.js` (image finale), `engins.js`, `soldats.js` et `modele-*.js` (matériels et soldats), `signaux.js` et `poussiere.js` (effets et sons), `jeu.js` (déroulement, commandes), `page.html` (textes et commandes).
Le jeu réutilise des fichiers de `sources/griffon` : lancer d'abord `npm install` dans ce dossier. Ensuite, dans `sources/appui-feu` : `npm run construire`, puis copier `index.html` dans `appui-feu/`. Tests : `npm test` (Playwright requis).

Pour refabriquer les modèles du Leclerc et du Tigre (`outils/preparer_modeles.mjs`) ou des soldats (`outils/soldat/LISEZMOI.md`), télécharger d'abord les fichiers d'origine, trop lourds pour ce dépôt, depuis les liens des crédits.

## Modifier Leclerc Tout-terrain

Dans `sources/leclerc/src` : `parcours.js` (tracés, temps, annonces), `physique.js` (conduite), `relief.js` (terrain), `tactique.js` (défilements, chars adverses), `chef.js` (phrases du chef de char), `char.js` (montage du modèle), `decor.js`, `effets.js`, `son.js`, `jeu.js` (règles, commandes, caméras), `rendu.js` (image finale), `page.html` (textes et commandes).
Ensuite : `npm install`, `npm run construire`, puis copier `index.html` dans `leclerc/`. Tests : `npm test` (Playwright requis).

## Modifier Aérocombat

Dans `sources/aerocombat/src` : `missions.js` (les 7 missions et l'école, textes et étapes), `partie.js` (règles, armes, menaces), `vol.js` (pilotage), `relief.js` (carte), `monde.js` (décor, lumière), `caiman.js` et `habitacle.js` (appareil et cabines), `optique.js` (jumelles de nuit, thermique), `effets.js`, `son.js`, `jeu.js` (caméras, commandes, affichage), `page.html` (textes).
Le jeu réutilise des fichiers de `sources/griffon` et `sources/appui-feu` : lancer d'abord `npm install` dans `sources/griffon`. Ensuite, dans `sources/aerocombat` : `npm run construire`, puis copier `index.html` dans `aerocombat/`. Tests : `npm test` (Playwright requis). `npm run robot` fait jouer les 8 missions par un pilote automatique.

## Modifier Ouvrir la voie

Dans `sources/genie/src` : `missions.js` (lieux, textes, temps, métiers), `etapes.js` (règles de chaque mission), `terrain.js` (sol, terre que l'on creuse et pousse), `eaux.js` (crue), `engins.js` (matériels), `cabine.js` (vue du conducteur : poste de chaque engin, écran de bord, pare-brise), `ciel.js` (nuages, soleil, montagnes), `miroir.js` (reflets de la rivière), `rendu.js` (image finale, rayons du soleil), `conduite.js` (pilotage, colonnes, objets poussés), `decor.js`, `effets.js`, `son.js`, `jeu.js` (déroulement, caméras, commandes), `page.html` (textes et commandes).
Le jeu réutilise des fichiers de `sources/griffon` et `sources/appui-feu` ; ses soldats (`modele-soldat.js`) servent aussi à Deux minutes. Ensuite : `npm install`, `npm run construire`, puis copier `index.html` dans `genie/`. Tests : `npm test` (Playwright requis) : un pilote automatique joue les huit missions jusqu'au bout.

Choix de conception : devant un objet suspect, le jeu s'arrête à la détection, à la prudence et au choix du bon moyen. Il ne montre ni fabrication ni neutralisation. Les engins sont des modèles simplifiés ; les chiffres viennent de sources publiques (ministère des Armées, constructeurs).

## Modifier Duel de chars

Dans `sources/duel/src` : `chars.js` (vitesse, blindage, puissance de chaque char), `arene.js` (les trois terrains), `combat.js` (règles : tir, blindage, avaries, zone centrale), `ia.js` (équipages de l'ordinateur et niveaux), `modeles.js` (dessin des chars), `monde.js` (décor), `son.js`, `jeu.js` (caméras, commandes, affichage), `page.html` (textes).
Le jeu réutilise des fichiers de `sources/leclerc`, dont le modèle du Leclerc. Ensuite, dans `sources/duel` : `npm install`, `npm run construire`, puis copier `index.html` dans `duel/`. Tests : `npm test` (Playwright requis). `npm run equilibre` fait s'affronter les chars entre eux, pour vérifier qu'aucun ne domine.

Les règles ne dépendent pas de l'affichage et chaque char obéit à une simple liste d'ordres : c'est la base prévue pour un futur duel en ligne. Les valeurs de jeu sont inventées pour l'équilibre, elles ne décrivent pas les vrais matériels.

## Modifier Deux minutes

Dans `sources/deux-minutes/src` : `regles.js` (repérage, compte à rebours, règles des trois niveaux), `lieux.js` (lieux et textes), `materiels.js` (CAESAR, antennes, moto, drone), `scenes.js` (ce que l'on voit, ondes, explosions), `son.js`, `jeu.js` (déroulement, caméra, commandes, ralenti), `page.html` (textes et commandes).
Le jeu réutilise des fichiers de `sources/genie` et `sources/griffon`. Ensuite, dans `sources/deux-minutes` : `npm install`, `npm run construire`, puis copier `index.html` dans `deux-minutes/`. Tests : `npm test` (Playwright requis) : un pilote automatique gagne les trois niveaux.

Choix de conception : la première partie de chaque niveau se joue sans chronomètre, pour se faire surprendre ; un ralenti explique ensuite. « Nouveau joueur », dans les réglages, remet tout à zéro. Situations fictives : durées et distances sont inventées. Le jeu ne montre aucune méthode réelle de localisation, de brouillage ou de réglage de tir.

## Commandes de Griffon Arcade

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

- Griffon (Griffon Arcade, Appui Feu, Aérocombat, Ouvrir la voie et Deux minutes) : [VBMR Griffon Low Poly](https://sketchfab.com/3d-models/vbmr-griffon-low-poly-6a580a4764a74ee59d3f6403af5e034a) par [Waroxed](https://sketchfab.com/Waroxed), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Modifications : tourelle séparée en deux parties mobiles, texture recompressée. **Ce crédit doit rester visible dans le jeu.**
- Leclerc, Tigre et soldats d'Appui Feu : auteurs, licences et modifications dans [`appui-feu/CREDITS.md`](appui-feu/CREDITS.md). **Ces crédits doivent rester visibles dans le jeu.**
- Leclerc de Leclerc Tout-terrain, d'Ouvrir la voie et de Duel de chars : [Char Leclerc](https://sketchfab.com/3d-models/char-leclerc-84a0918d2f534c2eb003ab3cb3029c03) par [andertan](https://sketchfab.com/andertan), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Modifications : mise à l'échelle, pièces séparées, train de roulement et antennes refaits et animés, teintes ajustées, salissures ajoutées. **Ce crédit doit rester visible dans le jeu.**
- Tigre et Griffon d'Aérocombat : mêmes modèles, détails dans [`aerocombat/CREDITS.md`](aerocombat/CREDITS.md). **Ces crédits doivent rester visibles dans le jeu.**
- CAESAR de Deux minutes : modèle simplifié créé pour ce jeu
- Leopard 2, Challenger 2 et T-90 de Duel de chars : modèles simplifiés créés pour ce jeu
- Moteur 3D : [Three.js](https://threejs.org), licence MIT
- Police : Saira Condensed, licence SIL Open Font 1.1
- Autres véhicules, décors, robots, personnages, sons et interfaces : créés pour ces jeux

Projet indépendant, sans lien avec l'armée de Terre ni avec les constructeurs des véhicules.
