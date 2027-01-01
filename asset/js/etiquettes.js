// Tout ce qui est écrit dans la salle : étiquettes des meubles, dos des volumes, onglets, premières pages en vrac.

import * as T from '../lib/three-0.187.0.min.js';
import { deplierAnnees, plierAnnees, lireDate, MOIS } from './modele.js';
import { LIEU } from './lieu.js';
import { premierePage, pageEnVrac, teteDeJournal } from './figurees.js';
import { imprimer } from './vrais.js';
import { tracer, longueur } from './ecriture.js';
import { tenir } from './plan.js';

const ENCRE = '#141418', PAPIER = '#f4f1e8';
export const POLICES = ['600 24px "Fira Sans Condensed"', '600 24px "Source Serif 4"', '400 24px "Source Serif 4"', '800 24px "Besley"', '600 24px "Public Sans"'];

export function toile(l, h) {
  const c = document.createElement('canvas');
  c.width = l; c.height = h;
  return [c, c.getContext('2d')];
}
export function texture(c, plus = {}) {
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return Object.assign(t, plus);
}
/** Un hasard qui se répète : la même graine donne la même suite. */
export function tirage(graine) {
  let s = (Math.imul(Math.round(graine) || 1, 2654435761) >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

/** Réduit le corps jusqu'à ce que la ligne tienne. */
export function ligne(x, texte, cx, y, large, corps, police, { graisse = 600, espace = 0, aligne = 'center' } = {}) {
  const mesurer = (k) => { x.font = `${graisse} ${k}px "${police}"`; return x.measureText(texte).width; };
  x.letterSpacing = `${espace}px`;
  let k = corps;
  const l = mesurer(k), e = espace * texte.length;
  if (l > large) {
    // la largeur suit le corps : on saute près de la bonne taille, puis on vérifie
    k = Math.max(6, k - Math.floor(k - (k * (large - e)) / (l - e)));
    while (mesurer(k) > large && k > 6) k -= 0.5;
  }
  x.textAlign = aligne;
  x.fillText(texte, cx, y);
  x.letterSpacing = '0px';
  return k;
}
/** Coupe un texte en lignes ; la dernière reçoit des points de suspension si tout ne tient pas. */
export function couper(x, texte, large, max) {
  // un deux-points ou un guillemet ne commence jamais une ligne : il reste avec le mot qu'il suit
  const mots = texte.replace(/\s+(?=[:;!?»])/g, '\u00a0').replace(/«\s+/g, '«\u00a0').split(/[^\S\u00a0]+/), lignes = [];
  let l = '';
  for (let i = 0; i < mots.length; i++) {
    const essai = l ? `${l} ${mots[i]}` : mots[i];
    if (l && x.measureText(essai).width > large) {
      lignes.push(l); l = mots[i];
      if (lignes.length === max) { let d = lignes[max - 1]; while (d && x.measureText(`${d}…`).width > large) d = d.slice(0, -1); lignes[max - 1] = `${d.trimEnd()}…`; return lignes; }
    } else l = essai;
  }
  if (l) lignes.push(l);
  return lignes;
}

// ---------------------------------------------------------------- planches

/** Range des dessins de tailles diverses sur une même image. dessins : [{ l, h, dessiner(x, l, h) }], en pixels. large : sa largeur, si elle suffit. */
function planche(dessins, large, fond) {
  const B = 5, { L, H, tailles, places } = tenir(dessins, large), [c, x] = toile(L, Math.max(4, H)), n = Math.max(1, dessins.length), t = new Float32Array(n * 4);
  x.fillStyle = fond; x.fillRect(0, 0, L, H);
  dessins.forEach((d, i) => {
    const { x: X, y: Y } = places[i], { l, h } = tailles[i];
    x.save(); x.beginPath(); x.rect(X - B, Y - B, l + 2 * B, h + 2 * B); x.clip(); x.translate(X, Y); d.dessiner(x, l, h); x.restore();
    t.set([X / L, 1 - (Y + h) / H, (X + l) / L, 1 - Y / H], i * 4);
  });
  const cases = new T.DataTexture(t, n, 1, T.RGBAFormat, T.FloatType);
  cases.needsUpdate = true;
  return { texture: texture(c), cases, toile: c };
}

const SERIF = 'Source Serif 4';
const TRIM = [[0, 2], [3, 5], [6, 8], [9, 11]].map(([a, b]) => `${MOIS[a]} – ${MOIS[b]}`.toUpperCase());

/** Une feuille imprimée au bureau : gros titre en capitales, ou le logo du journal, et les années dessous. */
function affiche(x, l, h, titre, sous, corps = 0.17, logo = null) {
  x.fillStyle = PAPIER; x.fillRect(-9, -9, l + 18, h + 18);
  x.fillStyle = ENCRE; x.textBaseline = 'alphabetic';
  const mots = titre.toUpperCase().split(' '), rangs = mots.length > 1 && titre.length > 11 ? mots : [titre.toUpperCase()];
  let y = h * (sous ? 0.24 : 0.5) - (rangs.length - 1) * l * corps * 0.4;
  if (logo) { const L = l * 0.86, H = (L * logo.height) / logo.width; x.imageSmoothingQuality = 'high'; x.drawImage(logo, (l - L) / 2, h * 0.11, L, H); y = h * 0.11 + H + l * 0.13; } else for (const r of rangs) { ligne(x, r, l / 2, y, l * 0.86, l * corps, SERIF, { espace: 1 }); y += l * corps * 0.98; }
  if (!sous) return;
  const k = l * 0.115; x.font = `600 ${k}px "${SERIF}"`;
  y += l * 0.05;
  for (const r of couper(x, sous.replaceAll('/', '/ '), l * 0.84, 12)) { ligne(x, r.replaceAll('/ ', '/'), l / 2, y, l * 0.86, k, SERIF); y += k * 1.16; }
}
/** Une étiquette de rayonnage : un ou deux titres en capitales et les années que l'on y trouvait. lignes : titre, années, titre, années… */
function fiche(x, l, h, lignes) {
  x.fillStyle = PAPIER; x.fillRect(-9, -9, l + 18, h + 18); x.fillStyle = ENCRE; x.textBaseline = 'alphabetic';
  const rangs = [];
  let k = l * 0.105;
  for (;; k *= 0.94) {
    rangs.length = 0;
    for (let i = 0; i < lignes.length; i += 2) {
      if (i) rangs.push([null, k * 0.8]);
      x.font = `600 ${k}px "${SERIF}"`; for (const r of couper(x, lignes[i].toUpperCase(), l * 0.8, 3)) rangs.push([r, k * 1.14, k, 0.8]);
      x.font = `600 ${k * 0.9}px "${SERIF}"`; for (const r of couper(x, lignes[i + 1].replaceAll('/', '/ '), l * 0.86, 7)) rangs.push([r.replaceAll('/ ', '/'), k * 1.02, k * 0.9, 0]);
    }
    if (rangs.reduce((s, r) => s + r[1], 0) < h * 0.84) break;
  }
  let y = (h - rangs.reduce((s, r) => s + r[1], 0)) / 2;
  for (const [t, pas, corps, espace] of rangs) { y += pas; if (t) ligne(x, t, l / 2, y - pas * 0.2, l * 0.92, corps, SERIF, { espace }); }
}
/** Des années à la craie sur le bois : écrites, effacées, reprises. En blanc sur noir ; à l'écran, le noir disparaît. */
function craie(x, l, h, lignes, r, force) {
  x.fillStyle = '#000'; x.fillRect(-9, -9, l + 18, h + 18);
  const pas = h / (lignes.length + 0.25), k = Math.min(pas * 0.68, ...lignes.map((t) => (l * 0.88) / longueur(t, 1)));
  const passe = (a, dx, dy, e) => lignes.forEach((t, i) => { x.strokeStyle = `rgba(255,255,255,${a * force})`; tracer(x, t, l * 0.04 + dx + r() * (l * 0.88 - longueur(t, k)) * 0.5, pas * (i + 0.92) + dy, k, r, { trait: e }); });
  passe(0.16, 5, -7, 0.10); // ce qu'on avait mal effacé
  for (let i = 0; i < 5; i++) { const cx = r() * l, cy = r() * h, a = l * (0.12 + 0.2 * r()), g = x.createRadialGradient(cx, cy, 0, cx, cy, a); g.addColorStop(0, `rgba(255,255,255,${0.055 * force})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, l, h); }
  passe(0.92, 0, 0, 0.085);
  x.fillStyle = 'rgba(0,0,0,.62)'; for (let i = 0; i < l * h * 0.075; i++) x.fillRect(r() * l, r() * h, 1 + r() * 1.6, 1 + r()); // la craie n'accroche que sur les bosses
  x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < h * 0.5; i++) x.fillRect(r() * l, r() * h, 30 + r() * 90, 1);
  for (let i = 0; i < 2; i++) { const cx = r() * l, cy = r() * h, a = l * (0.10 + 0.16 * r()), g = x.createRadialGradient(cx, cy, 0, cx, cy, a); g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, l, h); } // un coup de manche
}
/** Plusieurs personnes ont écrit dans cette salle. L'une fait des capitales droites, une autre penche et va vite, une troisième s'applique. */
const DROITE = { penche: 0.01, tremble: 0.75 }, PENCHEE = { penche: 0.36, tremble: 1.3 }, APPLIQUEE = { penche: 0.2, tremble: 0.45 };
const mainDe = (papier) => [PENCHEE, APPLIQUEE, DROITE][[...String(papier)].reduce((s, c) => s + c.charCodeAt(0), 0) % 3];
/** Quelques mots au feutre ou au stylo, centrés ou en liste. */
function aLaMain(x, l, h, lignes, r, { papier, encre = '#1c1c20', trait = 0.1, part = 0.62, liste = false, regle = false, barre = false, marge = 0.1, penche = 0.15, tremble = 1 }) {
  x.fillStyle = papier; x.fillRect(-9, -9, l + 18, h + 18);
  const pas = h / (lignes.length + (liste ? 1.4 : 0.35));
  if (regle) { x.strokeStyle = 'rgba(60,60,70,.18)'; x.lineWidth = 1; for (let y = pas * 0.7; y < h; y += pas / 2) { x.beginPath(); x.moveTo(0, y); x.lineTo(l, y); x.stroke(); } }
  x.strokeStyle = encre;
  const large = l * (1 - 2 * marge), commun = Math.min(pas * part, ...(liste ? lignes.map((t) => large / longueur(t, 1)) : [1e9]));
  lignes.forEach((t, i) => {
    const k = liste ? commun : Math.min(pas * part * (i ? 1 : 0.8), large / longueur(t, 1)), long = longueur(t, k), px = liste ? l * marge + r() * l * 0.02 : (l - long) / 2;
    tracer(x, t, px, pas * (i + (liste ? 1.25 : 0.92)), k, r, { trait, penche, tremble });
    if (barre) { x.lineWidth = 3; for (const d of [-0.03, 0.05]) { x.beginPath(); x.moveTo(px - 6, h * (0.57 + d)); x.quadraticCurveTo(l / 2, h * (0.48 + d), px + long + 5, h * (0.45 + d)); x.stroke(); } }
  });
}
/** Une fiche glissée dans une pile : ce qui est écrit commence où le papier sort (haut, en centimètres), le titre puis l'année. */
function fichette(x, l, h, lignes, r, { papier, encre, haut }) {
  x.fillStyle = papier; x.fillRect(-9, -9, l + 18, h + 18); x.strokeStyle = encre;
  const cm = l / 5, large = l * 0.88, titre = lignes.slice(0, -1), an = lignes.at(-1);
  const k = Math.min(cm * 1.05, ...titre.map((t) => large / longueur(t, 1))), a = Math.min(cm * 1.5, (large * 0.84) / longueur(an, 1)), e = Math.min(1, (h - haut * cm - cm * 0.5) / (titre.length * k * 1.3 + a * 1.5));
  let y = haut * cm;
  for (const [t, c, pas] of [...titre.map((t) => [t, k * e, 1.3]), [an, a * e, 1.5]]) { y += c * pas; tracer(x, t, (l - longueur(t, c)) / 2 + (r() - 0.5) * l * 0.06, y, c, r, { ...mainDe(papier), trait: 0.11 }); }
  if (r() < 0.4) { const t = longueur(an, a * e) / 2; x.lineWidth = 2; x.beginPath(); x.moveTo(l / 2 - t * 0.9, y + a * 0.3); x.lineTo(l / 2 + t, y + a * 0.24); x.stroke(); }
}
/** Un mot au gros feutre, ou au bâton de craie, à même le dos d'un volume ou le bord d'une case. En blanc sur noir, que la salle teinte. Trois personnes ont marqué ces rayonnages : une main large, une qui penche, une serrée. */
const FEUTRES = [{ penche: 0.03, tremble: 0.55, trait: 0.165, etroit: 1 }, { penche: 0.3, tremble: 0.8, trait: 0.135, etroit: 0.95 }, { penche: 0.1, tremble: 0.4, trait: 0.15, etroit: 0.84 }];
function marqueur(x, l, h, [t], r, main = 0) {
  const { etroit, ...trait } = FEUTRES[main % 3], cm = h / 2.5, k = Math.min(h * 0.66, (l - 0.5 * cm) / (longueur(t, 1) * etroit + 0.35)), y = (h + k) / 2;
  x.fillStyle = '#000'; x.fillRect(-9, -9, l + 18, h + 18);
  const px = 0.2 * cm + Math.min(0.5 * cm, l - 0.4 * cm - longueur(t, k) * etroit) * r();
  x.save(); x.translate(px, y); x.rotate((r() - 0.5) * 0.012); x.scale(etroit, 1); x.strokeStyle = 'rgba(255,255,255,.95)'; tracer(x, t, 0, 0, k, r, trait); x.restore();
  x.fillStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i < l * h * 0.012; i++) x.fillRect(r() * l, r() * h, 1 + r() * 2.4, 1); // le trait sèche en fin de course, et le grain passe au travers
}
/** Des lignes imprimées, de haut en bas : un nom, et ce qui va avec à droite. m, L : la marge et la largeur ; k : le corps. Rend le bas de la dernière. */
function rangees(x, suite, { m, L, y, pas, k, cm }) {
  for (let i = 0; i < suite.length; i += 2) {
    y += pas;
    const an = suite[i + 1] || ''; ligne(x, an, m + L, y - pas * 0.26, L * 0.31, k * 0.78, 'Public Sans', { aligne: 'right' }); const pris = x.measureText(an).width;
    ligne(x, suite[i], m, y - pas * 0.26, L - pris - 0.8 * cm, k, SERIF, { aligne: 'left' });
  }
  return y;
}
/** Un carton imprimé en tête de rangée : le pays en gros, puis chaque titre et ses années. part : combien se trouvent de ce côté-ci ; les suivants sont au dos. */
function pancarte(x, l, h, [titre, sous, ...suite], part = Infinity) {
  x.fillStyle = '#f1ede2'; x.fillRect(-9, -9, l + 18, h + 18); x.textBaseline = 'alphabetic';
  const cm = l / 29, m = 2.3 * cm, L = l - 2 * m, n = suite.length / 2, dos = n > part, haut = 5.9 * cm + (sous ? 1.7 * cm : 0), pas = Math.min(3.1 * cm, (h - haut - 2.2 * cm - (dos ? 2.3 * cm : 0)) / n), k = Math.min(1.72 * cm, pas * 0.62);
  x.fillStyle = ENCRE; ligne(x, titre, m, 4.5 * cm, L, 3.5 * cm, 'Besley', { graisse: 800, aligne: 'left' });
  if (sous) ligne(x, sous, m, 6.4 * cm, L, 1.25 * cm, 'Public Sans', { aligne: 'left' });
  x.fillRect(m, haut - 0.2 * cm, L, 0.16 * cm);
  let y = rangees(x, suite.slice(0, 2 * part), { m, L, y: haut, pas, k, cm });
  if (!dos) return;
  y += 1.55 * cm; x.fillStyle = 'rgba(20,20,24,.62)'; ligne(x, 'au dos', m, y, L, 1.02 * cm, 'Public Sans', { aligne: 'left' }); const a = x.measureText('au dos').width + 0.6 * cm; x.fillRect(m + a, y - 0.36 * cm, L - a, Math.max(1, 0.07 * cm));
  x.fillStyle = 'rgba(20,20,24,.7)'; rangees(x, suite.slice(2 * part), { m, L, y: y + 0.45 * cm, pas, k, cm });
}
/** Ce que montre un écran allumé : une fenêtre, son titre et son total, puis des lignes. L'ascenseur, à droite, dit quelle part on en voit (vu, de 0 à 1). En blanc sur noir, comme la craie : la salle n'y prend que l'encre, et la dalle reste claire, de jour comme de nuit. */
function dalle(x, l, h, [titre, sous, ...suite], vu = 1) {
  x.fillStyle = '#000'; x.fillRect(-9, -9, l + 18, h + 18); x.textBaseline = 'alphabetic'; x.fillStyle = x.strokeStyle = '#fff';
  const net = (...a) => { ligne(x, ...a); ligne(x, ...a); }; // deux fois : de loin, une lettre fine pâlit
  const cm = h / 29, m = 1.8 * cm, barre = 1.9 * cm, monte = vu < 1 ? 1.5 * cm : 0, L = l - 2 * m - monte, haut = barre + 4.7 * cm, pas = Math.min(2.6 * cm, (h - haut - 0.5 * cm) / Math.max(1, suite.length / 2)), k = Math.min(1.6 * cm, pas * 0.72);
  // la barre de la fenêtre, et ses trois boutons
  x.lineWidth = 0.13 * cm; x.fillRect(0, barre, l, 0.1 * cm); const b = 0.62 * cm, y = (barre - b) / 2;
  x.beginPath(); x.moveTo(l - 5.6 * cm, y + b); x.lineTo(l - 5.6 * cm + b, y + b); x.moveTo(l - 1.6 * cm, y); x.lineTo(l - 1.6 * cm + b, y + b); x.moveTo(l - 1.6 * cm + b, y); x.lineTo(l - 1.6 * cm, y + b); x.stroke(); x.strokeRect(l - 3.6 * cm, y, b, b);
  net(sous, m + L, barre + 3.2 * cm, L * 0.42, 1.5 * cm, 'Public Sans', { aligne: 'right' });
  net(titre, m, barre + 3.2 * cm, L * 0.56, 2.5 * cm, 'Besley', { graisse: 800, aligne: 'left' });
  x.fillRect(m, haut - 0.35 * cm, L, 0.16 * cm);
  for (let i = 0; i < suite.length; i += 2) {
    const bas = haut + pas * (i / 2 + 0.76); net(suite[i + 1], m + L, bas, L * 0.25, k, 'Public Sans', { aligne: 'right' });
    net(suite[i], m, bas, L * 0.72, k, 'Public Sans', { aligne: 'left' });
  }
  if (monte) { const X = l - 1.5 * cm, H = h - barre; x.fillRect(X, barre, 0.08 * cm, H); x.fillRect(X + 0.35 * cm, barre + 0.3 * cm, 0.8 * cm, (H - 0.6 * cm) * vu); }
}
/** Un petit carton imprimé sur le chant d'une tablette : le titre, puis ses années. */
function etiquette(x, l, h, [titre, an = '']) {
  const cm = h / 3.6, m = 0.75 * cm;
  x.fillStyle = '#f3efe4'; x.fillRect(-9, -9, l + 18, h + 18); x.fillStyle = ENCRE; x.textBaseline = 'middle';
  ligne(x, an, l - m, h * 0.54, l * 0.32, 1.3 * cm, 'Fira Sans Condensed', { aligne: 'right' }); const pris = an ? x.measureText(an).width + 0.6 * cm : 0;
  ligne(x, titre, m, h * 0.54, l - 2 * m - pris, 1.85 * cm, SERIF, { aligne: 'left' });
}
/** Une page du registre : des lignes imprimées, une marge, et ce que l'on y a noté à la main. La première ligne est l'en-tête ; une ligne vide reste vide. */
function registre(x, l, h, lignes, r) {
  const cm = l / 27.4, haut = 5.2 * cm, pas = 1.55 * cm, m = 3.1 * cm, large = l - m - 1.2 * cm;
  x.fillStyle = '#e9e3d2'; x.fillRect(-9, -9, l + 18, h + 18);
  x.fillStyle = 'rgba(96,84,66,.30)'; for (let y = haut; y < h - 1.2 * cm; y += pas) x.fillRect(0, y, l, 1); // jamais bleues : le bleu est ce que la collection a
  x.fillStyle = 'rgba(150,64,48,.38)'; x.fillRect(m - 0.5 * cm, 0, 1.4, h); x.fillRect(0, haut - pas * 1.02, l, 1.4);
  const [titre, ...notes] = lignes, k = Math.min(0.86 * cm, ...notes.map((t) => (large * 0.97) / longueur(t || ' ', 1)));
  x.strokeStyle = '#23232b';
  if (titre) tracer(x, titre, m, haut - pas * 1.45, Math.min(1.25 * cm, large / longueur(titre, 1)), r, { ...APPLIQUEE, trait: 0.105 });
  notes.forEach((t, i) => { if (t) tracer(x, t, m + r() * 0.3 * cm, haut + pas * (2 * i + 1) - 0.18 * cm, k, r, { ...(i % 3 === 2 ? PENCHEE : APPLIQUEE), trait: 0.105 }); });
  for (const [a, b, c, d] of [[0, 0, 0, 1.4 * cm], [0, h, 0, h - 1.8 * cm]]) { const g = x.createLinearGradient(a, b, c, d); g.addColorStop(0, 'rgba(120,92,52,.2)'); g.addColorStop(1, 'rgba(120,92,52,0)'); x.fillStyle = g; x.fillRect(-9, -9, l + 18, h + 18); }
}
/** Une fiche de tablette qui porte le vrai logo du journal : on l'a collé, puis on a écrit les années à côté. */
function ficheAuLogo(x, l, h, annees, logo, r, papier) {
  x.fillStyle = papier; x.fillRect(-9, -9, l + 18, h + 18);
  const m = (0.4 * l) / 17, L = l * (annees.length ? 0.64 : 1) - 2 * m, q = Math.min(L / logo.width, (h - 2 * m) / logo.height), a = logo.width * q, b = logo.height * q;
  x.save(); x.translate(m + (L - a) / 2 + a / 2, h / 2); x.rotate((r() - 0.5) * 0.014); imprimer(x, logo, -a / 2, -b / 2, a, b); x.restore();
  const g = l * 0.655, w = l - g - 1.4 * m, pas = h / (annees.length + 0.7); x.strokeStyle = '#1c1c20';
  annees.forEach((t, i) => { const k = Math.min(pas * 0.5, w / longueur(t, 1), 1.5 * (l / 17)); tracer(x, t, g + (w - longueur(t, k)) / 2, pas * (i + 0.85) + k * 0.5, k, r, { trait: 0.12, ...DROITE }); });
}
/** Un coton crème imprimé de rameaux bruns. Le motif se raccorde de haut en bas. */
function feuillage(x, l, h, r) {
  x.fillStyle = '#c9bfa6'; x.fillRect(-9, -9, l + 18, h + 18);
  const T1 = ['#76583f', '#8a6a4c', '#a3876a', '#b59c7e'], feuille = (a, L, E, c) => { x.save(); x.rotate(a); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * 0.25, -E, L * 0.65, -E, L, 0); x.bezierCurveTo(L * 0.6, E * 0.75, L * 0.22, E * 0.8, 0, 0); x.fill(); x.restore(); };
  for (let i = 0; i < 9; i++) {
    const px = ((i % 3) + 0.2 + 0.6 * r()) * (l / 3), py = (Math.floor(i / 3) + 0.2 + 0.6 * r()) * (h / 3), a = -Math.PI / 2 + (r() - 0.5) * 1.5, L = h * (0.24 + 0.1 * r()), pli = (r() - 0.5) * 0.9, ton = r() < 0.6 ? 0 : 2;
    const F = Array.from({ length: 9 }, (_, j) => [0.12 + 0.105 * j, (j % 2 ? 1 : -1) * (0.55 + 0.3 * r()), h * (0.085 + 0.035 * r()), h * (0.011 + 0.006 * r()), T1[ton + (r() < 0.7 ? 0 : 1)]]);
    for (const dy of [-h, 0, h]) for (const dx of [-l, 0, l]) {
      x.save(); x.translate(px + dx, py + dy); x.rotate(a); x.strokeStyle = T1[ton]; x.lineWidth = h * 0.005; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L / 2, pli * L * 0.3, L, 0); x.stroke();
      for (const [t, b, q, e, c] of F) { x.save(); x.translate(L * t, 2 * t * (1 - t) * pli * L * 0.3); feuille(b, q, e, c); x.restore(); }
      x.restore();
    }
  }
  x.fillStyle = 'rgba(60,46,30,.05)'; for (let y = 0; y < h; y += 3) x.fillRect(-9, y, l + 18, 1);
}
/** Tous les textes de salle.json, dans leur ordre. logo(nom) : celui du journal, s'il en a un et qu'il est arrivé. */
export function plancheTextes(textes, logo = () => null) {
  const annees = (id) => LIEU.titres.find((t) => t.id === id), K = { 'a4-titre': [21, 29.7, 19], 'a4-texte': [21, 29.7, 15], 'a4-date': [21, 14.8, 15], dos: [27, 3.6, 24.8], carton: [26, 8, 20], onglet: [6, 2.1, 30], tiroir: [7.2, 3.1, 24], note: [9, 12.5, 24], fiche: [24, 18, 17], craie: [44, 30, 11], bout: [15, 10, 20], fichette: [5, 10.8, 24], tissu: [57, 60, 8], liste: [29, 19, 18], marqueur: [23, 2.5, 15], pancarte: [29, 46, 14], ecran: [47, 29, 18], etiquette: [19, 3.6, 24], registre: [27.4, 38.8, 16] };
  return planche(textes.map((t, i) => {
    const [l0, h0, k] = K[t.genre], l = t.l || l0, h = t.h || h0, [a, ...suite] = t.lignes, r = tirage(i + 5);
    return { l: Math.round(l * k), h: Math.round(h * k), dessiner(x, w, ht) {
      if (t.genre === 'a4-titre') { const q = annees(a); affiche(x, w, ht, q ? q.nom : a, q ? plierAnnees(deplierAnnees(q.annees)) : plierAnnees(suite.map(Number)), 0.16, logo(a)); return; }
      if (t.genre === 'a4-texte') { fiche(x, w, ht, LIEU.etiquettes?.[a] || t.lignes); return; }
      if (t.genre === 'fiche') { fiche(x, w, ht, t.lignes); return; }
      if (t.genre === 'craie') { craie(x, w, ht, t.lignes, r, t.force); return; }
      if (t.genre === 'a4-date') { affiche(x, w, ht, a, '', 0.3); return; }
      if (t.genre === 'tiroir') { aLaMain(x, w, ht, [a], r, { papier: '#e9e2cf', trait: 0.13, part: 0.7, barre: suite[0] === 'barre' }); return; }
      if (t.genre === 'note') { aLaMain(x, w, ht, t.lignes, r, { papier: '#efeadb', encre: '#23252b', trait: 0.105, part: 0.46, liste: true, regle: true, marge: 0.13, ...PENCHEE }); return; }
      if (t.genre === 'tissu') { feuillage(x, w, ht, r); return; }
      if (t.genre === 'fichette') { fichette(x, w, ht, t.lignes, r, t); return; }
      if (t.genre === 'marqueur') { marqueur(x, w, ht, t.lignes, r, t.main); return; }
      if (t.genre === 'pancarte') { pancarte(x, w, ht, t.lignes, t.part); return; }
      if (t.genre === 'ecran') { dalle(x, w, ht, t.lignes, t.vu); return; }
      if (t.genre === 'etiquette') { etiquette(x, w, ht, t.lignes); return; }
      if (t.genre === 'registre') { registre(x, w, ht, t.lignes, r); return; }
      const vrai = t.logo && logo(t.logo); if (vrai) { ficheAuLogo(x, w, ht, suite, vrai, r, t.papier); return; }
      if (t.genre === 'bout') { aLaMain(x, w, ht, t.lignes, r, { papier: t.papier, trait: 0.105, marge: 0.07, ...DROITE }); return; }
      if (t.genre === 'liste') { aLaMain(x, w, ht, t.lignes, r, { papier: '#ece8db', encre: '#1d1d24', trait: 0.13, part: 0.72, liste: true, marge: 0.05, ...APPLIQUEE }); return; }
      x.fillStyle = PAPIER; x.fillRect(-9, -9, w + 18, ht + 18); x.fillStyle = ENCRE; x.textBaseline = 'middle';
      if (t.genre === 'dos') {
        x.strokeStyle = 'rgba(20,20,24,.7)'; x.lineWidth = 1.5; x.strokeRect(5, 6, w - 10, ht - 12);
        ligne(x, a, w * 0.035, ht * 0.54, w * 0.33, ht * 0.52, SERIF, { aligne: 'left', espace: 1 });
        ligne(x, TRIM[Number(suite[1]) - 1], w * 0.575, ht * 0.54, w * 0.36, ht * 0.4, 'Fira Sans Condensed');
        ligne(x, suite[0], w * 0.965, ht * 0.54, w * 0.2, ht * 0.68, SERIF, { aligne: 'right' });
      } else if (t.genre === 'carton') {
        // un bout de papier kraft, collé puis écrit au marqueur
        x.fillStyle = '#c4a878'; x.fillRect(-9, -9, w + 18, ht + 18);
        for (let q = 0; q < 420; q++) { x.strokeStyle = r() < 0.5 ? 'rgba(255,238,200,.16)' : 'rgba(70,42,14,.10)'; x.lineWidth = 0.8; const X = r() * w, Y = r() * ht; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 6 + r() * 26, Y + (r() - 0.5) * 3); x.stroke(); }
        for (const X of [w * (0.2 + 0.2 * r()), w * (0.66 + 0.2 * r())]) { const p = w * 0.02, g = x.createLinearGradient(X - p, 0, X + p, 0); g.addColorStop(0, 'rgba(60,36,12,0)'); g.addColorStop(0.45, 'rgba(60,36,12,.22)'); g.addColorStop(0.55, 'rgba(255,240,206,.30)'); g.addColorStop(1, 'rgba(255,240,206,0)'); x.fillStyle = g; x.fillRect(X - p, -9, 2 * p, ht + 18); }
        const c = Math.min(ht * 0.6, (w * 0.82) / longueur(a, 1)), gx = (w - longueur(a, c)) / 2; x.strokeStyle = 'rgba(24,22,26,.62)'; tracer(x, a, gx, ht * 0.79, c, r, { trait: 0.17, penche: 0.05 }); x.strokeStyle = 'rgba(20,18,22,.72)'; tracer(x, a, gx + 0.6, ht * 0.79 + 0.4, c, tirage(i + 5), { trait: 0.13, penche: 0.05 });
      } else ligne(x, `N° ${a}`, w / 2, ht * 0.55, w * 0.86, ht * 0.8, 'Fira Sans Condensed');
    } };
  }), 2048, PAPIER);
}

/** La page que montre chaque numéro de la salle. vrais(n) : { c, image, ou } pour un numéro en vrac, { tete, logo } pour ceux dont l'image n'est pas publique, { logo } pour un journal relié. */
export function plancheUnes(numeros, vrais = () => ({})) {
  const e = numeros.length > 40 ? 0.8 : 1, l = Math.round(398 * e), h = Math.round(562 * e); // cinq par rang : au-delà de 4096 pixels de haut, certains téléphones refusent l'image. Une salle qui en a beaucoup les montre un peu moins finement
  return planche(numeros.map((n, i) => ({ l, h, dessiner(x, w, ht) {
    const { c, image, ou, tete, logo } = vrais(n), r = tirage(i * 7 + 3);
    if (c) pageEnVrac(x, w, ht, c, image, ou); else if (tete) teteDeJournal(x, w, ht, n.titre, logo, r); else premierePage(x, w, ht, n.titre, lireDate(n.date), r, logo);
  } })), 2048, '#d9d0ba');
}
