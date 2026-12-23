/* ===== MIROIR : reflet des berges et des engins dans la rivière ===== */
const Miroir = (() => {
  const T = THREE;
  function creer(rendu, large) {
    const rt = new T.WebGLRenderTarget(large, large / 2, { type: T.HalfFloatType, samples: 2 }), c = new T.PerspectiveCamera(), m = new T.Matrix4(), plan = new T.Plane(), n4 = new T.Vector4(), q = new T.Vector4(), h = new T.Vector3(), R = new T.Matrix4();
    /* Caméra jumelle, retournée sous le plan d'eau ; tout ce qui est sous l'eau est coupé. */
    function rendre(scene, cam, y, cacher) {
      R.extractRotation(cam.matrixWorld); c.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z); c.up.set(0, 1, 0).applyMatrix4(R); c.up.y *= -1; h.set(0, 0, -1).applyMatrix4(R).add(cam.position); h.y = 2 * y - h.y; c.lookAt(h); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
      m.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      plan.setFromNormalAndCoplanarPoint(h.set(0, 1, 0), new T.Vector3(0, y - .05, 0)).applyMatrix4(c.matrixWorldInverse); n4.set(plan.normal.x, plan.normal.y, plan.normal.z, plan.constant); const P = c.projectionMatrix, e = P.elements; q.set((Math.sign(n4.x) + e[8]) / e[0], (Math.sign(n4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); n4.multiplyScalar(2 / n4.dot(q)); e[2] = n4.x; e[6] = n4.y; e[10] = n4.z + 1; e[14] = n4.w;
      const v = cacher.map(o => o.visible); cacher.forEach(o => { o.visible = false; }); const auto = rendu.shadowMap.autoUpdate, av = rendu.getRenderTarget(); rendu.shadowMap.autoUpdate = false; rendu.setRenderTarget(rt); rendu.clear(); rendu.render(scene, c); rendu.setRenderTarget(av); rendu.shadowMap.autoUpdate = auto; cacher.forEach((o, i) => { o.visible = v[i]; });
    }
    return { rendre, texture: rt.texture, matrice: m, liberer() { rt.dispose(); } };
  }
  return { creer };
})();
