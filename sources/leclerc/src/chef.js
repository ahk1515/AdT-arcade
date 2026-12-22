/* ===== CHEF DE CHAR : il voit, il guide =====
   Phrases courtes, à l'écran et à la voix (synthèse vocale de l'appareil, sans réseau).
   Trappe fermée, le pilote conduit presque uniquement sur ses indications. */
const Chef = (() => {
  const { borne } = Relief; let boite = null, voix, parle = true, T = 0, fin = 0, prio = 0, der = '', derT = -9, cache = 0; try { parle = localStorage.getItem('leclerc-voix') !== '0'; } catch { }
  const S = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
  function trouver() { try { const L = S.getVoices().filter(v => /^fr/i.test(v.lang) && v.localService); voix = L.find(v => /fr.FR/i.test(v.lang)) || L[0] || null; } catch { voix = null; } }
  if (S) { trouver(); try { S.addEventListener?.('voiceschanged', trouver); } catch { } }
  const taire = () => { try { S?.cancel(); } catch { } };
  function reveiller() { if (S && parle) try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; S.speak(u); } catch { } }     // iPhone : à faire dans un appui
  function dire(texte, p = 1, ecran = true) {
    if (T < fin && p <= prio) return false; if (texte === der && T < derT + (p > 2 ? 2.2 : 4)) return false; der = texte; derT = T; prio = p; fin = T + borne(.5 + texte.length * .055, .9, 3.2); cache = fin + 1.4;
    if (boite && ecran) { boite.textContent = texte; boite.classList.add('on'); boite.classList.toggle('fort', p > 2); } if (S && voix && parle && !Son.muet) try { S.cancel(); const u = new SpeechSynthesisUtterance(texte); u.voice = voix; u.lang = voix.lang; u.rate = p > 2 ? 1.3 : 1.18; u.pitch = .85; u.volume = .95; S.speak(u); } catch { } else Son.radio(); return true;
  }
  const M = {}; function vider() { Object.assign(M, { poste: null, niv: 0, reste: 0, obst: -1, tDir: 0, tVit: 0, phase: '', tPh: 0, breche: -1, axe: 0 }); fin = cache = 0; prio = 0; der = ''; boite?.classList.remove('on'); taire(); } vider();
  const nb = n => ['Aucun char', 'Un char', 'Deux chars', 'Trois chars', 'Quatre chars'][n] || n + ' chars', arrondi = d => Math.max(5, Math.round(d / 5) * 5);
  function guider(dt, c) {
    T += dt; if (cache && T > cache) { cache = 0; boite?.classList.remove('on'); } if (!c.jeu) return; const { E, R, tac, pilote } = c, p = tac?.poste, v = Math.abs(E.vit);
    /* --- Combat : la crête et la zone battue --- */
    if (p !== M.poste) { M.poste = p; M.phase = ''; M.niv = 0; M.breche = -1; M.reste = tac?.reste || 0; if (p?.crete && M.reste) dire('Crête devant. Au pas, je te guide.', 2); else if (p && !p.crete) dire('Zone battue ! Reste derrière la levée.', 2); }
    if (p?.crete) {
      const n = tac.niveau, r = tac.reste, a = c.recharge; M.tPh += dt; const dit = (cle, t, q) => { if (M.phase === cle && M.tPh < 3.4) return; if (dire(t, q)) { M.phase = cle; M.tPh = 0; } };
      if (r < M.reste) { M.reste = r; M.phase = ''; if (!r) { dire('Secteur libre. En avant !', 4); return; } dire('Touché ! Recule, on recharge.', 4); M.phase = 'recule'; M.tPh = 0; return; }
      if (r) {
        if (tac.fumee > 0) dit('fumee', 'On est masqués. Recule, change de place.', 3); else if (n === 3) dit('haut', E.vit < -.3 ? 'Encore…' : 'Trop haut, recule !', 4); else if (n === 2 && tac.alerte > .62) dit('repere', 'Ils nous ont vus. Recule !', 4);
        else if (c.pret) dit('feu', 'Halte ! Feu !', 3); else if (n === 2 && a > 1.5) dit('recule', 'Recule, on recharge.', 3); else if (n === 2 && tac.vus && !tac.canon) dit('masque', 'Le canon touche la crête. Avance un peu.', 2);
        else if (n === 1 && M.niv === 0 && a < 1) dit('halte', 'Halte ! J’observe.', 3); else if (n === 1 && tac.vus === r && a < .9) dit('tir', `${nb(r)}. Avance en position de tir, doucement.`, 2); else if (n === 1 && tac.vus && M.phase !== 'recule') dit('encore', `${nb(tac.vus)} en vue. Avance encore un peu, je cherche.`, 2); else if (n <= 1 && a > 1) dit('charge', 'À couvert. On recharge.', 1);
        else if (n === 0 && E.s > p.s0 + 6) { const d = p.obs - E.s; if (d > 2) dit('avance', v > 5 ? 'Ralentis, la crête approche.' : `Avance… ${arrondi(d)} mètres.`, 1); else dit('monte', 'Avance encore un peu…', 1); }
      } M.niv = n; if (r && n) return;
    } else if (p && tac.reste) { const s = E.s - p.T.s0, i = p.T.breches.findIndex(([m, l]) => s > m - l / 2 - 22 && s < m); if (i >= 0 && i !== M.breche) { M.breche = i; dire('Brèche ! À fond !', 3); } }
    /* --- Obstacles --- */
    if (c.obst !== M.obst) { M.obst = c.obst; const b = R.obstacles[c.obst]; if (b && b.type !== 'crete' && b.type !== 'levee') { const a = ANNONCES[b.type](b.T), d = arrondi(b.s - E.s); dire(`${a[0].replace(' m', ' mètres').replace(' cm', ' centimètres').replace('%', 'pour cent')}, ${d} mètres. ${a[1]}.`, 2, pilote); return; } }
    if (!pilote) return;
    /* --- Trappe fermée : direction et allure --- */
    M.tDir -= dt; M.tVit -= dt; const l = 9 + v * 1.05, q = R.point(Math.min(R.long - 1, E.s + l), 0), e = Math.atan2(q.x - E.p[0], q.z - E.p[2]) - Math.atan2(E.avant[0], E.avant[2]), w = -Math.atan2(Math.sin(e), Math.cos(e)) * 2.6, f = Math.abs(w), cote = w > 0 ? 'droite' : 'gauche';
    if (M.tDir <= 0) { if (f > .34 && w * E.dir < f * .3) { if (dire(f > 1.1 ? `Franchement à ${cote} !` : f > .6 ? `À ${cote}.` : `Un peu à ${cote}.`, f > 1.1 ? 3 : 1)) { M.tDir = 1.5; M.axe = 1; } } else if (f < .16 && (Math.abs(E.dir) > .3 || M.axe && Math.abs(E.t) < 3)) { if (dire(Math.abs(E.dir) > .3 ? 'Redresse.' : 'C’est bon, tout droit.', 1)) { M.tDir = 1.8; M.axe = 0; } } }
    if (M.tVit <= 0) { const al = Pilote.allure(R, E, 1.1); if (E.vit > al + 2.2) { if (dire('Ralentis !', 2)) M.tVit = 2.6; } else if (al > 9 && E.vit < al * .5 && E.gaz < .3 && c.temps > 3) { if (dire('Tu peux accélérer.', 1)) M.tVit = 6; } }
  }
  return { guider, dire, vider, taire, reveiller, poser(b) { boite = b; }, get parle() { return parle; }, basculer() { parle = !parle; try { localStorage.setItem('leclerc-voix', parle ? '1' : '0'); } catch { } if (!parle) taire(); }, get voix() { return !!voix; } };
})();
