# Maakt de texturen van het zwembad (Bob 6-12, ref/zwembad-tegels-pad-zeehond.jpg) uit echte CC0-texturen van ambientCG:
#   assets/zwembad-tegels.jpg (+ -normaal): "Tiles132A" (blauwe zwembadtegels, 12 × 12 per beeld), elk tegeltje opnieuw gekleurd met de tinten
#     van Bobs foto (licht-, middel-, donkerblauw, grijsblauw, hier en daar lila/grijs) en lichte voegen; reliëf en glans van het origineel blijven.
#     Eén beeld = 60 cm (tegels van 5 cm).
#   assets/zwembad-rand.jpg (+ -normaal): "Granite002A" (graniet), bijgekleurd naar de grijs-beige korrelige rand op de foto, met een voeg om de 50 cm.
#     Eén beeld = 1 m.
# Gebruik: python3 tools/zwembad/tegels.py <map met Tiles132A_2K-JPG_*.jpg> <map met Granite002A_2K-JPG_*.jpg> <uitmap>
import sys, numpy as np
from PIL import Image
tm, gm, uit = sys.argv[1:4]
rng = np.random.default_rng(6122026)
N = 12
a = np.asarray(Image.open(f"{tm}/Tiles132A_2K-JPG_Color.jpg").convert("RGB")).astype(np.float32) / 255
H = a.shape[0]; P = H / N
s = a.max(2) - a.min(2)
tegel = np.clip((s - 0.12) / 0.2, 0, 1)                        # 1 = tegel, 0 = voeg (de voeg is grijs, de tegel verzadigd)
lum = a @ np.array([0.3, 0.55, 0.15], np.float32)
# tinten van de foto (gemeten, iets lichter: de foto is 's avonds met flits); kans per tint
TINT = [((78, 122, 168), 0.20), ((100, 140, 182), 0.17), ((70, 104, 140), 0.13), ((126, 160, 190), 0.16), ((116, 148, 176), 0.14),
        ((102, 132, 160), 0.12), ((140, 138, 168), 0.05), ((150, 152, 160), 0.03)]
kl = np.array([t for t, _ in TINT], np.float32) / 255; kans = np.array([p for _, p in TINT]); kans /= kans.sum()
out = np.empty_like(a)
yy, xx = np.mgrid[0:H, 0:H]
ti, tj = (yy / P).astype(int).clip(0, N - 1), (xx / P).astype(int).clip(0, N - 1)
keus = rng.choice(len(kl), size=(N, N), p=kans)
jit = rng.normal(0, 0.035, (N, N, 1)).astype(np.float32)        # elk tegeltje net iets anders
doel = (kl[keus] + jit).clip(0, 1)[ti, tj]
# detail binnen het tegeltje: lichtheid t.o.v. het gemiddelde van dat tegeltje (wolkjes en glans van het origineel)
som = np.zeros((N, N)); cnt = np.zeros((N, N)); w = tegel > 0.9
np.add.at(som, (ti[w], tj[w]), lum[w]); np.add.at(cnt, (ti[w], tj[w]), 1)
gem = (som / np.maximum(cnt, 1))[ti, tj]
detail = (lum / np.maximum(gem, 1e-3)) ** 1.6                  # iets sterker: op de foto zijn de tegeltjes gevlamd
# een zachte veeg licht/donker per tegeltje, zoals het geglazuurde mozaïek op de foto
fase = rng.uniform(0, 6.3, (N, N))[ti, tj]; hoek = rng.uniform(0, 3.14, (N, N))[ti, tj]
u = ((xx % P) * np.cos(hoek) + (yy % P) * np.sin(hoek)) / P
veeg = 1 + 0.09 * np.sin(u * 5.5 + fase)
t_rgb = doel * (detail * veeg)[..., None]
voeg = np.clip(0.78 + (lum[..., None] - lum.mean()) * 0.8, 0, 1) * np.array([1.0, 1.0, 0.96], np.float32)   # lichte voegen (foto: bijna wit)
out = t_rgb * tegel[..., None] + voeg * (1 - tegel[..., None])
Image.fromarray((out.clip(0, 1) * 255 + 0.5).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(f"{uit}/zwembad-tegels.jpg", quality=92)
Image.open(f"{tm}/Tiles132A_2K-JPG_NormalGL.jpg").convert("RGB").resize((1024, 1024), Image.LANCZOS).save(f"{uit}/zwembad-tegels-normaal.jpg", quality=92)

# de rand: graniet, minder contrast, naar grijs-beige (foto: gemiddeld 144,132,117 's avonds; overdag lichter)
g = np.asarray(Image.open(f"{gm}/Granite002A_2K-JPG_Color.jpg").convert("RGB")).astype(np.float32) / 255
gl = g @ np.array([0.3, 0.55, 0.15], np.float32)
d = (gl - gl.mean()) * 0.75
basis = np.array([186, 176, 160], np.float32) / 255
r = (basis + d[..., None]).clip(0, 1)
# fijne donkere puntjes (poriën) en lichte korrels, zoals de gegoten steen op de foto
Hg = r.shape[0]
for n_, kleur, a_ in [(9000, (0.38, 0.35, 0.31), 0.7), (6000, (0.93, 0.91, 0.87), 0.5)]:
    ys, xs = rng.integers(0, Hg, n_), rng.integers(0, Hg, n_)
    for dy in (0, 1):
        for dx in (0, 1):
            r[(ys + dy) % Hg, (xs + dx) % Hg] = r[(ys + dy) % Hg, (xs + dx) % Hg] * (1 - a_) + np.array(kleur) * a_
# voegen: om de 50 cm in beide richtingen een smalle donkere naad (randstenen van 50 × 50)
for k in (0, Hg // 2):
    for o, f in ((-3, 0.85), (-2, 0.7), (-1, 0.6), (0, 0.55), (1, 0.6), (2, 0.7), (3, 0.85)):
        r[:, (k + o) % Hg] *= f; r[(k + o) % Hg, :] *= f
Image.fromarray((r * 255 + 0.5).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(f"{uit}/zwembad-rand.jpg", quality=92)
nm = np.asarray(Image.open(f"{gm}/Granite002A_2K-JPG_NormalGL.jpg").convert("RGB")).astype(np.float32)
Image.fromarray(nm.astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(f"{uit}/zwembad-rand-normaal.jpg", quality=92)
print("klaar")
