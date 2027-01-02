// La notice publique fait foi. Ne jamais envoyer les cookies d'une session Omeka,
// ni conserver la notice entière, le résumé ou une valeur dont la visibilité est inconnue.
import { reglages } from './adresses.js';
import { relire, conserver } from './cache.js';

export function textePublic(notice, article) {
  if (notice?.['o:is_public'] !== true || String(notice['o:id']) !== String(article.id)
    || !notice['dcterms:identifier']?.some((v) => v['@value'] === article.f)) return '';
  return (notice['bibo:content'] || [])
    .filter((v) => v.is_public === true && v.type === 'literal' && typeof v['@value'] === 'string')
    .map((v) => v['@value'].trim()).filter(Boolean).join('\n\n');
}

const demandes = new WeakMap(), JOUR = 86400000;
export function transcription(c) {
  if (!c?.m || c.m.length || reglages.images !== 'omeka' || !reglages.files || !/^\d+$/.test(c.id)) return null;
  if (!demandes.has(c)) {
    const url = new URL(`../api/items/${c.id}`, reglages.files).href;
    demandes.set(c, charger(c, url).catch(() => { demandes.delete(c); return null; }));
  }
  return demandes.get(c);
}
async function charger(c, url) {
  const cle = `texte/${url}/${c.f}`;
  let r;
  try {
    r = await fetch(url, { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(9000) });
  } catch {
    // Réserver la copie de secours aux ruptures de connexion, jamais aux refus du serveur.
    const copie = await relire(cle);
    if (copie && Date.now() - copie.date < JOUR) return copie.valeur;
    throw new Error('Notice inaccessible');
  }
  if (!r.ok && ![401, 403, 404, 410].includes(r.status)) throw new Error('Notice inaccessible');
  const texte = r.ok ? textePublic(await r.json(), c) : '';
  const permis = texte && !/no-store|private/i.test(r.headers.get('cache-control') || '');
  conserver(cle, texte, permis ? new Blob([texte]).size : 0);
  return texte;
}
