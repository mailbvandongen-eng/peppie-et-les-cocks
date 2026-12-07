# Let op: een heli met de neus naar rechts op een foto laat zijn RECHTERkant zien (-x). Rechts: piloot, lier, staartrotor; links: tankdop.
# Maten, vlakken en textuurindeling van de reddingshelikopter (wachtrij nr. 27, 6-12): Airbus (Eurocopter) EC145 = MBB/Kawasaki BK117 C-2
# van de Sécurité Civile ("Dragon"). Gedeeld door beschildering.py (de atlas, gewone Python) en helikopter.py (Blender).
# Spel-assen: x = linkerkant van de heli, y omhoog, z naar voren (neus +z); 1 eenheid = 1 m; onderkant van de sleden op y = 0;
# de rotormast staat op x = 0, z = 0.
#
# Echte maten (bronnen: Airbus Helicopters, "Ground Rescue Booklet BK117 C-2(e)", blz. 3; EASA, "EC145 (BK117) Family OEB report" 2014, hfst. 3;
# EC145-brochure voor de romplengte):
#   lengte over alles met draaiende rotoren 13,03 m   · romp 10,20 m      · hoofdrotor Ø 11,00 m (4 bladen) · staartrotor Ø 1,96 m (2 bladen, open, links)
#   hoogte hoofdrotor (bovenkant naaf) 3,45 m          · bovenkant staartrotor 3,96 m · breedte sleden 2,40 m  · romp breed 1,85 m (EASA "width")
# Daaruit volgt: staartrotornaaf 6,55 m achter de mast (5,50 + 6,55 + 0,98 = 13,03) en de naaf op 3,96 - 0,98 = 2,98 m.
# De neus: uit de romplengte 3,65 m voor de mast, maar op de zijfoto van F-ZBPH (schaal uit mast 3,45 m én mast-staartrotor 6,55 m: allebei
# 86 px/m; gecorrigeerd voor de 4 graden neus omhoog) 3,95 m, en op die van F-ZBPH in de lucht 3,76 m. Gekozen: 3,81 m (romp tot de
# staartrotorkast 10,43 m = +2,3 %). Ramen, deuren, hoogtes en de rode band ook naar die foto (zelfde schaal): buik 0,52 m, vloer 0,82 m,
# ramen van 1,30 tot 2,12 m, rood tot 1,05 m, dak 2,45 m, kap 2,95 m (r3: mensen van ± 1,80 m naast de cabine bevestigen dak en drempel).
import math

ECHT = dict(lengte=13.03, romp=10.20, rotor=11.00, staartrotor=1.96, mast=3.45, staart_boven=3.96, sleden=2.40, breed=1.85)

NEUS_Z = 3.81                    # punt van de neus
STAART = (-0.30, 2.98, -6.55)    # middelpunt staartrotor (x: naast de vin, aan de rechterkant: zie de foto's van F-ZBPH en F-ZBPO)
R_ROTOR, R_STAART = 5.50, 0.98
NAAF_Y, KAP_TOP = 3.22, 3.45     # bladen op 3,22 m; bovenkant gele naafkap = "main rotor height" 3,45 m
VLOER = 0.82                     # cabinevloer (binnen)
ZIT = 1.24                       # bovenkant zitting (0,42 m boven de vloer)

# Romp (cabine): sleutelstations (z, onder, boven, halve breedte, superellips-macht). Tussen de stations vloeiend (PCHIP).
ROMP = [
    (3.77, 1.40, 1.62, 0.07, 2.0),
    (3.70, 1.22, 1.78, 0.25, 2.0),
    (3.55, 0.98, 2.00, 0.46, 2.2),
    (3.30, 0.78, 2.18, 0.63, 2.5),
    (2.95, 0.62, 2.33, 0.77, 3.0),
    (2.55, 0.55, 2.42, 0.84, 3.5),
    (2.05, 0.525, 2.45, 0.865, 4.0),
    (0.00, 0.52, 2.45, 0.865, 4.0),
    (-0.90, 0.52, 2.45, 0.865, 4.0),
    (-1.60, 0.64, 2.45, 0.86, 3.8),      # achter de cabine loopt de buik schuin omhoog naar de staartboom (zijfoto F-ZBPH)
    (-2.00, 0.86, 2.44, 0.84, 3.5),
    (-2.35, 1.18, 2.42, 0.78, 3.2),
    (-2.62, 1.50, 2.40, 0.68, 3.0),
]
NEUSPUNT = (3.81, 1.51)          # (z, y) van de punt
ACHTER_Z = (-2.74, -2.79)        # achterkant: ring op 72 % en het middelpunt
ACHTERDEUR = (-1.85, 1.95)       # achterdeuren (clamshell): de schuine achterkant achter z = -1,85 en onder y = 1,95
# Rijen rond de doorsnede: hoogte als fractie (0 = buik, 1 = dak). In de cabine liggen ramen en deuren precies op deze rijen.
# De rijen komen uit hoogtes in de cabine (yb 0,52 - yt 2,45): vloer/drempel 0,82, onderkant pilotenraam 1,22, onderkant ramen 1,30,
# bovenkant ramen 2,12, bovenkant pilotenraam 2,22, bovenkant deuren 2,38.
_CY = (0.52, 2.45); _t = lambda y: round((y - _CY[0]) / (_CY[1] - _CY[0]), 4)
T_DREMPEL, T_PRAAM, T_RAAM, T_RAAMB, T_PRAAMB, T_DEURB = _t(0.82), _t(1.22), _t(1.30), _t(2.12), _t(2.22), _t(2.38)
RIJEN = sorted({0, .03, .08, T_DREMPEL, .22, .30, T_PRAAM, T_RAAM, .48, .55, .62, .69, .76, T_RAAMB, T_PRAAMB, .92, T_DEURB, .985, .9995, 1.0})
RIJEN_TEL = sorted({0, .06, T_DREMPEL, T_PRAAM, T_RAAM, .62, T_RAAMB, T_PRAAMB, T_DEURB, .9995, 1.0})   # .9995: de middenstijl van de voorruit (± 9 cm)

