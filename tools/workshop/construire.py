"""Les documents de la salle, d'après leurs notices publiques. python construire.py   → data/clippings.json et data/issues.json

Entrées, dans local/ : coupures.parquet et publications.parquet (donnees.py), pacific.json (notices publiques d'islam.zmo.de) ;
dans mesures/ : unes.json (l'ordre des couvertures dans img/unes.webp), titres.json (la manchette de chaque une), pages.json (la page de chaque
coupure, pages.py), pieces.json et pieces-togo.json (les images numérisées : presse privée, coupures.py ; Togo-Presse, togo_presse.py).
Les résumés des coupures sont à part : resumes.py.

python construire.py pages   → ne refait que les pages et les morceaux numérisés de clippings.json
"""
import sys, json, re, pandas as pd
from chemins import DATA, LOCAL, MESURES, lignes, lire
sys.stdout.reconfigure(encoding="utf-8")

def completer(C):
    """p : les pages de la coupure dans le journal. m : ses morceaux numérisés, un par page, [rang, largeur, hauteur] en centimètres ; pour le premier de la presse privée, aussi sa place sur img/coupures.webp, en pixels."""
    P, M = lire(MESURES, "pages.json"), {**lire(MESURES, "pieces.json"), **lire(MESURES, "pieces-togo.json")}
    for x in C:
        x.pop("p", None); x.pop("m", None)
        if P.get(x["f"]): x["p"] = P[x["f"]]
        if x["f"] in M: x["m"] = M[x["f"]]
    print("à mesurer :", [x["f"] for x in C if x["f"] not in M] or "rien", "| mesurés pour rien :", sorted(set(M) - {x["f"] for x in C}) or "rien")
    return C
if sys.argv[1:] == ["pages"]: lignes(completer(lire(DATA, "clippings.json")), DATA, "clippings.json"); print("pages et morceaux ajoutés"); sys.exit()

# ---------------------------------------------------------------- les coupures
a = pd.read_parquet(f"{LOCAL}/coupures.parquet").fillna("").sort_values(["newspaper","pub_date","o:id"])
liste = lambda s: [x.strip() for x in str(s).split("|") if x.strip()]
C = [{"id": r["o:id"], "f": r["identifier"], "j": r["newspaper"], "d": r["pub_date"], "l": r["language"], "t": " ".join(r["title"].split()), "a": liste(r["author"]), "s": liste(r["subject"]), "g": liste(r["spatial"])} for _, r in a.iterrows()]
assert all(x["f"].startswith("iwac-article-") for x in C) and all(r["iwac_url"].endswith(r["identifier"]) for _, r in a.iterrows())
lignes(completer(C), DATA, "clippings.json")

# ---------------------------------------------------------------- les numéros complets
perdus = []
def sommaire(texte, ou):
    """« p. 4-6, 8 : [RUBRIQUE] TITRE (auteur)\\nrésumé » → une ligne par article."""
    toc = []
    for bloc in re.split(r"\n\s*\n", str(texte).strip()):
        m = re.match(r"^pp?\. ?([\d][\d ,\-–]*?)\s*:\s*(.+?)(?:\n(.*))?$", bloc.strip(), re.S)
        if not m: perdus.append((ou, bloc[:120])); continue
        t = m.group(2).strip(); res = " ".join((m.group(3) or "").split())
        rub = re.match(r"^\[([^\]]+)\]\s*(.+)$", t); sig = re.search(r"\s*\(([^()]{2,260})\)\s*$", t)
        rubr = rub.group(1) if rub else ""; corps = rub.group(2) if rub else t
        if sig: corps = corps[: -len(sig.group(0))] if corps.endswith(sig.group(0)) else re.sub(r"\s*\([^()]*\)\s*$", "", corps)
        pages = []
        for x in m.group(1).split(","):
            b = [int(v) for v in re.split(r"[-–]", x.strip()) if v.strip().isdigit()]
            pages += list(range(b[0], b[-1] + 1)) if b else []
        toc.append({"p": sorted(set(pages)), "b": rubr, "t": " ".join(corps.split()), "a": sig.group(1) if sig else "", "r": res})
    return toc

UNES = {q["f"]: i for i, q in enumerate(lire(MESURES, "unes.json"))}; MANCHETTES = lire(MESURES, "titres.json")
# La notice du n° 194 donne le 23 août ; sa une porte « 23 juillet 2013 », entre le n° 193 (11 juillet) et le n° 195 (5 août).
IMPRIMEE = {"iwac-issue-0001312": "2013-07-23"}
def numero(id, f, j, n, d, p, toc): d = IMPRIMEE.get(f, d); return {"id": str(id), "f": f, "j": j, "n": n, "d": d, "p": int(p), "u": UNES[f], "une": MANCHETTES[f], "toc": sommaire(toc, f"{j} {n or d}")}

p = pd.read_parquet(f"{LOCAL}/publications.parquet"); p = p[p["source"].eq(lire(LOCAL, "local.json")["source"])]
N = [numero(r["o:id"], r["identifier"], "Le Rendez-Vous", str(r["issue"]), r["pub_date"], r["nb_pages"], r["tableOfContents"]) for _, r in p.iterrows()]
un = lambda x, k: (x.get(k) or [""])[0]
N += [numero(x["id"], x["f"], "Le Pacific", un(x, "issue"), un(x, "date"), un(x, "numPages"), "\n\n".join(x["tableOfContents"])) for x in lire(LOCAL, "pacific.json")]
N.sort(key=lambda x: (x["j"] != "Le Rendez-Vous", x["d"]))
lignes(N, DATA, "issues.json")

# ---------------------------------------------------------------- de quoi relire
print("coupures", len(C), "| blocs non lus", perdus)
for j in ("Le Rendez-Vous", "Le Pacific"):
    L = [x for x in N if x["j"] == j]
    print(j, len(L), "numéros,", sum(len(x["toc"]) for x in L), "articles ;", ", ".join(f"{x['n'] or '–'} ({x['d']}, {x['p']} p., {len(x['toc'])})" for x in L))
    print("   pages hors du numéro :", [(x["n"], t["p"]) for x in L for t in x["toc"] if not t["p"] or max(t["p"]) > x["p"]], "| sans résumé :", sum(1 for x in L for t in x["toc"] if not t["r"]), "| titre le plus long", max(len(t["t"]) for x in L for t in x["toc"]))
print("caractères rares :", "".join(sorted({c for x in C for c in x["t"] if ord(c) > 0x17F})))
