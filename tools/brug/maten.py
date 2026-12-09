# Maatschets van de Pont sur le Lot de Castelmoron-sur-Lot (D13, rue du 11-Novembre), ronde 1: opmeten (9-12).
# Christiani & Nielsen, 1931-33; label Patrimoine du XXe siècle (2007). Alle maten in meter, hoogtes in m IGN69 (NGF).
# Bron per maat in het commentaar, met ±:
#   LiDAR = IGN LiDAR HD, dalle 0500_6370, vlucht 10-08-2021 (Etalab 2.0), gelezen met tools/dam/haal_lidar.py (kader van de brug);
#           ± 0,15 in hoogte, ± 0,3 voor randen. Klasse 17 = wegdek van de brug, 64 = bogen/bovenbouw, 9 = water.
#   WIKI  = fr.wikipedia "Pont sur le Lot de Castelmoron-sur-Lot" (naar Marrey, Les ponts modernes, 1995).
#   FOTO  = Commons-foto's van MOSSOT (2014, CC BY-SA) en Panoramax-straatbeelden (mei 2025, CC BY-SA); alleen als referentie. ± 10-20 %.
#   ALTI  = IGN RGE ALTI (altimetrie-API).  GESCHAT = niet te meten, redelijke aanname.
# Uitleg: maatschets.md. Meetscript: meet.py.
import math

# ---------------------------------------------------------------- assenstelsel van het model
# Oorsprong: midden tussen de twee bogen, recht onder de top van de bogen (de "sleutel"), op y = 0 = BENEDENPEIL (de Lot onder de brug).
# +X langs de brug naar het NOORDEN (naar Castelmoron, rechteroever); −X naar het zuiden (Le Temple-sur-Lot, linkeroever).
# +Y omhoog. +Z dwars op de brug naar het oosten (ONO, de bovenstroomse kant: de Lot stroomt hier naar het WNW).
# Spelcoördinaten (tools/bouw.py): LAT0, LON0 = 44.3835, 0.5085; kx = 111320·cos(LAT0); ky = 110950; OX, OY = 160, −176;
#   x = (lon − LON0)·kx − OX, z = OY − (lat − LAT0)·ky.
LAT0, LON0 = 44.3835, 0.5085; KX = 111320 * math.cos(math.radians(LAT0)); KY = 110950.0; OX, OY = 160.0, -176.0
AS_RICHTING_SPEL = (0.32229, -0.94664)   # +X in spelcoördinaten (x, z). LiDAR: hoofdas van alle wegdekpunten (klasse 17), ± 0,1°
AS_KOERS_NOORD = math.degrees(math.atan2(AS_RICHTING_SPEL[0], -AS_RICHTING_SPEL[1]))   # 18,8°: koers van de brugas (zuid → noord)
ROTATIE_Y = math.atan2(-AS_RICHTING_SPEL[1], AS_RICHTING_SPEL[0])   # three.js rotation.y = +1,2427 rad (71,2°): +X → (cos, 0, −sin)
OORSPRONG_SPEL = (-1302.15, -1524.07)    # spel-x, spel-z van de oorsprong. LiDAR ± 0,3 (midden wegdek + 6,43 m langs de as tot de boogtop)
_d = AS_RICHTING_SPEL; _n = (-_d[1], _d[0])   # +Z in spelcoördinaten = (0,9466, 0,3223)

def naar_spel(X, Z):
    """Model (X, Z) → spel (x, z)."""
    return (OORSPRONG_SPEL[0] + X * _d[0] + Z * _n[0], OORSPRONG_SPEL[1] + X * _d[1] + Z * _n[1])
def naar_lonlat(X, Z):
    x, z = naar_spel(X, Z); return ((x + OX) / KX + LON0, LAT0 + (OY - z) / KY)
def y(h_ngf): return h_ngf - Y0_NGF

# ---------------------------------------------------------------- peilen (m IGN69)
Y0_NGF = 30.6           # y = 0. Gelijk aan BENEDENPEIL van de dam (tools/dam/maten.py), zodat de rivier onder dam en brug één vlak kan zijn.
                        # Gemeten hier: LiDAR-water 29,4-29,7 (10-08-2021, 240 punten bij de zuidoever), RGE ALTI 30,9 op de rivier. ± 0,7
WATER_LIDAR = 29.54     # waterpunten LiDAR (klasse 9), mediaan. ± 0,1
WATER_ALTI = 30.9       # RGE ALTI op de rivier onder de brug. ± 0,3
# WIKI: "la route se situe à 9,78 m du Lot". Weg 42,50 − 9,78 = 32,72: past niet bij 29,5-30,9 (verschil 2-3 m). Waarschijnlijk is het
# een ander peil (hoogwater of de onderkant van het dek); wij houden de LiDAR aan: de weg ligt 11,9 m boven y = 0.

