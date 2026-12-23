/* ===== JEU : observer, identifier, demander le bon moyen ===== */
function lancerJeu() {
  const T = THREE, $ = id => document.getElementById(id), rad = Math.PI / 180, borne = (v, a, b) => Math.min(b, Math.max(a, v)), doux = t => t * t * (3 - 2 * t), ecart = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const tactile = matchMedia('(pointer:coarse)').matches, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const souvenir = { lire(k) { try { return localStorage.getItem('appuifeu-' + k); } catch { return null; } }, ecrire(k, v) { try { localStorage.setItem('appuifeu-' + k, v); } catch { } } };
  /* Qualité d'image : « Belle » sur ordinateur, « Légère » sur téléphone, sauf choix contraire dans les réglages. */
  const belle = (souvenir.lire('image') || (tactile ? 'legere' : 'belle')) === 'belle'; Soldats.regler(!belle);
  const qualite = !belle ? { ombre: 1024, arbres: 2400, herbe: 2600, touffes: 7000, dpr: 2, maille: 26, carte: 2048, riche: false } : { ombre: 2048, arbres: 4200, herbe: 5200, touffes: 17000, dpr: 2, maille: 20, carte: 4096, riche: true };
  const vue = $('vue'); let rendu; try { rendu = new T.WebGLRenderer({ canvas: vue, antialias: true, powerPreference: 'high-performance' }); } catch { document.body.dataset.etat = 'panne'; return; }
  let post = null, post2 = null; try { post = creerOptique(rendu, qualite.riche); post2 = creerOptique(rendu, false); } catch { }
  let dpr = Math.min(devicePixelRatio || 1, qualite.dpr); rendu.toneMapping = T.ACESFilmicToneMapping; rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFShadowMap; rendu.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(44, 1, .2, 7500), camR = new T.PerspectiveCamera(42, 1.6, .2, 7500);
  degagerLieux(); const decor = Terrain.construire(scene, qualite, rendu), h = Terrain.hauteur, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const griffon = creerVehicule(FICHE_GRIFFON, Atmosphere.ciel(rendu, 'jour', qualite.riche).reflets), reflechir = r => { Acteurs.reflets(r); Engins.reflets(r); const m = griffon.racine.children[0].material; m.envMap = r; m.needsUpdate = true; };
  const S = creerSignaux(scene, souvenir), Son = S.Son, P = creerPoussiere(scene, qualite.riche ? 110 : 60);

  /* ---------- Mise en place ---------- */
  const up = V(0, 1, 0), n1 = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
  /* Pose un engin au sol, incliné comme le terrain. */
  function poser(g, x, z, cap, e = 2) { n1.set(h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)).normalize(); g.position.set(x, h(x, z), z); g.quaternion.copy(q1.setFromUnitVectors(up, n1)).multiply(q2.setFromAxisAngle(up, cap)); (g.userData.q0 ??= new T.Quaternion()).copy(g.quaternion); return g; }
  const OEIL = V(0, h(0, 0) + 1.35, 0), moi = { g: Engins.soldat('jumelles', 1) }, binome = { g: Engins.soldat('fusil', 0, 0, 1.09, .98) };
  [[moi, 0, 0, .05], [binome, -1.25, 2.1, 1.35]].forEach(([s, x, z, a]) => { s.g.position.set(x, h(x, z) - .02, z); s.g.rotation.y = a; scene.add(s.g); });
  const amis = {
    mortier: poser(Engins.mepac(griffon), -62, -46, Math.PI), artillerie: poser(Engins.caesar(), 52, -58, 0), char: Engins.leclerc(), missile: poser(Engins.akeron(), -9, 5, 0), helico: Engins.tigre(), drone: Engins.drone()
  }; Object.values(amis).forEach(g => scene.add(g)); const second = poser(Engins.caesar(), 74, -66, .06); scene.add(second);
  const BASE_CHAR = [232, 128], TIR_CHAR = [150, 285], BASE_TIGRE = V(118, h(118, -84), -84); let avChar = 0, butChar = 0, capCible = Math.PI;
  function placerChar() { const k = doux(avChar), x = BASE_CHAR[0] + (TIR_CHAR[0] - BASE_CHAR[0]) * k, z = BASE_CHAR[1] + (TIR_CHAR[1] - BASE_CHAR[1]) * k; poser(amis.char, x, z, Math.atan2(TIR_CHAR[0] - BASE_CHAR[0], TIR_CHAR[1] - BASE_CHAR[1]) + (avChar > .85 ? (avChar - .85) * 2.6 : 0), 3); }
  { const [x, z] = POSTE_AMI, a = Engins.abri(); poser(a, x, z, 0); scene.add(a); for (let i = 0; i < 4; i++) { const s = Engins.soldat(i % 2 ? 'debout' : 'fusil', i === 2, 1, [1.04, 1.08, 1.06, 1.03][i], [1.03, .97, 1, 1.05][i]); s.position.set(x - 3 + i * 2, h(x - 3 + i * 2, z + 1), z + 1 - Math.abs(i - 1.5)); s.rotation.y = (i - 1.5) * -.2; scene.add(s); } const g = griffon.allie(); poser(g, x + 26, z - 12, .1); scene.add(g); }

  /* ---------- État ---------- */
  let etat = 'charge', enPause = false, mission = borne(+souvenir.lire('mission') || 0, 0, MISSIONS.length - 1), M = MISSIONS[mission], temps = 0, horloge = 0, no = 0;
  let cap = 0, site = -4 * rad, zoom = 1, jum = false, grossir = 7, ir = false, virage = null, pivot = false;
  let contacts = [], attendus = [], actuel = null, prog = 0, section = 5, fautes = 0, score = 0, bilan = [], traites = 0, decore = [], agenda = [], prochain = 0, numero = 0, avisT = 0, silence = 0, perdu = '', finT = 0;
  const moyens = {}; const MAX_SECTION = 5;
  const local = (x, y) => pivot ? [y, -x] : [x, y];
  function orienter() { pivot = tactile && etat !== 'accueil' && innerHeight > innerWidth; document.body.classList.toggle('tourne', pivot); }
  const changer = e => { etat = e; document.body.dataset.etat = enPause ? 'pause' : e; orienter(); taille(); const jeu = e === 'jeu' || e === 'fin'; moi.g.visible = binome.g.visible = !jeu; amis.drone.visible = e === 'carnet' || e === 'brief'; };
  const flash = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
  const plus = (d, fn) => agenda.push({ t: d, fn });
  function radio(txt, prio) { if (silence > 0 && !prio) return; silence = 4; $('radio').textContent = txt; flash($('radio'), 'go'); Son.radio(); }
  function avis(titre, txt, cl, d = 7) { const a = $('avis'); a.className = 'on ' + cl; a.innerHTML = ''; if (titre) { const b = document.createElement('b'); b.textContent = titre; a.append(b); } a.append(txt); avisT = d; }

  /* ---------- Lumière et infrarouge ---------- */
  let ambi = ''; function lumiere(a) { if (a === ambi) return; ambi = a; const c = a === 'IR', r = decor.ambiance(a, M.lumiere); if (r) reflechir(r); Acteurs.chaleur(c); Engins.nuit(a === 'nuit'); Engins.chaleur(c); griffon.chaleur(c); Acteurs.nuit(a === 'nuit'); if (!c) griffon.nuit(a === 'nuit'); }
  const ambiance = () => etat === 'jeu' || etat === 'fin' ? ir ? 'IR' : M.lumiere : M.lumiere === 'nuit' ? 'soir' : M.lumiere;
  function infrarouge(v) { ir = v; $('bIr').setAttribute('aria-pressed', v); Son.optique(); }
  function jumelles(v) { if (v !== jum) Son.optique(); jum = v; $('hud').classList.toggle('jum', v); $('bJum').setAttribute('aria-pressed', v); if (!v) prog = 0; }

  /* ---------- Contacts ---------- */
  const longueur = {}; for (const k in Terrain.VOIES) longueur[k] = Terrain.VOIES[k].reduce((s, p, i, L) => i ? s + Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0, 0);
  function surVoie(k, t) { const L = Terrain.VOIES[k], u = borne(t, 0, .9999) * (L.length - 1), i = Math.floor(u), f = u - i, a = L[i], b = L[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[0] - a[0], b[1] - a[1]]; }
  const RANG = { leger: [[0, 0], [7, 5], [-8, 4], [4, -7], [-6, -6], [12, -3]], batterie: [[0, 0], [34, 5], [-34, -4]], depot: [[0, 0], [9, 3], [-9, -2], [18, -5], [-18, 5]] }, ECHELLE = { leger: 2.2, bunker: 1.3, civil: 1.35, ami: 1.35 };
  function creer(d) {
    const l = d.lieu ? LIEUX[d.lieu] : null, N = NATURES[d.nature], cache = l ? !!l.cache : d.voie === 'creux', e = ECHELLE[d.nature] || 1.5, c = { d, nature: d.nature, n0: d.n, cache, ident: false, vu: false, eclaire: 0, actif: true, ferme: false, engage: 0, note: null, pos: V(), unites: [], t: 0, delai: d.delai, reste: d.delai, coups: 0, cle: d.lieu || 'voie-' + d.voie };
    for (let i = 0; i < d.n; i++) { const g = N.ami ? griffon.allie() : Engins.copie(d.engin || N.engin, i); g.scale.setScalar(e); scene.add(g); const r = (RANG[d.nature] || [[0, 0]])[i] || [i * 9, 0]; c.unites.push({ g, dx: r[0], dz: r[1], vivant: true, haut: (g.userData.haut || 1.6) * e }); }
    if (d.civils) for (const [k, x, z] of [['minibus', 0, 0], ['tracteur', 9, 5]]) { const g = Engins.copie(k); g.scale.setScalar(1.3); poser(g, d.civils[0] + x, d.civils[1] + z, 1.2 + x); scene.add(g); c.civils = c.civils || []; c.civils.push(g); }
    const m = document.createElement('button'); m.className = 'marque inconnu'; m.innerHTML = '<svg viewBox="-17 -17 34 34"><path/><text y="6"></text></svg><span></span>'; m.setAttribute('aria-label', 'Observer ce contact'); m.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); Son.ouvrir(); viserVers(c); }); $('marques').append(m); c.marque = m;
    contacts.push(c); placer(c); habiller(c); radio(`Mouvement signalé ${l ? l.ou : d.ou}.`, 1); return c;
  }
  function placer(c) {
    const d = c.d; c.pos.set(0, 0, 0); let k = 0; const p = d.voie ? d.part[0] + (d.part[1] - d.part[0]) * borne(c.t / c.delai, 0, 1) : 0, sens = d.voie ? Math.sign(d.part[1] - d.part[0]) : 0;
    c.unites.forEach((u, i) => {
      if (d.voie) { if (u.vivant) { const [x, z, a, b] = surVoie(d.voie, p - sens * i * 26 / longueur[d.voie]); u.x = x; u.z = z; poser(u.g, x, z, Math.atan2(a * sens, b * sens), 2.5); } }
      else if (u.x === undefined) { u.x = LIEUX[d.lieu].x + u.dx; u.z = LIEUX[d.lieu].z + u.dz; poser(u.g, u.x, u.z, Math.atan2(POSTE_AMI[0] - u.x, POSTE_AMI[1] - u.z) + (c.nature === 'leger' ? u.dx * .06 : 0), 2.5); }
      if (u.vivant) { c.pos.x += u.x; c.pos.z += u.z; k++; }
    });
    if (k) c.pos.multiplyScalar(1 / k); c.pos.y = h(c.pos.x, c.pos.z) + 2; if (k) c.fixe = c.pos.clone(); else if (c.fixe) c.pos.copy(c.fixe);
  }
  const vivants = c => c.unites.filter(u => u.vivant), distance = c => Math.hypot(c.pos.x, c.pos.z), mobile = c => !!c.d.voie && c.t < c.delai, menaceCiel = () => contacts.some(c => c.actif && c.nature === 'solair');
  function faits(c) { const am = Math.hypot(c.pos.x - POSTE_AMI[0], c.pos.z - POSTE_AMI[1]), ci = c.d.civils ? Math.hypot(c.pos.x - c.d.civils[0], c.pos.z - c.d.civils[1]) : null; return { nature: c.nature, n: vivants(c).length || c.n0, mobile: mobile(c), vue: !c.cache, eclaire: c.eclaire > 0, embusque: !!c.d.embusque, amis: am < 300 ? am : undefined, civils: ci ?? undefined, solair: menaceCiel() }; }
  const nomDe = c => NATURES[c.nature].nom(vivants(c).length || c.n0);
  const FORMES = { inconnu: ['M0-13A13 13 0 110 13A13 13 0 110-13z', '?'], hostile: ['M0-15 15 0 0 15-15 0z', ''], ami: ['M-15-10H15V10H-15z', ''], neutre: ['M-12-12H12V12H-12z', ''] };
  function habiller(c) { const g = !c.ident ? 'inconnu' : NATURES[c.nature].ami ? 'ami' : NATURES[c.nature].neutre ? 'neutre' : 'hostile'; c.genre = g; c.marque.className = 'marque ' + g; const [p, t] = FORMES[g]; c.marque.querySelector('path').setAttribute('d', p); c.marque.querySelector('text').textContent = t; }
  function viserVers(c) { if (etat !== 'jeu' || enPause || !c.actif) return; virage = c; grossir = borne(distance(c) / 72, 7, 14); jumelles(true); }
  function observer(c) {
    c.vu = true; actuel = c; prog = 0; if (!c.cache && !c.d.inconnu && !c.ident) identifier(c); else { Son.repere(); fiche(); }
  }
  function identifier(c) { c.ident = true; c.initial = faits(c); habiller(c); actuel = c; Son.repere(); radio('Identifié : ' + nomDe(c).toLowerCase() + '.', 1); fiche(); }
  let vFiche = ''; function fiche() {
    const c = actuel, f = $('fiche'); f.hidden = !c; if (!c) { vFiche = ''; return; } const L = [], a = (k, v, g) => L.push(`<dt>${k}</dt><dd${g ? ' class="gare"' : ''}>${v}</dd>`), x = faits(c); a('Distance', `${Math.round(distance(c) / 50) * 50} m`);
    if (c.ident) { if (c.genre === 'hostile') a('Blindage', ['aucun', 'léger', 'lourd', 'béton'][NATURES[c.nature].blindage]); a('Mouvement', x.mobile ? 'roule' : c.d.embusque ? 'posté, il attend' : 'immobile'); a('Vue', c.cache ? c.eclaire > 0 ? 'par le drone' : 'cachée' : 'directe'); if (c.genre === 'hostile') { a('Autour', x.civils !== undefined ? `habitants à ${Math.round(x.civils / 10) * 10} m` : x.amis < 200 ? `amis à ${Math.round(x.amis / 10) * 10} m` : 'personne', x.civils !== undefined || x.amis < 200); if (c.nature === 'solair') a('Menace', 'interdit le ciel', 1); } }
    else a('Vue', c.cache ? 'rien de visible, bruits de moteurs' : 'trop loin pour être sûr', 1);
    const html = L.join(''), t = c.ferme && c.genre === 'hostile' ? 'Objectif traité' : c.ident ? nomDe(c) : c.cache ? 'Contact caché' : 'Véhicule inconnu'; if (vFiche !== t + html) { vFiche = t + html; $('cNom').textContent = t; $('cFaits').innerHTML = html; f.className = c.genre; }
    $('cTemps').style.width = borne(c.reste / c.delai, 0, 1) * 100 + '%';
  }
  function fermer(c, traite) {
    if (c.ferme) return; c.ferme = true; c.actif = false; c.marque.remove(); traites += traite && c.genre === 'hostile' ? 1 : 0; if (traite && c.note >= 2) score += Math.round(50 * borne(c.reste / c.delai, 0, 1));
    const b = c.initial || faits(c), ok = NATURES[c.nature].ami || NATURES[c.nature].neutre ? 'Ne pas tirer' : meilleurs({ ...b, solair: false, eclaire: true }).map(m => MOYENS[m].nom).join(' ou '); bilan.push({ nom: nomDe({ ...c, unites: [] }), choix: c.choix || 'Rien', bon: ok, note: c.note ?? 0 });
    if (actuel === c) plus(1.4, () => { if (actuel === c) { actuel = null; fiche(); } }); if (retourC?.c === c) plus(3, () => { if (droneSur?.c === c) droneSur = null; }); prochain = Math.min(prochain, temps + 4.5);
  }
  function oter(c) { c.unites.forEach(u => scene.remove(u.g)); c.civils?.forEach(g => scene.remove(g)); c.marque.remove(); }

  /* ---------- Retour image ---------- */
  let retourC = null, droneSur = null, grand = false; const rc = V();
  const montrer = (txt, d, cadre) => { retourC = { txt, t: d, cadre }; };
  /* Plusieurs plans à la suite : [durée, cadrage]. Le dernier dure jusqu'au bout. */
  const monter = (txt, d, plans) => montrer(txt, d, () => { let t = d - retourC.t, i = 0; while (i < plans.length - 1 && t > plans[i][0]) t -= plans[i++][0]; plans[i][1](t); });
  /* Caméra attachée à un engin : position et visée données dans son repère. */
  const pA = V(), pB = V(), attache = (g, a, b, derive = [0, 0, 0]) => t => { pA.set(a[0] + derive[0] * t, a[1] + derive[1] * t, a[2] + derive[2] * t).applyQuaternion(g.quaternion).add(g.position); pA.y = Math.max(pA.y, h(pA.x, pA.z) + .35); pB.set(...b).applyQuaternion(g.quaternion).add(g.position); camR.position.copy(pA); camR.lookAt(pB); };
  /* Recul : le tube part en arrière puis revient, la caisse se balance. */
  let tremble = 0, bouge = 0; const pieces = new Map(); function reculer(g, course, balance) { pieces.set(g, { t: 0, course, balance }); tremble = 1; bouge = Math.max(bouge, 1 / (1 + g.position.distanceTo(OEIL) / 60)); }
  const EX = V(1, 0, 0), qR = new T.Quaternion(), dR = V(); function animerReculs(dt) {
    for (const [g, r] of pieces) { r.t += dt; const u = g.userData, c = u.canon; u.p0 ??= c.position.clone(); const k = r.t < .07 ? r.t / .07 : Math.max(0, 1 - (r.t - .07) / .95), a = Math.exp(-r.t * 3.2) * Math.sin(r.t * 13) * r.balance; c.position.copy(u.p0).add(dR.set(0, 0, -r.course * k * k).applyQuaternion(c.quaternion)); if (u.q0) g.quaternion.copy(u.q0).multiply(qR.setFromAxisAngle(EX, -a)); if (r.t > 1.6) { c.position.copy(u.p0); if (u.q0) g.quaternion.copy(u.q0); pieces.delete(g); } }
    tremble *= Math.exp(-dt * 5); bouge *= Math.exp(-dt * 3.5); if (tremble < .002) tremble = 0;
  }
  /* Pointage en hauteur : les tubes sont couchés au repos et se dressent à la demande. */
  const HAUSSE = { mortier: [-.35, -1.08], artillerie: [-.13, -.80] }, hausse = { mortier: 0, artillerie: 0 }, butHausse = { mortier: 0, artillerie: 0 };
  function pointer(dt) { for (const m in HAUSSE) { hausse[m] += borne(butHausse[m] - hausse[m], -dt * .35, dt * .85); const a = HAUSSE[m][0] + (HAUSSE[m][1] - HAUSSE[m][0]) * doux(hausse[m]); for (const g of m === 'mortier' ? [amis.mortier] : [amis.artillerie, second]) g.userData.canon.rotation.x = a; } }
  const fixe = (g, a, d, ht, y = 1.6) => () => { rc.copy(g.position); rc.y += y; camR.position.set(rc.x + Math.sin(a) * d, rc.y + ht, rc.z + Math.cos(a) * d); camR.lookAt(rc); };
  const rayonDrone = c => ({ batterie: 82, depot: 42, char: 42, convoi: 48 }[c.nature] || 34);
  function survol() { const c = droneSur.c, a = horloge * .13, r = rayonDrone(c); camR.position.set(c.pos.x + Math.sin(a) * r, c.pos.y + r * .9, c.pos.z + Math.cos(a) * r); camR.lookAt(c.pos); }

  /* ---------- Demandes ---------- */
  function refuser(m, txt) { flash($('b-' + m), 'refus'); Son.refus(); avis('', txt, '', 4); }
  function demander(m) {
    if (etat !== 'jeu' || enPause) return; const E = moyens[m]; if (!E) return;
    if (E.t > 0) return refuser(m, `${MOYENS[m].nom} : déjà en action, encore ${Math.ceil(E.t)} s.`); if (E.stock <= 0) return refuser(m, `${MOYENS[m].nom} : plus rien de disponible.`);
    let c = actuel?.actif ? actuel : null; if (m === 'drone') { if (!c) c = plusProche(12 * rad); if (!c) return refuser(m, 'Visez d’abord un « ? » : le drone ira voir.'); return lancerDrone(c); }
    if (!c) return refuser(m, 'Observez d’abord un contact aux jumelles.'); if (!c.ident) return refuser(m, c.cache ? 'Vous ne savez pas ce qui se cache là. Envoyez le drone.' : 'Objectif non identifié : tir refusé. Envoyez le drone.');
    const f = faits(c), v = juger(m, f), k = effet(m, f, v.note); E.stock--; E.t = E.total = MOYENS[m].delai + MOYENS[m].pause; c.engage++;
    if (c.note === null) { c.note = v.note; c.choix = MOYENS[m].nom; } majBarre();
    /* Faute : le tir est arrêté à temps. */
    if (v.note < 0 && !(m === 'helico' && c.genre === 'hostile')) { E.t = E.total = 5; radio('Halte au feu ! Halte au feu !', 1); return plus(1, () => conclure(c, m, v)); }
    radio({ mortier: 'Mortier, reçu. Coups partis.', artillerie: 'Artillerie, reçu. Coups partis, patientez.', char: 'Ici Leclerc, je monte en position.', missile: 'Akeron, objectif accroché.', helico: 'Ici Tigre, j’arrive par le sud.' }[m], 1); ACTIONS[m](c, v, k);
  }
  function plusProche(tol) { let m = null, d = tol; for (const c of contacts) { if (!c.actif) continue; const a = Math.hypot(ecart(Math.atan2(c.pos.x, c.pos.z), cap), Math.atan2(c.pos.y - OEIL.y, distance(c)) - site); if (a < d) { d = a; m = c; } } return m; }
  function lancerDrone(c) {
    const E = moyens.drone; E.t = E.total = MOYENS.drone.delai + MOYENS.drone.pause; const g = amis.drone, d0 = V(3, h(3, 4) + 1.2, 4); g.position.copy(d0); g.visible = true; plus(1.6, () => { g.visible = false; }); droneSur = null; radio('Drone en l’air.', 1); majBarre();
    montrer('Drone : décollage', MOYENS.drone.delai, () => { const k = 1 - retourC.t / MOYENS.drone.delai; if (k < .3) { g.position.y = d0.y + k * 9; camR.position.set(d0.x + 1.1, d0.y + .5, d0.z - 1.6); camR.lookAt(g.position); } else { const u = doux((k - .3) / .7); camR.position.set(c.pos.x * u + Math.sin(horloge * .13) * rayonDrone(c) * u, OEIL.y + 26 + (c.pos.y + rayonDrone(c) * .9 - OEIL.y - 26) * u, c.pos.z * u + Math.cos(horloge * .13) * rayonDrone(c) * u); camR.lookAt(c.pos); } });
    plus(MOYENS.drone.delai, () => { if (!c.actif) return; contacts.forEach(o => { o.eclaire = 0; }); c.eclaire = 45; c.vu = true; droneSur = { c }; if (!c.ident) identifier(c); else { actuel = c; fiche(); } });
  }
  /* Une unité est touchée : rond au sol, puis elle s'éteint et noircit. */
  function neutraliser(c) { const u = vivants(c)[0]; if (!u) return; u.vivant = false; S.rond(V(u.x, 0, u.z), 14, '#ffb15a'); Engins.carboniser(u.g); Son.impact(); }
  function conclure(c, m, v) {
    c.engage--; const T3 = { 3: 'Idéal', 2: 'Efficace', 1: 'Mal adapté', 0: 'Sans effet', '-1': 'Faute' }; avis(`${T3[v.note]} : ${MOYENS[m].nom.toLowerCase()}`, v.dire, v.note < 0 ? 'faute' : 'n' + v.note); score = Math.max(0, score + ({ 3: 100, 2: 60, 1: 25, 0: 0, '-1': -100 }[v.note] >> (c.coups ? 1 : 0))); c.coups++;
    v.note >= 2 ? Son.bon(v.note) : Son.rate(); if (v.note < 0) { fautes++; c.note = -1; flash($('voile'), 'go'); if (fautes >= 3) terminer('fautes'); }
    if (!vivants(c).length) fermer(c, true); fiche();
  }
  const cloche = (a, b, haut) => (k, o) => { o.lerpVectors(a, b, k); o.y += Math.sin(k * Math.PI) * haut; };
  function salve(c, v, k, m, nb, ecartement, R, d) {
    const ou = c.pos.clone(), tubes = m === 'mortier' ? [amis.mortier] : [amis.artillerie, second];
    for (let i = 0; i < nb; i++) { const t = d + i * .4, a = i * 2.4, r = ecartement * Math.sqrt((i + .3) / nb), p = V(ou.x + Math.cos(a) * r, 0, ou.z + Math.sin(a) * r); p.y = h(p.x, p.z); plus(Math.max(0, t - 2.2), () => S.point(1.4, 2.2, cloche(V(p.x * .55, 230, p.z * .55), p, 60), () => { S.rond(p, R); Son.impact(); })); plus(1.5 + i * .55, () => { const g = tubes[i % tubes.length]; S.rond(g.userData.bouche.getWorldPosition(V()), m === 'mortier' ? 2.2 : 4); reculer(g, m === 'mortier' ? .32 : 1.05, m === 'mortier' ? .02 : .016); for (let j = 0; j < 7; j++) { const a = j * .9 + i; P.lever(g.position.x + Math.sin(a) * 3.2, g.position.y, g.position.z + Math.cos(a) * 3.8, 2.2, 1.6, Math.sin(a) * 2.4, Math.cos(a) * 2.4, .32); } }); if (i < k) plus(t + .1, () => neutraliser(c)); }
    const g = tubes[0]; butHausse[m] = 1; plus(d + 4, () => { butHausse[m] = 0; });
    if (m === 'mortier') monter('Mortier de 120 mm : tir en cloche', Math.min(6.5, d), [[2.1, attache(g, [5.2, 2.2, -6.4], [0, 3, -1.8], [-.25, .1, 0])], [2.2, attache(g, [-3.1, 4.6, -5.2], [0, 3.6, -2.0], [.15, .1, .15])], [9, attache(g, [9, 1.2, 4], [0, 4, -2], [-.3, .15, -.3])]]);
    else monter('CAESAR de 155 mm : tir lointain', Math.min(7.5, d), [[1.7, attache(g, [6.2, 1.5, -6.4], [0, 3.3, -1.2], [-.35, .1, .2])], [2.2, attache(g, [-6.5, 1.1, 8.5], [0, 4.2, -1.0], [.2, .15, -.4])], [9, attache(g, [15, 3.2, -3], [6, 4, .5], [-.5, .25, .6])]]); plus(d + nb * .4 + .5, () => conclure(c, m, v));
  }
  const ACTIONS = {
    mortier: (c, v, k) => salve(c, v, k, 'mortier', 6, 22, 13, MOYENS.mortier.delai), artillerie: (c, v, k) => salve(c, v, k, 'artillerie', 10, 46, 21, MOYENS.artillerie.delai),
    char(c, v, k) {
      const d = MOYENS.char.delai, g = amis.char; butChar = 1; monter('Char Leclerc : tir direct', d + 5, [[2.6, attache(g, [4.4, 1.3, 10.5], [0, 1.5, .5], [-.2, .05, -.5])], [d - 3.6, attache(g, [-5.2, 1.5, -6.5], [.4, 1.6, 5], [.25, .05, .6])], [9, attache(g, [3.4, 2.5, -7.8], [-.6, 1.9, 12], [-.12, .04, .1])]]); plus(d * .6, () => { capCible = null; });
      const but = V(), tir = () => { const b = g.getObjectByName('bouche').getWorldPosition(V()); const u = vivants(c)[0]; but.set(u ? u.x : c.pos.x, 0, u ? u.z : c.pos.z); but.y = h(but.x, but.z) + 2; S.rond(b, 4); reculer(g, .5, .028); for (let j = 0; j < 9; j++) { const a = j * .7; P.lever(g.position.x + Math.sin(a) * 3.4, g.position.y, g.position.z + Math.cos(a) * 4, 2.4, 1.8, Math.sin(a) * 3, Math.cos(a) * 3, .4); } S.point(1, .4, (q, o) => o.lerpVectors(b, but, q), () => neutraliser(c)); Son.impact(); };
      if (v.note === 1 && c.d.embusque) plus(d - .8, () => { S.rond(V(TIR_CHAR[0] + 5, 0, TIR_CHAR[1] + 6), 9, '#ff7a4d'); radio('Leclerc pris à partie, je riposte !', 1); moyens.char.t += 10; moyens.char.total += 10; }); if (!v.note) plus(d, () => radio('Ici Leclerc, aucun visuel sur l’objectif.', 1));
      for (let i = 0; i < k; i++) plus(d + i * 1.5, tir); const fin = d + Math.max(0, k - 1) * 1.5 + 1; plus(fin, () => conclure(c, 'char', v)); plus(fin + 2, () => { butChar = 0; capCible = 0; }); chasse = c;
    },
    missile(c, v, k) {
      const d = MOYENS.missile.delai, g = amis.missile, a = g.getObjectByName('bouche').getWorldPosition(V()); monter('Missile Akeron MP : servants', d, [[d * .55, attache(g, [-2.3, 1.15, 1.9], [.1, .85, -.2], [.12, 0, .1])], [9, attache(g, [1.5, 1.5, -3.2], [-.1, 1.0, 3], [-.1, .02, .12])]]);
      plus(d, () => { S.rond(a, 2.5); if (!k) return plus(.8, () => conclure(c, 'missile', v)); const u = vivants(c)[0]; if (!u) return conclure(c, 'missile', v); const b = V(u.x, h(u.x, u.z) + 2, u.z), L = a.distanceTo(b), t = L / 260, pos = V(), avant = V(), ch = (q, o) => { b.set(u.x, h(u.x, u.z) + 2, u.z); o.lerpVectors(a, b, q); o.y += Math.sin(Math.pow(q, 1.35) * Math.PI) * (30 + L * .07); }; tirMissile = { ch, t: 0, d: t }; S.point(.45, t, ch, () => { neutraliser(c); conclure(c, 'missile', v); });
        montrer('Missile Akeron MP : en vol', t + 1.5, () => { const q = borne(1 - (retourC.t - 1.5) / t, 0, 1); const fin = 1 - 34 / L, s = Math.min(q, fin); ch(Math.max(0, s - 7.5 / L), avant); camR.position.copy(avant); camR.position.y += 1.1; camR.position.x += .8; ch(Math.min(1, s + 60 / L), avant); camR.lookAt(avant.lerp(b, borne((s - fin * .85) / (fin * .15), 0, 1))); }); });
    },
    helico(c, v, k) {
      const d = MOYENS.helico.delai, g = amis.helico, dist = distance(c), a = Math.max(.12, 1 - 620 / dist), p0 = V(150, h(150, -260) + 34, -260), p1 = V(c.pos.x * a - c.pos.z / dist * 70, 0, c.pos.z * a + c.pos.x / dist * 70); p1.y = Math.max(h(p1.x, p1.z), 20) + 58; vol = { p0, p1, p2: V(p1.x - 420, p1.y + 40, p1.z - 700), t: 0, d, c, phase: 'aller' };
      monter('Hélicoptère Tigre', d + 5, [[2.6, attache(g, [7.5, .2, 13], [0, 2, 0], [-.6, .3, -1.6])], [d - 4, attache(g, [-9, 3.2, -13], [0, 2, 6], [.5, .1, .4])], [9, attache(g, [4.5, 4.6, -15], [0, .5, 22], [-.25, .1, 0])]]);
      if (v.note < 0) { const s = contacts.find(o => o.actif && o.nature === 'solair') || c; plus(d * .72, () => { radio('Tigre : départ missile, je romps !', 1); const o0 = V(s.pos.x, s.pos.y + 3, s.pos.z), p = V(); S.point(1.6, 2, (q, o) => { p.copy(g.position); p.y -= 24 * q; o.lerpVectors(o0, p, q); }, () => S.rond(p, 12, '#ff7a4d')); vol.phase = 'retour'; vol.t = 0; vol.dep = g.position.clone(); }); return plus(d * .72 + 2.3, () => conclure(c, 'helico', v)); }
      for (let i = 0; i < k; i++) plus(d + .3 + i, () => { const b = g.getObjectByName('bouche').getWorldPosition(V()), u = vivants(c)[0]; if (!u) return; const o0 = b.clone(); S.point(.8, .9, (q, o) => o.lerpVectors(o0, V(u.x, h(u.x, u.z) + 2, u.z), q), () => neutraliser(c)); });
      const f = d + .3 + Math.max(0, k - 1) + 1.2; plus(f, () => conclure(c, 'helico', v)); plus(f + .6, () => { vol.phase = 'retour'; vol.t = 0; vol.dep = g.position.clone(); });
    }
  };
  /* Le missile en vol, vu par la caméra qui le suit. */
  let tirMissile = null; const engin = Engins.missile(); engin.visible = false; scene.add(engin); const mA = V(), mB = V();
  function animerMissile(dt) { const f = tirMissile; engin.visible = !!f; if (!f) return; f.t += dt; const k = f.t / f.d; if (k >= 1) { tirMissile = null; engin.visible = false; return; } f.ch(k, mA); f.ch(Math.min(1, k + .004), mB); engin.position.copy(mA); engin.lookAt(mB); engin.rotateZ(horloge * 5); }
  /* Traînée de poussière derrière ce qui roule. */
  let grainP = 0; function soulever(dt) {
    P.clarte(ambi === 'IR' ? .25 : ambi === 'nuit' || ambi === 'soir' ? .06 : 1); P.animer(dt); grainP += dt; if (grainP < .11) return; grainP = 0;
    for (const c of contacts) if (c.d.voie && mobile(c)) for (const u of c.unites) if (u.vivant) { const a = u.g.position, v = V(0, 0, -3.6 * u.g.scale.x).applyQuaternion(u.g.quaternion); if (Math.random() < .75) P.lever(a.x + v.x, a.y + .2, a.z + v.z, 3.6, 3.2, 0, 0, .55); }
    if (Math.abs(butChar - avChar) > .02) { const g = amis.char; for (const s of [-1.4, 1.4]) { const v = V(s, 0, -3.2).applyQuaternion(g.quaternion); P.lever(g.position.x + v.x, g.position.y, g.position.z + v.z, 1.9, 2.4, 0, 0, .5); } }
    if (vol) { const p = amis.helico.position, y = h(p.x, p.z), ht = p.y - y; if (ht < 70) { const a = Math.random() * 6.28, r = 6 + Math.random() * 7; P.lever(p.x + Math.sin(a) * r, y, p.z + Math.cos(a) * r, 4, 1.8, Math.sin(a) * 9, Math.cos(a) * 9, .3 * (1 - ht / 70)); } }
  }
  let vol = null, chasse = null; const vA = V();
  function animerAmis(dt) {
    const g = amis.helico; g.userData.rotor.rotation.y += dt * (vol || etat !== 'carnet' ? 26 : 5); g.userData.anti.rotation.x += dt * 30; amis.drone.userData.helices.forEach(o => { o.rotation.y += dt * 45; });
    if (vol) { vol.t += dt; vA.copy(g.position); let vers = null; if (vol.phase === 'aller') { const k = borne(vol.t / vol.d, 0, 1); g.position.lerpVectors(vol.p0, vol.p1, 1 - (1 - k) * (1 - k)); g.position.y += Math.sin(horloge * 1.3) * .5; if (k > .75) vers = vol.c.pos; } else { const k = vol.t / 5; g.position.lerpVectors(vol.dep, vol.p2, k * k); if (k >= 1) { vol = null; ranger(); return; } } const dx = vers ? vers.x - g.position.x : g.position.x - vA.x, dz = vers ? vers.z - g.position.z : g.position.z - vA.z, r = Math.atan2(dx, dz); g.rotation.set(borne(Math.hypot(g.position.x - vA.x, g.position.z - vA.z) / Math.max(dt, .001) * .0022, 0, .2), g.rotation.y + ecart(r, g.rotation.y) * Math.min(1, dt * 3.5), 0, 'YXZ'); }
    if (Math.abs(butChar - avChar) > .001) { avChar += borne(butChar - avChar, -dt / 7, dt / 5.5); placerChar(); }
    { const t = amis.char.getObjectByName('tourelle'), e = capCible === null && chasse ? Math.atan2(chasse.pos.x - amis.char.position.x, chasse.pos.z - amis.char.position.z) - new T.Euler().setFromQuaternion(amis.char.quaternion, 'YXZ').y : 0; t.rotation.y += ecart(e, t.rotation.y) * Math.min(1, dt * 2.5); }
  }
  function ranger() { amis.helico.position.copy(BASE_TIGRE); amis.helico.rotation.set(0, -.5, 0); amis.drone.position.set(3, h(3, 4) + 1.2, 4); avChar = butChar = 0; placerChar(); }

  /* ---------- Menace ---------- */
  function menacer(c) {
    c.reste = c.d.repete || 20; c.delai = Math.max(c.delai, 1); section = Math.max(0, section - 1); flash($('section'), 'touche'); const p = V(POSTE_AMI[0] + (Math.random() - .5) * 22, 0, POSTE_AMI[1] + 9), u = vivants(c)[0]; if (u) { const a = V(u.x, h(u.x, u.z) + 3, u.z); S.point(1.2, 1.3, cloche(a, p, c.nature === 'batterie' ? 160 : 6), () => S.rond(p, 10, '#ff7a4d')); } Son.impact();
    radio({ batterie: 'Des obus tombent sur le pont ! Trouvez la batterie !', depot: 'Le dépôt les ravitaille, la pression monte !', solair: 'Leur défense sol-air bloque nos évacuations !' }[c.nature] || 'Ici le pont : nous sommes pris à partie !', 1); majSection(); if (section <= 0) terminer('section');
  }
  function gererContacts(dt) {
    for (const c of contacts) {
      if (!c.actif) continue; if (c.d.voie) placer(c); c.t += dt; c.eclaire = Math.max(0, c.eclaire - dt); if (!c.engage) c.reste -= dt; if (c.nature === 'solair') c.unites.forEach(u => { const r = u.vivant && u.g.getObjectByName('radar'); if (r) r.rotation.y += dt * 1.6; }); if (c.reste > 0) continue;
      if (c.nature === 'civil' || c.nature === 'ami') { c.note = c.note ?? 2; c.choix = c.choix || 'Rien'; fermer(c, false); plus(2, () => oter(c)); } else if (c.nature === 'convoi') { radio('Le convoi est passé.', 1); c.note = Math.min(c.note ?? 0, 0); section--; majSection(); fermer(c, false); plus(2, () => oter(c)); if (section <= 0) terminer('section'); } else menacer(c);
    }
    if (droneSur && !(droneSur.c.eclaire > 0)) droneSur = null;
    const actifs = contacts.filter(c => c.actif).length;
    if (M.infini) { if (temps >= prochain && actifs < 4) { const d = tirerContact(numero, l => !contacts.some(c => c.actif && c.cle === l)); if (d) { creer(d); numero++; } prochain = temps + Math.max(13, 30 - numero * .8); } }
    else if (attendus.length) { if (temps >= (attendus[0].quand || 0) || !actifs && temps >= prochain) { creer(attendus.shift()); prochain = 1e9; } }
    else if (!actifs && !agenda.length) { finT += dt; if (finT > 2.5) terminer(''); }
  }
  /* Conseils : pas à pas dans la première phase, puis coup de pouce si l'on hésite. */
  let hesite = 0; function conseiller(dt) {
    const c = actuel?.actif ? actuel : null; if (!M.guide || traites > 2) { hesite = c?.ident && !c.engage ? hesite + dt : 0; if (hesite > 22) { hesite = -30; const b = c.genre !== 'hostile' ? null : meilleurs(faits(c))[0]; radio(b && moyens[b] ? 'Conseil du chef : ' + MOYENS[b].retenir : 'Conseil du chef : regardez bien qui c’est.', 1); } }
    const m = !M.guide || avisT > 0 ? '' : !contacts.some(o => o.actif) ? '' : !c ? jum ? 'Gardez le contact au centre une seconde.' : tactile ? 'Un « ? » signale un mouvement. Touchez-le pour l’observer aux jumelles.' : 'Un « ? » signale un mouvement. Cliquez dessus pour l’observer aux jumelles.' : c.engage ? '' : !c.ident ? c.cache ? 'La ferme cache tout. Envoyez le drone voir derrière.' : 'Trop loin pour être sûr. Le drone va l’identifier.' : c.genre !== 'hostile' ? 'Des habitants. Choisissez « Ne pas tirer ».' : c.cache ? 'Léger, immobile, mais caché : le mortier tire en cloche, par-dessus l’obstacle.' : 'Léger, immobile, à découvert : demandez le mortier.';
    if (avisT <= 0) { const a = $('avis'); if (m) { if (a.textContent !== m) a.textContent = m; a.className = 'on'; } else a.classList.remove('on'); } const app = M.guide && c && !c.engage ? !c.ident ? 'drone' : c.genre === 'hostile' ? 'mortier' : '' : ''; for (const k in moyens) $('b-' + k).classList.toggle('appel', k === app);
  }

  /* ---------- Affichage ---------- */
  const icone = k => `<svg class="icone" viewBox="0 0 64 48" aria-hidden="true"><use href="#i-${k}"/></svg>`, chevrons = n => [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? 'pleine' : ''}"><path d="M12 6l10 8v5l-10-8-10 8v-5z"/></svg>`).join('');
  const appui = (el, f) => el.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); Son.ouvrir(); f(); });
  function dresserBarre() { const ranges = M.moyens.slice().sort((a, b) => MOYENS[a].touche - MOYENS[b].touche);
    $('barre').innerHTML = `<button class="optique" id="bJum" aria-pressed="false"><kbd>Z</kbd>${icone('jumelles')}Jumelles</button><button class="optique" id="bIr" aria-pressed="false"><kbd>V</kbd>${icone('ir')}IR</button>` + ranges.map(m => `<button id="b-${m}"><kbd>${MOYENS[m].touche}</kbd><em></em><i></i>${icone(m)}${MOYENS[m].nom}</button>`).join('');
    appui($('bJum'), () => { virage = null; jumelles(!jum); }); appui($('bIr'), () => infrarouge(!ir)); M.moyens.forEach(m => appui($('b-' + m), () => demander(m)));
  }
  function majBarre() { for (const m in moyens) { const E = moyens[m], b = $('b-' + m); b.classList.toggle('occupe', E.t > 0); b.classList.toggle('vide', E.stock <= 0 && E.t <= 0); b.querySelector('i').style.height = E.t > 0 ? E.t / E.total * 100 + '%' : 0; const s = E.t > 0 ? Math.ceil(E.t) + ' s' : isFinite(E.stock) ? '×' + E.stock : ''; if (E.txt !== s) b.querySelector('em').textContent = E.txt = s; } }
  function majSection() { $('pips').innerHTML = Array.from({ length: MAX_SECTION }, (_, i) => `<i class="${i < section ? '' : 'off'}"></i>`).join(''); }
  const pr = V(); function majMarques() {
    const w = vue.clientWidth, H = vue.clientHeight, demi = Math.atan(Math.tan(cam.fov * rad / 2) * cam.aspect); let g = null, d = null;
    for (const c of contacts) { if (!c.actif) continue; const a = ecart(Math.atan2(c.pos.x, c.pos.z), cap); pr.copy(c.pos); pr.y += 3; pr.project(cam); const vis = Math.abs(a) < demi * .97 && Math.abs(pr.y) < .92; c.marque.style.display = vis ? 'block' : 'none'; if (vis) { c.marque.style.transform = `translate(${((pr.x + 1) / 2 * w).toFixed(1)}px,${((1 - pr.y) / 2 * H).toFixed(1)}px)`; c.marque.classList.toggle('actuel', c === actuel); c.marque.classList.toggle('pres', c.vu && !c.cache); c.marque.classList.toggle('vite', c.reste < 15); const t = c.reste < 15 && c.genre === 'hostile' ? Math.ceil(c.reste) + ' s' : ''; const s = c.marque.lastChild; if (s.textContent !== t) s.textContent = t; } else if (a > 0) { if (!g || c.reste < g.reste) g = c; } else if (!d || c.reste < d.reste) d = c; }
    $('fg').style.display = g ? 'grid' : 'none'; $('fd').style.display = d ? 'grid' : 'none'; $('fg').c = g; $('fd').c = d; $('prog').style.strokeDasharray = `${prog * 188.5} 200`;
  }
  function majRuban() {
    const t = $('ruban'), g = t.getContext('2d'), w = 960, k = w / 90; g.clearRect(0, 0, w, 80); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 2.5; g.textAlign = 'center'; g.font = '600 26px "Saira Condensed",sans-serif'; g.shadowColor = '#000'; g.shadowBlur = 6; const cd = -cap / rad;
    for (let a = Math.ceil((cd - 44) / 5) * 5; a <= cd + 44; a += 5) { const x = w / 2 + (a - cd) * k, n = a % 15 === 0; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, n ? 16 : 9); g.stroke(); if (n) g.fillText(a === 0 ? 'N' : String((a + 360) % 360).padStart(3, '0'), x, 42); }
    for (const c of contacts) if (c.actif) { const x = w / 2 - ecart(Math.atan2(c.pos.x, c.pos.z), cap) / rad * k; g.fillStyle = { hostile: '#ff7a4d', ami: '#7fc0ff', neutre: '#8fdc8a', inconnu: '#fff' }[c.genre]; g.beginPath(); g.moveTo(x, 50); g.lineTo(x + 11, 70); g.lineTo(x - 11, 70); g.fill(); }
  }

  /* ---------- Déroulement ---------- */
  function vider() { contacts.forEach(oter); contacts = []; agenda = []; attendus = []; actuel = null; droneSur = retourC = null; vol = null; chasse = null; capCible = 0; S.vider(); P.vider(); pieces.clear(); tirMissile = null; tremble = bouge = 0; for (const m in hausse) hausse[m] = butHausse[m] = etat === 'jeu' ? 0 : 1; for (const g of [amis.mortier, amis.artillerie, second, amis.char]) if (g.userData.p0) g.userData.canon.position.copy(g.userData.p0); ranger(); $('retour').classList.remove('on'); $('avis').className = ''; $('radio').classList.remove('go'); fiche(); }
  function debuter() {
    vider(); enPause = false; temps = 0; section = MAX_SECTION; fautes = score = traites = numero = 0; bilan = []; prog = 0; avisT = silence = 0; finT = 0; prochain = M.infini ? 2 : 1e9; hesite = 0; for (const m in hausse) hausse[m] = butHausse[m] = 0; cap = 0; site = -5 * rad; zoom = 1; virage = null; grand = false; $('retour').classList.remove('grand'); for (const k in moyens) delete moyens[k]; M.moyens.forEach(m => { moyens[m] = { stock: MOYENS[m].stock, t: 0, total: 1 }; });
    dresserBarre(); jumelles(false); ir = false; attendus = M.contacts.slice(); prochain = M.infini ? 2 : 1e9; $('phase').textContent = ` · Phase ${mission + 1}`; majSection(); changer('jeu'); fiche(); majBarre(); if (M.conseil) avis(M.conseil, '', '', 6);
  }
  function terminer(motif) { if (etat !== 'jeu' || perdu) return; perdu = motif || 'ok'; plus(motif ? 1.6 : .1, finir); }
  const lireM = i => { try { return JSON.parse(souvenir.lire('m' + i)) || {}; } catch { return {}; } };
  function finir() {
    const p = perdu; perdu = ''; contacts.filter(c => c.actif).forEach(c => { if (!M.infini) { c.note = c.note ?? 0; fermer(c, false); } }); const part = bilan.reduce((s, b) => s + ({ 3: 1, 2: .7, 1: .3 }[b.note] || 0), 0) / Math.max(1, M.infini ? bilan.length : M.contacts.length), rate = !M.infini && p !== 'ok';
    let n = M.infini ? [8, 14, 22].filter(x => traites >= x).length : rate ? 0 : [.5, .7, .9].filter(x => part >= x).length; if (fautes) n = Math.min(n, 2); const av = lireM(mission), record = score > (av.score || 0); if (!rate) souvenir.ecrire('m' + mission, JSON.stringify({ score: Math.max(score, av.score || 0), n: Math.max(n, av.n || 0) }));
    changer('fin'); Son.fin(); $('titreFin').textContent = p === 'fautes' ? 'Trois fautes : mission interrompue' : p === 'section' ? M.infini ? `${traites} contacts traités` : 'La section doit se replier' : 'Le pont est tenu'; $('etoiles').innerHTML = chevrons(n); $('final').textContent = score + ' pts';
    $('mention').textContent = p === 'fautes' ? 'Identifiez d’abord, puis regardez qui se trouve autour.' : rate ? 'Traitez d’abord ce qui menace le pont le plus vite.' : fautes ? 'Même résultat sans faute, et le troisième chevron est possible.' : n === 3 ? 'Le bon moyen, au bon moment. Excellent.' : record ? 'Votre meilleur résultat sur cette phase.' : 'Comparez vos choix avec les moyens les plus adaptés.';
    $('bilan').innerHTML = '<tr><th>Vous avez vu</th><th>Votre choix</th><th>Le plus adapté</th><th>Bilan</th></tr>' + bilan.slice(-14).map(b => `<tr><td>${b.nom}</td><td>${b.choix}</td><td>${b.bon}</td><td class="v${b.note}">${{ 3: 'Idéal', 2: 'Efficace', 1: 'Mal adapté', 0: b.choix === 'Rien' ? 'Non traité' : 'Sans effet', '-1': 'Faute' }[b.note]}</td></tr>`).join('');
    $('suivante').hidden = rate || mission >= MISSIONS.length - 1; affMissions(); for (const b of ['rejouer', 'suivante']) $(b).disabled = true; setTimeout(() => { for (const b of ['rejouer', 'suivante']) $(b).disabled = false; }, 500);
  }
  function affMissions() { $('missions').innerHTML = MISSIONS.map((m, i) => `<button data-i="${i}" aria-pressed="${i === mission}" aria-label="${m.infini ? '' : 'Phase ' + (i + 1) + ', '}${m.nom}"><b>${m.infini ? '∞' : i + 1}</b><span class="chev">${chevrons(lireM(i).n || 0)}</span></button>`).join(''); $('nomMission').textContent = M.nom; $('texteMission').textContent = M.texte; const s = lireM(mission).score; $('record').textContent = s ? `Record ${s} pts` : ''; }
  function choisir(i) { mission = i; M = MISSIONS[i]; souvenir.ecrire('mission', i); affMissions(); }
  function briefer() {
    vider(); $('opInfos').textContent = `${OPERATION} · ${M.heure} · ${M.meteo}`; $('opTitre').textContent = M.nom; $('opOrdre').textContent = M.ordre.join(' '); $('nouveaux').innerHTML = M.nouveaux.map(m => `<div>${icone(m)}<p><b>${MOYENS[m].long}</b><span>${MOYENS[m].retenir}</span></p></div>`).join(''); vitrine = M.nouveaux[0] || 'char'; dresser(); changer('brief');
  }
  let vitrine = 'char'; const CADRES = { mortier: [2.55, 12, 2.9, 1.5], artillerie: [.75, 17, 3.2, 2.8], char: [.62, 13, 2.3, 1.35], missile: [2.35, 4.4, 1.35, .75], helico: [.35, 17, 2.6, 2.0], drone: [2.5, 1.7, .4, .05] };
  const dresser = () => { for (const m in hausse) hausse[m] = butHausse[m] = 1; pointer(0); };
  function montrerMoyen(m) { dresser(); vitrine = m; const E = MOYENS[m]; $('onglets').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); $('fArme').textContent = E.arme; $('fNom').textContent = E.long; $('fForce').textContent = E.force; $('fPour').innerHTML = E.pour.map(x => `<li>${x}</li>`).join(''); $('fContre').innerHTML = E.contre.map(x => `<li>${x}</li>`).join(''); $('fChiffres').innerHTML = E.chiffres.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); }
  $('onglets').innerHTML = Object.keys(MOYENS).map(m => `<button data-m="${m}">${icone(m)}${MOYENS[m].nom}</button>`).join(''); $('onglets').addEventListener('click', e => { const b = e.target.closest('button'); if (b) montrerMoyen(b.dataset.m); });
  function accueil() { enPause = false; vider(); ir = false; changer('accueil'); affMissions(); }
  function pauser(v) { if (etat !== 'jeu' || v === enPause) return; enPause = v; doigts.clear(); touches.clear(); document.body.dataset.etat = v ? 'pause' : 'jeu'; if (v) $('reprendre').focus({ preventScroll: true }); else document.activeElement?.blur(); }

  /* ---------- Commandes ---------- */
  const doigts = new Map(), touches = new Set(); let pince = 0;
  vue.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); Son.ouvrir(); document.activeElement?.blur?.(); try { vue.setPointerCapture(e.pointerId); } catch { } const [x, y] = local(e.clientX, e.clientY); doigts.set(e.pointerId, { x, y }); pince = 0; });
  vue.addEventListener('pointermove', e => {
    const d = doigts.get(e.pointerId); if (!d) return; const [x, y] = local(e.clientX, e.clientY), dx = x - d.x, dy = y - d.y; d.x = x; d.y = y; if (etat !== 'jeu' || enPause) return;
    if (doigts.size === 2) { const [a, b] = [...doigts.values()], l = Math.hypot(a.x - b.x, a.y - b.y); if (pince) grossissement(l / pince); pince = l; return; } if (Math.abs(dx) + Math.abs(dy) > 1) virage = null; const k = cam.fov * rad / vue.clientHeight * 1.15; tourner(dx * k, dy * k);
  });
  const lever = e => { doigts.delete(e.pointerId); pince = 0; }; vue.addEventListener('pointerup', lever); vue.addEventListener('pointercancel', lever);
  const tourner = (a, b) => { cap = borne(cap + a, -80 * rad, 80 * rad); site = borne(site + b, -40 * rad, 14 * rad); };
  function grossissement(k) { if (!jum) { if (k > 1.02) { grossir = 5; jumelles(true); } return; } grossir = borne(grossir * k, 3, 15); if (grossir <= 3.05 && k < 1) { jumelles(false); grossir = 7; } }
  vue.addEventListener('wheel', e => { e.preventDefault(); if (etat === 'jeu' && !enPause) grossissement(Math.exp(-e.deltaY * .0016)); }, { passive: false });
  for (const f of ['fg', 'fd']) appui($(f), () => { if ($(f).c) viserVers($(f).c); });
  appui($('pasTirer'), pasTirer); appui($('pause'), () => pauser(true)); appui($('sonT'), () => { Son.basculer(); affSon(); }); appui($('retour'), () => { grand = !grand; $('retour').classList.toggle('grand', grand); });
  function pasTirer() {
    const c = actuel; if (etat !== 'jeu' || !c?.actif || c.engage) return; if (!c.ident) { Son.refus(); return avis('', 'Identifiez d’abord : le drone lèvera le doute.', '', 4); } const v = juger('attendre', faits(c)); if (!v.note) { Son.refus(); return avis('', v.dire, '', 4); }
    if (c.note === null) { c.note = 3; c.choix = 'Ne pas tirer'; score += 100; } avis('Bien vu', v.dire, 'n3'); Son.bon(3); fermer(c, true); plus(12, () => oter(c));
  }
  const clic = (id, f) => { $(id).onclick = () => { Son.ouvrir(); document.activeElement?.blur(); f(); }; };
  clic('jouer', () => { if (tactile) try { document.documentElement.requestFullscreen?.()?.then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); } catch { } briefer(); }); clic('partir', debuter); clic('annuler', accueil); clic('ouvrirCarnet', () => { montrerMoyen('drone'); changer('carnet'); }); clic('fermerCarnet', accueil); clic('reprendre', () => pauser(false)); clic('relancer', debuter); clic('quitter', accueil); clic('finAccueil', accueil); clic('rejouer', debuter); clic('suivante', () => { choisir(mission + 1); briefer(); }); clic('reglages', () => { $('panneau').hidden = false; }); clic('fermer', () => { $('panneau').hidden = true; });
  $('missions').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { Son.ouvrir(); choisir(+b.dataset.i); $('missions').children[mission].focus({ preventScroll: true }); } });
  { const b = document.querySelector('.image'); b.textContent = 'Image : ' + (belle ? 'belle' : 'légère'); b.addEventListener('click', () => { souvenir.ecrire('image', belle ? 'legere' : 'belle'); location.reload(); }); }
  const SENS = [['douce', .65], ['normale', 1], ['vive', 1.5]]; let sens = borne(souvenir.lire('sens') === null ? 1 : +souvenir.lire('sens') || 0, 0, 2); const affSens = () => document.querySelectorAll('.sens').forEach(b => { b.textContent = 'Vitesse des flèches : ' + SENS[sens][0]; }); document.querySelectorAll('.sens').forEach(b => { b.onclick = () => { sens = (sens + 1) % 3; souvenir.ecrire('sens', sens); affSens(); }; }); affSens();
  const affSon = () => { document.querySelectorAll('.son').forEach(b => { b.textContent = Son.muet ? 'Son coupé' : 'Son activé'; }); $('sonT').setAttribute('aria-pressed', !Son.muet); }; document.querySelectorAll('.son').forEach(b => { b.onclick = () => { Son.ouvrir(); Son.basculer(); affSon(); }; }); affSon();
  if (/\/appui-feu\/(index\.html)?$/.test(location.pathname) && /^https?:/.test(location.protocol)) { $('collection').hidden = false; for (const [r, x] of [['manifest', '../manifest.webmanifest'], ['apple-touch-icon', '../images/icone-180.png']]) { const l = document.createElement('link'); l.rel = r; l.href = x; document.head.append(l); } if (/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone) $('astuce').hidden = false; }
  addEventListener('keydown', e => {
    if (etat !== 'jeu') return; if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); if (!e.repeat) pauser(!enPause); return; } if (enPause) return; if (e.code.startsWith('Arrow')) { e.preventDefault(); touches.add(e.code); virage = null; return; } if (e.repeat) return; const k = e.key.toLowerCase(), num = /^(Digit|Numpad)[1-6]$/.test(e.code) ? +e.code.at(-1) : 0;
    if (num) { Son.ouvrir(); const m = Object.keys(MOYENS)[num - 1]; if (moyens[m]) demander(m); } else if (k === 'z') { virage = null; jumelles(!jum); } else if (k === 'v') infrarouge(!ir); else if (k === 'n') pasTirer(); else if (e.code === 'Tab') { e.preventDefault(); const l = contacts.filter(c => c.actif); if (l.length) viserVers(l[(l.indexOf(actuel) + 1) % l.length]); }
  });
  addEventListener('keyup', e => touches.delete(e.code)); document.addEventListener('visibilitychange', () => { if (document.hidden) pauser(true); }); addEventListener('blur', () => { doigts.clear(); touches.clear(); }); ['contextmenu', 'gesturestart', 'dblclick', 'selectstart'].forEach(n => document.addEventListener(n, e => e.preventDefault())); vue.addEventListener('webglcontextlost', e => { e.preventDefault(); enPause = false; document.body.dataset.etat = 'panne'; });

  /* ---------- Fluidité ---------- */
  let cumul = 0, images = 0, palier = 0; function surveiller(ms) { if (ms > 250) return; cumul += ms; images++; if (cumul < 1200) return; const ips = images / cumul * 1000; cumul = images = 0; if (ips < 40 && palier < 5) { palier++; if (palier === 2 && post) { post.leger(); post2?.leger(); } else if (palier === 3) decor.herbe.count = Math.floor(decor.herbe.count / 2); else if (palier === 5) { decor.herbe.visible = false; post = post2 = null; } else dpr = Math.max(.75, dpr * .8); taille(); } }
  function taille() { rendu.setPixelRatio(dpr); const w = vue.clientWidth || innerWidth, H = vue.clientHeight || innerHeight; rendu.setSize(w, H, false); post?.taille(Math.round(w * dpr), Math.round(H * dpr)); cam.aspect = w / H; cam.updateProjectionMatrix(); } addEventListener('resize', () => { orienter(); taille(); });

  /* ---------- Boucle ---------- */
  const foyer = V(); let tR = [0, 0];
  function pas(dt) {
    horloge += dt; decor.animer(dt); lumiere(ambiance());
    if (etat === 'jeu' && !enPause) {
      temps += dt; silence -= dt; avisT -= dt; for (const a of agenda.slice()) { a.t -= dt; if (a.t <= 0) { agenda.splice(agenda.indexOf(a), 1); a.fn(); if (etat !== 'jeu') return; } }
      gererContacts(dt); for (const m in moyens) { const E = moyens[m]; E.t = Math.max(0, E.t - dt); if (M.infini && isFinite(E.stock) && E.stock < MOYENS[m].stock) { E.recharge = (E.recharge || 0) + dt; if (E.recharge > 34) { E.recharge = 0; E.stock++; } } }
      const v = .9 / zoom * dt * SENS[sens][1]; tourner((touches.has('ArrowLeft') - touches.has('ArrowRight')) * v, (touches.has('ArrowUp') - touches.has('ArrowDown')) * v * .7);
      if (virage) { if (!virage.actif) virage = null; else { const a = Math.atan2(virage.pos.x, virage.pos.z), b = Math.atan2(virage.pos.y - OEIL.y, distance(virage)), k = 1 - Math.exp(-dt * 6.5); cap += ecart(a, cap) * k; site += (b - site) * k; if (virage.vu && Math.abs(ecart(a, cap)) < .004 && !mobile(virage)) virage = null; } }
      if (jum) { const c = plusProche(1.5 * rad); if (!c) prog = Math.max(0, prog - dt * 2); else if (c.vu) { if (actuel !== c) { actuel = c; fiche(); } prog = 0; } else { prog += dt / .9; if (prog >= 1) observer(c); } }
      zoom += ((jum ? grossir : 1) - zoom) * Math.min(1, dt * 11); conseiller(dt); fiche(); majBarre(); if ($('score').textContent !== String(score)) $('score').textContent = score; if (no % 3 === 0) majRuban();
    }
    if (enPause) return; Soldats.animer(dt); animerAmis(dt); animerReculs(dt); pointer(etat === 'carnet' || etat === 'brief' ? 0 : dt); animerMissile(dt); soulever(dt); S.animer(dt);
    if (etat === 'jeu' || etat === 'fin') { cam.fov = 2 * Math.atan(Math.tan(22 * rad) / zoom) / rad; cam.position.copy(OEIL); cam.rotation.set(site, cap + Math.PI, 0, 'YXZ'); if (bouge > .003 && !calme) { cam.rotation.x += Math.sin(horloge * 47) * .0035 * bouge / Math.sqrt(zoom); cam.rotation.y += Math.sin(horloge * 39) * .0025 * bouge / Math.sqrt(zoom); } if (jum && !calme) { cam.rotation.x += Math.sin(horloge * 1.1) * .0006; cam.rotation.y += Math.sin(horloge * .8 + 1) * .0007; } cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (etat === 'jeu') majMarques(); }
    else if (etat === 'accueil') { const s = calme ? 0 : Math.sin(horloge * .13), port = cam.aspect < 1, x = (port ? 2.1 : 3.1) + s * .22, z = (port ? -1.75 : -1.05) - s * .55; cam.fov = port ? 50 : 36; cam.position.set(x, h(0, 0) + 1.22 + s * .06, z); cam.lookAt(x - (port ? .71 : .75) * 10, h(0, 0) + 1.22 - (port ? 1.0 : .9), z + (port ? .70 : .66) * 10); if (port) cam.setViewOffset(vue.clientWidth, vue.clientHeight, 0, vue.clientHeight * .27, vue.clientWidth, vue.clientHeight); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); }
    else if (etat === 'carnet' || etat === 'brief') { const g = amis[vitrine], [a, d, ht, y] = CADRES[vitrine], r = a + (calme ? 0 : Math.sin(horloge * .22) * .4), port = cam.aspect < 1, D = d * (port ? 1.5 : 1.35), X = g.position.x + Math.sin(r) * D, Z = g.position.z + Math.cos(r) * D; cam.fov = 36; cam.position.set(X, Math.max(h(X, Z) + .4, g.position.y + ht), Z); cam.lookAt(g.position.x, g.position.y + y, g.position.z); const w = vue.clientWidth, H = vue.clientHeight; cam.setViewOffset(w, H, port ? 0 : w * .26, port ? H * .28 : 0, w, H); }
    if ((etat === 'jeu' || etat === 'fin') && cam.view) cam.clearViewOffset();
    /* L'ombre et l'herbe suivent ce que l'on regarde. */
    const o = etat === 'jeu' && jum && actuel?.actif ? actuel.pos : etat === 'carnet' || etat === 'brief' ? amis[vitrine].position : moi.g.position; foyer.copy(o); decor.ombrer(etat === 'jeu' && jum ? 60 : 0, 0); decor.suivre(foyer, etat === 'jeu' && jum);
    if (etat === 'jeu') { if (retourC) { retourC.t -= dt; if (retourC.t <= 0) retourC = null; } const on = retourC || droneSur, el = $('retour'); el.classList.toggle('on', !!on); if (on) { if (retourC) retourC.cadre(); else survol(); if (tremble && !calme) { camR.rotateX(Math.sin(horloge * 61) * .012 * tremble); camR.rotateY(Math.sin(horloge * 53) * .009 * tremble); } const t = retourC ? retourC.txt : 'Drone : ' + (droneSur.c.actif ? nomDe(droneSur.c) : 'objectif traité'); if ($('retourTxt').textContent !== t) $('retourTxt').textContent = t; camR.aspect = el.clientWidth / el.clientHeight; camR.updateProjectionMatrix(); } }
  }
  function developper(p, sc, ca, mode, optique = 0, garder = false) { if (p) { p.u.mode.value = mode; p.u.jum.value = optique; p.viser(ca, decor.dirSoleil, mode ? 0 : M.lumiere === 'dore' ? .95 : .5); p.u.temps.value = horloge % 60; p.dessiner(sc, ca, garder); } else rendu.render(sc, ca); }
  let retourVu = false; function dessiner() {
    if (no++ % (tactile ? 3 : 2) === 0) rendu.shadowMap.needsUpdate = true; const jeu = etat === 'jeu' || etat === 'fin', w = vue.clientWidth, H = vue.clientHeight; rendu.setScissorTest(false); rendu.setViewport(0, 0, w, H); developper(post, scene, cam, jeu && ir ? 1 : 0, jeu ? borne((zoom - 1) / 4, 0, 1) : 0);
    if (etat === 'jeu' && (retourC || droneSur)) { const e = $('retour'), a = e.clientWidth, b = e.clientHeight, x = e.offsetLeft, y = H - e.offsetTop - b, nuit = M.lumiere === 'nuit', av = ambi; /* téléphone : cette petite image se recalcule une fois sur deux */ let neuf = !tactile || !retourVu || no % 2 === 0; retourVu = true; if (post2 && (tR[0] !== a || tR[1] !== dpr)) { tR = [a, dpr]; neuf = true; post2.taille(Math.round(a * dpr), Math.round(b * dpr)); } if (nuit && neuf) lumiere('IR'); rendu.setViewport(x, y, a, b); rendu.setScissor(x, y, a, b); rendu.setScissorTest(true); if (post2) post2.u.expo.value = !retourC || retourC.txt.startsWith('Drone') ? 1.5 : 1; developper(post2, scene, camR, nuit || ir ? 1 : 0, 0, !neuf); rendu.setScissorTest(false); rendu.setViewport(0, 0, w, H); if (nuit && neuf) lumiere(av); } else retourVu = false;
  }
  let avant = 0, manuel = false; function boucle(t) { if (manuel) return; const ms = t - avant; avant = t; if (!document.hidden && !enPause) surveiller(ms); pas(Math.min(.05, Math.max(0, ms / 1000))); dessiner(); requestAnimationFrame(boucle); }
  dresserBarre(); ranger(); choisir(mission); accueil(); requestAnimationFrame(t => { avant = t; boucle(t); });
  /* Accès pour les tests automatiques. */
  window.AppuiFeu = { get etat() { return { etat, enPause, temps, section, fautes, score, traites, mission, jum, ir, zoom, cap, site, pivot, reste: attendus.length, bilan, palier, appels: rendu.info.render.calls, triangles: rendu.info.render.triangles, actuel: actuel && { nature: actuel.nature, ident: actuel.ident, actif: actuel.actif, note: actuel.note, engage: actuel.engage } }; }, get contacts() { return contacts; }, moyens, amis, faits, choisir, briefer, debuter, demander, pasTirer, viserVers, infrarouge, jumelles, pas, dessiner, creer, montrerMoyen, changer, manuel(v) { manuel = v; } };
}
/* Le temps d'afficher l'écran de chargement. */
setTimeout(lancerJeu, 60);
