# python tools/zeil/textuur.py
# Maakt de naadloze textuur van het witte PE-afdekzeil (één tegel = 43,2 x 43,2 cm, 2048 px):
#  - het weefsel: de platte PE-bandjes (± 3 mm breed) uit "Fabric014" van ambientCG (CC0), hoogtekaart 3 x 3 keer herhaald
#    en heel vlak gemaakt (de bandjes zijn aan twee kanten gelamineerd, je ziet alleen een fijn ruitje);
#  - kreukels: korte scherpe vouwlijnen (zoals op de productfoto) en zachte bobbels, naadloos (alles periodiek);
#  - kleur: gebroken wit, iets grijzig (het doek is dun en laat wat licht door), vouwlijnen iets witter ("stresswit");
#  - ruwheid: glanzend gelamineerd PE (± 0,4), vouwen iets matter.
# Uit: tools/zeil/stof/weefsel-kleur.jpg, weefsel-normaal.jpg (OpenGL/glTF), weefsel-ruw.jpg (glTF: G = ruwheid).
import os
import numpy as np
from PIL import Image

HIER = os.path.dirname(os.path.abspath(__file__))
UIT = os.path.join(HIER, 'stof'); os.makedirs(UIT, exist_ok=True)
N = 2048                                   # pixels per tegel
TEGEL = 0.432                              # meter per tegel
rng = np.random.default_rng(7)

# ---------- weefsel: hoogtekaart van Fabric014 (1024 px = 48 x 56 bandjes) -> 3 x 3 in de tegel ----------
d = Image.open(os.path.join(HIER, 'dl/Fabric014/Fabric014_1K-JPG_Displacement.jpg')).convert('L')
d = d.resize((N // 3 + 1, N // 3 + 1), Image.LANCZOS)          # 683 px = 14,4 cm -> bandjes van ± 3 mm
d = np.asarray(d, dtype=np.float32) / 255.0
d = np.tile(d, (3, 3))[:N, :N]
weef = (d - d.mean()) / (d.std() + 1e-6)                          # genormaliseerd

# ---------- kreukels: korte vouwlijnen, periodiek ----------
M = 1024                                                            # rekenen op halve resolutie, daarna opschalen
yy, xx = np.mgrid[0:M, 0:M].astype(np.float32) / M                 # 0..1 over de tegel
kreuk = np.zeros((M, M), np.float32)
for k in range(260):
    cx, cy = rng.random(2); hoek = rng.random() * np.pi
    hoek = hoek if rng.random() < 0.5 else (rng.normal(0, 0.25) + (np.pi / 2 if rng.random() < 0.5 else 0))  # vaak langs de draad
    L = rng.uniform(0.03, 0.22) / 2                                 # halve lengte (deel van de tegel)
    w = rng.uniform(0.0015, 0.005)                                  # breedte van de vouw
    a = rng.uniform(0.3, 1.0) * (1 if rng.random() < 0.6 else -1)
    dx = (xx - cx + 0.5) % 1.0 - 0.5; dy = (yy - cy + 0.5) % 1.0 - 0.5
    ux, uy = np.cos(hoek), np.sin(hoek)
    t = dx * ux + dy * uy; n = -dx * uy + dy * ux
    langs = np.clip(1 - (t / L) ** 2, 0, 1) ** 1.5                  # loopt aan de uiteinden uit
    kreuk += a * langs * np.exp(-np.abs(n) / w)
# zachte bobbels: gefilterde ruis (FFT = automatisch naadloos)
ruis = rng.normal(size=(M, M)).astype(np.float32)
f = np.fft.fftfreq(M)[:, None] ** 2 + np.fft.fftfreq(M)[None, :] ** 2
bobbel = np.real(np.fft.ifft2(np.fft.fft2(ruis) * np.exp(-f * (M / 7) ** 2)))
bobbel /= bobbel.std()
def op(a):                                                          # naar volle resolutie
    return np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((N, N), Image.BICUBIC))
kreuk = op(kreuk); bobbel = op(bobbel)

# ---------- hoogte -> normaal (hoogtes in meter) ----------
px = TEGEL / N                                                      # meter per pixel
h = weef * 0.00006 + kreuk * 0.0007 + bobbel * 0.0010
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px)
gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
nx, ny, nz = -gx, gy, np.ones_like(h)                               # OpenGL: groen = +v (beeld-y loopt naar beneden)
l = np.sqrt(nx * nx + ny * ny + nz * nz)
nrm = np.stack([nx / l, ny / l, nz / l], -1) * 0.5 + 0.5
Image.fromarray((nrm * 255 + 0.5).astype(np.uint8)).save(os.path.join(UIT, 'weefsel-normaal.jpg'), quality=92)

# ---------- kleur en ruwheid ----------
stress = np.clip(np.abs(kreuk), 0, 1)
basis = np.array([0.905, 0.915, 0.915], np.float32)                 # sRGB, gebroken wit (gemeten op de foto: ± 230-235)
kl = basis[None, None, :] * (1 + 0.035 * np.clip(weef, -2, 2)[..., None] / 2) + 0.025 * stress[..., None]
kl += (bobbel[..., None] * 0.008)
Image.fromarray((np.clip(kl, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(UIT, 'weefsel-kleur.jpg'), quality=92)
ruw = np.clip(0.42 + 0.05 * np.clip(weef, -2, 2) / 2 + 0.12 * stress, 0, 1)
r = np.stack([np.ones_like(ruw), ruw, np.zeros_like(ruw)], -1)      # glTF: R ongebruikt, G = ruwheid, B = metaal
Image.fromarray((r * 255 + 0.5).astype(np.uint8)).save(os.path.join(UIT, 'weefsel-ruw.jpg'), quality=92)
print('klaar', UIT)
