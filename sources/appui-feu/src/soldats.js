/* ===== SOLDATS : maille réaliste, squelette léger, quatre postures =====
   Chaque posture a sa propre maille, avec ses plis ; les os ne font que respirer, regarder et balayer. */
const Soldats = (() => {
  const T = THREE, D = MODELE_SOLDAT, vivants = [], mats = {}; let leger = false;
  /* Données : écarts successifs, octets séparés, puis compression. */
  function lire(txt, Type, pas) {
    const b = atob(txt), z = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) z[i] = b.charCodeAt(i); const o = T.unzlibSync(z), N = Type.BYTES_PER_ELEMENT, n = o.length / N, r = new Type(n); let k = 0;
    for (let c = 0; c < pas; c++) { let p = 0; for (let i = c; i < n; i += pas, k++) { let d = 0; for (let q = 0; q < N; q++) d |= o[k + q * n] << (8 * q); p += d & 1 ? -((d + 1) >> 1) : d >> 1; r[i] = p; p = r[i]; } } return r;
  }
  const commun = {}, poses = {};
  function base(m) { return commun[m] ??= (d => ({ d, i: lire(d.i, Uint16Array, 1), uv: new T.BufferAttribute(lire(d.u, Uint16Array, 2), 2, true), os: new T.BufferAttribute(lire(d.o, Uint8Array, 4), 4), poids: new T.BufferAttribute(lire(d.w, Uint8Array, 4), 4, true) }))(D.mailles[m]); }
  function posee(pose, m) {
    return (poses[pose] ??= {})[m] ??= (() => { const d = D.poses[pose][m], q = lire(d.p, Uint16Array, 3), o = lire(d.n, Uint8Array, 2), p = new Float32Array(q.length), n = new Int8Array(q.length), v = new T.Vector3(); for (let i = 0; i < q.length; i++) p[i] = d.m[i % 3] + q[i] / 16383 * d.e[i % 3];
      for (let i = 0; i < o.length / 2; i++) { let x = o[i * 2] / 127.5 - 1, y = o[i * 2 + 1] / 127.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y), t = Math.max(-z, 0); v.set(x + (x > 0 ? -t : t), y + (y > 0 ? -t : t), z).normalize(); n[i * 3] = v.x * 127; n[i * 3 + 1] = v.y * 127; n[i * 3 + 2] = v.z * 127; }
      return { p: new T.BufferAttribute(p, 3), n: new T.BufferAttribute(n, 3, true) }; })();
  }
  /* parts : pièces d'équipement à garder ; loin : maille allégée. */
  function forme(pose, m, parts, loin) {
    const b = base(m), q = posee(pose, m), g = new T.BufferGeometry(); g.setAttribute('position', q.p); g.setAttribute('normal', q.n); g.setAttribute('uv', b.uv); g.setAttribute('skinIndex', b.os); g.setAttribute('skinWeight', b.poids);
    const B = loin ? b.d.leger : b.d.fin, dep = loin ? b.d.nf : 0, L = []; B.forEach((fin, k) => { if (!parts || parts.includes(D.parts[k])) L.push(b.i.subarray(dep + (k ? B[k - 1] : 0), dep + fin)); });
    const t = new Uint16Array(L.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of L) { t.set(a, o); o += a.length; } g.setIndex(new T.BufferAttribute(t, 1)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.12; return g;
  }
  /* En image légère, les textures sont réduites dès leur arrivée. */
  function texture(url, couleur) {
    const t = new T.Texture(), im = new Image(); t.colorSpace = couleur ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = leger ? 2 : 8;
    im.onload = () => { if (leger && im.width > 1024) { const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(im, 0, 0, 1024, 1024); t.image = c; } else t.image = im; t.needsUpdate = true; }; im.src = url; return t;
  }
  function matiere(k) {
    const d = D.textures[k], orm = texture(d.orm), m = new T.MeshStandardMaterial({ map: texture(d.alb, 1), normalMap: texture(d.nrm), roughnessMap: orm, metalnessMap: orm, aoMap: orm, roughness: 1, metalness: 1, color: '#d6d3cc', side: k === 'equip' ? T.DoubleSide : T.FrontSide }); m.userData = { chaud: k === 'corps' ? '#969696' : '#5c5c5c', env: .7, jour: .7 };
    return m;
  }
  const garder = { jumelles: ['jumelles'], fusil: ['fusil'], debout: ['fusil'], tireur: [] }, formes = {};
  /* pose : jumelles, fusil, debout ou tireur (f_jumelles : la soldate) ; sac : sac à dos avec radio et antenne ; loin : maille allégée ;
     taille et carrure : proportions propres à chacun. */
  function creer(pose, sac, loin, taille = 1.06, carrure = 1) {
    const geste = pose.replace('f_', '');
    loin ||= leger; const cle = pose + !!sac + !!loin, F = formes[cle] ??= [forme(pose, 'corps', null, loin), forme(pose, 'equip', ['cou', 'audio', 'feuilles', ...garder[geste], ...sac ? ['sac'] : []], loin)];
    const g = new T.Group(), dans = new T.Group(), P = D.poses[pose], os = D.os.map((n, i) => { const b = new T.Bone(); b.name = n; const p = D.parents[i]; b.position.set(...P.os[i]); if (p >= 0) b.position.sub(new T.Vector3(...P.os[p])); return b; }); D.parents.forEach((p, i) => p >= 0 ? os[p].add(os[i]) : dans.add(os[i]));
    dans.position.y = -P.sol - .025 * (geste !== 'debout'); dans.scale.set(taille * carrure, taille, taille * carrure); dans.position.y *= taille; g.add(dans); os[0].updateMatrixWorld(true); const inv = P.os.map(p => new T.Matrix4().makeTranslation(-p[0], -p[1], -p[2])), sq = new T.Skeleton(os, inv);
    F.forEach((f, i) => { const m = new T.SkinnedMesh(f, mats[i ? 'equip' : 'corps']); m.bind(sq, new T.Matrix4()); m.boundingSphere = f.boundingSphere; m.castShadow = m.receiveShadow = true; dans.add(m); });
    vivants.push({ g, pose: geste, o: Object.fromEntries(D.os.map((n, i) => [n, os[i]])), t: vivants.length * 7.3, regard: 0, de: 0, vers: 0, k: 1, duree: 1 }); return g;
  }
  const dehors = { jumelles: .30, fusil: .55, debout: .45, tireur: .04 };
  function animer(dt) {
    for (const s of vivants) {
      if (!s.g.visible || !s.g.parent?.visible) continue; s.t += dt; const o = s.o, r = Math.sin(s.t * 1.45), l = Math.sin(s.t * .37) * .5 + Math.sin(s.t * .83 + 1) * .3;
      s.k += dt / s.duree; if (s.k > 1 + s.pause || s.pause === undefined) { s.de = s.vers; s.vers = (Math.random() * 2 - 1) * dehors[s.pose]; s.k = 0; s.duree = 1.1 + Math.abs(s.vers - s.de) * 3.2; s.pause = .6 + Math.random() * 1.8; } const q = Math.min(1, s.k), y = s.de + (s.vers - s.de) * q * q * (3 - 2 * q);
      const part = s.pose === 'fusil' || s.pose === 'debout' ? .3 : 1; o.spine_02.rotation.set(-.007 * r + .006 * l, y * part * .45, .004 * l); o.spine_03.rotation.set(-.011 * r, y * part * .55, 0); o.neck.rotation.y = y * (1 - part) * .4; o.head.rotation.set(.014 * r + (part < 1 ? .03 * l : 0), y * (1 - part) * .6, part < 1 ? .02 * l : 0);
      if (s.pose !== 'jumelles') { o['clav.L'].rotation.z = .006 * r; o['clav.R'].rotation.z = -.006 * r; }
    }
  }
  function regler(l) { leger = l; } 
  function preparer() { mats.corps ??= matiere('corps'); mats.equip ??= matiere('equip'); return Object.values(mats); }
  return { regler, preparer, creer, animer };
})();
