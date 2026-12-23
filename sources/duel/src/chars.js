/* ===== LES QUATRE CHARS =====
   Un seul exemplaire de chaque par partie. Les valeurs sont des valeurs de jeu, choisies pour que
   chaque char ait son caractère : ce ne sont pas des données techniques réelles.
   Blindage et perforation sont dans la même unité : un obus perce si perforation > blindage traversé.
   Repère : x à gauche, y depuis le sol, z vers l'avant. */
const CHARS = {
  leclerc: {
    nom: 'Leclerc', pays: 'France', devise: 'Rapide, il tire plus souvent que les autres.', conseil: 'Tirez, bougez, recommencez. Ne restez jamais face à deux adversaires.',
    pv: 1000, vmax: 20, recul: 10.5, nerf: 1.12, giration: 1.0, tourelle: .82, recharge: 5.1, perfo: 101, degats: 195, precision: .32, visee: 1.5, site: [-.15, .3],
    blindage: { avant: 150, bas: 86, flanc: 55, arriere: 34, tAvant: 152, tFlanc: 64, tArriere: 38, toit: 40 },
    axe: [.043, 1.3, .58], tourillon: [.022, .586, .87], bouche: 4.67, caisse: [1.76, 1.5, 3.55], tour: [1.5, .92, -2.5, 1.45],
  },
  leopard: {
    nom: 'Leopard 2', pays: 'Allemagne', devise: 'Équilibré et très précis, bon partout.', conseil: 'Gardez vos distances : son canon est le plus précis des quatre.',
    pv: 1050, vmax: 18.5, recul: 8.5, nerf: 1.04, giration: .95, tourelle: .75, recharge: 5.7, perfo: 108, degats: 220, precision: .24, visee: 1.6, site: [-.16, .3],
    blindage: { avant: 146, bas: 85, flanc: 54, arriere: 34, tAvant: 165, tFlanc: 60, tArriere: 36, toit: 40 },
    axe: [0, 1.62, .2], tourillon: [0, .42, 1.35], bouche: 5.35, caisse: [1.86, 1.6, 3.8], tour: [1.5, .86, -2.9, 1.9],
  },
  challenger: {
    nom: 'Challenger 2', pays: 'Royaume-Uni', devise: 'Le mieux protégé, mais le plus lent.', conseil: 'Avancez de face, cachez votre caisse derrière une butte et tenez le terrain.',
    pv: 1115, vmax: 15.5, recul: 8, nerf: .88, giration: .84, tourelle: .62, recharge: 6.8, perfo: 104, degats: 215, precision: .28, visee: 1.9, site: [-.17, .3],
    blindage: { avant: 162, bas: 94, flanc: 66, arriere: 42, tAvant: 186, tFlanc: 78, tArriere: 44, toit: 44 },
    axe: [0, 1.55, .15], tourillon: [0, .42, 1.2], bouche: 5.2, caisse: [1.8, 1.55, 3.95], tour: [1.5, .86, -2.6, 1.75],
  },
  t90: {
    nom: 'T-90', pays: 'Russie', devise: 'Bas et difficile à toucher, il frappe fort.', conseil: 'Approchez sans être vu. Attention : il recule très lentement.',
    pv: 960, vmax: 17, recul: 3.6, nerf: 1.0, giration: .95, tourelle: .68, recharge: 7.2, perfo: 107, degats: 226, precision: .36, visee: 1.9, site: [-.09, .26],
    blindage: { avant: 156, bas: 88, flanc: 50, arriere: 30, tAvant: 156, tFlanc: 58, tArriere: 30, toit: 36 },
    axe: [0, 1.34, .15], tourillon: [0, .32, 1.0], bouche: 5.1, caisse: [1.8, 1.32, 3.4], tour: [1.42, .66, -1.7, 1.6],
  },
};
const ORDRE_CHARS = Object.keys(CHARS);
/* Trois jauges sur 5 pour l'écran de choix. */
const JAUGES = {
  leclerc: { Vitesse: 5, Blindage: 3, Puissance: 4 }, leopard: { Vitesse: 4, Blindage: 3, Puissance: 4 },
  challenger: { Vitesse: 2, Blindage: 5, Puissance: 3 }, t90: { Vitesse: 3, Blindage: 3, Puissance: 5 },
};
