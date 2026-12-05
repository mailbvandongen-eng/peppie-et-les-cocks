# Bouwsteen doos (5-12): de indeling van de textuur (atlas) van een doos, gedeeld door het bouwscript (doos.py, in Blender)
# en het textuurscript van elke doos (bv. tools/marlboro/textuur.py). Zo hoeft niemand met de hand UV-coördinaten te tikken.
#
#   from doos_atlas import vlakken, atlas
#   V = vlakken(maat, kraag)          # de vlakken van de doos: naam -> (breedte, hoogte) in meter
#   A = atlas(maat, W, H, kraag)      # naam -> (x0, y0, x1, y1) in pixels (y van boven), plus "_px_per_m"
#
# maat = [b, h, d] in meter: b langs x (breed), h langs y (hoog), d langs z (diep); de voorkant is +z (spel-assen).
# kraag = hoogte (m) van het binnenkraagje van een klapdeksel (sigarettenpakje) of 0.
# Hoe een vlak in de textuur staat (zo teken je hem): rechtop zoals je hem ziet als je ervoor staat;
#   voor/achter/links/rechts: de bovenkant van het vlak boven; boven: van bovenaf gezien met de voorkant onder in beeld;
#   onder: van onderaf gezien met de voorkant boven in beeld; deksel-binnen: de onderkant van het deksel (van onderaf, voorkant boven);
#   kraag-*: de zijkanten van het kraagje (zoals voor/achter/links/rechts), kraag-boven: de bovenkant van het kraagje (van bovenaf).
MARGE = 6   # pixels rond elk vlak (randkleur doorgetrokken, tegen naden bij mipmaps)


def vlakken(maat, kraag=0.0):
    b, h, d = maat
    v = {"voor": (b, h), "rechts": (d, h), "achter": (b, h), "links": (d, h), "boven": (b, d), "onder": (b, d)}
    if kraag:
        v.update({"deksel-binnen": (b, d), "kraag-boven": (b, d), "kraag-voor": (b, kraag), "kraag-rechts": (d, kraag), "kraag-achter": (b, kraag), "kraag-links": (d, kraag)})
    return v


def _plank(v, s, W, H):
    """Planken (rijen) van links naar rechts, hoogste vlakken eerst. Geeft de plekken, of None als het niet past."""
    uit, x, y, rij = {}, 0, 0, 0
    for n, (w, h) in sorted(v.items(), key=lambda kv: (-kv[1][1], -kv[1][0])):
        pw, ph = int(w * s) + 2 * MARGE, int(h * s) + 2 * MARGE
        if pw > W: return None
        if x + pw > W: x, y, rij = 0, y + rij, 0
        if y + ph > H: return None
        uit[n] = (x + MARGE, y + MARGE, x + pw - MARGE, y + ph - MARGE); x += pw; rij = max(rij, ph)
    return uit


def atlas(maat, W, H, kraag=0.0):
    """De grootste schaal (px per m) waarbij alle vlakken in W x H passen."""
    v = vlakken(maat, kraag); lo, hi = 1.0, 100000.0
    for _ in range(40):
        m = (lo + hi) / 2
        if _plank(v, m, W, H): lo = m
        else: hi = m
    a = _plank(v, lo, W, H); a["_px_per_m"] = lo; return a
