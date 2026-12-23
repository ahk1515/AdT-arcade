/* ===== ENGINS DU GÉNIE : EBG, EGAME, SPRAT, EFA, robot, camions, objets =====
   Modelés pour ce jeu, sauf le Griffon et le Leclerc. Outils de modelage et soldats repris d'Appui Feu.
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
    m.customProgramCacheKey = () => 'usure' + force;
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
  const noir = M({ color: '#23241f', roughness: .85 }, '#808080'), acier = M({ color: '#5f6058', roughness: .5, metalness: .5 }, '#8a8a8a'), vitre = M({ color: '#4a585e', roughness: .06, metalness: .92 }, '#1d1d1d', 0), gomme = M({ color: '#1f1f1c', roughness: .95 }, '#6d6d6d'), arme = M({ color: '#1b1c1a', roughness: .55, metalness: .25 }, '#5a5a5a', 0), tube = M({ color: '#4b4d3b', roughness: .7 }, '#4e4e4e', 0), clair = M({ color: '#6d6f68', roughness: .45, metalness: .4 }, '#8a8a8a', 0), sable = M({ color: '#a89a78', roughness: .95 }, '#161616'), beton = M({ color: '#99968a', roughness: .95 }, '#141414');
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
  function leclercBase() {
    const D = MODELE_LECLERC.pieces, m = M({ map: image(MODELE_LECLERC), roughness: .78, side: T.DoubleSide }, '#5a5a5a', .8), g = new T.Group(), tour = new T.Group(), can = new T.Group(), A = [0, 1.35, .1], B = [.02, 1.83, 1.94];
    monter(g, lire(D.coque), m); tour.name = 'tourelle'; tour.position.set(...A); g.add(tour); monter(tour, lire(D.tourelle, A), m); monter(tour, lire(D.tourelleVerre, A), vitre);
    can.name = 'canon'; can.position.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); tour.add(can); monter(can, lire(D.canon, B), m); const b = new T.Object3D(); b.name = 'bouche'; b.position.set(0, 0, 4.1); can.add(b);
    g.userData = { tourelle: tour, canon: can, bouche: b, haut: 2.6 }; return g;
  }

  const bariole = M({ map: peinture(['#56683c', '#6d4a34', '#2c2d29'], 15, 77), roughness: .8 }, '#4e4e4e');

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


  /* ---------- Trains de roulement ---------- */
  const vert = bariole, vertT2 = M({ map: peinture(['#5a6a40', '#526139'], 12, 21) }), jaune = M({ color: '#c98a1c', roughness: .6 }), orange = M({ color: '#d9571a', roughness: .6 }, 0, 0), toile = M({ color: '#7c7a5d', roughness: .98 }), bois = M({ color: '#6b4f33', roughness: .98 }), boisClair = M({ color: '#c39b66', roughness: .95 }), alu = M({ map: peinture(['#6d7355', '#646a4e'], 14, 9), roughness: .6, metalness: .25 }, 0, .4), usee = M({ color: '#9a978c', roughness: .35, metalness: .75 }, 0, .5), caoutchouc = M({ color: '#2f312e', roughness: .62 }, 0, .12), rouille = M({ color: '#6e3f26', roughness: .95 }), grisB = M({ color: '#a3a096', roughness: .96 });
  const phareM = M({ color: '#c9c8bd', roughness: .12, metalness: .75 }, 0, 0), gyro = new T.MeshBasicMaterial({ color: new T.Color('#ff9a1e').multiplyScalar(2.4), toneMapped: false });
  const moules = {}, moule = (k, f) => moules[k] ||= f();
  function pneu(r, e) { return moule('p' + r + e, () => { const l = [new T.TorusGeometry(r - e * .34, e * .36, 10, 28).scale(1, 1, 1.32).rotateY(P / 2), cyl(r * .93, r * .93, e * .66, 'x', 0, 0, 0, 28)]; for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * P; for (const s of [-1, 1]) l.push(new T.BoxGeometry(e * .46, r * .075, r * .1).rotateY(s * .5).translate(s * e * .24, r - r * .02, 0).rotateX(a + s * .06)); } return projeter(fondre(l), 1); }); }
  function jantes(r, e) { return moule('j' + r + e, () => { const R = r * .58, l = [cyl(R, R, e * .74, 'x', 0, 0, 0, 24), cyl(R * .34, R * .4, e * 1.02, 'x', 0, 0, 0, 14)]; for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * P; l.push(cyl(R * .085, R * .085, e * .86, 'x', 0, Math.cos(a) * R * .62, Math.sin(a) * R * .62, 6)); } return projeter(fondre(l), 2); }); }
  /* Roues : chacune tourne, braque et suit le sol. */
  function roues(g, liste, r, e, mat) { return liste.map(([x, z, dir = 0]) => { const b = new T.Group(), o = new T.Group(); for (const [geo, m] of [[pneu(r, e), gomme], [jantes(r, e), mat]]) { const k = new T.Mesh(geo, m); k.castShadow = k.receiveShadow = true; o.add(k); } b.position.set(x, r, z); b.add(o); g.add(b); return { b, o, x, z, r, dir }; }); }
  /* Chenille : boucle de patins qui défile réellement. */
  function chenille(g, x, contour, large, pas = .17) {
    const L = []; let tot = 0; contour.forEach((a, i) => { const b = contour[(i + 1) % contour.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); L.push([a, b, l, tot]); tot += l; }); const n = Math.round(tot / pas), geo = moule('c' + large, () => projeter(fondre([boite(large, .035, .15, 0, 0, 0), boite(large * .86, .05, .045, 0, .035, 0), boite(.07, .09, .05, 0, -.05, 0)]), 1.5)), m = new T.InstancedMesh(geo, noir, n), o = new T.Object3D(); m.castShadow = true; m.frustumCulled = false; g.add(m); let av = 1e9;
    return d => { if (Math.abs(d - av) < .004) return; av = d; for (let i = 0; i < n; i++) { let s = ((i / n * tot + d) % tot + tot) % tot, k = 0; while (k < L.length - 1 && s > L[k + 1][3]) k++; const [a, b, l, t0] = L[k], t = (s - t0) / l; o.position.set(x, a[1] + (b[1] - a[1]) * t, a[0] + (b[0] - a[0]) * t); o.rotation.x = -Math.atan2(b[1] - a[1], b[0] - a[0]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; };
  }
  const arrondi = (pts, r = .18, n = 4) => pts.flatMap((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), q = Math.min(r, lu / 2, lv / 2), A = [p[0] + u[0] / lu * q, p[1] + u[1] / lu * q], B = [p[0] + v[0] / lv * q, p[1] + v[1] / lv * q]; return Array.from({ length: n }, (_, k) => { const t = k / (n - 1), s = 1 - t; return [s * s * A[0] + 2 * s * t * p[0] + t * t * B[0], s * s * A[1] + 2 * s * t * p[1] + t * t * B[1]]; }); });
  const barres = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0));
  const verin = (g, m) => { const o = new T.Group(); piece(o, [cyl(.075, .075, 1, 'z', 0, 0, .5, 10)], m || vert); const t = piece(o, [cyl(.045, .045, 1, 'z', 0, 0, .5, 8)], usee); g.add(o); const a = new T.Vector3(), b = new T.Vector3(); return (x, y, z, X, Y, Z) => { a.set(x, y, z); b.set(X, Y, Z); const l = a.distanceTo(b), c = Math.min(.9, l * .55); o.position.copy(a); o.rotation.set(-Math.asin((Y - y) / l), Math.atan2(X - x, Z - z), 0, 'YXZ'); o.children[0].scale.z = c; t.position.z = c * .6; t.scale.z = l - c * .6; }; };
  /* Lame de bouteur : tôle galbée, tranchant d'acier usé. */
  function lameDozer(large, haut, mat) {
    const g = new T.Group(), prof = [[.28, 0], [.1, .12], [.02, haut * .35], [.05, haut * .7], [.2, haut], [.13, haut + .04], [-.06, haut * .72], [-.1, haut * .35], [-.02, .05]]; piece(g, [caisse(prof, large, .015), barres(6, (i, t) => boite(.07, haut * .74, .16, (t - .5) * (large - .3), haut * .47, -.11)), boite(large * .92, .1, .16, 0, haut * .24, -.12), boite(large * .92, .1, .14, 0, haut * .78, -.05), miroir(s => caisse([[.32, 0], [.24, haut], [-.08, haut * .8], [-.06, .05]], .05, .01).translate(s * large / 2, 0, 0))], mat, 2.4); piece(g, [boite(large, .16, .035, 0, .06, .2, .75), miroir(s => boite(.3, .24, .05, s * (large / 2 - .16), .09, .21, .75))], usee); piece(g, miroir(s => [cyl(.016, .016, .62, 'y', s * (large / 2 - .03), haut + .28, .1, 6), cyl(.034, .034, .13, 'y', s * (large / 2 - .03), haut + .58, .1, 8)]), orange); return g;
  }
  /* Nom de baptême et matricule, peints au pochoir. */
  function pochoir(g, texte, l, x, y, z, ry = 0, rx = 0, plaque) { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const q = c.getContext('2d'); if (plaque) { q.fillStyle = '#14150f'; q.fillRect(0, 0, 512, 96); q.fillStyle = '#e8e4d4'; } else q.fillStyle = 'rgba(232,228,212,.86)'; q.font = '800 78px "Saira Condensed",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(texte, 256, 52); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(l, l * 96 / 512), new T.MeshLambertMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); g.add(m); return m; }
  const detailCaisse = (l, w, y, zs) => zs.map(z => [boite(l, .05, .04, 0, y, z), miroir(s => boite(.05, .08, .3, s * w, y, z))]);

  /* ---------- EBG : l'engin blindé du génie, sur châssis chenillé ---------- */
  function ebg() {
    const g = new T.Group(), c = new T.Group(); g.add(c);
    piece(c, [caisse([[-3.45, .72], [-3.55, 1.25], [-3.3, 1.58], [2.15, 1.58], [3.35, 1.12], [3.3, .85], [2.75, .52], [-2.95, .52]], 1.95, .06), miroir(s => [caisse([[-3.55, 1.06], [-3.55, 1.5], [2.2, 1.5], [3.35, 1.16], [3.35, 1.06]], .66, .03).translate(s * 1.3, 0, 0), barres(5, (i, t) => boite(.03, .34, 1.12, s * 1.65, 1.14, -2.7 + t * 4.9)), boite(.55, .34, 1.5, s * 1.32, 1.68, -1.7), boite(.5, .26, .9, s * 1.35, 1.64, .1), cyl(.2, .2, .7, 'z', s * 1.38, 1.74, -3.0, 14)]), boite(1.5, .1, 1.3, 0, 1.62, -2.65)], vert); const hg = new T.Group(); c.add(hg); piece(hg, [caisse([[-1.7, 1.55], [-1.8, 2.05], [-1.5, 2.28], [.85, 2.28], [1.35, 1.58]], 1.75, .07)], vert);
    piece(c, [barres(9, (i, t) => boite(1.3, .05, .05, 0, 1.69, -3.15 + t * .95)), miroir(s => cyl(.02, .025, 2.4, 'y', s * .78, 3.2, -1.62, 5)), boite(.7, .34, .12, 0, .92, -3.56), cyl(.17, .17, .9, 'x', 0, .82, 3.36, 14)], noir);
    piece(c, [cyl(.05, .05, .9, 'x', 0, .82, 3.36, 8), miroir(s => [cyl(.09, .09, .16, 'z', s * .85, .78, -3.6, 10), boite(.06, .1, 1.7, s * 1.0, 1.86, -1.7)]), barres(7, (i, t) => cyl(.022, .022, 1.5, 'z', -1.12 + t * .14, 1.92, -1.7, 6))], acier); piece(c, [miroir(s => cyl(.11, .11, .06, 'z', s * 1.28, 1.28, 3.28, 12))], phareM);
    for (const s of [-1, 1]) pochoir(hg, 'VAUBAN', .8, s * .9, 1.86, -.4, s * P / 2); pochoir(c, '6 144 0217', .62, -.75, 1.18, -3.64, P, 0, 1); piece(c, [boite(.34, .3, .5, -1.32, 1.98, -1.4), miroir(s => cyl(.05, .05, 1.5, 'z', s * 1.02, 2.0, -2.4, 10))], vert); piece(c, [cyl(.13, .13, 1.5, 'x', 0, 1.8, -2.95, 14)], toile);
    /* tourelleau : mitrailleuse et trappe */
    const t = new T.Group(); t.position.set(.42, 2.28, -.55); hg.add(t); piece(hg, [miroir(s => [boite(.3, .2, .24, s * .55, 2.0, 1.02, -.7), boite(.08, .3, .4, s * .92, 2.1, -.6)]), boite(.5, .12, .05, 0, 1.86, 1.22, -.7)], noir); piece(t, [cyl(.44, .48, .16, 'y', 0, .08, 0, 18), cyl(.34, .38, .2, 'y', 0, .22, 0, 16), boite(.2, .22, .5, 0, .42, .1)], vert); piece(t, [cyl(.02, .025, 1.0, 'z', 0, .46, .75, 8), boite(.24, .13, .02, 0, .3, .37)], arme); piece(hg, [boite(.5, .03, .5, -.45, 2.3, -1.15)], bleu);
    /* train de roulement */
    const cont = arrondi([[-3.2, .95], [-2.6, .03], [2.35, .03], [3.12, .78], [2.75, 1.05], [-2.9, 1.08]], .3), pistes = [-1, 1].map(s => chenille(g, s * 1.33, cont, .56)), rg = moule('galetE', () => projeter(fondre([cyl(.39, .39, .16, 'x', -.12, 0, 0, 20), cyl(.39, .39, .16, 'x', .12, 0, 0, 20), cyl(.14, .16, .5, 'x', 0, 0, 0, 10), barres(6, i => cyl(.05, .05, .46, 'x', 0, Math.cos(i) * .22, Math.sin(i) * .22, 6))]), 2)), galets = [];
    for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const o = new T.Mesh(rg, vert); o.position.set(s * 1.33, .43, -2.25 + i * 1.09); o.castShadow = true; g.add(o); galets.push(o); } for (const [z, y, r] of [[2.78, .74, .82], [-2.86, .74, .86]]) { const o = new T.Mesh(rg, acier); o.position.set(s * 1.33, y, z); o.scale.set(1, r, r); g.add(o); galets.push(o); } }
    /* lame avant, sur deux bras */
    const L = new T.Group(); L.position.set(0, .72, 2.3); g.add(L); const lame = lameDozer(3.55, 1.08, vert); lame.position.set(0, -.72, 1.72); L.add(lame); piece(L, [miroir(s => boite(.16, .24, 1.8, s * .88, -.1, .85, .14))], vert); const vs = [-1, 1].map(s => verin(c));
    /* bras articulé et pince */
    const pied = new T.Group(); pied.position.set(-.55, 2.0, .55); c.add(pied); piece(pied, [cyl(.34, .4, .5, 'y', 0, .15, 0, 18), miroir(s => boite(.1, .7, .55, s * .2, .55, 0))], vert); const b1 = new T.Group(); b1.position.set(0, .68, 0); pied.add(b1); piece(b1, [caisse([[-.18, -.14], [-.18, .16], [1.7, .34], [3.75, .14], [3.75, -.12], [1.7, -.02]], .3, .03)], vert); piece(b1, [cyl(.1, .1, .5, 'x', 0, 0, 0, 12), cyl(.09, .09, .46, 'x', 0, 0, 3.65, 12)], acier); const b2 = new T.Group(); b2.position.set(0, 0, 3.65); b1.add(b2); piece(b2, [caisse([[-.5, -.02], [-.45, .26], [.3, .24], [3.4, .1], [3.4, -.1], [0, -.15]], .24, .03)], vert); const main = new T.Group(); main.position.set(0, 0, 3.35); b2.add(main); piece(main, [cyl(.1, .12, .34, 'y', 0, -.2, 0, 12), boite(.34, .16, .34, 0, -.42, 0)], acier); const griffes = [-1, 1].map(s => { const q = new T.Group(); q.position.set(0, -.46, s * .12); main.add(q); piece(q, [-.14, .14].map(x => caisse([[0, .04], [s * .34, -.16], [s * .36, -.52], [s * .08, -.86], [s * .02, -.8], [s * .22, -.5], [s * .2, -.24], [0, -.08]].sort(() => 0), .07, .01).translate(x, 0, 0)), acier); return q; });
    const vb1 = verin(pied), A1 = 3.65, A2 = 3.35, bras = { w: 0, p: 1.28, q: -2.5, serre: 0 };
    /* Vise un point du repère de l'engin. */
    function viser(x, y, z) { const dx = x + .55, dz = z - .55, dy = y - 2.68, d = Outils.borne(Math.hypot(dx, dz), 1.2, 6.6), l = Outils.borne(Math.hypot(d, dy), 1.3, A1 + A2 - .08), al = Math.atan2(dy, d), a = Math.acos(Outils.borne((A1 * A1 + l * l - A2 * A2) / (2 * A1 * l), -1, 1)), b = Math.acos(Outils.borne((A1 * A1 + A2 * A2 - l * l) / (2 * A1 * A2), -1, 1)); return { w: Math.atan2(dx, dz), p: al + a, q: b - P }; }
    const REPOS = { w: P, p: .42, q: -.5 }; Object.assign(bras, REPOS);
    const maj = (o, d) => { pistes[0](-o.dg); pistes[1](-o.dd); galets.forEach((q, i) => { q.rotation.x = (i < 7 ? o.dg : o.dd) / .4; }); const a = -Math.asin(Outils.borne((o.lame ?? .6) / 1.75, -.35, .8)); L.rotation.x = a; lame.rotation.x = -a; const zc = 2.3 + Math.cos(a) * 1.1, yc = .72 - Math.sin(a) * 1.1; vs[0](.88, 1.42, 2.1, .88, yc + .1, zc); vs[1](-.88, 1.42, 2.1, -.88, yc + .1, zc); pied.rotation.y = bras.w; b1.rotation.x = -bras.p; b2.rotation.x = -bras.q; main.rotation.x = bras.p + bras.q; griffes.forEach((q, i) => { q.rotation.x = (i ? -1 : 1) * (1 - bras.serre) * .55; }); vb1(0, .2, .3, 0, .68 + Math.sin(bras.p) * 1.5 - .05, Math.cos(bras.p) * 1.5); t.rotation.y = Math.sin(performance.now() * .0003) * .5; };
    maj({ dg: 0, dd: 0 }); g.userData = { maj, bras, viser, REPOS, main, lame, hautG: hg, haut: 2.6, front: 4.2, large: 3.55, long: 3.6 }; return g;
  }

  /* ---------- EGAME : le bouteur à roues ---------- */
  function egame() {
    const g = new T.Group(), c = new T.Group(); g.add(c), g.userData = {};
    piece(c, [caisse([[-2.75, .75], [-2.85, 1.2], [-2.75, 1.95], [-2.5, 2.05], [-.75, 2.2], [-.65, .75]], 1.5, .07), boite(1.2, .5, 4.6, 0, .85, 0), caisse([[.95, .75], [.95, 1.45], [1.95, 1.2], [2.05, .75]], 1.35, .05), miroir(s => [caisse([[-2.75, 1.36], [-2.6, 1.6], [-1.05, 1.6], [-.8, 1.36]], .62, .03).translate(s * 1.05, 0, 0), caisse([[.75, 1.36], [.95, 1.6], [2.3, 1.6], [2.5, 1.36]], .62, .03).translate(s * 1.05, 0, 0), boite(.42, .4, .7, s * .98, 1.02, 0)]), boite(1.66, .1, 1.78, 0, 3.13, .12), miroir(s => [boite(.1, 1.6, .12, s * .75, 2.35, .92, -.08), boite(.1, 1.6, .12, s * .75, 2.35, -.68), boite(.09, .7, 1.6, s * .75, 1.75, .12)]), boite(1.5, .72, .1, 0, 1.72, .96), boite(1.5, .5, .1, 0, 1.6, -.7)], vertT2);
    piece(c, [boite(1.38, .82, .03, 0, 2.55, .95, -.08), boite(1.38, 1.1, .03, 0, 2.45, -.7), miroir(s => boite(.03, .84, 1.42, s * .77, 2.58, .12))], vitre);
    piece(c, [barres(8, (i, t) => boite(.03, .06, .95, .77, 1.2 + t * .6, -1.75)), barres(8, (i, t) => boite(.03, .06, .95, -.77, 1.2 + t * .6, -1.75)), barres(7, (i, t) => boite(1.1, .05, .03, 0, 1.15 + t * .65, -2.86)), cyl(.06, .07, .9, 'y', .5, 2.55, -1.3, 10), miroir(s => [boite(.3, .06, .3, s * .98, .7, 0), boite(.3, .06, .3, s * .98, .4, 0), boite(.03, .3, .18, s * 1.02, 2.55, 1.05)]), boite(.4, .6, .4, 0, 1.9, .05)], noir); piece(c, [miroir(s => [cyl(.09, .09, .05, 'z', s * .6, 3.24, 1.0, 12), cyl(.1, .1, .05, 'z', s * .52, 1.34, 1.72, 12)])], phareM); const gy = piece(c, [cyl(.08, .1, .16, 'y', 0, .08, 0, 12)], gyro); gy.position.set(-.55, 3.17, -.55); gy.castShadow = false;
    for (const s of [-1, 1]) pochoir(c, 'DODE', .5, s * .79, 1.86, .12, s * P / 2); pochoir(c, '6 134 0482', .5, 0, 1.94, -2.9, P, 0, 1); piece(c, miroir(s => [cyl(.018, .018, 1.3, 'y', s * .84, 2.4, 1.0, 6), cyl(.018, .018, 1.5, 'z', s * .84, 2.12, -1.6, 6), ...[-2.2, -1.6, -1.0].map(z => cyl(.014, .014, .3, 'y', s * .84, 1.98, z, 6)), cyl(.03, .03, 1.3, 'z', s * .3, 1.3, 1.6, 8)]), usee); piece(c, miroir(s => [boite(.24, .14, .12, s * .62, 3.24, -.72), boite(.12, .12, .06, s * .62, 1.42, -2.88)]), rouge);
    /* griffes arrière */ piece(c, [boite(1.6, .16, .2, 0, .95, -3.05), [-.6, 0, .6].map(x => caisse([[-3.1, 1.2], [-3.25, .9], [-3.05, .5], [-2.95, .55], [-3.05, .9], [-2.95, 1.2]], .09, .01).translate(x, 0, 0))], acier);
    const R = roues(g, [[1.05, 1.6, 1], [-1.05, 1.6, 1], [1.05, -1.75, -1], [-1.05, -1.75, -1]], .74, .52, jaune), L = new T.Group(); L.position.set(0, .78, 1.2); g.add(L); const lame = lameDozer(3.0, 1.02, vertT2); lame.position.set(0, -.78, 1.95); L.add(lame); piece(L, [miroir(s => boite(.15, .22, 1.9, s * .5, -.16, .95, .12)), boite(1.2, .16, .2, 0, -.25, 1.75)], vertT2); const vs = [verin(c), verin(c)];
    const maj = o => { R.forEach(r => { r.o.rotation.x = o.d / r.r; r.b.rotation.y = -(o.braque || 0) * r.dir * .42; r.b.position.y = r.r + (o.susp ? o.susp(r.x, r.z) : 0); }); const a = -Math.asin(Outils.borne((o.lame ?? .6) / 1.95, -.35, .8)); L.rotation.x = a; lame.rotation.x = -a; const zc = 1.2 + Math.cos(a) * 1.25, yc = .78 - Math.sin(a) * 1.25; vs[0](.42, 1.35, 1.5, .42, yc - .05, zc); vs[1](-.42, 1.35, 1.5, -.42, yc - .05, zc); gy.scale.setScalar(.85 + .3 * (Math.sin(performance.now() * .012) > .3)); };
    maj({ d: 0 }); Object.assign(g.userData, { maj, lame, haut: 3.2, front: 3.5, large: 3, long: 2.9 }); return g;
  }

  /* ---------- Travure du SPRAT : 14 m, deux voies de roulement ---------- */
  function travure(av = 1, ar = 1) {
    const g = new T.Group(), H = .78, l = []; const prof = []; prof.push([-7.1, ar ? .3 : 0], ...(ar ? [[-7.1, .42], [-4.4, H]] : [[-6.0, 0], [-6.0, H]]), ...(av ? [[4.4, H], [7.1, .42], [7.1, .3], [4.2, 0]] : [[6.0, H], [6.0, 0]]), ...(ar ? [[-4.2, 0]] : [])); if (!ar) prof.splice(0, 1);
    for (const s of [-1, 1]) l.push(caisse(prof, 1.42, .03).translate(s * 1.18, 0, 0)); piece(g, l, alu, 3);
    const z0 = ar ? -4.3 : -5.9, z1 = av ? 4.3 : 5.9, n = Math.round((z1 - z0) / .42); piece(g, [barres(n, (i, t) => miroir(s => boite(1.34, .03, .07, s * 1.18, H + .015, z0 + t * (z1 - z0)))), [...(av ? [1] : []), ...(ar ? [-1] : [])].map(e => barres(6, (i, t) => miroir(s => boite(1.34, .03, .07, s * 1.18, H - .02 - t * .32, e * (4.55 + t * 2.4), e * .135)))), barres(5, (i, t) => boite(1.0, .22, .3, 0, .3, z0 + .4 + t * (z1 - z0 - .8))), miroir(s => barres(9, (i, t) => boite(.03, .5, .07, s * 1.9, .38, z0 + t * (z1 - z0))))], acier, 2); piece(g, miroir(s => [boite(.05, .07, z1 - z0, s * 1.87, H + .05, (z0 + z1) / 2)]), alu); piece(g, miroir(s => barres(5, (i, t) => boite(.06, .1, .3, s * 1.87, H + .06, z0 + t * (z1 - z0)))), orange); return g;
  }
  /* ---------- SPRAT : le ponteur à dix roues ---------- */
  function sprat() {
    const g = new T.Group(), c = new T.Group(); g.add(c); const zs = [4.9, 3.25, -1.3, -2.95, -4.6];
    piece(c, [boite(1.15, .45, 14.6, 0, 1.15, -.4), miroir(s => [boite(.2, .3, 14.2, s * .7, 1.3, -.4), boite(.55, .62, 2.6, s * 1.28, 1.12, .95), boite(.5, .3, 1.3, s * 1.3, 1.75, -2.9), boite(.55, .5, 1.0, s * 1.25, 1.2, -6.2), caisse([[2.3, 1.45], [2.55, 1.68], [5.65, 1.68], [5.85, 1.45]], .62, .03).translate(s * 1.22, 0, 0), caisse([[-5.6, 1.45], [-5.35, 1.66], [-.55, 1.66], [-.3, 1.45]], .62, .03).translate(s * 1.22, 0, 0)]), caisse([[5.35, 1.0], [5.35, 2.05], [6.0, 2.62], [7.5, 2.62], [7.95, 1.75], [7.95, 1.0], [7.5, .72], [5.8, .72]], 2.75, .09)], vert);
    piece(c, [boite(1.14, .62, .04, .62, 2.22, 7.84, -.47), boite(1.14, .62, .04, -.62, 2.22, 7.84, -.47), miroir(s => [boite(.03, .5, .66, s * 1.38, 2.2, 6.9), boite(.03, .5, .5, s * 1.38, 2.2, 6.2)])], vitre); piece(c, [boite(2.5, .3, .1, 0, 1.02, 7.98), miroir(s => [boite(.1, .4, .2, s * 1.55, 2.2, 7.6), boite(.34, .05, .34, s * 1.4, .7, 6.5)]), boite(1.6, .4, .06, 0, 1.45, 7.97)], noir); piece(c, [miroir(s => cyl(.11, .11, .05, 'z', s * 1.08, 1.45, 8.06, 12))], phareM);
    piece(c, [miroir(s => [boite(.12, .22, 11, s * .42, 1.66, -1.2), barres(6, (i, t) => cyl(.09, .09, .12, 'x', s * .52, 1.8, -6 + t * 9.6, 10))])], acier);
    const R = roues(g, zs.flatMap((z, i) => [[1.24, z, [1, .7, 0, -.4, -.8][i]], [-1.24, z, [1, .7, 0, -.4, -.8][i]]]), .68, .5, vert);
    for (const s of [-1, 1]) pochoir(c, 'ÉBLÉ', .7, s * 1.385, 1.62, 6.7, s * P / 2); pochoir(c, '6 154 0093', .62, 0, 1.2, 8.05, 0, 0, 1);
    /* pieds stabilisateurs */
    const pieds = [[1.45, 2.0], [-1.45, 2.0], [1.45, -6.9], [-1.45, -6.9], [0, 8.25]].map(([x, z]) => { const p = new T.Group(); p.position.set(x, 1.0, z); c.add(p); piece(p, [cyl(.09, .09, 1.0, 'y', 0, -.1, 0, 10)], usee); piece(p, [cyl(.3, .34, .08, 'y', 0, -.62, 0, 14)], acier); piece(c, [boite(.26, .75, .26, x, 1.2, z)], vert); return p; });
    const poutre = new T.Group(); poutre.position.set(0, 1.9, -1.2); c.add(poutre); piece(poutre, [boite(.62, .3, 11.5, 0, 0, .3), barres(12, (i, t) => boite(.7, .06, .12, 0, .16, -5.2 + t * 11))], acier);
    const leve = [verin(c, acier), verin(c, acier)];
    const maj = o => { R.forEach(r => { r.o.rotation.x = o.d / r.r; r.b.rotation.y = -(o.braque || 0) * r.dir * .32; r.b.position.y = r.r + (o.susp ? o.susp(r.x, r.z) : 0); }); pieds.forEach(p => { p.position.y = 1.34 - (o.pieds || 0) * .96; }); poutre.position.y = 1.9 + (o.pieds || 0) * .85; leve.forEach((f, i) => f(0, 1.35, i ? -5 : 2.2, 0, poutre.position.y - .1, i ? -5.4 : 1.8)); };
    maj({ d: 0 }); g.userData = { maj, poutre, corps: c, haut: 2.8, front: 8.1, large: 2.9, long: 7.6 }; return g;
  }

  /* ---------- EFA : l'engin amphibie, qui devient bac ou morceau de pont ---------- */
  function efa() {
    const g = new T.Group(), c = new T.Group(); g.add(c);
    piece(c, [caisse([[-5.9, 1.5], [-6.1, 2.1], [-6.1, 2.55], [6.1, 2.55], [6.1, 2.1], [5.6, 1.35], [4.4, .82], [-4.5, .82]], 3.3, .08), miroir(s => [boite(.12, .22, 12, s * 1.68, 2.42, 0), barres(9, (i, t) => boite(.05, 1.2, .08, s * 1.68, 1.75, -5 + t * 10))])], vert);
    piece(c, [boite(3.34, .03, 12.1, 0, 2.63, 0)], alu, 3); piece(c, [barres(27, (i, t) => boite(3.3, .025, .07, 0, 2.655, -5.9 + t * 11.8))], acier); piece(c, [boite(1.5, .34, .05, .5, 2.0, 5.98, .25), miroir(s => boite(.03, .3, 1.0, s * 1.73, 2.05, 4.6))], vitre); piece(c, [miroir(s => [cyl(.34, .34, .3, 'y', s * .9, .85, -4.9, 16), cyl(.09, .09, .1, 'z', s * 1.4, 2.0, 6.08, 12)]), boite(.7, .5, .3, 0, 1.4, -5.95)], noir);
    const R = roues(g, [[1.45, 3.7, 1], [-1.45, 3.7, 1], [1.45, -3.6, -1], [-1.45, -3.6, -1]], .92, .62, vert);
    for (const s of [-1, 1]) pochoir(c, 'BÉRÉZINA', 1.3, s * 1.76, 1.9, 2.4, s * P / 2);
    /* poste de pilotage aquatique */ const po = new T.Group(); po.position.set(1.35, 2.55, -2.2); c.add(po); piece(po, [boite(.7, .9, .6, 0, .45, 0), boite(.76, .08, .7, 0, 1.75, 0), miroir(s => boite(.05, .9, .05, s * .33, 1.3, .28))], vert); piece(po, [boite(.64, .5, .03, 0, 1.25, .3)], vitre);
    /* flotteurs : repliés sur le pont, puis basculés de chaque côté et gonflés */
    const flot = [-1, 1].map(s => { const v = new T.Group(); v.position.set(s * 1.66, 2.5, 0); c.add(v); piece(v, [boite(1.55, .1, 11.4, s * .78, .05, 0), barres(12, (i, t) => boite(1.5, .03, .08, s * .78, .115, -5.4 + t * 10.8))], alu, 3); const b = new T.Group(); v.add(b); piece(b, [cyl(.78, .78, 9.8, 'z', s * .85, -.72, 0, 22), miroir(k => new T.SphereGeometry(.78, 18, 10).scale(1, 1, .8).translate(s * .85, -.72, k * 4.9))], caoutchouc); piece(b, barres(6, (i, t) => cyl(.8, .8, .1, 'z', s * .85, -.72, -4 + t * 8, 22)), noir); return { v, b, s }; });
    /* rampes avant et arrière */
    const ramp = [-1, 1].map(e => { const r = new T.Group(); r.position.set(0, 2.5, e * 6.05); c.add(r); const pr = e > 0 ? [[0, -.42], [0, .06], [5.7, -.02], [5.7, -.12]] : [[0, -.42], [-5.7, -.12], [-5.7, -.02], [0, .06]]; piece(r, miroir(s => caisse(pr, 1.5, .02).translate(s * 1.05, 0, 0)), alu, 3); piece(r, [barres(13, (i, t) => miroir(s => boite(1.45, .03, .07, s * 1.05, .075 - t * .075, e * (.25 + t * 5.3)))), barres(4, (i, t) => boite(.7, .12, .16, 0, -.12, e * (.6 + t * 4.4)))], acier); return { r, e }; });
    const maj = o => { const k = o.deploie || 0, f = Outils.lisse(0, .55, k), q = Outils.lisse(.45, 1, k); R.forEach(r => { r.o.rotation.x = o.d / r.r; r.b.rotation.y = -(o.braque || 0) * r.dir * .4; r.b.position.y = r.r + (o.releve || 0) * .55 + (o.susp ? o.susp(r.x, r.z) : 0); }); flot.forEach(({ v, b, s }) => { v.rotation.z = s * (1 - f) * 2.98; b.scale.set(Math.max(.05, q), Math.max(.03, q), .35 + .65 * q); b.visible = q > .02; }); ramp.forEach(({ r, e }) => { const j = e > 0 ? 1 : 0; r.visible = !o.rampe || o.rampe[j] > .5; r.rotation.x = -e * (1 - k) * 2.55 + (o.pente ? e * o.pente[j] : 0); }); };
    maj({ d: 0 }); g.userData = { maj, corps: c, haut: 2.7, front: 6.1, large: 3.6, long: 5.9 }; return g;
  }

  /* ---------- Robot de reconnaissance ---------- */
  function robot() {
    const g = new T.Group(); piece(g, [boite(.42, .2, .8, 0, .28, 0), boite(.34, .1, .4, 0, .42, -.12)], vertT2, 1.4); piece(g, miroir(s => caisse(arrondi([[-.48, .3], [-.34, .02], [.36, .02], [.56, .34], [.4, .4], [-.4, .38]], .08), .14, .01).translate(s * .3, 0, 0)), noir); const b = new T.Group(); b.position.set(0, .46, .12); g.add(b); piece(b, [cyl(.035, .035, .62, 'z', 0, 0, .3, 8)], usee); const b2 = new T.Group(); b2.position.z = .6; b.add(b2); piece(b2, [cyl(.03, .03, .5, 'z', 0, 0, .25, 8), miroir(s => boite(.02, .05, .16, s * .05, 0, .55))], usee); piece(b2, [boite(.12, .1, .12, 0, .09, .38)], arme); piece(g, [cyl(.02, .02, .4, 'y', 0, .62, -.28, 6), boite(.16, .1, .1, 0, .84, -.28)], arme); g.userData = { maj(o) { b.rotation.x = -.9 + (o.bras || 0) * .75; b2.rotation.x = 1.4 - (o.bras || 0) * .8; }, haut: .9 }; g.userData.maj({}); return g;
  }

  /* ---------- Camions, poste, adversaires ---------- */
  function camion(genre = 'bache') {
    const g = new T.Group(), c = new T.Group(); g.add(c); piece(c, [boite(.95, .3, 7.6, 0, 1.0, 0), caisse([[2.0, .85], [2.0, 2.85], [2.2, 2.95], [3.55, 2.9], [3.95, 1.95], [4.0, .85]], 2.4, .08), miroir(s => [boite(.5, .5, 1.1, s * .95, .95, .9), caisse([[-3.75, 1.2], [-3.55, 1.38], [-.55, 1.38], [-.35, 1.2]], .55, .03).translate(s * 1.0, 0, 0)])], vert); piece(c, [boite(2.1, .74, .04, 0, 2.42, 3.86, -.4), miroir(s => boite(.03, .62, 1.0, s * 1.225, 2.35, 2.85))], vitre); piece(c, [boite(2.4, .34, .16, 0, .82, 4.08), boite(1.5, .4, .05, 0, 1.45, 4.08), miroir(s => boite(.08, .4, .2, s * 1.4, 2.3, 3.5))], noir); piece(c, miroir(s => cyl(.1, .1, .05, 'z', s * .95, 1.15, 4.1, 12)), phareM);
    if (genre === 'benne') { piece(c, [caisse([[-3.9, 1.45], [-4.05, 2.7], [1.75, 2.7], [1.6, 1.45]], 2.4, .05), miroir(s => barres(7, (i, t) => boite(.08, 1.15, .1, s * 1.23, 2.05, -3.6 + t * 5)))], vert); piece(c, [new T.SphereGeometry(1, 14, 8).scale(1.05, .5, 2.5).translate(0, 2.6, -1.1)], sable); }
    else if (genre === 'croix') { piece(c, [boite(2.42, 1.75, 5.5, 0, 2.3, -1.1)], vert); piece(c, [boite(.9, .9, .01, 1.225, 2.4, -1.1, 0, P / 2), boite(.9, .9, .01, -1.225, 2.4, -1.1, 0, P / 2), boite(.9, .9, .01, 0, 2.4, -3.86)], blanc); piece(c, [[1.24, 0], [-1.24, 0]].flatMap(([x]) => [boite(.01, .7, .2, x, 2.4, -1.1), boite(.01, .2, .7, x, 2.4, -1.1)]).concat([boite(.7, .2, .01, 0, 2.4, -3.875), boite(.2, .7, .01, 0, 2.4, -3.875)]), rouge); }
    else { piece(c, [boite(2.4, .55, 5.6, 0, 1.65, -1.1)], vert); piece(c, [caisse([[-1.2, 1.9], [-1.2, 2.75], [-.8, 3.2], [.8, 3.2], [1.2, 2.75], [1.2, 1.9]], 5.55, .04).rotateY(P / 2).translate(0, 0, -1.1), barres(5, (i, t) => boite(2.44, .06, .06, 0, 3.2, -3.6 + t * 5))], toile); }
    const R = roues(g, [[1.02, 2.9, 1], [-1.02, 2.9, 1], [1.02, -1.35], [-1.02, -1.35], [1.02, -2.75], [-1.02, -2.75]], .6, .44, vert); const maj = o => R.forEach(r => { r.o.rotation.x = o.d / r.r; r.b.rotation.y = -(o.braque || 0) * r.dir * .4; r.b.position.y = r.r + (o.susp ? o.susp(r.x, r.z) : 0); }); maj({ d: 0 }); g.userData = { maj, haut: 3, long: 4, large: 2.5, front: 4.1 }; return g;
  }
  /* Colonne adverse : engins d'exercice sans équipage, gris à liseré orange. */
  const lueurM = new T.MeshBasicMaterial({ color: new T.Color('#ff5a14').multiplyScalar(3), toneMapped: false });
  function adverse() {
    const g = new T.Group(); piece(g, [caisse([[-2.9, .75], [-3.0, 1.35], [1.3, 1.42], [3.0, .95], [2.7, .5], [-2.6, .5]], 2.1), miroir(s => caisse([[-3, 1.02], [-3, 1.36], [1.9, 1.36], [3.0, 1.05]], .7, .03).translate(s * 1.3, 0, 0)), caisse([[-1.5, 1.4], [-1.5, 1.9], [-.4, 2.1], [.6, 2.0], [1.4, 1.5]], 1.7, .08)], hostile); piece(g, miroir(s => caisse([[-3.0, .75], [-2.5, .06], [2.2, .06], [3.0, .7], [2.6, 1.06], [-2.7, 1.06]], .55, .03).translate(s * 1.32, 0, 0)), noir); piece(g, miroir(s => [-1.9, -.9, .1, 1.1, 2].map(z => cyl(.36, .33, .14, 'x', s * 1.6, .46, z, 14))), acier); piece(g, [cyl(.09, .11, 3.2, 'z', 0, 1.75, 2.6)], acier); const l = new T.Mesh(new T.BoxGeometry(1.0, .09, .05), lueurM); l.position.set(0, 1.98, .72); g.add(l); g.userData = { maj() { }, haut: 2, long: 3 }; return g;
  }

  /* ---------- Objets du terrain ---------- */
  const melange = n => { const a = Outils.tirage(n * 97 + 13); return a; };
  function tronc(n = 1) { const a = melange(n), g = new T.Group(), l = 5 + a() * 2.5, r = .24 + a() * .12; piece(g, [new T.CylinderGeometry(r * .78, r, l, 12, 4).rotateZ(P / 2).translate(0, r, 0), barres(7, (i, t) => new T.CylinderGeometry(.03, .07, .5 + a() * 1.0, 6).translate(0, .4, 0).rotateX((a() - .5) * 2.6).rotateZ((a() - .5) * 1.4).translate((t - .4) * l * .85, r * 1.4, 0))], bois, 1.2); piece(g, miroir(s => cyl(s > 0 ? r * .97 : r * .76, r, .02, 'x', s * (l / 2 + .005), r, 0, 14)), boisClair); g.userData = { r: 1.5, l, masse: 1.6, genre: 'tronc', nom: 'un tronc', h: r * 2 }; return g; }
  function bloc(n = 1) { const a = melange(n), g = new T.Group(), l = 1.4 + a() * .7; piece(g, [caisse([[-.42, 0], [-.42, .3], [-.18, .5], [-.14, 1.05], [.14, 1.05], [.18, .5], [.42, .3], [.42, 0]], l, .04)], grisB, 1.6); piece(g, miroir(s => cyl(.03, .03, .34, 'x', s * .3, 1.08, 0, 8)), acier); g.userData = { r: .95, masse: 2.4, genre: 'bloc', nom: 'un bloc de béton', h: 1.05 }; return g; }
  function gravats(n = 1) { const a = melange(n), g = new T.Group(), l = [], b = []; for (let i = 0; i < 26; i++) { const d = Math.sqrt(a()) * 1.15, q = a() * 6.28, s = .18 + a() * .42; (i % 3 ? l : b).push(new T.BoxGeometry(s * 1.5, s, s * 1.1).rotateX(a() * 3).rotateY(a() * 3).translate(Math.cos(q) * d, (1.15 - d) * .62 * a() + s * .3, Math.sin(q) * d)); } piece(g, l, grisB, 1.3); piece(g, b, M_brique, 1.3); piece(g, barres(3, () => new T.BoxGeometry(.12, .1, 1.9).rotateX(a() - .5).rotateY(a() * 3).translate(0, .6, 0)), bois, 1); g.userData = { r: 1.2, masse: 1.1, genre: 'gravats', nom: 'des gravats', h: .8 }; return g; }
  const M_brique = M({ color: '#8c4d36', roughness: .96 });
  function epave(n = 1) { const g = new T.Group(), m = [rouille, blanc, bleu, M_brique][n % 4]; piece(g, [caisse([[-2.0, .35], [-2.05, .85], [-1.7, .98], [1.0, .95], [1.95, .75], [2.0, .38], [1.6, .3], [-1.7, .3]], 1.66, .07), caisse([[-1.55, .9], [-1.05, 1.42], [.25, 1.42], [.95, .9]], 1.46, .08)], m, 2); piece(g, [caisse([[-1.42, .95], [-1.0, 1.36], [.22, 1.36], [.82, .95]], 1.5, .02), boite(1.2, .02, 1.0, 0, .99, 1.35)], noir); piece(g, miroir(s => [1.25, -1.2].map(z => cyl(.31, .31, .2, 'x', s * .74, .3, z, 16))), gomme); g.userData = { r: 1.45, masse: 1.3, genre: 'epave', nom: 'une épave', h: 1.3 }; return g; }
  function balise(coul = orange) { const g = new T.Group(); piece(g, [cyl(.03, .035, 1.5, 'y', 0, .75, 0, 6)], boisClair); piece(g, [boite(.5, .34, .015, .27, 1.32, 0)], coul); return g; }
  function bastion() { const g = new T.Group(); piece(g, [boite(1.06, 1.3, 1.06, 0, .65, 0)], toile, 1.4); piece(g, [miroir(s => [barres(6, (i, t) => boite(.012, 1.34, .012, s * .535, .67, -.52 + t * 1.04)), barres(6, (i, t) => boite(.012, .012, 1.08, s * .535, .06 + t * 1.24, 0)), barres(6, (i, t) => boite(.012, 1.34, .012, -.52 + t * 1.04, .67, s * .535)), barres(6, (i, t) => boite(1.08, .012, .012, 0, .06 + t * 1.24, s * .535))])], usee, 1); piece(g, [new T.SphereGeometry(.6, 10, 6).scale(.85, .22, .85).translate(0, 1.27, 0)], sable, 1); return g; }
  function tente(l = 8) { const g = new T.Group(); piece(g, [caisse([[-2.6, 0], [-2.6, 1.7], [0, 2.9], [2.6, 1.7], [2.6, 0]], l, .03).rotateY(P / 2)], toile, 2.6); piece(g, [miroir(s => boite(1.5, 1.9, .03, 0, .95, s * (l / 2 + .02)))], noir); return g; }
  function croix(g, y, z) { piece(g, [boite(1.1, 1.1, .02, 0, y, z)], blanc); piece(g, [boite(.8, .24, .03, 0, y, z), boite(.24, .8, .03, 0, y, z)], rouge); }
  function conteneur(m = vertT2) { const g = new T.Group(); piece(g, [boite(2.4, 2.5, 6, 0, 1.3, 0), miroir(s => barres(18, (i, t) => boite(.05, 2.2, .14, s * 1.22, 1.3, -2.75 + t * 5.5)))], m, 2.6); return g; }
  function rochers(n) { const a = melange(n), g = new T.Group(); piece(g, barres(5, () => new T.IcosahedronGeometry(.5 + a() * .7, 1).scale(1.2, .7, 1).translate((a() - .5) * 2.6, .2, (a() - .5) * 2.6)), grisB, 2); return g; }
  function barbele(l = 6) { const g = new T.Group(), p = []; for (let i = 0; i <= l * 26; i++) p.push(new T.Vector3(i / 26 - l / 2, .48 + Math.sin(i * .62) * .44, Math.cos(i * .62) * .44)); const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), l * 26, .014, 3), acier); m.castShadow = true; g.add(m); piece(g, barres(Math.max(2, Math.round(l / 2)), (i, t) => cyl(.025, .025, 1.3, 'y', (t - .5) * l, .62, 0, 5)), rouille); return g; }
  function herisson() { const g = new T.Group(), f = (a, b) => boite(.16, 2.1, .16, 0, 0, 0).rotateZ(a).rotateY(b); piece(g, [f(.95, 0), f(.95, 2.09), f(.95, 4.19)].map(q => q.translate(0, .62, 0)), rouille, 1); g.userData = { r: 1 }; return g; }
  function suspect(genre) {
    const g = new T.Group(), a = melange(genre.length * 7);
    if (genre === 'terre') { piece(g, [new T.SphereGeometry(.62, 14, 8).scale(1.25, .2, 1), barres(12, () => new T.IcosahedronGeometry(.05 + a() * .07, 0).translate((a() - .5) * 1.7, .07, (a() - .5) * 1.4))], M_terre, 1); }
    if (genre === 'sac') { piece(g, [new T.SphereGeometry(.3, 12, 8).scale(1.1, .8, .75).translate(0, .22, 0), cyl(.05, .1, .16, 'y', .03, .47, 0, 8)], M_sac, .7); piece(g, [new T.TorusGeometry(.16, .018, 6, 14).translate(0, .42, .1)], noir); }
    if (genre === 'bidon') { piece(g, [cyl(.29, .29, .86, 'x', 0, .29, 0, 18), [-.2, .2].map(x => cyl(.305, .305, .04, 'x', x, .29, 0, 18))], M_bidon, 1); }
    if (genre === 'pneu') { const m = new T.Mesh(pneu(.46, .26), gomme); m.rotation.z = P / 2; m.position.y = .13; m.castShadow = true; g.add(m); }
    if (genre === 'caisse') { piece(g, [boite(.9, .5, .55, 0, .26, 0), barres(3, (i, t) => boite(.94, .08, .58, 0, .08 + t * .36, 0))], boisClair, 1); }
    if (genre === 'habitant') { const s = civil(); g.add(s); const v = velo(); v.position.set(.75, 0, .1); g.add(v); }
    return g;
  }
  const M_terre = M({ color: '#4c3521', roughness: 1 }, 0, 0), M_sac = M({ color: '#39424e', roughness: .95 }, 0, 0), M_bidon = M({ color: '#3f6f86', roughness: .55 }), peau = M({ color: '#b98868', roughness: .8 }, 0, 0), jean = M({ color: '#38465c', roughness: .95 }, 0, 0), pull = M({ color: '#a8482f', roughness: .98 }, 0, 0);
  function civil(m = pull) { const g = new T.Group(); piece(g, miroir(s => [cyl(.075, .09, .82, 'y', s * .1, .42, 0, 10), boite(.11, .08, .26, s * .1, .04, .05)]), jean, 1); piece(g, [new T.CapsuleGeometry(.18, .38, 4, 12).scale(1.12, 1, .72).translate(0, 1.12, 0), cyl(.05, .06, .56, 'y', .27, 1.1, .03, 8), cyl(.05, .055, .4, 'y', 0, 0, 0, 8).rotateX(-.5).rotateZ(2.4).translate(-.34, 1.52, .06)], m, 1); piece(g, [new T.SphereGeometry(.115, 14, 10).scale(.92, 1.12, 1).translate(0, 1.62, .01), new T.SphereGeometry(.05, 8, 6).translate(-.46, 1.7, .14), new T.SphereGeometry(.05, 8, 6).translate(.27, .8, .05)], peau, 1); piece(g, [new T.SphereGeometry(.122, 12, 8, 0, 6.3, 0, 1.5).translate(0, 1.655, -.015)], noir, 1); return g; }
  function velo() { const g = new T.Group(); piece(g, [-.52, .52].map(z => new T.TorusGeometry(.32, .02, 6, 22).rotateY(P / 2).translate(0, .33, z)), noir, 1); const b = (y, z, Y, Z) => { const l = Math.hypot(Y - y, Z - z); return cyl(.016, .016, l, 'z', 0, 0, 0, 6).rotateX(-Math.atan2(Y - y, Z - z)).translate(0, (y + Y) / 2, (z + Z) / 2); }; piece(g, [b(.33, -.52, .85, -.2), b(.33, -.52, .33, 0), b(.33, 0, .85, -.2), b(.33, 0, .82, .4), b(.8, -.18, .82, .4), b(.33, .52, .95, .36), boite(.5, .025, .025, 0, .97, .36), boite(.12, .05, .24, 0, .9, -.22)], rouge, 1); return g; }

  /* ---------- Modèles repris des autres jeux ---------- */
  let fiche = null; const griffon = () => { if (!fiche) { fiche = creerVehicule(FICHE_GRIFFON, null); fiche.racine.children[0].material.color.setRGB(1.7, 1.6, 1.45); } const g = fiche.allie(); g.userData = { maj() { }, haut: 2.8, long: 3.8 }; return g; };
  let charM = null; function leclerc() { if (!charM) { charM = leclercBase(); charM.userData = {}; } const g = charM.clone(true), t = g.getObjectByName('tourelle'); g.userData = { maj() { }, tourelle: t, haut: 2.6, long: 3.7 }; return g; }
  function reflets(t, k = .85) { mats.forEach(m => { m.envMap = t; m.envMapIntensity = m.userData.env * k; m.needsUpdate = true; }); if (fiche) { fiche.racine.children[0].material.envMap = t; fiche.racine.children[0].material.envMapIntensity = .75 * k; fiche.racine.children[0].material.needsUpdate = true; } }
  /* Copies en un seul maillage par matière, pour les décors répétés. */
  function serie(modele, places) { modele.updateMatrixWorld(true); const g = new T.Group(), o = new T.Object3D(); modele.traverse(q => { if (!q.isMesh) return; const m = new T.InstancedMesh(q.geometry, q.material, places.length); places.forEach(([x, y, z, a = 0, s = 1], i) => { o.position.set(x, y, z); o.rotation.set(0, a, 0); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix.multiply(q.matrixWorld)); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); }); return g; }
  return { ebg, egame, sprat, travure, efa, robot, camion, adverse, tronc, bloc, gravats, epave, balise, bastion, tente, croix, conteneur, rochers, barbele, herisson, suspect, civil, griffon, leclerc, soldat, serie, reflets, piece, boite, cyl, caisse, M, vitre, orange, blanc, rouge, usee, alu, vertT, vert, noir, acier, toile, phareM, roues, verin, pochoir, barres, miroir, dalle };
})();
