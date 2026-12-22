/* ===== ROBOTS D'EXERCICE ET ALLIÉS ===== */
const Acteurs = (() => {
  const T = THREE, L = c => new T.MeshLambertMaterial({ color: c, flatShading: true });
  const TYPES = [{ nom: 'Rover', points: 100, vit: 3.5, r: 1.35 }, { nom: 'Sprinter', points: 150, vit: 9, r: 1.2 }, { nom: 'Drone', points: 150, vit: 5, r: 1.25 }, { nom: 'Fantôme', points: 300, vit: 6, r: 1.25, vie: 4.5 }];
  const gris = L('#54564a'), sombre = L('#282924'), clair = L('#6c6d5e');
  const boite = (g, m, w, h, d, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  function robot() {
    const g = new T.Group(), feu = new T.MeshBasicMaterial({ color: '#ff7a1c', toneMapped: false }), formes = TYPES.map(() => { const f = new T.Group(); g.add(f); return f; }), [rov, spr, dro, fan] = formes, roue = new T.CylinderGeometry(.36, .36, .28, 10).rotateZ(Math.PI / 2);
    boite(rov, gris, 1.4, .6, 2.4, 0, .85, 0); boite(rov, clair, 1, .45, 1, 0, 1.35, -.2); boite(rov, feu, 1.44, .08, 1.5, 0, .98, 0); boite(rov, feu, .34, .12, .06, 0, 1.45, .32); boite(rov, sombre, .1, .1, 1.5, .22, 1.52, .75); boite(rov, sombre, .04, 1.1, .04, -.4, 2, -.6);
    for (const x of [-.78, .78]) for (const z of [-.85, 0, .85]) { const o = new T.Mesh(roue, sombre); o.position.set(x, .36, z); rov.add(o); }
    const coin = new T.Mesh(new T.ConeGeometry(.85, 2.7, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(1, .42, 1), clair); coin.position.set(0, .62, .1); spr.add(coin); boite(spr, sombre, 1.5, .3, 1.1, 0, .5, -.75); boite(spr, feu, 1.54, .07, .8, 0, .62, -.75); boite(spr, sombre, .5, .3, .6, 0, 1.12, -.2); boite(spr, feu, .26, .09, .05, 0, 1.18, .12); boite(spr, sombre, .09, .09, 1.2, 0, 1.12, .6); boite(spr, gris, 1.3, .6, .08, 0, 1.05, -1.2);
    boite(dro, gris, .8, .35, 1.1, 0, 0, 0); boite(dro, feu, .84, .07, .5, 0, .03, 0); boite(dro, sombre, .1, .1, .9, 0, -.24, .45); boite(dro, sombre, 2.3, .09, .12, 0, .1, .55); boite(dro, sombre, 2.3, .09, .12, 0, .1, -.55); g.userData.helices = [];
    for (const x of [-1.1, 1.1]) for (const z of [-.55, .55]) { const h = boite(dro, clair, 1.05, .03, .1, x, .22, z); g.userData.helices.push(h); }
    const dome = new T.Mesh(new T.IcosahedronGeometry(1, 1).scale(1, .8, 1), sombre); dome.position.y = .9; fan.add(dome); const an = new T.Mesh(new T.CylinderGeometry(1.06, 1.06, .13, 20, 1, true), feu); an.position.y = .95; fan.add(an); boite(fan, feu, .5, .12, .1, 0, 1.35, .82);
    g.traverse(o => { o.castShadow = false; }); return { g, feu, formes, helices: g.userData.helices };
  }
  /* Silhouette alliée : tenue aux tons du terrain, sac, casque, petit brassard bleu. */
  const tenues = ['#7d7350', '#6f7048', '#857a5a'].map(L), peau = L('#b58a68'), bleu = new T.MeshLambertMaterial({ color: '#3f8fe0' });
  function pieton(i) {
    const g = new T.Group(), t = tenues[i % 3], membre = (x, y, l, m) => { const p = new T.Group(); p.position.set(x, y, 0); boite(p, m, .17, l, .19, 0, -l / 2, 0); g.add(p); return p; };
    boite(g, t, .5, .64, .28, 0, 1.16, 0); boite(g, sombre, .4, .5, .22, 0, 1.22, -.25); const c = new T.Mesh(new T.IcosahedronGeometry(.17, 1), t); c.position.y = 1.7; g.add(c); boite(g, peau, .2, .16, .2, 0, 1.6, .05);
    boite(g, sombre, .07, .1, .85, .1, 1.24, .42); const j = [membre(-.13, .86, .86, t), membre(.13, .86, .86, t)], b = [membre(-.34, 1.44, .62, t), membre(.34, 1.44, .62, t)]; boite(b[1], bleu, .2, .13, .22, 0, -.16, 0); boite(b[0], bleu, .2, .13, .22, 0, -.16, 0); g.scale.setScalar(1.2); return { g, j, b };
  }
  /* En IR, ce qui est chaud devient clair : robots, personnes, moteurs. */
  function chaleur(ir) { [gris, sombre, clair].forEach(m => { m.emissive.set(ir ? '#8d8d8d' : '#000'); }); tenues.concat(bleu).forEach(m => { m.emissive.set(ir ? '#b9b9b9' : '#000'); }); peau.emissive.set(ir ? '#ffffff' : '#000'); }
  return { TYPES, robot, pieton, chaleur };
})();
