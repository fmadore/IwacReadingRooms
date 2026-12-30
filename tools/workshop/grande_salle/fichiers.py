"""Écrire les données de la grande salle : un document par ligne, pour que Git montre ce qui change."""
import json, os

def ecrire(chemin, objet, lignes=False):
    """lignes : l'objet a une clé « titres », dont chaque liste s'écrit ligne par ligne. Sinon, une ligne par clé. Rend le nombre d'octets."""
    os.makedirs(os.path.dirname(chemin), exist_ok=True); j = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
    if lignes: t = "{\n" + ",\n".join(f"{j(k)}:" + ("{\n" + ",\n".join(f"{j(a)}:[\n" + ",\n".join(map(j, b)) + "\n]" for a, b in v.items()) + "\n}" if k == "titres" else j(v)) for k, v in objet.items()) + "\n}\n"
    else: t = "{\n" + ",\n".join(f"{j(str(k))}:{j(v)}" for k, v in objet.items()) + "\n}\n"
    open(chemin, "w", encoding="utf-8", newline="\n").write(t); return os.path.getsize(chemin)
