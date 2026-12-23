// Assemble tout dans un seul fichier : node outils/construire.mjs
// Le Griffon, le Leclerc, les soldats et le rendu viennent des dossiers voisins.
import { readFileSync as r, writeFileSync as w } from 'fs'; import { build } from 'esbuild';
const lib = (await build({ entryPoints: ['outils/three-entree.js'], bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, legalComments: 'inline' })).outputFiles[0].text;
const P = 'node_modules/@fontsource/saira-condensed/files/saira-condensed-latin-', pol = [600, 800].map(g => `@font-face{font-family:"Saira Condensed";font-weight:${g};src:url(data:font/woff2;base64,${r(P + g + '-normal.woff2').toString('base64')}) format("woff2")}`).join('\n');
const s = t => '<script>\n' + t.replace(/<\/script/g, '<\\/script') + '\n</script>', lire = n => r(n + '.js', 'utf8');
const js = [lib, ...['griffon/src/modele-griffon', 'griffon/src/vehicule', 'appui-feu/src/modele-leclerc', 'genie/src/modele-soldat'].map(n => lire('../' + n)), ...['outils', 'rendu', 'ciel', 'miroir', 'terrain', 'decor', 'engins', 'cabine', 'conduite', 'effets', 'eaux', 'son', 'missions', 'etapes', 'jeu'].map(n => lire('src/' + n))].map(s).join('\n');
const h = r('src/page.html', 'utf8').replace('/*POLICES*/', () => pol).replace('<!--ACCUEIL-->', () => r('../commun/accueil.html', 'utf8')).replace('<!--SCRIPTS-->', () => js); w('index.html', h); console.log((h.length / 1024 | 0) + ' Ko');
