/* ===== POUSSIÈRE : ce que soulèvent les roues, les chenilles et le souffle du rotor ===== */
function creerPoussiere(scene, nb) {
  const T = THREE, c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 30 * Math.sqrt((i * .618) % 1), x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, q = 12 + (i * 7) % 18, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, 'rgba(255,255,255,.16)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); }
  const tex = new T.CanvasTexture(c), L = Array.from({ length: nb }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: tex, color: '#a08a63', transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; scene.add(m); return { m, t: 9, d: 1, v: new T.Vector3() }; }); let n = 0, lum = 1;
  return {
    /* clarte suit l'ambiance : rien ne brille la nuit ou en infrarouge */
    clarte(v) { if (v !== lum) { lum = v; L.forEach(o => o.m.material.color.set('#a08a63').multiplyScalar(v)); } },
    lever(x, y, z, taille, duree, vx = 0, vz = 0, force = .5) { const o = L[n++ % nb]; o.m.position.set(x, y + taille * .28, z); o.v.set(vx, .5, vz); Object.assign(o, { t: 0, d: duree, taille, force }); o.m.material.rotation = n * 1.7; o.m.visible = true; },
    vider() { L.forEach(o => { o.t = 9; o.m.visible = false; }); },
    animer(dt) { for (const o of L) if (o.m.visible) { o.t += dt; const k = o.t / o.d; if (k >= 1) { o.m.visible = false; continue; } o.m.position.addScaledVector(o.v, dt); o.m.position.x -= dt * 1.1; o.m.scale.setScalar(o.taille * (.6 + 1.5 * Math.sqrt(k))); o.m.material.opacity = o.force * Math.min(1, k * 7) * (1 - k) * (1 - k); } }
  };
}
