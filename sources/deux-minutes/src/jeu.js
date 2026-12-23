/* ===== DEUX MINUTES : déroulement, commandes, caméra, interface, ralenti ===== */
(async () => {
  const T = THREE, $ = i => document.getElementById(i), { borne, lisse, mele, vers, ecart } = Outils, { DANGER, DELAI, ACCEL, SOURCES, POSTE, RADIO, CANON, affiche, duree, loin } = Regles, page = document.body.dataset;
  const tactile = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1 && !matchMedia('(pointer:fine)').matches; document.documentElement.classList.toggle('tact', tactile);
  const memoire = { lire(k) { try { return localStorage.getItem('deuxminutes-' + k); } catch { return null; } }, ecrire(k, v) { try { localStorage.setItem('deuxminutes-' + k, v); } catch { } }, oter(k) { try { localStorage.removeItem('deuxminutes-' + k); } catch { } } }, note = i => { try { return JSON.parse(memoire.lire('m' + i))?.etoiles || 0; } catch { return 0; } };

  /* ---------- Affichage ---------- */
  let rendu; const vue = $('vue'); try { rendu = new T.WebGLRenderer({ canvas: vue, antialias: false, powerPreference: 'high-performance' }); } catch { page.etat = 'panne'; return; }
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFShadowMap; rendu.outputColorSpace = T.SRGBColorSpace; const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 16 / 9, .25, 4200), dev = creerDeveloppement(rendu), camT = new T.PerspectiveCamera(46, 1.7, .5, 1500);
  const leger = tactile || (navigator.hardwareConcurrency || 8) <= 4, Q = leger ? { ombre: 1024, arbres: 420, loin: 620, herbe: 3000, tapis: 44, fin: 60, grains: 420, ciel: 2048, leger: 1 } : { ombre: 2048, arbres: 700, loin: 1500, herbe: 11000, tapis: 66, fin: 95, grains: 640, ciel: 4096 };
  let qualite = memoire.lire('qualite') || 'auto', palier = qualite === 'legere' ? 3 : qualite === 'haute' ? 0 : +(memoire.lire('palier') || 0), L = 0, H = 0, pivot = false, etat = 'charge', enPause = false;
  function taille() { pivot = tactile && ['jeu', 'choc', 'ralenti'].includes(etat) && innerHeight > innerWidth; document.body.classList.toggle('tourne', pivot); const w = pivot ? innerHeight : innerWidth, h = pivot ? innerWidth : innerHeight, r = Math.min(devicePixelRatio || 1, [leger ? 1.75 : 2, 1.35, 1, .8][palier]); L = w; H = h; rendu.setPixelRatio(r); rendu.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dev?.taille(Math.round(w * r), Math.round(h * r)); const p = $('plan'), k = Math.min(2, devicePixelRatio || 1); p.width = w * k; p.height = h * k; }
  const changer = e => { etat = e; page.etat = enPause ? 'pause' : e; taille(); };
  const com = Decor.commun(Q.leger), pm = new T.PMREMGenerator(rendu); Q.rendu = rendu; Q.pm = pm; const essai = /[?&]essai/.test(location.search); if (essai) Q.ciel = 2048; const fx = Effets.creer(scene, Q.grains); await document.fonts?.load?.('800 40px "Saira Condensed"').catch(() => { });

  /* ---------- Un niveau ---------- */
  let n = 0, monde = null, S = null, P = null, aveugle = true, salve = null, arbres = new Map(), trace = [], anneaux = [], temoin = null, secoue = 0, tEtat = 0, fuite = 0, epave = false, dernier = null, rythme = 0;
  const J = { fx, cam, scene, cmd: { gaz: 0, dir: 0 }, temps: 0, e: null };
  const centreJ = () => J.e || (P?.ici ?? J.N.sites[P?.site || 0]);
  async function charger(i, premier) {
    n = i; page.niveau = i; const N = J.N = NIVEAUX[i]; if (monde) { J.G.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); scene.remove(J.G); monde.liberer(); monde = null; } P = null; J.e = null; temoin = null; epave = false; Son.drone(0); $('parole').hidden = true;
    const R = J.R = Terrain.creer(N.lieu); monde = await Decor.construire(scene, R, Q, N.lumiere, p => { if (premier) $('barre').style.width = p * 100 + '%'; }); J.G = new T.Group(); scene.add(J.G); Engins.reflets(monde.env, 1); fx.vider(); const ch = { jour: [1.25, '#fff4e2'], dore: [1.15, '#ffdcae'], aube: [1.05, '#ffd9c0'] }[N.lumiere]; fx.eclairer(...ch);
    /* Troncs, rangés par cases de 12 m. */
    arbres = new Map(); const m4 = new T.Matrix4(); monde.G.children.forEach(m => { if (!m.isInstancedMesh || !com.gP.includes(m.geometry)) return; for (let k = 0; k < m.count; k++) { m.getMatrixAt(k, m4); const x = m4.elements[12], z = m4.elements[14], c = Math.floor(x / 12) + ',' + Math.floor(z / 12); if (!arbres.has(c)) arbres.set(c, []); arbres.get(c).push([x, z]); } });
    J.ondes = Scenes.ondes(J.G, R); salve = Scenes.salves(J.G, R, fx, Son, (x, z) => Math.hypot(cam.position.x - x, cam.position.z - z)); anneaux = [0, 1, 2].map(() => { const m = Materiels.cercle(80, '#ff3a14', .9); J.G.add(m); return m; }); S = Scenes.monter(i, J); S.maj(.016, null); neuve = true; monde.tapis(centreJ().x, centreJ().z, true);
  }
  function gene(x, z, cap) {
    const e = J.e, U = e.g.userData, s = Math.sin(cap), c = Math.cos(cap), R = J.R; let k = Math.max(0, Math.abs(x - R.route(z)) - 82) + Math.max(0, R.Z0 - 20 - z) + Math.max(0, z - R.Z1 - 20);
    for (const l of [U.front || U.long, 0, -(U.long || 3.8)]) for (const t of [-1, 1]) { const X = x + s * l + c * t * .9, Z = z + c * l - s * t * .9; 
      for (const q of monde.batis) { const dx = X - q[0], dz = Z - q[1]; if (Math.hypot(dx, dz) > q[2] + 1) continue; const cs = Math.cos(q[5]), sn = Math.sin(q[5]), m = Math.min(q[3] / 2 + .3 - Math.abs(dx * cs - dz * sn), q[4] / 2 + .3 - Math.abs(dx * sn + dz * cs)); if (m > 0) k += m; } } return k;
  }
  /* Un arbre ralentit et craque, il ne bloque pas : on ne reste jamais coincé dans un bois. */
  let tCrac = 0; function froler(e, dt) { tCrac -= dt; const l = (e.g.userData.front || 3.8) * (e.v < 0 ? -1 : 1), s = Math.sin(e.cap), c = Math.cos(e.cap); let n = 0; for (const t of [-.8, .8]) { const X = e.x + s * l + c * t, Z = e.z + c * l - s * t, a = Math.floor(X / 12), b = Math.floor(Z / 12); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const [u, v] of arbres.get(i + ',' + j) || []) if (Math.hypot(X - u, Z - v) < 1) n = 1; } if (!n || Math.abs(e.v) < .5) return; e.v *= Math.exp(-dt * 5 * Math.max(0, 1 - 4 / Math.abs(e.v))); if (tCrac < 0) { tCrac = .7; Son.craque(); secoue = Math.max(secoue, .5); for (let i = 0; i < 12; i++) fx.jet({ x: e.x + s * l + Math.random() * 3 - 1.5, y: e.y + 2 + Math.random() * 3, z: e.z + c * l + Math.random() * 3 - 1.5, vy: -.6, vx: Math.random() - .5, f: 1, vie: 1.4, t0: .12, a: .9, dur: 1, c: '#56692f' }); } }
  let kAv = 0; const libre = (x, z, cap) => { const k = gene(x, z, cap); return k <= 0 || k <= kAv + 1e-4; };
  const avis = (t, c = '', d = 0) => { const p = document.createElement('p'); p.textContent = t; p.className = c; $('avis').append(p); while ($('avis').children.length > 2) $('avis').firstChild.remove(); setTimeout(() => p.remove(), d || 1700 + t.length * 45); }, vibrer = t => { if (tactile) try { navigator.vibrate?.(t); } catch { } };

  function lancer() {
    P = n === 0 ? Regles.radio() : n === 1 ? Regles.poste(J.N.sites) : Regles.canon(J.N); aveugle = !memoire.lire('vu' + n); trace = []; J.temps = 0; dernier = null; temoin = null; rythme = 0; enPause = false; $('avis').replaceChildren(); $('butT').textContent = J.N.but[0]; $('butS').textContent = J.N.but[1]; const nb = [RADIO.messages, POSTE.demandes, CANON.coups][n]; $('pas').innerHTML = '<i><u></u></i>'.repeat(nb); $('chrono').hidden = aveugle; tenu.clear(); orb.a = orb.h = 0; cles = ''; clesS = ''; changer('jeu'); neuve = true; Son.moteur(!!J.e); tPrec = performance.now();
  }

  /* ---------- Une avance du temps ---------- */
  function enregistrer() { const c = centreJ(), d = trace.at(-1); if (!d || P.t - d.t > .15) trace.push({ t: P.t, x: c.x, z: c.z, cap: J.e?.cap || 0 }); }
  function pasJeu(dt) {
    J.temps += dt; const e = J.e;
    if (e) { let c = J.cmd; if (n === 2 && P.etat !== 'route') { if (P.etat === 'pret' && Math.abs(c.gaz) > .5) P.replier(); c = { gaz: 0, dir: 0 }; } kAv = gene(e.x, e.z, e.cap); Conduite.avancer(e, c, dt, J.R.sol, libre); froler(e, dt); fx.rouler(e, dt, true); if (e.bloque && Math.abs(c.gaz) > .3) { tBloc += dt; if (tBloc > 1.2) { tBloc = -5; avis('Reculez un peu, puis contournez'); } } else tBloc = Math.max(0, tBloc - dt); Son.regler(e); }
    if (n === 0) P.pas(dt, J.parler, e); else if (n === 1) P.pas(dt); else P.pas(dt, e);
    enregistrer(); for (const v of P.evts.splice(0)) evenement(v); visuels(dt); if (!aveugle) tension(dt);
  }
  let tBloc = 0;
  function visuels(dt) {
    monde.animer(dt); S.maj(dt, P); const e = J.e; if (e) e.g.userData.maj?.({ d: e.d, braque: e.braque, susp: (x, z) => { const c = Math.cos(e.cap), s = Math.sin(e.cap); return borne(J.R.sol(e.x + s * z + c * x, e.z + c * z - s * x) - e.y - Math.tan(e.tangage) * z - Math.tan(e.roulis) * x, -.16, .2); } });
    J.ondes.pas(dt, !aveugle && etat === 'jeu'); const s = salve.pas(dt); if (s) secoue = Math.max(secoue, s); fx.pas(dt);
    if (epave && etat !== 'ralenti') { const q = Math.random() * 6.3, e = J.e || (o => ({ x: o.x + Math.sin(q) * 7, y: o.y - .6, z: o.z + Math.cos(q * 3) * 7 }))(S.camp.position); if (Math.random() < dt * 16) fx.jet({ x: e.x + Math.random() - .5, y: e.y + 1.8, z: e.z + Math.random() - .5, vx: .8, vy: 3.4, f: .3, vie: 3.4, t0: 1, t1: 5.5, a: .6, c: '#211d19' }); if (Math.random() < dt * 20) fx.jet({ x: e.x + Math.random() * 2 - 1, y: e.y + 1.4, z: e.z + Math.random() * 2 - 1, vy: 2.6, vie: .6, t0: .9, t1: 1.8, a: .9, c: '#ff8a2e' }); }
    /* Cercles de danger : visibles seulement avec le chronomètre. */
    const A = P && !aveugle && etat === 'jeu' ? P.menace.A.filter(a => !a.tombe) : []; anneaux.forEach((m, i) => { const a = A[i]; m.visible = !!a; if (a) { m.poser(J.R, a.x, a.z, DANGER, 1.5 + (a.reste < 8 ? Math.sin(J.temps * 12) * .5 : 0), .45); m.material.opacity = .9; } });
  }
  /* Battement de cœur : de plus en plus serré à l'approche du tir. */
  function tension(dt) { const m = P.menace.sur(centreJ()); if (!m || !P.fini && n === 1 && !P.ici) return; if ((rythme -= dt) < 0) { rythme = mele(.32, 1.1, borne(m.reste / DELAI, 0, 1)); Son.battement(m.reste < 6 ? 1.5 : 1); } }

  const CAUSE = { radio: 'On vous a entendu. Partez !', tir: 'Votre tir vous a trahi. Partez !', drone: 'Le drone a donné votre position' };
  function evenement(v) {
    const e = J.e; switch (v.t) {
      case 'repere': if (!aveugle) { Son.alarme(); vibrer(120); avis(Array.isArray(v.a.cause) ? 'Le poste est repéré. Déménagez !' : v.a.cause === 'tir' && P.sites > 1 ? 'Repéré. Partez !' : CAUSE[v.a.cause], 'mal'); } break;
      case 'recu': S.partir(v.n - 1); Son.valide(); avis(v.n < 4 ? `Message reçu, le ${['premier', 'deuxième', 'troisième'][v.n - 1]} camion part` : 'Tous les camions sont partis', 'bien'); if (v.n === 4) { $('butT').textContent = aveugle || !P.menace.sur(e) ? 'Messages passés' : 'Sortez du cercle'; $('butS').textContent = aveugle ? 'Attendez la réponse du convoi.' : 'Il faut encore partir d’ici.'; } break;
      case 'impact': salve.lancer(v.a.x, v.a.z, v.touche && e ? { x: e.x, z: e.z } : null); Son.sifflet(); if (!v.touche) { temoin = { a: v.a, t: 0 }; if (!P.fini) avis(v.d < DANGER + 12 ? 'De justesse !' : 'Le tir tombe là où vous étiez', 'bien'); } break;
      case 'perdu': dernier = { raison: v.raison, a: v.a, t: P.t }; memoire.ecrire('vu' + n, 1); tEtat = 0; Son.drone(0); if (v.raison === 'frappe') { fuite = 0; changer('choc'); Son.moteur(false); vibrer([200, 80, 300]); } else { conclure(); } break;
      case 'gagne': dernier = { gagne: true, t: P.t }; memoire.ecrire('vu' + n, 1); tEtat = 0; Son.valide(); changer('succes'); break;
      case 'ratee': Son.rate(); avis(`Trop tard : ${v.d.texte.toLowerCase()}`, 'mal'); break;
      case 'traitee': Son.valide(); break; case 'demande': Son.radio(); break;
      case 'route': case 'arrive': $('noir').classList.toggle('on', v.t === 'route'); if (v.t === 'arrive') { neuve = true; Son.corne(); } break;
      case 'demonte': Son.metal(); break; case 'installe': Son.metal(); if (n === 1) avis('Poste installé', 'bien'); break;
      case 'pret': Son.pret(); break; case 'parti': Son.clic(); if (P.reste) { $('butT').textContent = `Encore ${P.reste} coup${P.reste > 1 ? 's' : ''}`; $('butS').textContent = 'Rejoignez un autre emplacement.'; } else { $('butT').textContent = aveugle ? 'Mission de tir finie' : 'Partez vite'; $('butS').textContent = 'Éloignez-vous.'; } break;
      case 'coup': S.tirer(); Son.canon(); secoue = 1.6; vibrer(60); break;
      case 'drone': avis('Un drone ennemi vous cherche', 'mal', 3200); break; case 'vu': Son.alarme(); avis(aveugle ? 'Le drone vous suit' : 'Le drone vous suit : passez sous les arbres', 'mal', 3600); break; case 'semé': Son.valide(); avis('Le drone vous a perdu', 'bien'); break;
    }
  }

  /* ---------- Ralenti : la même scène, vue par l'adversaire ---------- */
  let film = null; const g2 = $('plan').getContext('2d'), pp = new T.Vector3();
  const en = t => { let i = 0; while (i < trace.length - 1 && trace[i + 1].t < t) i++; const a = trace[i], b = trace[Math.min(i + 1, trace.length - 1)], k = b.t > a.t ? borne((t - a.t) / (b.t - a.t), 0, 1) : 0; return { x: mele(a.x, b.x, k), z: mele(a.z, b.z, k), cap: a.cap + ecart(b.cap, a.cap) * k }; };
  function ralenti() {
    const a = dernier.a, tV = dernier.t - a.total, h0 = { x: a.x, z: a.z }; let t0 = tV; for (let i = trace.length - 1; i >= 0; i--) { if (trace[i].t > tV) continue; if (loin(trace[i], h0) > DANGER) break; t0 = trace[i].t; } const place = dernier.t - t0, noms = Array.isArray(a.cause) ? a.cause.map(k => ({ tel: 'les téléphones', groupe: 'le groupe électrogène', radio: 'la radio', sat: 'le satellite' })[k]) : [], liste = noms.length > 1 ? noms.slice(0, -1).join(', ') + ' et ' + noms.at(-1) : noms[0];
    dernier.place = place; const un = n === 1 ? `Vous aviez laissé allumé ${liste}.`.replace('allumé les', 'allumés les').replace('allumé la', 'allumée la') : a.cause === 'tir' ? 'Votre premier coup de canon s’est vu de très loin.' : a.cause === 'drone' ? 'Un drone vous a vu, arrêté à découvert.' : `Vous avez parlé à la radio sans changer de place.`;
    if (n === 1 && noms.length > 1) film = { un: `Tout ceci était allumé : ${liste}.` }; else film = { un };
    const E = [{ d: 3.6, k: 'emet', x: film.un }, { d: 3.4, k: 'serre', x: 'L’adversaire a trouvé d’où cela venait.' }, ...(a.cause === 'tir' ? [] : [{ d: 3.4, k: 'drone', x: a.cause === 'drone' ? 'Il a transmis votre position.' : 'Un drone est venu vérifier.' }]), { d: 4.2, k: 'temps', x: `${a.total < DELAI ? 'Une minute' : 'Deux minutes'} plus tard, vous étiez encore là.` }, { d: 2.6, k: 'frappe', x: 'Le tir est tombé.' }, { d: 4.2, k: 'sauf', x: 'Un peu plus loin, vous étiez sauf.' }];
    Object.assign(film, { E, i: -1, t: 0, a, tV, c: Math.sign(a.x - J.R.route(a.z)) || 1 }); salve.effacer(); salve.F.length = 0; fx.vider(); if (J.e) Materiels.calciner(J.e.g, false); if (S.camp) { Materiels.calciner(S.camp, false); S.abriter(false); } epave = false; if (!film.dr) { film.dr = Materiels.drone(); film.dr.visible = false; J.G.add(film.dr); } if (S.drone) S.drone.visible = false; placer(tV); neuve = true; changer('ralenti'); plan(0);
  }
  /* Seuls les matériels brûlent : les personnages quittent la scène. */
  function bruler() { S.abriter?.(true); Materiels.calciner(J.e ? J.e.g : S.camp); }
  function placer(t) { const e = J.e; if (!e) return; Object.assign(e, en(t)); e.v = 0; Conduite.poser(e, J.R.sol, 0, 1); }
  function plan(d) {
    const f = film; f.i += 1; f.t = 0; f.fait = 0; if (f.i >= f.E.length) { finFilm(); return; } $('recitT').textContent = f.E[f.i].x; $('recitC').hidden = !['temps', 'frappe'].includes(f.E[f.i].k); Son.clic();
  }
  function finFilm() { $('plan').getContext('2d').clearRect(0, 0, 1e4, 1e4); if (film?.dr) { J.G.remove(film.dr); film.dr = null; } if (J.e) placer(dernier.t); epave = true; bruler(); neuve = true; Son.drone(0); conclure(); }
  function pasFilm(dt) {
    const f = film, E = f.E[f.i]; f.t += dt; const k = borne(f.t / E.d, 0, 1); J.temps += dt; monde.animer(dt); const s = salve.pas(dt); if (s) secoue = Math.max(secoue, s * .5); fx.pas(dt); if (S.camp) { S.camp.updateMatrixWorld(true); } J.ondes.pas(dt, false); anneaux.forEach(m => { m.visible = false; });
    if (E.k === 'drone') { f.dr.visible = true; const x = f.a.x + mele(-95, -10, lisse(0, 1, k)), z = f.a.z + mele(70, 6, lisse(0, 1, k)); f.dr.position.set(x, J.R.sol(f.a.x, f.a.z) + 34, z); f.dr.rotation.y = Math.atan2(85, -64); Son.drone(.09 * k); } else if (f.dr) { if (E.k !== 'temps') f.dr.visible = false; Son.drone(0); }
    if (E.k === 'temps') { const q = lisse(.05, .9, k); placer(f.tV + q * f.a.total); $('recitC').textContent = affiche(f.a.total * (1 - q)); if ((rythme -= dt) < 0) { rythme = mele(.5, .16, k); Son.battement(1 + k * .6); } }
    if (E.k === 'frappe' && !f.fait) { f.fait = 1; $('recitC').textContent = '0:00'; const p = J.e ? { x: J.e.x, z: J.e.z } : f.a; salve.lancer(f.a.x, f.a.z, p); Son.sifflet(); }
    if (f.t >= E.d) plan();
  }
  /* Dessin par-dessus l'image : portée des ondes, étau, zone de danger, sortie. */
  function cercleP(x, z, r, c, l, tirets, plein) { g2.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * 6.2832, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; pp.set(X, J.R.sol(X, Z) + .4, Z).project(cam); g2[i ? 'lineTo' : 'moveTo']((pp.x + 1) / 2 * L, (1 - pp.y) / 2 * H); } g2.setLineDash(tirets || []); if (plein) { g2.fillStyle = plein; g2.fill(); } g2.strokeStyle = c; g2.lineWidth = l; g2.stroke(); g2.setLineDash([]); }
  const surEcran = (x, z, h = .4) => { pp.set(x, J.R.sol(x, z) + h, z).project(cam); return [(pp.x + 1) / 2 * L, (1 - pp.y) / 2 * H]; };
  function dessinFilm() {
    const f = film, E = f?.E[f.i]; if (!E) return; const r = $('plan').width / L, a = f.a, p = J.e || a, k = borne(f.t / E.d, 0, 1), O = '#ff7a35', W = Math.max(3, H * .007); g2.setTransform(r, 0, 0, r, 0, 0); g2.clearRect(0, 0, L, H); g2.lineJoin = 'round';
    if (E.k === 'emet') for (let i = 0; i < 4; i++) { const q = (f.t * .45 + i / 4) % 1; g2.globalAlpha = (1 - q) * Math.min(1, f.t * 2); cercleP(p.x, p.z, 5 + q * 78, '#ffc04d', W); } g2.globalAlpha = 1;
    if (E.k === 'serre') cercleP(a.x, a.z, mele(120, 9, lisse(0, .85, k)), O, W * 1.4);
    if (['drone', 'temps'].includes(E.k)) { cercleP(p.x, p.z, 9, O, W * 1.4); const [x, y] = surEcran(p.x, p.z), q = H * .085; g2.strokeStyle = O; g2.lineWidth = W; for (const [u, v] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { g2.beginPath(); g2.moveTo(x + u * q, y + v * q); g2.lineTo(x + u * q * 1.6, y + v * q * 1.6); g2.stroke(); } if (E.k === 'drone' && f.dr?.visible) { const [u, v] = (pp.copy(f.dr.position).project(cam), [(pp.x + 1) / 2 * L, (1 - pp.y) / 2 * H]); g2.globalAlpha = .7; g2.beginPath(); g2.setLineDash([10, 9]); g2.moveTo(u, v); g2.lineTo(x, y); g2.stroke(); g2.setLineDash([]); g2.globalAlpha = 1; } }
    if (['temps', 'frappe'].includes(E.k)) cercleP(a.x, a.z, DANGER, '#ff4a1f', W * 1.2, null, `rgba(255,60,20,${.1 + .12 * k})`);
    if (E.k === 'sauf') { cercleP(a.x, a.z, DANGER, '#ff4a1f', W, null, 'rgba(255,60,20,.2)'); const s = -f.c, X = a.x + s * 58, Z = a.z + 6, q = lisse(0, .45, k), [x0, y0] = surEcran(p.x, p.z), [x1, y1] = surEcran(mele(p.x, X, q), mele(p.z, Z, q)), ang = Math.atan2(y1 - y0, x1 - x0); g2.strokeStyle = g2.fillStyle = '#8ff07a'; g2.lineWidth = W * 1.6; g2.beginPath(); g2.moveTo(x0, y0); g2.lineTo(x1, y1); g2.stroke(); g2.beginPath(); for (const d of [0, 2.5, -2.5]) g2.lineTo(x1 + Math.cos(ang + d) * W * 5, y1 + Math.sin(ang + d) * W * 5); g2.fill(); if (q >= 1) cercleP(X, Z, 12, '#8ff07a', W * 1.3, null, 'rgba(120,240,100,.22)'); }
  }

  /* ---------- Fin ---------- */
  const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 14 12 5l10 9v7L12 12 2 21z"/></svg>', chevrons = k => [0, 1, 2].map(i => CHEVRON.replace('<svg', `<svg class="${i < k ? 'pleine' : ''}"`)).join('');
  function conclure() {
    const N = J.N, G = dernier.gagne, k = G ? Regles.chevrons(n, P) : 0; if (k > note(n)) memoire.ecrire('m' + n, JSON.stringify({ etoiles: k })); Son.moteur(false); Son.drone(0); Son.fin(G); $('titreFin').textContent = G ? 'Vous êtes resté en vie' : dernier.raison === 'ordres' ? 'Plus personne ne vous entend' : 'Vous avez été détruit'; $('etoiles').innerHTML = G ? chevrons(k) : ''; $('etoiles').hidden = !G;
    $('mention').textContent = G ? ['Les quatre camions sont partis.', P.ratees ? `${P.traitees} réponses données, ${P.ratees} arrivée${P.ratees > 1 ? 's' : ''} trop tard.` : 'Toutes les demandes ont eu une réponse.', `Quatorze coups tirés depuis ${P.sites} emplacements.`][n] : dernier.raison === 'ordres' ? 'Quatre demandes sont restées sans réponse. Se taire tout à fait n’aide personne : il faut choisir.' : `Vous êtes resté ${duree(dernier.place)} au même endroit.`;
    $('leconFin').textContent = N.lecon; $('savoirFin').textContent = N.savoir; const suivant = G && n < 2; $('suite').textContent = suivant ? 'Niveau suivant' : G ? 'Rejouer' : aveugle ? 'Réessayer, avec le chronomètre' : 'Réessayer'; $('suite').onclick = suivant ? () => choisir(n + 1, true) : () => recommencer(aveugle && !G); $('encore').hidden = !suivant; $('revoir').hidden = !dernier.a; changer('fin'); dessinNiveaux();
  }

  /* ---------- Caméra ---------- */
  const orb = { a: 0, h: 0, t: 0, tenu: false }, cible = new T.Vector3(), vise = new T.Vector3(), lv = new T.Vector3(); let neuve = true, horloge = 0, capL = 0;
  function camera(dt) {
    horloge += dt; secoue *= Math.exp(-dt * 3.4); const e = J.e, c = centreJ(), y = J.R.sol(c.x, c.z); let fov = 50, dur = 6; if (!orb.tenu && (orb.t -= dt) < 0 && n !== 1) { orb.a = vers(orb.a, 0, 1.4, dt); orb.h = vers(orb.h, 0, 1.4, dt); } if (neuve) capL = e?.cap || 0; capL += ecart(e?.cap || 0, capL) * (1 - Math.exp(-dt * 2.6));
    const menu = ['accueil', 'consigne', 'charge'].includes(etat);
    if (etat === 'ralenti') { const a = film.a, k = Math.max(1, 1.5 / cam.aspect); cible.set(a.x + film.c * 6, y + (118 - film.i * 3) * k, a.z - 46 * k); vise.set(a.x, y, a.z + 4); fov = 46; dur = 2.2; }
    else if (n === 1) { const s = P?.site || 0, a = [2.5, 3.6, .55][s] + orb.a + Math.sin(horloge * .07) * .12 + (menu ? horloge * .02 : 0), d = (menu ? 27 : etat === 'fin' ? 32 : 31) * (L < H ? 1.5 : 1); cible.set(c.x + Math.sin(a) * d, y + (menu ? 9 : 15.5) + orb.h * 14, c.z + Math.cos(a) * d); vise.set(c.x, y + 1.5, c.z); fov = 46; dur = 4; if (etat === 'choc') { cible.y += 7; fov = 52; } }
    else if (menu) { const a = capL + (n === 2 ? 2.35 : 2.45) + Math.sin(horloge * .1) * .3, d = (n === 2 ? 15.5 : 10.5) * (L < H ? 1.5 : 1); cible.set(e.x + Math.sin(a) * -d * -1, y + 2.5, e.z + Math.cos(a) * d); vise.set(e.x, y + (n === 2 ? 2 : 1.6), e.z); fov = 42; dur = 3; }
    else if (etat === 'choc' || etat === 'fin' || etat === 'succes') { const a = capL + 2.5 + horloge * .05, d = etat === 'succes' ? 19 : 24; cible.set(e.x + Math.sin(a) * d, y + (etat === 'choc' ? 9 : 7), e.z + Math.cos(a) * d); vise.set(e.x, y + 1.6, e.z); fov = 50; dur = etat === 'choc' ? 5 : 2.4; }
    else { const pose = n === 2 && P.etat !== 'route', a = capL + orb.a + (pose ? -.75 : 0), d = n === 2 ? pose ? 17 : 16.5 : 11.5, h = (n === 2 ? 7.4 : 5.4) + orb.h * 12; cible.set(e.x - Math.sin(a) * d, e.y + Math.max(1.2, h), e.z - Math.cos(a) * d); vise.set(e.x + Math.sin(a) * 6, e.y + (pose ? 3 : 1.4), e.z + Math.cos(a) * 6); fov = 54 + Math.abs(e.v) * .5; dur = pose ? 3 : 7; }
    const s0 = J.R.sol(cible.x, cible.z) + 1.2; if (cible.y < s0) cible.y = s0; if (neuve) { cam.position.copy(cible); lv.copy(vise); cam.fov = fov; neuve = false; } else { cam.position.lerp(cible, 1 - Math.exp(-dt * dur)); lv.lerp(vise, 1 - Math.exp(-dt * dur * 1.3)); cam.fov = vers(cam.fov, fov * (L < H ? 1.25 : 1), 4, dt); } cam.lookAt(lv); const q = secoue * .016; if (q > .0004) { cam.rotateX(Math.sin(horloge * 71) * q); cam.rotateZ(Math.sin(horloge * 39) * q); }
    if (menu) { if (L > H) cam.setViewOffset(L, H, -.23 * L, 0, L, H); else cam.setViewOffset(L, H, 0, .24 * H, L, H); } else if (cam.view?.enabled) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }

  /* ---------- Commandes ---------- */
  const tenu = new Set(), TOUCHE = { ArrowLeft: 'g', ArrowRight: 'd', ArrowUp: 'av', ArrowDown: 'ar' }, LETTRE = { z: 'av', w: 'av', s: 'ar', q: 'g', a: 'g', d: 'd' }, manche = { id: null, x: 0, y: 0, ox: 0, oy: 0 }; J.parler = false;
  const local = v => pivot ? [v.clientY, innerWidth - v.clientX] : [v.clientX, v.clientY];
  function appuyer() { if (etat !== 'jeu' || enPause) return; if (n === 0) { if (Math.abs(J.e.v) > 1 && !J.parler) avis('Arrêtez-vous pour parler'); J.parler = true; } else if (n === 2) { if (P.action) { Son.clic(); P.agir(); } else if (P.etat === 'route' && P.reste) avis(P.la?.utilise ? 'Cet emplacement est déjà connu de l’ennemi' : P.la ? 'Arrêtez-vous d’abord' : 'Rejoignez un emplacement orange'); } $('action').classList.add('tenu'); }
  const relacher = () => { J.parler = false; $('action').classList.remove('tenu'); };
  addEventListener('keydown', v => {
    if (v.ctrlKey || v.metaKey || v.altKey) return; const k = (v.key || '').toLowerCase(), r = TOUCHE[v.code] || LETTRE[k];
    if (etat === 'jeu') { if (k === 'p' || k === 'escape') { pauser(!enPause); return; } if (enPause) return; if (r && n !== 1) { tenu.add(r); v.preventDefault(); } if (v.code === 'Space' && n !== 1) { v.preventDefault(); if (!v.repeat) appuyer(); } if (v.repeat) return; if (k === 'r' && n === 2) P.replier(); if (n === 1) { const q = Object.keys(SOURCES)[+k - 1]; if (q) sonder(q); if (k === 'm') demenager(); } }
    else if (etat === 'ralenti' && (k === 'escape' || k === 'enter')) finFilm(); else if (etat === 'consigne' && k === 'escape') changer('accueil');
  });
  addEventListener('keyup', v => { const r = TOUCHE[v.code] || LETTRE[(v.key || '').toLowerCase()]; if (r) tenu.delete(r); if (v.code === 'Space') relacher(); }); addEventListener('blur', () => { tenu.clear(); relacher(); if (etat === 'jeu' && !J.manuel) pauser(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden && etat === 'jeu' && !J.manuel) pauser(true); });
  $('action').addEventListener('pointerdown', v => { v.preventDefault(); try { $('action').setPointerCapture(v.pointerId); } catch { } appuyer(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('action').addEventListener(t, relacher); $('replier').onclick = () => P?.replier?.();
  const zm = $('zoneM'), tige = (x, y) => { $('tige').style.transform = `translate(${x * 34}px,${y * 34}px)`; }; zm.addEventListener('pointerdown', v => { if (manche.id !== null) return; const [x, y] = local(v); Object.assign(manche, { id: v.pointerId, ox: x, oy: y, x: 0, y: 0 }); zm.setPointerCapture(v.pointerId); $('manche').classList.add('tenu'); }); zm.addEventListener('pointermove', v => { if (v.pointerId !== manche.id) return; const [x, y] = local(v); manche.x = borne((x - manche.ox) / 52, -1, 1); manche.y = borne((y - manche.oy) / 52, -1, 1); tige(manche.x, manche.y); }); const lacher = v => { if (v.pointerId !== manche.id) return; manche.id = null; manche.x = manche.y = 0; tige(0, 0); $('manche').classList.remove('tenu'); }; zm.addEventListener('pointerup', lacher); zm.addEventListener('pointercancel', lacher);
  let gl = null; vue.addEventListener('pointerdown', v => { const [x, y] = local(v); gl = { id: v.pointerId, x, y }; orb.tenu = true; }); addEventListener('pointermove', v => { if (!gl || v.pointerId !== gl.id) return; const [x, y] = local(v); orb.a -= (x - gl.x) * .006; orb.h = borne(orb.h + (y - gl.y) * .004, -.5, 1); gl.x = x; gl.y = y; }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, v => { if (gl && v.pointerId === gl.id) { gl = null; orb.tenu = false; orb.t = 1.6; } });
  function commandes() { const c = J.cmd; c.gaz = (tenu.has('av') ? 1 : 0) - (tenu.has('ar') ? 1 : 0); c.dir = (tenu.has('d') ? 1 : 0) - (tenu.has('g') ? 1 : 0); if (manche.id !== null) { const z = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84; c.gaz = -z(manche.y); c.dir = z(manche.x) * (c.gaz < -.1 ? 1 : 1); if (!c.gaz && Math.abs(c.dir) > .5) c.gaz = .5; } if (J.forcer) Object.assign(c, J.forcer); }

  /* ---------- Interface ---------- */
  const texte = (i, t) => { const q = typeof i === 'string' ? $(i) : i; if (q.textContent !== t) q.textContent = t; }; const bulles = Array.from({ length: 7 }, () => { const d = document.createElement('div'); d.className = 'repere'; d.hidden = true; d.innerHTML = '<svg viewBox="0 0 26 22"><path d="M3 2h20L13 20z"/></svg><span></span>'; $('reperes').append(d); return d; });
  function reperes(M) { bulles.forEach((b, i) => { const m = M[i]; b.hidden = !m; if (!m) return; pp.set(m.x, J.R.sol(m.x, m.z) + (m.h || 3), m.z).applyMatrix4(cam.matrixWorldInverse); const dos = pp.z > 0; pp.applyMatrix4(cam.projectionMatrix); let x = pp.x, y = pp.y; if (dos) { x = -x; y = -.5; } const bord = dos ? Math.sign(x || 1) * .74 : borne(x, -.74, .74); b.style.transform = `translate(${(bord + 1) / 2 * L}px,${(1 - borne(y, -.35, .34)) / 2 * H}px)`; b.style.setProperty('--c', m.c || 'var(--orange)'); texte(b.lastChild, m.t); }); }
  let cles = '', clesS = '';
  function interfaceJeu() {
    const e = J.e, c = centreJ(), part = [() => P.faits + P.dit1 / RADIO.duree, () => P.traitees, () => P.tires][n](); [...$('pas').children].forEach((q, i) => { q.firstChild.style.width = borne(part - i, 0, 1) * 100 + '%'; });
    /* Chronomètre : calme, danger ou à l'abri. */
    if (!aveugle) {
      const m = P.menace.sur(n === 1 ? P.ici : c), p = P.menace.prochaine, k = $('chrono'); let cl = 'calme', t = '', v = '';
      if (m) { cl = 'danger' + (m.reste < 8 ? ' presse' : ''); t = 'Tir sur votre position dans'; v = affiche(m.reste); } else if (p) { cl = 'sauf'; t = 'À l’abri. Le tir tombera dans'; v = affiche(p.reste); } else t = n === 0 ? P.rep > 0 ? 'On vous écoute' : 'Personne ne vous a repéré' : n === 1 ? P.rep > .6 ? 'Presque repéré' : P.debit > .03 ? 'Vous êtes bruyant' : P.debit ? 'Vous êtes discret' : 'Silence' : P.drone.suit ? 'Un drone vous suit' : 'Personne ne vous a repéré';
      if (k.className !== cl) k.className = cl; texte('chronoT', t); if (v) texte('chronoV', v); $('jauge').hidden = n === 2; $('jauge').firstChild.style.width = (P.rep || 0) * 100 + '%'; $('jauge').classList.toggle('haut', P.rep > .6); if (n === 0 && P.faits >= 4 && m) texte('butT', 'Sortez du cercle');
    }
    const M = [];
    if (n === 0) { $('action').hidden = P.faits >= 4; $('action').classList.toggle('non', Math.abs(e.v) > 1); texte('actionT', 'Parler'); const q = $('parole'); q.hidden = !(P.dit1 > 0 && P.faits < 4); if (!q.hidden) { const mots = J.N.paroles[P.faits], i = Math.floor(P.dit1 / RADIO.duree * mots.length); q.innerHTML = mots.slice(0, i) + '<i>' + mots.slice(i) + '</i>'; } }
    if (n === 2) { const a = P.action; $('action').hidden = !['route', 'pret', 'tir'].includes(P.etat) || !P.reste && P.etat !== 'pret'; $('action').classList.toggle('non', !a); texte('actionT', P.etat === 'route' ? 'S’installer' : a || 'Tirer'); $('replier').hidden = P.etat !== 'pret' || !P.reste; if (P.etat !== 'route') { texte('butT', P.reste ? `Encore ${P.reste} coup${P.reste > 1 ? 's' : ''}` : 'Dernier coup parti'); texte('butS', { installe: 'Le canon se met en place.', replie: 'Le canon se replie.' }[P.etat] || (P.reste ? 'Tirez, ou repartez quand vous voulez.' : 'Repartez.')); }
      if (P.etat === 'route') { if (P.reste) texte('butS', P.drone.suit ? 'Semez le drone avant de vous installer.' : P.tires ? 'Rejoignez un autre emplacement.' : J.N.but[1]); if (P.drone.suit) P_abris(M, e); else if (P.reste) P.S.filter(s => !s.utilise).sort((a, b) => loin(a, e) - loin(b, e)).slice(0, 2).forEach(s => { const d = loin(s, e); if (d > 12) M.push({ x: s.x, z: s.z, h: 4, t: `Emplacement, ${Math.round(d / 5) * 5} m` }); }); } }
    if (n === 1) posteUI(M); reperes(M); temoinUI();
  }
  const P_abris = (M, e) => { const s = J.N.abris.slice().sort((a, b) => loin(a, e) - loin(b, e))[0]; M.push({ x: s.x, z: s.z, h: 9, c: 'var(--sauf)', t: loin(s, e) < CANON.abri ? 'Sous les arbres, attendez' : `Abri sous les arbres, ${Math.round(loin(s, e) / 5) * 5} m` }); };
  function sonder(k) { if (P?.etat !== 'pret') return; P.basculer(k); Son.clic(); clesS = ''; } function demenager() { if (P.moto > 0) { avis('Attendez le retour de la moto'); return; } P.demenager(); clesS = cles = ''; }
  function posteUI(M) {
    const pret = P.etat === 'pret', k = P.file.map(d => d.n + d.etat).join() + P.etat + (P.moto > 0) + !!P.envoi; if (k !== cles) { cles = k; $('demandes').replaceChildren(...P.file.slice(0, 4).map(d => { const b = document.createElement('div'); b.className = 'dem' + (d.etat === 'attente' ? '' : ' cours'); b.innerHTML = `<p>${d.texte}</p>${d.etat === 'attente' ? `<div><button>${SOURCES[d.moyen].court}</button><button>Moto</button></div>` : ''}<i><u></u></i>`; const [o, m] = b.querySelectorAll('button'); if (o) { o.disabled = !pret || !!P.envoi; m.disabled = !pret || P.moto > 0; o.onclick = () => { if (P.repondre(d, 'ondes')) Son.radio(); clesS = ''; }; m.onclick = () => { if (P.repondre(d, 'moto')) Son.clic(); }; } return b; })); }
    [...$('demandes').children].forEach((b, i) => { const d = P.file[i]; if (!d) return; b.querySelector('u').style.width = (d.etat === 'attente' ? d.reste / POSTE.patience : d.fait) * 100 + '%'; b.classList.toggle('vite', d.etat === 'attente' && d.reste < 9); });
    const s = Object.keys(SOURCES).map(q => +P.src[q]).join('') + P.etat; if (s !== clesS) { clesS = s; $('sources').replaceChildren(...Object.entries(SOURCES).map(([q, o]) => { const b = document.createElement('button'); b.setAttribute('aria-pressed', P.src[q]); b.innerHTML = `<span>${o.nom}</span><em>${P.src[q] ? 'Allumé' : 'Éteint'}</em>`; b.disabled = !pret; b.onclick = () => sonder(q); return b; })); }
    const D = $('demenager'), m = P.menace.sur(P.ici); D.disabled = !pret; D.classList.toggle('urgent', pret && !aveugle && !!m && m.reste < 14); const t = pret ? 'Déménager' : P.etat === 'demonte' ? 'On démonte' : P.etat === 'monte' ? 'On installe' : 'En route', u = pret ? P.moto > 0 ? 'La moto n’est pas rentrée' : 'Démontage : 40 secondes' : `encore ${Math.ceil((POSTE[P.etat] - P.p) * ACCEL)} s`; if (D.dataset.t !== t + u) { D.dataset.t = t + u; D.innerHTML = `${t}<small>${u}</small>`; }
  }
  /* Petite image dans l'image : le tir tombe là où l'on n'est plus. */
  const PIP = { x: 0, y: 0, l: 0, h: 0 }; function temoinUI() { const v = !!temoin && !!dev && etat === 'jeu'; $('temoin').hidden = !v; if (!v) return; PIP.l = Math.round(Math.min(L * .24, 330)); PIP.h = Math.round(PIP.l * .56); PIP.x = Math.round(L - PIP.l - 16 - (n === 1 ? L * .27 : 0)); PIP.y = n === 1 ? Math.round(H * .5) : 74; const s = $('temoin').style; s.left = PIP.x + 'px'; s.top = PIP.y + 'px'; s.width = PIP.l + 'px'; s.height = PIP.h + 'px'; }

  function pauser(v) { if (etat !== 'jeu') return; enPause = v; page.etat = v ? 'pause' : etat; if (v) { Son.moteur(false); Son.drone(0); tenu.clear(); relacher(); } else { Son.moteur(!!J.e); tPrec = performance.now(); } }
  function dessinNiveaux() { $('niveaux').replaceChildren(...NIVEAUX.map((N, i) => { const b = document.createElement('button'); b.innerHTML = `<b>${i + 1}</b><span>${N.nom}</span><span class="chev">${chevrons(note(i))}</span>`; b.setAttribute('aria-pressed', i === n); b.onclick = () => choisir(i); return b; })); $('resume').textContent = NIVEAUX[n].texte; }
  let occupe = false, voulu = null, sali = false; const attendre = t => new Promise(r => setTimeout(r, t));
  async function recharger(i) { occupe = true; $('noir').classList.add('on'); await attendre(260); await charger(i); sali = false; occupe = false; $('noir').classList.remove('on'); }
  async function choisir(i, jouer) { if (occupe) { voulu = i; return; } enPause = false; if (i !== n || sali) { n = i; dessinNiveaux(); if (etat !== 'fin') changer('accueil'); await recharger(i); while (voulu !== null && voulu !== n) { const v = voulu; voulu = null; await recharger(v); } voulu = null; dessinNiveaux(); } if (jouer) consigne(); else changer('accueil'); }
  function consigne() { const N = J.N, vu = !!memoire.lire('vu' + n); $('cNom').textContent = N.nom; $('cTexte').textContent = N.texte; $('cCmd').innerHTML = N.consignes.map(([k, d, x]) => `<li><kbd class="souris">${k}</kbd><kbd class="doigt">${d}</kbd><span>${x}</span></li>`).join(''); $('cRegle').hidden = $('cTemps').hidden = !vu; $('cRegle').firstChild.textContent = N.regle; $('cRegle').lastChild.textContent = N.astuce; changer('consigne'); neuve = true; $('partir').focus?.({ preventScroll: true }); }
  async function recommencer(explique) { enPause = false; $('avis').replaceChildren(); await recharger(n); if (explique) consigne(); else partir(); } const partir = () => { sali = true; lancer(); };
  const accueil = async () => { enPause = false; Son.moteur(false); const i = n; changer('accueil'); neuve = true; await recharger(i); dessinNiveaux(); neuve = true; };
  $('jouer').onclick = () => { if (occupe) return; Son.ouvrir(); consigne(); }; $('partir').onclick = () => { Son.ouvrir(); partir(); }; $('cRetour').onclick = () => changer('accueil'); $('pause').onclick = () => pauser(true); $('reprendre').onclick = () => pauser(false); $('relancer').onclick = $('encore').onclick = () => recommencer(); $('quitter').onclick = $('retour').onclick = accueil; $('demenager').onclick = demenager; $('passer').onclick = finFilm; $('revoir').onclick = () => ralenti(); $('reglages').onclick = () => { $('panneau').hidden = false; }; $('fermer').onclick = () => { $('panneau').hidden = true; };
  $('effacer').onclick = () => { for (let i = 0; i < 3; i++) { memoire.oter('m' + i); memoire.oter('vu' + i); } $('panneau').hidden = true; choisir(0); dessinNiveaux(); }; const libelles = () => { document.querySelectorAll('.son').forEach(b => { b.textContent = Son.muet ? 'Son coupé' : 'Son activé'; }); $('qual').textContent = { auto: 'Image automatique', haute: 'Image haute', legere: 'Image légère' }[qualite]; }; document.querySelectorAll('.son').forEach(b => { b.onclick = () => { Son.ouvrir(); Son.basculer(); libelles(); }; }); $('qual').onclick = () => { qualite = { auto: 'haute', haute: 'legere', legere: 'auto' }[qualite]; memoire.ecrire('qualite', qualite); palier = qualite === 'legere' ? 3 : 0; taille(); libelles(); }; libelles();
  if (/^https?:/.test(location.protocol)) $('collection').hidden = false; if (/iPhone/.test(navigator.userAgent) && !navigator.standalone) $('astuce').hidden = false;

  /* ---------- Boucle ---------- */
  let tPrec = performance.now(), lents = 0, vus = 0; const pS = new T.Vector3();
  function image(dt) {
    commandes(); if (enPause) return; tEtat += dt; if (temoin && (temoin.t += dt) > 3.6) temoin = null;
    if (etat === 'jeu') pasJeu(dt);
    else if (etat === 'choc') { const k = tEtat < .5 ? .35 : tEtat < 2.4 ? .45 : 1; J.temps += dt * k; visuels(dt * k); if (!epave && tEtat > .95) { epave = true; bruler(); } if (tEtat > 3.6) ralenti(); }
    else if (etat === 'ralenti') pasFilm(dt); else { J.temps += dt; visuels(dt); if (etat === 'succes' && tEtat > 2.4) conclure(); }
    camera(dt); const c = centreJ(); monde.herbe.count = Math.round(Q.herbe * [1, .75, .5, .35][palier]); scene.fog.near = etat === 'ralenti' ? 500 : monde.amb[1]; monde.suivre(pS.set(c.x, J.R.sol(c.x, c.z), c.z), cam, dt, etat === 'ralenti' ? 70 : 34); if (etat === 'jeu') interfaceJeu(); if (etat === 'ralenti') dessinFilm();
  }
  function dessiner() {
    if (!dev) { rendu.render(scene, cam); return; } const u = dev.u.soleil.value; pS.copy(monde.S).multiplyScalar(500).add(cam.position).applyMatrix4(cam.matrixWorldInverse); if (pS.z < 0 && !monde.gris) { pS.applyMatrix4(cam.projectionMatrix); u.set(pS.x * .5 + .5, pS.y * .5 + .5, (1 - lisse(1, 1.9, Math.max(Math.abs(pS.x), Math.abs(pS.y)))) * (leger && palier > 1 ? 0 : 1)); dev.u.teinte.value.copy(monde.soleil.color); } else u.z = 0; dev.dessiner(scene, cam);
    if (temoin && etat === 'jeu' && PIP.l) { const a = temoin.a, y = J.R.sol(a.x, a.z), k = .6 + temoin.t * .04; camT.aspect = PIP.l / PIP.h; camT.updateProjectionMatrix(); camT.position.set(a.x + Math.sin(k) * 58, y + 24, a.z + Math.cos(k) * 58); camT.lookAt(a.x, y + 3, a.z); camT.updateMatrixWorld(); const au = rendu.shadowMap.autoUpdate; rendu.shadowMap.autoUpdate = false; dev.fenetre('temoin', scene, camT, PIP.x, H - PIP.y - PIP.h, PIP.l, PIP.h); rendu.shadowMap.autoUpdate = au; }
  }
  function boucle(t) { if (J.manuel) return; requestAnimationFrame(boucle); const dt = Math.min(.05, Math.max(.001, (t - tPrec) / 1000)); if (monde && !occupe) { image(dt); dessiner(); if (qualite === 'auto' && etat === 'jeu' && !enPause) { vus++; if (t - tPrec > 27) lents++; if (vus > 150) { if (lents > 75 && palier < 3) { palier++; memoire.ecrire('palier', palier); taille(); } vus = lents = 0; } } } tPrec = t; }
  window.DEUX = { J, T, cam, charger, choisir, image, dessiner, changer, taille, memoire, orb, partir, conclure, ralenti, monde: () => monde, libre, get P() { return P; }, get etat() { return etat; }, get film() { return film; }, get aveugle() { return aveugle; }, get S() { return S; }, set neuve(v) { neuve = v; } };
  addEventListener('resize', taille); taille(); let dep = [0, 1, 2].findIndex(i => !note(i)); if (dep < 0) dep = 0; n = dep; await charger(dep, true); dessinNiveaux(); changer('accueil'); neuve = true; if (essai) J.manuel = true; else requestAnimationFrame(boucle);
})();
