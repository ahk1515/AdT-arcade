/* ===== VÉHICULE =====
   Pour ajouter un Jaguar, un VBCI… : préparer son modèle avec
   outils/preparer_modele.py puis écrire une fiche comme celle-ci. */
const FICHE_GRIFFON = {
  nom: 'Griffon',
  modele: () => MODELE_GRIFFON,
  axeTourelle: [-.7708, 2.7292, 1.3814],   // centre de rotation, en mètres
  axeArme: [0, .9, -.1],                    // axe d'inclinaison, depuis la tourelle
  camera: [-.17, .4, .12],                // position de la vue, depuis l'axe de l'arme
  bouche: [.015, 0, 1.12],                  // bout du canon, depuis l'axe de l'arme
};

function creerVehicule(fiche, reflets) {
  const T = THREE, M = fiche.modele();
  const lire = (s, Type) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Type(u.buffer); };
  const tex = new T.TextureLoader().load(M.texture); tex.flipY = false; tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new T.MeshStandardMaterial({ map: tex, roughness: .62, metalness: .08, envMap: reflets, envMapIntensity: .75 });
  const piece = d => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(lire(d.p, Float32Array), 3)); g.setAttribute('normal', new T.BufferAttribute(lire(d.n, Int8Array), 3, true));
    g.setAttribute('uv', new T.BufferAttribute(lire(d.u, Float32Array), 2)); g.setIndex(new T.BufferAttribute(lire(d.i, Uint16Array), 1));
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
  };
  const racine = new T.Group(), tourelle = new T.Group(), arme = new T.Group(), recul = new T.Group();
  racine.add(piece(M.coque), tourelle); tourelle.position.set(...fiche.axeTourelle);
  tourelle.add(piece(M.tourelle), arme); arme.position.set(...fiche.axeArme); arme.add(recul);
  const canon = piece(M.arme); canon.position.set(...fiche.axeArme).negate(); recul.add(canon);
  const oeil = new T.Object3D(); oeil.position.set(...fiche.camera); oeil.rotation.y = Math.PI; arme.add(oeil);
  const bouche = new T.Object3D(); bouche.position.set(...fiche.bouche); recul.add(bouche);
  /* Version alliée : mêmes pièces, avec un discret panneau bleu sur le toit. */
  function allie() {
    const g = new T.Group(), t = new T.Group(), bleu = new T.MeshLambertMaterial({ color: '#3f8fe0' }), pieces = [racine.children[0], tourelle.children[0], canon].map(p => { const m = new T.Mesh(p.geometry, mat); m.castShadow = true; return m; });
    t.position.set(...fiche.axeTourelle); t.add(pieces[1], pieces[2]); const pan = new T.Mesh(new T.BoxGeometry(.9, .08, .9), bleu); pan.position.set(.1, 3.16, -1.2);
    g.add(pieces[0], t, pan); g.userData = { tourelle: t }; return g;
  }
  return { racine, tourelle, arme, recul, oeil, bouche, allie, chaleur(ir) { mat.emissive.set(ir ? '#6a6a6a' : '#000'); mat.envMapIntensity = ir ? 0 : .75; }, nuit(v) { mat.envMapIntensity = v ? .06 : .75; } };
}
