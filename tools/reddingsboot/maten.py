# Maten, vormen en textuurindeling van de reddingsboot van de sapeurs-pompiers (wachtrij nr. 28, 6-12).
# Gedeeld door beschildering.py (de atlas, gewone Python) en reddingsboot.py (Blender). Alleen gewone Python (math), geen bpy.
#
# Gekozen type: Sillinger 470 PRORAID, semi-rigide (harde polyester romp met opblaasbare buis) van Sillinger (Mer, Loir-et-Cher), zoals de
# rivierboot van de "SAPEURS-POMPIERS DE L'AISNE" op de fiche van Sillinger: rode buis met zwarte schuurrand en zwarte zitbanen, grijze romp,
# stuurconsole, rvs mast op de spiegel met blauw zwaailicht en zoeklicht, Suzuki-buitenboordmotor. Opschrift hier: "SAPEURS-POMPIERS / DU LOT".
# Bron van de maten: Sillinger, "Fiche technique 470 PRORAID" (sillinger.fr, 2025):
#   lengte over alles 4,48 m · breedte over alles 1,96 m · lengte binnen 3,33 m · breedte binnen 0,92 m · buis Ø 0,49 m · 5 compartimenten
#   leeg 190 kg · aanbevolen 50 pk (max. 70) · romp polyester grijs RAL 7012 · schuurrand 240 mm.
# Motor: Suzuki DF50A, lange staart (L): spiegelhoogte 508 mm, hoogte over alles 1387 mm, lengte 699 mm, breedte 377 mm, 104 kg
#   (Suzuki Marine, DF40A/DF50A; servicehandleiding hfst. 0A). Schroef bij benadering Ø 0,27 m (tussen anticavitatieplaat en scheg).
#
# Spel-assen: x = linkerkant (bakboord), y omhoog, z naar voren (boeg +z); 1 eenheid = 1 m.
# y = 0 is de waterlijn in rust (boot + motor + 2 man + uitrusting, zie MAAT verplaatsing); x = 0 midden, z = 0 midden van de lengte over alles.
import math

ECHT = dict(lengte=4.48, breedte=1.96, binnen_lengte=3.33, binnen_breedte=0.92, buis=0.49,
            motor_hoogte=1.387, motor_lengte=0.699, motor_breedte=0.377, spiegelhoogte=0.508)
LAST = 520            # kg in rust: boot 190 + motor 104 + brandstof 20 + uitrusting 40 + 2 man 166 (waterlijn y = 0)

R = 0.245             # straal van de buis (Ø 0,49)
XB = 0.715            # halve breedte van de hartlijn van de buis langs de zijkant (over alles 2 x (0,715 + 0,245) = 1,92 m + schuurrand)
Z_KONT = -2.24        # achterkant van de buiseinden (kegels)
Z_PUNT = 2.24         # voorkant van de buis op de boeg
Z_BOCHT = 0.25        # vanaf hier buigt de buis naar de boeg
YC_ACHTER = 0.27      # hart van de buis achter (onderkant 0,025 boven het water: de buis raakt het water net)
YC_PUNT = 0.54        # hart van de buis op de boeg (de boeg loopt op)
R_KONT = 0.215        # straal van de kegel op het eind (de buis loopt achter iets taps toe)
Z_SPIEGEL = -1.64     # buitenkant spiegel; de buiseinden steken er 0,60 m achter uit (de motor staat ertussen)
DEK = 0.10            # bovenkant dek (zelflozend: boven de waterlijn)
KIEL_ACHTER = -0.30   # kiel bij de spiegel (diepgang in rust)
SPIEGEL_TOP = KIEL_ACHTER + ECHT['spiegelhoogte']   # 0,208: bovenkant spiegel waar de motor hangt (lange staart, 508 mm)
Z_DEK_VOOR = 1.73     # voorkant van de binnenruimte op het dek (binnen 3,33 m vanaf de spiegel)
DIEPTE_ACHTER = 21.0  # V-hoek van de bodem achter (graden); naar voren scherper
BREED_KIM = 0.60      # halve breedte van de kim (knik tussen bodem en zijkant) achter