# Kap (motoren + tandwielkast) die overgaat in de staartboom: (z, onder, boven, halve breedte, macht)
KAP = [
    (1.15, 2.35, 2.47, 0.30, 2.5),
    (0.95, 2.25, 2.78, 0.52, 3.0),
    (0.60, 2.25, 2.92, 0.60, 3.5),
    (-0.60, 2.25, 2.95, 0.62, 3.5),
    (-1.80, 2.25, 2.93, 0.62, 3.5),
    (-2.50, 2.02, 2.80, 0.55, 3.0),
    (-3.10, 1.83, 2.50, 0.36, 2.5),
    (-3.70, 1.86, 2.40, 0.26, 2.2),
    (-5.00, 1.95, 2.38, 0.20, 2.2),
    (-5.90, 2.03, 2.37, 0.16, 2.2),
    (-6.45, 2.08, 2.34, 0.12, 2.2),
]
def boom_midden(z):
    """Hoogte van het midden van de staartboom (voor de rode bovenkant)."""
    k = [(s[0], (s[1] + s[2]) / 2) for s in KAP if s[0] <= -3.2]
    if z >= k[0][0]: return k[0][1]
    for (z0, y0), (z1, y1) in zip(k, k[1:]):
        if z1 <= z <= z0: return y0 + (y1 - y0) * (z - z0) / (z1 - z0)
    return k[-1][1]

# Staartvin (zijaanzicht, (z, y)), dikte 9 cm aan de voet. Boven de boom, met daaronder een kleinere buikvin.
VIN = [(-5.55, 2.20), (-6.28, 3.12), (-6.58, 3.12), (-6.40, 2.30), (-6.32, 1.52), (-6.05, 1.52), (-5.85, 2.02)]
VIN_BAND = 0.30                  # rode band langs de achterrand (met de registratie)
STAB = dict(z=(-5.05, -5.55), y=2.02, span=2.50, eind=dict(z=(-4.98, -5.58), y=(1.70, 2.46)))

# Vlakken in het zijaanzicht (z1, z2, y1, y2): per kant gelijk (gespiegeld in x).
DEUR_PILOOT = (2.00, 2.84, 0.82, 2.38)      # scharnier aan de voorkant (z = 2,84)
RAAM_PILOOT = (2.07, 2.77, 1.22, 2.22)
SCHUIFDEUR = (0.66, 2.00, 0.82, 2.38)       # schuift naar achteren
RAAM_SCHUIF = (0.79, 1.87, 1.30, 2.12)
RAAM_ACHTER = (-0.72, 0.30, 1.30, 2.12)     # vast raam achter de schuifdeur
SCHUIF_OPEN = 1.30                          # zo ver schuift de deur naar achteren (over het vaste raam)
def ruit_voor(z, t):
    """Voorruit (de grote bolle ruit, met een middenstijl bovenop) en de kinramen onderaan de neus. t = hoogte als fractie van de doorsnede
    (zie RIJEN): de randen volgen zo de rijen van het net en lopen vanzelf mee met de neus (geen trapjes)."""
    if z <= DEUR_PILOOT[1] or z > 3.62: return False
    if 0.45 < t < (T_DEURB if z < 3.10 else 0.9995): return True
    if 3.12 < z < 3.58 and T_DREMPEL < t < T_PRAAM: return True
    return False
def in_vlak(v, z, y): return v[0] <= z <= v[1] and v[2] <= y <= v[3]

