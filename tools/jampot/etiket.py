# Etiket van de volle jampot (5-12, wachtrij nr. 17): een zelfgeschreven papieren etiket met "Jean et Nicole", met code getekend.
# python tools/jampot/etiket.py <uit.png>. Crèmekleurig papier, een met de hand getrokken randje en de naam in schrijfletters
# (Segoe Script, systeemletter van Windows) in blauwzwarte inkt. Het etiket beslaat 110 graden rondom (± 73 x 42 mm, jampot-vol.json);
# getekend op die verhouding en dan naar 512 x 256 (macht van twee voor KTX2).
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
UIT = sys.argv[1]; W, H = 1024, 586   # 73,5 : 42
FONT = "C:/Windows/Fonts/" if os.name == "nt" else "/usr/share/fonts/truetype/"
rg = np.random.default_rng(17)
pap = np.ones((H, W, 3)) * np.array([243, 236, 214]); ruis = rg.normal(0, 1, (H, W)); pap *= (1 + 0.025 * ruis)[..., None]
im = Image.fromarray(pap.clip(0, 255).astype(np.uint8)); dr = ImageDraw.Draw(im); INKT = (28, 34, 78)
def lijn(p, q, dik):
    """Een met de hand getrokken lijn: licht golvend."""
    n = 40; pts = []
    for i in range(n + 1):
        t = i / n; x = p[0] + (q[0] - p[0]) * t; y = p[1] + (q[1] - p[1]) * t; w = np.sin(t * 7 + p[0] * 0.01) * 2.2 + rg.normal(0, 0.5)
        if abs(q[0] - p[0]) > abs(q[1] - p[1]): y += w
        else: x += w
        pts.append((x, y))
    dr.line(pts, fill=INKT, width=dik, joint="curve")
m = 46; lijn((m, m), (W - m, m + 4), 5); lijn((W - m, m + 4), (W - m - 3, H - m), 5); lijn((W - m - 3, H - m), (m + 2, H - m - 3), 5); lijn((m + 2, H - m - 3), (m, m), 5)
f = ImageFont.truetype(os.path.join(FONT, "segoescb.ttf"), 150)
tekst = "Jean et Nicole"; l, t, r, b = dr.textbbox((0, 0), tekst, font=f)
if r - l > W - 4 * m: f = ImageFont.truetype(os.path.join(FONT, "segoescb.ttf"), int(150 * (W - 4 * m) / (r - l))); l, t, r, b = dr.textbbox((0, 0), tekst, font=f)
laag = Image.new("L", im.size, 0); ImageDraw.Draw(laag).text(((W - (r - l)) / 2 - l, (H - (b - t)) / 2 - t - 6), tekst, font=f, fill=255)
laag = laag.rotate(-3, resample=Image.BICUBIC, center=(W / 2, H / 2))   # een tikje scheef, zoals met de hand
im.paste(Image.new("RGB", im.size, INKT), (0, 0), laag.filter(ImageFilter.GaussianBlur(0.6)))
im.resize((512, 256), Image.LANCZOS).save(UIT); print(UIT)
