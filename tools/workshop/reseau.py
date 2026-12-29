"""Lire le site public de la collection, une demande à la fois : il ferme la porte à qui se presse."""
import json, time, urllib.error, urllib.request
def octets(u):
    for attendre in (2, 6, 15, None):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=90).read()
        except (urllib.error.URLError, ConnectionError, TimeoutError):
            if attendre is None: raise
            time.sleep(attendre)
def notices(ids, n=40):
    """Les notices de ces numéros, par paquets."""
    return [o for i in range(0, len(ids), n) for o in json.loads(octets('https://islam.zmo.de/api/items?per_page=100&' + '&'.join(f'id[]={x}' for x in ids[i:i + n])))]
