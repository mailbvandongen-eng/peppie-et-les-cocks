# python tools/helikopter/beschildering.py <uit.png>
# Tekent de atlas van de reddingshelikopter (1024 x 1024, wachtrij nr. 27, 6-12): de beschildering van de Sécurité Civile ("Dragon") in
# twee zijaanzichten (boven de rechterkant: neus rechts; onder de linkerkant: neus links; zo zijn de opschriften aan beide kanten leesbaar) en onderaan
# vlakken met één kleur voor de rest (rotorbladen, sleden, interieur, stoelen ...). Alles met code, naar de foto's van F-ZBPH, F-ZBPO
# en F-ZBQG (Wikimedia Commons, alleen lokaal bekeken). Getekend op 2048 en verkleind (gladde randen). Maten en vlakken: maten.py.
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maten import *

K = 2                                    # overbemonstering
W, H = ATLAS * K, ATLAS * K
ZH = ZIJ_H * K
PXM = W / (ZMAX - ZMIN)                  # pixels per meter (op 2048: 178,8)
GEEL, ROOD, ZWART, WIT = np.array((250, 204, 0)), np.array((210, 22, 26)), np.array((18, 18, 18)), np.array((245, 245, 240))
FONT = 'C:/Windows/Fonts/arialbd.ttf' if os.path.exists('C:/Windows/Fonts/arialbd.ttf') else 'DejaVuSans-Bold.ttf'

