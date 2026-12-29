"""La page de chaque coupure dans son journal, d'après les notices publiques (bibo:pages).   python pages.py → mesures/pages.json : { notice : [pages] }"""
from chemins import DATA, lire
from coupures import mesurer
from reseau import notices
if __name__ == '__main__':
    C = lire(DATA, 'clippings.json'); N = {str(o['o:id']): o for o in notices([c['id'] for c in C])}
    P = {c['f']: [int(v['@value']) for v in N[c['id']].get('bibo:pages', []) if str(v.get('@value', '')).strip().isdigit()] for c in C}
    mesurer(dict(sorted(P.items())), 'pages.json'); print(len(P), 'coupures, sans page :', [f for f, p in P.items() if not p])
