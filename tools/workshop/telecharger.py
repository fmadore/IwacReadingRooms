"""Les images dont les autres scripts ont besoin, prises sur le site public de la collection, une à la fois.   python telecharger.py
local/coupures/<notice>-<morceau>.jpg : ce qu'Omeka garde en « large », 800 pixels. local/unes/<notice>.jpg : 1 100 pixels, par le service IIIF.
Où elles sont : sources.json (python tools/make_sources.py <salle>). Ces images ont leurs ayants droit : elles restent dans local/."""
import os
from chemins import LOCAL, SALLE, lire
from reseau import octets
if __name__ == '__main__':
    S = lire(SALLE, 'sources.json'); os.makedirs(f'{LOCAL}/coupures', exist_ok=True); os.makedirs(f'{LOCAL}/unes', exist_ok=True)
    T = [(f'{LOCAL}/coupures/{f}-{k}.jpg', f"https://islam.zmo.de/files/large/{s['h']}.jpg") for f, v in S['clippings'].items() for k, s in v.items()]
    T += [(f'{LOCAL}/unes/{f}.jpg', f"https://islam.zmo.de/iiif/3/{s['m']}/full/{s.get('w', 1100)},/0/default.jpg") for f, s in S['covers'].items()]
    manque = [t for t in T if not os.path.exists(t[0])]; print(len(T), 'images,', len(manque), 'à prendre')
    for f, u in manque: b = octets(u); open(f, 'wb').write(b)
