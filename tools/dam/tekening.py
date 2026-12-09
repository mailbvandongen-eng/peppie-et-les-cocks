# python -I tools/dam/tekening.py <meetmap> <uitmap> — tekent de maatschetsen uit maten.py, met de LiDAR-punten
# (grijs) en de luchtfoto (ortho_lokaal.png uit haal_ortho.py) eronder als controle: plattegrond.png, aanzicht.png,
# doorsnede.png, sluis.png. De lijnen komen uit maten.py, dus wat niet over de punten valt, is fout gemeten.
import sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import maten as M, meet
from PIL import Image, ImageDraw, ImageFont
d, uit = sys.argv[1], sys.argv[2]; os.makedirs(uit, exist_ok=True)
P = meet.laad(d); U, V, H = meet.lokaal(P)
try: F = ImageFont.truetype("arial.ttf", 15); FK = ImageFont.truetype("arial.ttf", 12)
except Exception: F = FK = ImageFont.load_default()
ROOD, BLAUW, GROEN, PAARS, ZWART = (220, 30, 30), (30, 90, 220), (20, 150, 60), (150, 40, 170), (0, 0, 0)

class Blad:
    """Tekenblad: wereld (a, b) in m → pixels; a naar rechts, b omhoog."""
    def __init__(s, ar, br, schaal, achter=None):
        s.ar, s.br, s.k = ar, br, schaal
        s.W, s.H = int((ar[1] - ar[0]) * schaal), int((br[1] - br[0]) * schaal)
        s.img = achter if achter is not None else Image.new("RGB", (s.W, s.H), "white"); s.dr = ImageDraw.Draw(s.img)
    def p(s, a, b): return ((a - s.ar[0]) * s.k, (s.br[1] - b) * s.k)
    def punten(s, a, b, kleur=(170, 170, 170)):
        px = ((a - s.ar[0]) * s.k).astype(int); py = ((s.br[1] - b) * s.k).astype(int)
        ok = (px >= 0) & (px < s.W) & (py >= 0) & (py < s.H); arr = np.array(s.img); arr[py[ok], px[ok]] = kleur
        s.img = Image.fromarray(arr); s.dr = ImageDraw.Draw(s.img)
    def rh(s, a0, a1, b0, b1, kleur=ROOD, w=2): s.dr.rectangle([s.p(a0, b1), s.p(a1, b0)], outline=kleur, width=w)
    def lijn(s, pts, kleur=ROOD, w=2): s.dr.line([s.p(*q) for q in pts], fill=kleur, width=w)
    def tekst(s, a, b, t, kleur=ZWART, f=None): s.dr.text(s.p(a, b), t, fill=kleur, font=f or F)
    def peil(s, b, t, kleur=BLAUW):
        y = s.p(0, b)[1]; s.dr.line([(0, y), (s.W, y)], fill=kleur, width=1); s.dr.text((4, y - 16), t, fill=kleur, font=FK)
    def maat(s, a0, a1, b, t, kleur=ZWART):   # horizontale maatlijn
        (x0, y), (x1, _) = s.p(a0, b), s.p(a1, b); s.dr.line([(x0, y), (x1, y)], fill=kleur, width=1)
        for x in (x0, x1): s.dr.line([(x, y - 5), (x, y + 5)], fill=kleur, width=1)
        s.dr.text(((x0 + x1) / 2 - 3 * len(t), y - 16), t, fill=kleur, font=FK)
    def vmaat(s, a, b0, b1, t, kleur=ZWART):  # verticale maatlijn
        (x, y0), (_, y1) = s.p(a, b0), s.p(a, b1); s.dr.line([(x, y0), (x, y1)], fill=kleur, width=1)
        for y in (y0, y1): s.dr.line([(x - 5, y), (x + 5, y)], fill=kleur, width=1)
        s.dr.text((x + 4, (y0 + y1) / 2 - 7), t, fill=kleur, font=FK)
    def titel(s, t): s.dr.rectangle([0, 0, s.W, 24], fill="white"); s.dr.text((6, 4), t, fill=ZWART, font=F)
    def bewaar(s, naam): s.img.save(os.path.join(uit, naam)); print(os.path.join(uit, naam))

