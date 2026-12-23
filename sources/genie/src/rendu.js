/* ===== RENDU FINAL =====
   Repris de Leclerc Tout-terrain, avec les rayons du soleil en plus.
   La scène est dessinée en haute dynamique, puis développée comme par une vraie caméra :
   éclat des lumières vives, étalonnage de jour, imagerie thermique, amplification de nuit. */
function creerDeveloppement(rendu) {
  const T = THREE, x = rendu.extensions; if (!rendu.capabilities.isWebGL2 && rendu.capabilities.isWebGL2 !== undefined) return null; if (!(x.has('EXT_color_buffer_float') || x.has('EXT_color_buffer_half_float'))) return null;
  const cible = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter });
  const u = { image: { value: cible.texture }, px: { value: new T.Vector2() }, mode: { value: 0 }, gain: { value: 1 }, temps: { value: 0 }, choc: { value: 0 }, expo: { value: 1 }, vitre: { value: 0 }, lave: { value: 0 }, graine: { value: 0 }, epais: { value: 0 }, retourne: { value: 0 }, soleil: { value: new T.Vector3() }, teinte: { value: new T.Color('#ffd9a0') } };
  const mat = new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
    precision highp float; varying vec2 v; uniform sampler2D image; uniform vec2 px; uniform float mode, gain, temps, choc, expo, vitre, lave, graine, epais; uniform vec3 soleil, teinte; uniform float retourne;
    float alea(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec3 flou(vec2 p, float n){ vec2 e = px * exp2(n) * .5; return .25 * (textureLod(image, p + e * vec2(1., .4), n).rgb + textureLod(image, p + e * vec2(-1., -.4), n).rgb + textureLod(image, p + e * vec2(-.4, 1.), n).rgb + textureLod(image, p + e * vec2(.4, -1.), n).rgb); }
    vec3 film(vec3 c){ return clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); }
    float doux(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(alea(i), alea(i + vec2(1., 0.)), f.x), mix(alea(i + vec2(0., 1.)), alea(i + 1.), f.x), f.y); }
    float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
    void main(){
      vec2 p = vec2(mix(v.x, 1. - v.x, retourne), v.y); float bande = step(.72, alea(vec2(floor(v.y * 34.), floor(temps * 24.)))); p.x += choc * bande * (alea(vec2(floor(v.y * 34.), temps)) - .5) * .12;
      if (lave > 0.) p += vec2(sin(v.y * 31. + temps * 17.), sin(v.x * 43. - temps * 23.)) * .012 * lave;
      vec3 c = textureLod(image, p, 0.).rgb, voisin = .25 * (textureLod(image, p + px * vec2(1., 0.), 0.).rgb + textureLod(image, p - px * vec2(1., 0.), 0.).rgb + textureLod(image, p + px * vec2(0., 1.), 0.).rgb + textureLod(image, p - px * vec2(0., 1.), 0.).rgb);
      vec3 eclat = flou(p, 2.) * .3 + flou(p, 3.5) * .3 + flou(p, 5.) * .25 + flou(p, 6.) * .15; vec2 q = v - .5; float coin = dot(q, q);
      float bruit = alea(floor(v / px / 1.5) + fract(temps * 7.13) * 91.);
      if (mode < .5) {
        c = max(c + (c - voisin) * .22, 0.); vec3 vif = max(eclat - 1.05, 0.); c = c * expo + vif * .5;
        /* Rayons : la lumière du soleil file entre les arbres et les nuages. */
        if (soleil.z > .001) { vec2 d = soleil.xy - p; float s = 0., j = alea(v / px * .5); for (int i = 0; i < 14; i++) { float k = (float(i) + j) / 14.; s += smoothstep(1.1, 3.2, lum(textureLod(image, clamp(p + d * k, .002, .998), 2.5).rgb)) * (1. - k * .4); } vec2 e = d * vec2(px.y / px.x, 1.); c += teinte * soleil.z * (s / 14. * exp(-dot(e, e) * 1.6) * .75 + exp(-dot(e, e) * 5.) * .10); } c = film(c * .8 - .004);
        float l = lum(c); c = mix(vec3(l), c, .96 - .12 * smoothstep(.0, .5, c.g - c.b)); c *= mix(vec3(.94, 1., 1.07), vec3(1.02, 1., .97), smoothstep(.02, .55, l)); c *= 1. - coin * .34; c += (bruit - .5) * .011 * smoothstep(0., .08, l);
      } else if (mode < 1.5) {
        /* Thermique : contraste local renforcé, contours nets, bruit de capteur. */
        float l = lum(c), m = lum(flou(p, 4.)); l = l + (l - lum(voisin)) * .9 + (l - m) * .35; l = clamp(l * 1.8, 0., 1.5); l = l / (1. + l * .32); l = pow(clamp(l, 0., 1.), .82);
        l += (bruit - .5) * .05 + (alea(vec2(floor(v.y / px.y / 2.), 3.)) - .5) * .018; c = mix(vec3(.02, .026, .034), vec3(.97, .98, .95), clamp(l, 0., 1.)); c *= 1. - coin * .3; c = c * c;
      } else {
        /* Amplification : la moindre lueur bave, le grain fourmille. */
        float l = lum(c) * gain; l += max(lum(eclat) * gain - .35, 0.) * .9; l = 1. - exp(-l * 2.1); l = l * l * (1.6 - .6 * l) * .95 + .05; l += (bruit - .5) * (.17 - .08 * l) + (alea(floor(v / px / 3.) + fract(temps * 3.7) * 57.) - .5) * .06;
        l *= 1. - smoothstep(.16, .5, coin) * .7; l = clamp(l, 0., 1.); c = mix(vec3(.004, .03, .012), vec3(.30, .80, .33), l); c = mix(c, vec3(.86, 1., .82), smoothstep(.78, 1., l)); c = pow(c, vec3(1.55));
      }
      if (epais > 0.) {
        /* Vitre d'épiscope : verre épais, boue séchée, coulures. */
        vec2 g = v * vec2(px.y / px.x, 1.); float n = doux(g * 2.6 + graine) * .5 + doux(g * 7. + graine * 3.) * .3 + doux(g * vec2(19., 11.) + graine * 7.) * .2, s = 1.02 - vitre * .62, m = smoothstep(s, s + .13, n + .1 * smoothstep(.75, 0., v.y)); vec3 terre = vec3(.105, .075, .046) * (.6 + .8 * doux(g * 34.));
        c = mix(c * vec3(.86, .93, .87) * (1. - .22 * vitre), mode > 1.5 ? vec3(.004, .02, .008) : terre, m * .95); vec2 b = min(v, 1. - v) * vec2(px.y / px.x, 1.); c *= .35 + .65 * smoothstep(0., .09, min(b.x, b.y));
      }
      c += choc * bande * .08; c = clamp(c, 0., 1.); gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.);
    }` });
  const fen = new Map(), sc = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; sc.add(quad); const ca = new T.Camera();
  return { u, taille(w, h) { cible.setSize(Math.max(4, w), Math.max(4, h)); u.px.value.set(1 / w, 1 / h); }, leger() { cible.dispose(); cible.samples = 0; this.fermer(); }, 
    /* Une fenêtre de l'écran, avec sa propre caméra : épiscope, viseur. x, y, l, h en pixels, depuis le bas. */
    fenetre(k, scene, cam, x, y, l, h, o = {}) {
      const r = rendu.getPixelRatio(), w = Math.max(4, Math.round(l * r)), H = Math.max(4, Math.round(h * r)); let t = fen.get(k), neuf = !t; if (neuf) { t = new T.WebGLRenderTarget(w, H, { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }); fen.set(k, t); } else if (t.width !== w || t.height !== H) { t.setSize(w, H); neuf = true; }
      if (neuf || !o.garder) { rendu.setRenderTarget(t); rendu.render(scene, cam); rendu.setRenderTarget(null); } const i = [rendu.info.render.calls, rendu.info.render.triangles];
      const av = [u.mode.value, u.gain.value]; u.image.value = t.texture; u.px.value.set(1 / w, 1 / H); u.mode.value = o.mode || 0; u.gain.value = o.gain || 1; u.vitre.value = o.vitre || 0; u.lave.value = o.lave || 0; u.epais.value = o.epais || 0; u.graine.value = o.graine || 0; u.retourne.value = o.retourne || 0; const sz = u.soleil.value.z; u.soleil.value.z = 0;
      rendu.setViewport(x, y, l, h); rendu.setScissor(x, y, l, h); rendu.setScissorTest(true); rendu.render(sc, ca); rendu.setScissorTest(false); const s = rendu.getSize(new T.Vector2()); rendu.setViewport(0, 0, s.x, s.y); u.image.value = cible.texture; u.px.value.set(1 / cible.width, 1 / cible.height); [u.mode.value, u.gain.value] = av; u.epais.value = u.vitre.value = u.lave.value = u.retourne.value = 0; u.soleil.value.z = sz; return i;
    },
    fermer() { for (const t of fen.values()) t.dispose(); fen.clear(); },
    dessiner(scene, cam) { rendu.setRenderTarget(cible); rendu.render(scene, cam); rendu.setRenderTarget(null); const i = [rendu.info.render.calls, rendu.info.render.triangles]; rendu.render(sc, ca); return i; } };
}
