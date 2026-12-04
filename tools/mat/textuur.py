# python tools/mat/textuur.py
# Maakt de texturen van de onthaakmat (Bob 4-12, ref/onthaakmat-1..4.jpg): een donkere, glanzende mat van PVC-gecoat weefsel,
# met kreukels, en een wit meetlint met cm-streepjes langs de lange rand (zoals op foto 2). Geen merklogo's.
#  - stof: naadloze tegel van 40 x 40 cm (1024 px): het weefsel onder de coating (hoogtekaart "Fabric014" van ambientCG, CC0,
#    al in tools/zeil/dl), heel vlak; daarover scherpe kreukels (PVC kreukt in korte harde vouwen) en zachte bobbels.
#    Kleur: bijna zwart, iets blauwgrijs (gemeten op foto 1: ± 20-30 van 255); kreukels iets lichter (de coating wordt dof).
#    Ruwheid: glanzend (± 0,3), kreukels matter.
#  - lint: de opdruk langs de lange rand, 2,60 m x 13,5 cm (4096 x 256 px): een lange witte lijn, om de cm een streepje,
#    om de 5 cm een langer, om de 10 cm het langste met het getal erbij (10 .. 250), zoals op foto 2.
# Uit: tools/mat/stof/mat-kleur.jpg, mat-normaal.jpg (OpenGL/glTF), mat-ruw.jpg (glTF: G = ruwheid), lint.png.
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HIER = os.path.dirname(os.path.abspath(__file__))
UIT = os.path.join(HIER, 'stof'); os.makedirs(UIT, exist_ok=True)
N = 1024; TEGEL = 0.40
rng = np.random.default_rng(11)

# ---------- weefsel ----------
d = Image.open(os.path.join(HIER, '../zeil/dl/Fabric014/Fabric014_1K-JPG_Displacement.jpg')).convert('L')
d = d.resize((N // 4, N // 4), Image.LANCZOS)                     # 10 cm per herhaling: fijn weefsel onder de coating
d = np.asarray(d, dtype=np.float32) / 255.0
weef = np.tile(d, (4, 4))[:N, :N]; weef = (weef - weef.mean()) / (weef.std() + 1e-6)

# ---------- kreukels: korte harde vouwen, periodiek ----------
M = 512
yy, xx = np.mgrid[0:M, 0:M].astype(np.float32) / M
kreuk = np.zeros((M, M), np.float32)
for k in range(150):
    cx, cy = rng.random(2); hoek = rng.random() * np.pi
    L = rng.uniform(0.04, 0.3) / 2; w = rng.uniform(0.002, 0.006); a = rng.uniform(0.3, 1.0) * (1 if rng.random() < 0.5 else -1)
    dx = (xx - cx + 0.5) % 1.0 - 0.5; dy = (yy - cy + 0.5) % 1.0 - 0.5
    ux, uy = np.cos(hoek), np.sin(hoek); t = dx * ux + dy * uy; n = -dx * uy + dy * ux
    kreuk += a * np.clip(1 - (t / L) ** 2, 0, 1) ** 1.5 * np.exp(-np.abs(n) / w)
ruis = rng.normal(size=(M, M)).astype(np.float32)
f = np.fft.fftfreq(M)[:, None] ** 2 + np.fft.fftfreq(M)[None, :] ** 2
bobbel = np.real(np.fft.ifft2(np.fft.fft2(ruis) * np.exp(-f * (M / 6) ** 2))); bobbel /= bobbel.std()
op = lambda a: np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((N, N), Image.BICUBIC))
kreuk = op(kreuk); bobbel = op(bobbel)

px = TEGEL / N
h = weef * 0.00003 + kreuk * 0.0009 + bobbel * 0.0012
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
nx, ny, nz = -gx, gy, np.ones_like(h); l = np.sqrt(nx * nx + ny * ny + nz * nz)
Image.fromarray(((np.stack([nx / l, ny / l, nz / l], -1) * 0.5 + 0.5) * 255 + 0.5).astype(np.uint8)).save(os.path.join(UIT, 'mat-normaal.jpg'), quality=92)

stress = np.clip(np.abs(kreuk), 0, 1)
basis = np.array([0.085, 0.09, 0.10], np.float32)
kl = basis[None, None, :] * (1 + 0.08 * np.clip(weef, -2, 2)[..., None] / 2 + 0.06 * bobbel[..., None]) + 0.03 * stress[..., None]
Image.fromarray((np.clip(kl, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(UIT, 'mat-kleur.jpg'), quality=92)
ruw = np.clip(0.28 + 0.03 * np.clip(weef, -2, 2) / 2 + 0.2 * stress, 0, 1)
Image.fromarray((np.stack([np.ones_like(ruw), ruw, np.zeros_like(ruw)], -1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(UIT, 'mat-ruw.jpg'), quality=92)

# ---------- het meetlint ----------
# beeld-x = langs de mat (0 = kopeinde, 4096 px = 2,60 m), beeld-y = dwars (0 = de buitenrand van de strook, 256 px = 13,5 cm)
LW, LH, LL, LB = 4096, 256, 2.60, 0.135
pxm, pym = LW / LL, LH / LB
NUL = 0.05                                   # 0 cm ligt 5 cm van het kopeinde
im = Image.new('RGB', (LW, LH), tuple(int(c * 255 + 0.5) for c in basis)); dr = ImageDraw.Draw(im)
wit = (226, 226, 222)
lijnY = 0.018 * pym                          # de lange lijn, 1,8 cm van de buitenrand
dr.rectangle([NUL * pxm, lijnY - 0.0025 * pym, (NUL + 2.5) * pxm, lijnY + 0.0025 * pym], fill=wit)
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(0.028 * pym))
for cm in range(0, 251):
    x = (NUL + cm / 100) * pxm; lang = 0.05 if cm % 10 == 0 else 0.03 if cm % 5 == 0 else 0.016; b = 0.0024 if cm % 10 == 0 else 0.0016
    dr.rectangle([x - b / 2 * pxm, lijnY, x + b / 2 * pxm, lijnY + lang * pym], fill=wit)
    if cm % 10 == 0 and cm > 0:
        t = str(cm); tb = dr.textbbox((0, 0), t, font=font); tw, th = tb[2] - tb[0], tb[3] - tb[1]
        s = Image.new('L', (tw + 8, th + 8), 0); ImageDraw.Draw(s).text((4 - tb[0], 4 - tb[1]), t, font=font, fill=255)
        s = s.rotate(90, expand=True)        # het getal staat langs het lint, zoals op foto 2
        im.paste(Image.new('RGB', s.size, wit), (int(x - s.size[0] / 2), int(lijnY + 0.06 * pym)), s)
im.save(os.path.join(UIT, 'lint.png'))
print('klaar', UIT)
