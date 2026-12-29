// Les contacts sont courts. Les calculer à la demande permet de garder
// jusqu'aux derniers échos dans une seule source qu'on peut arrêter net.
const hz = 32000;
const hasard = (a, b) => a + (b - a) * Math.random();
const borne = (x, min, max) => Math.max(min, Math.min(max, x));
const points = secondes => Math.round(secondes * hz);

function empreinte(nom, force) {
  const duree = hasard(0.91, 1.1) / (0.94 + 0.06 * force);
  const grain = hasard(0.91, 1.09) * (0.85 + 0.15 * force);
  // Même à la vitesse la plus lente, les quatre brassées tiennent en 2 s.
  const piste = new Float32Array(points(2));
  let fin = 0;

  // Le bruit change de couleur avec la courbure du papier. De petites
  // ruptures de pression évitent le souffle régulier d'un filtre balayé.
  function friction(t, d, debut, arrivee, niveau, attaque = 0.25, q = 0.85) {
    const base = points(t * duree), n = points(d * duree);
    fin = Math.max(fin, base + n);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, pression = 0.8;
    for (let i = 0; i < n;) {
      const limite = Math.min(n, i + points(hasard(0.003, 0.012)));
      const pente = (hasard(0.34, 1.32) - pression) / (limite - i);
      const angle = 2 * Math.PI * grain * (debut + (arrivee - debut) * i / n) / hz;
      const alpha = Math.sin(angle) / (2 * q);
      const b = alpha / (1 + alpha);
      const a1 = 2 * Math.cos(angle) / (1 + alpha), a2 = 2 * b - 1;
      const gain = niveau * Math.sqrt(3 / b);
      for (; i < limite; i++) {
        const x = Math.random() * 2 - 1;
        const y = b * (x - x2) + a1 * y1 + a2 * y2;
        x2 = x1; x1 = x; y2 = y1; y1 = y;
        const u = i / n;
        const e = u < attaque ? u / attaque : (1 - u) / (1 - attaque);
        pression += pente;
        piste[base + i] += y * gain * pression * e * (2 - e);
      }
    }
  }

  // Les petites résonances du plateau s'éteignent indépendamment.
  function choc(t, grave, poids, tenue = 1) {
    friction(t, 0.042, 1350, 360, 0.042 * poids, 0.035);
    friction(t, 0.083, 290, 170, 0.037 * poids, 0.07);
    const fond = grave * hasard(0.94, 1.06);
    for (const [rapport, amp, longueur] of [[1, 0.125, 0.21], [1.73, 0.074, 0.13], [3.19, 0.035, 0.081]]) {
      const base = points(t * duree + hasard(0, 0.002));
      const n = points(longueur * tenue);
      fin = Math.max(fin, base + n);
      const phase = 2 * Math.PI * fond * rapport / hz;
      let a = poids * amp;
      const perte = Math.exp(-6.5 / n);
      for (let i = 0; i < n; i++) {
        piste[base + i] += a * Math.sin(phase * i);
        a *= perte;
      }
    }
  }

  function plis(t, d, nombre, forcePli) {
    for (let i = 0; i < nombre; i++) {
      friction(t + hasard(0, d), hasard(0.008, 0.046), hasard(2400, 7400),
        hasard(950, 3400), forcePli * hasard(0.008, 0.028), 0.08, 1.65);
    }
  }

  function page(t, d, poids) {
    const pli = hasard(0.39, 0.62);
    friction(t, d * 0.44, 2300, 5300, poids * 0.011, 0.15);
    friction(t + d * 0.09, d * 0.85, 530, 1450, poids * 0.022, pli);
    friction(t + d * pli, d * 0.45, 4900, 1750, poids * 0.014, 0.35);
    plis(t + d * 0.1, d * 0.77, 9, poids);
    friction(t + d * 0.88, 0.083, 850, 330, poids * 0.024, 0.07);
  }

  function glisser(t, d, poids) {
    friction(t, d, 310, 520, poids * 0.029, 0.37, 1.45);
    friction(t, d, 1850, 930, poids * 0.015, 0.56);
    for (let i = 0; i < 7; i++) {
      friction(t + d * hasard(0.04, 0.86), hasard(0.027, 0.095),
        hasard(410, 950), 260, poids * 0.019, 0.14, 2.3);
    }
  }

  switch (nom) {
    case 'pas': {
      const appui = hasard(0.083, 0.137);
      choc(0, hasard(82, 105), 0.79, 0.68);
      friction(0.012, appui + 0.085, 670, 1550, 0.014, 0.62);
      choc(appui, 138, hasard(0.24, 0.48), 0.49);
      friction(appui, 0.105, 2350, 780, hasard(0.007, 0.016));
      break;
    }
    case 'tirer':
      friction(0, 0.12, 1900, 710, 0.016);
      glisser(0.055, 0.58, 1);
      choc(0.57, 162, 0.28, 0.66);
      break;
    case 'poser':
      choc(0, 103, 1.24, 1.23);
      choc(hasard(0.021, 0.05), 158, 0.49);
      plis(0.018, 0.114, 7, 0.59);
      break;
    case 'ouvrir':
    case 'fermer': {
      const fermer = nom === 'fermer';
      const chute = fermer ? 0.26 : 0.49;
      friction(0, chute, 540, 980, 0.017, 0.27, 2.2);
      plis(0.04, chute - 0.05, 8, 0.62);
      friction(chute * 0.52, chute * 0.54, 350, 240, 0.021, 0.82);
      choc(chute, fermer ? 126 : 165, fermer ? 1 : 0.65, 0.84);
      friction(chute, 0.104, 2100, 560, 0.032, 0.035);
      break;
    }
    case 'page':
      page(0, hasard(0.44, 0.64), 1);
      break;
    case 'feuilleter': {
      let t = 0;
      const compte = Math.floor(hasard(4, 7));
      for (let i = 0; i < compte; i++) {
        page(t, hasard(0.14, 0.24), hasard(0.47, 0.8));
        t += hasard(0.093, 0.174);
      }
      break;
    }
    case 'journal':
      page(0, 0.39, 0.79);
      plis(0.21, 0.48, 23, 1.08);
      page(hasard(0.245, 0.34), 0.54, 1.17);
      friction(0.52, 0.27, 440, 230, 0.031, 0.56);
      break;
    case 'revue':
      // du papier glacé qui glisse, puis quatre-vingts pages qui se tassent
      friction(0, 0.21, 1500, 2700, 0.012, 0.4);
      glisser(0.02, 0.24, 0.62);
      choc(0.235, 134, 0.66, 0.82);
      friction(0.24, 0.12, 1250, 420, 0.026, 0.04);
      plis(0.25, 0.12, 3, 0.42);
      break;
    case 'fouiller': {
      let t = 0;
      for (let i = 0; i < 4; i++) {
        const d = hasard(0.21, 0.36);
        glisser(t, d, 0.52);
        friction(t, d, 1200, 3300, 0.017, hasard(0.18, 0.76));
        plis(t, d, 11, 0.84);
        choc(t + d * 0.67, 195, 0.23, 0.65);
        t += d * hasard(0.66, 1.06);
      }
      break;
    }
    case 'chemise':
      glisser(0, 0.34, 0.7);
      friction(0.09, 0.32, 2450, 3800, 0.011);
      friction(0.345, 0.121, 720, 305, 0.031, 0.06, 1.9);
      plis(0.32, 0.07, 3, 0.64);
      break;
    case 'ranger':
      choc(0, 130, 0.46);
      glisser(0.037, 0.49, 0.87);
      choc(0.51, 114, 0.85);
      friction(0.52, 0.14, 1470, 460, 0.018);
      break;
    default: return null;
  }
  return piste.subarray(0, fin);
}

