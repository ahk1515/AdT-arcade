// Assemble tout dans un seul fichier : node outils/construire.mjs
// Des fichiers viennent de ../griffon et ../appui-feu : lancer d'abord npm install dans ../griffon.
import { readFileSync as r, writeFileSync as w } from 'fs'; import { createRequire } from 'module';
const G = '../griffon/', A = '../appui-feu/src/', { build } = createRequire(new URL('../../griffon/package.json', import.meta.url))('esbuild');
const lib = (await build({ entryPoints: ['outils/three-entree.js'], bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, legalComments: 'inline' })).outputFiles[0].text;
const F = G + 'node_modules/@fontsource/saira-condensed/files/saira-condensed-latin-', pol = [600, 800].map(g => `@font-face{font-family:"Saira Condensed";font-weight:${g};src:url(data:font/woff2;base64,${r(F + g + '-normal.woff2').toString('base64')}) format("woff2")}`).join('\n');
const s = t => '<script>\n' + t.replace(/<\/script/g, '<\\/script') + '\n</script>', lire = n => r(n + '.js', 'utf8');
const js = [lib, ...['modele-griffon', 'vehicule', 'acteurs'].map(n => lire(G + 'src/' + n)), ...['modele-tigre', 'atmosphere', 'vegetation', 'engins'].map(n => lire(A + n)), ...['relief', 'vol', 'partie', 'missions', 'optique', 'caiman', 'monde', 'effets', 'son', 'habitacle', 'jeu'].map(n => lire('src/' + n))].map(s).join('\n');
const h = r('src/page.html', 'utf8').replace('/*POLICES*/', () => pol).replace('<!--ACCUEIL-->', () => r('../commun/accueil.html', 'utf8')).replace('<!--SCRIPTS-->', () => js); w('index.html', h); console.log((h.length / 1024 | 0) + ' Ko');
