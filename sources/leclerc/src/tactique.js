/* ===== SAVOIR-FAIRE : défilements et chars adverses =====
   Tout vient du relief : on trace les lignes de vue entre chaque char adverse et plusieurs points
   du Leclerc. Ce qui dépasse de la crête décide de la position :
   0 à couvert ; 1 défilement d'observation (seul le viseur dépasse) ;
   2 défilement de tir (la tourelle dépasse, la caisse reste cachée) ; 3 caisse exposée.
   Ce fichier ne dépend pas de l'affichage. */
const Tactique = (() => {
  const { borne, lisse, hash } = Relief, CG = Physique.CG;
  const CAISSE = [0, 1.2, 3.3], CANON = [.06, 1.89, 2], TOURELLE = [0, 2.2, 1.3], VISEUR = [.58, 2.72, .8], ARRIERE = [0, 1.2, -3.2];
  const NOMS = ['À couvert', 'Défilement d’observation', 'Défilement de tir', 'Caisse exposée'];
  const REGLES = { identifier: 1.5, reperer: [0, 0, 6.5, 2.8], recharge: 6, touche: [0, 0, 4, 8], restant: 20, parfait: 2, portee: 330, fumee: 9 };

  /* Point du char dans le terrain, d'après sa position et son orientation. */
  const point = (E, q, o) => { const [x, y, z] = q, a = E.gauche, b = E.haut, c = E.avant, h = y - CG; o[0] = E.p[0] + a[0] * x + b[0] * h + c[0] * z; o[1] = E.p[1] + a[1] * x + b[1] * h + c[1] * z; o[2] = E.p[2] + a[2] * x + b[2] * h + c[2] * z; return o; };
  /* Le terrain laisse-t-il passer le regard ? Pas fin près du char : c'est là que se joue la crête. */
  function libre(R, a, x, y, z) {
    const dx = x - a[0], dy = y - a[1], dz = z - a[2], L = Math.hypot(dx, dz); for (let d = .6, p = .8; d < L - 3; d += p) { if (d > 70) p = 5; else if (d > 25) p = 2; const t = d / L; if (R.sol(a[0] + dx * t, a[2] + dz * t) > a[1] + dy * t) return false; } return true;
  }
  const o = [0, 0, 0];
  function niveau(R, E, h) { const v = q => libre(R, point(E, q, o), h.x, h.y + 2.1, h.z); if (!v(VISEUR)) return 0; if (v(CAISSE) || v(ARRIERE)) return 3; return v(TOURELLE) ? 2 : 1; }
  const canonLibre = (R, E, h) => libre(R, point(E, CANON, o), h.x, h.y + 1.3, h.z);
  /* Hauteur du masque sur le flanc du char : de 0,4 m (tout se voit) à 2,8 m (rien ne dépasse). */
  function masque(R, E, h) { let a = .4, b = 2.9; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (libre(R, point(E, [m > 2.3 ? .58 : 0, m, m < 1.4 ? 3.2 : 1], o), h.x, h.y + 2.1, h.z)) b = m; else a = m; } return (a + b) / 2; }

  /* Un char posé sur la piste, à l'arrêt : sert à choisir l'emplacement des adversaires. */
  function pose(R, s, t = 0) { const c = R.point(s, t), S = Math.sin(c.cap), C = Math.cos(c.cap), av = R.sol(c.x + S * 2.1, c.z + C * 2.1), ar = R.sol(c.x - S * 2.1, c.z - C * 2.1), k = (av - ar) / 4.2, n = Math.hypot(1, k); return { s, p: [c.x, (av + ar) / 2 + CG, c.z], avant: [S / n, k / n, C / n], haut: [-S * k / n, 1 / n, -C * k / n], gauche: [C, 0, -S] }; }

  function placer(R) {
    const L = [], G = (R.P.graine || 1) * 7;
    for (const T of R.V.L) {
      if (T.t !== 'crete' && T.t !== 'levee') continue; const crete = T.t === 'crete', haut = T.s0 + (crete ? T.a || 48 : 0), poste = { T, crete, haut, s0: crete ? haut - 62 : T.s0 - 6, s1: crete ? haut + 48 : T.s0 + T.l + 4, h: [], obs: haut, tir: haut, fini: 0 };
      const P = []; if (crete) for (let s = haut - 44; s <= haut + 2; s++) P.push(pose(R, s)); else { for (const [m, l] of T.breches) for (const k of [-.25, 0, .25]) P.push(Object.assign(pose(R, T.s0 + m + k * l), { ouvert: 1 })); for (let s = 14; s < T.l - 10; s += 5) if (T.breches.every(([m, l]) => Math.abs(s - m) > l / 2 + 5)) P.push(pose(R, T.s0 + s)); }
      for (let e = 0; e < (T.ennemis || 1); e++) {
        let mieux = null, note = -1e9; for (let i = 0; i < 90; i++) {
          const r = hash(i * 13 + G, e * 31 + T.k), u = hash(i * 7 + 3, G + e * 17 + T.k), d = 120 + r * 110, b = crete ? R.point(haut, 0) : R.point(T.s0 + T.l * (.25 + .5 * hash(i, G + e)), 0), a = crete ? b.cap + ((e % 2 ? -1 : 1) * (.06 + u * .3)) : b.cap + T.cote * (Math.PI / 2 + (u - .5) * .5), x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d; if (R.eloigne(x, z) < 26) continue; const h = { x, z, y: R.sol(x, z) }; if (R.eau(x, z, T.s0) > h.y) continue; if (L.some(q => Math.hypot(q.x - x, q.z - z) < 24)) continue;
          let n = 0, obs = 0, tir = 0; if (crete) { let i1 = -1, i2 = -1; for (let j = P.length - 1; j >= 0; j--) { const v = niveau(R, P[j], h); if (v === 1) { obs++; i1 = P[j].s; } else if (v === 2 && canonLibre(R, P[j], h)) { tir++; i2 = P[j].s; } } n = Math.min(obs, 8) * 2 + Math.min(tir, 7) * 3 - (niveau(R, P[0], h) ? 40 : 0) - (obs < 3 || tir < 3 ? 60 : 0) - d * .01; h.obs = i1; h.tir = i2; h.lo = obs; h.lt = tir; } else { for (const q of P) { const v = niveau(R, q, h); n += q.ouvert ? (v === 3 ? 5 : -3) : v < 2 ? 4 : -7; } }
          if (n > note) { note = n; mieux = h; }
        }
        if (!mieux) continue; const b = R.point(crete ? haut : T.s0 + T.l / 2, 0); L.push(Object.assign(mieux, { poste, note, cap: Math.atan2(b.x - mieux.x, b.z - mieux.z), vue: b, no: L.length })); poste.h.push(mieux);
      }
      if (crete && poste.h.length) { poste.obs = Math.max(...poste.h.map(h => h.obs)); poste.tir = Math.max(...poste.h.map(h => h.tir)); } poste.h.length && (L.postes ||= []).push(poste);
    }
    L.postes ||= []; return L;
  }

  function creer(R, H) {
    const X = { H, postes: H.postes, poste: null, niveau: 0, masque: 2.8, alerte: 0, pret: false, canon: false, fumee: 0, fumigenes: 2, vus: 0, reste: 0, tireur: null, caisseVue: false }; let t = 0;
    function vider() { for (const h of H) Object.assign(h, { vu: 0, repere: 0, rech: 2, touche: 0, n: 0, tire: 0, attend: null, ident: 0 }); Object.assign(X, { poste: null, niveau: 0, masque: 2.8, alerte: 0, fumee: 0, fumigenes: 2, vus: 0, reste: 0, tireur: null, caisseVue: false }); } vider();
    /* evt(nom, adversaire) prévient le jeu : 'vu', 'tir'. */
    function maj(dt, E, evt) {
      if (!H.length) return; X.fumee = Math.max(0, X.fumee - dt); const poste = H.postes.find(p => E.s > p.s0 && E.s < p.s1) || null; if (poste !== X.poste) { X.poste = poste; X.caisseVue = false; X.alerte = 0; for (const h of H) h.repere = 0; }
      if (!poste) { X.niveau = 0; X.masque = 2.8; X.reste = 0; X.canon = false; return; } const vifs = poste.h.filter(h => !h.touche); X.reste = vifs.length;
      if ((t -= dt) <= 0) { t = .12; let m = 0, k = 2.8; X.canon = false; for (const h of vifs) { h.n = X.fumee ? 0 : niveau(R, E, h); if (h.n > m) m = h.n; if (!X.fumee) k = Math.min(k, masque(R, E, h)); h.libre = h.n >= 2 && canonLibre(R, E, h); if (h.libre && h.vu >= 1) X.canon = true; } X.niveau = m; X.but = k; if (m === 3) X.caisseVue = true; }
      X.masque += ((X.but ?? 2.8) - X.masque) * Math.min(1, dt * 9); const lent = Math.abs(E.vit) < 1.6; let al = 0, vus = 0;
      for (const h of vifs) {
        if (h.n >= 1 && h.vu < 1) { h.vu += dt / (lent ? REGLES.identifier : 5); if (h.vu >= 1) { h.vu = 1; evt('vu', h); } } if (h.vu >= 1) vus++;
        const d = REGLES.reperer[h.n]; h.repere = d ? h.repere + dt / d * (h.attend && Math.hypot(h.attend[0] - E.p[0], h.attend[1] - E.p[2]) < 7 && h.n === 2 ? 1.35 : 1) : Math.max(0, h.repere - dt * .35); h.rech = Math.max(0, h.rech - dt);
        if (h.repere >= 1) { h.repere = 1; if (!h.rech) { h.rech = REGLES.recharge; h.repere = .3; h.attend = [E.p[0], E.p[2]]; h.tire = 1; evt('tir', h); } } al = Math.max(al, h.repere);
      }
      X.alerte = al; X.vus = vus;
    }
    const fumer = () => { if (!X.fumigenes || X.fumee > 2) return false; X.fumigenes--; X.fumee = REGLES.fumee; t = 0; return true; };
    return Object.assign(X, { maj, vider, fumer });
  }

  /* Équipage automatique : sert aux essais et à la démonstration. */
  function equipage(X, E, recharge) { const p = X.poste; if (!p || !p.crete || !X.reste) return null; const f = X.f ||= { p: null, e: 0 }; if (f.p !== p) { f.p = p; f.e = 0; }
    if (f.e === 0 && X.niveau >= 1 && X.vus === X.reste) f.e = 1; if (f.e === 1 && recharge > 1.2) f.e = 2; if (f.e === 2 && recharge < .7) f.e = 1; const but = f.e === 1 ? (X.canon ? E.s : p.tir + 2.5) : f.e === 0 ? Math.min(p.obs + 1.5, p.tir - 1) : p.obs - 1; return borne((but - E.s) * .7, -4, 5); }

  return { placer, creer, niveau, pose, equipage, NOMS, REGLES, libre };
})();
