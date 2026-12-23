// Assemble tout dans un seul fichier : node outils/construire.mjs
// Le Griffon et le rendu viennent de ../griffon : lancer npm install dans ce dossier d'abord.
import { readFileSync as r, writeFileSync as w } from 'fs'; import { createRequire } from 'module';
const G = '../griffon/', { build } = createRequire(new URL('../../griffon/package.json', import.meta.url))('esbuild');
const lib = (await build({ entryPoints: ['outils/three-entree.js'], bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, legalComments: 'inline' })).outputFiles[0].text;
const P = G + 'node_modules/@fontsource/saira-condensed/files/saira-condensed-latin-', pol = [600, 800].map(g => `@font-face{font-family:"Saira Condensed";font-weight:${g};src:url(data:font/woff2;base64,${r(P + g + '-normal.woff2').toString('base64')}) format("woff2")}`).join('\n');
const s = t => '<script>\n' + t.replace(/<\/script/g, '<\\/script') + '\n</script>', lire = n => r(n + '.js', 'utf8');
const js = [lib, ...['modele-griffon', 'vehicule', 'acteurs'].map(n => lire(G + 'src/' + n)), ...['modele-leclerc', 'modele-tigre', 'modele-soldat', 'soldats', 'atmosphere', 'optique', 'vegetation', 'terrain', 'engins', 'regles', 'missions', 'signaux', 'poussiere', 'jeu'].map(n => lire('src/' + n))].map(s).join('\n');
const h = r('src/page.html', 'utf8').replace('/*POLICES*/', () => pol).replace('<!--ACCUEIL-->', () => r('../commun/accueil.html', 'utf8')).replace('<!--SCRIPTS-->', () => js); w('index.html', h); console.log((h.length / 1024 | 0) + ' Ko');
