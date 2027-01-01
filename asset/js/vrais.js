// Ce qui vient de la collection tel quel, et que les pages dessinées reçoivent : le logo d'un journal, et les coupures numérisées.
// Une page se dessine avec ce qui est déjà là ; l'image qui arrive ensuite, ou qui arrive en plus fin, la fait redessiner.

import { lireImage, aPlusFin, absente } from './images.js';
import { reglages } from './adresses.js';
import { ligne } from './etiquettes.js';
import { jourSemaine, MOIS } from './modele.js';

const GARDE = 28, images = new Map(); // la dernière demandée est à la fin
export const reprendreCoupures = () => { for (const f of ratees.keys()) if (f.startsWith('coupures/')) ratees.delete(f); };
const ratees = new Map(), REPIT = 4000; // celles qui n'ont pas pu venir, et quand : on ne les redemande pas aussitôt
let mots = { arrive: [], ratee: [] };
/** Ce que la page écrit dans sa langue sur le papier : à la place d'une coupure attendue, ligne par ligne ; et sur une fiche de carton (carton). */
export const nommer = (m) => { mots = m; };
export const dits = () => mots;
/** L'image, la meilleure déjà arrivée ; sinon null. `suite` est appelée chaque fois qu'il en arrive une meilleure.
 *  Une panne l'appelle aussi : la page le dit alors. reste : à garder toute la visite. fine : elle se lira de près. */
export function vraie(f, suite, { compter, reste, fine } = {}) {
  if (!f) return null;
  let q = images.get(f);
  if (!q && performance.now() - (ratees.get(f) ?? -Infinity) < REPIT) return null;
  const poser = (i, bonne) => { if (q.bonne && !bonne) { i.close(); return; } q.image?.close(); q.image = i; q.bonne = bonne; const S = [...q.suites]; if (!q.enRoute) q.suites.clear(); for (const s of S) s(); };
  if (q) images.delete(f);
  else {
    q = { image: null, suites: new Set(), enRoute: 1 };
    q.recue = lireImage(f, { compter }).then((i) => { q.enRoute--; ratees.delete(f); poser(i, false); }).catch(() => { q.enRoute--; if (q.image) return; images.delete(f); ratees.set(f, performance.now()); for (const s of q.suites) s(); }); // une panne de réseau n'empêche pas d'essayer à nouveau, un peu plus tard
  }
  if (fine && !q.fine && aPlusFin(f)) { q.fine = true; q.enRoute++; q.recue.then(() => lireImage(f, { fine: true })).then((i) => { q.enRoute--; poser(i, true); }).catch(() => { q.enRoute--; }); }
  q.reste ||= reste; images.set(f, q);
  if (images.size > GARDE) for (const [g, x] of images) if (x.image && !x.enRoute && !x.reste && g !== f) { x.image.close(); images.delete(g); break; }
  if (suite && (q.enRoute || !q.image)) q.suites.add(suite);
  return q.image;
}
/** Attend des images qui servent dès l'entrée. Sans elles, les pages se dessinent quand même. */
export function attendre(liste, compter) {
  for (const f of liste) vraie(f, null, { compter, reste: true });
  return Promise.all(liste.map((f) => images.get(f)?.recue));
}

/** Imprime une image, ou la part `ou` d'une image, sur le papier : son blanc laisse voir la page. */
export function imprimer(x, image, px, py, l, h, ou = null) {
  x.save(); x.globalCompositeOperation = 'multiply'; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(image, ...(ou || []), px, py, l, h); x.restore();
}

/** Entre les crochets, tant que la coupure n'est pas là : un mot de la page, dans le bleu de la collection. r : sa place, en pixels ; k : pixels par centimètre. */
export function annoncer(x, f, r, k) {
  const L = absente(f) ? reglages.missing : ratees.has(f) && !images.has(f) ? mots.ratee : mots.arrive, corps = Math.min(1.9 * k, r.l / 8);
  x.save(); x.textBaseline = 'alphabetic'; x.fillStyle = 'rgba(35,71,168,.84)';
  L.forEach((t, i) => ligne(x, t, r.x + r.l / 2, r.y + Math.min(r.h * 0.42, 6 * k) + i * corps * 1.35, r.l * 0.88, corps, 'Fira Sans Condensed'));
  x.restore();
}

const NOIR = 'rgba(24,22,26,.92)';
/** Le nom d'un journal dont on n'a pas le logo, composé en capitales sur toute la largeur. */
export const nomEnTete = (x, L, k, nom) => { x.textBaseline = 'alphabetic'; x.fillStyle = NOIR; ligne(x, nom.toUpperCase(), L / 2, 4.6 * k, L - 3 * k, 4.4 * k, 'Besley', { graisse: 800 }); };
/** Le haut d'une première page : le vrai logo, et la date à côté ; sans logo, le nom composé. Rend la hauteur prise. k : pixels par centimètre. date : rien si l'on ne fait que passer. */
export function manchette(x, L, k, nom, logo, date) {
  const m = 1.5 * k, l = logo ? Math.min(18.4 * k, (7 * k * logo.width) / logo.height) : 18.4 * k, h = l * (logo ? logo.height / logo.width : 0.303), X = m + l + 0.8 * k, w = L - m - X; // un logo presque carré se fait plus petit
  x.textBaseline = 'alphabetic'; x.fillStyle = NOIR;
  if (logo) imprimer(x, logo, m, 1.15 * k, l, h);
  else { nomEnTete(x, L, k, nom); x.fillRect(m, 5.3 * k, L - 2 * m, Math.max(1, 0.12 * k)); }
  if (date) {
    const mot = (t, y, corps, plus) => ligne(x, t, logo ? X + w / 2 : L / 2, y * k, logo ? w : L * 0.6, corps * k, 'Fira Sans Condensed', plus);
    if (!logo) mot(`${date.complete ? `${jourSemaine(date)} ` : ''}${date.j || ''} ${MOIS[date.m - 1] || ''} ${date.a}`, 6.55, 1.05);
    else { if (date.complete) mot(jourSemaine(date).toUpperCase(), 2.35, 0.95, { espace: k * 0.05 }); mot(`${date.j === 1 ? '1er' : date.j || ''} ${(MOIS[date.m - 1] || '').toUpperCase()}`, 3.95, 1.3); mot(String(date.a), 6.15, 2.0); }
  }
  const y = (logo ? 1.15 * k + h : 6.85 * k) + 0.45 * k; x.fillStyle = NOIR;
  x.fillRect(m, y, L - 2 * m, Math.max(1, 0.10 * k)); x.fillRect(m, y + 0.2 * k, L - 2 * m, Math.max(1, 0.04 * k));
  return y + 0.3 * k;
}
