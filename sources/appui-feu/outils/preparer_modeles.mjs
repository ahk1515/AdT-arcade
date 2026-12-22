// Prépare les modèles 3D téléchargés : allège, regroupe les textures, écrit src/modele-*.js.
// npm i @gltf-transform/core @gltf-transform/extensions meshoptimizer sharp, puis :
// node outils/preparer_modeles.mjs leclerc modeles/char_leclerc.glb   (ou : tigre modeles/tigre.glb)
import { createRequire } from 'module'; import { writeFileSync } from 'fs';
const req = createRequire(process.env.MODULES ? process.env.MODULES + '/x.js' : import.meta.url), { NodeIO } = req('@gltf-transform/core'), { ALL_EXTENSIONS } = req('@gltf-transform/extensions'), sharp = req('sharp'), { MeshoptSimplifier: S } = await import(req.resolve('meshoptimizer')); await S.ready;
const [, , nom, entree] = process.argv;
/* place : du repère du fichier au repère du jeu (avant = +z, sol = 0, en mètres). */
const FICHES = {
  leclerc: { image: 1536, case: 768, qualite: 82, credit: 'Char Leclerc, andertan, CC BY 4.0',
    place: ([x, y, z]) => [-(z + .036) * 1.165, (y - .11) * 1.165, (x - .30) * 1.165], tourne: ([x, y, z]) => [-z, y, x],
    piece(n, m, parents) { if (['Fake_Glass', 'Glow_Glass'].includes(m)) return null; const g = parents.includes('Cylinder.086_1') ? 'canon' : parents.includes('turret_2') ? 'tourelle' : 'coque'; return m === 'glass' ? g + 'Verre' : g; },
    couleurs: { Nato_black: '#24251f', Dark: '#1b1c18', Basic_Glass: '#d8cfa0', High_Gloss_Plastic: '#7a1d12' }, garder: n => /^Object_(5|6|7)$/.test(n) ? .075 : /^Object_(4|25)$/.test(n) ? .35 : /^Object_(10|12|13|14|15|16|17|18|19|20)$/.test(n) ? .3 : /^Object_(23|29|30|35|32)$/.test(n) ? .5 : 1 },
  tigre: { image: 2048, case: 512, qualite: 80, credit: 'Eurocopter-EC665-Tigre, perceval-66, CC BY 4.0',
    place: ([x, y, z]) => [x * 1.46, (y + .07) * 1.46, z * 1.46], tourne: v => v,
    piece(n, m, parents, c) { if (n === 'Object_15') return null; if (m === 'verre') return 'verre'; if (n === 'Object_11') return 'rotor'; if (n === 'Object_10') return c[0] < -.3 ? 'anti' : 'coque'; return 'coque'; },
    couleurs: { verre: '#1c2529', Sable: '#a89a74', Sable2: '#33302a' }, garder: n => n === 'Object_12' ? .4 : n === 'Object_14' ? .45 : n === 'Object_13' ? .5 : 1 }
}, F = FICHES[nom];
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(entree), cases = Math.floor(F.image / F.case), atlas = [], pastilles = [], groupes = {};
const hex = c => '#' + c.map(v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)).toString(16).padStart(2, '0')).join('');
function matiere(m) {
  const t = m.getBaseColorTexture(), n = m.getName(), fixe = Object.entries(F.couleurs).sort((a, b) => b[0].length - a[0].length).find(([k]) => n === k || (k === 'Nato_black' && n.startsWith(k) && t));
  if (t && !fixe) { let i = atlas.findIndex(a => a.t === t); if (i < 0) { i = atlas.length; atlas.push({ t }); } return { i }; }
  const c = fixe ? fixe[1] : hex(m.getBaseColorFactor().slice(0, 3)); let i = pastilles.indexOf(c); if (i < 0) { i = pastilles.length; pastilles.push(c); } return { p: i };
}
const prims = []; doc.getRoot().listScenes()[0].traverse(n => { const me = n.getMesh(); if (!me) return; const parents = []; for (let q = n; q; q = q.getParentNode()) parents.push(q.getName()); for (const p of me.listPrimitives()) prims.push({ n, p, parents, m: matiere(p.getMaterial()) }); });
const iPast = atlas.length; if (iPast >= cases * cases) throw Error('atlas plein');
const mul = (M, e, w) => [0, 1, 2].map(r => M[r] * e[0] + M[4 + r] * e[1] + M[8 + r] * e[2] + M[12 + r] * w);
for (const { n, p, parents, m } of prims) {
  const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), M = n.getWorldMatrix(); let I = Uint32Array.from(p.getIndices().getArray());
  /* Soude les sommets identiques, puis allège. */
  const pos = [], nor = [], uv = [], centre = []; for (let i = 0; i < P.getCount(); i++) { const w = mul(M, P.getElement(i, []), 1), q = F.place(w), k = F.tourne(mul(M, N.getElement(i, []), 0)), l = Math.hypot(...k) || 1; pos.push(...q); nor.push(...k.map(v => v / l)); uv.push(...(U ? U.getElement(i, []) : [0, 0])); centre.push(w); }
  const taux = F.garder(n.getName()); if (taux < 1) { const cles = new Map(), re = new Uint32Array(pos.length / 3), np = [], nn = [], nu = []; for (let i = 0; i < re.length; i++) { const k = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]].map(v => v.toFixed(3)).join() + (m.i === undefined ? '' : '|' + uv[i * 2].toFixed(3) + '|' + uv[i * 2 + 1].toFixed(3)); if (!cles.has(k)) { cles.set(k, np.length / 3); np.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); nn.push(0, 0, 0); nu.push(uv[i * 2], uv[i * 2 + 1]); } const j = re[i] = cles.get(k); for (let a = 0; a < 3; a++) nn[j * 3 + a] += nor[i * 3 + a]; }
    const J = I.map(i => re[i]), A = Float32Array.from(nu), [R] = S.simplifyWithAttributes(J, Float32Array.from(np), 3, A, 2, [.4, .4], null, Math.floor(J.length * taux / 3) * 3, .03, []);
    /* normales : lisses entre faces proches, vives sur les arêtes */
    const som = []; for (let i = 0; i < R.length; i += 3) { const [a, b, c] = [R[i], R[i + 1], R[i + 2]].map(k => np.slice(k * 3, k * 3 + 3)), u = b.map((v, k) => v - a[k]), v = c.map((x, k) => x - a[k]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; som.push(f); }
    const adj = new Map(); R.forEach((k, i) => { const c = np.slice(k * 3, k * 3 + 3).map(v => v.toFixed(3)).join(); if (!adj.has(c)) adj.set(c, []); adj.get(c).push(Math.floor(i / 3)); }); const un = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
    pos.length = nor.length = uv.length = centre.length = 0; const vus = new Map(), K = []; R.forEach((k, i) => { const q = np.slice(k * 3, k * 3 + 3), f = un(som[Math.floor(i / 3)]), s = [0, 0, 0]; for (const j of adj.get(q.map(v => v.toFixed(3)).join())) { const g = un(som[j]); if (g[0] * f[0] + g[1] * f[1] + g[2] * f[2] > .75) som[j].forEach((v, a) => { s[a] += v; }); } const z = un(s), cle = k + '|' + z.map(v => v.toFixed(1)).join(); if (!vus.has(cle)) { vus.set(cle, pos.length / 3); pos.push(...q); nor.push(...z); uv.push(nu[k * 2], nu[k * 2 + 1]); centre.push([9, 9, 9]); } K.push(vus.get(cle)); }); I = Uint32Array.from(K); }
  /* Coordonnées de texture dans l'image commune ; un triangle qui déborde est replié. */
  const place = (i, u, v) => [(i % cases + .004 + Math.min(1, Math.max(0, u)) * .992) / cases, (Math.floor(i / cases) + .004 + Math.min(1, Math.max(0, v)) * .992) / cases];
  for (let t = 0; t < I.length; t += 3) {
    const T = [I[t], I[t + 1], I[t + 2]], c = centre[T[0]], g = F.piece(n.getName(), p.getMaterial().getName(), parents, c); if (!g) continue; const G = groupes[g] ??= { p: [], n: [], u: [], i: [], k: new Map() }; let e = [0, 0]; if (m.i !== undefined) e = [0, 1].map(a => { const l = T.map(k => uv[k * 2 + a]), mn = Math.min(...l), mx = Math.max(...l); return mn < -.02 || mx > 1.02 ? Math.floor((mn + mx) / 2) : 0; });
    for (const k of T) { const w = m.i !== undefined ? place(m.i, uv[k * 2] - e[0], uv[k * 2 + 1] - e[1]) : place(iPast, (m.p % 4 + .5) / 4, (Math.floor(m.p / 4) + .5) / 4), q = [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], z = [nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]], cle = [...q.map(v => v.toFixed(3)), ...z.map(v => v.toFixed(2)), ...w.map(v => v.toFixed(4))].join(); if (!G.k.has(cle)) { G.k.set(cle, G.p.length / 3); G.p.push(...q); G.n.push(...z); G.u.push(...w); } G.i.push(G.k.get(cle)); }
  }
}
const calques = []; for (const [i, a] of atlas.entries()) calques.push({ input: await sharp(Buffer.from(a.t.getImage())).removeAlpha().resize(F.case, F.case, { fit: 'fill' }).toBuffer(), left: i % cases * F.case, top: Math.floor(i / cases) * F.case });
{ const q = F.case / 4; for (const [i, c] of pastilles.entries()) calques.push({ input: { create: { width: q, height: q, channels: 3, background: c } }, left: iPast % cases * F.case + i % 4 * q, top: Math.floor(iPast / cases) * F.case + Math.floor(i / 4) * q }); }
const lignes = Math.ceil((iPast + 1) / cases), H = lignes * F.case, img = await sharp({ create: { width: F.image, height: F.image, channels: 3, background: '#555' } }).composite(calques).extract
  ? await sharp(await sharp({ create: { width: F.image, height: F.image, channels: 3, background: '#555' } }).composite(calques).png().toBuffer()).extract({ left: 0, top: 0, width: F.image, height: H }).jpeg({ quality: F.qualite, mozjpeg: true }).toBuffer() : null;
