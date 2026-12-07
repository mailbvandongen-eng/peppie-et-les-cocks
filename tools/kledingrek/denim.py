# Textuur van de spijkerbroeken (wachtrij nr. 24, 6-12): één atlas van 512 x 512 met 8 vakken van 128 x 256 (4 naast elkaar, 2 rijen),
# één per variant uit kledingrek.json (kleur, wassing, snorretjes, kapotte knieën). Met code getekend: keper (de schuine weefstreepjes van
# denim), slubs (dikkere draden), vaal gewassen dijen/knieën/zitvlak, tailleband met lusjes en knoop, gulp, steekzakken, muntzakje,
# zijnaden en zoom met goudgele stiksels. De stiksels liggen 1,8 cm binnen de rand: de rand zelf valt op de zijwand van de vorm.
# Elk vak is de voorkant van het sjabloon (regular, binnenbeen 81 cm) recht van voren, plat geprojecteerd:
#   u = 0,5 + x / uv_breed  (x = breedte van de broek, m),   v = 1 + y / uv_lang  (y = 0 bovenkant tailleband, omlaag negatief).
# De vorm (kledingrek.py) gebruikt precies dezelfde projectie op het sjabloon, voor elke broek: de naden vallen dus altijd op de randen,
# ook bij een smalle of wijde pijp. Linksonder in elk vak een donker vlak: de binnenkant (de dichte zoom en de tailleopening).
#   python tools/kledingrek/denim.py <kledingrek.json> <atlas.png> <los.png>
import sys, json, math
import numpy as np
from PIL import Image
S = json.load(open(sys.argv[1], encoding='utf8')); B = S['broek']; UB, UL = B['uv_breed'], B['uv_lang']
CW, CH = 128, 256; rng = np.random.default_rng(24)
px, py = np.meshgrid(np.arange(CW) + 0.5, np.arange(CH) + 0.5)
X = (px / CW - 0.5) * UB; Y = -py / CH * UL          # meter, per pixel (rij 0 = tailleband)

M = B['modellen'][B['sjabloon']['model']]; Y0 = B['pijp_begin']; HEM = -0.29 - B['sjabloon']['binnenbeen']
L_Y = [l[0] for l in B['lijf']][::-1]; L_W = [l[1] for l in B['lijf']][::-1]
def pijp_w(t):   # bovenaan niet breder dan de heup (zoals in kledingrek.py)
    return np.interp(t, [0, 0.12, 0.45, 1.0], [min(M['dij'], np.interp(Y0, L_Y, L_W) - 0.003), M['dij'] * 0.97, M['knie'], M['zoom']])
T = np.clip((Y0 - Y) / (Y0 - HEM), 0, 1); W = pijp_w(T); CX = W / 2 + 0.003      # middellijn van een pijp (|x|)
OUT = W + 0.003                                     # buitenrand van een pijp (|x|)
LIJF = np.interp(-Y, [-l[0] for l in B['lijf']], [l[1] for l in B['lijf']])

def gauss(d2, s): return np.exp(-d2 / (2 * s * s))
def lijn(mask_d, dik=0.0022):
    return (np.abs(mask_d) < dik)
def stippel(langs, aan=3, uit=1):
    return ((langs * 1000 / 4.3).astype(int) % (aan + uit)) < aan   # langs in m; ± 4,3 mm per pixel

