/* ===== JEU : caméra, commandes, cibles, score ===== */
function lancerJeu() {
  const T = THREE, $ = id => document.getElementById(id), rad = Math.PI / 180;
  const borne = (v, a, b) => Math.min(b, Math.max(a, v)), doux = t => t * t * (3 - 2 * t);
  const REGLES = { duree: 90, serieParPalier: 3, multMax: 5, cadence: .16, cibles: 6, haut: 24 * rad, bas: -20 * rad, zoom: 3, malus: 500, alliesMax: 3, degats: 7 };
  const tactile = matchMedia('(pointer:coarse)').matches, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const qualite = tactile ? { ombre: 1024, arbres: 1500, herbe: 2600, dpr: 2, maille: 34, carte: 2048 } : { ombre: 2048, arbres: 2400, herbe: 5200, dpr: 2, maille: 26, carte: 2048 };
  const souvenir = { lire(k) { try { return localStorage.getItem('griffon-' + k); } catch { return null; } }, ecrire(k, v) { try { localStorage.setItem('griffon-' + k, v); } catch { } } };

  const vue = $('vue'); let rendu;
  try { rendu = new T.WebGLRenderer({ canvas: $('vue'), antialias: true, powerPreference: 'high-performance' }); }
  catch { document.body.dataset.etat = 'panne'; return; }
  let post = null; try { post = creerDeveloppement(rendu); } catch { } if (post) $('scene').classList.add('post');
  let dpr = Math.min(devicePixelRatio || 1, qualite.dpr);
  rendu.toneMapping = T.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.02;
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFShadowMap;
  const HAUT = new T.Vector3(0, 1, 0), tmpQ = new T.Quaternion(), scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .12, 7000);
  const decor = Decor.construire(scene, qualite);
  const pm = new T.PMREMGenerator(rendu), reflets = pm.fromEquirectangular(decor.cielTex).texture; pm.dispose();
  Acteurs.reflets(reflets); const engin = creerVehicule(FICHE_GRIFFON, reflets); scene.add(engin.racine);

  /* ---------- Véhicule : position et assiette suivent le terrain ---------- */
  let mission = borne(+souvenir.lire('mission') || 0, 0, MISSIONS.length - 1), M = MISSIONS[mission], avance = 0, allure = 0, capV = 0, chute = 0;
  const P = new T.Vector3(), OEIL = new T.Vector3(), qV = new T.Quaternion(), qY = new T.Quaternion(), pV = new T.Vector3(), nV = new T.Vector3();
  function lieu(z, v) { return v.set(Decor[M.trajet](z), 0, z); }
  function poserVehicule(dt) {
    const z = avance; lieu(z, P); lieu(z + 1.5 * M.sens, pV).sub(P); capV = Math.atan2(pV.x, pV.z); const fx = Math.sin(capV), fz = Math.cos(capV), h = (a, l) => Decor.hauteur(P.x + fx * a + fz * l, P.z + fz * a - fx * l);
    const av = (h(2.4, 1) + h(2.4, -1)) / 2, ar = (h(-2.2, 1) + h(-2.2, -1)) / 2, g = (h(2, 1.2) + h(-2, 1.2)) / 2, d = (h(2, -1.2) + h(-2, -1.2)) / 2;
    P.y = (av + ar) / 2; nV.set(0, 1, 0).addScaledVector(pV.set(fx, 0, fz), -(av - ar) / 4.6).addScaledVector(pV.set(fz, 0, -fx), -(g - d) / 2.4).normalize();
    qY.setFromUnitVectors(HAUT, nV).multiply(tmpQ.setFromAxisAngle(HAUT, capV)); dt ? qV.slerp(qY, Math.min(1, dt * 7)) : qV.copy(qY); decor.ombrer(etat === 'jeu' ? 74 : 0, secteur()); engin.racine.position.copy(P); engin.racine.quaternion.copy(qV); chute = Math.asin(borne(nV.x * fz - nV.z * fx, -.5, .5)); decor.suivre(P); OEIL.set(P.x, P.y + 4.1, P.z);
  }
  function choisir(i) { mission = i; M = MISSIONS[i]; souvenir.ecrire('mission', i); avance = M.depart; allure = 0; eclairer('jour', true); poserVehicule(0); }
  /* ---------- Vues : jour, IR (chaleur), IL (lumière amplifiée) ---------- */
  let vision = 'jour';
  function eclairer(v, vitrine) {
    vision = v; const l = M.lumiere, ir = v === 'IR'; decor.ambiance(vitrine ? { brume: 'vitrine', nuit: 'soir' }[l] || l : v === 'jour' ? l : v === 'IL' && l === 'brume' ? 'brume' : v);
    Acteurs.chaleur(ir); engin.chaleur(ir); Acteurs.nuit(l === 'nuit' && v !== 'IR' && !vitrine); if (!ir) engin.nuit(l === 'nuit' && v === 'jour' && !vitrine); $('scene').dataset.vision = v; $('scene').dataset.eblouie = v === 'IL' && (l === 'jour' || l === 'dore'); $('scene').dataset.lumiere = l; document.querySelectorAll('#vues [data-v]').forEach((b, i) => { b.setAttribute('aria-pressed', b.dataset.v === v); });
  }
  function voir(v) { if (etat !== 'jeu' || enPause || v === vision) return; eclairer(v); Son.bascule(); flash($('verre'), 'saut'); }

  { /* grain de l'image en IL et en IR */ const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); $('grain').style.backgroundImage = `url(${c.toDataURL()})`; }
  /* ---------- Son : tout est synthétisé, aucun fichier ---------- */
  const Son = (() => {
    let ac, sortie, souffle, muet = souvenir.lire('muet') === '1';
    function ouvrir() {
      if (ac) { if (ac.state !== 'running') ac.resume().catch(() => { }); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); sortie = ac.createGain(); sortie.gain.value = muet ? 0 : .5; const lim = ac.createDynamicsCompressor(); sortie.connect(lim); lim.connect(ac.destination);
      souffle = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate); const d = souffle.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    function note(f, t, v, type = 'sine', f2, retard = 0) {
      if (!ac || muet) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + retard;
      o.type = type; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + t);
      g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g); g.connect(sortie); o.start(n); o.stop(n + t);
    }
    function bruit(t, v, freq) {
      if (!ac || muet) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), n = ac.currentTime;
      s.buffer = souffle; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, n); f.frequency.exponentialRampToValueAtTime(180, n + t);
      g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); s.connect(f); f.connect(g); g.connect(sortie); s.start(n); s.stop(n + t);
    }
    /* Fond sonore de la cabine : moteur, roulement, ventilation. */
    let fond = null; function ambiance(v) {
      if (!ac) return; if (!v) { if (fond) { fond.g.gain.linearRampToValueAtTime(.0001, ac.currentTime + .4); const f = fond; setTimeout(() => f.s.forEach(o => { try { o.stop(); } catch { } }), 600); fond = null; } return; } if (fond) return;
      const g = ac.createGain(), s = []; g.gain.value = .0001; g.gain.linearRampToValueAtTime(.34, ac.currentTime + 1.2); g.connect(sortie); const b = ac.createBufferSource(), f = ac.createBiquadFilter(), gb = ac.createGain(); b.buffer = souffle; b.loop = true; f.type = 'lowpass'; f.frequency.value = 210; gb.gain.value = .5; b.connect(f); f.connect(gb); gb.connect(g); b.start(); s.push(b);
      const o = ac.createOscillator(), fo = ac.createBiquadFilter(), go = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 38; fo.type = 'lowpass'; fo.frequency.value = 170; go.gain.value = .3; o.connect(fo); fo.connect(go); go.connect(g); o.start(); s.push(o); const l = ac.createOscillator(), gl = ac.createGain(); l.frequency.value = 6.2; gl.gain.value = .06; l.connect(gl); gl.connect(go.gain); l.start(); s.push(l); fond = { g, s, o, f };
    }
    function regime(v) { if (fond) { fond.o.frequency.setTargetAtTime(36 + v * 6, ac.currentTime, .4); fond.f.frequency.setTargetAtTime(190 + v * 70, ac.currentTime, .4); } }
    return {
      ambiance, regime, ouvrir, get muet() { return muet; }, basculer() { muet = !muet; souvenir.ecrire('muet', muet ? '1' : '0'); if (sortie) sortie.gain.value = muet ? 0 : .5; },
      tir() { bruit(.2, .55, 1900); note(130, .15, .5, 'triangle', 42); },
      tirLoin(v) { bruit(.13, .16 * v, 1100); note(170, .08, .1 * v, 'triangle', 70); }, impact() { bruit(.35, .7, 900); note(420, .3, .22, 'square', 90); note(70, .4, .5, 'sine', 32); },
      grondement() { bruit(.4, .22, 260); note(46, 1.1, .3, 'sine', 26); }, neutralise() { bruit(.32, .45, 1300); note(95, .35, .4, 'triangle', 34); }, radio() { bruit(.07, .1, 5000); note(1450, .05, .07, 'square'); note(1100, .05, .06, 'square', 0, .06); },
      touche(m) { const b = 523 * Math.pow(2, (m - 1) * 2 / 12); note(b, .22, .28, 'triangle'); note(b * 1.5, .32, .24, 'sine', 0, .06); },
      alerte() { note(330, .22, .3, 'square', 220); note(330, .3, .3, 'square', 200, .24); },
      rate() { note(150, .2, .22, 'square', 80); }, tic() { note(880, .06, .14, 'square'); },
      moteur() { bruit(.4, .16, 500); note(60, 1.9, .3, 'sawtooth', 120); note(330, .12, .14, 'sine', 660, 1.7); },
      bascule() { note(1900, .04, .16, 'square'); bruit(.08, .12, 4000); },
      depart() { note(660, .12, .22, 'square'); note(990, .3, .22, 'square', 0, .12); }, fin() { [784, 659, 523, 1046].forEach((f, i) => note(f, .4, .24, 'triangle', 0, i * .14)); }
    };
  })();

  /* ---------- État ---------- */
  let etat = 'accueil', enPause = false, temps = REGLES.duree, score = 0, serie = 0, meilleureSerie = 0, touches = 0, tirs = 0, recharge = 0, attente = 0, alliesTouches = 0, echec = false, blindage = 100;
  let cap = 0, site = 0, zoomOn = false, zoom = 1, secoue = 0, choc = 0, dernierTic = 0;
  const orbite = { cap: .62, site: .2, dist: 9.6, v: 0, repos: 9 };
  const mult = () => Math.min(REGLES.multMax, 1 + Math.floor(serie / REGLES.serieParPalier));
  const changer = e => { etat = e; document.body.dataset.etat = enPause ? 'pause' : e; engin.racine.visible = e === 'accueil' || e === 'transition'; if (e !== 'jeu') Son.ambiance(false); orienter(); };
  /* Le jeu se joue en paysage. Si le téléphone est tenu droit, ou si sa rotation est
     verrouillée, toute l'image pivote : il suffit de tourner l'appareil. */
  let pivot = false; function orienter() { pivot = tactile && etat !== 'accueil' && innerHeight > innerWidth; document.body.classList.toggle('tourne', pivot); }
  const local = (x, y) => pivot ? [y, -x] : [x, y];

  /* ---------- Cibles ---------- */
  const cibles = [], ORANGE = '#ff5a14';
  for (let i = 0; i < REGLES.cibles; i++) { const r = Acteurs.robot(); r.g.visible = false; scene.add(r.g); const pt = document.createElement('i'); $('radar').append(pt); cibles.push({ ...r, pt, actif: false, eteint: 0, base: new T.Vector3(), pos: new T.Vector3(), lat: new T.Vector3(), type: Acteurs.TYPES[0], k: 0, R: 1, amp: 0, w: 0, ph: 0, age: 0, cap: 0, haut: 0, e: 1 }); }
  const allies = []; for (let i = 0; i < 8; i++) { const a = Acteurs.pieton(i); allies.push({ ...a, pied: true, h: 1.05, v: 1.5 }); } for (let i = 0; i < 3; i++) allies.push({ g: engin.allie(), pied: false, h: 1.6, v: 4.5 });
  allies.forEach(a => { Object.assign(a, { actif: false, pos: new T.Vector3(), dx: 0, dz: 1, t: 0, stop: 0 }); a.g.visible = false; scene.add(a.g); });
  const ecart = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  const essai = new T.Vector3(), futur = new T.Vector3(), secteur = () => capV + M.secteur * rad;
  /* Visible maintenant, et encore quand le véhicule aura avancé. */
  function visible(x, y, z, R) { if (!Decor.degage(OEIL, x, y, z, R, M.vitesse === 0)) return false; if (!M.vitesse) return true; lieu(avance + M.sens * M.vitesse * 5, futur); futur.y = Decor.hauteur(futur.x, futur.z) + 4.1; return Decor.degage(futur, x, y, z, R, false); }
  function tirage() { let v = Math.random(), k = 0; for (; k < 3; k++) { v -= M.types[k]; if (v < 0) break; } while (!M.types[k]) k--; return k; }
  function placer(c, large) {
    for (let n = 0; n < 60; n++) {
      const k = tirage(), t = Acteurs.TYPES[k], centre = large ? secteur() : cap, a = centre + (Math.random() * 2 - 1) * (large || 22) * rad, d = M.distance[0] + Math.random() * (M.distance[1] - M.distance[0]); if (Math.abs(ecart(a, secteur())) > M.ouverture * rad) continue;
      const x = OEIL.x + Math.sin(a) * d, z = OEIL.z + Math.cos(a) * d, e = 1 + d * .006, R = t.r * e, haut = k === 2 ? 5 + Math.random() * 9 : .9 * e, amp = 7 + Math.random() * 9, b = a + (Math.random() - .5) * .9, lx = Math.cos(b), lz = -Math.sin(b);
      if (cibles.some(o => o !== c && o.actif && Math.abs(ecart(o.cap, a)) < 6 * rad)) continue;
      let ok = true; for (let j = -1; j <= 1 && ok; j++) { const px = x + lx * amp * j, pz = z + lz * amp * j; ok = visible(px, Decor.hauteur(px, pz) + haut, pz, k === 2 ? R * .6 : .15); } if (!ok) continue;
      Object.assign(c, { actif: true, eteint: 0, k, type: t, R, amp, e, haut, w: t.vit / amp, ph: Math.random() * 6.28, age: 0 }); c.base.set(x, 0, z); c.lat.set(lx, 0, lz); c.formes.forEach((f, i) => { f.visible = i === k; }); c.feu.color.set(ORANGE).multiplyScalar(4); c.g.visible = true; bougerCible(c, 0); return true;
    } return false;
  }
  function bougerCible(c, dt) {
    if (c.eteint > 0) { c.eteint -= dt; if (c.k === 2) c.g.position.y = Math.max(Decor.hauteur(c.pos.x, c.pos.z) + .3, c.g.position.y - 5 * dt); if (c.eteint < .3) c.g.scale.setScalar(c.e * Math.max(.01, c.eteint / .3)); if (c.eteint <= 0) cacher(c); return; }
    c.age += dt; const p = c.age * c.w + c.ph, u = c.k === 1 ? p + Math.sin(p * 1.7) * .6 : c.k === 2 ? p + Math.sin(p * 2) * .5 : p, s = Math.sin(u), v = Math.cos(u);
    c.pos.copy(c.base).addScaledVector(c.lat, s * c.amp); const sol = Decor.hauteur(c.pos.x, c.pos.z); c.pos.y = sol + c.haut; c.g.position.set(c.pos.x, c.k === 2 ? c.pos.y : sol, c.pos.z);
    c.g.rotation.y += ecart(Math.atan2(c.lat.x * v, c.lat.z * v), c.g.rotation.y) * (dt ? Math.min(1, dt * 7) : 1); if (c.k === 2) c.helices.forEach(h => { h.rotation.y += dt * 40; });
    c.cap = Math.atan2(c.pos.x - OEIL.x, c.pos.z - OEIL.z); const vie = c.type.vie, q = Math.min(1, c.age * 4, vie ? (vie - c.age) * 3 : 1); if (vie && c.age > vie) { cacher(c); return; } c.g.scale.setScalar(c.e * Math.max(.01, q));
  }
  const cacher = c => { c.vise = 0; c.alerte.visible = false; c.actif = false; c.g.visible = false; };
  let ronde = 0;
  /* Montée en intensité : approche, contact, assaut, puis percée finale. */
  const TEMPS = [[0, 3, 1.7], [.14, 4, 1.15], [.42, 5, 1], [.7, 6, .72]], stade = () => { const t = 1 - temps / REGLES.duree; let k = 0; TEMPS.forEach((e, i) => { if (t >= e[0]) k = i; }); return k; }; let dernierStade = 0;
  function gererCibles(dt) {
    const st = stade(), maxi = TEMPS[st][1]; if (st !== dernierStade) { dernierStade = st; radio(['', 'Contact ! Robots adverses devant nous !', 'Ils poussent. Tenez le secteur, on continue.', M.vitesse ? 'Dernière ligne droite ! On force le passage !' : 'Dernier assaut ! Tenez encore un peu !'][st], 1); Son.grondement(); }
    let pres = 0; for (const c of cibles) if (c.actif) { bougerCible(c, dt); if (c.actif && !c.eteint && Math.abs(ecart(c.cap, cap)) < 24 * rad) pres++; }
    ronde -= dt; if (ronde <= 0) { ronde = .5; for (const c of cibles) if (c.actif && !c.eteint && c.age > 1.5 && (Math.abs(ecart(c.cap, secteur())) > (M.ouverture + 22) * rad || !Decor.degage(OEIL, c.pos.x, c.pos.y, c.pos.z, .1, M.vitesse === 0))) cacher(c); }
    if (pres < 2 && cibles.every(c => c.actif)) { const l = cibles.filter(c => c.age > 4 && !c.eteint).sort((a, b) => Math.abs(ecart(b.cap, cap)) - Math.abs(ecart(a.cap, cap)))[0]; if (l && Math.abs(ecart(l.cap, cap)) > 35 * rad) cacher(l); }
    let nb = cibles.filter(c => c.actif).length;
    for (const c of cibles) if (!c.actif && nb < maxi) { c.repos = (c.repos || 0) - dt; if (c.repos <= 0) { if (placer(c, pres < 2 ? 0 : M.ouverture)) { pres++; nb++; } c.repos = .35; } }
  }
  /* Les alliés avancent avec le Griffon. Les groupes à pied progressent par bonds :
     l'un court pendant que l'autre s'accroupit et couvre. */
  let phase = -1;
  const groupe = i => i < 8 ? Math.floor(i / 4) : 2, bouge = i => groupe(i) > 1 || (M.pietons > 4 ? phase % 2 === groupe(i) : phase % 3 !== 2);
  function placerAllie(a, i) {
    const chef = a.pied && i % 4 ? allies[i - 1] : null, cap0 = capV + (Math.random() - .5) * .35;
    if (chef && chef.actif && chef.t < 2.5) { a.dx = chef.dx; a.dz = chef.dz; a.pos.copy(chef.pos); a.pos.x += -a.dx * 3.4 + a.dz * (i % 2 ? 2.2 : -2.2); a.pos.z += -a.dz * 3.4 - a.dx * (i % 2 ? 2.2 : -2.2); Object.assign(a, { actif: true, t: 0, stop: 0, couche: 0 }); a.g.visible = true; return; }
    for (let n = 0; n < 16; n++) {
      const ang = secteur() + (Math.random() * 2 - 1) * M.ouverture * .75 * rad, d = M.distance[0] * (a.pied ? .6 : .95) + Math.random() * (M.distance[1] - M.distance[0]) * .6, x = OEIL.x + Math.sin(ang) * d, z = OEIL.z + Math.cos(ang) * d; if (!visible(x, Decor.hauteur(x, z) + (a.pied ? 1.3 : 2.2), z, .15)) continue;
      if (allies.some(o => o !== a && o.actif && !o.pied && Math.hypot(o.pos.x - x, o.pos.z - z) < 11)) continue;
      a.dx = Math.sin(cap0); a.dz = Math.cos(cap0); a.pos.set(x, 0, z); Object.assign(a, { actif: true, t: 0, stop: 0, couche: 0 }); a.g.visible = true; return;
    }
  }
  function gererAllies(dt) {
    const p = Math.floor((REGLES.duree - temps) / 5.5); if (p !== phase) { phase = p; if (p > 0 && M.pietons > 4) radio(`Groupe ${p % 2 + 1}, en avant ! Groupe ${2 - p % 2}, en appui !`, 1); }
    allies.forEach((a, i) => {
      if (!(a.pied ? i < M.pietons : i - 8 < M.griffons)) { a.actif = a.g.visible = false; return; } if (!a.actif) { a.repos = (a.repos || 0) - dt; if (a.repos > 0) return; placerAllie(a, i); a.repos = .3 + i * .03; if (!a.actif) return; }
      a.t += dt; a.stop = Math.max(0, a.stop - dt); a.couche = Math.max(0, a.couche - dt); const va = bouge(i) && !a.stop && !a.couche; a.elan = (a.elan || 0) + ((va ? 1 : 0) - (a.elan || 0)) * Math.min(1, dt * 5);
      const v = (a.pied ? 3.3 : Math.max(allure, 2.4)) * a.elan; a.pos.x += a.dx * v * dt; a.pos.z += a.dz * v * dt; a.pos.y = Decor.hauteur(a.pos.x, a.pos.z); a.g.position.copy(a.pos); a.h = a.pied ? (a.couche ? .5 : .7 + .35 * a.elan) : 1.6;
      if (a.pied) {
        /* Course penchée, position accroupie en appui, ou au sol quand le groupe est pris à partie. */
        const w = Math.sin(a.t * 9.5 + i) * a.elan, bas = 1 - a.elan, G = (k, h, g) => { a.j[k].rotation.x = h; a.k[k].rotation.x = g; };
        a.g.rotation.set(0, a.stop || a.elan > .5 ? Math.atan2(a.dx, a.dz) : secteur(), 0, 'YXZ');
        if (a.couche) { a.g.rotation.x = 1.42; a.g.position.y += .16; a.haut.rotation.x = -.32; a.haut.position.set(0, 0, 0); G(0, .12, .1); G(1, -.1, .25); }
        else { a.g.position.y += (Math.abs(w) * .05 - .09) * a.elan - .4 * bas; a.haut.rotation.x = .3 * a.elan + .1 * bas; a.haut.position.z = -.24 * a.elan; G(0, -w * .85 - .15 * a.elan - 1.5 * bas, Math.max(.15, w * 1.25 + .35) * a.elan + 1.55 * bas); G(1, w * .85 - .15 * a.elan - .15 * bas, Math.max(.15, -w * 1.25 + .35) * a.elan + 1.75 * bas); }
      } else { const e = 2.4; a.g.rotation.set(-Math.atan2(Decor.hauteur(a.pos.x + a.dx * e, a.pos.z + a.dz * e) - Decor.hauteur(a.pos.x - a.dx * e, a.pos.z - a.dz * e), 2 * e), Math.atan2(a.dx, a.dz), 0, 'YXZ'); a.g.userData.tourelle.rotation.y += ecart(secteur() - a.g.rotation.y, a.g.userData.tourelle.rotation.y) * Math.min(1, dt); }
      if (!a.pied && a.elan > .5 && (a.pous = (a.pous || 0) - dt) < 0) { a.pous = .28; essai.set(a.pos.x - a.dx * 3 + alea(.8), a.pos.y + .4, a.pos.z - a.dz * 3 + alea(.8)); fumee(essai, 1.1, 4.4, 1.5, '#a99877', .8, .34); }
      if ((a.pied ? a.elan < .3 && !a.couche && !a.stop : true) && Math.random() < dt * (a.pied ? .45 : .3)) tirAllie(a);
      const dist = Math.hypot(a.pos.x - P.x, a.pos.z - P.z), c = Math.atan2(a.pos.x - P.x, a.pos.z - P.z), hors = Math.abs(ecart(c, secteur())) > (M.ouverture + 12) * rad, vu = Math.abs(ecart(c, cap)) < 35 * rad; if (a.t > 3 && (dist < 9 || dist > M.distance[1] + 70 || hors && !vu)) { a.actif = false; a.g.visible = false; }
    });
  }

  /* ---------- Fumées : épaves, impacts, colonnes à l'horizon ---------- */
  const imgFumee = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, d = Math.random() * 34, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, q = 12 + Math.random() * 18, h = g.createRadialGradient(x, y, 0, x, y, q); h.addColorStop(0, 'rgba(255,255,255,.3)'); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.fillRect(0, 0, 128, 128); } return new T.CanvasTexture(c); })();
  const bouffees = Array.from({ length: 64 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: imgFumee, transparent: true, depthWrite: false })); m.visible = false; scene.add(m); return { m, t: 0, d: 1, a: 1, b: 2, vy: 1, o: .5 }; }); let iF = 0;
  function fumee(p, a, b, d, couleur, vy = 1, o = .55) { const f = bouffees[iF++ % bouffees.length]; f.m.position.copy(p); Array.isArray(couleur) ? f.m.material.color.setRGB(...couleur) : f.m.material.color.set(couleur); f.m.material.rotation = Math.random() * 6; Object.assign(f, { t: d, d, a, b, vy, o }); f.m.visible = true; }
  const colonnes = [[430, 430], [-360, 330], [330, 820], [-470, -230], [760, 90], [60, -420]].flatMap(([x, z], k) => Array.from({ length: 6 }, (_, i) => { const m = new T.Sprite(new T.SpriteMaterial({ map: imgFumee, transparent: true, depthWrite: false, color: k % 2 ? '#4a463f' : '#5b574f' })); scene.add(m); return { m, x, z, y: Decor.hauteur(x, z), k: i / 6, l: 1 + (k % 3) * .3 }; }));
  const epaves = Array.from({ length: 5 }, () => { const r = Acteurs.robot(); r.feu.color.set('#1b1613'); r.g.visible = false; scene.add(r.g); return { ...r, t: 0, prochain: 0, sol: 0, vy: 0 }; }); let iP = 0;
  function epave(c) { const e = epaves[iP++ % epaves.length]; e.formes.forEach((f, i) => { f.visible = i === c.k; }); e.g.position.copy(c.g.position); e.g.rotation.copy(c.g.rotation); e.g.rotation.z = (Math.random() - .5) * .35; e.g.scale.copy(c.g.scale); e.sol = Decor.hauteur(c.pos.x, c.pos.z) + (c.k === 2 ? .3 : 0); e.vy = 0; e.t = 14; e.prochain = 0; e.g.visible = true; }
  /* Explosion : éclair, boule de feu qui roule sur elle-même, étincelles, fumée noire, poussière au sol. */
  function explosion(p, R) {
    fumee(p, R * 2.2, R * 5, .13, [9, 6.5, 3.4], 0, 1); const q = new T.Vector3();
    for (let i = 0; i < 5; i++) { q.set(p.x + alea(R * .8), p.y + alea(R * .5), p.z + alea(R * .8)); fumee(q, R * .8, R * 2.6, .34 + Math.random() * .3, i % 2 ? [3.6, 1.35, .3] : [2.4, .7, .14], 2.6, .95); }
    for (let i = 0; i < 4; i++) { q.set(p.x + alea(R), p.y + .4 + i * .5, p.z + alea(R)); fumee(q, R * 1.2, R * 4.6, 1.7 + Math.random() * 1.5, i % 2 ? '#2b2823' : '#423d35', 2.8, .78); }
    if (p.y - Decor.hauteur(p.x, p.z) < 3) for (let i = 0; i < 3; i++) { q.set(p.x + alea(R * 2), Decor.hauteur(p.x, p.z) + .3, p.z + alea(R * 2)); fumee(q, R, R * 4.2, 1.4, '#a8977a', .7, .5); }
    gerbe(p, 20, 11, .42, [[7, 3, .8], [5, 4, 2], '#3a372f']); if (!calme) secoue = Math.max(secoue, .008);
  }
  let loin = 4;
  function animerFumees(dt) {
    for (const f of bouffees) if (f.t > 0) { f.t -= dt; const k = 1 - f.t / f.d; f.m.position.y += f.vy * dt; f.m.position.x += f.vy * .25 * dt; f.m.scale.setScalar(f.a + (f.b - f.a) * Math.sqrt(k)); f.m.material.opacity = f.o * (1 - k) * Math.min(1, k * 12 + .3); f.m.visible = f.t > 0; }
    for (const c of colonnes) { c.k = (c.k + dt * .045) % 1; c.m.position.set(c.x + c.k * c.k * 46, c.y + c.k * 95 * c.l, c.z); c.m.scale.setScalar((14 + c.k * 58) * c.l); c.m.material.opacity = .6 * Math.min(1, c.k * 6) * (1 - c.k); }
    for (const e of epaves) if (e.t > 0) { e.t -= dt; if (e.g.position.y > e.sol) { e.vy -= 9 * dt; e.g.position.y = Math.max(e.sol, e.g.position.y + e.vy * dt); } e.prochain -= dt; if (e.prochain <= 0 && e.t > 3) { e.prochain = .5; essai.copy(e.g.position).y += 1; fumee(essai, 1, 5, 2.6, '#35322d', 2.4, .6); } if (e.t <= 0) e.g.visible = false; }
  }

  /* ---------- Feu adverse et appui allié ---------- */
  const traits = Array.from({ length: 18 }, () => { const m = new T.Mesh(new T.BoxGeometry(.09, .09, 5), new T.MeshBasicMaterial({ color: '#fff', transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); m.visible = false; scene.add(m); return { m, a: new T.Vector3(), b: new T.Vector3(), t: 0, d: 1, fin: null }; }); let iT = 0, tourTir = 3;
  function tracante(a, b, couleur, fin) { const o = traits[iT++ % traits.length]; o.a.copy(a); o.b.copy(b); o.t = 0; o.d = Math.max(.12, a.distanceTo(b) / 190); o.fin = fin; o.m.material.color.set(couleur).multiplyScalar(3.2); o.m.position.copy(a); o.m.lookAt(b); o.m.visible = true; }
  const pA = new T.Vector3(), pB = new T.Vector3(), alea = v => (Math.random() - .5) * 2 * v, poussiere = p => { p.y = Decor.hauteur(p.x, p.z) + .3; fumee(p, .8, 3.6, 1.1, '#b7a27a', 1.2, .7); };
  function tirAllie(a) {
    const l = cibles.filter(c => c.actif && !c.eteint); if (!l.length) return; const c = l[Math.floor(Math.random() * l.length)]; pA.copy(a.pos); pA.y += a.pied ? 1 : 3.4; pB.copy(c.pos).add(futur.set(alea(3), alea(1), alea(3))); tracante(pA, pB, '#ffe9b0', () => { if (c.k !== 2) poussiere(pB.set(c.pos.x + alea(4), 0, c.pos.z + alea(4))); }); Son.tirLoin(a.pied ? .5 : 1);
  }
  function feuAdverse(c) {
    pA.copy(c.pos); pA.y += .5; fumee(pA, .8, 2.6, .12, [8, 4.6, 1.6], 0, 1); Son.tirLoin(1);
    const proches = allies.filter(a => a.actif && !a.stop && Math.hypot(a.pos.x - c.pos.x, a.pos.z - c.pos.z) < 90), a = proches.length && Math.random() < .35 ? proches[Math.floor(Math.random() * proches.length)] : null;
    if (a) { pB.copy(a.pos).add(futur.set(alea(2), .6, alea(2))); for (const o of allies) if (o.actif && o.pied && a.pied && Math.hypot(o.pos.x - a.pos.x, o.pos.z - a.pos.z) < 9) o.couche = 2.6 + Math.random(); tracante(pA, pB, '#ff6a2a', () => poussiere(pB.set(a.pos.x + alea(3), 0, a.pos.z + alea(3)))); radio(a.pied ? 'On est pris à partie ! Appui demandé !' : 'Griffon allié sous le feu !', 0); return; }
    const juste = Math.random() < .5; pB.copy(OEIL); pB.x += alea(juste ? .8 : 5); pB.z += alea(juste ? .8 : 5); pB.y += juste ? -.6 : Math.random() < .5 ? 1.6 : -2.6;
    tracante(pA, pB, '#ff6a2a', () => { if (!juste) { const u = 9 + Math.random() * 9, k = cap + alea(.35); poussiere(pB.set(OEIL.x + Math.sin(k) * u, 0, OEIL.z + Math.cos(k) * u)); return; } blindage = Math.max(0, blindage - REGLES.degats); if (!calme) secoue = .035; choc = 1; Son.impact(); flash($('verre'), 'rouge'); pB.set(OEIL.x + Math.sin(cap) * 5, OEIL.y - 1.2, OEIL.z + Math.cos(cap) * 5); fumee(pB, 1, 5, 1.3, '#57524a', 1.5, .7); if (blindage <= 0) echec = 'blindage'; else if (blindage <= 40) radio('On encaisse ! Neutralisez ceux qui nous visent !', 1); });
  }
  function gererFeu(dt) {
    tourTir -= dt; if (tourTir <= 0) { const l = cibles.filter(c => c.actif && !c.eteint && c.age > 1.5 && !c.vise), v = l.filter(c => Math.abs(ecart(c.cap, cap)) < 28 * rad), q = v.length && Math.random() < .75 ? v : l; if (q.length) q[Math.floor(Math.random() * q.length)].vise = 1.15; tourTir = M.feu * TEMPS[stade()][2] * (.7 + Math.random() * .6); }
    /* Un robot qui s'apprête à tirer clignote : le neutraliser à temps évite le coup. */
    for (const c of cibles) if (c.vise > 0) { if (!c.actif || c.eteint) { c.vise = 0; continue; } c.vise -= dt; const on = Math.sin(c.vise * 34) > 0; c.alerte.visible = on; c.feu.color.set(on ? '#fff3d6' : '#c2380a').multiplyScalar(on ? 7 : 2); c.pt.classList.toggle('vise', on); if (c.vise <= 0) { c.vise = 0; c.alerte.visible = false; c.feu.color.set(ORANGE).multiplyScalar(4); c.pt.classList.remove('vise'); feuAdverse(c); } }
    loin -= dt; if (loin <= 0) { loin = 3 + Math.random() * 5; const k = colonnes[Math.floor(Math.random() * colonnes.length)]; pA.set(k.x + alea(60), k.y + 3, k.z + alea(60)); fumee(pA, 14, 32, .28, [6, 3.6, 1.6], 0, 1); fumee(pA, 10, 46, 5, '#4c473f', 5, .6); Son.grondement(); }
  }
  function animerTraits(dt) { for (const o of traits) if (o.m.visible) { o.t += dt; const k = o.t / o.d; if (k >= 1) { o.m.visible = false; o.fin?.(); } else o.m.position.lerpVectors(o.a, o.b, k); } }

  /* ---------- Radio de bord ---------- */
  let silence = 0; function radio(txt, prio) { if (silence > (prio ? 2.5 : 0)) return; silence = 5; $('radio').textContent = txt; flash($('radio'), 'go'); Son.radio(); }
  function nettoyer() { bouffees.forEach(f => { f.t = 0; f.m.visible = false; }); epaves.forEach(e => { e.t = 0; e.g.visible = false; }); traits.forEach(o => { o.m.visible = false; }); cibles.forEach(c => { c.vise = 0; c.pt.classList.remove('vise'); }); tourTir = 3.5; silence = 0; phase = -1; dernierStade = 0; blindage = 100; }

  /* ---------- Effets ---------- */
  const N = 90, eclats = new T.InstancedMesh(new T.TetrahedronGeometry(.2), new T.MeshBasicMaterial({ fog: false, toneMapped: false }), N), ecl = [], o3 = new T.Object3D(), coul = new T.Color();
  for (let i = 0; i < N; i++) { ecl.push({ p: new T.Vector3(), v: new T.Vector3(), t: 0, s: 1 }); o3.scale.setScalar(0); o3.updateMatrix(); eclats.setMatrixAt(i, o3.matrix); eclats.setColorAt(i, coul.set('#ff6a13')); }
  eclats.frustumCulled = false; scene.add(eclats); let iE = 0, effetsActifs = false;
  function gerbe(p, n, vit, taille, couleurs) {
    for (let i = 0; i < n; i++) { const e = ecl[iE]; e.p.copy(p); e.v.set(Math.random() - .5, Math.random() - .3, Math.random() - .5).normalize().multiplyScalar(vit * (.5 + Math.random())); e.t = .55 + Math.random() * .4; e.s = taille * (.6 + Math.random()); { const k = couleurs[i % couleurs.length]; eclats.setColorAt(iE, Array.isArray(k) ? coul.setRGB(...k) : coul.set(k)); } iE = (iE + 1) % N; }
    eclats.instanceColor.needsUpdate = true; effetsActifs = true;
  }
  const onde = new T.Mesh(new T.RingGeometry(.86, 1, 40), new T.MeshBasicMaterial({ color: '#ffe9c4', transparent: true, side: T.DoubleSide, fog: false, depthWrite: false })); onde.visible = false; scene.add(onde); let ondeT = 0, ondeR = 1;
  const trait = new T.Mesh(new T.BoxGeometry(.05, .05, 1).translate(0, 0, .5), new T.MeshBasicMaterial({ color: new T.Color('#ffe2a6').multiplyScalar(2.6), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); trait.visible = false; scene.add(trait); let traitT = 0;
  const eclair = new T.Mesh(new T.IcosahedronGeometry(.09, 0), new T.MeshBasicMaterial({ color: '#ffdf9c', transparent: true, blending: T.AdditiveBlending, depthWrite: false })); eclair.visible = false; engin.bouche.add(eclair);
  function animerEffets(dt) {
    if (effetsActifs) { let vivant = false; ecl.forEach((e, i) => { if (e.t > 0) { e.t -= dt; e.v.y -= 11 * dt; e.p.addScaledVector(e.v, dt); vivant = true; } o3.position.copy(e.p); o3.rotation.set(e.t * 9, e.t * 7, 0); o3.scale.setScalar(e.t > 0 ? e.s * Math.min(1, e.t * 3) : 0); o3.updateMatrix(); eclats.setMatrixAt(i, o3.matrix); }); eclats.instanceMatrix.needsUpdate = true; effetsActifs = vivant; }
    if (ondeT > 0) { ondeT -= dt; const k = 1 - ondeT / .35; onde.scale.setScalar(ondeR * (1 + k * 1.5)); onde.material.opacity = (1 - k) * .3; onde.visible = ondeT > 0; }
    if (traitT > 0) { traitT -= dt; trait.material.opacity = Math.max(0, traitT / .09); trait.visible = traitT > 0; eclair.visible = traitT > .045; }
    animerFumees(dt); animerTraits(dt); silence -= dt; engin.recul.position.z *= Math.exp(-16 * dt); secoue *= Math.exp(-14 * dt); choc = Math.max(0, choc - dt * 2.4);
  }

  /* ---------- Affichage tête haute ---------- */
  const vues = {}, ecrire = (id, v) => { if (vues[id] !== v) { vues[id] = v; $(id).textContent = v; } };
  const nombre = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f');
  function majTableau() {
    ecrire('score', nombre(score)); ecrire('mult', '×' + mult()); const ec = Math.floor(REGLES.duree - temps), reste = Math.max(0, Math.round((M.vitesse || 0) * temps / 5) * 5); ecrire('temps', M.vitesse ? `Objectif ${reste} m` : `Relève dans ${Math.floor(temps / 60)}:${String(Math.ceil(temps) % 60).padStart(2, '0')}`); ecrire('heure', `H+${String(Math.floor(ec / 60)).padStart(2, '0')}:${String(ec % 60).padStart(2, '0')}`); $('avancee').style.width = (1 - temps / REGLES.duree) * 100 + '%'; ecrire('neutr', String(touches));
    const plein = mult() === REGLES.multMax ? REGLES.serieParPalier : serie % REGLES.serieParPalier; if (vues.pal !== plein) { vues.pal = plein; [...$('paliers').children].forEach((e, i) => e.classList.toggle('on', i < plein)); }
    $('hud').classList.toggle('presse', etat === 'jeu' && temps <= 10);
  }
  const bulles = [...document.querySelectorAll('.bulle')]; let iB = 0;
  function bulle(p, txt) { essai.copy(p).project(cam); const b = bulles[iB++ % bulles.length]; b.textContent = txt; b.style.left = borne(essai.x * 50 + 50, 8, 92) + '%'; b.style.top = borne(50 - essai.y * 50 - 5, 16, 80) + '%'; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
  function flash(el, cl) { el.classList.remove(cl); void el.offsetWidth; el.classList.add(cl); }
  /* Cadran : l'avant du véhicule est en haut, tout le reste tourne autour. */
  function majRadar() {
    let gauche = 9, droite = 9; const demi = Math.atan(Math.tan(cam.fov * rad / 2) * cam.aspect), tour = a => -ecart(a, capV) / rad;
    for (const c of cibles) { c.pt.hidden = !c.actif || c.eteint > 0; if (c.pt.hidden) continue; c.pt.style.transform = `rotate(${tour(c.cap).toFixed(1)}deg) translateY(-29px)`; const e = -ecart(c.cap, cap); if (Math.abs(e) > demi) { if (e < 0) gauche = Math.min(gauche, -e); else droite = Math.min(droite, e); } else gauche = droite = 0; }
    const rien = gauche > 0 || droite > 0; $('fg').classList.toggle('on', rien && gauche <= droite); $('fd').classList.toggle('on', rien && droite < gauche);
    const t = tour(cap).toFixed(1), x = (Math.sin(demi) * 37).toFixed(1), y = (-Math.cos(demi) * 37).toFixed(1); $('champ').setAttribute('d', `M0 0L${-x} ${y}A37 37 0 0 1 ${x} ${y}z`); $('champ').setAttribute('transform', `rotate(${t})`); $('aiguille').setAttribute('transform', `rotate(${t})`); $('rose').setAttribute('transform', `rotate(${(capV / rad).toFixed(1)})`);
  }

  /* Indications de bord : cap, site, position de la tourelle, vibrations de la cabine. */
  function majPoste() {
    const deg = Math.round(((-cap / rad) % 360 + 360) % 360) % 360; ecrire('cap', 'Cap ' + String(deg).padStart(3, '0') + '°'); ecrire('site', 'Site ' + (site < 0 ? '−' : '+') + Math.abs(Math.round(site / rad)) + '°'); ecrire('vue3', { jour: 'Jour', IR: 'IR', IL: 'IL' }[vision] + (zoomOn ? ' ×3' : ' ×1'));
if (vues.bl !== blindage) { vues.bl = blindage; $('jauge').style.width = blindage + '%'; $('blindage').classList.toggle('bas', blindage <= 40); } if (no % 20 === 0) Son.regime(allure); ecrire('kmh', Math.round(allure * 3.6) + ' km/h'); if (vues.fautes !== alliesTouches) { vues.fautes = alliesTouches; [...document.querySelectorAll('#fautes i')].forEach((e, i) => e.classList.toggle('off', i < alliesTouches)); }
    if (!calme) { const a = allure * (M.trajet === 'piste' ? .5 : .17) + secoue * 500; $('cabine').style.transform = `translate(${(Math.sin(horloge * 31) * a).toFixed(1)}px,${(Math.sin(horloge * 23 + 1) * a).toFixed(1)}px) scale(1.02)`; }
  }

  /* ---------- Tir ---------- */
  const dir = new T.Vector3(), vers = new T.Vector3(), bou = new T.Vector3(), imp = new T.Vector3();
  function tirer() {
    if (etat !== 'jeu' || enPause || recharge > 0) return false;
    recharge = REGLES.cadence; tirs++; viser(); cam.updateMatrixWorld(); cam.getWorldDirection(dir);
    let mieux = null, dm = 1e9; for (const c of cibles) { if (!c.actif || c.eteint) continue; vers.copy(c.pos).sub(cam.position); const d = vers.dot(dir); if (d <= 0) continue; const e = Math.sqrt(Math.max(0, vers.lengthSq() - d * d)); if (e < c.R + d * .002 && d < dm) { dm = d; mieux = c; } }
    let ami = null; for (const a of allies) { if (!a.actif) continue; vers.copy(a.pos).sub(cam.position); vers.y += a.h; const d = vers.dot(dir); if (d <= 0 || d > dm) continue; vers.addScaledVector(dir, -d); const l = Math.hypot(vers.x, vers.z), v = Math.abs(vers.y); if (a.pied ? l < .5 && v < 1.15 : l < 3 && v < 1.7) { dm = d; ami = a; } }
    Son.tir(); engin.recul.position.z = -.08; if (!calme) secoue = .004; bou.set(.05, -.55, -.6).applyMatrix4(cam.matrixWorld);
    if (ami) {
      imp.copy(ami.pos).y += ami.h; ami.stop = 2; alliesTouches++; score = Math.max(0, score - REGLES.malus); serie = 0; flash($('boiteMult'), 'casse'); Son.alerte(); bulle(imp, 'Tir ami'); $('alerte').textContent = alliesTouches >= REGLES.alliesMax ? 'Tir ami : mission interrompue' : `Tir ami ! Encore ${REGLES.alliesMax - alliesTouches} et la mission s'arrête`; flash($('alerte'), 'go'); flash($('verre'), 'rouge');
      if (alliesTouches >= REGLES.alliesMax) echec = true;
    } else if (mieux) {
      imp.copy(mieux.pos); const m = mult(), g = mieux.type.points * m; score += g; serie++; touches++; meilleureSerie = Math.max(meilleureSerie, serie);
      epave(mieux); cacher(mieux); mieux.repos = .5; Son.neutralise(); explosion(imp, mieux.R); if (mieux.vise > 0) { mieux.vise = 0; radio('Bien vu, il allait tirer !', 0); } onde.position.copy(imp); onde.quaternion.copy(cam.quaternion); 
      bulle(imp, 'Neutralisé'); Son.touche(m); flash($('reticule'), 'ok'); if (mult() > m) flash($('boiteMult'), 'monte');
    } else {
      let d = 6; for (; d < 700; d += 1 + d * .02) { imp.copy(cam.position).addScaledVector(dir, d); if (imp.y < Decor.hauteur(imp.x, imp.z)) { gerbe(imp, 5, 2.5, .7, ['#cdb584', '#a8925f']); break; } }
      if (serie) { flash($('boiteMult'), 'casse'); Son.rate(); } serie = 0; flash($('reticule'), 'non');
    }
    trait.position.copy(bou); trait.lookAt(imp); trait.scale.set(1, 1, bou.distanceTo(imp)); traitT = .09; trait.visible = true; { const q = futur.set(.05, -.34, -1.3).applyMatrix4(cam.matrixWorld); fumee(q, .22, .6, .07, [5, 3.2, 1.4], 0, .8); } eclair.scale.setScalar(1 + Math.random()); eclair.rotation.z = Math.random() * 6; eclair.visible = true;
    majTableau(); return true;
  }

  /* ---------- Caméra ---------- */
  const fovBase = () => cam.aspect < 1 ? 62 : cam.aspect > 1.6 ? 35 : 44, fovDe = z => 2 * Math.atan(Math.tan(fovBase() * rad / 2) / z) / rad;
  function viser() {
    engin.tourelle.rotation.y = cap - capV; engin.arme.rotation.x = -site; engin.racine.updateMatrixWorld(true);
    engin.oeil.getWorldPosition(cam.position); cam.rotation.set(site, cap + Math.PI, 0, 'YXZ'); if (!calme && etat === 'jeu') cam.rotateZ(chute * .3);
  }
  const cibleOrb = new T.Vector3(0, 1.75, 0), dep = { p: new T.Vector3(), q: new T.Quaternion(), fov: 50 }, arr = { p: new T.Vector3(), q: new T.Quaternion() }, tmpM = new T.Matrix4(), regard = new T.Vector3(); let courbe, trans = 0;
  const DUREE_TRANS = calme ? .5 : 3;
  function camOrbite() {
    /* En hauteur (téléphone), le véhicule est remonté au-dessus du titre. */
    const portrait = cam.aspect < 1, d = orbite.dist * (portrait ? 1.8 : 1), c = Math.cos(orbite.site);
    const o = orbite.cap + capV; cam.position.set(P.x + Math.sin(o) * c * d, Math.max(Decor.hauteur(P.x + Math.sin(o) * c * d, P.z + Math.cos(o) * c * d) + .5, P.y + 1.75 + Math.sin(orbite.site) * d), P.z + Math.cos(o) * c * d); cam.lookAt(cibleOrb.set(P.x, P.y + 1.75, P.z));
    const w = vue.clientWidth, h = vue.clientHeight; if (portrait) cam.setViewOffset(w, h, 0, h * .1, w, h); else cam.setViewOffset(w, h, -w * .14, h * .02, w, h);
  }
  function lancerTransition() {
    changer('transition'); taille(); camOrbite(); cam.updateProjectionMatrix();
    dep.p.copy(cam.position); dep.q.copy(cam.quaternion); dep.fov = cam.fov; site = 2 * rad; cap = secteur(); dep.v = cam.view ? [cam.view.offsetX, cam.view.offsetY] : [0, 0]; viser(); arr.p.copy(cam.position); arr.q.copy(cam.quaternion);
    /* La caméra contourne le véhicule et entre par la rampe arrière. */
    const ar = new T.Vector3(-Math.sin(capV), 0, -Math.cos(capV)), a0 = Math.atan2(dep.p.x - P.x, dep.p.z - P.z), a1 = a0 + ecart(capV + Math.PI, a0), pt = (k, d, h) => { const a = a0 + (a1 - a0) * k; return new T.Vector3(P.x + Math.sin(a) * d, P.y + h, P.z + Math.cos(a) * d); };
    courbe = new T.CatmullRomCurve3([dep.p.clone(), pt(.4, 9, 3.4), pt(.8, 8.4, 2.6), P.clone().addScaledVector(ar, 6.6).setY(P.y + 2), P.clone().addScaledVector(ar, 3.9).setY(P.y + 1.8)], false, 'centripetal');
    cam.position.copy(dep.p); cam.quaternion.copy(dep.q); trans = 0;
  }
  function avancerTransition(dt) {
    trans = Math.min(1, trans + dt / DUREE_TRANS); const t = doux(trans); courbe.getPoint(t, cam.position);
    regard.set(P.x, P.y + 1.75, P.z); tmpM.lookAt(cam.position, regard, HAUT); tmpQ.setFromRotationMatrix(tmpM); cam.quaternion.copy(dep.q).slerp(tmpQ, doux(borne(t / .3, 0, 1))); $('noir').style.opacity = doux(borne((trans - .72) / .24, 0, 1));
    cam.fov = dep.fov + (fovBase() - dep.fov) * t; const w = vue.clientWidth, h = vue.clientHeight, r = 1 - doux(borne(t / .6, 0, 1)); cam.setViewOffset(w, h, dep.v[0] * r, dep.v[1] * r, w, h);
    if (trans >= 1) briefer();
  }
  /* Ordre de mission : carte tactique, consignes, puis départ. */
  function briefer() {
    changer('brief'); $('noir').style.opacity = 0; $('scene').dataset.lumiere = M.lumiere; Decor.plan($('plan'), M); $('opTitre').textContent = `Phase ${mission + 1} · ${M.nom}`; $('opInfos').textContent = `${M.heure} · ${M.meteo}`; $('opOrdre').innerHTML = ['Situation', 'Mission', 'Attention'].map((t, i) => `<div><dt>${t}</dt><dd>${M.ordre[i]}</dd></div>`).join(''); Son.radio(); $('partir').focus({ preventScroll: true });
  }
  function debuter() {
    cam.clearViewOffset(); temps = REGLES.duree; avance = M.depart; allure = 0; poserVehicule(0); alliesTouches = 0; echec = false; cap = secteur(); site = -3 * rad; score = serie = meilleureSerie = touches = tirs = 0; recharge = 1.2; zoomer(false); zoom = 1; dernierTic = 0; doigts.clear(); cibles.forEach(cacher); nettoyer(); allies.forEach(a => { a.actif = false; }); enPause = false; changer('jeu'); eclairer('jour'); $('noir').style.opacity = 0; attente = 1.5; $('annonce').textContent = M.conseil || 'Départ'; $('phase').textContent = `Phase ${mission + 1} · ${M.nom}`; Son.ambiance(true); manche.x = manche.y = 0; bougerManche(); taille(); viser(); cibles.forEach((c, i) => { placer(c, i < 2 ? 0 : M.ouverture); c.repos = 0; }); gererAllies(0); majTableau(); Son.depart(); setTimeout(() => { if (etat === 'jeu') radio(M.vitesse ? 'Ici chef de bord. Tourelle opérationnelle, on avance.' : 'Ici chef de bord. Tourelle opérationnelle, ouvrez l’œil.', 1); }, 1900); flash($('annonce'), 'go');
  }
  const cle = i => 'm' + i, lireM = i => { try { return JSON.parse(souvenir.lire(cle(i))) || {}; } catch { return {}; } };
  const dessinEtoiles = n => [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? 'pleine' : ''}"><path d="M12 6l10 8v5l-10-8-10 8v-5z"/></svg>`).join('');
  function finir() {
    let n = echec ? 0 : M.etoiles.filter(e => touches >= e).length; if (alliesTouches && n === 3) n = 2; const av = lireM(mission), nouveau = !echec && score > (av.score || 0); if (!echec) souvenir.ecrire(cle(mission), JSON.stringify({ score: Math.max(score, av.score || 0), etoiles: Math.max(n, av.etoiles || 0) }));
    zoomer(false); lacher(); changer('fin'); doigts.clear(); touchesClavier.clear(); echec ? Son.alerte() : Son.fin(); $('titreFin').textContent = echec === 'blindage' ? 'Griffon immobilisé' : echec ? 'Mission interrompue' : M.vitesse ? 'Objectif atteint' : 'Position tenue'; $('etoiles').innerHTML = dessinEtoiles(n); $('final').textContent = nombre(score);
    const lignes = [['Robots neutralisés', touches], ['Précision', (tirs ? Math.round(touches / tirs * 100) : 0) + ' %'], ['Blindage restant', blindage + ' %'], ['Tirs amis', alliesTouches], ['Série maximale', meilleureSerie]]; $('bilan').innerHTML = lignes.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    $('mention').textContent = echec === 'blindage' ? "L'équipage est sauf. Traitez d'abord les robots qui s'illuminent." : echec ? 'Trois tirs amis. Identifiez la silhouette avant de tirer.' : n < 3 ? (alliesTouches && touches >= M.etoiles[2] ? 'Niveau supérieur : le même résultat, sans tir ami.' : `Niveau supérieur : ${M.etoiles[n]} robots neutralisés.`) : nouveau ? 'Excellent. Votre meilleur résultat sur cette phase.' : 'Excellent. Phase maîtrisée.'; affMissions(); $('suivante').hidden = echec || mission === MISSIONS.length - 1;
    /* Court délai : un tir réflexe à la dernière seconde ne relance pas la partie. */
    for (const b of ['rejouer', 'suivante']) $(b).disabled = true; setTimeout(() => { for (const b of ['rejouer', 'suivante']) $(b).disabled = false; $('rejouer').focus({ preventScroll: true }); }, 600);
  }
  function affMissions() {
    $('missions').innerHTML = MISSIONS.map((m, i) => `<button data-i="${i}" aria-pressed="${i === mission}" aria-label="Phase ${i + 1}, ${m.nom}"><b>${i + 1}</b><span>${dessinEtoiles(lireM(i).etoiles || 0)}</span></button>`).join(''); $('nomMission').textContent = `${M.heure} · ${M.nom}`; $('texteMission').textContent = M.texte; const b = lireM(mission).score; $('record').textContent = b ? 'Meilleur score ' + nombre(b) : ''; $('prise').innerHTML = `<small>${OPERATION} · Phase ${mission + 1}</small>${M.nom}${tactile ? '<small>Tenez le téléphone en paysage</small>' : ''}`;
  }
  $('missions').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; choisir(+b.dataset.i); affMissions(); $('missions').children[mission].focus({ preventScroll: true }); });
  function pauser(v) { if (etat !== 'jeu' || v === enPause) return; enPause = v; lacher(); doigts.clear(); touchesClavier.clear(); document.body.dataset.etat = v ? 'pause' : 'jeu'; if (v) $('reprendre').focus({ preventScroll: true }); else { document.activeElement?.blur(); recharge = .2; } }
  function zoomer(v) { if (v !== zoomOn && etat === 'jeu') flash(vue, 'net'); zoomOn = v; $('zoom').setAttribute('aria-pressed', v); $('hud').classList.toggle('zoome', v); }
  function accueil() { zoomer(false); zoom = 1; enPause = false; $('noir').style.opacity = 0; eclairer('jour', true); cibles.forEach(cacher); nettoyer(); engin.arme.rotation.x = 0; orbite.cap = .62; orbite.repos = 9; avance = M.depart; allure = 0; poserVehicule(0); allies.forEach(a => { a.actif = a.g.visible = false; }); changer('accueil'); taille(); affMissions(); }

  /* ---------- Commandes ----------
     Chaque doigt est suivi séparément : un doigt vise pendant qu'un autre tire.
     Seule la vue déplace la visée ; les boutons ne déclenchent que leur action. */
  const doigts = new Map(), touchesClavier = new Set(); let pince = 0;
  vue.addEventListener('pointerdown', e => {
    if (e.button > 0) return; e.preventDefault(); document.activeElement?.blur?.(); try { vue.setPointerCapture(e.pointerId); } catch { }
    doigts.set(e.pointerId, { x: local(e.clientX, e.clientY)[0], y: local(e.clientX, e.clientY)[1], bouge: 0, t: performance.now(), type: e.pointerType }); orbite.repos = 0; orbite.v = 0; pince = 0;
  });
  vue.addEventListener('pointermove', e => {
    const d = doigts.get(e.pointerId); if (!d) return; const [lx, ly] = local(e.clientX, e.clientY), dx = lx - d.x, dy = ly - d.y; d.x = lx; d.y = ly; d.bouge += Math.abs(dx) + Math.abs(dy);
    if (etat === 'jeu' && !enPause) {
      if (d !== doigts.values().next().value) return;                       // un seul doigt vise
      const k = cam.fov * rad / vue.clientHeight * (d.type === 'mouse' ? 1.1 : 1.35 * SENS[sensibilite][1]); cap += dx * k; site = borne(site + dy * k, REGLES.bas, REGLES.haut);
    } else if (etat === 'accueil') {
      if (doigts.size === 2) { const [a, b] = [...doigts.values()], l = Math.hypot(a.x - b.x, a.y - b.y); if (pince) orbite.dist = borne(orbite.dist * pince / l, 6.5, 14); pince = l; return; }
      orbite.v = -dx * .006; orbite.cap += orbite.v; orbite.site = borne(orbite.site + dy * .005, .03, 1.15);
    }
  });
  const lever = e => { const d = doigts.get(e.pointerId); if (!d) return; doigts.delete(e.pointerId); pince = 0; if (e.type === 'pointerup' && d.type === 'mouse' && d.bouge < 6 && performance.now() - d.t < 350) tirer(); };
  vue.addEventListener('pointerup', lever); vue.addEventListener('pointercancel', lever);
  vue.addEventListener('wheel', e => { e.preventDefault(); if (etat === 'accueil') orbite.dist = borne(orbite.dist * (1 + e.deltaY * .001), 6.5, 14); else if (etat === 'jeu' && !enPause && Math.abs(e.deltaY) > 3) zoomer(e.deltaY < 0); }, { passive: false });
  /* Joystick : son centre se place là où le pouce se pose, et suit s'il déborde.
     La réponse se calcule sur la force du geste, pas axe par axe : une diagonale reste droite. */
  const manche = { id: null, x: 0, y: 0, cx: 0, cy: 0, plein: 0 }, socle = $('manche'), zoneM = $('zoneManche'), SENS = [['douce', .68], ['normale', 1], ['vive', 1.45]];
  let sensibilite = borne(souvenir.lire('sens') === null ? 1 : +souvenir.lire('sens') || 0, 0, 2);
  const rayon = () => borne(socle.offsetWidth * .46, 44, 78);
  function bougerManche() { $('tige').style.transform = `translate(${manche.x * 30}cqmin,${manche.y * 30}cqmin)`; }
  function lacher() { manche.id = null; manche.x = manche.y = manche.plein = 0; socle.style.transform = ''; socle.classList.remove('tenu'); bougerManche(); }
  function centrer() { const x = manche.cx - (socle.offsetLeft + socle.offsetWidth / 2), y = manche.cy - (socle.offsetTop + socle.offsetHeight / 2); socle.style.transform = `translate(${x}px,${y}px)`; }
  /* Position du doigt dans la zone, que l'image ait pivoté ou non. */
  function dansZone(e) { const b = zoneM.getBoundingClientRect(); return pivot ? [e.clientY - b.top, b.right - e.clientX] : [e.clientX - b.left, e.clientY - b.top]; }
  function pousser(e) {
    const R = rayon(), [px, py] = dansZone(e); let x = px - manche.cx, y = py - manche.cy; const l = Math.hypot(x, y);
    if (l > R) { const k = (l - R) / l; manche.cx += x * k; manche.cy += y * k; x -= x * k; y -= y * k; centrer(); } manche.x = x / R; manche.y = y / R; bougerManche();
  }
  zoneM.addEventListener('pointerdown', e => { if (manche.id !== null || e.button > 0) return; e.preventDefault(); Son.ouvrir(); manche.id = e.pointerId; try { zoneM.setPointerCapture(e.pointerId); } catch { } const R = socle.offsetWidth / 2, [x, y] = dansZone(e); manche.cx = borne(x, R * .7, zoneM.offsetWidth - R * .5); manche.cy = borne(y, R * .7, zoneM.offsetHeight - R * .55); socle.classList.add('tenu'); centrer(); pousser(e); });
  zoneM.addEventListener('pointermove', e => { if (e.pointerId === manche.id) pousser(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zoneM.addEventListener(n, e => { if (e.pointerId === manche.id) lacher(); });
  const vit = { x: 0, y: 0 }; let frein = 1;
  function piloter(dt) {
    const l = Math.min(1, Math.hypot(manche.x, manche.y)), m = Math.max(0, (l - .06) / .94), force = m * .4 + m * m * .6;
    /* Poussé à fond un instant, il accélère pour faire demi-tour. */
    manche.plein = l > .93 ? Math.min(1, manche.plein + dt * 1.6) : Math.max(0, manche.plein - dt * 5); const max = 50 * rad * SENS[sensibilite][1] * (1 + manche.plein * manche.plein * .8) / Math.pow(zoom, .92);
    /* La tourelle s'adoucit progressivement près de toute silhouette, robot ou allié : précis, sans rien révéler. */
    let but = 1; if (l > .06) { cam.getWorldDirection(dir); const w = .05 / Math.sqrt(zoom); for (const c of [...cibles, ...allies]) { if (!c.actif || c.eteint) continue; vers.copy(c.pos).sub(cam.position); vers.y += c.h || 0; const t = borne(vers.angleTo(dir) / w, 0, 1); but = Math.min(but, .58 + .42 * t * t); } }
    frein += (but - frein) * Math.min(1, dt * 9); const k = 1 - Math.exp(-dt * (l > .06 ? 15 : 30)), v = l > .06 ? force * max * frein / l : 0;
    vit.x += (manche.x * v - vit.x) * k; vit.y += ((inverse ? -manche.y : manche.y) * v * .66 - vit.y) * k; cap -= vit.x * dt; site = borne(site - vit.y * dt, REGLES.bas, REGLES.haut);
  }
  document.querySelectorAll('#vues [data-v]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Son.ouvrir(); voir(b.dataset.v); }));
  const bouton = (id, f) => $(id).addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); Son.ouvrir(); f(); });
  bouton('feu', () => { flash($('feu'), 'appui'); tirer(); }); bouton('zoom', () => { if (etat === 'jeu' && !enPause) zoomer(!zoomOn); }); bouton('pause', () => pauser(true)); bouton('sonT', () => { Son.basculer(); affSon(); });
  $('jouer').onclick = () => { if (etat !== 'accueil') return; Son.ouvrir(); Son.moteur(); document.activeElement?.blur(); if (tactile) try { document.documentElement.requestFullscreen?.()?.then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); } catch { } lancerTransition(); };
  $('reprendre').onclick = () => pauser(false); $('quitter').onclick = $('retour').onclick = accueil; $('rejouer').onclick = () => { Son.ouvrir(); document.activeElement?.blur(); debuter(); }; $('suivante').onclick = () => { Son.ouvrir(); choisir(mission + 1); affMissions(); document.activeElement?.blur(); briefer(); }; $('partir').onclick = () => { if (etat !== 'brief') return; Son.ouvrir(); document.activeElement?.blur(); debuter(); }; $('annuler').onclick = accueil; $('relancer').onclick = () => { document.activeElement?.blur(); debuter(); };
  /* Lien de retour vers la page d'accueil des jeux, quand le jeu est rangé dans la collection. */
  if (/\/griffon\/(index\.html)?$/.test(location.pathname)) { $('collection').hidden = false; const l = document.createElement('link'); l.rel = 'manifest'; l.href = '../manifest.webmanifest'; document.head.append(l); const i = document.createElement('link'); i.rel = 'apple-touch-icon'; i.href = '../images/icone-180.png'; document.head.append(i); }
  /* Sur iPhone, seul l'ajout à l'écran d'accueil donne le vrai plein écran. */
  if (/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && /^https?:/.test(location.protocol) && !$('collection').hidden) $('astuce').hidden = false;
  const affSon = () => { document.querySelectorAll('.son').forEach(b => { b.textContent = Son.muet ? 'Son coupé' : 'Son activé'; b.setAttribute('aria-pressed', !Son.muet); }); $('sonT').setAttribute('aria-pressed', !Son.muet); };
  /* Inversion haut-bas du joystick, comme un manche d'avion. */
  let inverse = souvenir.lire('inverse') === '1'; const affInv = () => document.querySelectorAll('.inv').forEach(b => { b.textContent = inverse ? 'Joystick inversé' : 'Joystick normal'; b.setAttribute('aria-pressed', inverse); });
  document.querySelectorAll('.inv').forEach(b => b.onclick = () => { inverse = !inverse; souvenir.ecrire('inverse', inverse ? '1' : '0'); affInv(); }); affInv();
  const affSens = () => document.querySelectorAll('.sens').forEach(b => { b.textContent = 'Sensibilité ' + SENS[sensibilite][0]; });
  document.querySelectorAll('.sens').forEach(b => b.onclick = () => { sensibilite = (sensibilite + 1) % 3; souvenir.ecrire('sens', sensibilite); affSens(); }); affSens();
  $('reglages').onclick = () => { $('panneau').hidden = false; $('fermer').focus({ preventScroll: true }); }; $('fermer').onclick = () => { $('panneau').hidden = true; $('reglages').focus({ preventScroll: true }); };
  document.querySelectorAll('.son').forEach(b => b.onclick = () => { Son.ouvrir(); Son.basculer(); affSon(); }); affSon();
  addEventListener('keydown', e => {
    if (etat !== 'jeu' || enPause) { if (enPause && (e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { e.preventDefault(); pauser(false); } return; }
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { Son.ouvrir(); tirer(); } } else if (e.repeat && !e.code.startsWith('Arrow')) return;
    else if (e.code === 'KeyZ' || e.key.toLowerCase() === 'z') zoomer(!zoomOn); else if ('123'.includes(e.key)) voir(['jour', 'IR', 'IL'][e.key - 1]); else if (e.code === 'KeyV') voir({ jour: 'IR', IR: 'IL', IL: 'jour' }[vision]); else if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); pauser(true); } else if (e.code.startsWith('Arrow')) { e.preventDefault(); touchesClavier.add(e.code); }
  });
  addEventListener('keyup', e => { touchesClavier.delete(e.code); if (e.code === 'Space' && etat === 'jeu' && !enPause) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauser(true); }); addEventListener('blur', () => { doigts.clear(); touchesClavier.clear(); });
  ['contextmenu', 'gesturestart', 'dblclick', 'selectstart'].forEach(n => document.addEventListener(n, e => e.preventDefault()));
  vue.addEventListener('webglcontextlost', e => { e.preventDefault(); pauser(true); document.body.dataset.etat = 'panne'; });

  /* ---------- Fluidité : les détails baissent seuls si l'appareil peine ---------- */
  let cumul = 0, images = 0, palier = 0, ips = 0;
  function surveiller(ms) {
    if (ms > 250) return; cumul += ms; images++; if (cumul < 1000) return; ips = images / cumul * 1000; cumul = images = 0;
    if (ips < 42 && palier < 5) { palier++; if (palier === 2 && post) { post.leger(); taille(); } else if (palier === 3) decor.herbe.count = Math.floor(decor.herbe.count / 2); else if (palier === 5) { decor.herbe.visible = false; post = null; $('scene').classList.remove('post'); } else { dpr = Math.max(.75, dpr * .8); taille(); } }
  }
  function taille() { orienter(); rendu.setPixelRatio(dpr); const w = vue.clientWidth || innerWidth, h = vue.clientHeight || innerHeight; rendu.setSize(w, h, false); if (post) post.taille(Math.round(w * dpr), Math.round(h * dpr)); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  addEventListener('resize', taille); taille(); cam.fov = 38; rendu.shadowMap.autoUpdate = false;

  /* ---------- Boucle ---------- */
  let horloge = 0, no = 0, appels = 0, triangles = 0;
  function pas(dt) {
    horloge += dt;
    if (etat === 'accueil') {
      cam.fov = 38; orbite.repos += dt; if (!doigts.size) { orbite.cap += orbite.v; orbite.v *= Math.exp(-4 * dt); if (orbite.repos > 3 && !calme) orbite.cap += dt * .13; }
      if (!calme) { const c = Math.sin(horloge * .35) * .55; engin.tourelle.rotation.y += ecart(c, engin.tourelle.rotation.y) * Math.min(1, dt * 1.5); engin.arme.rotation.x = -.06 - Math.sin(horloge * .5) * .06; } camOrbite();
    } else if (etat === 'transition') avancerTransition(dt);
    else if (etat === 'jeu' && !enPause) {
      const v = .8 / zoom * dt, K = touchesClavier; if (K.has('ArrowLeft')) cap += v; if (K.has('ArrowRight')) cap -= v; if (K.has('ArrowUp')) site = Math.min(REGLES.haut, site + v * .7); if (K.has('ArrowDown')) site = Math.max(REGLES.bas, site - v * .7);
      recharge -= dt; if (attente > 0) attente -= dt; else temps -= dt; piloter(dt); allure += ((M.vitesse || 0) - allure) * Math.min(1, dt * .8); const vieux = capV; avance = borne(avance + M.sens * allure * dt, 4, 476); if (allure > .01) { poserVehicule(dt); cap += ecart(capV, vieux); } gererCibles(dt); gererAllies(dt); if (attente <= 0) gererFeu(dt); zoom += ((zoomOn ? REGLES.zoom : 1) - zoom) * Math.min(1, dt * 14); cam.fov = fovDe(zoom); viser();
      if (secoue > .0003) { cam.rotateX(secoue * .8); cam.rotateZ((Math.random() - .5) * secoue); }
      animerEffets(dt); const s = Math.ceil(temps); if (s <= 10 && s !== dernierTic && s > 0) { dernierTic = s; Son.tic(); }
      if (temps <= 0 || echec) { temps = Math.max(0, temps); finir(); } majTableau(); majRadar(); majPoste();
    } else if (etat === 'fin') { animerEffets(dt); zoom += (1 - zoom) * Math.min(1, dt * 8); cam.fov = fovDe(zoom); viser(); }
    decor.animer(dt); cam.updateProjectionMatrix();
  }
  function dessiner() { if (no++ % (tactile ? 3 : 2) === 0) rendu.shadowMap.needsUpdate = true;
    if (post) { const u = post.u; u.mode.value = etat === 'jeu' || etat === 'fin' ? { jour: 0, IR: 1, IL: 2 }[vision] : 0; u.gain.value = vision === 'IL' && (M.lumiere === 'jour' || M.lumiere === 'dore') ? 3.2 : 2.7; u.temps.value = horloge % 60; u.choc.value = calme ? 0 : choc; [appels, triangles] = post.dessiner(scene, cam); } else { rendu.render(scene, cam); appels = rendu.info.render.calls; triangles = rendu.info.render.triangles; }
  }
  let avant = 0, manuel = false; function boucle(t) { if (manuel) return; const ms = t - avant; avant = t; if (!document.hidden && !enPause) surveiller(ms); pas(Math.min(.05, Math.max(0, ms / 1000))); dessiner(); requestAnimationFrame(boucle); }
  choisir(mission); affMissions(); majTableau(); changer('accueil'); taille(); requestAnimationFrame(t => { avant = t; boucle(t); });
  /* Accès pour les tests automatiques. */
  window.GriffonArcade = { get etat() { return { etat, enPause, temps, score, serie, mult: mult(), tirs, touches, cap, site, zoomOn, mission, alliesTouches, blindage, inverse, avance, vision, pivot, manche: [manche.x, manche.y], ips, palier, appels, triangles, sensibilite, post: !!post }; }, cibles, allies, cam, choisir, pas, dessiner, manuel(v) { manuel = v; }, viserVers(c) { vers.copy(c.pos).sub(cam.position); vers.y += c.h || 0; cap = Math.atan2(vers.x, vers.z); site = Math.atan2(vers.y, Math.hypot(vers.x, vers.z)); viser(); vers.copy(c.pos).sub(cam.position); vers.y += c.h || 0; cap = Math.atan2(vers.x, vers.z); site = Math.atan2(vers.y, Math.hypot(vers.x, vers.z)); viser(); } };
}
/* Le temps d'afficher l'écran de chargement. */
setTimeout(lancerJeu, 60);
