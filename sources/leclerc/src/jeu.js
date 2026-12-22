/* ===== LECLERC TOUT-TERRAIN : règles, commandes, caméra, interface ===== */
(async () => {
  const T = THREE, $ = i => document.getElementById(i), { borne, lisse } = Relief, { CG } = Physique, corpsPage = document.body.dataset;
  const REGLES = { porteRatee: 5, choc: 2, chocFort: 4, remise: 5, cible: 3, recharge: 5, largeurPorte: 6.3, sortie: 38 };
  const tactile = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1 && !matchMedia('(pointer:fine)').matches; document.documentElement.classList.toggle('tact', tactile);
  const memoire = { lire(k) { try { return localStorage.getItem('leclerc-' + k); } catch { return null; } }, ecrire(k, v) { try { localStorage.setItem('leclerc-' + k, v); } catch { } } };
  const lireNote = i => { try { return JSON.parse(memoire.lire('m' + i)) || {}; } catch { return {}; } };

  /* ---------- Affichage ---------- */
  let rendu, dev = null; const vue = $('vue');
  try { rendu = new T.WebGLRenderer({ canvas: vue, antialias: false, powerPreference: 'high-performance' }); } catch { corpsPage.etat = 'panne'; return; }
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFShadowMap; rendu.outputColorSpace = T.SRGBColorSpace; rendu.info.autoReset = true;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(56, 16 / 9, .12, 4200); dev = creerDeveloppement(rendu);
  let palier = +(memoire.lire('palier') || 0), qualite = memoire.lire('qualite') || 'auto'; if (qualite === 'haute') palier = 0; if (qualite === 'legere') palier = 3;
  const leger = tactile || (navigator.hardwareConcurrency || 8) <= 4, Q = leger ? { ombre: 1024, arbres: 420, loin: 620, herbe: 2300, tapis: 46, fin: 60, grains: 170 } : { ombre: 2048, arbres: 760, loin: 1500, herbe: 6500, tapis: 64, fin: 95, grains: 300 };
  let L = 0, H = 0; function taille() { orienter(); const w = pivot ? innerHeight : innerWidth, h = pivot ? innerWidth : innerHeight, r = Math.min(devicePixelRatio || 1, [leger ? 1.75 : 2, 1.35, 1, .8][palier]) ; L = w; H = h; rendu.setPixelRatio(r); rendu.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dev?.taille(Math.round(w * r), Math.round(h * r)); }
  /* Le jeu se joue en paysage. Si le téléphone est tenu droit, l'image pivote. */
  let pivot = false; function orienter() { pivot = tactile && !['accueil', 'charge'].includes(etat) && innerHeight > innerWidth; document.body.classList.toggle('tourne', pivot); }

  /* ---------- État ---------- */
  let etat = 'charge', enPause = false, monde = null, R = null, C = null, E = null, n = 0, temps = 0, total = 0, penal = 0, bonus = 0, porte = 0, ratees = 0, chocs = 0, cibles = 0, remises = 0, vmax = 0, saut = 0, compte = 0, sHors = 0, sBloque = 0, sRepos = 0, vueCam = 0, manuel = false, auto = false, obst = -1, resteP = 0, enregistre = [], tEnr = 0, fantome = null, trajet = null, avecFantome = memoire.lire('fantome') !== '0', tFin = 0;
  const changer = e => { etat = e; corpsPage.etat = enPause ? 'pause' : e; taille(); };
  Decor.commun(); const pm = new T.PMREMGenerator(rendu), com = Decor.commun(), reflets = pm.fromEquirectangular(com.ciel).texture; com.bleu = reflets; { const c = document.createElement('canvas'); c.width = 64; c.height = 32; const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 32); d.addColorStop(0, '#8d9597'); d.addColorStop(.48, '#b9bfbe'); d.addColorStop(.52, '#6b6a58'); d.addColorStop(1, '#4b4838'); g.fillStyle = d; g.fillRect(0, 0, 64, 32); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.mapping = T.EquirectangularReflectionMapping; com.gris = pm.fromEquirectangular(t).texture; } com.mEau.envMap = reflets; await document.fonts?.load?.('800 40px "Saira Condensed"').catch(() => { });
  const char = Char.creer(reflets, com.grain), fx = Effets.creer(scene, Q.grains); scene.add(char.racine); const spectre = char.fantome(); spectre.visible = false; scene.add(spectre);
  const phare = new T.SpotLight('#ffe9bf', 0, 140, .72, .9, 1.05); phare.position.set(0, 2.1, 3.3); phare.target.position.set(0, .4, 26); char.corps.add(phare.target);

  /* ---------- Chargement d'un parcours ---------- */
  async function charger(i, premier) {
    n = i; const P = PARCOURS[i]; if (monde) { monde.liberer(); monde = null; } R = Relief.creer(P); C = Physique.creer(R); E = C.E;
    monde = await Decor.construire(scene, R, Q, P.lumiere, p => { if (premier) $('barre').style.width = p * 100 + '%'; }); const nuit = P.lumiere === 'nuit'; if (nuit) { char.corps.add(phare); phare.intensity = 210; monde.portes.forEach(p => p.mat.emissive.set('#3b1c0a')); } else char.corps.remove(phare); char.phares(nuit); char.reflets(monde.amb[7], P.lumiere === 'brume' ? com.gris : com.bleu);
    fx.eclairer({ jour: 1.25, dore: 1.15, brume: .95, nuit: .13 }[P.lumiere], { jour: '#fff4e2', dore: '#ffdcae', brume: '#eef0ee', nuit: '#a9bee6' }[P.lumiere]); if (dev) dev.u.expo.value = { jour: 1, dore: 1, brume: 1.02, nuit: 1.25 }[P.lumiere];
    obst = -1; placer(8); monde.tapis(E.p[0], E.p[2], true); dessinRuban(); trajet = decoder(memoire.lire('f' + i));
  }
  function placer(s) { C.placer(s); for (let i = 0; i < 90; i++) C.pas(1 / 120, { gaz: 0, dir: 0, frein: 1 }); fx.vider(); ti.w = null; camPrete = false; resteP = 0; sHors = sBloque = 0; }

  /* ---------- Fantôme : meilleur passage enregistré dix fois par seconde ---------- */
  const coder = L => { const a = new Int16Array(L.length); L.forEach((v, i) => { a[i] = i % 7 < 3 ? v * 40 : v * 32000; }); const b = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); return btoa(s); };
  function decoder(t) { if (!t) return null; try { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const a = new Int16Array(b.buffer), f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = i % 7 < 3 ? a[i] / 40 : a[i] / 32000; return f; } catch { return null; } }
  const qa = new T.Quaternion(), qb = new T.Quaternion(); function animerFantome() { const k = temps * 10, i = Math.floor(k), ok = avecFantome && trajet && etat === 'jeu' && (i + 2) * 7 <= trajet.length; spectre.visible = !!ok; if (!ok) return; const t = k - i, a = i * 7, b = a + 7, m = j => trajet[a + j] + (trajet[b + j] - trajet[a + j]) * t; spectre.position.set(m(0), m(1), m(2)); qa.fromArray(trajet, a + 3); qb.fromArray(trajet, b + 3); spectre.quaternion.copy(qa.slerp(qb, t)); spectre.visible = spectre.position.distanceTo(char.racine.position) > 4.5; }

  /* ---------- Tourelle stabilisée et tir en marche ---------- */
  const ti = { w: null, p: 0, cible: null, recharge: 0, verrou: 0, vuT: 0, recul: 0, vu: false }, v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), inv = new T.Quaternion();
  const ecart = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  function enVue(c) { v1.set(E.p[0], E.p[1] + 1.1, E.p[2]); const y = c.y + 1.2; for (let k = 1; k < 24; k++) { const t = k / 24; if (R.sol(v1.x + (c.x - v1.x) * t, v1.z + (c.z - v1.z) * t) > v1.y + (y - v1.y) * t) return false; } return true; }
  function tourelle(dt) {
    ti.recharge = Math.max(0, ti.recharge - dt); ti.recul *= Math.exp(-dt * 5); if ((ti.vuT -= dt) <= 0) { ti.vuT = .14; let m = 1e9, best = null; if (etat === 'jeu') for (const c of monde.cibles) { if (c.touche) continue; const d = Math.hypot(c.x - E.p[0], c.z - E.p[2]); if (d > 175 || !enVue(c)) continue; const q = d - (c === ti.cible ? 25 : 0) + (c.s < E.s - 30 ? 40 : 0); if (q < m) { m = q; best = c; } } if (best !== ti.cible) { ti.cible = best; ti.verrou = 0; } }
    const F = E.avant, cap = Math.atan2(F[0], F[2]); if (ti.w === null) { ti.w = cap; ti.p = 0; } let w = cap, p = 0; if (ti.cible) { const c = ti.cible, dx = c.x - E.p[0], dz = c.z - E.p[2]; w = Math.atan2(dx, dz); p = Math.atan2(c.y + 1.2 - E.p[1] - .9, Math.hypot(dx, dz)); } const pas = dt * (ti.cible ? 1.15 : .9), e = ecart(w, ti.w); ti.w += borne(e, -pas, pas); ti.p += borne(p - ti.p, -dt * .5, dt * .5);
    if (ti.cible && Math.abs(e) < .025 && E.g < 1.5) { const av = ti.verrou; ti.verrou += dt; if (av < .3 && ti.verrou >= .3 && !ti.recharge) Son.vise(); } else ti.verrou = Math.min(ti.verrou, .1);
    v1.set(Math.sin(ti.w) * Math.cos(ti.p), Math.sin(ti.p), Math.cos(ti.w) * Math.cos(ti.p)).applyQuaternion(inv.copy(char.racine.quaternion).invert()); char.tourelle.rotation.y = Math.atan2(v1.x, v1.z); char.arme.rotation.x = -borne(Math.asin(borne(v1.y, -1, 1)), -.16, .32); char.recul.position.z = -ti.recul * .45; char.pano.rotation.y = Math.sin(performance.now() * .0004) * 1.2;
  }
  const pretATirer = () => ti.cible && ti.verrou > .3 && !ti.recharge;
  function tirer() {
    if (etat !== 'jeu' || enPause || !monde.cibles.length) return; if (ti.recharge > 0) { Son.clic(); return; } const ok = pretATirer(); ti.recharge = REGLES.recharge; ti.recul = 1; Son.tir(); secoue = Math.max(secoue, 1.1);
    char.racine.updateMatrixWorld(true); char.recul.localToWorld(v1.set(0, 0, 4.9)); char.recul.localToWorld(v2.set(0, 0, 5.9)); v2.sub(v1).normalize(); fx.tir(v1, v2); E.v[0] -= v2.x * .3; E.v[2] -= v2.z * .3; const k = v2.x * E.avant[0] + v2.z * E.avant[2]; for (let i = 0; i < 3; i++) E.w[i] -= E.gauche[i] * .22 * k - E.avant[i] * .3 * (v2.x * E.gauche[0] + v2.z * E.gauche[2]);
    if (ok) { const c = ti.cible; c.touche = 1; ti.cible = null; cibles++; bonus += REGLES.cible; setTimeout(() => { Son.impact(); fx.impact(c); }, 60); avis(`Cible touchée <b>−${REGLES.cible} s</b>`, 'bien'); } else avis('Raté : attendez le cadre orange', 'mal'); vibrer(60);
  }

  /* ---------- Caméra ---------- */
  let camPrete = false, cc = 0, cy = 0, secoue = 0, horloge = 0; const cible = new T.Vector3(), vise = new T.Vector3(), lisseV = new T.Vector3(), qCam = new T.Quaternion(), qPil = new T.Quaternion(), demi = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);
  function camera(dt) {
    horloge += dt; const p = char.racine.position, F = E.avant, cap = Math.atan2(F[0], F[2]), S = { x: 0, z: 0 }; let fov = 56, dur = 1; secoue *= Math.exp(-dt * 5);
    if (!camPrete) { cc = cap; cy = p.y; } if (etat !== 'accueil') cc += ecart(cap, cc) * (1 - Math.exp(-dt * 3.4)); cy += (p.y - cy) * (1 - Math.exp(-dt * 6));
    S.x = Math.sin(cc); S.z = Math.cos(cc); char.corps.visible = true;
    if (etat === 'accueil') { const a = cap + 2.45 + Math.sin(horloge * .11) * .85, d = 12.5 + Math.sin(horloge * .17) * 2; cible.set(p.x + Math.sin(a) * -d, cy + 2.2 + Math.sin(horloge * .13) * 1.1, p.z + Math.cos(a) * -d); vise.set(p.x, cy + .3, p.z); fov = 42; dur = .06; }
    else if (etat === 'compte' && compte > .4) { const k = lisse(3.4, .5, compte), a = cc + Math.PI * (1 - k) * .86, d = 9.5 + k * 2; cible.set(p.x - Math.sin(a) * d, cy + 1.2 + k * 2.6, p.z - Math.cos(a) * d); vise.set(p.x + S.x * 5 * k, cy + .4 + k * .5, p.z + S.z * 5 * k); dur = 1; }
    else if (etat === 'fin') { const a = cc + 2.5 + tFin * .16; cible.set(p.x - Math.sin(a) * 12, cy + 2.4, p.z - Math.cos(a) * 12); vise.set(p.x, cy + .4, p.z); fov = 44; dur = .05; }
    else if (vueCam === 0) { const D = 11.4 + Math.abs(E.vit) * .06; cible.set(p.x - S.x * D, cy + 4.5, p.z - S.z * D); vise.set(p.x + S.x * 8, cy + .9, p.z + S.z * 8); fov = 55 + Math.abs(E.vit) * .55; }
    else if (vueCam === 2) { const G = E.gauche; cible.set(p.x + G[0] * 6.4 + F[0] * 2.4, 0, p.z + G[2] * 6.4 + F[2] * 2.4); cible.y = Math.max(R.hauteur(cible.x, cible.z) + .75, p.y - CG + .5); vise.set(p.x + F[0] * .5, p.y - .45, p.z + F[2] * .5); fov = 56; dur = .3; }
    if (vueCam === 1 && (etat === 'jeu' || etat === 'compte' && compte <= .4)) { v1.set(.66, 1.98 - CG, 2.42).applyQuaternion(char.racine.quaternion).add(p); cam.position.copy(v1); qPil.copy(char.racine.quaternion).multiply(demi); if (!camPrete) qCam.copy(qPil); qCam.slerp(qPil, 1 - Math.exp(-dt * 16)); cam.quaternion.copy(qCam); fov = 74; }
    else {
      const s0 = R.sol(cible.x, cible.z) + 1.15; if (cible.y < s0) cible.y = s0; const mx = (cible.x + p.x) / 2, mz = (cible.z + p.z) / 2, ym = R.sol(mx, mz) + .9; if ((cible.y + p.y + 1) / 2 < ym) cible.y = 2 * ym - p.y - 1; for (const e of R.eaux) if (cible.y < e.y + .7 && Math.hypot(cible.x - e.x, cible.z - e.z) < 50) cible.y = e.y + .7;
      if (!camPrete || dur >= 1) { cam.position.x = cible.x; cam.position.z = cible.z; cam.position.y = camPrete ? cam.position.y + (cible.y - cam.position.y) * (1 - Math.exp(-dt * 9)) : cible.y; lisseV.copy(vise); } else { const k = 1 - Math.exp(-dt * 60 * dur); cam.position.lerp(cible, k); lisseV.lerp(vise, k); } cam.lookAt(lisseV);
      /* Sur grand écran, le menu occupe la gauche : on décale le char à droite. */
    }
    const dec = etat !== 'accueil' ? null : L > H ? [-.2 * L, 0] : [0, .17 * H]; if (dec) cam.setViewOffset(L, H, dec[0], dec[1], L, H); else if (cam.view?.enabled) cam.clearViewOffset();
    const q = secoue * .05 + (etat === 'jeu' ? Math.min(.012, Math.abs(E.vit) * .0006) * (vueCam === 1 ? 1.6 : 1) : 0); if (q > .0005) { cam.rotateX((Math.sin(horloge * 71) + Math.sin(horloge * 43)) * q * .4); cam.rotateY(Math.sin(horloge * 57) * q * .35); cam.rotateZ(Math.sin(horloge * 39) * q * .35); }
    const haut = L / H < 1 ? 1.35 : 1; if (Math.abs(cam.fov - fov * haut) > .02) { cam.fov += (fov * haut - cam.fov) * (camPrete ? 1 - Math.exp(-dt * 5) : 1); cam.updateProjectionMatrix(); } camPrete = true; cam.updateMatrixWorld();
  }

  /* ---------- Commandes ---------- */
  const touches = new Set(), manche = { id: null, x0: 0, y0: 0, v: 0 }, pedales = new Map(), zM = $('zoneM'), zP = $('zoneP'); let gazT = 0, freinT = 0;
  const TOUCHE = { ArrowLeft: 'g', KeyA: 'g', KeyQ: 'g', ArrowRight: 'd', KeyD: 'd', ArrowUp: 'av', KeyW: 'av', KeyZ: 'av', ArrowDown: 'ar', KeyS: 'ar', Space: 'fr' };
  function role(e) { const k = (e.key || '').toLowerCase(); if ('zqsd'.includes(k) && k.length === 1) return { z: 'av', q: 'g', s: 'ar', d: 'd' }[k]; if (k === 'w') return 'av'; if (k === 'a') return 'g'; return ['KeyA', 'KeyQ', 'KeyW', 'KeyZ'].includes(e.code) && k.length === 1 ? null : TOUCHE[e.code]; }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const r = role(e), k = (e.key || '').toLowerCase(); if (etat === 'jeu' || etat === 'compte') { if (r) { touches.add(r); e.preventDefault(); } if (e.repeat) return; if (k === 'f' || k === 'enter') { tirer(); e.preventDefault(); } if (k === 'c' || k === 'v') changerVue(); if (k === 'r') remettre(true); if (k === 'p' || k === 'escape') pauser(!enPause); }
    else if (etat === 'accueil' && $('panneau').hidden) { if (k === 'arrowleft' || k === 'arrowright') { choisir((n + (k === 'arrowleft' ? PARCOURS.length - 1 : 1)) % PARCOURS.length); e.preventDefault(); } if (k === 'enter' && document.activeElement === document.body) $('jouer').click(); } else if (k === 'escape') $('panneau').hidden = true;
  });
  addEventListener('keyup', e => { const r = role(e); if (r) touches.delete(r); else for (const c of [TOUCHE[e.code]]) touches.delete(c); }); addEventListener('blur', () => { touches.clear(); if (etat === 'jeu' && !manuel) pauser(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && etat === 'jeu' && !manuel) pauser(true); });
  const local = (e, z) => { const b = z.getBoundingClientRect(); return pivot ? [e.clientY - b.top, b.right - e.clientX] : [e.clientX - b.left, e.clientY - b.top]; };
  zM.addEventListener('pointerdown', e => { if (manche.id !== null) return; manche.id = e.pointerId; zM.setPointerCapture(e.pointerId); [manche.x0] = local(e, zM); $('manche').classList.add('tenu'); e.preventDefault(); });
  zM.addEventListener('pointermove', e => { if (e.pointerId !== manche.id) return; const [x] = local(e, zM), d = x - manche.x0, M = 52; if (Math.abs(d) > M) manche.x0 = x - Math.sign(d) * M; const u = borne(d / M, -1, 1); manche.v = Math.abs(u) < .06 ? 0 : Math.sign(u) * Math.pow(Math.abs(u), 1.25); $('tige').style.transform = `translateX(${u * 46}%)`; });
  const lacher = e => { if (e.pointerId !== manche.id) return; manche.id = null; manche.v = 0; $('tige').style.transform = ''; $('manche').classList.remove('tenu'); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zM.addEventListener(t, lacher);
  /* On peut passer du gaz au frein en glissant le pouce. */
  function pedale() { gazT = freinT = 0; for (const v of pedales.values()) v === 'g' ? gazT = 1 : freinT = 1; $('pGaz').classList.toggle('on', !!gazT); $('pFrein').classList.toggle('on', !!freinT); }
  const quelle = e => { const [x] = local(e, zP), f = $('pFrein'), g = $('pGaz'); return x < (f.offsetLeft + f.offsetWidth + g.offsetLeft) / 2 ? 'f' : 'g'; };
  zP.addEventListener('pointerdown', e => { zP.setPointerCapture(e.pointerId); pedales.set(e.pointerId, quelle(e)); pedale(); e.preventDefault(); }); zP.addEventListener('pointermove', e => { if (pedales.has(e.pointerId)) { pedales.set(e.pointerId, quelle(e)); pedale(); } }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zP.addEventListener(t, e => { pedales.delete(e.pointerId); pedale(); });
  for (const t of ['contextmenu', 'gesturestart', 'dblclick']) addEventListener(t, e => e.preventDefault());
  let mb = 0; function commandes() {
    const o = { dir: (touches.has('d') ? 1 : 0) - (touches.has('g') ? 1 : 0), gaz: 0, frein: 0 }; if (manche.v) o.dir = manche.v; if (touches.has('av') || gazT) o.gaz = 1; else if (touches.has('ar') || freinT) o.gaz = -1; if (touches.has('fr')) { o.frein = 1; o.gaz = 0; }
    const g = navigator.getGamepads?.()?.[0]; if (g?.connected) { const x = g.axes[0] || 0; if (Math.abs(x) > .12) o.dir = Math.sign(x) * Math.pow((Math.abs(x) - .12) / .88, 1.3); const a = g.buttons[7]?.value || 0, b = g.buttons[6]?.value || 0; if (a > .05) o.gaz = a; else if (b > .05) o.gaz = -b; const m = [0, 2, 3, 9].reduce((s, i, k) => s | (g.buttons[i]?.pressed ? 1 << k : 0), 0), neuf = m & ~mb; mb = m; if (neuf & 1) etat === 'accueil' ? $('jouer').click() : tirer(); if (neuf & 2) remettre(true); if (neuf & 4) changerVue(); if (neuf & 8) pauser(!enPause); } return o;
  }
  const vibrer = t => { if (tactile) try { navigator.vibrate?.(t); } catch { } };
  function changerVue() { vueCam = (vueCam + 1) % 3; camPrete = false; avis(['Vue arrière', 'Vue du pilote', 'Vue des chenilles'][vueCam]); memoire.ecrire('vue', vueCam); } vueCam = +(memoire.lire('vue') || 0);

  /* ---------- Interface ---------- */
  const fmt = t => { const s = Math.max(0, t), m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? '0' : ''}${(Math.floor(r * 10) / 10).toFixed(1).replace('.', ',')}`; };
  const avis = (t, c = '') => { const p = document.createElement('p'); p.innerHTML = t; p.className = c; $('avis').append(p); while ($('avis').children.length > 3) $('avis').firstChild.remove(); setTimeout(() => p.remove(), 2300); };
  const grand = (t, mot) => { const g = $('grand'); g.textContent = t; g.className = ''; void g.offsetWidth; g.className = 'go' + (mot ? ' mot' : ''); };
  const ICONES = { bosses: 'M4 34c6 0 6-15 12-15s6 15 12 15 6-15 12-15', ornieres: 'M4 20c5 0 5-9 10-9s5 9 10 9 5-9 10-9 5 9 10 9M4 30c5 0 5 9 10 9s5-9 10-9 5 9 10 9 5-9 10-9', fosse: 'M3 17h13v20h16V17h13', mur: 'M3 38h15V17h27M18 24h14M18 31h27M31 17v7M37 24v7', gue: 'M3 14l9 12M45 14l-9 12M8 27c4 0 4 4 8 4s4-4 8-4 4 4 8 4 4-4 8-4M12 37c4 0 4 4 8 4s4-4 8-4 4 4 8 4', boue: 'M5 38h38M24 8c5 7 8 11 8 15a8 8 0 01-16 0c0-4 3-8 8-15zM10 24c2 3 3 4 3 6M38 24c-2 3-3 4-3 6', montee: 'M5 39h38L43 13zM20 20l12-9M32 11l-8 0M32 11l-1 8', descente: 'M43 39H5V13zM18 11l12 9M30 20l-8 0M30 20l-1-8', devers: 'M5 38l38-14M14 29l-4-11 17-6 4 11M5 38h12', saut: 'M4 38h10l8-8M27 21c4-7 11-7 15 6M42 27l1-8M42 27l-7-4', rondins: 'M11 38a7 7 0 100-14 7 7 0 000 14zM29 38a7 7 0 100-14 7 7 0 000 14zM20 23a7 7 0 100-14 7 7 0 000 14z' };
  const CHEVRON = '<svg viewBox="0 0 24 24"><path d="M2 14 12 5l10 9v7L12 12 2 21z"/></svg>', chevrons = k => [0, 1, 2].map(i => CHEVRON.replace('<svg', `<svg class="${i < k ? 'pleine' : ''}"`)).join('');
  function dessinRuban() { $('ruban').innerHTML = '<u></u>' + R.obstacles.map(o => `<i style="left:${o.s / (R.long - 34) * 100}%"></i>`).join('') + '<b></b>'; }
  const carte = $('carte').getContext('2d'); function dessinCarte() {
    const N = 276, c = N / 2, k = c / 105, F = E.avant, a = Math.atan2(F[0], F[2]); carte.clearRect(0, 0, N, N); carte.save(); carte.beginPath(); carte.arc(c, c, c - 3, 0, 7); carte.clip(); carte.translate(c, c + 38); carte.scale(-k, -k); carte.rotate(a); carte.translate(-E.p[0], -E.p[2]);
    const i0 = Math.max(0, Math.round((E.s - 90) / R.PAS)), i1 = Math.min(R.V.n - 1, Math.round((E.s + 170) / R.PAS)); carte.lineJoin = carte.lineCap = 'round'; for (const [w, col] of [[15, 'rgba(20,18,12,.6)'], [9, '#d9c79d']]) { carte.strokeStyle = col; carte.lineWidth = w; carte.beginPath(); for (let i = i0; i <= i1; i += 6) carte[i === i0 ? 'moveTo' : 'lineTo'](R.V.x[i], R.V.z[i]); carte.stroke(); }
    carte.lineCap = 'butt'; carte.strokeStyle = '#ff6a13'; carte.lineWidth = 9; for (const o of R.obstacles) { if (o.s1 < E.s || o.s0 > E.s + 170) continue; carte.beginPath(); const a0 = Math.round(o.s0 / R.PAS), b0 = Math.min(R.V.n - 1, Math.round(o.s1 / R.PAS)); for (let i = a0; i <= b0; i += 4) carte[i === a0 ? 'moveTo' : 'lineTo'](R.V.x[i], R.V.z[i]); carte.stroke(); }
    for (const q of monde.cibles) if (!q.touche) { carte.fillStyle = q === ti.cible ? '#fff' : '#ff6a13'; carte.beginPath(); carte.arc(q.x, q.z, 5, 0, 7); carte.fill(); } carte.restore(); carte.fillStyle = '#fff'; carte.strokeStyle = '#1a1c16'; carte.lineWidth = 3; carte.beginPath(); carte.moveTo(c, c + 20); carte.lineTo(c + 13, c + 52); carte.lineTo(c, c + 44); carte.lineTo(c - 13, c + 52); carte.closePath(); carte.stroke(); carte.fill();
  }
  let tic = 0, dernierKmh = -1; function interfaceJeu(dt) {
    total = temps + penal - bonus; $('temps').textContent = fmt(total); const k = Math.round(Math.abs(E.vit) * 3.6); if (k !== dernierKmh) { $('kmh').textContent = k; dernierKmh = k; }
    const P = PARCOURS[n], o = P.temps, j = total <= o[0] ? 0 : total <= o[1] ? 1 : total <= o[2] ? 2 : 3; $('objectif').textContent = j < 3 ? `${3 - j} chevron${j < 2 ? 's' : ''} sous ${fmt(o[j]).replace(',0', '')}` : 'Terminez le parcours'; const av = borne(E.s / (R.long - 34), 0, 1) * 100, r = $('ruban'); r.firstChild.style.width = av + '%'; r.lastChild.style.left = av + '%';
    /* Annonces */
    let q = -1; for (let i = 0; i < R.obstacles.length; i++) { const b = R.obstacles[i]; if (E.s < b.s1 - 1) { if (b.s - E.s < 78) q = i; break; } } if (q !== obst) { obst = q; $('annonce').classList.toggle('on', q >= 0); if (q >= 0) { const b = R.obstacles[q], a = ANNONCES[b.type](b.T); $('aIcone').innerHTML = `<path d="${ICONES[b.type]}"/>`; $('aNom').textContent = a[0]; $('aConseil').textContent = a[1]; if (etat === 'jeu') Son.radio(); } }
    let trop = false; if (q >= 0) { const b = R.obstacles[q], a = ANNONCES[b.type](b.T), d = Math.max(0, Math.round((b.s - E.s) / 5) * 5), max = ['montee', 'boue'].includes(b.type), pour = b.type === 'fosse'; $('aVitesse').textContent = `${d ? `Dans ${d} m` : 'Maintenant'}, ${max ? 'à fond' : (pour ? 'vers ' : 'moins de ') + a[2] + ' km/h'}`; trop = !max && !pour && k > a[2] * 1.12 && b.s - E.s < 30; } $('compteur').classList.toggle('trop', trop);
    $('etatChar').textContent = E.vit < -.5 ? 'Marche arrière' : E.patine > .15 ? 'Les chenilles patinent' : E.air > .15 ? 'En l’air' : '';
    if (monde.cibles.length) { const f = $('feu'), pr = pretATirer(); f.classList.toggle('vide', !pr); f.textContent = ti.recharge > 0 ? Math.ceil(ti.recharge) : 'Feu'; const w = $('viseur'); if (ti.cible) { v3.set(ti.cible.x, ti.cible.y + 1.3, ti.cible.z).project(cam); const ok = v3.z < 1 && Math.abs(v3.x) < 1.02 && Math.abs(v3.y) < 1.02; w.classList.toggle('on', ok); if (ok) w.style.transform = `translate(${(v3.x * .5 + .5) * L}px,${(.5 - v3.y * .5) * H}px)`; w.classList.toggle('pret', !!pr); } else w.classList.remove('on'); }
    if (++tic % 3 === 0) dessinCarte();
  }
  function accueil() {
    $('missions').innerHTML = PARCOURS.map((P, i) => `<button data-i="${i}" aria-pressed="${i === n}" aria-label="Parcours ${i + 1}, ${P.nom}"><b>${i + 1}</b><span>${chevrons(lireNote(i).etoiles || 0)}</span></button>`).join(''); const P = PARCOURS[n], r = lireNote(n); $('nomMission').textContent = P.nom; $('meteo').textContent = `${P.meteo}, ${R ? Math.round((R.long - 40) / 10) * 10 : ''} m`; $('texteMission').textContent = P.texte; $('record').textContent = r.temps ? `Record : ${fmt(r.temps)}` : '';
  }
  $('missions').onclick = e => { const b = e.target.closest('button'); if (b) choisir(+b.dataset.i); };
  const noir = v => new Promise(r => { $('noir').classList.toggle('on', v); setTimeout(r, manuel ? 0 : v ? 290 : 60); }); let occupe = false, voulu = null;
  async function choisir(i) { if (occupe) { voulu = i; return; } if (i === n && monde) return; occupe = true; n = i; accueil(); await noir(true); await charger(i); accueil(); await noir(false); occupe = false; if (voulu !== null && voulu !== n) { const v = voulu; voulu = null; choisir(v); } voulu = null; }

  /* ---------- Déroulement ---------- */
  function preparer() { temps = penal = bonus = porte = ratees = chocs = cibles = remises = vmax = saut = 0; enregistre = []; tEnr = 0; obst = -2; char.U.boue.value = .12; char.U.humide.value = PARCOURS[n].lumiere === 'brume' ? .35 : 0; monde.redresser(); placer(8); auto = false; ti.cible = null; ti.recharge = 0; $('feu').hidden = !monde.cibles.length; $('avis').innerHTML = ''; compte = 3.4; enPause = false; changer('compte'); Son.moteur(true); interfaceJeu(0); }
  async function lancer() { if (occupe) return; Son.ouvrir(); document.activeElement?.blur?.(); if (tactile) try { document.documentElement.requestFullscreen?.()?.then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); } catch { } occupe = true; await noir(true); preparer(); await noir(false); occupe = false; }
  function pauser(v) { if (etat !== 'jeu' && etat !== 'compte') return; enPause = v; corpsPage.etat = v ? 'pause' : etat; touches.clear(); manche.v = 0; pedales.clear(); pedale(); if (v) Son.moteur(false); else Son.moteur(true); dernier = 0; }
  function remettre(voulue) { if (etat !== 'jeu' || enPause) return; const s = porte ? R.portes[porte - 1].s + 1 : 8; remises++; penal += REGLES.remise; avis(`Remise en piste <b>+${REGLES.remise} s</b>`, 'mal'); placer(s); Son.rate(); }
  function finir() {
    total = temps + penal - bonus; const P = PARCOURS[n], k = P.temps.filter(t => total <= t).length, a = lireNote(n), record = !a.temps || total < a.temps; tFin = 0; if (!auto) { memoire.ecrire('m' + n, JSON.stringify({ etoiles: Math.max(k, a.etoiles || 0), temps: record ? +total.toFixed(2) : a.temps })); if (record) { const f = coder(enregistre); memoire.ecrire('f' + n, f); trajet = decoder(f); } }
    changer('fin'); Son.moteur(false); Son.fin(k > 1); $('titreFin').textContent = P.nom; $('etoiles').innerHTML = chevrons(k); $('final').textContent = fmt(total); $('mention').textContent = record && a.temps ? `Nouveau record, ${(a.temps - total).toFixed(1).replace('.', ',')} s de mieux` : k === 3 ? 'Pilotage de maître' : `${k + 1} chevron${k ? 's' : ''} sous ${fmt(P.temps[2 - k]).replace(',0', '')}`;
    const L2 = [['Roulage', fmt(temps)], ['Portes ratées', ratees], ['Gros chocs', chocs], ...(monde.cibles.length ? [['Cibles', `${cibles}/${monde.cibles.length}`]] : []), ...(remises ? [['Remises en piste', remises]] : []), ['Vitesse max', `${Math.round(vmax * 3.6)} km/h`], ...(saut > .15 ? [['Plus long saut', `${saut.toFixed(1).replace('.', ',')} s`]] : [])]; $('bilan').innerHTML = L2.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join(''); $('suivante').hidden = n === PARCOURS.length - 1 || k === 0; $('rejouer').className = $('suivante').hidden ? 'cta' : 'lien';
  }
  async function rentrer() { if (occupe) return; occupe = true; await noir(true); enPause = false; Son.moteur(false); monde.redresser(); placer(8); changer('accueil'); accueil(); await noir(false); occupe = false; }
  $('jouer').onclick = lancer; $('reprendre').onclick = () => pauser(false); $('relancer').onclick = $('rejouer').onclick = lancer; $('quitter').onclick = $('retour').onclick = rentrer; $('pause').onclick = () => pauser(true); $('bVue').onclick = changerVue; $('bRemise').onclick = () => remettre(true); $('feu').addEventListener('pointerdown', e => { e.preventDefault(); tirer(); });
  $('suivante').onclick = async () => { if (occupe) return; occupe = true; await noir(true); await charger(n + 1); preparer(); await noir(false); occupe = false; };
  $('reglages').onclick = () => { $('panneau').hidden = false; $('astuce').hidden = !(/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone); }; $('fermer').onclick = () => { $('panneau').hidden = true; };
  const libelles = () => { document.querySelectorAll('.son').forEach(b => { b.textContent = `Son : ${Son.muet ? 'coupé' : 'activé'}`; }); document.querySelectorAll('.fant').forEach(b => { b.textContent = `Fantôme du record : ${avecFantome ? 'oui' : 'non'}`; }); document.querySelectorAll('.qual').forEach(b => { b.textContent = `Graphismes : ${{ auto: 'automatiques', haute: 'détaillés', legere: 'légers' }[qualite]}`; }); };
  document.addEventListener('click', e => { const c = e.target.classList; if (!c) return; if (c.contains('son')) { Son.ouvrir(); Son.basculer(); } else if (c.contains('fant')) { avecFantome = !avecFantome; memoire.ecrire('fantome', avecFantome ? '1' : '0'); } else if (c.contains('qual')) { qualite = { auto: 'haute', haute: 'legere', legere: 'auto' }[qualite]; memoire.ecrire('qualite', qualite); regler({ haute: 0, legere: 3, auto: 0 }[qualite]); } else return; libelles(); }); libelles();
  { const h = location.pathname; if (/\/leclerc\/(index\.html)?$/.test(h) && location.protocol !== 'file:' || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches) $('collection').hidden = false; }

  /* ---------- Un pas de jeu ---------- */
  let gApres = 0; function pas(dt) {
    horsPhysique(dt); let cmd; if (etat === 'accueil' || auto) cmd = Pilote.conduire(R, E, auto || .95); else if (etat === 'jeu') cmd = commandes(); else cmd = { gaz: 0, dir: 0, frein: 1 };
    if (etat === 'compte') { const a = Math.ceil(compte - .4); compte -= dt; const b = Math.ceil(compte - .4); if (a !== b && b > 0 && b < 4) { grand(b); Son.tic(); } if (b <= 0 && a > 0) { grand('Partez !', 1); Son.depart(); changer('jeu'); if (vueCam === 1) camPrete = false; } }
    resteP += dt; let k = 0; while (resteP >= 1 / 120 && k++ < 14) { C.pas(1 / 120, cmd); resteP -= 1 / 120; apresPas(); } if (k >= 14) resteP = 0;
    const m = monde.heurter(E); if (m) { const f = 1 - m * .05; E.v[0] *= f; E.v[2] *= f; if (m >= .2) { fx.debris(monde.heurter.x, monde.heurter.y + .5, monde.heurter.z, m === .3 ? '#c9ab5f' : '#5b6b38'); if (etat === 'jeu') Son.craque(); } } monde.chutes(dt);
    const sec = PARCOURS[n].lumiere !== 'brume'; fx.traces(E, R); fx.rouler(E, dt, sec, leger ? .7 : 1); const U = char.U; if (E.mat === 2 && Math.abs(E.vit) > 1) U.boue.value = Math.min(1, U.boue.value + dt * .16); if (E.eau > .3) { U.boue.value = Math.max(.15, U.boue.value - dt * .07); U.humide.value = 1; } else U.humide.value = Math.max(sec ? 0 : .35, U.humide.value - dt * .05); monde.eau(E.p[0], E.p[2], E.eau > .1 ? Math.min(1, Math.abs(E.vit) / 7) : 0);
    char.racine.position.set(E.p[0] + E.v[0] * resteP, E.p[1] + E.v[1] * resteP, E.p[2] + E.v[2] * resteP); char.racine.quaternion.set(E.q[0], E.q[1], E.q[2], E.q[3]); tourelle(dt); char.animer(E, dt); fx.pas(dt); Son.regler(E); if (etat === 'fin') tFin += dt; animerFantome(); camera(dt); monde.animer(dt); if (etat === 'jeu' || etat === 'compte') interfaceJeu(dt);
  }
  function horsPhysique(dt) {
    if (etat === 'accueil') { if (E.s > R.long - 40) { monde.redresser(); placer(8); } return; } if (etat !== 'jeu') return; temps += dt; vmax = Math.max(vmax, E.vit); tEnr += dt; while (tEnr >= .1 || !enregistre.length) { if (enregistre.length) tEnr -= .1; if (enregistre.length < 7 * 2400) enregistre.push(...E.p, ...E.q); }
    const at = Math.abs(E.t); if (at > 15 && R.V.L[R.V.tr[borne(Math.round(E.s / R.PAS), 0, R.V.n - 1)]].t !== 'gue') { const a = sHors; sHors += dt; if (a < .6 && sHors >= .6) avis('Revenez sur la piste', 'mal'); if (at > REGLES.sortie || sHors > 9) remettre(); } else sHors = 0; if (E.renverse > 1.5) remettre();
    const bl = Math.abs(E.vit) < .35 && (touches.size || gazT || freinT); const b = sBloque; sBloque = bl ? sBloque + dt : 0; if (b < 3 && sBloque >= 3) avis(tactile ? 'Bloqué ? Reculez, ou touchez ⟲' : 'Bloqué ? Reculez, ou appuyez sur R');
  }
  function apresPas() {                          // après chaque pas de physique : portes, chocs, sauts
    if (etat !== 'jeu') { if (E.choc && etat === 'accueil') fx.choc(E, E.choc, 1); return; } if (E.air) saut = Math.max(saut, E.air); if (E.air > .25) gApres = 1; else if (gApres && !E.air) { gApres = 0; fx.choc(E, 3, PARCOURS[n].lumiere !== 'brume'); Son.choc(2.2); }
    if (E.choc) { const f = E.choc > 4.4, s = f ? REGLES.chocFort : REGLES.choc; chocs++; penal += s; avis(`${f ? 'Choc violent' : 'Gros choc'} <b>+${s} s</b>`, 'mal'); Son.choc(E.choc); secoue = Math.min(1.6, E.choc * .3); fx.choc(E, E.choc, PARCOURS[n].lumiere !== 'brume'); const q = $('secousse'); q.className = ''; void q.offsetWidth; q.className = 'go'; vibrer(f ? 160 : 90); }
    const p = monde.portes[porte]; if (p && E.s >= p.s) { porte++; if (Math.abs(E.t) <= REGLES.largeurPorte) { p.mat.color.set('#8fe07a'); Son.porte(porte); } else { ratees++; penal += REGLES.porteRatee; avis(`Porte ratée <b>+${REGLES.porteRatee} s</b>`, 'mal'); Son.rate(); } if (p.arrivee) finir(); }
  }

  /* ---------- Boucle et qualité automatique ---------- */
  function dessiner() { monde.suivre(char.racine.position, cam); if (dev) { dev.u.temps.value = horloge % 100; return dev.dessiner(scene, cam); } rendu.render(scene, cam); return [rendu.info.render.calls, rendu.info.render.triangles]; }
  function regler(p) { palier = p; memoire.ecrire('palier', qualite === 'auto' ? p : 0); if (p >= 3 && dev && qualite !== 'haute') { dev.leger?.(); dev = null; rendu.toneMapping = T.ACESFilmicToneMapping; scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); } if (p < 3 && !dev) { dev = creerDeveloppement(rendu); if (dev) { rendu.toneMapping = 0; dev.u.expo.value = PARCOURS[n].lumiere === 'nuit' ? 1.25 : 1; scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); } } taille(); }
  let dernier = 0, fT = 0, fN = 0, ips = 60; function boucle(t) {
    requestAnimationFrame(boucle); if (manuel || !monde || occupe && etat !== 'compte') { dernier = t; return; } const dt = dernier ? Math.min(.1, (t - dernier) / 1000) : 1 / 60; dernier = t; if (enPause) return; pas(dt); dessiner();
    fT += dt; fN++; if (fT > 2.5) { ips = fN / fT; fT = fN = 0; if (qualite === 'auto' && ips < 40 && palier < 3) regler(palier + 1); }
  }
  addEventListener('resize', taille); addEventListener('orientationchange', () => setTimeout(taille, 250)); vue.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
  window.LeclercJeu = { get etat() { return { etat, enPause, n, temps, total, penal, bonus, porte, ratees, chocs, cibles, remises, s: E.s, t: E.t, vit: E.vit, long: R.long, pivot, ips, palier, saut, cible: !!ti.cible, pret: !!pretATirer(), recharge: ti.recharge, vue: vueCam, dir: E.dir, gaz: E.gaz, occupe, post: !!dev, appels: rendu.info.render.calls, tri: rendu.info.render.triangles, fantome: spectre.visible }; }, get E() { return E; }, get R() { return R; }, get monde() { return monde; }, cam, scene, rendu, char, choisir, lancer, tirer, remettre, manuel(v) { manuel = v; dernier = 0; }, auto(v) { auto = v; }, pas, dessiner, vue(v) { vueCam = v; camPrete = false; }, aller(s) { placer(s); while (porte < R.portes.length - 1 && R.portes[porte].s < s) porte++; } };
  if (palier >= 3) { dev = null; rendu.toneMapping = T.ACESFilmicToneMapping; }
  try { const p = +(memoire.lire('dernier') || 0); await charger(borne(p, 0, PARCOURS.length - 1), true); } catch (e) { console.error(e); corpsPage.etat = 'panne'; return; }
  $('texteMission'); accueil(); changer('accueil'); requestAnimationFrame(boucle);
})();
