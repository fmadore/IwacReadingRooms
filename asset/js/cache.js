// Cache local commun aux salles. Un refus de stockage, un quota ou un autre onglet
// en cours de mise à jour ne doivent jamais empêcher la lecture.
const LIMITE = 40 * 1024 * 1024;
let ouverture;
function base() {
  ouverture ??= new Promise((resolve, reject) => {
    const requete = indexedDB.open('iwac-reading-rooms-cache', 1);
    requete.onupgradeneeded = () => {
      requete.result.createObjectStore('fichiers');
      requete.result.createObjectStore('index', { keyPath: 'cle' }).createIndex('date', 'date');
    };
    requete.onerror = requete.onblocked = () => reject(new Error('Stockage indisponible'));
    requete.onsuccess = () => {
      const db = requete.result;
      db.onversionchange = () => { db.close(); ouverture = null; };
      resolve(db);
    };
  });
  return ouverture;
}

export async function relire(cle) {
  try {
    const db = await base();
    return await new Promise((resolve) => {
      const r = db.transaction('fichiers').objectStore('fichiers').get(cle);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => resolve();
    });
  } catch { return undefined; }
}

// Les deux magasins changent ensemble. Pour faire de la place on ne lit que les
// tailles, jamais les images ni les textes. Les anciennes versions partent en premier.
async function modifier(action) {
  const db = await base();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['fichiers', 'index'], 'readwrite');
    tx.oncomplete = resolve;
    tx.onabort = reject;
    action(tx.objectStore('fichiers'), tx.objectStore('index'));
  });
}
export function viderCache() {
  return modifier((f, index) => { f.clear(); index.clear(); });
}
export function conserver(cle, valeur, taille) {
  if (taille > LIMITE) return;
  return modifier((f, index) => {
    if (!taille) { f.delete(cle); index.delete(cle); return; }
    const date = Date.now();
    f.put({ valeur, date }, cle);
    index.put({ cle, taille, date });
    const liste = index.index('date').getAll();
    liste.onsuccess = () => {
      let poids = liste.result.reduce((s, o) => s + o.taille, 0);
      for (const o of liste.result) {
        if (poids <= LIMITE) break;
        f.delete(o.cle); index.delete(o.cle); poids -= o.taille;
      }
    };
  }).catch(() => {}); // navigation privée, quota atteint
}
