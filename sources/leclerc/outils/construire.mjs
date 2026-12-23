// Assemble tout dans un seul fichier : node outils/construire.mjs
import { readFileSync as r, writeFileSync as w } from 'fs'; import { build, transform } from 'esbuild';
const lib = (await build({ entryPoints: ['outils/three-entree.js'], bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, legalComments: 'inline' })).outputFiles[0].text;
const P = 'node_modules/@fontsource/saira-condensed/files/saira-condensed-latin-';
const pol = [600, 800].map(g => `@font-face{font-family:"Saira Condensed";font-weight:${g};src:url(data:font/woff2;base64,${r(P + g + '-normal.woff2').toString('base64')}) format("woff2")}`).join('\n');
const s = t => '<script>\n' + t.replace(/<\/script/g, '<\\/script') + '\n</script>';
const modele = `const MODELE={infos:${r('modele/leclerc.json', 'utf8')},bin:"${r('modele/leclerc.bin').toString('base64')}",camo:"data:image/jpeg;base64,${r('modele/camo.jpg').toString('base64')}"};`;
const js = [lib, modele, ...['relief', 'parcours', 'physique', 'tactique', 'char', 'decor', 'effets', 'son', 'chef', 'rendu', 'jeu'].map(n => r(`src/${n}.js`, 'utf8'))].map(s).join('\n');
const h = r('src/page.html', 'utf8').replace('/*POLICES*/', () => pol).replace('<!--ACCUEIL-->', () => r('../commun/accueil.html', 'utf8')).replace('<!--SCRIPTS-->', () => js); w('index.html', h); console.log((h.length / 1024 | 0) + ' Ko');