def yc(z):
    """Hoogte van het hart van de buis op lengte z."""
    if z <= 0.30: return YC_ACHTER
    t = min(1.0, (z - 0.30) / (Z_PUNT - R - 0.30)); return YC_ACHTER + (YC_PUNT - YC_ACHTER) * t * t

def hartlijn(stap_recht=0.25, stappen_bocht=16):
    """De hartlijn van de halve buis (linkerkant, x >= 0) van het achtereind (kegel) tot het midden van de boeg:
    lijst van (x, y, z, straal). Achter een taps eind, vooraan een kwart superellips tot x = 0."""
    P = []
    z0 = Z_KONT + R_KONT                         # hart van de bolle eindkap
    zs = [z0, -1.95, -1.70]
    z = -1.70
    while z + stap_recht < Z_BOCHT - 1e-6: z += stap_recht; zs.append(z)
    for z in zs:
        r = R_KONT + (R - R_KONT) * min(1.0, max(0.0, (z - z0) / (-1.70 - z0)))
        P.append((XB, yc(z), z, r))
    b = Z_PUNT - R - Z_BOCHT
    for k in range(stappen_bocht + 1):
        f = k / stappen_bocht * math.pi / 2
        x = XB * math.cos(f); z = Z_BOCHT + b * math.sin(f) ** 0.92
        P.append((x, yc(z), z, R))
    return P

def lengte_pad(P):
    s = [0.0]
    for a, b in zip(P, P[1:]): s.append(s[-1] + math.dist(a[:3], b[:3]))
    return s

# bolle eindkap achter: extra ringen achter het eerste punt (hoek, fractie van de straal)
KAP = [(math.radians(a), math.cos(math.radians(a))) for a in (30, 55, 75, 90)]
def pad_tabel(stap_recht=0.25, stappen_bocht=16):
    """Hartlijn met de afstand s vanaf het uiterste achtereind (de kap telt mee met zijn lengte R_KONT): [(s, (x, y, z, r))]."""
    P = hartlijn(stap_recht, stappen_bocht); s = lengte_pad(P); return [(R_KONT + si, p) for si, p in zip(s, P)]
FIJN = pad_tabel(0.05, 96)
L_HALF = FIJN[-1][0]                 # lengte van de halve buis langs de hartlijn (achtereind tot het midden van de boeg)
def z_van_s(s):
    if s <= R_KONT: return Z_KONT + s
    for (sa, a), (sb, b) in zip(FIJN, FIJN[1:]):
        if sa <= s <= sb: return a[2] + (b[2] - a[2]) * (s - sa) / (sb - sa)
    return FIJN[-1][1][2]
def s_van_z(z):
    if z <= FIJN[0][1][2]: return max(0.0, z - Z_KONT)
    for (sa, a), (sb, b) in zip(FIJN, FIJN[1:]):
        if a[2] <= z <= b[2]: return sa + (sb - sa) * (z - a[2]) / max(b[2] - a[2], 1e-9)
    return L_HALF

# Hoek rond de buis: 0 = recht naar buiten, 90 = boven, -90 = onder, 180 = binnen. De naad van de textuur ligt binnen-onder (-120),
# precies waar de romp onder de buis zit, waar je hem niet ziet. 120 is een veelvoud van 360/24 (pc) en 360/12 (telefoon): zo ligt er
# altijd een punt recht naar buiten, boven en onder, en klopt de breedte over alles.
NAAD = -120.0

