"""Les documents de la grande salle, d'après le jeu de données public.   python donnees.py

Source : https://huggingface.co/datasets/fmadore/islam-west-africa-collection, à la révision REVISION. Seules les colonnes utiles sont lues, à distance.
Papier : les articles sans adresse d'origine (URL vide), sauf ceux des titres EN_LIGNE. Les autres ont été pris sur le Web : ils ne sont pas dans les rayonnages, mais à l'écran (coins.json).

Sorties, dans asset/rooms/grande-salle/data/ :
  clippings.json, issues.json : tout ce qu'il faut pour monter la salle et dresser les listes ; les textes répétés y sont rangés dans des dictionnaires
  coins.json : la presse en ligne et les enregistrements déposés
  summaries.fr/, summaries.en/, sources/, toc/ : par titre, demandés à l'ouverture d'un document
et volumes.json, à côté de ce script : la liste des volumes et la place des signets, pour l'assemblage (monter.py)
"""
import sys, io, os, re, json, shutil, datetime, urllib.request, collections, fichiers
from pathlib import Path
import pandas as pd, pyarrow.parquet as pq
from titres import *
sys.stdout.reconfigure(encoding="utf-8")
ICI = Path(__file__).resolve().parent
SORTIE = ICI.parents[2] / "asset" / "rooms" / "grande-salle" / "data"
LOCAL = ICI.parent / "local" / "grande-salle"; LOCAL.mkdir(parents=True, exist_ok=True)
REVISION = "3e4f6e34fb10f04f77a1bb3a1d1b5763d7ad6657"
BASE = f"https://huggingface.co/datasets/fmadore/islam-west-africa-collection/resolve/{REVISION}"

class Loin(io.RawIOBase):
    """Un fichier distant dont on ne lit que les morceaux demandés."""
    def __init__(s, url):
        s.url, s.p = url, 0
        r = urllib.request.urlopen(urllib.request.Request(url, method="HEAD", headers={"User-Agent": "Mozilla/5.0"}), timeout=60)
        s.n = int(r.headers.get("x-linked-size") or r.headers["Content-Length"])
    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.p
    def seek(s, o, d=0): s.p = o if d == 0 else s.p + o if d == 1 else s.n + o; return s.p
    def read(s, k=-1):
        k = min(s.n - s.p if k < 0 else k, s.n - s.p)
        if k <= 0: return b""
        q = urllib.request.Request(s.url, headers={"User-Agent": "Mozilla/5.0", "Range": f"bytes={s.p}-{s.p + k - 1}"})
        b = urllib.request.urlopen(q, timeout=180).read(); s.p += len(b); return b
    def readinto(s, b): d = s.read(len(b)); b[: len(d)] = d; return len(d)

def table(nom, colonnes):
    f = LOCAL / f"{nom}-{REVISION[:8]}.parquet"
    if not f.exists():
        P = pq.ParquetFile(Loin(f"{BASE}/{nom}/train-00000-of-00001.parquet"))
        absentes = [c for c in colonnes if c not in P.schema_arrow.names]; assert not absentes, absentes
        pq.write_table(P.read(columns=colonnes), f, compression="zstd")
    return pd.read_parquet(f).fillna("")

A = table("articles", ["o:id", "identifier", "title", "author", "newspaper", "country", "pub_date", "language", "subject", "spatial", "source", "nb_pages", "URL", "thumbnail", "rights", "descriptionAI", "descriptionAI_en"])
P = table("publications", ["o:id", "identifier", "title", "newspaper", "issue", "country", "pub_date", "language", "source", "nb_pages", "URL", "thumbnail", "rights", "tableOfContents"])

propre = lambda t: " ".join(str(t).split())
liste = lambda s: [propre(x) for x in str(s).split("|") if x.strip()]
numero = lambda x: int(re.fullmatch(r"iwac-(?:article|issue)-(\d{7})", x).group(1))
empreinte = lambda u: (re.search(r"/files/[a-z]+/([0-9a-f]{40})\.jpg$", str(u)) or [None, ""])[1]
class Rang(dict):
    """Un dictionnaire de textes répétés : chacun n'est écrit qu'une fois."""
    def __call__(s, x): return s.setdefault(x, len(s))
def ecrire(chemin, objet, lignes=False): return fichiers.ecrire(str(SORTIE / chemin), objet, lignes)

for d in ("summaries.fr", "summaries.en", "sources", "toc"): shutil.rmtree(SORTIE / d, ignore_errors=True)
web = A.URL.astype(str).str.strip().ne("") | A.newspaper.isin(EN_LIGNE)
papier = A[(A.country != "Togo") & ~web].sort_values(["pub_date", "identifier"])
ligne_ = A[(A.country != "Togo") & web]

