/* ===== OPTIQUE : de la scène à l'image =====
   Adapté d'Appui Feu et de Leclerc Tout-terrain. mode 0 = œil, 1 = thermique, 2 = jumelles de nuit. */
function creerOptique(rendu, fin) {
  const T = THREE, x = rendu.extensions; if (!(x.has('EXT_color_buffer_float') || x.has('EXT_color_buffer_half_float'))) return null;
  const cible = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter });
  const u = { image: { value: cible.texture }, px: { value: new T.Vector2() }, mode: { value: 0 }, temps: { value: 0 }, choc: { value: 0 }, expo: { value: 1 }, gain: { value: 14 }, soleil: { value: new T.Vector3() }, format: { value: 1.6 }, vite: { value: 0 } };
  const mat = new T.ShaderMaterial({ uniforms: u, defines: fin ? { FIN: 1 } : {}, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
    precision highp float; varying vec2 v; uniform sampler2D image; uniform vec2 px; uniform vec3 soleil; uniform float mode, temps, choc, expo, gain, format, vite;
    float alea(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec3 lire(vec2 p, float n){ return textureLod(image, p, n).rgb; }
    vec3 flou(vec2 p, float n){ vec2 e = px * exp2(n) * .5; return .25 * (lire(p + e * vec2(1., .4), n) + lire(p + e * vec2(-1., -.4), n) + lire(p + e * vec2(-.4, 1.), n) + lire(p + e * vec2(.4, -1.), n)); }
    vec3 film(vec3 c){ return clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); }
    float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
    void main(){
      vec2 p = v, q = v - .5; float coin = dot(q, q); vec3 c = lire(p, 0.), voisin = .25 * (lire(p + px * vec2(1., 0.), 0.) + lire(p - px * vec2(1., 0.), 0.) + lire(p + px * vec2(0., 1.), 0.) + lire(p - px * vec2(0., 1.), 0.)); float bruit = alea(floor(v / px / 1.5) + fract(temps * 7.13) * 91.);
      if (mode < .5) {
        vec3 eclat = flou(p, 2.) * .28 + flou(p, 3.5) * .3 + flou(p, 5.) * .26 + flou(p, 6.) * .16; c = max(c + (c - voisin) * .26, 0.); vec3 rayons = vec3(0.);
        #ifdef FIN
        if (vite > .01) { vec3 s = c; float n = 1., f = vite * smoothstep(.10, .42, coin) * .035; for (int i = 1; i < 6; i++) { s += lire(p - q * f * float(i), 1.); n += 1.; } c = mix(c, s / n, smoothstep(.08, .25, coin)); }
        if (soleil.z > .001) { vec2 d = (soleil.xy - p) / 15.; float a = alea(v / px), k = 1.; for (int i = 0; i < 14; i++) { rayons += max(lire(clamp(p + d * (float(i) + a), 0., 1.), 3.) - 1.05, 0.) * k; k *= .93; } rayons *= soleil.z / 14.; }
        #endif
        c = c * expo + max(eclat - .95, 0.) * .5 + eclat * .035 + rayons; c = film(c * .86); float l = lum(c); c = mix(vec3(l), c, 1.02 - .16 * smoothstep(.05, .4, c.g - max(c.r, c.b))); c *= mix(vec3(.93, 1., 1.10), vec3(1.035, 1., .95), smoothstep(.03, .6, l)); c = mix(c, c * c * (3. - 2. * c), .16); c *= 1. - coin * .42; c += (bruit - .5) * .012 * smoothstep(0., .08, l);
      } else if (mode < 1.5) {
        float l = lum(c), m = lum(flou(p, 4.)); l = l + (l - lum(voisin)) * .9 + (l - m) * .35; l = clamp(l * 1.5, 0., 1.5); l = l / (1. + l * .32); l = pow(clamp(l, 0., 1.), .82); l += (bruit - .5) * .045 + (alea(vec2(floor(v.y / px.y / 2.), 3.)) - .5) * .016; c = mix(vec3(.02, .026, .034), vec3(.97, .98, .95), clamp(l, 0., 1.)); c *= 1. - coin * .3; c = c * c;
      } else {
        vec3 eclat = flou(p, 3.) * .5 + flou(p, 5.) * .5; float l = lum(c) * gain + max(lum(eclat) * gain - .5, 0.) * .5; l += (l - lum(voisin) * gain) * .25; l = 1. - exp(-max(l, 0.) * 1.75); l = l * .93 + .04; l += (bruit - .5) * (.10 - .05 * l) + (alea(floor(v / px / 3.) + fract(temps * 3.7) * 57.) - .5) * .035; l *= 1. - smoothstep(.18, .52, coin) * .55; l = clamp(l, 0., 1.);
        c = mix(vec3(.006, .030, .016), vec3(.34, .80, .42), l); c = mix(c, vec3(.88, 1., .86), smoothstep(.75, 1., l)); c = pow(c, vec3(1.5));
      }
      c = clamp(c + choc, 0., 1.); gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.);
    }` });
  const sc = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; sc.add(quad); const ca = new T.Camera(), s = new T.Vector3();
  let petit = null; const cotePetit = fin ? 320 : 192;
  return { u, taille(w, h) { cible.setSize(Math.max(4, w), Math.max(4, h)); u.px.value.set(1 / w, 1 / h); u.format.value = w / h; }, leger() { cible.dispose(); cible.samples = 0; delete mat.defines.FIN; mat.needsUpdate = true; },
    viser(cam, dir, force) { s.copy(dir).multiplyScalar(1000).add(cam.position).project(cam); const vu = s.z < 1 && s.z > -1; u.soleil.value.set(s.x * .5 + .5, s.y * .5 + .5, vu ? force * Math.max(0, 1 - Math.max(0, Math.hypot(s.x, s.y) - 1) / 1.1) : 0); },
    /* Petite image de la caméra ventrale, posée dans un coin de l'écran (x, y, côté en pixels d'affichage, origine en bas à gauche). */
    encart(scene, c2, x, y, cote, neuf) {
      petit ??= new T.WebGLRenderTarget(cotePetit, cotePetit, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter });
      const omb = rendu.shadowMap.autoUpdate, sol = u.soleil.value.z, p0 = u.px.value.clone(), v0 = rendu.getViewport(new T.Vector4()); rendu.shadowMap.autoUpdate = false; if (neuf) { rendu.setRenderTarget(petit); rendu.render(scene, c2); rendu.setRenderTarget(null); }
      rendu.shadowMap.autoUpdate = omb; u.image.value = petit.texture; u.px.value.set(1 / cotePetit, 1 / cotePetit); u.soleil.value.z = 0; rendu.setViewport(x, y, cote, cote); const ac = rendu.autoClear; rendu.autoClear = false; rendu.render(sc, ca); rendu.autoClear = ac; rendu.setViewport(v0); u.image.value = cible.texture; u.px.value.copy(p0); u.soleil.value.z = sol; },
    dessiner(scene, cam) { rendu.setRenderTarget(cible); rendu.render(scene, cam); rendu.setRenderTarget(null); const i = [rendu.info.render.calls, rendu.info.render.triangles]; rendu.render(sc, ca); return i; } };
}
