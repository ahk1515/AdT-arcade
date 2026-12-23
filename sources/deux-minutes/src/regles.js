/* ===== RÈGLES : repérage, compte à rebours, trois situations =====
   Aucun affichage ici. Durées, portées et vitesses sont inventées et accélérées : 1 seconde de jeu vaut 5 secondes. */
const Regles = (() => {
  const { borne } = Outils;
  const DELAI = 24, ACCEL = 5, DANGER = 38;        // deux minutes affichées ; rayon dangereux, en mètres
  const loin = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  /* Chaque fois que le joueur est repéré, un tir part vers l'endroit où il était. */
  function menace() {
    const A = [];
    return {
      A,
      signaler(x, z, cause, delai = DELAI) { const d = A.find(a => !a.tombe && loin(a, { x, z }) < DANGER * .8); if (d) { if (delai < d.reste) { d.reste = delai; d.cause = cause; } return null; } const a = { x, z, cause, reste: delai, total: delai, tombe: false }; A.push(a); return a; },
      /* La menace la plus proche dans le temps pour qui se trouve là. */
      sur(p, marge = 0) { let m = null; if (p) for (const a of A) if (!a.tombe && loin(a, p) < DANGER + marge && (!m || a.reste < m.reste)) m = a; return m; },
      get prochaine() { let m = null; for (const a of A) if (!a.tombe && (!m || a.reste < m.reste)) m = a; return m; },
      pas(dt, p, evts) { for (const a of A) if (!a.tombe && (a.reste -= dt) <= 0) { a.tombe = true; const d = p ? loin(a, p) : 1e3; evts.push({ t: 'impact', a, d, touche: d < DANGER }); } },
    };
  }

  /* Socle commun : temps, événements, fin. */
  function partie(o) { return Object.defineProperties({ t: 0, evts: [], menace: menace(), fini: null, dit: {}, perdre(raison, a) { if (!this.fini) { this.fini = { gagne: false, raison, a }; this.evts.push({ t: 'perdu', raison, a }); } }, gagner() { if (!this.fini) { this.fini = { gagne: true }; this.evts.push({ t: 'gagne' }); } }, frapper(dt, p) { const n = this.evts.length; this.menace.pas(dt, p, this.evts); for (let i = n; i < this.evts.length; i++) if (this.evts[i].touche) this.perdre('frappe', this.evts[i].a); } }, Object.getOwnPropertyDescriptors(o)); }

  /* ---------- 1. La radio ---------- */
  const RADIO = { messages: 4, duree: 8, ecoute: 5.5, pause: 1.1, neuf: 45 };
  function radio() {
    return partie({
      faits: 0, dit1: 0, attente: 0, rep: 0, lieu: null, parle: false, cumul: 0,
      /* e : véhicule ; parler : bouton tenu. On n'émet qu'à l'arrêt. */
      pas(dt, parler, e) {
        if (this.fini) return; this.t += dt; const p = { x: e.x, z: e.z }; if (this.lieu && loin(this.lieu, p) > RADIO.neuf) { this.lieu = null; this.rep = 0; this.cumul = 0; }
        this.attente = Math.max(0, this.attente - dt); this.parle = parler && Math.abs(e.v) < 1 && this.faits < RADIO.messages && !this.attente;
        if (this.parle) {
          this.lieu ||= p; this.cumul += dt; this.dit1 += dt; const av = this.rep; this.rep = Math.min(1, this.rep + dt / RADIO.ecoute); if (av < 1 && this.rep >= 1) { const a = this.menace.signaler(p.x, p.z, 'radio'); if (a) this.evts.push({ t: 'repere', a }); }
          if (this.dit1 >= RADIO.duree) { this.dit1 = 0; this.faits++; this.attente = RADIO.pause; this.evts.push({ t: 'recu', n: this.faits }); }
        }
        this.frapper(dt, p); if (!this.fini && this.faits >= RADIO.messages && !this.menace.sur(p)) this.gagner();
      },
    });
  }

  /* ---------- 2. Le poste de commandement ---------- */
  /* force : part du repérage gagnée par seconde */
  const SOURCES = { tel: { nom: 'Téléphones personnels', court: 'Téléphones', force: .018 }, groupe: { nom: 'Groupe électrogène', court: 'Électricité', force: .008 }, radio: { nom: 'Radio', court: 'Radio', force: .032 }, sat: { nom: 'Internet par satellite', court: 'Satellite', force: .036 } };
  const POSTE = { demandes: 11, rythme: 7.5, patience: 27, envoi: { radio: 4, sat: 5 }, moto: 13, demonte: 8, route: 2.4, monte: 4, ratees: 4 };
  const DEMANDES = [['Envoyez l’ambulance à Val-Clair', 'radio'], ['Le pont est-il sûr ? Il faut la photo', 'sat'], ['Relevez la patrouille du nord', 'radio'], ['Les camions n’ont plus de carburant', 'radio'], ['Envoyez la carte des inondations', 'sat'], ['Une école demande une escorte', 'radio'], ['Où passe le convoi de vivres ?', 'radio'], ['Partagez la météo de la nuit', 'sat'], ['Prévenez le maire de Val-Clair', 'radio'], ['Un village n’a plus d’eau', 'radio'], ['Envoyez la liste des blessés', 'sat']];
  function poste(sites) {
    return partie({
      site: 0, etat: 'pret', p: 0, rep: 0, src: { tel: true, groupe: true, radio: true, sat: true }, file: [], nees: 0, traitees: 0, ratees: 0, tDem: 1.5, moto: 0, depuis: 0, demenagements: 0,
      get ici() { return this.etat === 'route' ? null : sites[this.site]; }, get allume() { return Object.keys(SOURCES).filter(k => this.src[k]); },
      get debit() { return this.etat === 'pret' ? this.allume.reduce((s, k) => s + SOURCES[k].force, 0) : 0; }, get envoi() { return this.file.find(d => d.etat === 'envoi'); },
      basculer(k) { if (this.etat !== 'pret' || this.fini) return; const s = this.src; s[k] = !s[k]; if (k === 'groupe' && !s.groupe) s.radio = s.sat = false; if ((k === 'radio' || k === 'sat') && s[k]) s.groupe = true; const d = this.envoi; if (d && !s[d.moyen]) { d.etat = 'attente'; d.fait = 0; } },
      /* Répondre par les ondes : rapide mais bruyant. Par la moto : lent mais silencieux. */
      repondre(d, par) { if (this.etat !== 'pret' || this.fini || d.etat !== 'attente') return false; if (par === 'moto') { if (this.moto > 0) return false; d.etat = 'moto'; d.fait = 0; this.moto = POSTE.moto; return true; } if (this.envoi) return false; if (!this.src[d.moyen]) this.basculer(d.moyen); d.etat = 'envoi'; d.fait = 0; return true; },
      demenager() { if (this.etat !== 'pret' || this.fini || this.moto > 0) return false; for (const k in this.src) if (k !== 'tel') this.src[k] = false; const d = this.envoi; if (d) { d.etat = 'attente'; d.fait = 0; } this.etat = 'demonte'; this.p = 0; this.evts.push({ t: 'demonte' }); return true; },
      pas(dt) {
        if (this.fini) return; this.t += dt; this.depuis += dt; this.moto = Math.max(0, this.moto - dt);
        if (this.etat !== 'pret') { this.p += dt; const D = POSTE[this.etat]; if (this.p >= D) { this.p = 0; if (this.etat === 'demonte') { this.etat = 'route'; this.evts.push({ t: 'route' }); } else if (this.etat === 'route') { this.etat = 'monte'; this.site = (this.site + 1) % sites.length; this.rep = 0; this.depuis = 0; this.demenagements++; this.evts.push({ t: 'arrive' }); } else { this.etat = 'pret'; this.evts.push({ t: 'installe' }); } } }
        else { const f = this.debit; if (f) { const av = this.rep; this.rep = Math.min(1, this.rep + f * dt); if (av < 1 && this.rep >= 1) { const s = sites[this.site], a = this.menace.signaler(s.x, s.z, this.allume.slice()); if (a) this.evts.push({ t: 'repere', a }); } } else if (this.rep < 1) this.rep = Math.max(0, this.rep - .02 * dt); }
        if (this.nees < POSTE.demandes && (this.tDem -= dt) <= 0 && this.file.length < 4) { const [texte, moyen] = DEMANDES[this.nees]; this.file.push({ n: this.nees++, texte, moyen, reste: POSTE.patience, etat: 'attente', fait: 0 }); this.tDem = POSTE.rythme; this.evts.push({ t: 'demande' }); }
        for (const d of this.file.slice()) {
          if (d.etat === 'attente') { d.reste -= dt * (this.etat === 'pret' ? 1 : .5); if (d.reste <= 0) { this.file.splice(this.file.indexOf(d), 1); this.ratees++; this.evts.push({ t: 'ratee', d }); if (this.ratees >= POSTE.ratees) this.perdre('ordres'); } }
          else { d.fait += dt / (d.etat === 'moto' ? POSTE.moto * .7 : POSTE.envoi[d.moyen]); if (d.fait >= 1) { this.file.splice(this.file.indexOf(d), 1); this.traitees++; this.evts.push({ t: 'traitee', d }); } }
        }
        this.frapper(dt, this.ici); if (!this.fini && this.nees >= POSTE.demandes && !this.file.length && !this.menace.sur(this.ici)) this.gagner();
      },
    });
  }

  /* ---------- 3. Le CAESAR ---------- */
  const CANON = { coups: 14, installe: 4.5, recharge: 2.5, replie: 3.5, rayon: 13, vueDrone: 17, abri: 8.5 };
  function canon(lieu) {
    const S = lieu.sites.map(s => ({ ...s, utilise: false }));
    return partie({
      S, etat: 'route', p: 0, reste: CANON.coups, tires: 0, site: null, sites: 0,
      drone: { x: 0, z: 0, cap: 0, la: false, vu: 0, suit: false, perdu: 0, repos: 0, k: 0 },
      get abri() { return this._abri; }, siteEn(e) { return S.find(s => loin(s, e) < CANON.rayon); },
      get action() { return this.fini ? null : this.etat === 'route' ? (this.reste && this.arret && this.la && !this.la.utilise ? 'S’installer' : null) : this.etat === 'pret' ? (this.reste ? 'Tirer' : 'Repartir') : null; },
      agir() { const a = this.action; if (!a) return; if (this.etat === 'route') { this.etat = 'installe'; this.p = 0; this.site = this.la; this.site.tirs = 0; this.evts.push({ t: 'installe' }); } else if (a === 'Tirer') { const s = this.site; this.etat = 'tir'; this.p = 0; this.reste--; this.tires++; s.tirs++; s.utilise = true; this.evts.push({ t: 'coup' }); if (s.tirs === 1) { const a = this.menace.signaler(s.x, s.z, 'tir', this.drone.suit ? DELAI / 2 : DELAI); this.sites++; if (a) this.evts.push({ t: 'repere', a }); } } else this.replier(); },
      replier() { if (this.etat !== 'pret' || this.fini) return; this.etat = 'replie'; this.p = 0; this.evts.push({ t: 'replie' }); },
      pas(dt, e) {
        if (this.fini) return; this.t += dt; const m = { x: e.x, z: e.z }; this.arret = Math.abs(e.v) < 1.2; this.la = this.siteEn(m); this._abri = lieu.abris.some(a => loin(a, m) < CANON.abri);
        if (this.etat !== 'route' && this.etat !== 'pret') { this.p += dt; const D = this.etat === 'tir' ? CANON.recharge : CANON[this.etat]; if (this.p >= D) { this.p = 0; if (this.etat === 'replie') { this.etat = 'route'; this.site = null; this.evts.push({ t: 'parti' }); if (this.sites >= 1 && !this.drone.la && this.reste) this.lancerDrone(m); } else { if (this.etat === 'installe') this.evts.push({ t: 'pret' }); this.etat = 'pret'; } } }
        this.voler(dt, m); this.frapper(dt, m);
        if (!this.fini && !this.reste && this.etat === 'route' && !this.menace.sur(m)) this.gagner();
      },
      lancerDrone(m) { const d = this.drone; Object.assign(d, { la: true, x: m.x + 90, z: m.z + 150, vu: 0, suit: false, k: 0 }); this.evts.push({ t: 'drone' }); },
      /* Le drone fait sa ronde, suit ce qu'il voit et perd ce qui passe sous les arbres. */
      voler(dt, m) {
        const d = this.drone; if (!d.la) return; const vu = loin(d, m) < CANON.vueDrone && !this._abri; let but, v = 10;
        if (d.suit) { but = this._abri ? d.but ||= { x: d.x, z: d.z } : (d.but = null, m); v = 15; if (this._abri || !vu && loin(d, m) > CANON.vueDrone * 1.5) { d.perdu += dt; if (d.perdu > 3) { d.suit = false; d.vu = 0; d.perdu = 0; d.repos = 16; this.evts.push({ t: 'semé' }); } } else d.perdu = 0; }
        else if (d.repos > 0) { d.repos -= dt; but = { x: d.x + 60, z: d.z + 60 }; if (d.repos <= 0) { d.x = m.x + 100; d.z = m.z + 130; } }
        else { but = this._abri ? lieu.sites[d.k % S.length] : m; v = 9; if (loin(d, but) < 6) d.k++; d.vu = borne(d.vu + (vu ? dt / 1.8 : -dt / 3), 0, 1); if (d.vu >= 1) { d.suit = true; d.perdu = 0; this.evts.push({ t: 'vu' }); if (this.etat !== 'route') { const a = this.menace.signaler(m.x, m.z, 'drone'); if (a) this.evts.push({ t: 'repere', a }); } } }
        const dx = but.x - d.x, dz = but.z - d.z, l = Math.hypot(dx, dz); if (l > .5) { const p = Math.min(l, v * dt); d.x += dx / l * p; d.z += dz / l * p; d.cap += Outils.ecart(Math.atan2(dx, dz), d.cap) * Math.min(1, dt * 3); }
        /* Suivi et immobile à découvert : le tir arrive sans même que vous ayez tiré. */
        if (d.suit && vu && this.arret) { this.pose = (this.pose || 0) + dt; if (this.pose > 3) { this.pose = -20; const a = this.menace.signaler(m.x, m.z, 'drone'); if (a) this.evts.push({ t: 'repere', a }); } } else this.pose = 0;
      },
    });
  }
  const affiche = r => { const s = Math.max(0, Math.ceil(r * ACCEL)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  /* Une durée de jeu racontée en temps réel : « 1 min 50 ». */
  const duree = t => { const s = Math.max(5, Math.round(t * ACCEL / 5) * 5), m = Math.floor(s / 60), r = s % 60; return m ? `${m} min${r ? ' ' + r : ''}` : `${r} secondes`; };
  const chevrons = (n, G) => n === 1 ? (G.ratees === 0 ? 3 : G.ratees < 3 ? 2 : 1) : G.t <= [80, 0, 160][n] ? 3 : G.t <= [115, 0, 215][n] ? 2 : 1;
  return { DELAI, ACCEL, DANGER, RADIO, SOURCES, POSTE, CANON, radio, poste, canon, affiche, duree, chevrons, loin };
})();
const FICHE_CAESAR = { nom: 'CAESAR', chenilles: 0, vmax: 12.5, recul: 5, acc: 3.3, tourne: .62, L: 3.1, l: 1.05, large: 2.6, son: .8 };
Conduite.FICHES.caesar = FICHE_CAESAR;
