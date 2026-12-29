"""Les notices des coupures et des périodiques que garde le lieu, dans le jeu de données public de la collection (Hugging Face, sans jeton).
python donnees.py → local/coupures.parquet et local/publications.parquet

Le lieu est nommé dans local/local.json. SHA : la révision lue. En changer, c'est changer les documents de la salle : recompter après."""
import pyarrow.parquet as pq
from huggingface_hub import HfFileSystem
from chemins import LOCAL, lire
SHA = '52b2ca73cab5b9468486092ec8afbbf623becec5'
QUOI = {'coupures': ('articles', ['o:id', 'identifier', 'iwac_url', 'title', 'author', 'newspaper', 'pub_date', 'language', 'subject', 'spatial', 'source']),
        'publications': ('publications', ['o:id', 'identifier', 'iwac_url', 'newspaper', 'issue', 'pub_date', 'nb_pages', 'tableOfContents', 'source'])}
if __name__ == '__main__':
    fs = HfFileSystem(token=False); lieu = lire(LOCAL, 'local.json')['source']
    for nom, (sous, colonnes) in QUOI.items():
        p = f'datasets/fmadore/islam-west-africa-collection@{SHA}/{sous}/train-00000-of-00001.parquet'
        d = pq.read_table(p, columns=colonnes, filters=[('source', '==', lieu)], filesystem=fs).to_pandas(); d.to_parquet(f'{LOCAL}/{nom}.parquet'); print(nom, len(d))