# ---------- 1. plattegrond op de luchtfoto (X naar rechts, Z = bovenstrooms naar boven)
o = Image.open(os.path.join(d, "ortho_lokaal.png")).convert("RGB")   # 0,2 m/px, X −135…145, Z +60…−100
o = Image.blend(o, Image.new("RGB", o.size, "white"), 0.45).resize((o.width * 2, o.height * 2))
B = Blad((-135, 145), (-100, 60), 10, o)
for x in M.TOREN_X:
    B.rh(x - M.TOREN_CABINE[0] / 2, x + M.TOREN_CABINE[0] / 2, *M.TOREN_CABINE_Z, PAARS)
    B.rh(x - M.PIJLER_BREEDTE / 2, x + M.PIJLER_BREEDTE / 2, *M.TOREN_SCHACHT_Z)
for x in M.TOREN_X[1:4]:
    nb = dict(M.PIJLER_NEUS_BREEDTE); B.lijn([(x - 2.475, -5.1), (x - 2.45, -6), (x - nb[-11.0] / 2, -11), (x - nb[-17.0] / 2, -17), (x - .85, -18.8), (x + .85, -18.8), (x + nb[-17.0] / 2, -17), (x + nb[-11.0] / 2, -11), (x + 2.45, -6), (x + 2.475, -5.1)])
    B.lijn([(x - 2.475, 6.5), (x - 2.0, 9.5), (x - .75, 10.5), (x + .75, 10.5), (x + 2.0, 9.5), (x + 2.475, 6.5)])
x = M.TOREN_X[0]; B.lijn([(x - 2.4, -5.1), (x - 2.4, -40), (x, M.WESTPIJLER_Z), (x + 2.4, -40), (x + 2.4, -5.1)])
B.rh(M.TOREN_X[0] - 2.5, M.TOREN_X[-1] + 2.5, *M.BRUG_Z, GROEN, 2); B.rh(*M.KRAAN_X, *M.KRAAN_Z, GROEN, 3)
for xv in M.VAK_X: B.lijn([(xv - 9.97, 0.8), (xv + 9.97, 0.8)], BLAUW, 3)
B.rh(*M.HAL_X, *M.HAL_Z); [B.lijn([(xd, M.HAL_Z[0]), (xd, M.HAL_Z[1])], ROOD, 1) for xd in M.HAL_DAKDELEN_X]
B.rh(*M.AANBOUW_X, *M.AANBOUW_Z); B.rh(*M.SCHAKELSTATION_X, *M.SCHAKELSTATION_Z, PAARS)
B.rh(-112.8, -48.9, *M.INLAAT_Z, GROEN, 1); B.rh(*M.ROOSTERREINIGER[0], *M.ROOSTERREINIGER[1], GROEN, 2)
B.rh(-124, -48, *M.DEK_BENEDEN_Z, GROEN, 1)
th = math.radians(M.SLUIS_HOEK)
def sl(s, t): return (M.SLUIS_S0[0] - s * math.sin(th) + t * math.cos(th), -s * math.cos(th) - t * math.sin(th))
w = M.KOLK_BREEDTE / 2
B.lijn([sl(5.7, -w), sl(35.5, -w)], BLAUW, 3); B.lijn([sl(5.7, w), sl(35.5, w)], BLAUW, 3)
for s0, s1 in (M.BOVENHOOFD_S, M.BENEDENHOOFD_S): B.lijn([sl(s0, -w - 3), sl(s0, w + 3), sl(s1, w + 3), sl(s1, -w - 3), sl(s0, -w - 3)])
B.rh(*M.HUISJE[0], *M.HUISJE[1], PAARS); B.lijn(M.DRIJFLIJN, (230, 150, 0), 3)
B.maat(M.TOREN_X[0] - 2.475, M.TOREN_X[-1] + 2.475, 22, "stuw 105,0 (5 pijlers, steek 24,9)")
for xv in M.VAK_X: B.maat(xv - 9.97, xv + 9.97, -24, "vak 19,95")
B.maat(*M.HAL_X, 6.5, "machinehal 54,5 × 17,6"); B.tekst(-110, -32, "aanbouw 18 × 13,5 (dak 49,0)"); B.tekst(-90, -27, "schakelstation", PAARS)
B.tekst(96, -6, "kolk 30 × 5,1", BLAUW); B.tekst(101, -24, "huisje", PAARS); B.tekst(-60, 60, "drijflijn ± 125 m", (200, 120, 0))
B.tekst(5, 18, "dienstbrug Z 1,5–6,5, kraan", GROEN); B.tekst(-10, 45, "MEER (bovenstrooms, +Z, ZZO)", BLAUW); B.tekst(-10, -70, "benedenstrooms (−Z, NNW)", BLAUW)
nx, nz = math.sin(math.radians(M.AS_DRAAIING_SPEL)), -math.cos(math.radians(M.AS_DRAAIING_SPEL))   # ware noorden in modelassen
B.lijn([(125, -75), (125 + 12 * nx, -75 + 12 * nz)], ZWART, 3); B.tekst(125 + 14 * nx, -75 + 14 * nz + 2, "N", ZWART)
B.dr.ellipse([*B.p(-0.6, 0.6), *B.p(0.6, -0.6)], fill=ROOD)
B.titel("Plattegrond Barrage du Temple — modelassen X (oost, langs de stuwas) / Z (bovenstrooms); raster 0 = toren 3. Rood/paars = maten.py, onder: IGN-luchtfoto 2021+")
B.bewaar("plattegrond.png")