function salle(ctx, piste, force, cote) {
  const n = piste.length + points(0.35);
  const son = ctx.createBuffer(2, n, hz);
  const gauche = son.getChannelData(0), droite = son.getChannelData(1);
  const angle = (cote + 1) * Math.PI / 4;
  const g = Math.cos(angle), d = Math.sin(angle);
  const niveau = 0.63 * Math.sqrt(force) * hasard(0.92, 1.06);

  // Deux retours francs du sol et du mur, puis quatre trajets de longueurs
  // inégales. À chaque rebond, le papier et le bois absorbent plus d'aigus.
  const retards = [421, 557, 683, 827];
  const lignes = retards.map(t => new Float32Array(t));
  const retours = new Float32Array(4);
  for (let i = 0; i < n; i++) {
    const x = i < piste.length ? piste[i] : 0;
    let somme = 0;
    for (let j = 0; j < 4; j++) {
      retours[j] += 0.67 * (lignes[j][i % retards[j]] - retours[j]);
      somme += retours[j];
    }
    // Ce mélange conserve l'énergie avant atténuation, sans écho périodique.
    for (let j = 0; j < 4; j++) {
      lignes[j][i % retards[j]] = x + 0.62 * (retours[j] - 0.5 * somme);
    }
    const a = i - 149, b = i - 251;
    const murG = a >= 0 && a < piste.length ? piste[a] * 0.116 : 0;
    const murD = b >= 0 && b < piste.length ? piste[b] * 0.102 : 0;
    gauche[i] = niveau * (x * g + murG + 0.069 * (retours[0] + retours[2]));
    droite[i] = niveau * (x * d + murD + 0.069 * (retours[1] + retours[3]));
  }
  return son;
}

