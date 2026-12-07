# Pulptextuur van de eierdoos (5-12): grijs geperst karton (gerecycled papier), naadloos herhalend, met code.
# python tools/eierdoos/textuur.py <uit.png>  (512 px = 10 cm)
import sys, numpy as np
from PIL import Image
N = 512; rg = np.random.default_rng(15)
def ruis(schaal):
    """Naadloze ruis: witte ruis door een laagdoorlaatfilter in het frequentiedomein (herhaalt vanzelf)."""
    f = np.fft.fftfreq(N)[:, None] ** 2 + np.fft.fftfreq(N)[None, :] ** 2
    r = np.real(np.fft.ifft2(np.fft.fft2(rg.normal(0, 1, (N, N))) * np.exp(-f * (N / schaal) ** 2))); return (r - r.mean()) / r.std()
v = 0.5 * ruis(6) + 0.35 * ruis(25) + 0.25 * ruis(90)
vezel = np.zeros((N, N))
for _ in range(2500):   # korte vezeltjes (licht en donker), om de rand heen gewikkeld
    x, y, a, l = rg.integers(0, N), rg.integers(0, N), rg.uniform(0, np.pi), rg.integers(4, 14); s = rg.choice([-1, 1]) * rg.uniform(0.3, 0.8)
    for t in range(l): vezel[int(y + t * np.sin(a)) % N, int(x + t * np.cos(a)) % N] += s
vlek = (rg.random((N, N)) > 0.997) * rg.uniform(-1.5, 1.5, (N, N))
basis = np.array([168, 164, 154], float)   # het grijs van een Franse pulpdoos (iets warm)
licht = 1 + 0.045 * v + 0.05 * vezel + 0.08 * vlek
Image.fromarray((basis[None, None] * licht[..., None]).clip(0, 255).astype(np.uint8)).save(sys.argv[1]); print(sys.argv[1])
