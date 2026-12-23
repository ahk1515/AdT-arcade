/* ===== OUTILS : calculs partagés, sans affichage =====
   Repère du jeu : z vers l'avant, y en haut, x à gauche. Unité : le mètre. */
const Outils = (() => {
  const borne = (x, a, b) => x < a ? a : x > b ? b : x, mele = (a, b, t) => a + (b - a) * t;
  const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hash = (x, z) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function bruit(x, z) { const X = Math.floor(x), Z = Math.floor(z), u = lisse(0, 1, x - X), v = lisse(0, 1, z - Z), a = hash(X, Z), b = hash(X + 1, Z), c = hash(X, Z + 1), d = hash(X + 1, Z + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const fbm = (x, z) => bruit(x, z) * .55 + bruit(x * 2.1 + 9, z * 2.1) * .3 + bruit(x * 4.3, z * 4.3 + 5) * .15;
  const ecart = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const vers = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const pasVers = (a, b, p) => a < b ? Math.min(b, a + p) : Math.max(b, a - p);
  /* Hasard répétable : le même lieu à chaque partie. */
  const tirage = graine => { let g = graine % 2147483647 || 7; const f = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }; f.entre = (a, b) => a + f() * (b - a); return f; };
  return { borne, mele, lisse, hash, bruit, fbm, ecart, vers, pasVers, tirage };
})();