# Atlas 1024 x 1024: boven het zijaanzicht van de rechterkant (neus rechts), daaronder dat van de linkerkant (neus links), onderaan vlakken met één kleur.
ATLAS = 1024
ZMIN, ZMAX, YMAX = -7.70, 3.75, 4.295
ZIJ_H = 384                       # pixels per zijaanzicht (89,4 px per meter)
def uv_zij(z, y, links):
    u = (ZMAX - z) / (ZMAX - ZMIN) if links else (z - ZMIN) / (ZMAX - ZMIN)
    rij = (YMAX - y) / YMAX * ZIJ_H + (ZIJ_H if links else 0)
    return (min(max(u, 0.001), 0.999), 1 - min(max(rij, 0.5), 2 * ZIJ_H - 0.5) / ATLAS)
VLAKKEN = ['interieur', 'stoel', 'blad', 'slede', 'metaal', 'glas', 'wit', 'geel', 'rood', 'zwart', 'oranje', 'vloer', 'drijver', 'paneel', 'grijs', 'roodzwart']
VLAK_KLEUR = {'interieur': (150, 152, 150), 'stoel': (38, 40, 46), 'blad': (52, 55, 58), 'slede': (30, 30, 32), 'metaal': (150, 154, 158),
              'glas': (22, 30, 38), 'wit': (236, 236, 232), 'geel': (250, 204, 0), 'rood': (210, 22, 26), 'zwart': (14, 14, 14), 'oranje': (240, 110, 20),
              'vloer': (70, 72, 74), 'drijver': (196, 198, 196), 'paneel': (28, 30, 32), 'grijs': (110, 112, 114), 'roodzwart': (120, 14, 16)}
def uv_vlak(naam):
    i = VLAKKEN.index(naam); kol, rij = i % 8, i // 8
    return ((kol + 0.5) / 8, 1 - (2 * ZIJ_H + (rij + 0.5) * 128) / ATLAS)
def vlak_px(naam):
    i = VLAKKEN.index(naam); kol, rij = i % 8, i // 8
    return (kol * 128, 2 * ZIJ_H + rij * 128, kol * 128 + 128, 2 * ZIJ_H + rij * 128 + 128)

# Beschildering (zijaanzicht): geel, met rood onderaan (band die achter de schuifdeur omhoog loopt) en rood bovenop (kap, dak, boom).
def rood_onder(z):
    """Tot welke hoogte het rood van de buik loopt (None = geen rood: neuskegel en staart)."""
    if z > 3.62 or z < -2.80: return None
    if z >= 0.55: return 1.05 + max(0.0, z - 3.10) * 0.55
    if z <= -0.90: return 1.80
    s = (0.55 - z) / 1.45; s = s * s * (3 - 2 * s); return 1.05 + 0.75 * s
def rood_boven(z):
    """Vanaf welke hoogte het rood bovenop begint."""
    if z > 1.15: return 2.42
    if z > 0.85: s = (1.15 - z) / 0.30; return 2.42 + 0.42 * s * s * (3 - 2 * s)
    if z > -2.6: return 2.84
    if z > -3.4: t = (z + 2.6) / -0.8; return 2.84 + (boom_midden(-3.4) - 2.84) * t
    return boom_midden(z)

TEKST = dict(tekst='SÉCURITÉ CIVILE', z=1.75, y=0.695, hoog=0.13)   # helemaal onder de deuren (foto F-ZBPO met open schuifdeur)
REGISTRATIE = 'F-ZBPA'           # EC145 msn 9006, Sécurité Civile sinds 2002 (helis.com, airhistory.net): een echte Dragon
KOKARDE = dict(z=-1.70, y=1.33, d=0.26)
LOGO = dict(z=-0.65, y=2.45, d=0.21)    # blauwe driehoek op oranje (protection civile)
TYPE = dict(tekst='EC145', z=0.40, y=2.72, hoog=0.09)
UITLAAT = dict(z=-1.75, y=2.50)

# Zit- en instapplekken (knopen): (naam, (x, y, z), draaiing om y in rad: 0 = kijkt naar voren)
ZITTEN = [('zit-piloot', (-0.42, ZIT, 2.30), 0.0), ('zit-naast', (0.42, ZIT, 2.30), 0.0),
          ('zit-achter-1', (-0.45, ZIT, 1.45), math.pi), ('zit-achter-2', (0.45, ZIT, 1.45), math.pi),
          ('zit-achter-3', (-0.52, ZIT, -1.55), 0.0), ('zit-achter-4', (0.0, ZIT, -1.55), 0.0), ('zit-achter-5', (0.52, ZIT, -1.55), 0.0)]
INSTAP = [('instap-piloot', (-1.45, 0.0, 2.45), math.pi / 2), ('instap-naast', (1.45, 0.0, 2.45), -math.pi / 2),
          ('instap-zij-rechts', (-1.45, 0.0, 1.35), math.pi / 2), ('instap-zij-links', (1.45, 0.0, 1.35), -math.pi / 2),
          ('instap-achter', (0.0, 0.0, -4.00), 0.0)]
