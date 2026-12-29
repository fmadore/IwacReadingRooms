"""Les logos des titres, tels que les collections d'Omeka les donnent (local/logos/), mis au net pour la page (logos/, dans la salle).   python logos.py

Togo-Presse ne fait que 231 pixels de large et porte les traces du JPEG : on l'agrandit, puis chaque point reprend la plus proche des cinq couleurs
du dessin. Rien n'est redessiné ni ajouté. Le Rendez-Vous et Le Pacific sont repris tels quels.
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from chemins import LOCAL, LOGOS
K = 12            # agrandissement de travail
SORTIE = 4        # agrandissement gardé
PALETTE = np.array([[255, 255, 255], [176, 208, 243], [226, 26, 34], [18, 20, 190], [18, 22, 62]], float)   # blanc, bleu clair, rouge, bleu du cadre, encre des textes

def lab(a):
    a = np.asarray(a, float) / 255; a = np.where(a > .04045, ((a + .055) / 1.055) ** 2.4, a / 12.92)
    m = a @ np.array([[.4122, .2119, .0883], [.5363, .6807, .2817], [.0514, .1074, .6300]]); m = np.cbrt(np.clip(m, 0, None))
    return m @ np.array([[.2105, 1.9780, .0259], [.7936, -2.4286, .7828], [-.0041, .4506, -.8087]])

def togo_presse():
    im = Image.open(f'{LOCAL}/logos/togo-presse.webp').convert('RGB'); L, H = im.size
    g = im.resize((L * K, H * K), Image.BICUBIC).filter(ImageFilter.GaussianBlur(K * .28)); a = np.asarray(g, float)
    d = ((lab(a)[:, :, None, :] - lab(PALETTE)[None, None]) ** 2 * np.array([1, 1.4, 1.4])).sum(-1); n = d.argmin(-1)
    # vote du voisinage : un liseré né du mélange de deux couleurs ne fait pas une couleur de plus
    votes = np.stack([np.asarray(Image.fromarray(((n == i) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(K * .30)), float) for i in range(len(PALETTE))], -1); n = votes.argmax(-1)
    net = np.asarray(Image.fromarray(PALETTE[n].astype(np.uint8)).resize((L * SORTIE, H * SORTIE), Image.LANCZOS), float).copy()
    # Dans chaque bande, deux couleurs seulement : le fond et l'encre. La part d'encre se lit dans l'image agrandie, les petits textes gardent donc leurs traits.
    f = np.asarray(im.resize((L * SORTIE, H * SORTIE), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 90, 0)), float)
    def bande(x0, y0, x1, y1, fond, encre, canal, dur, seuil=.5):
        z = (slice(round(y0 * SORTIE), round(y1 * SORTIE)), slice(round(x0 * SORTIE), round(x1 * SORTIE))); q = f[z] @ np.array(canal); A, B = np.array(PALETTE[fond]) @ canal, np.array(PALETTE[encre]) @ canal
        t = np.clip(((q - A) / (B - A) - seuil) * dur + .5, 0, 1)[..., None]; net[z] = PALETTE[fond] * (1 - t) + PALETTE[encre] * t
    LUM, VERT = np.array([.3, .59, .11]), np.array([0, 1., 0])
    bande(25, 2.4, 208, 12.6, 1, 4, LUM, 1.7, .52); bande(22, 55.4, 226, 66.6, 1, 4, LUM, 1.7, .52); bande(21.5, 17.6, 226, 52.4, 2, 0, VERT, 3.2); bande(4.6, 28.5, 16.6, 62, 2, 0, VERT, 1.8, .46)
    return Image.fromarray(np.clip(net, 0, 255).astype(np.uint8))

if __name__ == '__main__':
    os.makedirs(LOGOS, exist_ok=True); S = LOGOS + '/'
    togo_presse().save(S + 'togo-presse.webp', quality=90, method=6)
    im = Image.open(f'{LOCAL}/logos/le-rendez-vous.png').convert('RGBA'); im.save(S + 'le-rendez-vous.webp', quality=90, method=6)
    im = Image.open(f'{LOCAL}/logos/le-pacific.jpg').convert('RGB'); im.save(S + 'le-pacific.webp', quality=88, method=6)
    for f in sorted(os.listdir(S)): print(f, Image.open(S + f).size, os.path.getsize(S + f) // 1024, 'Ko')