# ---------------- romp (harde schaal) ----------------
def romp_doorsnede(z):
    """(kiel_y, kim_x, kim_y, top_x, top_y): de V-bodem van kiel tot kim, dan de zijkant tot onder de buis (verstopt in de buis)."""
    P = hartlijn(0.25, 64); pts = [(p[2], p[0]) for p in P]
    xt = XB if z <= pts[0][0] else 0.0
    for (za, xa), (zb, xb) in zip(pts, pts[1:]):           # x van de hartlijn op z
        if za <= z <= zb: xt = xa + (xb - xa) * (z - za) / max(zb - za, 1e-9); break
    top_x = max(0.0, xt - 0.12); top_y = yc(z) - 0.21
    zs = Z_STEVEN
    t = max(0.0, (z + 0.2) / (zs + 0.2)) if z > -0.2 else 0.0
    kiel = KIEL_ACHTER + (top_y_steven() - 0.03 - KIEL_ACHTER) * t ** 2.2
    kim_x = min(BREED_KIM, top_x * 0.97)
    if z > 0.0: kim_x = min(kim_x, BREED_KIM * math.sqrt(max(0.0, 1 - (z / (zs + 0.02)) ** 2.4)))
    hoek = math.radians(DIEPTE_ACHTER + 16.0 * max(0.0, z / zs) ** 1.5)
    kim_y = min(kiel + kim_x * math.tan(hoek), top_y - 0.03)
    return kiel, kim_x, kim_y, top_x, top_y

def _steven():
    """Waar de romp onder de boeg ophoudt: de z waar de bovenrand (hartlijn - 0,12) x = 0 wordt."""
    b = Z_PUNT - R - Z_BOCHT; f = math.acos(min(1.0, 0.12 / XB)); return Z_BOCHT + b * math.sin(f) ** 0.92
Z_STEVEN = _steven()
def top_y_steven(): return yc(Z_STEVEN) - 0.21

# ---------------- console, mast, motor ----------------
CONSOLE = dict(x=0.30, z0=0.05, z1=0.62, kast=0.82, dash_top=(0.27, 1.02), top=1.02)   # stuurconsole (midden), stuur aan de achterkant
BANK = dict(x=0.30, z0=0.62, z1=0.98, y=0.52, kussen=0.06)                               # kist met kussen voor de console
STUUR = dict(c=(0.0, 0.93, 0.15), r=0.17)                                                 # stuurwiel op het schuine paneel
MAST = dict(voet=((0.50, 0.33, -1.50), (-0.50, 0.33, -1.50)), top=((0.17, 1.62, -1.78), (-0.17, 1.62, -1.78)), plaat_y=1.64,
            plaat=(-0.10, 0.10, -1.98, -1.58))                                            # rvs A-mast op de spiegel
ZWAAILICHT = (0.0, 1.73, -1.92)       # blauw zwaailicht achter op de plaat
ZOEKLICHT = (0.0, 1.74, -1.66)        # zoeklicht voor op de plaat, kijkt naar voren
MOTOR_SCHARNIER = (0.0, SPIEGEL_TOP, Z_SPIEGEL - 0.08)   # kantel- en stuurpunt van de motor (op de klem)
MOTOR = dict(kap_top=KIEL_ACHTER - 0.27 + ECHT['motor_hoogte'],   # 0,817
             voet=KIEL_ACHTER - 0.27,                               # onderkant scheg -0,57
             plaat=KIEL_ACHTER,                             # anticavitatieplaat net onder de kiel
             as_y=KIEL_ACHTER - 0.145,                               # hart van de schroefas
             z_voor=Z_SPIEGEL + 0.045, z_achter=Z_SPIEGEL + 0.045 - ECHT['motor_lengte'])   # van de voorkant van de klem tot de achterkant van de kap
SCHROEF = dict(c=(0.0, MOTOR['as_y'], Z_SPIEGEL - 0.50), r=0.135, bladen=3)   # Ø 0,27 m (10,6"): past tussen plaat en scheg

# ---------------- benoemde punten (spel-assen; draai = rot_y, kijkrichting = eigen +z) ----------------
TOP_BUIS = YC_ACHTER + R
PUNTEN = [
    ('staan-stuur', (0.0, DEK, -0.28), 0.0),                              # de schipper staat achter de console (voeten op het dek)
    ('zit-bank', (0.0, BANK['y'] + BANK['kussen'], 0.80), 0.0),          # op het kussen voor de console, gezicht naar voren
    ('zit-buis-links-1', (XB - 0.04, TOP_BUIS, -1.05), -math.pi / 2),   # op de buis, gezicht naar binnen
    ('zit-buis-links-2', (XB - 0.04, TOP_BUIS, -0.40), -math.pi / 2),
    ('zit-buis-rechts-1', (-(XB - 0.04), TOP_BUIS, -1.05), math.pi / 2),
    ('zit-buis-rechts-2', (-(XB - 0.04), TOP_BUIS, -0.40), math.pi / 2),
    ('instap-links', (XB, TOP_BUIS, -0.75), -math.pi / 2),                # voet op de buis bij het instappen vanaf de kant
    ('instap-rechts', (-XB, TOP_BUIS, -0.75), math.pi / 2),
]