function fond(ctx, tubes) {
  // Débits modestes et durées différentes pour éviter une pulsation commune.
  const frequence = 16000, n = frequence * (tubes ? 5 : 11), raccord = 1600;
  const son = ctx.createBuffer(1, n, frequence);
  const canal = son.getChannelData(0);
  let lent = 0, rapide = 0, souffle = 0, air = 1, variation = 0;
  for (let i = 0; i < n + raccord; i++) {
    const bruit = Math.random() * 2 - 1;
    lent += 0.032 * (bruit - lent);
    rapide += 0.145 * (bruit - rapide);
    souffle += 0.58 * (bruit - souffle);
    let x;
    if (tubes) {
      const phase = i * 2 * Math.PI * 100 / frequence;
      x = 0.0013 * (bruit - souffle) + 0.0017 * Math.sin(phase)
        + 0.00062 * Math.sin(2 * phase + 0.7) + 0.00031 * Math.sin(3 * phase);
    } else {
      // L'air passe irrégulièrement entre les lames, surtout dans l'aigu.
      if (i % 12000 === 0) variation = (hasard(0.78, 1.22) - air) / 12000;
      air += variation;
      x = 0.013 * (rapide - lent) * air + 0.0016 * (souffle - rapide) * air * air;
    }
    if (i < n) canal[i] = x;
    else {
      const k = i - n;
      canal[k] = x + (canal[k] - x) * k / raccord;
    }
  }
  return son;
}

function jouer(session, son, sortie, boucle = false) {
  const source = session.ctx.createBufferSource();
  session.sources.add(source);
  source.onended = () => {
    session.sources.delete(source);
    source.onended = null;
    source.disconnect();
  };
  source.buffer = son;
  source.loop = boucle;
  source.connect(sortie);
  source.start();
}

function eclairage(session, nuit) {
  const t = session.ctx.currentTime;
  for (const [noeud, cible] of [[session.air, nuit ? 0.63 : 1], [session.tubes, nuit ? 1 : 0.5]]) {
    noeud.gain.cancelScheduledValues(t);
    noeud.gain.setTargetAtTime(cible, t, 0.135);
  }
}

/** activer() renvoie une promesse de booléen. actif décrit l'écoute effective. */
export function creerSons() {
  let enCours = null, nuit = false, pied = 1, ecoute = false;

  function arreter() {
    const s = enCours;
    if (!s) return;
    enCours = null;
    s.annuler?.();
    for (const source of s.sources) {
      source.onended = null;
      try { source.stop(); } catch { /* Démarrage refusé. */ }
      source.disconnect();
    }
    s.sources.clear();
    s.air?.disconnect();
    s.tubes?.disconnect();
    try { s.ctx.close().catch(() => {}); } catch { /* Contexte déjà fermé. */ }
  }

  function couper() {
    if (ecoute) globalThis.document?.removeEventListener('visibilitychange', visibilite);
    ecoute = false;
    arreter();
  }

  function visibilite() {
    if (globalThis.document?.hidden) arreter();
    else if (ecoute) activer();
  }

  async function demarrer(s) {
    const { ctx } = s;
    let attente;
    try {
      if (ctx.state !== 'running') {
        // Certains navigateurs laissent resume() en attente sans le rejeter.
        const abandon = new Promise(resolve => {
          s.annuler = () => resolve(false);
          attente = setTimeout(s.annuler, 3000);
        });
        const ok = await Promise.race([Promise.resolve(ctx.resume()).then(() => true), abandon]);
        if (enCours !== s) return false;
        if (!ok || ctx.state !== 'running') {
          couper();
          return false;
        }
      }
      s.air = ctx.createGain();
      s.tubes = ctx.createGain();
      for (const canal of [s.air, s.tubes]) {
        canal.gain.value = 0;
        canal.connect(ctx.destination);
      }
      jouer(s, fond(ctx, false), s.air, true);
      jouer(s, fond(ctx, true), s.tubes, true);
      eclairage(s, nuit);
      s.pret = true;
      return true;
    } catch {
      if (enCours === s) couper();
      return false;
    } finally {
      clearTimeout(attente);
      s.annuler = null;
    }
  }

  async function activer() {
    if (globalThis.document?.hidden) return false;
    if (enCours && (!enCours.pret || actif())) return enCours.depart;
    arreter();
    try {
      const Contexte = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Contexte) return false;
      const s = { ctx: new Contexte(), sources: new Set(), pret: false };
      enCours = s;
      if (!ecoute) globalThis.document?.addEventListener('visibilitychange', visibilite);
      ecoute = true;
      s.depart = demarrer(s);
      return s.depart;
    } catch {
      couper();
      return false;
    }
  }

  function actif() {
    return !!enCours?.pret && enCours.ctx.state === 'running' && !globalThis.document?.hidden;
  }

  function ambiance(mode) {
    if (mode !== 'jour' && mode !== 'nuit') return;
    nuit = mode === 'nuit';
    if (actif()) eclairage(enCours, nuit);
  }

  function geste(nom, force = 1, cote = 0) {
    // Deux boucles et six gestes au plus, même en cas de défilement rapide.
    if (!actif() || enCours.sources.size >= 8 || !Number.isFinite(force) || force <= 0) return;
    force = Math.min(force, 2);
    cote = Number.isFinite(cote) ? borne(cote, -1, 1) : 0;
    const piste = empreinte(nom, force);
    if (!piste) return;
    const s = enCours;
    try {
      jouer(s, salle(s.ctx, piste, force, cote), s.ctx.destination);
    } catch {
      couper();
    }
  }

  function pas(force = 1) {
    if (!actif()) return;
    pied *= -1;
    geste('pas', force, pied * hasard(0.065, 0.145));
  }

  return { activer, couper, get actif() { return actif(); }, ambiance, pas, geste };
}
