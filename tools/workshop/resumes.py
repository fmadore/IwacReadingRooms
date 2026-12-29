"""Les résumés écrits par IA que portent les notices publiques, en français et en anglais (bibo:shortDescription).
python resumes.py → data/summaries.fr.json et data/summaries.en.json : { notice : résumé, ou { "fr" : résumé } s'il n'existe qu'en français }"""
from chemins import DATA, lire
from reseau import notices
import json
# La transcription de cette notice est celle d'un autre article de la même page : son résumé ne parle pas d'elle.
SANS = {'iwac-article-0012391'}
if __name__ == '__main__':
    C = lire(DATA, 'clippings.json'); R = {'fr': {}, 'en': {}}; F = {c['id']: c['f'] for c in C}
    for o in notices(list(F)):
        for v in o.get('bibo:shortDescription', []):
            l = v.get('@language') or 'fr'   # un résumé sans langue est en français
            if v.get('is_public', True) and l in R: R[l][F[str(o['o:id'])]] = ' '.join(v['@value'].split())
    # une notice qui n'a de résumé qu'en français le garde sur la page anglaise, et la page le dit
    R['en'] = {f: R['en'].get(f) or {'fr': r} for f, r in R['fr'].items()}
    for l, r in R.items():
        r = {c['f']: r[c['f']] for c in C if c['f'] in r and c['f'] not in SANS}; open(f'{DATA}/summaries.{l}.json', 'w', encoding='utf-8', newline='\n').write('{\n' + ',\n'.join(f'{json.dumps(f)}:{json.dumps(v, ensure_ascii=False, separators=(",", ":"))}' for f, v in r.items()) + '\n}\n')
        print(l, len(r), 'dont en français seulement', sum(isinstance(v, dict) for v in r.values()))
