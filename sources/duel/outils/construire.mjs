// Assemble tout dans un seul fichier : node outils/construire.mjs
import { readFileSync as r, writeFileSync as w } from 'fs'; import { build } from 'esbuild';
const LEC = '../leclerc/'; // le modèle du Leclerc, sa conduite, le décor et les effets sont partagés avec Leclerc Tout-terrain
const lib = (await build({ entryPoints: ['outils/three-entree.js'], bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, legalComments: 'inline' })).outputFiles[0].text;
const P = 'node_modules/@fontsource/saira-condensed/files/saira-condensed-latin-';
const pol = [600, 800].map(g => `@font-face{font-family:"Saira Condensed";font-weight:${g};src:url(data:font/woff2;base64,${r(P + g + '-normal.woff2').toString('base64')}) format("woff2")}`).join('\n');
const s = t => '<script>\n' + t.replace(/<\/script/g, '<\\/script') + '\n</script>';
const modele = `const MODELE={infos:${r(LEC + 'modele/leclerc.json', 'utf8')},bin:"${r(LEC + 'modele/leclerc.bin').toString('base64')}",camo:"data:image/jpeg;base64,${r(LEC + 'modele/camo.jpg').toString('base64')}"};`;
const communs = ['relief', 'physique', 'char', 'decor', 'effets', 'rendu'].map(n => r(`${LEC}src/${n}.js`, 'utf8')), propres = ['chars', 'arene', 'combat', 'ia', 'modeles', 'monde', 'son', 'jeu'].map(n => r(`src/${n}.js`, 'utf8'));
const js = [lib, modele, ...communs, ...propres].map(s).join('\n');
const h = r('src/page.html', 'utf8').replace('/*POLICES*/', () => pol).replace('<!--ACCUEIL-->', () => r('../commun/accueil.html', 'utf8')).replace('<!--SCRIPTS-->', () => js); w('index.html', h); console.log((h.length / 1024 | 0) + ' Ko');
