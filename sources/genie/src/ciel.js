/* ===== CIEL : nuages en volume, soleil, montagnes =====
   Le ciel de chaque mission est peint une seule fois par la carte graphique dans une grande image, nuages éclairés compris.
   Le dôme ajoute ensuite, à chaque image, le soleil, son halo et les crêtes du lointain. */
const Ciel = (() => {
  const T = THREE, V = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  /* zénith, horizon, dessous des nuages, lumière des nuages, couverture, halo, neige, fond de couverture */
  const TEINTES = {
    jour: ['#2a66b4', '#b4cbdc', '#8d9db3', '#fff6e6', .50, '#ffe9c4', 1, 0], dore: ['#4577ab', '#e3bd88', '#a2938a', '#ffd9a0', .47, '#ffbe6e', .5, 0], aube: ['#4f84ba', '#ecc8a2', '#a39a98', '#ffc7a0', .52, '#ffa66a', .8, 0],
    brume: ['#8f9a9f', '#a3abad', '#8b9497', '#cfd3d0', .3, '#f1ead9', 0, 1], pluie: ['#49545d', '#7c878c', '#39424a', '#a9b3b6', .22, '#cfd9e2', 0, 1], nuit: ['#050a18', '#0c1420', '#0a0f1a', '#26314a', .5, '#9fb8e6', .2, 0] };
  const BRUIT = `float h2(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
    float b2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }`;
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(), ca = new T.Camera(); quad.frustumCulled = false; sc.add(quad);
  /* L'image couvre l'azimut en largeur et la hauteur du ciel, plus fine vers l'horizon. */
  const peintre = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uS: { value: new T.Vector3() }, zen: { value: new T.Color() }, hor: { value: new T.Color() }, bas: { value: new T.Color() }, clair: { value: new T.Color() }, couv: { value: .5 }, gris: { value: 0 }, graine: { value: 0 } }, vertexShader: V, fragmentShader: `precision highp float; varying vec2 v; uniform vec3 uS, zen, hor, bas, clair; uniform float couv, gris, graine; ${BRUIT}
    float f3(vec2 p){ return b2(p) * .56 + b2(p * 2.07 + 5.1) * .29 + b2(p * 4.3 + 1.7) * .15; }
    float f6(vec2 p){ return f3(p) * .80 + (b2(p * 9.1 + 3.3) * .5 + b2(p * 18.7) * .3 + b2(p * 38.) * .2) * .20; }
    void main(){
      float az = (v.x - .5) * 6.2831853, y = v.y * v.y; float c = sqrt(max(0., 1. - y * y)); vec3 d = vec3(sin(az) * c, y, cos(az) * c); float s = max(dot(d, uS), 0.);
      vec3 col = mix(hor, zen, 1. - exp(-y * mix(3.6, 1.6, gris))); col = mix(col, hor * 1.12, exp(-y * 14.) * .7); { float m = 1. - exp(-y * 3.6); col.g += .16 * m * (1. - m) * 4. * (1. - gris) * smoothstep(.0, .25, hor.r - hor.b); }
      /* cirrus : voiles fins, étirés par le vent */
      vec2 q = d.xz / (y + .22); float ci = f6(vec2(q.x * .55 + q.y * .2, q.y * 2.6) * 1.3 + graine * 3.) * smoothstep(.02, .3, y); col = mix(col, clair, smoothstep(.52, .9, ci) * .5 * (1. - gris));
      /* cumulus : douze tranches superposées, chacune ombrée vers le soleil */
      vec3 acc = vec3(0.); float T0 = 1.; vec2 dl = normalize(uS.xz + 1e-4) * .16;
      for (int i = 0; i < 12; i++) {
        float h = float(i) / 11.; vec2 p = d.xz * (1. + h * .30) / (y + .075) * .62 + graine * 7.; float seuil = mix(couv, couv - .30, gris) + .035 + h * h * .24 - .05 * smoothstep(0., .15, h);
        float n = f6(p), D = smoothstep(seuil, seuil + mix(.085, .3, gris), n); if (D < .01) continue; D *= smoothstep(.0, .05, y);
        float o = max(0., f3(p + dl) - seuil) * 1.5 + max(0., f3(p + dl * 2.3) - seuil) * 1.2; float L = exp(-o * mix(7.5, 3., gris)) * (.35 + .65 * h);
        vec3 k = mix(bas, clair, clamp(L * 1.25 + .1 * n, 0., 1.)); k += clair * pow(s, 9.) * .7 * exp(-(n - seuil) * 16.); k = mix(hor, k, smoothstep(.0, .2, y) * .85 + .15); float a = D * mix(.42, .3, gris); acc += T0 * a * k; T0 *= 1. - a; if (T0 < .02) break;
      }
      gl_FragColor = vec4(acc + col * T0, T0);
    }` });
  const dome = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { image: { value: null }, uS: { value: new T.Vector3() }, hor: { value: new T.Color() }, halo: { value: new T.Color() }, k: { value: 1 }, disque: { value: 1 }, neige: { value: 0 }, gris: { value: 0 }, t: { value: 0 }, sol: { value: new T.Color('#4d5030') } }, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }', fragmentShader: `precision highp float; varying vec3 d; uniform sampler2D image; uniform vec3 uS, hor, halo, sol; uniform float k, disque, neige, gris, t; ${BRUIT}
    float crete(vec2 a, float f, float g){ vec2 p = a * f + g; return b2(p) * .55 + b2(p * 2.3 + 4.) * .25 + abs(b2(p * 5.1) - .5) * .26 + b2(p * 13.) * .07; }
    void main(){
      vec3 n = normalize(d); float y = max(n.y, 0.), az = atan(n.x, n.z) / 6.2831853 + .5; vec4 c = textureLod(image, vec2(fract(az + t * .00012), sqrt(y)), 0.); float s = max(dot(n, uS), 0.);
      vec3 col = c.rgb + halo * (pow(s, 5.) * .16 + pow(s, 28.) * .34 + pow(s, 260.) * 1.1 * c.a) * (1. - gris * .8); col += halo * disque * smoothstep(.99962, .99978, s) * 38. * c.a * (1. - gris);
      vec2 a = normalize(n.xz + 1e-5);
      for (int i = 0; i < 3; i++) { float f = float(i), h = (.118 - .034 * f) * crete(a, 2.6 + 1.5 * f, 3.7 * f + 1.); if (n.y < h) { float loin = .80 - .17 * f; vec3 m = mix(vec3(.075, .13, .20), vec3(.11, .15, .12), f * .5); float r = b2(a * (60. + 30. * f) + n.y * 90.); m *= .8 + .5 * r; m = mix(m, vec3(.95, .97, 1.), neige * (1. - f * .5) * smoothstep(.052, .072, n.y + r * .012 - .03 * f) * step(f, .5)); col = mix(m * (.55 + .5 * hor), hor * 1.02 + halo * pow(s, 5.) * .16, loin + gris * .15); } }
      if (n.y < 0.) col = mix(hor, sol, smoothstep(0., -.25, n.y)); gl_FragColor = vec4(col * k, 1.);
    }` });
  let cible = null, envC = null; const boule = new T.Mesh(new T.SphereGeometry(50, 48, 24), dome); boule.frustumCulled = false; boule.renderOrder = -10; boule.name = 'ciel';
  /* Peint le ciel puis en tire les reflets des engins et de l'eau. */
  function peindre(rendu, pm, ambiance, S, large, graine) {
    const a = TEINTES[ambiance], u = peintre.uniforms, w = dome.uniforms; if (!cible || cible.width !== large) { cible?.dispose(); cible = new T.WebGLRenderTarget(large, large / 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); cible.texture.wrapS = T.RepeatWrapping; }
    u.uS.value.copy(S); u.zen.value.set(a[0]); u.hor.value.set(a[1]); u.bas.value.set(a[2]).multiplyScalar(.9); u.clair.value.set(a[3]).multiplyScalar(ambiance === 'pluie' ? .8 : 1.35); u.couv.value = a[4]; u.gris.value = a[7]; u.graine.value = graine; w.gris.value = a[7]; w.uS.value.copy(S); w.hor.value.set(a[1]); w.halo.value.set(a[5]); w.neige.value = a[6]; w.image.value = cible.texture;
    quad.material = peintre; const av = rendu.getRenderTarget(); rendu.setRenderTarget(cible); rendu.render(sc, ca); w.disque.value = .12; w.k.value = 1; const e = new T.Scene(); const b = new T.Mesh(boule.geometry, dome); b.frustumCulled = false; e.add(b); envC?.dispose(); envC = pm.fromScene(e, .008, .1, 200); w.disque.value = 1; rendu.setRenderTarget(av); return envC.texture;
  }
  return { peindre, boule, dome, TEINTES, BRUIT };
})();
