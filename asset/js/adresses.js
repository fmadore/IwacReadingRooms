// D'où viennent les fichiers et où mènent les liens. La page donne ses réglages dans un îlot JSON (#settings), écrit par
// view/iwac-reading-rooms/site/room/show.phtml ; ses clés sont en anglais, comme le PHP qui les écrit.

const DEFAUT = {
  lang: 'fr',
  room: '',
  assets: './', // le dossier asset/ du module, ou son équivalent à côté d'une page autonome
  folder: '', // le dossier de la salle, quand il n'est pas à sa place dans asset/ : une page autonome (tools/standalone.mjs)
  version: '', // change l'adresse des fichiers à chaque version du module
  images: 'copies', // « omeka » : les images de la collection, mises au net ici ; « copies » : déjà nettes, dans le dossier de la salle
  files: '', iiif: '', // où Omeka garde ses images, et son service IIIF
  held: null, missing: [], // une page autonome n'emporte parfois que quelques images : les documents qui ont la leur, et ce qu'elle dit des autres, ligne par ligne
  records: '', recordKey: 'identifier', // les notices : <records><identifiant>, ou <records><numéro>
  home: '', // l'accueil du site
  page: '', // cette salle, en pleine page : là où mène « Agrandir », depuis un bloc
  search: '', // la page de recherche ; vide : il n'y en a pas
  rooms: [], // les autres salles : { id, title, url }
  embedded: false, // dans un bloc de page
  list: false, // commencer par la liste, sans la 3D : l'autre lien du bloc y mène
};

const ilot = typeof document === 'undefined' ? null : document.getElementById('settings');
export const reglages = { ...DEFAUT, ...(ilot ? JSON.parse(ilot.textContent) : {}) };

const complete = (chemin) => { const u = new URL(chemin, typeof document === 'undefined' ? 'http://localhost/' : document.baseURI); if (reglages.version) u.searchParams.set('v', reglages.version); return u.href; };
/** Un fichier de la salle ouverte : data/…, img/…, logos/… */
export const adresse = (f) => complete(`${reglages.folder || `${reglages.assets}rooms/${reglages.room}/`}${f}`);
/** Un fichier du moteur. */
export const adresseMoteur = (f) => complete(`${reglages.assets}${f}`);
/** La notice d'un document : { f : son identifiant, id : son numéro dans Omeka }. */
export const notice = (x) => `${reglages.records}${reglages.recordKey === 'id' ? x.id : x.f}`;
/** Les coupures d'un journal entre deux années, dans la page de recherche ; vide s'il n'y en a pas. */
export const recherche = (journal, de, a) => (reglages.search ? `${reglages.search}?${new URLSearchParams({ 'f.newspaper_ss': journal, 'date.from': de, 'date.to': a })}` : '');

/** Reçoit un fichier en comptant les octets au passage. */
export async function recevoir(url, compter = () => {}) {
  const r = await fetch(url);
  if (!r.ok) throw Object.assign(new Error(`Fichier absent (${r.status}) : ${url}`), { statut: r.status });
  if (!r.body) { const b = await r.blob(); compter(b.size); return b; }
  const lecteur = r.body.getReader(), morceaux = [];
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) return new Blob(morceaux, { type: r.headers.get('content-type') || '' });
    morceaux.push(value); compter(value.length);
  }
}
export const recevoirJson = (f, compter) => recevoir(adresse(f), compter).then((b) => b.text()).then(JSON.parse);
