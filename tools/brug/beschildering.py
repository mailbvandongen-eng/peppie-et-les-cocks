# python -I tools/brug/beschildering.py <atlas.png> <balustrade.png> <map met ambientCG Concrete034 en Concrete043A (1K-JPG, uitgepakt)>
# Tekent de atlas van de brug (indeling: atlas_brug.py) en de balustradetextuur met alfa. Het beton komt uit de dam
# (tools/dam/beschildering.py: beton(), ruis(), strepen(), op ambientCG Concrete034/043A, CC0); hier alleen wat de brug eigen heeft:
# wegstrepen, trottoir, de natte voet van poten en landhoofden, en het art-deco-boogjespatroon van de balustrade (straatbeeld, Commons 4).
import sys, os
import numpy as np
from PIL import Image, ImageDraw
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HIER, '..', 'dam'))
import beschildering as DB                     # tools/dam/beschildering.py (laad, ruis, strepen, beton)
sys.path.insert(0, HIER)
from atlas_brug import ATLAS, ATLAS_H, REGIO, KLEUREN, kleur_px, BALUSTRADE_PX
import importlib.util as _iu                   # maten.py van de brug onder een eigen naam ('maten' is in DB al die van de dam)
_sp = _iu.spec_from_file_location('brugmaten', os.path.join(HIER, 'maten.py')); M = _iu.module_from_spec(_sp); _sp.loader.exec_module(M)

def grootte(naam): x0, y0, x1, y1 = REGIO[naam][0]; return x1 - x0, y1 - y0

def weg():
    w, h = grootte('weg'); a = np.full((h, w, 3), 104, np.float32) + DB.ruis(w, h, 10, 7)[..., None] + DB.ruis(w, h, 2, 5)[..., None]
    a += np.asarray(DB.rng.normal(0, 6, (h, w, 1)), np.float32)        # grind in het asfalt
    pm = w / REGIO['weg'][2][0]                                         # px per meter (u = langs de weg, v = dwars)
    wit = np.array((214, 214, 204), np.float32)
    mid = h // 2; streep = int(3.0 * pm); lijn = max(2, int(0.12 * pm))
    for x0 in (0, int(13 * pm)): a[mid - lijn // 2:mid + lijn // 2 + 1, x0:x0 + streep] = wit   # middenstreep: 3 m streep, 10 m tussenruimte (T1)
    for r in (int(0.25 * pm), h - int(0.25 * pm)): a[r - lijn // 2:r + lijn // 2 + 1, :] = wit * 0.92   # kantstrepen
    a *= 1 + DB.ruis(w, h, 30, 0.06)[..., None]; return a

def band_onder(map_):
    """Poten, kolommen, landhoofden: v = model-y (REGIO 'beton-onder'); donker en groenig vlak boven het maaiveld/water, regenstrepen."""
    w, h = grootte('beton-onder'); y_o, y_b, _ = REGIO['beton-onder'][2]; a = DB.beton(map_, w, h, 0.93, 'pijler')
    yy = y_b - (np.arange(h) + 0.5) / h * (y_b - y_o)
    nat = np.clip((4.5 - yy) / 3.0, 0, 1)[:, None, None]                 # tot ± 4 m boven het peil: hoogwatersporen, mos
    a = a * (1 - 0.35 * nat) + np.array((70, 78, 58), np.float32) * 0.25 * nat
    return DB.strepen(a, 70, 0.6, 0.15)

def balustrade():
    """Eén vak tussen twee palen: 8 boogjes (doorkijk, alfa 0) tussen dunne stijltjes; plint en leuning zitten in de vorm zelf."""
    w, h = BALUSTRADE_PX; a = np.zeros((h, w, 4), np.uint8)
    beton = np.clip(np.array(KLEUREN['beton-licht'], np.float32) * (1 + DB.ruis(w, h, 8, 0.06)[..., None]), 0, 255)
    a[..., :3] = beton.astype(np.uint8); a[..., 3] = 255
    m = Image.new('L', (w, h), 255); d = ImageDraw.Draw(m)
    n = M.BALUSTRADE_BOOGJES; paal = int(w * 0.07); bw = (w - 2 * paal) / n; st = bw * 0.40   # stijltje tussen de boogjes
    for i in range(n):
        x0 = paal + i * bw + st / 2; x1 = paal + (i + 1) * bw - st / 2; r = (x1 - x0) / 2; top = h * 0.12; bodem = h * 0.92
        d.rectangle([x0, top + r, x1, bodem], fill=0); d.ellipse([x0, top, x1, top + 2 * r], fill=0)
    al = np.asarray(m); a[..., 3] = al
    a[..., :3] = np.where(al[..., None] > 0, a[..., :3], 40)             # rand van de gaten donker (geen lichte halo bij mipmaps)
    return a

def main(uit, uit_bal, map_):
    A = np.zeros((ATLAS_H, ATLAS, 3), np.float32)
    def zet(naam, arr): x0, y0, x1, y1 = REGIO[naam][0]; A[y0:y1, x0:x1] = arr
    w, h = grootte('beton'); zet('beton', DB.strepen(DB.beton(map_, w, h, 1.03), 50, 0.4, 0.10))
    zet('beton-onder', band_onder(map_))
    w, h = grootte('trottoir'); t = DB.beton(map_, w, h, 0.9); t[::max(1, h // 3)] *= 0.7; zet('trottoir', t)   # voegen om de meter
    w, h = grootte('onderkant'); zet('onderkant', DB.strepen(DB.beton(map_, w, h, 0.72, 'pijler'), 40, 0.8, 0.2))
    zet('weg', weg())
    w, h = grootte('asfalt'); zet('asfalt', np.full((h, w, 3), 106, np.float32) + DB.ruis(w, h, 10, 8)[..., None] + np.asarray(DB.rng.normal(0, 6, (h, w, 1)), np.float32))
    for naam, rgb in KLEUREN.items():
        x0, y0, x1, y1 = kleur_px(naam); A[y0:y1, x0:x1] = rgb
    Image.fromarray(np.clip(A, 0, 255).astype(np.uint8)).save(uit)
    Image.fromarray(balustrade(), 'RGBA').save(uit_bal); print('atlas', uit, 'balustrade', uit_bal, file=sys.stderr)

if __name__ == '__main__': main(*sys.argv[1:4])
