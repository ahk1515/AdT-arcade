/* ===== SIGNAUX : repères visuels et sonores, volontairement sobres =====
   À l'impact : un flash et un rond au sol. En vol : un point lumineux. Pour l'oreille : des bips. */
function creerSignaux(scene, souvenir) {
  const T = THREE, douce = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.25, 'rgba(255,255,255,.62)'); d.addColorStop(.6, 'rgba(255,255,255,.14)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })(), lueur = (coul, k) => new T.SpriteMaterial({ map: douce, color: new T.Color(coul).multiplyScalar(k), blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), ronds = Array.from({ length: 24 }, () => {
    const g = new T.Group(), a = new T.Mesh(new T.RingGeometry(.94, 1, 56).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, fog: false })), f = new T.Sprite(lueur('#fff1d2', 5));
    a.renderOrder = 5; g.add(a, f); g.visible = false; scene.add(g); return { g, a, f, t: 0, R: 1 };
  }); let iR = 0;
  const points = Array.from({ length: 24 }, () => { const m = new T.Sprite(lueur('#ffd890', 6)); m.visible = false; scene.add(m); return { m, t: 0, d: 1, chemin: null, fin: null }; }); let iP = 0;
  function rond(p, R, couleur = '#ffe08a') { const o = ronds[iR++ % ronds.length]; o.g.position.set(p.x, Math.max(p.y, Terrain.hauteur(p.x, p.z)) + .6, p.z); o.a.material.color.set(couleur); o.t = 1.1; o.R = R; o.g.visible = true; }
  /* chemin(k, vecteur) donne la position pour k de 0 à 1. */
  function point(taille, duree, chemin, fin) { const o = points[iP++ % points.length]; o.m.scale.setScalar(taille * 3); Object.assign(o, { t: 0, d: duree, chemin, fin }); chemin(0, o.m.position); o.m.visible = true; }
  let ac = null, muet = souvenir.lire('muet') === '1';
  function bip(f, t = .1, v = .12, retard = 0) { if (!ac || muet) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + retard; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g); g.connect(ac.destination); o.start(n); o.stop(n + t); }
  const Son = { ouvrir() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => { }); } catch { } }, get muet() { return muet; }, basculer() { muet = !muet; souvenir.ecrire('muet', muet ? '1' : '0'); },
    radio() { bip(1250, .05, .07); bip(980, .05, .07, .07); }, optique() { bip(1700, .04, .06); }, repere() { bip(880, .08); bip(1175, .12, .12, .08); }, refus() { bip(190, .18); }, impact() { bip(120, .18, .16); }, bon(n) { [523, 659, 784].slice(0, n).forEach((f, i) => bip(f, .22, .14, i * .09)); }, rate() { bip(240, .2); bip(180, .3, .12, .14); }, fin() { [784, 659, 523, 1046].forEach((f, i) => bip(f, .35, .14, i * .14)); } };
  return { Son, rond, point,
    vider() { ronds.forEach(o => { o.t = 0; o.g.visible = false; }); points.forEach(o => { o.m.visible = false; o.fin = null; }); },
    animer(dt) {
      for (const o of ronds) if (o.t > 0) { o.t -= dt; const k = 1 - o.t / 1.1; o.a.scale.setScalar(o.R * (.3 + .7 * Math.sqrt(k))); o.a.material.opacity = (1 - k) * .55; o.f.scale.setScalar(o.R * 1.5 * (.7 + k)); o.f.material.opacity = Math.max(0, 1 - k * 4); o.g.visible = o.t > 0; }
      for (const o of points) if (o.m.visible) { o.t += dt; const k = o.t / o.d; if (k >= 1) { o.m.visible = false; const f = o.fin; o.fin = null; f?.(); } else o.chemin(k, o.m.position); }
    } };
}
