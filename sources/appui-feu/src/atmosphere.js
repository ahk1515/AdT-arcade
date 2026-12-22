/* ===== ATMOSPHÈRE : ciel, nuages et brume =====
   Le ciel est calculé une seule fois par ambiance, sur la carte graphique : des nuages en volume,
   éclairés par le soleil, puis rangés dans une image panoramique qui sert aussi aux reflets. */
const Atmosphere = (() => {
  const T = THREE, D = (x, y, z) => new T.Vector3(x, y, z).normalize();
  /* zenith, horizon, lumière du soleil, couverture nuageuse, voile de haute altitude, étoiles */
  const CIELS = {
    jour: { soleil: D(.80, .52, -.34), zenith: [.035, .125, .36], horizon: [.50, .63, .74], lumiere: [1.32, 1.22, 1.06], ambiante: [.36, .45, .58], couverture: .47, voile: .45, etoiles: 0, graine: 3.1 },
    dore: { soleil: D(.93, .235, .30), zenith: [.045, .105, .25], horizon: [.80, .50, .30], lumiere: [1.75, .98, .46], ambiante: [.27, .27, .36], couverture: .43, voile: .85, etoiles: 0, graine: 11.7 },
    nuit: { soleil: D(-.55, .55, -.35), zenith: [.0022, .0042, .011], horizon: [.012, .019, .034], lumiere: [.022, .03, .046], ambiante: [.004, .006, .011], couverture: .33, voile: .2, etoiles: 1, graine: 23.3 }
  };

  /* La brume se teinte du côté du soleil et s'accumule au fond de la vallée. */
  const C = T.ShaderChunk;
  C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vBrume;');
  C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vBrume = mvPosition.xyz;');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vBrume;');
  C.fog_fragment = `
#ifdef USE_FOG
  { float brume = smoothstep( fogNear, fogFar, vFogDepth ); vec3 teinteBrume = fogColor;
  #if defined( LAMBERT ) || defined( STANDARD )
    float versSoleil = max( dot( normalize( vBrume ), directionalLights[ 0 ].direction ), 0. ), alt = dot( vBrume, ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ) + cameraPosition.y;
    teinteBrume += directionalLights[ 0 ].color * ( pow( versSoleil, 7. ) * .085 + versSoleil * versSoleil * .008 );
    brume = 1. - ( 1. - brume ) * ( 1. - exp( - max( alt, 0. ) * .055 ) * smoothstep( 220., 1500., vFogDepth ) * clamp( 95. / fogNear, 0., 1. ) * .62 );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, teinteBrume, brume ); }
#endif`;

  const FRAG = `
    precision highp float; varying vec2 v; uniform vec3 S, zenith, horizon, lumiere, ambiante; uniform float couverture, voile, etoiles, graine; uniform int pasN;
    float h1(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
    const float BAS = 1.35, EP = 1.15;                                            // base et épaisseur des cumulus, en km
    float dens(vec3 p, bool fin){ float a = (p.y - BAS) / EP; if (a < 0. || a > 1.) return 0.; vec3 q = p * .62 + graine;
      float f = n3(q * .5) * .5 + n3(q * 1.35 + 7.) * .28 + n3(q * 3.1 + 3.) * .14; if (fin) f += (n3(q * 7.3) * .06 + n3(q * 16.) * .035); else f += .047;
      float profil = smoothstep(0., .09, a) * (1. - smoothstep(.25, 1., a) * .55); return clamp((f - (1. - couverture) - (1. - profil) * .2) * 7.5, 0., 1.); }
    vec3 fond(vec3 d){ float y = max(d.y, 0.), s = max(dot(d, S), 0.), bas = pow(1. - y, 5.); vec3 c = mix(zenith, horizon, clamp(bas * .92 + .08 * (1. - y), 0., 1.));
      c = mix(c, horizon * vec3(1.08, .98, .9) + lumiere * .10, pow(1. - y, 16.) * .55); c += lumiere * (pow(s, 5.) * .085 + pow(s, 28.) * .24 + pow(s, 260.) * .9) * (.35 + .65 * bas + .25); return c; }
    void main(){
      float el = (v.y - .5) * 3.14159265, az = (v.x - .5) * 6.2831853; vec3 d = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el)), c = fond(d); float s = dot(d, S);
      if (etoiles > .5 && d.y > 0.) { vec3 g = d * 210., i = floor(g); float e = h1(i + 5.); vec3 o = fract(g) - .5; float voie = exp(-pow(dot(d, normalize(vec3(.62, .35, -.7))) * 3.2, 2.)) * (.35 + .9 * n3(d * 6.) * n3(d * 15.)); c += vec3(.75, .85, 1.) * smoothstep(.985 - voie * .02, 1., e) * exp(-dot(o, o) * 26.) * .9 * smoothstep(0., .25, d.y); c += vec3(.012, .014, .02) * voie * smoothstep(.0, .3, d.y); }
      c += lumiere * 14. * smoothstep(.99988, .99996, s) * (1. - step(.5, etoiles));
      if (d.y > .015) {
        /* voile de cirrus */ { float t = 7.5 / (d.y + .05); vec2 q = d.xz * t * .12 + graine; float n = n3(vec3(q.x * 1.1 + q.y * .7, q.y * 4.2 - q.x * 2., 1.)) * .55 + n3(vec3(q.x * 3. + q.y * 2., q.y * 13. - q.x * 6., 4.)) * .3 + n3(vec3(q * 21., 2.)) * .15; float k = smoothstep(.47, .85, n) * voile * smoothstep(.03, .2, d.y); c = mix(c, lumiere * (.55 + .7 * pow(max(s, 0.), 6.)) + ambiante * .45, k * .62); }
        float t0 = BAS / d.y, t1 = min((BAS + EP) / d.y, t0 + 9.), N = float(pasN), dt = (t1 - t0) / N, tr = 1., loin = 0.; vec3 l = vec3(0.); float t = t0 + dt * h1(vec3(v * 917., 3.));
        float ph = .55 + .5 * pow(max(s, 0.), 4.) + 1.7 * pow(max(s, 0.), 24.);
        for (int i = 0; i < 64; i++) { if (i >= pasN || tr < .02) break; vec3 p = d * t; float q = dens(p, true);
          if (q > .003) { float o = 0.; for (int j = 1; j < 6; j++) o += dens(p + S * float(j) * .085 * (.6 + .25 * float(j)), false); float a = clamp((p.y - BAS) / EP, 0., 1.), lum = exp(-o * 1.05) * .92 + exp(-o * .28) * .26, pas = 1. - exp(-q * dt * 6.5);
            vec3 cl = lumiere * lum * ph * 1.12 * (1. - .45 * exp(-q * 3.)) + ambiante * (.42 + .75 * a); l += tr * pas * cl; loin += tr * pas * t; tr *= 1. - pas; }
          t += dt; }
        float k = 1. - tr; if (k > .001) { float m = exp(-max(0., loin / k - 2.) * .055); vec3 cl = l / k; c = mix(c, mix(fond(d), cl, m), k * smoothstep(.015, .09, d.y)); }
      }
      gl_FragColor = vec4(min(c, 24.), 1.);
    }`;
  const faits = {};
  function ciel(rendu, nom, fin) {
    if (faits[nom]) return faits[nom]; const c = CIELS[nom], L = fin ? 2048 : 1024, H = L / 2, cible = new T.WebGLRenderTarget(L, H, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }), u = { pasN: { value: fin ? 40 : 26 }, S: { value: c.soleil } };
    for (const k of ['zenith', 'horizon', 'lumiere', 'ambiante']) u[k] = { value: new T.Vector3(...c[k]) }; for (const k of ['couverture', 'voile', 'etoiles', 'graine']) u[k] = { value: c[k] };
    const m = new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAG }), q = new T.Mesh(new T.PlaneGeometry(2, 2), m), sc = new T.Scene(), ca = new T.Camera(); q.frustumCulled = false; sc.add(q);
    /* Par bandes : aucun appareil n'est bloqué longtemps. */
    cible.scissorTest = true; const auto = rendu.autoClear; rendu.autoClear = false; for (let i = 0; i < 8; i++) { cible.scissor.set(0, i * H / 8, L, H / 8); rendu.setRenderTarget(cible); rendu.render(sc, ca); } rendu.setRenderTarget(null); rendu.autoClear = auto; m.dispose(); q.geometry.dispose();
    const t = cible.texture; t.mapping = T.EquirectangularReflectionMapping; const pm = new T.PMREMGenerator(rendu), reflets = pm.fromEquirectangular(t).texture; pm.dispose(); return faits[nom] = { fond: t, reflets, soleil: c.soleil };
  }
  return { ciel, CIELS };
})();
