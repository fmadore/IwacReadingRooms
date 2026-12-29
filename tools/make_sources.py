"""Writes asset/rooms/<room>/sources.json: where Omeka keeps the image of every clipping and cover of a room.

    python tools/make_sources.py togo                 # refresh from the public API
    python tools/make_sources.py togo --recipes F     # also merge F, the crops and cover recipes measured in the workshop

The module ships thumbnails only. The browser takes each image from the collection and cleans it (asset/js/net.js), so a file replaced
in Omeka is replaced here too, once this script has run again: `h` is the name Omeka gives a stored file, and it changes with it.
If only `h` is stale, the reader still gets the image, through the IIIF service and the media id.

  clippings: { identifier: { piece: { m: media id, h: file name, r?: [left, top, right, bottom] trimmed, as shares } } }
  covers:    { identifier: { m, h, w: width the corners were measured at, c: corners, k?: light, t?: stamp, b?: stamp over rules } }

Standard library only. Reads public records, writes one file.
"""
import argparse, json, pathlib, time, urllib.error, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
API = 'https://islam.zmo.de/api'


def get(url):
    """One request at a time, and again after a pause: the site closes the connection on a client in a hurry."""
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    for wait in (2, 6, 15, None):
        try:
            with urllib.request.urlopen(request, timeout=60) as answer:
                return json.load(answer)
        except (urllib.error.URLError, ConnectionError, TimeoutError):
            if wait is None:
                raise
            time.sleep(wait)


def by_id(resource, ids, size=50):
    """Many records in few requests: { id: record }."""
    ids, found = [str(i) for i in ids], {}
    for i in range(0, len(ids), size):
        query = '&'.join(f'id[]={x}' for x in ids[i:i + size])
        found.update({str(x['o:id']): x for x in get(f'{API}/{resource}?{query}&per_page={size}')})
    return found


def file_name(media):
    url = ((media.get('thumbnail_display_urls') or {}).get('large') or '')
    return url.rsplit('/', 1)[-1].split('.')[0] if '/files/large/' in url else ''


def main():
    options = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    options.add_argument('room'); options.add_argument('--recipes', type=pathlib.Path)
    a = options.parse_args(); folder = ROOT / 'asset' / 'rooms' / a.room; target = folder / 'sources.json'
    old = json.loads(target.read_text('utf-8')) if target.exists() else {'clippings': {}, 'covers': {}}
    recipes = json.loads(a.recipes.read_text('utf-8')) if a.recipes else {'crops': {}, 'covers': {}}
    clippings = json.loads((folder / 'data' / 'clippings.json').read_text('utf-8')); issues = json.loads((folder / 'data' / 'issues.json').read_text('utf-8'))
    # an item lists its media in their order: the k-th image is the k-th piece of the clipping
    items = by_id('items', [x['id'] for x in clippings + issues]); media = by_id('media', [m['o:id'] for i in items.values() for m in i.get('o:media') or []], 100)
    out, missing = {'clippings': {}, 'covers': {}}, []

    def images(x):
        found = [media.get(str(m['o:id'])) for m in (items.get(x['id']) or {}).get('o:media') or []]
        return [m for m in found if m and str(m.get('o:media_type') or '').startswith('image/')]

    for c in clippings:
        found, pieces = images(c), {}
        for k in [p[0] for p in c['m']] if c.get('m') else range(1, len(found) + 1):   # not measured yet: every image it has
            if k > len(found):
                missing.append(f"{c['f']} piece {k}"); continue
            m = found[k - 1]; piece = {'m': m['o:id'], 'h': file_name(m)}
            crop = recipes['crops'].get(f"{c['f']}-{k}") or (old['clippings'].get(c['f'], {}).get(str(k)) or {}).get('r')
            if crop: piece['r'] = crop
            pieces[str(k)] = piece
        out['clippings'][c['f']] = pieces
    for n in issues:
        recipe = {**old['covers'].get(n['f'], {}), **recipes['covers'].get(n['f'], {})}; m = media.get(str(recipe.get('m'))) or (images(n) or [None])[0]
        if not m:
            missing.append(f"{n['f']} cover"); continue
        out['covers'][n['f']] = {**recipe, 'm': m['o:id'], 'h': file_name(m)}
    lines = [f'  {json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in out['clippings'].items()]; covers = [f'  {json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in out['covers'].items()]
    target.write_text('{\n "clippings": {\n' + ',\n'.join(lines) + '\n },\n "covers": {\n' + ',\n'.join(covers) + '\n }\n}\n', 'utf-8', newline='\n')
    print(f"{len(lines)} clippings, {sum(len(v) for v in out['clippings'].values())} pieces, {len(covers)} covers"); print('missing:', missing or 'none')
    print('without a file name:', [k for k, v in out['covers'].items() if not v['h']] + [f'{k}-{p}' for k, v in out['clippings'].items() for p, q in v.items() if not q['h']] or 'none')


if __name__ == '__main__':
    main()