def zijaanzicht(links):
    """links = de linkerkant van de heli (+x): die zie je met de neus naar links."""
    c = np.arange(W) + 0.5; r = np.arange(ZH) + 0.5
    z = ZMAX - c / W * (ZMAX - ZMIN) if links else ZMIN + c / W * (ZMAX - ZMIN)
    y = YMAX - r / ZH * YMAX
    Z, Y = np.meshgrid(z, y)
    img = np.empty((ZH, W, 3)); img[:] = GEEL
    # rood onderaan en bovenop, met een zwarte bies van 2,5 cm (loodrecht gemeten op de lijn)
    for f, onder in ((rood_onder, True), (rood_boven, False)):
        g = np.array([f(v) if f(v) is not None else np.nan for v in z]); d = np.gradient(np.nan_to_num(g, nan=0.0), z)
        G = np.broadcast_to(g, Z.shape); D = np.broadcast_to(np.sqrt(1 + d * d), Z.shape)
        geldig = ~np.isnan(G) & (Z > -6.0 if not onder else True)
        rood = geldig & ((Y < G) if onder else (Y > G)); img[rood] = ROOD
        bies = geldig & (np.abs(Y - G) / D < 0.0125); img[bies] = ZWART
    # staartvin: geel, rode band langs de achterrand van het bovenste deel, met zwarte bies
    C, Dp = np.array(VIN[2]), np.array(VIN[3]); t = (Dp - C) / np.linalg.norm(Dp - C); n = np.array((-t[1], t[0]))
    if n[0] < 0: n = -n                                      # normaal naar voren (+z)
    P = np.stack((Z, Y), -1); afst = (P - C) @ n             # afstand vóór de achterrand
    vin = (Z < -5.5) & (Z > -6.9) & (Y > np.vectorize(boom_midden)(Z) + 0.15)
    img[vin & (afst > VIN_BAND)] = GEEL
    img[vin & (afst <= VIN_BAND) & (afst > VIN_BAND - 0.025)] = ZWART
    img[vin & (afst <= VIN_BAND - 0.025)] = ROOD
    im = Image.fromarray(img.astype(np.uint8)); dr = ImageDraw.Draw(im)
    px = lambda zz, yy: (((ZMAX - zz) if links else (zz - ZMIN)) * PXM, (YMAX - yy) / YMAX * ZH)
    # naden van de deuren (1,2 cm donker) en de rail van de schuifdeur
    naad = (120, 95, 10)
    for (z1, z2, y1, y2) in (DEUR_PILOOT, SCHUIFDEUR, (ACHTER_Z[1] - 0.01, ACHTERDEUR[0], 0.0, ACHTERDEUR[1])):
        a, b = px(z1, y1), px(z2, y2); dr.rectangle((min(a[0], b[0]), b[1], max(a[0], b[0]), a[1]), outline=naad, width=max(1, round(0.012 * PXM)))
    a, b = px(SCHUIFDEUR[1], 2.355), px(RAAM_ACHTER[0] - 0.2, 2.355); dr.line((a, b), fill=(60, 60, 60), width=round(0.02 * PXM))
    # tankdop links achter de schuifdeur (zie Ground Rescue Booklet: "fuel filler on the left side")
    if links: a = px(-0.75, 1.15); dr.ellipse((a[0] - 0.05 * PXM, a[1] - 0.05 * PXM, a[0] + 0.05 * PXM, a[1] + 0.05 * PXM), outline=(90, 10, 10), width=3)
    # uitlaat (donkere ovaal achter op de kap) en luchtinlaat (rooster) voor op de kap
    a = px(UITLAAT['z'], UITLAAT['y']); dr.ellipse((a[0] - 0.17 * PXM, a[1] - 0.10 * PXM, a[0] + 0.17 * PXM, a[1] + 0.10 * PXM), fill=(25, 25, 25), outline=(80, 80, 80), width=4)
    a, b = px(1.05, 2.55), px(0.75, 2.72)
    for i in range(6):
        yy = a[1] + (b[1] - a[1]) * i / 5; dr.line(((a[0], yy), (b[0], yy)), fill=(40, 40, 40), width=3)
    # opschriften
    def tekst(s, zz, yy, hoog, kleur, hoek=0.0, font=FONT):
        f = ImageFont.truetype(font, max(8, round(hoog * PXM / 0.716))); bb = f.getbbox(s)
        t = Image.new('RGBA', (bb[2] + 8, bb[3] + 8), (0, 0, 0, 0)); ImageDraw.Draw(t).text((4 - bb[0] + bb[0], 4), s, font=f, fill=kleur)
        t = t.crop(t.getbbox())
        if hoek: t = t.rotate(math.degrees(hoek), resample=Image.BICUBIC, expand=True)
        m = px(zz, yy); im.paste(t, (round(m[0] - t.width / 2), round(m[1] - t.height / 2)), t)
    tekst(TEKST['tekst'], TEKST['z'], TEKST['y'], TEKST['hoog'], (255, 255, 255))
    tekst(TYPE['tekst'], TYPE['z'], TYPE['y'], TYPE['hoog'], (15, 15, 15))
    # registratie in de rode band van de vin, langs de band (leesrichting zoals op de foto's: links van boven naar beneden)
    mid = C + t * 0.48 + n * (VIN_BAND - 0.025) / 2
    a = px(*C); b = px(*(C + t)); hk = math.atan2(-(b[1] - a[1]), b[0] - a[0])
    if math.cos(hk) < 0: hk += math.pi                        # nooit op zijn kop
    tekst(REGISTRATIE, mid[0], mid[1], 0.17, (255, 255, 255), hoek=hk)
    # kokarde (wit randje, rood, wit, blauw) en het logo van de civiele bescherming (oranje schijf, blauwe driehoek)
    a = px(KOKARDE['z'], KOKARDE['y']); rr = KOKARDE['d'] / 2 * PXM
    for f, kl in ((1.0, (255, 255, 255)), (0.92, (225, 20, 30)), (0.62, (255, 255, 255)), (0.32, (0, 40, 140))):
        dr.ellipse((a[0] - rr * f, a[1] - rr * f, a[0] + rr * f, a[1] + rr * f), fill=kl)
    a = px(LOGO['z'], LOGO['y']); rr = LOGO['d'] / 2 * PXM
    dr.ellipse((a[0] - rr, a[1] - rr, a[0] + rr, a[1] + rr), fill=(255, 255, 255)); dr.ellipse((a[0] - rr * .9, a[1] - rr * .9, a[0] + rr * .9, a[1] + rr * .9), fill=(245, 120, 20))
    dr.polygon([(a[0], a[1] - rr * .62), (a[0] - rr * .56, a[1] + rr * .38), (a[0] + rr * .56, a[1] + rr * .38)], fill=(20, 50, 160))
    return im

def main(uit):
    atlas = Image.new('RGB', (W, H), (128, 128, 128))
    atlas.paste(zijaanzicht(False), (0, 0)); atlas.paste(zijaanzicht(True), (0, ZH))
    dr = ImageDraw.Draw(atlas)
    for naam in VLAKKEN:
        x1, y1, x2, y2 = (v * K for v in vlak_px(naam)); dr.rectangle((x1, y1, x2 - 1, y2 - 1), fill=VLAK_KLEUR[naam])
    atlas.resize((ATLAS, ATLAS), Image.LANCZOS).save(uit)
    print('atlas', uit)

if __name__ == '__main__': main(sys.argv[1])