# ---------- 2. aanzicht vanaf het meer (X naar rechts, h omhoog), punten uit de strook Z −6…+12
B = Blad((-120, 70), (27, 61), 9)
m = (V > -6) & (V < 12); B.punten(U[m], H[m])
B.peil(M.STUWPEIL, "stuwpeil 39,20 (y = 0)"); B.peil(M.BENEDENPEIL, "benedenpeil 30,6"); B.peil(M.KRUIN, "kruin/rails 43,9", GROEN)
for x in M.TOREN_X:
    B.rh(x - 2.475, x + 2.475, M.KRUIN, M.TOREN_CABINE_ONDER); B.rh(x - 3.9, x + 3.9, M.TOREN_CABINE_ONDER, M.TOREN_DAK, PAARS)
    B.rh(x - 3.9, x + 3.9, *M.TOREN_RAAMBAND, BLAUW, 1); B.rh(x - 2.475, x + 2.475, M.FUNDERING_GESCHAT, M.KRUIN, ROOD, 1)
for xv in M.VAK_X: B.rh(xv - 9.97, xv + 9.97, M.SCHUIF_TOP - M.SCHUIF_HOOGTE_GESCHAT, M.SCHUIF_TOP, BLAUW, 1)
B.rh(M.TOREN_X[0] - 2.5, M.TOREN_X[-1] + 2.5, M.BRUG_ONDER, M.BRUG_TOP, GROEN); B.rh(*M.KRAAN_X, M.BRUG_TOP, 49.9, GROEN, 3)
B.rh(*M.HAL_X, M.INLAAT_DEK, M.HAL_DAK); [B.lijn([(xd, M.INLAAT_DEK), (xd, M.HAL_DAK)], ROOD, 1) for xd in M.HAL_DAKDELEN_X]
B.vmaat(M.TOREN_X[-1] + 6, M.KRUIN, M.TOREN_DAK, "13,95"); B.vmaat(M.TOREN_X[-1] + 12, M.STUWPEIL, M.TOREN_DAK, "18,7 boven stuwpeil")
B.vmaat(-50 - 7, M.TOREN_CABINE_ONDER, M.TOREN_DAK, "cabine 5,1"); B.vmaat(-118, M.INLAAT_DEK, M.HAL_DAK, "hal 16,7")
B.maat(M.TOREN_X[2] - 3.9, M.TOREN_X[2] + 3.9, 59.5, "7,8"); B.maat(M.TOREN_X[3] - 2.475, M.TOREN_X[3] + 2.475, 46, "4,95")
B.tekst(M.VAK_X[1] - 8, 37.5, "schuif 19,95 × ± 10 (top 39,02)", BLAUW, FK)
B.titel("Aanzicht vanaf het meer (bovenstrooms), hoogtes m IGN69; grijs = LiDAR 2021, lijnen = maten.py (rood dun = geschat onder water)")
B.bewaar("aanzicht.png")

