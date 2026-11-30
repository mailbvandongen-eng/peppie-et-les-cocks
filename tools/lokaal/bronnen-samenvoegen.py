# Voegt de bronregels uit tools/lokaal/bronnen-nieuw/*.json samen in assets/bronnen.json, en meldt assets zonder bron.
# Een regel met "was": <oud pad> verhuist de oude regel; "vervangt": true overschrijft een bestaande regel.
import json, glob, collections, os

p = "assets/bronnen.json"
b = json.load(open(p, encoding="utf8"), object_pairs_hook=collections.OrderedDict)
n, weg = 0, []
for f in sorted(glob.glob("tools/lokaal/bronnen-nieuw/*.json")):
    d = json.load(open(f, encoding="utf8"), object_pairs_hook=collections.OrderedDict)
    items = d.items() if isinstance(d, dict) else [(x.get("pad") or x.get("bestand"), x) for x in d]
    for k, v in items:
        if not isinstance(v, dict) or not k or k.startswith("_"):
            continue
        was = v.get("was")
        if was and was in b and was != k:
            weg.append(was)
            b.pop(was)
        b[k] = collections.OrderedDict((kk, vv) for kk, vv in v.items() if kk in ("naam", "bron", "maker", "licentie"))
        n += 1
open(p, "w", encoding="utf8").write(json.dumps(b, ensure_ascii=False, indent=1) + "\n")
print("samengevoegd:", n, "| verhuisd:", weg)
alle = []
for x in glob.glob("assets/**/*.*", recursive=True):
    r = os.path.relpath(x, "assets").replace(os.sep, "/")
    if r.startswith("_") or r in ("bronnen.json", "catalogus.json"):
        continue
    alle.append(r)
print("zonder bron:", [a for a in alle if a not in b])
