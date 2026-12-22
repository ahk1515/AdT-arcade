/* ===== EFFETS : poussière, boue, eau, fumée, traces de chenilles ===== */
const Effets = (() => {
  const T = THREE, { VOIE, CG } = Physique;
  function creer(scene, max) {
    /* ---------- Particules ---------- */
    const N = max, P = new Float32Array(N * 4), K = new Float32Array(N * 4), A = new Float32Array(N * 2), etat = Array.from({ length: N }, () => ({ vie: 0 })); let tete = 0;
    const q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.instanceCount = N; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setIndex(q.index);
    const at = (n, a, k) => { const b = new T.InstancedBufferAttribute(a, k); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return b; }, bP = at('ou', P, 4), bK = at('teinte', K, 4), bA = at('rot', A, 2);
    const lum = { value: new T.Color('#fff') }, mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { lum }, vertexShader: 'attribute vec4 ou, teinte; attribute vec2 rot; varying vec2 v; varying vec4 c; varying float dur; void main(){ v = uv - .5; c = teinte; dur = rot.y; vec4 m = modelViewMatrix * vec4(ou.xyz, 1.); float s = sin(rot.x), k = cos(rot.x); m.xy += mat2(k, s, -s, k) * position.xy * ou.w; gl_Position = projectionMatrix * m; }',
      fragmentShader: `uniform vec3 lum; varying vec2 v; varying vec4 c; varying float dur; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float b(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
        void main(){ float r = length(v) * 2., a = mix(smoothstep(1., .1, r) * (.45 + .75 * b(v * 5. + c.rg * 9.)), smoothstep(.9, .6, r), min(dur, 1.)); if (dur > 1.5) a = smoothstep(1., 0., r); if (a * c.a < .004) discard; gl_FragColor = vec4(c.rgb * (dur > 1.5 ? vec3(1.) : lum) * (.9 + .25 * v.y), a * c.a); }` });
    const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh);
    const c = new T.Color(); function jet(o) { const e = etat[tete]; tete = (tete + 1) % N; e.vie = e.max = o.vie; e.x = o.x; e.y = o.y; e.z = o.z; e.vx = o.vx || 0; e.vy = o.vy || 0; e.vz = o.vz || 0; e.t0 = o.t0; e.t1 = o.t1 ?? o.t0; e.g = o.g || 0; e.f = o.f ?? 1.4; e.a = o.a ?? .3; c.set(o.c); e.r = c.r * (o.lum || 1); e.v = c.g * (o.lum || 1); e.b = c.b * (o.lum || 1); e.rot = Math.random() * 6.28; e.vr = (Math.random() - .5) * 1.2; e.dur = o.dur || 0; }
    function particules(dt) {
      for (let i = 0; i < N; i++) { const e = etat[i], o = i * 4; if (e.vie <= 0) { P[o + 3] = 0; K[o + 3] = 0; continue; } e.vie -= dt; const k = 1 - Math.max(0, e.vie) / e.max, f = Math.exp(-e.f * dt); e.vx *= f; e.vz *= f; e.vy = e.vy * f - e.g * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.rot += e.vr * dt; P[o] = e.x; P[o + 1] = e.y; P[o + 2] = e.z; P[o + 3] = e.t0 + (e.t1 - e.t0) * Math.sqrt(k); K[o] = e.r; K[o + 1] = e.v; K[o + 2] = e.b; K[o + 3] = e.a * Math.min(1, k * 9) * (1 - k) * (e.dur ? 1.6 : 1.25); A[i * 2] = e.rot; A[i * 2 + 1] = e.dur; }
      bP.needsUpdate = bK.needsUpdate = bA.needsUpdate = true;
    }
    /* ---------- Traces de chenilles ---------- */
    const NT = 420, tp = new Float32Array(NT * 2 * 2 * 3), tu = new Float32Array(NT * 2 * 2 * 2), tc = new Float32Array(NT * 2 * 2 * 4).fill(1), ti = []; for (let c = 0; c < 2; c++) for (let i = 0; i < NT; i++) { const a = (c * NT + i) * 2, b = (c * NT + (i + 1) % NT) * 2; ti.push(a, a + 1, b, b, a + 1, b + 1); }
    const tg = new T.BufferGeometry(), aP = new T.BufferAttribute(tp, 3), aU = new T.BufferAttribute(tu, 2), aC = new T.BufferAttribute(tc, 4); aC.setUsage(T.DynamicDrawUsage); tg.setAttribute('color', aC); aP.setUsage(T.DynamicDrawUsage); aU.setUsage(T.DynamicDrawUsage); tg.setAttribute('position', aP); tg.setAttribute('uv', aU); const tn = new Float32Array(tp.length); for (let i = 1; i < tn.length; i += 3) tn[i] = 1; tg.setAttribute('normal', new T.BufferAttribute(tn, 3)); tg.setIndex(new T.BufferAttribute(new Uint16Array(ti), 1));
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; { const x = cv.getContext('2d'); x.fillStyle = 'rgba(46,36,22,.30)'; x.fillRect(4, 0, 56, 64); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(30,23,14,.62)'; x.fillRect(6, i * 16 + 2, 24, 8); x.fillRect(34, i * 16 + 2, 24, 8); x.fillStyle = 'rgba(236,214,170,.22)'; x.fillRect(6, i * 16 + 11, 52, 3); } x.globalCompositeOperation = 'destination-in'; const d = x.createLinearGradient(0, 0, 64, 0); d.addColorStop(0, 'transparent'); d.addColorStop(.14, '#000'); d.addColorStop(.86, '#000'); d.addColorStop(1, 'transparent'); x.fillStyle = d; x.fillRect(0, 0, 64, 64); }
    const tt = new T.CanvasTexture(cv); tt.colorSpace = T.SRGBColorSpace; tt.wrapT = T.RepeatWrapping; tt.anisotropy = 8; const tm = new T.Mesh(tg, new T.MeshLambertMaterial({ map: tt, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); tm.frustumCulled = false; tm.renderOrder = 1; scene.add(tm);
    let ik = 0, dist = 0, lx = 1e9, lz = 1e9;
    function vider() { tp.fill(0); aP.needsUpdate = true; lx = lz = 1e9; for (const e of etat) e.vie = 0; }
    function traces(E, R) {
      const d = Math.hypot(E.p[0] - lx, E.p[2] - lz); if (d < .45) return; const saut = d > 5; lx = E.p[0]; lz = E.p[2]; dist += d;
      for (let c = 0; c < 2; c++) {
        const s = c ? -1 : 1, G = E.galets[c * 6 + 5], sol = G.sol && E.eau <= .1 && G.mat !== 3, base = c * NT, o = (base + ik) * 2, s1 = (base + (ik + 1) % NT) * 2, s2 = (base + (ik + 2) % NT) * 2;
        for (const [k, l] of [[0, .33], [1, -.33]]) {
          const X = E.p[0] + E.gauche[0] * (s * VOIE + l) - E.avant[0] * 2.3, Z = E.p[2] + E.gauche[2] * (s * VOIE + l) - E.avant[2] * 2.3, Y = R.hauteur(X, Z) + .035, i = (o + k) * 3; tp[i] = X; tp[i + 1] = Y; tp[i + 2] = Z; tu[(o + k) * 2] = k; tu[(o + k) * 2 + 1] = dist / .64; tc[(o + k) * 4 + 3] = sol ? 1 : 0;
          /* la bande s'interrompt entre la trace la plus récente et la plus ancienne */ const j = (s1 + k) * 3; tp[j] = X; tp[j + 1] = Y; tp[j + 2] = Z; tc[(s1 + k) * 4 + 3] = tc[(s2 + k) * 4 + 3] = 0; if (saut) { const av = ((base + (ik + NT - 1) % NT) * 2 + k); tp[av * 3] = X; tp[av * 3 + 1] = Y; tp[av * 3 + 2] = Z; tc[av * 4 + 3] = 0; tc[(o + k) * 4 + 3] = 0; }
        }
      } aC.needsUpdate = true; ik = (ik + 1) % NT; aP.needsUpdate = aU.needsUpdate = true;
    }
    /* ---------- Ce que soulève le char ---------- */
    let reste = 0, dansEau = 0; const al = (a, b) => a + Math.random() * (b - a);
    function rouler(E, dt, sec, vol) {
      const v = Math.abs(E.vit), pt = (c, z, y = .1) => { const s = c ? -1 : 1; return [E.p[0] + E.gauche[0] * s * VOIE + E.avant[0] * z + E.haut[0] * (y - CG), E.p[1] + E.gauche[1] * s * VOIE + E.avant[1] * z + E.haut[1] * (y - CG), E.p[2] + E.gauche[2] * s * VOIE + E.avant[2] * z + E.haut[2] * (y - CG)]; }; reste += dt * vol * Math.min(1, v / 9 + E.patine * .8) * (E.appui > .3 ? 1 : 0); if (v < .8 && E.patine < .2) reste = 0;
      while (reste > 0) {
        reste -= 1 / 46; const c = Math.random() < .5 ? 0 : 1, ar = Math.random() < .72, [x, y, z] = pt(c, ar ? -2.9 : al(-2.2, 2.4), ar ? .25 : .1), F = E.avant, jx = -F[0] * v * .16, jz = -F[2] * v * .16;
        if (E.eau > .15) jet({ x, y: y + .3, z, vx: jx + al(-1.5, 1.5) + E.gauche[0] * (c ? -2 : 2), vz: jz + al(-1.5, 1.5) + E.gauche[2] * (c ? -2 : 2), vy: al(1, 2 + v * .35), g: 9, f: .6, vie: al(.4, .8), t0: .25, t1: 1.1, a: .4, c: '#dfe3da' });
        else if (E.mat === 2) { jet({ x: x + al(-.3, .3), y: y + .1, z, vx: jx * 2 + al(-1, 1), vz: jz * 2 + al(-1, 1), vy: al(1.5, 3.5 + v * .3), g: 10, f: .3, vie: al(.5, 1), t0: al(.06, .2), a: .95, dur: 1, c: '#3a2a19' }); if (Math.random() < .3) jet({ x, y, z, vx: jx, vz: jz, vy: 1, vie: .7, t0: .5, t1: 1.5, a: .22, c: '#594630' }); }
        else { if (sec) jet({ x: x + al(-.3, .3), y, z, vx: jx + al(-.7, .7), vz: jz + al(-.7, .7), vy: al(.3, 1.1), g: -.12, f: 1.1, vie: al(1.3, 2.6), t0: .7, t1: al(2.6, 4.6), a: Math.min(.42, .08 + v * .026), c: E.mat === 1 ? '#a99f78' : '#cdb58a' }); if (Math.random() < .3) jet({ x, y: y + .1, z, vx: jx * 2 + al(-1, 1), vz: jz * 2 + al(-1, 1), vy: al(1, 3), g: 10, f: .3, vie: .7, t0: al(.05, .13), a: .9, dur: 1, c: '#6d5636' }); }
      }
      if (E.gaz > .5 && Math.random() < dt * 14) { const x = E.p[0] - E.avant[0] * 3.6 + E.gauche[0] * .85 + E.haut[0] * .35, y = E.p[1] - E.avant[1] * 3.6 + E.haut[1] * .35, z = E.p[2] - E.avant[2] * 3.6 + E.gauche[2] * .85; jet({ x, y, z, vx: -E.avant[0] * 3, vz: -E.avant[2] * 3, vy: .7, g: -.4, vie: .9, t0: .3, t1: 1.6, a: .1, c: '#a3a199' }); }
      /* gerbe à l'entrée du gué */
      if (E.eau > .2 && dansEau <= .2 && v > 3) for (let i = 0; i < 34; i++) { const [x, y, z] = pt(i % 2, al(2, 3.6), .5); jet({ x, y, z, vx: E.avant[0] * v * .5 + al(-2, 2) + E.gauche[0] * (i % 2 ? -3 : 3), vz: E.avant[2] * v * .5 + al(-2, 2) + E.gauche[2] * (i % 2 ? -3 : 3), vy: al(2, 3 + v * .5), g: 9, f: .5, vie: al(.6, 1.2), t0: .4, t1: 1.8, a: .5, c: '#e4e7df' }); } dansEau = E.eau;
    }
    function choc(E, f, sec) { for (let i = 0; i < 14 + f * 5; i++) { const a = al(0, 6.28), r = al(1, 2.4); jet({ x: E.p[0] + Math.cos(a) * r, y: E.p[1] - CG + .2, z: E.p[2] + Math.sin(a) * r, vx: Math.cos(a) * al(1, 4) + E.v[0] * .4, vz: Math.sin(a) * al(1, 4) + E.v[2] * .4, vy: al(.3, 1.6), vie: al(.7, 1.5), t0: .7, t1: 3, a: sec ? .32 : .2, c: sec ? '#cbb58b' : '#6b5840' }); } }
    function debris(x, y, z, coul = '#5b6b38', n = 18) { for (let i = 0; i < n; i++) jet({ x: x + al(-1, 1), y: y + al(.3, 2), z: z + al(-1, 1), vx: al(-3, 3), vz: al(-3, 3), vy: al(1, 4), g: 7, f: .8, vie: al(.6, 1.2), t0: al(.08, .26), a: .9, dur: 1, c: coul }); }
    function tir(b, d) { for (let i = 0; i < 9; i++) jet({ x: b.x + d.x * i * .35, y: b.y + d.y * i * .35, z: b.z + d.z * i * .35, vx: d.x * 9, vy: d.y * 9, vz: d.z * 9, f: 7, vie: .13, t0: 1.6 - i * .08, t1: 2.6, a: 1, dur: 2, lum: 5, c: '#ffb45a' }); for (let i = 0; i < 26; i++) { const k = al(2, 16); jet({ x: b.x, y: b.y, z: b.z, vx: d.x * k + al(-2, 2), vy: d.y * k + al(-1, 1.5), vz: d.z * k + al(-2, 2), f: 2.4, g: -.3, vie: al(.8, 2), t0: .7, t1: al(2.5, 4.5), a: .34, c: '#c9c3b4' }); } }
    function impact(p) { for (let i = 0; i < 8; i++) jet({ x: p.x + al(-.5, .5), y: p.y + 1.2 + al(-.5, .8), z: p.z + al(-.5, .5), vie: .2, t0: 2, t1: 5, a: 1, dur: 2, lum: 4, c: '#ff9a3c' }); for (let i = 0; i < 30; i++) jet({ x: p.x, y: p.y + 1, z: p.z, vx: al(-5, 5), vy: al(1, 9), vz: al(-5, 5), f: 1.6, g: 1, vie: al(1, 2.4), t0: 1, t1: al(3, 6), a: .42, c: i % 3 ? '#8b7d63' : '#4b453b' }); debris(p.x, p.y, p.z, '#c2581f', 26); }
    return { jet, rouler, traces, choc, debris, tir, impact, vider, eclairer(k, teinte) { lum.value.set(teinte).multiplyScalar(k); }, pas: particules, tm };
  }
  return { creer };
})();
