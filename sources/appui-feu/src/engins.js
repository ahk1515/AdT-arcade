/* ===== ENGINS : moyens amis, robots adverses, véhicules civils =====
   Tout est modelé ici, sauf le Griffon et les soldats, repris de Griffon Arcade.
   Convention : l'avant regarde +z, les roues touchent y = 0, l'unité est le mètre. */
const Engins = (() => {
  const T = THREE, P = Math.PI;

  /* ---------- Outils de modelage ---------- */
  const brut = g => { const n = g.index ? g.toNonIndexed() : g; if (n.attributes.uv) n.deleteAttribute('uv'); return n; };
  const fondre = l => T.mergeGeometries(l.flat(Infinity).map(brut));
  /* La peinture est projetée selon la face : le motif garde la même taille partout. */
  function projeter(g, taille) {
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); const [a, b] = x > y && x > z ? [p.getZ(i), p.getY(i)] : y > z ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)]; uv[i * 2] = a / taille; uv[i * 2 + 1] = b / taille; }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
  }
  const extruder = (pts, e, b) => { const s = new T.Shape(); pts.forEach(([a, c], i) => i ? s.lineTo(a, c) : s.moveTo(a, c)); return new T.ExtrudeGeometry(s, { depth: Math.max(.01, e - b * 2), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1 }).translate(0, 0, b); };
  /* Profil vu de côté, points [z, y], étiré en largeur. */
  const caisse = (pts, largeur, b = .05) => extruder(pts, largeur, b).translate(0, 0, -largeur / 2).rotateY(-P / 2);
  /* Contour vu de dessus, points [x, z], étiré en hauteur à partir de y. */
  const dalle = (pts, y, haut, b = .05) => extruder(pts.map(([x, z]) => [x, -z]), haut, b).rotateX(-P / 2).translate(0, y, 0);
  const boite = (l, h, p, x, y, z, rx = 0, ry = 0) => new T.BoxGeometry(l, h, p).rotateX(rx).rotateY(ry).translate(x, y, z);
  const cyl = (r1, r2, l, axe, x, y, z, n = 14) => { const g = new T.CylinderGeometry(r1, r2, l, n); if (axe === 'z') g.rotateX(P / 2); if (axe === 'x') g.rotateZ(P / 2); return g.translate(x, y, z); };
  const miroir = f => [-1, 1].map(f);
  const roue = (r, e, x, y, z) => cyl(r, r, e, 'x', x, y, z, 20), jante = (r, e, x, y, z) => cyl(r * .55, r * .46, e, 'x', x, y, z, 12);

  /* ---------- Peintures ---------- */
  function peinture(teintes, taches, graine) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let n = graine; const al = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
    g.fillStyle = teintes[0]; g.fillRect(0, 0, 512, 512);
    /* taches répétées sur les bords, pour un motif sans couture */
    for (let i = 0; i < taches; i++) { g.fillStyle = teintes[1 + i % Math.max(1, teintes.length - 1)] || teintes[0]; const x = al() * 512, y = al() * 512, k = Array.from({ length: 11 }, () => 34 + al() * 62), e = .5 + al() * .5, a = al() * 6.28; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.beginPath(); k.forEach((q, j) => { const t = j / 11 * 6.283; g[j ? 'lineTo' : 'moveTo'](Math.cos(t) * q * 1.4, Math.sin(t) * q * e); }); g.closePath(); g.fill(); g.restore(); } }
    for (let i = 0; i < 5200; i++) { const v = al() < .55 ? 18 : 205; g.fillStyle = `rgba(${v},${v - 6},${Math.max(0, v - 22)},${.05 + al() * .1})`; g.fillRect(al() * 512, al() * 512, 1 + al() * 4, 1 + al() * 2.5); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(150,130,95,${.03 + al() * .07})`; const y = al() * 512; g.fillRect(al() * 512, y, 6 + al() * 90, 2 + al() * 9); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  /* Usure commune : poussière qui monte des roues, coulures et taches, sans texture de plus. */
  function user(m, force = 1) {
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc; varying float vHaut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position; vHaut = normal.y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vLoc; varying float vHaut; float sale = 0.;
        float hU(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
        float nU(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hU(i), hU(i + vec3(1,0,0)), f.x), mix(hU(i + vec3(0,1,0)), hU(i + vec3(1,1,0)), f.x), f.y), mix(mix(hU(i + vec3(0,0,1)), hU(i + vec3(1,0,1)), f.x), mix(hU(i + vec3(0,1,1)), hU(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        { float g = nU(vLoc * 2.3) * .6 + nU(vLoc * 8.1) * .4, f = nU(vLoc * vec3(34., 9., 34.)); sale = clamp((smoothstep(1.7, .05, vLoc.y + g * .7) * .62 + smoothstep(.55, .85, g) * .22 + max(vHaut, 0.) * .16 * g) * ${force.toFixed(2)}, 0., .8);
          diffuseColor.rgb *= .80 + .32 * g + .10 * (f - .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.235, .185, .115) * (.75 + .5 * f), sale); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 1., sale * .9);');
    }; return m;
  }
  const mats = [], M = (o, chaud, force = 1) => { const m = new T.MeshStandardMaterial({ roughness: .72, metalness: .08, ...o }); m.userData = { chaud, env: .85 }; if (force) user(m, force); mats.push(m); return m; };
  const terre = M({ map: peinture(['#77634a', '#6f5b43'], 10, 31) }, '#4e4e4e');
  const noir = M({ color: '#23241f', roughness: .85 }, '#808080'), acier = M({ color: '#5f6058', roughness: .5, metalness: .5 }, '#8a8a8a'), vitre = M({ color: '#1a2226', roughness: .12, metalness: .65 }, '#1d1d1d', 0), gomme = M({ color: '#1f1f1c', roughness: .95 }, '#6d6d6d'), arme = M({ color: '#1b1c1a', roughness: .55, metalness: .25 }, '#5a5a5a', 0), tube = M({ color: '#4b4d3b', roughness: .7 }, '#4e4e4e', 0), clair = M({ color: '#6d6f68', roughness: .45, metalness: .4 }, '#8a8a8a', 0), sable = M({ color: '#a89a78', roughness: .95 }, '#161616'), beton = M({ color: '#99968a', roughness: .95 }, '#141414');
  const hostile = M({ map: peinture(['#5c5f58', '#45483f', '#717066', '#34362f'], 20, 5) }, '#8b8b8b'), blanc = M({ color: '#d8d6cb', roughness: .5 }, '#585858'), rouge = M({ color: '#a33a26', roughness: .5 }, '#6a6a6a'), bache = M({ map: peinture(['#6d6a52', '#5b5a47'], 12, 45), roughness: .98 }, '#2c2c2c'), bleu = M({ color: '#3f8fe0', roughness: .7 }, '#3a3a3a'), vertT = M({ color: '#3f6d35', roughness: .55 }, '#8a8a8a');
  const oeil = new T.MeshBasicMaterial({ color: new T.Color('#ff5a14').multiplyScalar(4), toneMapped: false });
  function piece(g, l, m, taille = 3.4) { const o = new T.Mesh(projeter(fondre(l), taille), m); o.castShadow = o.receiveShadow = true; g.add(o); return o; }
  const lueur = (g, x, y, z, l = .5, h = .09) => { const o = new T.Mesh(new T.BoxGeometry(l, h, .06), oeil); o.position.set(x, y, z); g.add(o); return o; };

  /* ---------- Modèles importés : Leclerc et Tigre ---------- */
  const octets = (t, Type) => { const b = atob(t), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Type(u.buffer); };
  function lire(d, [px, py, pz] = [0, 0, 0]) {
    const q = octets(d.p, Uint16Array), n = q.length / 3, p = new Float32Array(q.length), g = new T.BufferGeometry(); for (let i = 0; i < q.length; i++) p[i] = d.m[i % 3] + q[i] / 65535 * d.e[i % 3]; g.setAttribute('position', new T.BufferAttribute(p, 3).applyMatrix4(new T.Matrix4().makeTranslation(-px, -py, -pz)));
    g.setAttribute('normal', new T.BufferAttribute(octets(d.n, Int8Array), 3, true)); g.setAttribute('uv', new T.BufferAttribute(octets(d.u, Uint16Array), 2, true)); g.setIndex(new T.BufferAttribute(octets(d.i, n > 65535 ? Uint32Array : Uint16Array), 1)); return g;
  }
  const image = M0 => { const t = new T.TextureLoader().load(M0.texture); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const monter = (g, geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const verriere = M({ color: '#141c20', roughness: .06, metalness: .35, transparent: true, opacity: .8 }, '#1d1d1d', 0);
  function leclerc() {
    const D = MODELE_LECLERC.pieces, m = M({ map: image(MODELE_LECLERC), roughness: .78, side: T.DoubleSide }, '#5a5a5a', .8), g = new T.Group(), tour = new T.Group(), can = new T.Group(), A = [0, 1.35, .1], B = [.02, 1.83, 1.94];
    monter(g, lire(D.coque), m); tour.name = 'tourelle'; tour.position.set(...A); g.add(tour); monter(tour, lire(D.tourelle, A), m); monter(tour, lire(D.tourelleVerre, A), vitre);
    can.name = 'canon'; can.position.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); tour.add(can); monter(can, lire(D.canon, B), m); const b = new T.Object3D(); b.name = 'bouche'; b.position.set(0, 0, 4.1); can.add(b);
    g.userData = { tourelle: tour, canon: can, bouche: b, haut: 2.6 }; return g;
  }

  /* ---------- CAESAR ---------- */
  const bariole = M({ map: peinture(['#56683c', '#6d4a34', '#2c2d29'], 15, 77), roughness: .8 }, '#4e4e4e');
  function caesar() {
    const terre = bariole, g = new T.Group(), can = new T.Group(), zs = [3.9, -1.75, -3.2];
    piece(g, [boite(1.05, .34, 9.2, 0, .98, -.2), caisse([[1.75, 1.05], [3.45, 1.0], [3.5, 1.95], [3.18, 2.92], [2.98, 3.02], [1.85, 3.02], [1.72, 2.85]], 2.4, .07), caisse([[3.4, 1.0], [4.95, .95], [5.02, 1.3], [4.9, 1.72], [4.55, 1.92], [3.42, 2.06]], 1.75, .10), boite(2.42, .3, .32, 0, .92, 4.98), [1.95, 2.35, 2.75].map(z => boite(2.3, .035, .09, 0, 3.05, z)), boite(2.4, .75, 1.3, 0, 1.6, 1.0), boite(2.3, .5, 1.6, 0, 1.45, -.2), miroir(s => [boite(.5, .8, 2.2, s * .95, 1.72, -.35), caisse([[2.95, .72], [3.1, 1.25], [3.45, 1.5], [4.35, 1.5], [4.75, 1.2], [4.85, .8], [4.7, .8], [4.55, 1.14], [4.25, 1.36], [3.5, 1.36], [3.25, 1.14], [3.12, .72]], .62, .03).translate(s * .98, 0, 0), boite(.62, .06, 1.5, s * .9, 1.47, 3.95)]), boite(2.35, .12, 3.5, 0, 1.36, -2.7), boite(1.5, .5, 1.1, 0, 1.75, -3.2)], terre);
    piece(g, miroir(s => zs.map(z => roue(.62, .42, s * 1.02, .62, z))), gomme); piece(g, miroir(s => zs.map(z => jante(.62, .46, s * 1.02, .62, z))), terre);
    piece(g, [miroir(s => [boite(1.02, .66, .04, s * .54, 2.42, 3.375, -.318), boite(.04, .52, .52, s * 1.205, 2.42, 2.92), boite(.04, .48, .42, s * 1.205, 2.42, 2.22)])], vitre);
    piece(g, miroir(s => [cyl(.10, .10, .05, 'z', s * .98, 1.06, 5.15, 14)]), clair, 1);
    piece(g, [boite(1.15, .42, .06, 0, 1.45, 5.03), boite(1.0, .03, 1.0, 0, 1.99, 4.1, .06), miroir(s => [boite(.16, .42, .08, s * 1.42, 2.35, 3.3), boite(.3, .03, .03, s * 1.3, 2.52, 3.3), boite(.42, .36, 1.0, s * .98, .82, 1.6), cyl(.24, .24, 1.0, 'z', s * 1.0, .82, .4, 16), boite(.36, .08, .3, s * 1.05, .55, 2.5), cyl(.05, .05, 1.5, 'y', s * .85, .78, -4.35, 8), cyl(.08, .08, .8, 'z', s * .5, 1.7, -4.3, 8)])], noir);
    /* bêche arrière au sol */ piece(g, [boite(2.3, .9, .14, 0, .28, -5.25, .25), boite(1.6, .16, 1.2, 0, .62, -4.7, .3)], acier);
    can.position.set(0, 2.15, -3.4); g.add(can); can.rotation.x = -.72;
    piece(can, [boite(.7, .62, 1.5, 0, 0, .1), boite(.5, .24, 3.0, 0, -.32, 1.6), cyl(.17, .2, 1.2, 'z', 0, 0, 1.3), cyl(.13, .165, 3.6, 'z', 0, 0, 3.6), cyl(.11, .13, 2.4, 'z', 0, 0, 6.5), miroir(s => cyl(.08, .08, 2.6, 'z', s * .27, .24, 1.5, 8))], terre); piece(can, [cyl(.14, .14, .62, 'z', 0, 0, 7.9), boite(.36, .2, .14, 0, 0, 7.75), boite(.36, .2, .14, 0, 0, 8.03), boite(.5, .5, .5, 0, 0, -.8)], acier);
    const b = new T.Object3D(); b.name = 'bouche'; b.position.set(0, 0, 8.3); can.add(b); g.userData = { canon: can, bouche: b, haut: 3 }; return g;
  }

  /* ---------- Griffon MEPAC : le Griffon, avec un mortier de 120 mm dans le toit ---------- */
  function mepac(engin) {
    const g = engin.allie(), can = new T.Group(); g.children.at(-1).visible = false;
    piece(g, [boite(1.9, .12, 2.3, 0, 2.62, -2.15), miroir(s => boite(.08, 1.0, 2.2, s * 1.3, 3.0, -2.15, 0, 0).translate(s * -1.3, -3.0, 0).rotateZ(s * -.5).translate(s * 1.3, 2.95, 0))], terre); piece(g, [cyl(.62, .66, .18, 'y', 0, 2.72, -2.1, 20)], acier);
    can.position.set(0, 2.85, -2.1); can.rotation.set(-1.08, P, 0, 'YXZ'); g.add(can); piece(can, [cyl(.095, .11, 2.1, 'z', 0, 0, .85), cyl(.15, .15, .5, 'z', 0, 0, .1), boite(.5, .3, .5, 0, -.2, .1)], acier); piece(can, [cyl(.125, .125, .12, 'z', 0, 0, 1.86), miroir(s => cyl(.04, .04, 1, 'z', s * .2, -.1, .5, 8))], noir);
    const b = new T.Object3D(); b.name = 'bouche'; b.position.set(0, 0, 2.1); can.add(b); Object.assign(g.userData, { canon: can, bouche: b, haut: 3 }); return g;
  }

  /* ---------- Soldats : treillis français, bariolage Centre-Europe ---------- */
  const treillis = new T.MeshStandardMaterial({ roughness: .94, metalness: 0 }); treillis.userData = { chaud: '#8f8f8f', env: .35 }; mats.push(treillis);
  treillis.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 teinte; varying vec4 vT; varying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = teinte; vLoc = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vT; varying vec3 vLoc;
      float hS(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float nS(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hS(i), hS(i + vec3(1,0,0)), f.x), mix(hS(i + vec3(0,1,0)), hS(i + vec3(1,1,0)), f.x), f.y), mix(mix(hS(i + vec3(0,0,1)), hS(i + vec3(1,0,1)), f.x), mix(hS(i + vec3(0,1,1)), hS(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float tache(vec3 p, float g){ p += (nS(p * 2.7 + g) - .5) * .55; return nS(p + g) * .68 + nS(p * 2.6 + g * 3.) * .32; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q = vLoc * vec3(7.5, 14., 7.5), k = vec3(.330, .285, .170); k = mix(k, vec3(.088, .118, .046), smoothstep(.49, .51, tache(q, 3.))); k = mix(k, vec3(.125, .066, .034), smoothstep(.555, .575, tache(q * .95, 17.))); k = mix(k, vec3(.022, .023, .019), smoothstep(.60, .62, tache(q * vec3(1.1, 1.5, 1.1), 41.)));
        vec3 t = vT.rgb * vT.rgb; float trame = .93 + .14 * hS(floor(vLoc * 700.)); diffuseColor.rgb = mix(t, t * k * 1.12, vT.a) * trame; }`);
  };
  const moulesS = {};
  /* pose : 'jumelles' ou 'fusil' ; radio : antenne souple sur le sac. */
  function soldat(pose, radio) {
    if (!moulesS[pose]) { const d = MODELE_SOLDAT.pieces[pose], q = octets(d.p, Uint16Array), p = new Float32Array(q.length), g = new T.BufferGeometry(); for (let i = 0; i < q.length; i++) p[i] = d.m[i % 3] + q[i] / 65535 * d.e[i % 3]; g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(octets(d.n, Int8Array), 3, true)); g.setAttribute('teinte', new T.BufferAttribute(octets(d.c, Uint8Array), 4, true)); g.setIndex(new T.BufferAttribute(octets(d.i, Uint16Array), 1)); moulesS[pose] = g; }
    const g = new T.Group(); monter(g, moulesS[pose], treillis);
    if (pose === 'fusil') { const f = new T.Group(); f.position.set(-.075, 1.075, .14); f.rotation.set(-.03, .16, 0, 'YXZ'); g.add(f); piece(f, [boite(.042, .062, .22, 0, .01, .10), boite(.036, .052, .26, 0, .018, .33), cyl(.009, .009, .24, 'z', 0, .022, .56, 8), cyl(.013, .013, .05, 'z', 0, .022, .68, 8), boite(.030, .12, .055, 0, -.075, .15, -.12), boite(.028, .09, .035, 0, -.055, .03, .3), boite(.034, .085, .06, 0, .0, -.12), cyl(.014, .014, .12, 'z', 0, .008, -.05, 8), boite(.036, .042, .075, 0, .078, .12), cyl(.021, .021, .05, 'z', 0, .08, .13, 10), boite(.02, .07, .03, 0, -.04, .40)], arme, 1); }
    if (radio) piece(g, [cyl(.004, .007, .85, 'y', 0, 0, 0, 5).rotateX(-.16).translate(.13, 1.60, -.33), cyl(.013, .013, .07, 'y', .13, 1.2, -.26, 8)], arme, 1);
    return g;
  }

  /* ---------- Akeron MP : poste de tir et ses deux servants ---------- */
  function akeron() {
    const g = new T.Group(), can = new T.Group(); can.position.set(0, .98, .25); g.add(can);
    piece(can, [cyl(.075, .075, 1.12, 'z', 0, .06, .1, 20), cyl(.098, .098, .10, 'z', 0, .06, .66, 20), cyl(.098, .098, .12, 'z', 0, .06, -.46, 20), cyl(.081, .081, .03, 'z', 0, .06, .3, 20), cyl(.081, .081, .03, 'z', 0, .06, -.15, 20), boite(.03, .05, .5, 0, .15, .1)], tube, 1); piece(can, [boite(.17, .20, .30, -.19, .06, .05), boite(.12, .10, .16, -.19, .06, -.17), cyl(.036, .044, .07, 'z', -.19, .065, -.28, 14), boite(.10, .12, .12, 0, -.06, 0), boite(.18, .025, .03, .1, -.09, -.16), boite(.025, .10, .03, .19, -.10, -.16)], arme, 1); piece(can, [cyl(.055, .055, .012, 'z', -.215, .08, .205, 18), cyl(.026, .026, .012, 'z', -.135, .10, .205, 14)], vitre, 1);
    piece(g, [...[0, 1, 2].map(i => cyl(.013, .018, 1.0, 'y', 0, -.45, 0, 7).rotateX(.5).rotateY(i * 2.094 + .5).translate(0, .84, .25)), cyl(.045, .05, .12, 'y', 0, .85, .25, 12)], arme, 1);
    const a = soldat('jumelles'), b = soldat('fusil', 1); a.position.set(-.19, -.21, -.36); a.rotation.y = .06; b.position.set(.95, 0, -.55); b.rotation.y = .3; g.add(a, b);
    piece(g, [cyl(.095, .095, 1.2, 'z', 1.75, .11, -.2, 16), cyl(.095, .095, 1.2, 'z', 1.98, .11, -.25, 16), cyl(.11, .11, .09, 'z', 1.75, .11, .4, 16), cyl(.11, .11, .09, 'z', 1.98, .11, .35, 16)], tube, 2); const o = new T.Object3D(); o.name = 'bouche'; o.position.set(0, .06, .9); can.add(o); g.userData = { canon: can, bouche: o, haut: 1.4 }; return g;
  }

  const flou = new T.MeshBasicMaterial({ color: '#1d1e1a', transparent: true, opacity: .13, depthWrite: false, side: T.DoubleSide });
  function tigre() {
    const D = MODELE_TIGRE.pieces, t = image(MODELE_TIGRE), m = M({ map: t, roughness: .66, side: T.DoubleSide }, '#555555', .45), pale = M({ map: t, color: '#4d4e49', roughness: .6, side: T.DoubleSide }, '#6a6a6a', 0), g = new T.Group();
    monter(g, lire(D.coque), m); monter(g, lire(D.verre), verriere).castShadow = false;
    const rotor = new T.Group(); rotor.position.set(0, 3.6, 0); monter(rotor, lire(D.rotor, [0, 3.6, 0]).scale(1.3, 1, 1.3), pale); const d = new T.Mesh(new T.CircleGeometry(6.4, 48).rotateX(-P / 2), flou); d.position.y = .04; rotor.add(d); g.add(rotor);
    const A = [-.49, 3.02, -7.8], anti = new T.Group(); anti.position.set(...A); monter(anti, lire(D.anti, A), pale); const e = new T.Mesh(new T.CircleGeometry(1.3, 28).rotateY(P / 2), flou); anti.add(e); g.add(anti);
    const b = new T.Object3D(); b.name = 'bouche'; b.position.set(2, 1.3, 1.1); g.add(b); g.userData = { rotor, anti, bouche: b, haut: 4 }; return g;
  }

  /* Missile en vol : corps, ailes et gouvernes, un peu grossi pour rester lisible. */
  function missile() { const g = new T.Group(); piece(g, [cyl(.07, .07, 1.15, 'z', 0, 0, 0, 16), cyl(.02, .07, .16, 'z', 0, 0, .65, 16), [0, 1, 2, 3].map(i => boite(.26, .008, .22, .16, 0, -.05).rotateZ(i * P / 2 + .785)), [0, 1, 2, 3].map(i => boite(.12, .008, .10, .11, 0, -.5).rotateZ(i * P / 2 + .785))], clair, 1); piece(g, [cyl(.072, .072, .06, 'z', 0, 0, .4, 16), cyl(.05, .06, .05, 'z', 0, 0, -.6, 14)], arme, 1); g.scale.setScalar(1.5); return g; }

  /* ---------- Drone de l'infanterie ---------- */
  function drone() {
    const g = new T.Group(), h = []; piece(g, [caisse([[-.16, 0], [.16, 0], [.2, .05], [.12, .1], [-.13, .1], [-.18, .05]], .13, .02), miroir(s => [boite(.3, .022, .035, s * .16, .07, .1, 0, s * -.5), boite(.3, .022, .035, s * .16, .07, -.1, 0, s * .5)])], arme, 1); piece(g, [miroir(s => [cyl(.022, .022, .05, 'y', s * .29, .085, .17, 8), cyl(.022, .022, .05, 'y', s * .29, .085, -.17, 8), boite(.015, .1, .015, s * .12, -.05, 0)])], clair, 1); piece(g, [new T.SphereGeometry(.035, 12, 8).translate(0, -.02, .16)], vitre, 1);
    for (const x of [-.29, .29]) for (const z of [-.17, .17]) { const o = new T.Group(); o.position.set(x, .115, z); piece(o, [boite(.26, .004, .018, 0, 0, 0)], arme, 1); const d = new T.Mesh(new T.CircleGeometry(.135, 20).rotateX(-P / 2), flou); o.add(d); g.add(o); h.push(o); }
    g.userData = { helices: h, haut: .15 }; return g;
  }

  /* ---------- Robots adverses ---------- */
  function charRobot() {
    const g = new T.Group(), tour = new T.Group(), can = new T.Group();
    piece(g, [caisse([[-3.2, .8], [-3.3, 1.3], [1.4, 1.38], [3.3, .95], [2.9, .5], [-2.9, .5]], 2.2), miroir(s => caisse([[-3.3, 1.02], [-3.3, 1.34], [2.0, 1.34], [3.3, 1.05]], .75, .03).translate(s * 1.4, 0, 0))], hostile); piece(g, miroir(s => caisse([[-3.3, .75], [-2.8, .06], [2.5, .06], [3.3, .7], [2.9, 1.06], [-3.0, 1.06]], .6, .03).translate(s * 1.42, 0, 0)), noir); piece(g, miroir(s => [-2.2, -1.1, 0, 1.1, 2.2].map(z => cyl(.4, .36, .14, 'x', s * 1.72, .5, z, 14))), acier);
    tour.name = 'tourelle'; can.name = 'canon'; tour.position.set(0, 1.36, -.2); g.add(tour); piece(tour, [caisse([[-1.7, 0], [-1.75, .5], [-.6, .78], [.5, .72], [1.75, .22], [1.6, 0]], 1.9, .1), boite(.5, .4, .7, .55, .9, -.4), boite(.35, .3, .5, -.6, .85, -.5)], hostile); piece(tour, [cyl(.012, .02, 1.7, 'y', -.8, 1.5, -1.4, 5), cyl(.3, .3, .1, 'y', 0, .8, -.2, 14)], noir); lueur(tour, .55, .95, -.03, .36, .12); lueur(tour, 0, .42, 1.42, .6, .07).rotation.x = -.4;
    can.position.set(0, .34, 1.5); tour.add(can); piece(can, [cyl(.11, .14, 4.2, 'z', 0, 0, 2.1), cyl(.17, .17, .55, 'z', 0, 0, 2.5), cyl(.17, .17, .5, 'z', 0, 0, 4.3)], acier); const b = new T.Object3D(); b.name = 'bouche'; b.position.set(0, 0, 4.6); can.add(b); g.userData = { tourelle: tour, canon: can, bouche: b, haut: 1.5, r: 3.2 }; return g;
  }
  function camionRobot(k) {
    const g = new T.Group(), zs = [2.6, -1.2, -2.6]; piece(g, [boite(2.1, .3, 7.6, 0, 1.0, 0), caisse([[2.0, .9], [3.9, .85], [4.0, 1.4], [3.2, 2.1], [2.0, 2.2]], 2.3, .08), boite(2.4, .16, 5.4, 0, 1.24, -1.1)], hostile); piece(g, miroir(s => zs.map(z => roue(.58, .4, s * .98, .58, z))), gomme); piece(g, miroir(s => zs.map(z => jante(.58, .44, s * .98, .58, z))), hostile);
    if (k % 2) piece(g, [boite(2.35, 1.75, 5.1, 0, 2.2, -1.1)], hostile); else piece(g, [caisse([[-1.18, 1.3], [-1.18, 2.4], [-.75, 3.0], [.75, 3.0], [1.18, 2.4], [1.18, 1.3]], 5.1, .04).rotateY(P / 2).translate(0, 0, -1.1)], bache);
    lueur(g, 0, 1.72, 3.66, 1.3, .1).rotation.x = -.8; g.userData = { haut: 1.8, r: 3.4 }; return g;
  }
  function obusierRobot() {
    const g = new T.Group(), can = new T.Group(); piece(g, [caisse([[-3, .8], [-3.05, 1.35], [2.4, 1.35], [3.1, .95], [2.8, .55], [-2.8, .55]], 2.7), caisse([[-2.8, 1.35], [-2.9, 2.7], [.2, 2.75], [1.1, 1.5], [1.1, 1.35]], 2.5, .1)], hostile); piece(g, miroir(s => caisse([[-3.1, .7], [-2.7, .06], [2.4, .06], [3.1, .7], [2.7, 1.0], [-2.9, 1.0]], .55, .03).translate(s * 1.38, 0, 0)), noir); lueur(g, .7, 2.2, .76, .4, .12);
    can.position.set(0, 2.1, .2); can.rotation.x = -.62; g.add(can); piece(can, [cyl(.13, .19, 6, 'z', 0, 0, 3), cyl(.21, .21, .5, 'z', 0, 0, 6), boite(.6, .6, 1, 0, 0, .3)], acier); const b = new T.Object3D(); b.name = 'bouche'; b.position.set(0, 0, 6.4); can.add(b); g.userData = { canon: can, bouche: b, haut: 1.9, r: 3.4 }; return g;
  }
  function solairRobot() {
    const g = camionRobot(1); g.children.at(-2).visible = false; const t = new T.Group(), rad = new T.Group(); t.position.set(0, 1.4, -1.7); g.add(t); piece(t, [cyl(.7, .8, .5, 'y', 0, .2, 0, 16), boite(1.1, .5, 1.6, 0, .7, 0)], hostile); piece(t, miroir(s => [0, 1].map(i => cyl(.17, .17, 3.2, 'z', 0, 0, 0, 12).rotateX(-.7).translate(s * (.85 + i * .38), 1.7, .3))), blanc); rad.name = 'radar'; rad.position.set(0, 3.1, .9); g.add(rad); piece(rad, [boite(1.9, 1.0, .12, 0, .75, 0, -.2), cyl(.09, .12, 1.6, 'y', 0, -.5, 0, 8)], hostile); lueur(rad, 0, .75, .1, 1.5, .08); g.userData = { radar: rad, haut: 2.2, r: 3.6 }; return g;
  }
  function bunker() {
    const g = new T.Group(); piece(g, [caisse([[-3.2, -1.5], [-3.2, 1.9], [-2.6, 2.4], [2.2, 2.4], [3.4, 1.5], [3.4, -1.5]], 7.4, .16)], beton, 5); const sacs = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 9 - j; i++) sacs.push(new T.CapsuleGeometry(.2, .42, 3, 7).rotateZ(P / 2).translate(-3.3 + i * .82 + j * .4, .18 + j * .34, 4.3 + (i % 2) * .06)); piece(g, sacs, sable); piece(g, [boite(4.4, .52, .4, 0, 1.36, 3.42), boite(2.6, .2, 2.2, .4, 2.48, -.6)], noir); const can = new T.Group(); can.position.set(0, 1.36, 3.4); g.add(can); piece(can, [cyl(.07, .09, 1.6, 'z', 0, 0, .7), cyl(.07, .09, 1.3, 'z', -1.4, 0, .5)], acier); lueur(g, 1.2, 1.36, 3.64, .8, .14); const b = new T.Object3D(); b.name = 'bouche'; b.position.set(0, 0, 1.6); can.add(b); g.userData = { canon: can, bouche: b, haut: 1.4, r: 3.8 }; return g;
  }

  /* ---------- Civils ---------- */
  function tracteur() { const g = new T.Group(); piece(g, [boite(.95, .75, 1.7, 0, 1.25, 1.0), miroir(s => boite(.42, .1, 1.3, s * .85, 1.72, -.75))], vertT); piece(g, [miroir(s => [roue(.82, .42, s * .88, .82, -.75), roue(.48, .3, s * .75, .48, 1.45)]), cyl(.05, .05, .9, 'y', .3, 1.95, 1.4, 8)], gomme); piece(g, [miroir(s => [jante(.82, .46, s * .88, .82, -.75), jante(.48, .34, s * .75, .48, 1.45)])], blanc); piece(g, [boite(1.35, 1.15, 1.3, 0, 2.2, -.6)], vitre); piece(g, [boite(1.5, .12, 1.5, 0, 2.82, -.6), boite(2.1, .8, 3.8, 0, 1.35, -4.2)], rouge); piece(g, miroir(s => roue(.5, .3, s * .95, .5, -4.6)), gomme); piece(g, [boite(1.95, .6, 3.5, 0, 1.95, -4.2)], sable); g.userData = { haut: 1.5, r: 3 }; return g; }
  function minibus() { const g = new T.Group(); piece(g, [caisse([[-2.9, .5], [-2.95, 2.3], [-2.7, 2.5], [1.6, 2.5], [2.35, 1.6], [3.0, 1.35], [3.05, .5]], 2.05, .1)], blanc); piece(g, [miroir(s => [-2.1, -1.0, .1, 1.1].map(z => boite(.04, .62, .86, s * 1.03, 1.85, z))), boite(1.8, 1.0, .05, 0, 2.08, 2.11, -.69), boite(1.6, .6, .05, 0, 1.9, -2.96)], vitre); piece(g, miroir(s => [roue(.4, .26, s * .9, .4, 1.9), roue(.4, .26, s * .9, .4, -1.8)]), gomme); piece(g, [boite(2.1, .16, 5.6, 0, 1.2, 0)], rouge); g.userData = { haut: 1.4, r: 2.6 }; return g; }
  /* Sacs de sable du poste ami, avec panneau bleu d'identification. */
  function abri() { const g = new T.Group(), l = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 13; i++) { const a = -1.1 + (i + (j % 2) * .5) * .17; l.push(new T.CapsuleGeometry(.2, .5, 3, 7).rotateZ(P / 2).rotateY(a).translate(Math.sin(a) * 4.6, .18 + j * .33, Math.cos(a) * 4.6 - 2.4)); } piece(g, l, sable); piece(g, [boite(1.4, .06, 1.4, 0, .1, -2.4)], bleu); return g; }

  function robotLeger(k) { const r = Acteurs.robot(), n = k % 3 === 2 ? 1 : 0; r.formes.forEach((f, i) => { f.visible = i === n; }); r.feu.color.set('#ff5a14').multiplyScalar(4); r.g.userData = { haut: 1.1, r: 1.7 }; return r.g; }

  /* Copies légères : la forme est calculée une fois par type, puis partagée. */
  const moules = {};
  function copie(type, k = 0) {
    const cle = type + (['robotLeger', 'camionRobot'].includes(type) ? k % 3 : ''); if (!moules[cle]) { const g = { robotLeger, camionRobot, charRobot, obusierRobot, solairRobot, bunker, tracteur, minibus }[type](k); moules[cle] = { g, haut: g.userData.haut, r: g.userData.r }; g.userData = {}; g.traverse(o => { o.userData = {}; }); }
    const m = moules[cle], c = m.g.clone(true); c.userData = { haut: m.haut, r: m.r }; return c;
  }
  /* Épave : tout noircit, et reste chaud en infrarouge. */
  const brule = M({ color: '#1c1a17', roughness: 1 }, '#c4c4c4'); function carboniser(g) { g.traverse(o => { if (o.isMesh && o.material !== flou) o.material = o.material === oeil ? noir : brule; if (o.isSprite) o.visible = false; }); }
  function chaleur(ir) { for (const m of mats) { m.emissive.set(ir ? m.userData.chaud : '#000'); m.envMapIntensity = ir ? 0 : m.userData.env; } }
  function reflets(t) { mats.forEach(m => { m.envMap = t; m.envMapIntensity = m.userData.env; m.needsUpdate = true; }); }
  function nuit(v) { mats.forEach(m => { m.userData.env = v ? .03 : .85; m.envMapIntensity = m.userData.env; }); }
  return { leclerc, caesar, mepac, akeron, tigre, drone, charRobot, camionRobot, obusierRobot, solairRobot, bunker, tracteur, minibus, abri, robotLeger, copie, carboniser, soldat, missile, chaleur, reflets, nuit };
})();