# ---------------------------------------------------------------- wegdek
WEG_TOP = 42.50         # hoogste punt van de weg, op X = 0 (precies boven de boogtop). LiDAR ± 0,05
WEG_BOL = 0.000211      # verticale boog: h = WEG_TOP − WEG_BOL·X². Op X −86: 40,94; op X +73: 41,38. LiDAR (fit, rest ± 0,05)
def weg(X): return WEG_TOP - WEG_BOL * X * X
BRUG_X = (-86.0, 72.9)  # wegdek van landhoofd tot landhoofd: 158,9 m (WIKI 158 m). LiDAR klasse 17, ± 0,5
DEK_BREEDTE = 9.3       # buitenkant tot buitenkant (Z −4,65 … +4,65). LiDAR ± 0,2
RIJBAAN = 6.5           # asfalt tussen de trottoirbanden (Z ± 3,25). LiDAR (hoogtesprong 0,1-0,3) ± 0,2
TROTTOIR = (3.25, 4.10, 0.25)   # smal trottoir (op de randligger) van |Z| 3,25 tot 4,10, 0,25 boven de weg. LiDAR (0,33 incl. ruis) ± 0,1
BALUSTRADE = (4.10, 4.35, 1.15) # betonnen balustrade |Z| 4,10 … 4,35, bovenkant 1,15 boven de weg. LiDAR (1,10-1,20) ± 0,05
BALUSTRADE_VAK = 2.6    # palen h.o.h.; tussen twee palen 7 boogjes (art-deco-arcade). FOTO (straatbeeld, Commons 4) ± 0,3
BALUSTRADE_BOOGJES = 7
BALUSTRADE_PAAL = (0.36, 0.16)   # paal breed (X) en hoeveel hij aan beide kanten uitsteekt; ronde 2 (straatbeeld: zware pilasters). FOTO ± 0,05
BALUSTRADE_LEUNING = (0.22, 0.10)   # bovenbalk hoog en overstek aan beide kanten. FOTO ± 0,05
LIJST = (4.35, 4.65, -0.25)     # buitenste lijst (kroonlijst) van de randligger, 0,25 onder de weg. LiDAR ± 0,1
RANDLIGGER_Z = 3.9      # hart van de randliggers = hart van de bogen (WIKI: 8 m uit elkaar; LiDAR boogpunten −4,05/+3,75 rond Z −0,15 → 7,8). ± 0,15
RANDLIGGER_ONDER = 1.5  # onderkant randligger onder de weg. FOTO (Commons 1, 4: ± 1,6 m hoog met lijst) ± 0,3
DEK_DIKTE = 0.35        # rijvloer tussen de randliggers. GESCHAT ± 0,1
DWARSDRAGER = (0.4, 0.9)        # dwarsdragers onder de rijvloer bij elke hangstangknoop, breed × hoog. FOTO (Commons 5) ± 0,2

# ---------------------------------------------------------------- bogen (middenoverspanning)
SCHARNIER_X = 60.0      # de scharnieren liggen op X ±60 (WIKI: 120 m tussen de scharnieren); daar snijdt de boog de randligger.
BOOG_TOP = 59.88        # bovenkant boog op de sleutel. LiDAR ± 0,05 (17,4 m boven de weg; 29,3 boven y 0)
BOOG_K = 0.00473        # bovenkant boog: h = BOOG_TOP − BOOG_K·X² (parabool door ± 2500 boogpunten, rest 0,07). Op X ±60: 42,85.
def boog_top(X): return BOOG_TOP - BOOG_K * X * X
BOOG_BREED = 1.0        # dikte dwars (Z). WIKI 1 m; LiDAR ± 0,1
BOOG_HOOG = (1.20, 1.50)        # hoogte van de doorsnede op de sleutel en bij de scharnieren. WIKI
def boog_hoog(X): return BOOG_HOOG[0] + (BOOG_HOOG[1] - BOOG_HOOG[0]) * (abs(X) / SCHARNIER_X) ** 2
# Onder het dek lopen de bogen als schuine poten door naar een voet op de oever (FOTO Commons 1, 4; LiDAR: rechte lijn onder het dek).
POOT_VOET = {-1: (-70.9, 35.4), 1: (72.6, 33.5)}   # (X, h) van de voet (bovenkant poot bij het maaiveld). LiDAR ± 0,5
POOT_HOOG = 1.8         # hoogte van de poot (doorsnede). FOTO ± 0,3
POOT_BREED = 1.2        # dikte dwars. FOTO ± 0,2
VRIJE_HOOGTE = 5.5      # WIKI: vrije hoogte boven de weg (onderkant windverband). Model: zie maatschets.md

