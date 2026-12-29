"""Les six numéros du Pacific : le lieu ne les a pas, ils viennent des notices publiques de la collection.   python pacific.py → local/pacific.json"""
import json
from chemins import LOCAL
from reseau import notices
NUMEROS = [11337, 11335, 11338, 11336, 11334, 11339]
CHAMPS = {'issue': 'bibo:issue', 'date': 'dcterms:date', 'numPages': 'bibo:numPages', 'tableOfContents': 'dcterms:tableOfContents'}
if __name__ == '__main__':
    publiques = lambda o, t: [v['@value'] for v in o.get(t, []) if v.get('is_public', True) and '@value' in v]
    N = {o['o:id']: {'id': o['o:id'], 'f': next(v for v in publiques(o, 'dcterms:identifier') if v.startswith('iwac-issue-')), **{k: publiques(o, t) for k, t in CHAMPS.items()}} for o in notices(NUMEROS)}
    json.dump([N[i] for i in NUMEROS], open(f'{LOCAL}/pacific.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1); print([(n['f'], n['issue'], n['date'], len(n['tableOfContents'])) for n in N.values()])
