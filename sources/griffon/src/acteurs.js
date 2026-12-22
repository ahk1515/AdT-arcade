/* ===== ROBOTS ADVERSES ET ALLIÉS ===== */
const Acteurs = (() => {
  const T = THREE, P = Math.PI;
  /* Peinture usée : taches et salissures, avec un dégradé de poussière vers le bas. */
  function peinture(teintes, taille = 22) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = teintes[0]; g.fillRect(0, 0, 256, 256); let n = 17; const al = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
    for (let i = 0; i < 46; i++) { g.fillStyle = teintes[1 + i % (teintes.length - 1)]; const x = al() * 256, y = al() * 256; g.beginPath(); for (let k = 0; k <= 9; k++) { const a = k / 9 * 6.283, q = taille * (.5 + al() * .9); g.lineTo(x + Math.cos(a) * q * 1.5, y + Math.sin(a) * q * .7); } g.fill(); }
    for (let i = 0; i < 2600; i++) { const v = al() < .5 ? 20 : 190; g.fillStyle = `rgba(${v},${v - 6},${v - 20 < 0 ? 0 : v - 20},.13)`; g.fillRect(al() * 256, al() * 256, 1 + al() * 3, 1 + al() * 2); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t;
  }
  const L = (color, map) => new T.MeshLambertMaterial({ color, map });
  const robotCamo = peinture(['#66695a', '#4f5246', '#7d7a64', '#40423a'], 26), tenueCamo = peinture(['#908a66', '#6b6f4f', '#a89d75', '#53533f'], 13);
  const St = (color, roughness, metalness, map) => new T.MeshStandardMaterial({ color, roughness, metalness, map, envMapIntensity: .9 });
  const coque = St('#ffffff', .68, .15, robotCamo), sombre = St('#4a4b46', .6, .3), metal = St('#84857d', .45, .55), tenue = L('#ffffff', tenueCamo), gilet = L('#a39d78', tenueCamo), peau = L('#b08a6c'), arme = L('#33342f'), bleu = L('#3a78b8');
  const TYPES = [{ nom: 'Rover', points: 100, vit: 3.5, r: 1.35 }, { nom: 'Sprinter', points: 150, vit: 8, r: 1.2 }, { nom: 'Drone', points: 150, vit: 5, r: 1.25 }, { nom: 'Fantôme', points: 300, vit: 6, r: 1.25, vie: 4.5 }];
  const pose = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  /* Caisse aux arêtes cassées, à partir d'un profil vu de côté (avant = +z). */
  function caisse(pts, largeur, biseau = .07) { const s = new T.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); const g = new T.ExtrudeGeometry(s, { depth: largeur - biseau * 2, bevelEnabled: true, bevelSize: biseau, bevelThickness: biseau, bevelSegments: 1 }); g.translate(0, 0, -largeur / 2 + biseau).rotateY(-P / 2); return g; }
  const fondre = l => T.mergeGeometries(l.map(g => g.index ? g.toNonIndexed() : g));
  const roue = (r, e, x, y, z) => [new T.CylinderGeometry(r, r, e, 20).rotateZ(P / 2).translate(x, y, z)], moyeu = (r, e, x, y, z) => new T.CylinderGeometry(r * .52, r * .42, e, 12).rotateZ(P / 2).translate(x, y, z);
  /* Tourelleau : couronne, berceau, canon avec frein de bouche, optique. */
  const tube = (l, z, y, x = 0) => [new T.CylinderGeometry(.045, .06, l, 10).rotateX(P / 2).translate(x, y, z + l / 2), new T.CylinderGeometry(.08, .08, .22, 10).rotateX(P / 2).translate(x, y, z + l)];
  function roues6(r, e, ex, zs) { const a = [], b = []; for (const s of [-1, 1]) for (const z of zs) { a.push(...roue(r, e, s * ex, r, z)); b.push(moyeu(r, e + .05, s * ex, r, z)); } return [fondre(a), fondre(b)]; }
  const G = (() => {
    const [r1, m1] = roues6(.42, .3, .86, [-1.02, 0, 1.02]), [r3, m3] = roues6(.36, .3, .8, [-.9, 0, .9]);
    const chenille = s => caisse([[-1.35, .3], [-1.05, .05], [1.05, .05], [1.4, .36], [1.15, .62], [-1.2, .62]], .34, .05).translate(s * .72, 0, 0);
    return {
      rover: { coque: fondre([caisse([[-1.45, .5], [1.1, .5], [1.6, .78], [1.15, 1.08], [-1.3, 1.12], [-1.5, .9]], 1.36), caisse([[-.55, 1.42], [.35, 1.42], [.6, 1.6], [.3, 1.86], [-.5, 1.86]], .62, .05), new T.BoxGeometry(.3, .34, .5).translate(-.5, 1.62, .02)]), sombre: fondre([r1, new T.CylinderGeometry(.4, .46, .3, 18).translate(0, 1.27, -.05), ...tube(1.35, .5, 1.66, .06), new T.CylinderGeometry(.09, .09, .12, 14).rotateX(P / 2).translate(-.5, 1.66, .32), new T.CylinderGeometry(.012, .02, 1.5, 5).translate(.5, 1.85, -1.2)]), metal: fondre([m1, new T.BoxGeometry(1.1, .05, .5).translate(0, 1.15, -1.02), new T.BoxGeometry(1.4, .06, 2.3).translate(0, .52, 0)]) },
      sprinter: { coque: fondre([caisse([[-1.25, .32], [1.25, .32], [1.75, .5], [.7, .86], [-1.15, .92], [-1.35, .7]], 1.02), caisse([[-.5, .95], [.3, .95], [.5, 1.08], [.1, 1.26], [-.45, 1.26]], .56, .04)]), sombre: fondre([chenille(-1), chenille(1), ...tube(1, .4, 1.12)]), metal: fondre([new T.BoxGeometry(.8, .05, .6).translate(0, .93, -.75), new T.CylinderGeometry(.07, .07, .3, 10).translate(.2, 1.36, -.3)]) },
      drone: { coque: fondre([new T.CapsuleGeometry(.3, .75, 6, 14).rotateX(P / 2).scale(1.15, .62, 1), new T.BoxGeometry(.36, .16, .5).translate(0, .16, -.2)]), sombre: fondre([...[[-1, .8], [1, .8], [-1, -.8], [1, -.8]].flatMap(([x, z]) => [new T.CylinderGeometry(.035, .05, 1.1, 7).rotateZ(P / 2).rotateY(Math.atan2(-z, x)).translate(x * .55, .06, z * .55), new T.CylinderGeometry(.1, .09, .2, 10).translate(x, .12, z)]), new T.SphereGeometry(.17, 14, 10).translate(0, -.26, .34), new T.CylinderGeometry(.045, .045, .6, 8).rotateX(P / 2).translate(0, -.3, -.05)]), metal: fondre([-1, 1].flatMap(x => [new T.CylinderGeometry(.025, .025, 1.3, 6).rotateX(P / 2).translate(x * .42, -.52, 0), new T.CylinderGeometry(.02, .02, .42, 6).translate(x * .36, -.33, .3), new T.CylinderGeometry(.02, .02, .42, 6).translate(x * .36, -.33, -.3)])) },
      fantome: { coque: fondre([caisse([[-1.3, .42], [1.2, .42], [1.75, .62], [.3, 1.2], [-.9, 1.24], [-1.5, .72]], 1.3, .03), caisse([[-.8, 1.2], [.1, 1.2], [-.1, 1.42], [-.7, 1.44]], .5, .03)]), sombre: fondre([r3, ...tube(.85, -.1, 1.33)]), metal: fondre([m3, new T.CylinderGeometry(.1, .1, .1, 12).rotateX(P / 2).translate(0, .86, 1.12)]) }
    };
  })();
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.2, 'rgba(255,170,110,.75)'); d.addColorStop(1, 'rgba(255,70,20,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const helice = new T.CylinderGeometry(.52, .52, .012, 18), matHelice = new T.MeshBasicMaterial({ color: '#23241f', transparent: true, opacity: .32, depthWrite: false });
  function robot() {
    const g = new T.Group(), feu = new T.MeshBasicMaterial({ color: '#ff5a1c', toneMapped: false }), helices = [];
    const formes = ['rover', 'sprinter', 'drone', 'fantome'].map((n, k) => { const f = new T.Group(); pose(f, G[n].coque, coque); pose(f, G[n].sombre, sombre); pose(f, G[n].metal, metal); g.add(f); if (k === 2) for (const x of [-1, 1]) for (const z of [-.8, .8]) { const h = new T.Mesh(helice, matHelice); h.position.set(x, .24, z); f.add(h); helices.push(h); } return f; });
    const temoin = new T.SphereGeometry(.075, 8, 6); [[.36, 1.92, .1], [.22, 1.3, .1], [0, .2, .44], [.18, 1.48, -.35]].forEach((p, k) => { const o = new T.Mesh(temoin, feu); o.position.set(...p); formes[k].add(o); });
    /* Lueur d'avertissement, visible seulement quand le robot s'apprête à tirer. */
    const alerte = new T.Sprite(new T.SpriteMaterial({ map: halo, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); alerte.scale.setScalar(2.4); alerte.position.set(0, 1.5, .6); alerte.visible = false; g.add(alerte);
    return { g, feu, formes, helices, alerte };
  }
  /* Soldat allié : silhouette équipée, arme épaulée, jambes articulées au genou. */
  const S = (() => {
    const membre = (x1, y1, z1, x2, y2, z2, r) => { const a = new T.Vector3(x1, y1, z1), b = new T.Vector3(x2, y2, z2), d = b.clone().sub(a), l = d.length(); return new T.CapsuleGeometry(r, l, 4, 9).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())).translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); };
    return {
      corps: fondre([new T.CapsuleGeometry(.155, .3, 5, 12).scale(1.18, 1, .78).translate(0, 1.2, 0), new T.CapsuleGeometry(.14, .08, 4, 10).scale(1.12, 1, .85).translate(0, .95, 0), membre(-.22, 1.4, 0, -.28, 1.16, .12, .058), membre(-.28, 1.14, .13, -.1, 1.2, .4, .047), membre(.22, 1.4, 0, .27, 1.15, .06, .058), membre(.27, 1.14, .08, .08, 1.22, .26, .047)]),
      gilet: fondre([new T.CapsuleGeometry(.165, .16, 5, 12).scale(1.2, 1, .98).translate(0, 1.24, .01), new T.SphereGeometry(.142, 16, 10, 0, 6.3, 0, 1.75).scale(1, 1.02, 1.14).translate(0, 1.66, -.005), new T.BoxGeometry(.1, .14, .07).translate(-.11, 1.12, .17), new T.BoxGeometry(.1, .14, .07).translate(.01, 1.12, .185), new T.BoxGeometry(.1, .14, .07).translate(.13, 1.12, .17), caisse([[-.36, 1.02], [-.16, 1], [-.15, 1.46], [-.3, 1.48], [-.4, 1.3]], .34, .035)]),
      peau: fondre([new T.SphereGeometry(.105, 12, 10).scale(.92, 1.15, 1).translate(0, 1.6, .015), new T.CylinderGeometry(.06, .07, .1, 8).translate(0, 1.48, 0)]),
      arme: fondre([new T.BoxGeometry(.05, .085, .42).translate(.05, 1.29, .24), new T.CylinderGeometry(.014, .014, .42, 6).rotateX(P / 2).translate(.05, 1.3, .62), new T.BoxGeometry(.035, .15, .06).rotateX(.25).translate(.05, 1.2, .3), new T.BoxGeometry(.04, .05, .14).translate(.05, 1.37, .24), new T.CylinderGeometry(.008, .011, .5, 4).translate(-.12, 1.72, -.3)]),
      cuisse: new T.CapsuleGeometry(.082, .3, 4, 10).translate(0, -.21, 0), tibia: fondre([new T.CapsuleGeometry(.06, .28, 4, 9).translate(0, -.2, 0), new T.BoxGeometry(.1, .1, .26).translate(0, -.4, .05)]), brassard: new T.CylinderGeometry(.066, .066, .07, 10)
    };
  })();
  function pieton(i) {
    const g = new T.Group(), haut = new T.Group(), j = [], k = []; pose(haut, S.corps, tenue); pose(haut, S.gilet, gilet); pose(haut, S.peau, peau); pose(haut, S.arme, arme); pose(haut, S.brassard, bleu, .245, 1.31, .02); pose(haut, S.brassard, bleu, -.25, 1.3, .04); g.add(haut);
    for (const x of [-.1, .1]) { const h = new T.Group(); h.position.set(x, .92, 0); pose(h, S.cuisse, tenue); const t = new T.Group(); t.position.y = -.43; pose(t, S.tibia, tenue); h.add(t); g.add(h); j.push(h); k.push(t); }
    g.scale.setScalar(1.06 + (i % 3) * .025); return { g, haut, j, k };
  }
  /* En IR, ce qui est chaud devient clair : robots, personnes, moteurs. */
  function chaleur(ir) { [coque, sombre, metal].forEach((m, i) => { m.emissive.set(ir ? ['#7c7c7c', '#b4b4b4', '#a0a0a0'][i] : '#000'); m.envMapIntensity = ir ? 0 : .42; }); [tenue, gilet, bleu].forEach((m, i) => { m.emissive.set(ir ? ['#b0b0b0', '#7d7d7d', '#b0b0b0'][i] : '#000'); }); peau.emissive.set(ir ? '#fff' : '#000'); arme.emissive.set(ir ? '#3a3a3a' : '#000'); }
  function nuit(v) { if (v) [coque, sombre, metal].forEach(m => { m.envMapIntensity = .012; }); }
  function reflets(t) { [coque, sombre, metal].forEach(m => { m.envMap = t; m.needsUpdate = true; }); }
  return { TYPES, robot, pieton, chaleur, reflets, nuit };
})();
