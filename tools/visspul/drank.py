# Groepje D van Bobs lijst (5-12): drank. blender -b --factory-startup -P tools/visspul/drank.py -- <werkmap> [naam ...]
# Wijn (rood en wit), whisky en Kronenbourg 1664 (25 cl) bestaan al (assets/drank); hier de fles wodka.
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../bouwstenen'))
import bpy
from bs import Model, mat, tekst
A = sys.argv[sys.argv.index('--') + 1:]; UIT = A[0]; ALLEEN = set(A[1:])
def doe(naam): return not ALLEEN or naam in ALLEEN

if doe('wodka'):
    # Fles wodka 70 cl: helder glas, rond, ⌀ 7,6 cm, 29 cm hoog (de maat van een gewone 70 cl-wodkafles, bv. Smirnoff No. 21:
    # 76 x 290 mm); zilveren schroefdop, wit etiket met een rode band en het woord VODKA (geen merk). Bijna vol (± 65 cl).
    m = Model('wodka'); GL = mat('glas', (235, 242, 245), 0.05, alfa=0.25, dubbel=False); VL = mat('wodka', (240, 246, 250), 0.05, alfa=0.12)
    DOP = mat('dop', (190, 192, 198), 0.3, 0.9); ET = mat('etiket', (245, 244, 238), 0.6); RD = mat('etiket-rood', (178, 28, 36), 0.5); TX = mat('tekst-zwart', (30, 30, 34), 0.5)
    R = 0.038
    prof = [(0, 0), (R - 0.004, 0), (R, 0.004), (R, 0.205), (R - 0.004, 0.222), (0.024, 0.238), (0.0145, 0.252), (0.0135, 0.262), (0.0135, 0.272), (0, 0.272)]
    m.draai(GL, prof, n=32)
    m.draai(VL, [(0, 0.006), (R - 0.004, 0.006), (R - 0.004, 0.2), (R - 0.01, 0.215), (0, 0.215)], n=24)
    m.draai(DOP, [(0, 0.262), (0.0155, 0.262), (0.0155, 0.29), (0.014, 0.2905), (0, 0.2905)], n=24)
    m.draai(ET, [(R + 0.0006, 0.07), (R + 0.0006, 0.165)], n=32, dicht=False)            # rondom etiket (de wikkel)
    m.draai(RD, [(R + 0.0009, 0.105), (R + 0.0009, 0.13)], n=32, dicht=False)
    tekst(m, ET, 'VODKA', 0.016, (0, 0.1175, R + 0.0016), rond=R); tekst(m, TX, '70 cl', 0.009, (0, 0.085, R + 0.0012), rond=R); tekst(m, TX, '37,5 %', 0.009, (0, 0.148, R + 0.0012), rond=R)
    m.knoop('greep', (0, 0.12, 0)); m.knoop('opening', (0, 0.272, 0)); m.knoop('dop', (0, 0.29, 0)); m.klaar(UIT, glad=40)
print('KLAAR')