# ---------- 3. doorsnede loodrecht op de as (Z naar rechts = bovenstrooms), links door een toren, rechts door een vak
B = Blad((-50, 16), (27, 61), 14)
m = (abs(U - 0) < 2) | (abs(U - 24.9) < 2) | (abs(U + 24.9) < 2); B.punten(V[m], H[m])
m = (abs(U - 12.45) < 6) | (abs(U + 12.45) < 6); B.punten(V[m], H[m], (120, 170, 230))
B.peil(M.STUWPEIL, "stuwpeil 39,20"); B.peil(M.BENEDENPEIL, "benedenpeil 30,6"); B.peil(M.FUNDERING_GESCHAT, "fundering ± 28,9 (CFBR 15,09 onder de kruin)", ROOD)
z0, z1 = M.TOREN_SCHACHT_Z; c0, c1 = M.TOREN_CABINE_Z
B.lijn([(z0, 37.3), (z0, M.TOREN_DAK - M.TOREN_HOEK_STRAAL), (z0 + M.TOREN_HOEK_STRAAL, M.TOREN_DAK), (c1, M.TOREN_DAK), (c1, M.TOREN_CABINE_ONDER), (0.5, M.TOREN_CABINE_ONDER), (0.5, M.TOREN_ONDERBLOK_TOP), (z1, M.TOREN_ONDERBLOK_TOP), (z1, M.KRUIN)])
B.rh(c0, c1, *M.TOREN_RAAMBAND, BLAUW, 1); B.lijn(list(M.PIJLER_NEUS_TOP)); B.lijn([(6.5, M.PIJLER_BOVEN_TOP), (10.5, M.PIJLER_BOVEN_TOP), (10.5, 30)], ROOD, 1)
for a, b in M.BRUG_BALK_Z: B.rh(a, b, M.BRUG_ONDER, M.BRUG_TOP, GROEN)
B.rh(M.BRUG_LOOPPAD[0][0], M.BRUG_LOOPPAD[0][1], M.BRUG_LOOPPAD[1] - 0.3, M.BRUG_LOOPPAD[1], GROEN); B.rh(*M.KRAAN_Z, M.BRUG_TOP, 49.9, GROEN, 1)
B.lijn([(0.8, M.SCHUIF_TOP), (-0.5, 38.85), (-2.2, 38.17)], BLAUW, 3); B.rh(-0.5, 0.8, M.SCHUIF_TOP - M.SCHUIF_HOOGTE_GESCHAT, M.SCHUIF_TOP, BLAUW, 1)
B.maat(z0, z1, 59.5, "schacht 10,4"); B.maat(c0, c1, 52, "cabine 8,4"); B.maat(M.PIJLER_NEUS_Z, z0, 30.2, "neus 13,7"); B.maat(*M.BRUG_Z, 45.2, "brug 5,0")
B.vmaat(-7, M.KRUIN, M.TOREN_DAK, "13,95"); B.vmaat(13, M.BENEDENPEIL, M.STUWPEIL, "verval 8,6")
B.tekst(-45, 58, "← benedenstrooms (−Z)"); B.tekst(5, 58, "meer (+Z) →"); B.tekst(-30, 44, "grijs: door de pijlers   blauw: door de vakken", ZWART, FK)
B.titel("Doorsnede loodrecht op de stuwas (toren + pijler; schuif in het vak), Z = 0 op de hartlijn")
B.bewaar("doorsnede.png")

# ---------- 4. sluis: lengtedoorsnede langs de kolk-as
s_ = -((V) * math.cos(th) + (U - M.SLUIS_S0[0]) * math.sin(th)); t_ = (U - M.SLUIS_S0[0]) * math.cos(th) - V * math.sin(th)
B = Blad((-20, 62), (27, 50), 16)
m = abs(t_) < 4; B.punten(s_[m], H[m])
B.peil(M.STUWPEIL, "stuwpeil 39,20"); B.peil(M.BENEDENPEIL, "benedenpeil 30,6 (31,6 bij de uitmonding)")
B.lijn([(-15, M.KOLK_WAND_TOP), (49, M.KOLK_WAND_TOP)], ROOD); B.rh(*M.BOVENHOOFD_S, 37.2, 40.6); B.rh(*M.BENEDENHOOFD_S, M.KOLK_WAND_TOP, 43.7, PAARS)
B.rh(37.5, 38.5, 29.2, M.KOLK_WAND_TOP, BLAUW, 2); B.rh(37.5, 38.5, M.HEFDEUR_OPEN_ONDERKANT_GESCHAT, M.HEFDEUR_OPEN_ONDERKANT_GESCHAT + 10.5, BLAUW, 1)
B.maat(5.7, 35.5, 31.5, "kolk 30 (nuttig), 5,1 breed"); B.vmaat(44, M.KOLK_WAND_TOP, 43.7, "portaal 4,0")
B.tekst(30, 48.5, "hefdeur dicht (dik) / open (dun, GESCHAT)", BLAUW, FK)
B.titel("Sluis: lengtedoorsnede langs de kolk-as (s = 0 op de stuwas, + = benedenstrooms)")
B.bewaar("sluis.png")
