// Ce que l'on voit par les fenêtres. La salle le peint (LIEU.cour) ; ici, on le met hors de mise au point : l'œil est réglé sur la salle.

import * as T from '../lib/three-0.187.0.min.js';
import { toile, texture, tirage } from './etiquettes.js';
import { LIEU } from './lieu.js';

/** Une salle qui ne dit rien de son dehors : un ciel voilé, un peu plus dense vers le haut, et rien d'autre. L'ambiance lui donne sa clarté et sa couleur. */
const CIEL = {
  x: [-600, 1400], y: [-100, 900], loin: 700,
  peindre(x, L, H) {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#c9d4dc'); g.addColorStop(0.55, '#dfe4e4'); g.addColorStop(1, '#e9e6dd');
    x.fillStyle = g; x.fillRect(0, 0, L, H);
  },
};
export const dehors = () => LIEU.cour || CIEL;

export function peindreCour() {
  const { x: [x0, x1], y: [y0, y1], peindre } = dehors(), L = 768, H = Math.round((L * (y1 - y0)) / (x1 - x0)), [c, x] = toile(L, H);
  peindre(x, L, H, tirage(41));
  // réduite, puis agrandie en douceur
  const [petit, p] = toile(L >> 2, H >> 2), [net, q] = toile(L >> 1, H >> 1);
  p.imageSmoothingQuality = q.imageSmoothingQuality = 'high'; p.drawImage(c, 0, 0, L >> 2, H >> 2); q.drawImage(petit, 0, 0, L >> 1, H >> 1);
  return texture(net, { wrapS: T.MirroredRepeatWrapping });
}