# ---------------------------------------------------------------- les coupures
langues, auteurs, sujets, lieux, sources = Rang(), Rang(), Rang(), Rang(), Rang(); langues("Français")
titres, volumes, poids, places = {}, {}, collections.Counter(), {(n, p): i for i, n, p, *_ in RELIES + VRACS}
hors = papier[[(n, p) not in places for n, p in zip(papier.newspaper, papier.country)]]
assert hors.empty, hors.groupby(["country", "newspaper"]).size().to_dict()
unite = {i: u for i, _, _, u, _ in RELIES}
for (nom, pays), g in papier.groupby(["newspaper", "country"]):
    t = places[nom, pays]; L = []
    for r in g.itertuples(index=False):
        r = dict(zip(g.columns, r)); n = numero(r["identifier"])
        L.append([int(r["o:id"]), n, r["pub_date"], langues(r["language"]) if r["language"] else 0, propre(r["title"]), [auteurs(x) for x in liste(r["author"])], [sujets(x) for x in liste(r["subject"])], [lieux(x) for x in liste(r["spatial"])], [], 1 if empreinte(r["thumbnail"]) else 0, sources(propre(r["source"])) if r["source"] else -1])
    titres[t] = L
    fr, en = ({numero(i): propre(x) for i, x in zip(g.identifier, g[c]) if x} for c in ("descriptionAI", "descriptionAI_en"))
    for i, x in fr.items(): en.setdefault(i, {"fr": x})   # un résumé qui n'existe qu'en français : la page anglaise le montre, et le dit
    for l, q in (("fr", fr), ("en", en)): poids[f"summaries.{l}"] += ecrire(f"summaries.{l}/{t}.json", q)
    S = {numero(i): empreinte(x) for i, x in zip(g.identifier, g.thumbnail) if empreinte(x)}
    if S: poids["sources"] += ecrire(f"sources/{t}.json", S)
    if t in unite:
        jour = lambda d: datetime.date(*[int(x) for x in (d.split("-") + ["1", "1"])[:3]])
        U = collections.defaultdict(list)
        for c in L:
            d = jour(c[2]); k = (d.year, (d.month - 1) // 3 + 1) if unite[t] == "T" else (d.year, 0)
            debut = datetime.date(d.year, 3 * k[1] - 2, 1) if k[1] else datetime.date(d.year, 1, 1)
            fin = (datetime.date(d.year + (k[1] == 4), (3 * k[1]) % 12 + 1, 1) if k[1] else datetime.date(d.year + 1, 1, 1))
            U[k].append([c[1], round(((d - debut).days + .5) / (fin - debut).days, 4), c[9]])
        serie, (a, q), dernier = [], min(U), max(U)
        while (a, q) <= dernier: # les volumes sans coupure, entre le premier et le dernier, sont sur les tablettes aussi
            serie.append([a, q, U.get((a, q), [])]); a, q = (a + 1, 0) if not q else (a + 1, 1) if q == 4 else (a, q + 1)
        volumes[t] = serie
tailles = {"clippings.json": ecrire("clippings.json", {"langues": list(langues), "auteurs": list(auteurs), "sujets": list(sujets), "lieux": list(lieux), "sources": list(sources), "titres": {i: titres[i] for i, *_ in RELIES + VRACS}}, True)}
(ICI / "volumes.json").write_text("{\n" + ",\n".join(f'"{k}":' + json.dumps(v, separators=(",", ":")) for k, v in volumes.items()) + "\n}\n", encoding="utf-8", newline="\n")
(ICI / "vracs.json").write_text(json.dumps({i: sorted({(c[2]): None for c in titres[i]}) and [[d, [[c[1], c[9]] for c in titres[i] if c[2] == d]] for d in sorted({c[2] for c in titres[i]})] for i, *_ in VRACS}, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")

# ---------------------------------------------------------------- les périodiques islamiques
def sommaire(texte, ou):
    """« p. 4-6, 8 : [RUBRIQUE] TITRE (auteur)\\nrésumé » : la première ligne de chaque bloc. Les résumés restent dans la notice."""
    toc = []
    for bloc in re.split(r"\n\s*\n", str(texte).strip()):
        m = re.match(r"^pp?\. ?([\d][\d ,\-–]*?)\s*:\s*(.+?)(?:\n|$)", bloc.strip())
        if not m:
            if bloc.strip(): perdus.append((ou, bloc.strip()[:90]))
            continue
        t = m.group(2).strip(); rub = re.match(r"^\[([^\]]+)\]\s*(.+)$", t); corps = rub.group(2) if rub else t
        sig = re.search(r"\s*\(([^()]{2,260})\)\s*$", corps); pages = []
        if sig: corps = corps[: sig.start()]
        for x in m.group(1).split(","):
            b = [int(v) for v in re.split(r"[-–]", x.strip()) if v.strip().isdigit()]
            pages += list(range(b[0], b[-1] + 1)) if b and b[-1] - b[0] < 40 else b
        e = {"p": sorted(set(pages)), "t": propre(corps)}
        if rub: e["b"] = propre(rub.group(1))
        if sig: e["a"] = propre(sig.group(1))
        toc.append(e)
    return toc

perdus, entrees = [], 0
lng, src, N = Rang(), Rang(), {}; lng("Français")
Q = P[P.country != "Togo"].copy(); Q["cle"] = [d.split("/")[0] for d in Q.pub_date]; Q = Q.sort_values(["cle", "identifier"])
noms = {n: i for i, n, *_ in PERIODIQUES}; assert set(Q.newspaper) == set(noms), set(Q.newspaper) ^ set(noms)
for nom, g in Q.groupby("newspaper"):
    t = noms[nom]; L, T = [], collections.defaultdict(dict)
    for r in g.itertuples(index=False):
        r = dict(zip(g.columns, r)); n = numero(r["identifier"]); acc = re.search(r"\(([^()]*(?:\([^()]*\)[^()]*)*)\)$", propre(r["title"])) if nom.startswith("An-Nasr") else None
        c = [int(r["o:id"]), n, r["pub_date"], propre(r["issue"]), int(r["nb_pages"] or 0), src(propre(r["source"])) if r["source"] else -1, lng(r["language"]), 1 if empreinte(r["thumbnail"]) else 0, -1]
        if acc: c.append(acc.group(1))
        L.append(c)
        s = sommaire(r["tableOfContents"], r["identifier"]) if r["tableOfContents"] else []; entrees += len(s)
        if s: T[r["pub_date"][:4]][n] = s
    N[t] = L
    for an, x in T.items(): poids["toc"] += ecrire(f"toc/{t}/{an}.json", x)
    S = {numero(i): empreinte(x) for i, x in zip(g.identifier, g.thumbnail) if empreinte(x)}
    if S: poids["sources"] += ecrire(f"sources/{t}.json", S)
tailles["issues.json"] = ecrire("issues.json", {"langues": list(lng), "sources": list(src), "titres": {i: N[i] for i, *_ in PERIODIQUES}}, True)

# ---------------------------------------------------------------- ce qui n'est pas en papier
V = pd.read_parquet(LOCAL / f"audiovisual-{REVISION[:8]}.parquet").fillna("") if (LOCAL / f"audiovisual-{REVISION[:8]}.parquet").exists() else None
if V is None:
    X = pq.ParquetFile(Loin(f"{BASE}/audiovisual/train-00000-of-00001.parquet")); cols = [c for c in ("o:id", "identifier", "title", "creator", "author", "country", "pub_date", "date", "source_type", "source", "medium", "extent", "language", "URL") if c in X.schema_arrow.names]
    pq.write_table(X.read(columns=cols), LOCAL / f"audiovisual-{REVISION[:8]}.parquet", compression="zstd"); V = pd.read_parquet(LOCAL / f"audiovisual-{REVISION[:8]}.parquet").fillna("")
date = "pub_date" if "pub_date" in V else "date"
D = V[V.country.eq("Nigeria")].copy() if (V.country == "Nigeria").any() else V[V.source_type.astype(str).str.contains("eposit")]
E = [[n, p, len(g), int(min(g.pub_date)[:4]), int(max(g.pub_date)[:4])] for (n, p), g in ligne_.groupby(["newspaper", "country"])]
E.sort(key=lambda x: (-x[2], x[0]))
tailles["coins.json"] = ecrire("coins.json", {"ecran": E, "dvd": [[int(r["o:id"]), r["identifier"], propre(r["title"]), str(r[date]), int(str(r["extent"]).strip("PTM") or 0), "ha" if "Haoussa" in str(r["language"]) else ""] for _, r in D.sort_values(["identifier"]).iterrows()]})   # la durée en minutes, et la langue de son titre ; monter.py y ajoute la case de sa photographie

# ---------------------------------------------------------------- de quoi relire
nv = sum(len(v) for v in volumes.values()); vides = sum(1 for v in volumes.values() for x in v if not x[2])
print(f"coupures {sum(map(len, titres.values()))} dont {sum(len(titres[i]) for i in unite)} reliées en {nv} volumes ({vides} sans coupure) ; avec image {sum(c[9] for l in titres.values() for c in l)}")
print(f"en vrac : {sum(len(titres[i]) for i, *_ in VRACS)} coupures, {sum(len({c[2] for c in titres[i]}) for i, *_ in VRACS)} numéros")
print(f"périodiques : {len(N)} titres, {sum(map(len, N.values()))} numéros, {sum(c[7] for l in N.values() for c in l)} couvertures, {entrees} entrées de sommaire ; blocs non lus {perdus[:4]}")
print(f"en ligne : {sum(e[2] for e in E)} articles de {len(E)} titres ; enregistrements {len(D)}")
print("dictionnaires :", {"auteurs": len(auteurs), "sujets": len(sujets), "lieux": len(lieux), "sources": list(sources), "langues": list(langues)}, list(src), list(lng))
print("octets :", tailles, dict(poids))
