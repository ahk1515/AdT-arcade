/* ===== CHAR LECLERC =====
   Caisse, tourelle, canon et roues : modèle « Char Leclerc » par andertan (Sketchfab), licence CC BY 4.0,
   préparé par outils/modele.py (mise à l'échelle, pièces séparées). Chenilles, bras de suspension,
   antennes, poussière et boue : faits par le jeu.
   Repère : x à gauche, y depuis le sol, z vers l'avant. */
const Char = (() => {
  const T = THREE, { borne } = Relief, { RG, CG } = Physique, I = MODELE.infos, VOIE = I.xGalet, AXE = I.axe, TOURILLON = I.tourillon;
  const CAMO = 1;
  /* ---------- Pièces du modèle ---------- */
  function pieces() {
    const t = atob(MODELE.bin), o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i); const S = {};
    for (const [nom, d] of Object.entries(I.pieces)) {
      const g = new T.BufferGeometry(), n = d.n, q = new Uint16Array(o.buffer, d.p, n * 3), no = new Int8Array(o.buffer, d.no, n * 3), P = new Float32Array(n * 3), N = new Float32Array(n * 3), c = o.subarray(d.c, d.c + n * 4), C = new Float32Array(n * 3), K = new Float32Array(n);
      for (let i = 0; i < n * 3; i++) { P[i] = d.min[i % 3] + q[i] / 65535 * d.ech[i % 3]; N[i] = no[i] / 127; }
      for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) C[i * 3 + k] = (c[i * 4 + k] / 255) ** 2; K[i] = c[i * 4 + 3] / 255; }
      g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(o.buffer, d.uv, n * 2), 2, true)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('camo', new T.BufferAttribute(K, 1)); g.setIndex(new T.BufferAttribute(new Uint16Array(o.buffer, d.i, d.t), 1)); S[nom] = g;
    }
    return S;
  }
  /* ---------- Outils de modelage ---------- */
  function fini(g, teinte, camo) {
    const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
    const n = q.attributes.position.count, c = new T.Color(teinte || '#fff'), a = new Float32Array(n * 3), m = new Float32Array(n).fill(camo); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    q.setAttribute('color', new T.BufferAttribute(a, 3)); q.setAttribute('camo', new T.BufferAttribute(m, 1)); if (!q.attributes.normal) q.computeVertexNormals(); return q;
  }
  /* Volume tendu entre plusieurs contours de même nombre de points. */
  function loft(C, teinte, camo = CAMO, fermer = true) {
    const P = [], tri = (a, b, c) => P.push(...a, ...b, ...c), n = C[0].length;
    for (let k = 0; k < C.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = C[k][i], b = C[k][j], c = C[k + 1][j], d = C[k + 1][i]; tri(a, b, c); tri(a, c, d); }
    if (fermer) { const cap = (L, inv) => { const o = L.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; inv ? tri(o, L[j], L[i]) : tri(o, L[i], L[j]); } }; cap(C[0], true); cap(C[C.length - 1], false); }
    /* Faces toujours tournées vers l'extérieur : on retourne tout si le volume est négatif. */
    let v = 0; for (let i = 0; i < P.length; i += 9) v += P[i] * (P[i + 4] * P[i + 8] - P[i + 5] * P[i + 7]) - P[i + 1] * (P[i + 3] * P[i + 8] - P[i + 5] * P[i + 6]) + P[i + 2] * (P[i + 3] * P[i + 7] - P[i + 4] * P[i + 6]); if (v < 0) for (let i = 0; i < P.length; i += 9) for (let k = 0; k < 3; k++) { const t = P[i + k]; P[i + k] = P[i + 3 + k]; P[i + 3 + k] = t; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return fini(g, teinte, camo);
  }
  const rect = (w, l, y, x = 0, z = 0) => [[x - w / 2, y, z + l / 2], [x + w / 2, y, z + l / 2], [x + w / 2, y, z - l / 2], [x - w / 2, y, z - l / 2]];
  /* Pavé aux arêtes hautes cassées : accroche la lumière. */
  function pave(w, h, l, x, y, z, o = {}) {
    const c = Math.min(o.c ?? .025, w * .3, h * .45, l * .3), g = loft([rect(w - (o.b ? 2 * c : 0), l - (o.b ? 2 * c : 0), 0), ...(o.b ? [rect(w, l, c)] : []), rect(w, l, h - c), rect(w - 2 * c, l - 2 * c, h)], o.t, o.m ?? CAMO); g.translate(0, -h / 2, 0);
    if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry); return g.translate(x, y, z);
  }
  function cyl(r1, r2, h, x, y, z, o = {}) { const g = new T.CylinderGeometry(r1, r2, h, o.n || 14, 1); if (o.axe === 'z') g.rotateX(Math.PI / 2); if (o.axe === 'x') g.rotateZ(Math.PI / 2); if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry); return fini(g.translate(x, y, z), o.t, o.m ?? CAMO); }
  const ACIER = '#55564f';

  /* ---------- Train de roulement ---------- */
  function maillon() { const p = [pave(.635, .045, .135, 0, 0, 0, { t: '#4a4640', m: 0, c: .012, b: 1 }), pave(.25, .035, .1, .16, -.036, 0, { t: '#222325', m: 0, c: .01 }), pave(.25, .035, .1, -.16, -.036, 0, { t: '#222325', m: 0, c: .01 }), pave(.05, .1, .07, 0, .06, 0, { t: '#5a564e', m: 0, c: .02 }), cyl(.026, .026, .64, 0, 0, .075, { axe: 'x', n: 6, t: '#57534a', m: 0 })]; return T.mergeGeometries(p); }

  /* ---------- Peinture : camouflage trois tons, poussière et boue ---------- */
  const U = { boue: { value: .12 }, humide: { value: 0 }, grain: { value: null } };
  function peinture(reflets, decal = 0, carte = null) {
    const m = new T.MeshStandardMaterial({ map: carte, side: carte ? T.DoubleSide : T.FrontSide, vertexColors: true, roughness: .74, metalness: .06, envMap: reflets, envMapIntensity: .6 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uBoue: U.boue, uHumide: U.humide, uGrain: U.grain, uDecal: { value: decal } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float camo; varying float vCamo; varying vec3 vO, vNo; uniform float uDecal;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vCamo = camo; vNo = normal; vO = transformed;
        #ifdef USE_INSTANCING
          vO = (instanceMatrix * vec4(transformed, 1.)).xyz; vNo = mat3(instanceMatrix) * normal;
        #endif
        vO.y += uDecal;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vCamo; varying vec3 vO, vNo; uniform float uBoue, uHumide; uniform sampler2D uGrain;
        float tri(vec3 p, float e){ vec3 n = abs(vNo); n /= n.x + n.y + n.z; return texture2D(uGrain, p.zy * e).r * n.x + texture2D(uGrain, p.xz * e).r * n.y + texture2D(uGrain, p.xy * e).r * n.z; }`)
        .replace('#include <map_fragment>', '').replace('#include <color_fragment>', `#include <color_fragment>
        float g1 = tri(vO, .9), g2 = tri(vO + 3.1, .23), salete;
        #ifdef USE_MAP
          vec3 pt = texture2D(map, vMapUv).rgb * .62; pt.b = min(pt.b, max(pt.r, pt.g) * .98); /* le noir du camouflage ne doit pas virer au bleu */
          diffuseColor.rgb = mix(vColor.rgb * 1.3 + .006, pt, vCamo) * (.8 + .32 * g1);
        #else
          diffuseColor.rgb *= vColor.rgb;
        #endif
        diffuseColor.rgb *= .8 + .35 * g2;
        { float bas = 1. - smoothstep(.35, 1.0 + 1.5 * uBoue, vO.y + (g2 - .6) * 1.5 + (g1 - .6) * .5), pl = smoothstep(.35, .9, vNo.y) * .35; salete = clamp(bas * (.42 + uBoue * .9) * (.55 + .75 * g1) + pl * (.2 + uBoue * .6) * g1, 0., .95);
          vec3 terre = mix(vec3(.235, .175, .1), vec3(.115, .078, .045), smoothstep(.15, .5, uBoue)); diffuseColor.rgb = mix(diffuseColor.rgb, terre * (.55 + .65 * g1), salete); diffuseColor.rgb *= 1. - .35 * uHumide; }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(mix(roughnessFactor + (g1 - .6) * .3, .96, salete) - uHumide * .45, .12, 1.);');
    }; return m;
  }

  function creer(reflets, grain, camo) {
    U.grain.value = grain; const racine = new T.Group(), corps = new T.Group(), tour1 = new T.Group(), arme = new T.Group(), recul = new T.Group(), pano = new T.Group(), carte = new T.Texture(camo), M = peinture(reflets), Mc = peinture(reflets, 0, carte), Mt = peinture(reflets, AXE[1], carte), S = pieces();
    carte.colorSpace = T.SRGBColorSpace; carte.flipY = false; carte.anisotropy = 8; carte.needsUpdate = true;
    racine.add(corps); corps.position.y = -CG; const mesh = (g, m) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; return q; };
    const gC = S.caisse, gT = S.tourelle, gA = S.canon; corps.add(mesh(gC, Mc), tour1); tour1.position.set(...AXE); tour1.add(mesh(gT, Mt), arme, pano); arme.position.set(...TOURILLON); arme.add(recul); recul.add(mesh(gA, Mt)); pano.position.set(...I.viseur); pano.add(mesh(S.viseur, Mt));
    const antennes = [.99, -1.1].map(x => { const a = new T.Mesh(new T.CylinderGeometry(.006, .014, 2.3, 5).translate(0, 1.15, 0), new T.MeshLambertMaterial({ color: '#1b1c19' })); a.position.set(x, .92, -1.68); tour1.add(a); return a; });
    /* Phares */
    const phares = []; for (const x of [1.04, -.92]) { const l = new T.Mesh(new T.CircleGeometry(.055, 14), new T.MeshBasicMaterial({ color: '#fff4d4', fog: false })); l.position.set(x, 1.34, 3.19); l.visible = false; corps.add(l); phares.push(l); }
    /* Galets, barbotins, chenilles */
    const roues = new T.InstancedMesh(S.galet, Mc, 14), barb = new T.InstancedMesh(S.barbotin, Mc, 2), NB = 84, chen = new T.InstancedMesh(maillon(), M, NB * 2), bras = new T.InstancedMesh(pave(.1, .14, .52, 0, 0, 0, { t: '#7d8072', m: .8 }), M, 12); for (const m of [roues, barb, chen, bras]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); corps.add(m); } roues.castShadow = barb.castShadow = bras.castShadow = false;
    const o = new T.Object3D(), cour = [[], []], pts = [], mz = new T.Matrix4();
    /* Tracé de la chenille : tangentes et arcs autour des roues, dans le plan (z, y). */
    function ruban(C, fleche) {
      pts.length = 0; const n = C.length, N = []; for (let i = 0; i < n; i++) { const a = C[i], b = C[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, k = borne((a[2] - b[2]) / l, -1, 1), h = Math.sqrt(1 - k * k); N.push([ux * k - uy * h, uy * k + ux * h]); }
      for (let i = 0; i < n; i++) {
        const c = C[i], e = N[(i + n - 1) % n], s = N[i], a = Math.atan2(e[1], e[0]); let d = Math.atan2(s[1], s[0]) - a; while (d > Math.PI) d -= 6.28318; while (d < -Math.PI) d += 6.28318; if (d > 0 && d < 1.6 && (i === 0 || i === n - 1)) d = d; const m = d < -.02 ? Math.max(1, Math.ceil(-d / .22)) : 0;
        if (!m) { const t = a + d / 2; pts.push(c[0] + Math.cos(t) * c[2], c[1] + Math.sin(t) * c[2]); } else for (let j = 0; j <= m; j++) { const t = a + d * j / m; pts.push(c[0] + Math.cos(t) * c[2], c[1] + Math.sin(t) * c[2]); }
        if (i === n - 1) { const x0 = pts[pts.length - 2], y0 = pts[pts.length - 1], f = C[0], x1 = f[0] + s[0] * f[2], y1 = f[1] + s[1] * f[2]; for (let j = 1; j < 10; j++) { const t = j / 10; pts.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - fleche * Math.sin(Math.PI * t) - .012 * Math.sin(Math.PI * 5 * t) * (t > .1 ? 1 : 0)); } }
      }
      return pts;
    }
    const AV = 2.78, AR = -2.76; let tension = .04;
    function animer(E, dt) {
      const L = [E.chenG, E.chenD]; tension += (.035 + .03 * Math.abs(Math.sin(E.chenG * 1.3)) * Math.min(1, Math.abs(E.vit) / 8) - tension) * .3;
      for (let c = 0; c < 2; c++) {
        const x = c ? -VOIE : VOIE, face = c ? Math.PI : 0, C = [[AV, .79, .365]]; for (let i = 0; i < 6; i++) { const g = E.galets[c * 6 + i], y = RG + borne(g.d, -.135, .32); C.push([g.z, y, .385]); o.position.set(x, y, g.z); o.rotation.set(L[c] / .385, face, 0); o.scale.set(1, 1.06, 1.06); o.updateMatrix(); roues.setMatrixAt(c * 7 + i, o.matrix); o.scale.set(1, 1, 1); const px = g.z + .46, py = .62, a = Math.atan2(y - py, g.z - px); o.position.set(x - Math.sign(x) * .38, (y + py) / 2, (g.z + px) / 2); o.rotation.set(-a, 0, 0); o.updateMatrix(); bras.setMatrixAt(c * 6 + i, o.matrix); }
        C.push([AR, .78, .385]); o.rotation.set(L[c] / .37, face, 0); o.scale.set(1, 1, 1); o.position.set(x, .79, AV); o.updateMatrix(); roues.setMatrixAt(c * 7 + 6, o.matrix); o.position.set(x, .78, AR); o.updateMatrix(); barb.setMatrixAt(c, o.matrix);
        const P = ruban(C, tension), n = P.length / 2; let tot = 0; const S = cour[c]; S.length = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; S.push(tot); tot += Math.hypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]); } S.push(tot);
        const pas = tot / NB; let d = ((L[c] % pas) + pas) % pas, k = 0; for (let i = 0; i < NB; i++, d += pas) { while (k < n - 1 && S[k + 1] < d) k++; const j = (k + 1) % n, l = S[k + 1] - S[k] || 1, t = (d - S[k]) / l, dz = P[j * 2] - P[k * 2], dy = P[j * 2 + 1] - P[k * 2 + 1]; o.position.set(x, P[k * 2 + 1] + dy * t, P[k * 2] + dz * t); o.rotation.set(-Math.atan2(-dy, -dz), 0, 0); o.scale.set(1, 1, pas / .158); o.updateMatrix(); chen.setMatrixAt(c * NB + i, o.matrix); }
      }
      for (const m of [roues, barb, chen, bras]) m.instanceMatrix.needsUpdate = true;
      antennes.forEach((a, i) => { a.rotation.x = -.12 - borne(E.vit * .006, -.1, .14) + Math.sin(performance.now() * .011 + i) * .012 * Math.min(1, Math.abs(E.vit) / 5) - borne(E.g, 0, 2) * .05; });
    }
    /* Fantôme : la silhouette de votre meilleur passage. */
    function fantome() { const m = new T.MeshBasicMaterial({ color: '#bfe4ff', transparent: true, opacity: .2, depthWrite: false }), g = new T.Group(), a = new T.Mesh(gC, m), b = new T.Mesh(gT, m), c = new T.Mesh(gA, m), t = new T.Mesh(new T.BoxGeometry(.6, .9, 6.2), m), u = t.clone(); a.position.y = -CG; b.position.set(AXE[0], AXE[1] - CG, AXE[2]); c.position.set(b.position.x, b.position.y + TOURILLON[1], b.position.z + TOURILLON[2]); t.position.set(VOIE, .5 - CG, 0); u.position.set(-VOIE, .5 - CG, 0); g.add(a, b, c, t, u); return g; }
    return { racine, corps, tourelle: tour1, arme, recul, pano, animer, fantome, U, phares(v) { phares.forEach(p => { p.visible = v; }); }, reflets(v, e) { for (const m of [M, Mc, Mt]) { m.envMapIntensity = v; if (e) m.envMap = e; } } };
  }
  return { creer, loft, pave, cyl, fini, maillon };
})();
