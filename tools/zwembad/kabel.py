# blender -b -P tools/zwembad/kabel.py -- <uit.glb>
# De drijvende kabel van de Dolphin S300i (Maytronics): blauwe PVC-kabel (Ø 9 mm) die op het water blijft drijven, met de
# swivel-tule aan de robotkant (grijze trekontlasting die in het swivelhuis boven op de robot steekt) en de zwarte stekker
# aan de kant van de voeding. In het echt 17-18 m (maytronics.com); hier 12 m. De S300i-kabel heeft geen losse drijvers
# (de drijvers op de foto's van de Nautilus CC Plus horen bij dat model).
# Skinned keten: 25 botten kabel_00 (robotkant, s = 0) .. kabel_24 (stekkerpunt, s = 12 m), om de 0,5 m.
# Rustpose: kabel recht langs +z, kabel_00 in de oorsprong. De botten zijn geen keten in de hiërarchie maar allemaal
# kinderen van het skelet, zodat het spel elk bot direct op een punt van een kromme kan zetten:
#   bot.position = punt_i (in de ruimte van het kabel-object), bot.quaternion = draai(+z -> raaklijn_i) * rust_quaternion_i.
import bpy, sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gemeen import *

UIT = sys.argv[sys.argv.index('--') + 1:][0]
leeg()
KABEL = mat('kabel', '#2e64cf', 0.42)
TULE = mat('tule', '#c9cdd1', 0.4)
STEKKER = mat('stekker', '#16171a', 0.45)

L, NB = 12.0, 25
STAP = L / (NB - 1)
namen = [f'kabel_{i:02d}' for i in range(NB)]
arm = skelet('kabel', [(nm, (0, 0, i * STAP)) for i, nm in enumerate(namen)])

def gewicht(s):
    t = min(max(s / STAP, 0), NB - 1 - 1e-9); i = int(t); w = t - i
    return [(namen[i], 1 - w), (namen[i + 1], w)]

# straalprofiel langs de kabel: (s, r, materiaal-index)
prof = [(0.0, 0.0085, 1), (0.012, 0.0085, 1), (0.016, 0.0075, 1), (0.055, 0.0052, 1), (0.065, 0.0045, 0)]
s = 0.08
while s < L - 0.12: prof.append((s, 0.0045, 0)); s += 0.06 if s < 1.0 or s > L - 1.0 else 0.1
prof += [(L - 0.115, 0.0045, 0), (L - 0.10, 0.0060, 2), (L - 0.075, 0.0095, 2), (L - 0.072, 0.0118, 2), (L - 0.020, 0.0118, 2),
         (L - 0.018, 0.0135, 2), (L - 0.003, 0.0135, 2), (L, 0.0125, 2)]
K = 8
verts, faces, gew, mats = [], [], [], []
for (s, r, mi) in prof:
    for j in range(K):
        a = 2 * math.pi * j / K; verts.append((r * math.cos(a), r * math.sin(a), s)); gew.append(gewicht(s))
for i in range(len(prof) - 1):
    for j in range(K):
        faces.append((i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j)); mats.append(max(prof[i][2], prof[i + 1][2]) if prof[i][2] != prof[i + 1][2] else prof[i][2])
for (i, s) in ((0, 0.0), (len(prof) - 1, L)):
    c = len(verts); verts.append((0, 0, s)); gew.append(gewicht(s))
    for j in range(K):
        faces.append((c, i * K + (j + 1) % K, i * K + j) if i == 0 else (c, i * K + j, i * K + (j + 1) % K)); mats.append(prof[i][2])
o = maak('kabel-mesh', verts, faces, [KABEL, TULE, STEKKER])
for p_, m_ in zip(o.data.polygons, mats): p_.material_index = m_
normalen(o)
huid(o, arm, gew)
print('driehoeken:', driehoeken())
exporteer(UIT, False)
