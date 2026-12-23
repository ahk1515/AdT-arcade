/* ===== EAUX : la crue, calculée case par case =====
   Modèle à « tuyaux virtuels » : l'eau coule de case en case selon la différence de niveau.
   Une brèche dans la digue laisse donc vraiment passer l'eau, et la terre poussée par le bouteur l'arrête. */
const Eaux = (() => {
  const T = THREE;
  function creer(R, [x0, z0, x1, z1], p, mat) {
    const nx = Math.round((x1 - x0) / p) + 1, nz = Math.round((z1 - z0) / p) + 1, N = nx * nz, H = new Float32Array(N), E = new Float32Array(N), fx = new Float32Array(N), fz = new Float32Array(N), pos = new Float32Array(N * 3), ind = [];
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { pos[k * 3] = x0 + i * p; pos[k * 3 + 2] = z0 + j * p; if (i < nx - 1 && j < nz - 1) ind.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
    const g = new T.BufferGeometry(), a = new T.BufferAttribute(pos, 3); a.setUsage(T.DynamicDrawUsage); g.setAttribute('position', a); const n = new Float32Array(N * 3); for (let i = 1; i < N * 3; i += 3) n[i] = 1; g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(ind), 1)); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1;
    const relever = () => { for (let k = 0; k < N; k++) H[k] = R.sol(pos[k * 3], pos[k * 3 + 2]); }; relever();
    /* source(x, z) : vrai dans le lit de la rivière, dont le niveau est imposé. */
    let sources = []; const lit = f => { sources = []; for (let k = 0; k < N; k++) if (f(pos[k * 3], pos[k * 3 + 2])) sources.push(k); };
    let t = 0; function pas(dt, niveau) {
      t += dt; if (t > .5) { t = 0; relever(); } const n2 = 3, h = dt / n2, G = 9.8 * h, k2 = h / p;
      for (let q = 0; q < n2; q++) {
        for (const k of sources) E[k] = Math.max(0, niveau - H[k]);
        for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const s = H[k] + E[k]; if (i < nx - 1) { const l = k + 1, d = s - H[l] - E[l]; let f = fx[k] * .985 + G * d; f = Math.min(E[k] * p / h * .24, Math.max(-E[l] * p / h * .24, f * 1)); fx[k] = f; } if (j < nz - 1) { const l = k + nx, d = s - H[l] - E[l]; let f = fz[k] * .985 + G * d; f = Math.min(E[k] * p / h * .24, Math.max(-E[l] * p / h * .24, f)); fz[k] = f; } }
        for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { if (i < nx - 1) { const v = fx[k] * k2; E[k] -= v; E[k + 1] += v; } if (j < nz - 1) { const v = fz[k] * k2; E[k] -= v; E[k + nx] += v; } }
      }
      for (let k = 0; k < N; k++) { if (E[k] < 0) E[k] = 0; if (E[k] > .025) { pos[k * 3 + 1] = H[k] + E[k]; continue; }
        /* case sèche : au niveau de la voisine mouillée pour une rive nette, sinon bien sous la terre */ let y = 1e9; for (const v of [k - 1, k + 1, k - nx, k + nx]) if (v >= 0 && v < N && E[v] > .025) y = Math.min(y, H[v] + E[v]); pos[k * 3 + 1] = Math.min(y, H[k] - (y < 1e8 ? .06 : 1.6)); } a.needsUpdate = true;
    }
    const caseA = (x, z) => { const i = Math.round((x - x0) / p), j = Math.round((z - z0) / p); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };
    return { m, pas, lit, profondeur(x, z) { const k = caseA(x, z); return k < 0 ? 0 : E[k]; }, volume([a, b, c, d]) { let v = 0; for (let k = 0; k < N; k++) { const x = pos[k * 3], z = pos[k * 3 + 2]; if (x > a && z > b && x < c && z < d) v += E[k]; } return v * p * p; }, debit(x, z) { const k = caseA(x, z); return k < 0 ? 0 : Math.hypot(fx[k], fz[k]); }, liberer() { g.dispose(); } };
  }
  return { creer };
})();