const b64 = a => Buffer.from(a.buffer).toString('base64'), out = { credit: F.credit, texture: 'data:image/jpeg;base64,' + img.toString('base64'), pieces: {} }; let tris = 0;
for (const [g, G] of Object.entries(groupes)) { let m = [1e9, 1e9, 1e9], M = [-1e9, -1e9, -1e9]; G.p.forEach((v, i) => { m[i % 3] = Math.min(m[i % 3], v); M[i % 3] = Math.max(M[i % 3], v); }); const e = M.map((v, i) => Math.max(1e-6, v - m[i])); tris += G.i.length / 3;
  out.pieces[g] = { m, e, p: b64(Uint16Array.from(G.p, (v, i) => Math.round((v - m[i % 3]) / e[i % 3] * 65535))), n: b64(Int8Array.from(G.n, v => Math.round(v * 127))), u: b64(Uint16Array.from(G.u, (v, i) => Math.round(Math.min(1, i % 2 ? v * F.image / H : v) * 65535))), i: b64(G.p.length / 3 > 65535 ? Uint32Array.from(G.i) : Uint16Array.from(G.i)) }; console.log(g, G.i.length / 3, 'faces', m.map(v => v.toFixed(2)).join(' '), M.map(v => v.toFixed(2)).join(' ')); }
const js = `/* ${F.credit}. Modèle allégé et adapté : voir outils/preparer_modeles.mjs */\nconst MODELE_${nom.toUpperCase()} = ${JSON.stringify(out)};\n`; writeFileSync(`src/modele-${nom}.js`, js); console.log(nom, tris, 'faces', js.length >> 10, 'Ko', 'image', F.image + 'x' + H, img.length >> 10, 'Ko', pastilles.length, 'pastilles');