atlas = np.zeros((CH * 2, CW * 4, 3), np.float32)
for k, V in enumerate(S['varianten']):
    basis = np.array(V['kleur'], np.float32) / 255; vaal = np.array(V['vaalkleur'], np.float32) / 255; naad = np.array(V['naad'], np.float32) / 255
    # keper: schuine streepjes (periode 3 pixels), plus slubs: dikkere draden die als lange verticale strepen door de stof lopen
    keper = 0.06 * np.sin(2 * np.pi * (px + py) / 3.0)
    slub = np.repeat(rng.normal(0, 1, (1, CW)), CH, 0) * 0.025 + rng.normal(0, 1, (CH, CW)) * 0.035
    slub += np.kron(rng.normal(0, 1, (CH // 8, CW)), np.ones((8, 1))) * 0.03
    # vaal: dijen voor, knieën, zitvlak/heupen; donkerder langs de naden en in de tailleband
    ax = np.abs(X); F = np.zeros_like(X)
    F += 0.9 * gauss((ax - CX) ** 2 / 1.0 + (Y + 0.42) ** 2 / 4.0, 0.05)
    F += 0.75 * gauss((ax - CX) ** 2 + (Y - (Y0 + (HEM - Y0) * 0.45)) ** 2 / 1.5, 0.045)
    F += 0.45 * gauss((ax - 0.11) ** 2 + (Y + 0.15) ** 2, 0.06)
    F += 0.25 * gauss((ax - CX) ** 2 / 3, 0.05) * np.clip((Y0 - Y) / 0.08, 0, 1)   # over de hele pijp iets lichter in het midden
    F *= np.clip((OUT - ax) / 0.03, 0.15, 1) * (Y < -0.045)
    if V.get('snor'):                                              # snorretjes: korte schuine lichte strepen naast het kruis
        for j in range(5):
            yy = -0.27 - j * 0.018; d = (Y - yy) - (ax - 0.02) * (0.35 + j * 0.08)
            F += 0.55 * gauss(d * d, 0.0022) * np.clip((0.09 + j * 0.006 - ax) / 0.04, 0, 1) * (ax > 0.012)
    F = np.clip(F, 0, 1.3) * V['vaal'] / 0.5
    kl = basis[None, None, :] * (1 - np.clip(F, 0, 1)[..., None]) + vaal[None, None, :] * np.clip(F, 0, 1)[..., None]
    kl = kl * (1 + keper + slub)[..., None]
    donker = np.ones_like(X)
    band = Y > -0.04; donker[band] *= 0.86
    donker[(Y < HEM + 0.02)] *= 0.82                              # zoom
    donker[(np.abs(ax - OUT) < 0.004) & (Y < Y0)] *= 0.8          # zijnaad van de pijp (ook de zijwand van de vorm)
    donker[(np.abs(ax - LIJF) < 0.004) & (Y >= Y0)] *= 0.8
    donker[(ax < 0.0045) & (Y < -0.27)] *= 0.55                    # tussen de pijpen (kruis en binnennaad)
    for lx in (0.06, 0.165):                                       # riemlusjes
        donker[(np.abs(ax - lx) < 0.007) & (Y > -0.052)] *= 0.72
    kl *= donker[..., None]
    st = np.zeros_like(X, bool)
    st |= (lijn(Y + 0.005, 0.0018) | lijn(Y + 0.035, 0.0018)) & stippel(X)
    st |= lijn(ax - (OUT - 0.018), 0.0018) & (Y < Y0) & stippel(Y)
    st |= lijn(ax - (LIJF - 0.018), 0.0018) & (Y >= Y0 - 0.02) & (Y < -0.04) & stippel(Y)
    st |= (lijn(Y - (HEM + 0.016), 0.0018)) & stippel(X)
    st |= lijn(ax - 0.022, 0.0016) & (Y < -0.29) & stippel(Y)
    # gulp: J-stiksel rechts van het midden
    gul = np.where(Y > -0.165, np.abs(X - 0.035), np.abs(np.hypot(X, Y + 0.165) - 0.035))
    st |= lijn(gul, 0.0018) & (Y < -0.04) & (Y > -0.205) & (X > -0.002) & stippel(Y)
    # steekzakken: een boog van de tailleband naar de zijkant, de opening iets donkerder
    zak = np.hypot((ax - 0.245) / 1.15, (Y + 0.04)) - 0.115
    kl[(np.abs(zak) < 0.004) & (Y < -0.04) & (Y > -0.14)] *= 0.6
    st |= lijn(zak + 0.009, 0.0018) & (Y < -0.04) & (Y > -0.15) & stippel(X + Y)
    # muntzakje rechts
    st |= ((lijn(X - 0.125) | lijn(X - 0.17)) & (Y < -0.045) & (Y > -0.09) | lijn(Y + 0.09) & (X > 0.125) & (X < 0.17)) & stippel(X + Y)
    kl[st] = naad
    # knoop (koper) en klinknageltjes bij de zakken
    kn = np.hypot(X - 0.0, Y + 0.02); kl[kn < 0.009] = np.array([0.62, 0.42, 0.22]) * (1.15 - kn[kn < 0.009, None] / 0.009 * 0.5)
    for s in (-1, 1):
        kl[np.hypot(X - s * 0.2, Y + 0.05) < 0.004] = (0.72, 0.52, 0.30)
    if V.get('scheur'):                                            # kapotte knieën: witte inslagdraden over een gat
        yk = Y0 + (HEM - Y0) * 0.45; e = ((ax - CX) / 0.05) ** 2 + ((Y - yk) / 0.022) ** 2 < 1
        draad = (np.floor(py) % 3 != 0); kl[e & draad] = (0.93, 0.92, 0.88); kl[e & ~draad] = (0.10, 0.12, 0.16)
    kl[(X < -0.23) & (Y < -0.85)] = basis * 0.45                   # binnenkant
    r, c = divmod(k, 4)
    atlas[(1 - r) * CH:(2 - r) * CH, c * CW:(c + 1) * CW] = np.clip(kl, 0, 1)
img = Image.fromarray((atlas * 255 + 0.5).astype(np.uint8)); img.save(sys.argv[2])
k = S['los'][0]; r, c = divmod(k, 4)
img.crop((c * CW, (1 - r) * CH, (c + 1) * CW, (2 - r) * CH)).save(sys.argv[3])
print('denim', img.size, '+ los vak', k)
