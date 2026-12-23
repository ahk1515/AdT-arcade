# Atelier du soldat

Ces scripts ont produit `src/modele-soldat.js` à partir de `modeles/female-soldier.glb` (Grab3D, CC0), avec Blender piloté en Python (`bpy`, plus pillow, scipy et xatlas). Ils travaillent dans `/tmp/sol` : adapter les chemins au besoin.

Ordre de passage :

1. `t3.py` : importe le modèle ; `e1.py` : le nettoie.
2. `e3.py` : version allégée et textures de base ; `motif.py` et `habiller.py` : treillis bariolé.
3. `equip.py`, `e6.py`, `habiller2.py` : équipement (casque audio, feuillage, tour de cou, sac, fusil, jumelles).
4. `squelette.py`, `pose.py`, `e7.py`, `postures.py` : squelette et postures ; `homme.py` : carrure masculine (la base est une soldate) ; `e8.py jum` donne un rendu de contrôle.
5. `export.py`, conversion des textures en webp, puis `emballer.mjs` : écrit `src/modele-soldat.js`.