# ---------------------------------------------------------------- windverband (K-vakwerk tussen de bogen)
STIJL_X = (0.0, 7.6, 14.8, 21.9, 28.9, 36.0, 42.6, 48.5)   # dwarsbalken op X 0 en ± deze waarden (15 stuks). LiDAR (punten
                        # tussen de bogen, gemeten −48,9 … +48,2, symmetrisch gemaakt) ± 0,4
STIJL = (0.5, 0.8)      # dwarsbalk breed (X) × hoog. FOTO Commons 2 ± 0,2
SCHOOR = 0.35           # schoren van het K-vakwerk (vierkant). FOTO ± 0,1
# Patroon (FOTO Commons 2, 4 en LiDAR van boven): tussen twee dwarsbalken lopen twee schoren van de boog naar het midden van de
# volgende dwarsbalk: een K (of liggende V) per vak, van boven gezien X-vormig over twee vakken.

# ---------------------------------------------------------------- hangstangen (schuin, Christiani & Nielsen, gepatenteerd)
HANG_X = tuple(-52.5 + 7.5 * i for i in range(15))   # knopen op de randligger, 15 per kant, h.o.h. 7,5. FOTO Commons 1 en straatbeeld (ronde 2 nageteld) ± 1
HANG_SCHUIN = 3.0       # elke knoop heeft twee stangen in een V naar de boog, X ± 3,0 hoger op de boog: de stangen van de buren kruisen elkaar
                        # (netwerkachtig), maar staan bijna rechtop (ronde 2: 6,0 was op de foto's te schuin). FOTO Commons 1, straatbeeld ± 1
HANG_DIK = 0.08         # ronde stalen stang, lichtgrijsblauw geverfd. FOTO ± 0,03

# ---------------------------------------------------------------- zijoverspanningen, pijlers, landhoofden
# WIKI: ± 26 m op de linkeroever (zuid) en ± 12 m op de rechteroever (noord); 26 + 120 + 12 = 158.
ZIJ_PORTAAL_X = (-66.5, -73.0, -79.5, 66.3)   # portalen van twee kolommen onder de zijoverspanningen. FOTO Commons 4 (zuid: 3) GESCHAT ± 1,5
KOLOM = 0.8             # vierkante kolom. FOTO ± 0,2
MAAIVELD = ((-90, 35.6), (-80, 35.6), (-75, 35.3), (-70, 34.9), (-65, 34.3), (-60, 33.8), (-55, 33.5), (-50, 33.3), (-45, 33.0),
            (-40, 32.4), (-35, 30.5), (-30, 29.6), (55, 29.6), (60, 31.0), (65, 32.0), (70, 32.4), (75, 33.0), (78, 33.5), (79, 36.3), (90, 36.5))
                        # grond onder de brug (X, h) langs de as, klasse 2 (mediaan per 5 m). LiDAR ± 0,3. Rivier X −32 … +55 (87 m breed).
def maaiveld(X):
    for (a, ha), (b, hb) in zip(MAAIVELD, MAAIVELD[1:]):
        if a <= X <= b: return ha + (hb - ha) * (X - a) / (b - a)
    return MAAIVELD[0][1] if X < MAAIVELD[0][0] else MAAIVELD[-1][1]
LANDHOOFD = {-1: (-89.0, -86.0), 1: (72.9, 75.9)}   # landhoofden (X van … tot), breed 10,4. LiDAR (einde klasse 17) ± 0,5; diepte GESCHAT
LANDHOOFD_BREED = 10.4

# ---------------------------------------------------------------- lantaarns
LANTAARN_X = (-40.0, -20.0, 0.0, 20.0, 40.0)   # op beide balustrades (Z ± 4,0), h.o.h. 20 m. LiDAR (koppen op X −39,9 … +40,1) ± 0,5
LANTAARN_TOP = 4.6      # bovenkant kap boven de weg. LiDAR ± 0,2. Paal met een platte kegelkap (FOTO straatbeeld, Commons 4)
LANTAARN_KAP = 0.55     # doorsnede van de kap. FOTO ± 0,15

# ---------------------------------------------------------------- benoemde punten (model-assen)
WEG_ZUID = (LANDHOOFD[-1][0], 0.0)   # waar de weg aan de zuidkant aansluit (achterkant landhoofd; Le Temple-sur-Lot)
WEG_NOORD = (LANDHOOFD[1][1], 0.0)   # waar de weg aan de noordkant aansluit (achterkant landhoofd; Castelmoron-sur-Lot)
UITZICHT = (0.0, -3.7)         # midden op het westelijke trottoir (benedenstrooms kijken, naar de zonsondergang en het dorp)

# Ligging t.o.v. de dam (tools/dam/maten.py): dam-oorsprong op spel (−973,25, −1136,06), y 0 = 39,20.
# Brug-y = dam-y − 8,60 (39,20 − 30,60): in het spel de brug 8,6 m lager zetten dan het stuwmeervlak.