# ---------------- textuuratlas (1024 x 1024; telefoon 512, zelfde indeling) ----------------
ATLAS = 1024
STROOK_H = 320        # buis rechts: rijen 0-320; buis links: 320-640 (per zijde zo, dat het opschrift aan beide kanten leesbaar is)
MOTOR_Z = (-2.42, -1.62); MOTOR_Y = (0.06, 0.86)       # zijaanzicht van de motor in de atlas (256 x 256, links en rechts)
DEK_Z = (Z_SPIEGEL, Z_DEK_VOOR + 0.05); DEK_X = (-0.62, 0.62)
VLAKKEN = ['rood', 'zwart', 'romp', 'dek', 'rvs', 'blauw', 'wit', 'geel', 'console', 'kussen', 'motor', 'motorgrijs', 'schroef', 'lamp', 'rubber', 'spiegel']
VLAK_KLEUR = dict(rood=(200, 26, 28), zwart=(22, 22, 24), romp=(78, 85, 84), dek=(116, 120, 120), rvs=(196, 200, 204), blauw=(30, 80, 230),
                  wit=(240, 240, 236), geel=(250, 205, 20), console=(52, 54, 56), kussen=(28, 28, 30), motor=(18, 18, 20),
                  motorgrijs=(120, 122, 126), schroef=(170, 172, 176), lamp=(235, 235, 220), rubber=(35, 35, 37), spiegel=(70, 76, 75))

def uv_buis(f, hoek_graden, links):
    """UV op de buis: f = afstand langs de hartlijn als fractie (0 = achtereind, 1 = midden van de boeg), hoek rond de buis."""
    vt = ((hoek_graden - NAAD) % 360.0) / 360.0
    u = f if not links else 1 - f
    rij0 = 0 if not links else STROOK_H
    rij = rij0 + STROOK_H * (1 - vt)
    return (min(max(u, 0.0005), 0.9995), 1 - min(max(rij, rij0 + 0.5), rij0 + STROOK_H - 0.5) / ATLAS)

def uv_motor(z, y, links):
    """Zijaanzicht van de motorkap: rechts (-x) met de boeg rechts, links (+x) met de boeg links."""
    f = (z - MOTOR_Z[0]) / (MOTOR_Z[1] - MOTOR_Z[0]); f = 1 - f if links else f
    g = (y - MOTOR_Y[0]) / (MOTOR_Y[1] - MOTOR_Y[0])
    x0 = 0 if links else 256
    return ((x0 + 2 + 252 * min(max(f, 0), 1)) / ATLAS, 1 - (640 + 2 + 252 * (1 - min(max(g, 0), 1))) / ATLAS)

def uv_dash(a, b):
    """Paneel van de console: a = 0..1 van rechts (-x) naar links (+x) gezien door de schipper, b = 0..1 van onder naar boven."""
    return ((512 + 4 + 248 * a) / ATLAS, 1 - (640 + 4 + 248 * (1 - b)) / ATLAS)

def uv_dek(x, z):
    f = (z - DEK_Z[0]) / (DEK_Z[1] - DEK_Z[0]); g = (x - DEK_X[0]) / (DEK_X[1] - DEK_X[0])
    return ((768 + 2 + 252 * min(max(g, 0), 1)) / ATLAS, 1 - (640 + 2 + 252 * (1 - min(max(f, 0), 1))) / ATLAS)

def vlak_px(naam):
    i = VLAKKEN.index(naam); kol, rij = i % 16, i // 16
    return (kol * 64, 896 + rij * 64, kol * 64 + 64, 896 + rij * 64 + 64)
def uv_vlak(naam):
    x1, y1, x2, y2 = vlak_px(naam); return ((x1 + x2) / 2 / ATLAS, 1 - (y1 + y2) / 2 / ATLAS)
