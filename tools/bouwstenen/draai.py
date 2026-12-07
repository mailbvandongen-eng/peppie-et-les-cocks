# Bouwsteen draaivorm (5-12): alles wat rond is en uit één stuk, een profiel rondom gedraaid: bloempot, asbak, kom, beker, emmer, schaal.
# Een nieuw rond voorwerp is een spec (JSON) met een profiel in millimeter; geen nieuw Blender-script. (Glas met een deksel: pot.py.)
#
#   blender -b --factory-startup -P tools/bouwstenen/draai.py -- <spec.json> <uit.glb>
#
# spec (mm; (r, y): straal en hoogte, y = 0 is de onderkant):
#   "naam"        naam van de wortelknoop
#   "segmenten"   rondom (standaard 32: zuinig, R17)
#   "profiel"     gesloten omtrek: van het midden van de onderkant langs de buitenkant omhoog tot de rand, dan langs de binnenkant
#                 omlaag tot het midden van de binnenbodem. Alles ná het hoogste punt telt als binnenkant (voor de inhoud).
#   "kleur" [r, g, b], "ruw", "metaal", "dekking" (< 1 = doorzichtig, alpha blend: glas zonder transmission, R17), "hoek" (scherpe randen, graden)
#   "dichtheid"   kg/m3 van het materiaal (glas 2500, pp-plastic 900, aardewerk 2000): voor het gewicht
#   "inkepingen"  optioneel { "aantal", "breed", "diep", "r" (midden van de inkeping), "begin" (graden, de eerste vanaf +z = voorkant) }:
#                 ronde uitsparingen in de bovenrand (de rustplekjes van een asbak). Knopen "rust-1..n": midden van de sigaret die erin
#                 ligt (straal "sigaret", standaard 4 mm), de eigen x-as wijst naar buiten (het filter), -x naar het midden (de as valt in de kom).
#   "stapel"      optioneel true: rekent uit hoeveel hoger een tweede exemplaar in deze komt te staan als je ze in elkaar stapelt
#                 (de buitenkant van de bovenste raakt de binnenkant van de onderste); "stapel_min" mm (stapelrandjes) als ondergrens.
#                 Knoop "stapel": daar komt de wortel van het volgende exemplaar (instancing: alleen y verschilt).
# Knopen: <naam> (wortel), "vorm" (mesh), "rand" (midden van de bovenrand), "bodem" (midden van de binnenbodem), en zo nodig "rust-*", "stapel".
# Drukt af: maat, driehoeken, inhoud tot de rand, gewicht, stapelafstand.
import bpy, sys, json, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vormen import *
arg = sys.argv[sys.argv.index('--') + 1:]; SPEC, OUT = arg[:2]
S = json.load(open(SPEC, encoding='utf8')); leeg_scene()
mm = lambda p: [(r / 1000, y / 1000) for r, y in p]
PROF = mm(S['profiel']); SEG = S.get('segmenten', 32)
top_i = max(range(len(PROF)), key=lambda i: (PROF[i][1], -i)); rand_y = PROF[top_i][1]
BUITEN, BINNEN = PROF[:top_i + 1], PROF[top_i:]

# hoeken rondom; bij inkepingen extra hoeken in elke inkeping, zodat de ronde uitsparing glad is
hoeken = [2 * math.pi * j / SEG for j in range(SEG)]; vervorm = None; K = S.get('inkepingen')
if K:
    n, rk, half, diep = K['aantal'], K.get('r', 50) / 1000, K['breed'] / 2000, K['diep'] / 1000
    a0 = math.radians(90 - K.get('begin', 0))   # de eerste inkeping aan de voorkant (+z), dan rondom
    midden = [a0 + 2 * math.pi * i / n for i in range(n)]; dh = half / rk
    hoeken = [a for a in hoeken if all(abs(math.remainder(a - m, 2 * math.pi)) > dh * 1.08 for m in midden)]
    for m in midden: hoeken += [m + dh * (-1 + 2 * k / 12) for k in range(13)]
    hoeken = sorted(a % (2 * math.pi) for a in hoeken)
    y_band = rand_y - diep * 1.15   # alles boven deze hoogte zakt mee in de inkeping (zet in het profiel een punt net onder deze hoogte, anders trekt de wand scheef)
    def vervorm(a, r, y):
        if y <= y_band: return r, y
        d = min(abs(math.remainder(a - m, 2 * math.pi)) for m in midden) * rk
        if d >= half: return r, y
        s = math.sqrt(max(0.0, 1 - (d / half) ** 2))   # halve cirkel: de sigaret ligt erin
        return r, y - s * diep * (y - y_band) / (rand_y - y_band)

w = wortel(S['naam'])
m = mat(S['naam'], S['kleur'], S.get('ruw', 0.5), S.get('metaal', 0.0), S.get('dekking', 1.0))
vorm = draai('vorm', PROF, hoeken, S.get('hoek', 40), vervorm, ouder=w, materiaal=m)
leeg('rand', (0, rand_y, 0), w); bodem_y = BINNEN[-1][1]; leeg('bodem', (0, bodem_y, 0), w)

if K:
    sig = S.get('sigaret', 4) / 1000
    for i, a in enumerate(midden): leeg('rust-%d' % (i + 1), (rk * math.cos(a), rand_y - diep + sig, rk * math.sin(a)), w, rot_y=-a)

def r_op(prof, y):
    """Straal van een (deel)profiel op hoogte y (lineair; buiten het bereik: None)."""
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        lo, hi = min(y0, y1), max(y0, y1)
        if lo <= y <= hi and hi - lo > 1e-9: return r0 + (r1 - r0) * (y - y0) / (y1 - y0)
    return None
inh = 0.0; N = 600
for i in range(N):
    y = bodem_y + (i + 0.5) * (rand_y - bodem_y) / N; r = r_op(BINNEN, y)
    if r: inh += math.pi * r * r * (rand_y - bodem_y) / N
v_mat, _ = inhoud(vorm); massa = v_mat * S.get('dichtheid', 1000)

stapel = None
if S.get('stapel'):
    # de laagste dy waarbij de buitenkant (zonder het midden van de bodem) overal binnen de binnenkant van de onderste blijft
    bp = [(r, y) for r, y in BUITEN if r > 1e-6]
    for k in range(0, int(rand_y * 1000 * 4)):
        dy = k / 4000; ok = True
        for j in range(60):
            y = bp[0][1] + (rand_y - bp[0][1]) * j / 59; ro = r_op(bp, y); ri = r_op(BINNEN, y + dy)
            if ro is None: continue
            if ri is not None and ro > ri - 0.0002: ok = False; break
        if ok: stapel = max(dy, S.get('stapel_min', 0) / 1000); break
    leeg('stapel', (0, stapel, 0), w)

mn, mx = doos()
print('MAAT %s: Ø %.1f x hoog %.1f mm, onderkant %.4f | inhoud tot de rand %.0f ml | materiaal %.1f cm3 = %.0f g | driehoeken %d%s' % (
    S['naam'], (mx.x - mn.x) * 1000, (mx.y - mn.y) * 1000, mn.y, inh * 1e6, v_mat * 1e6, massa * 1000, driehoeken(),
    (' | stapelafstand %.1f mm' % (stapel * 1000)) if stapel is not None else ''))
schrijf(OUT)
