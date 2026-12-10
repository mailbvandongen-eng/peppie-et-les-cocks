# Indeling van busje.png (512 x 512; telefoon 256): het verhuurbusje 'U Location' (assets/autos/busje-u-location.glb). Eén plek voor
# busje_beschildering.py (tekent) en busje.py (Blender, zet de uv's). Pixels (x0, y0, x1, y1), y van boven; soort zoals atlas_winkel.py.
ATLAS = 512; ATLAS_H = 512; RAND = 2
REGIO = {
    'zij-links':  ((0, 0, 512, 192), 'vlak', None),      # +X-kant (links, bestuurderskant): neus links in het beeld
    'zij-rechts': ((0, 192, 512, 384), 'vlak', None),    # -X-kant (rechts, schuifdeur): neus rechts in het beeld
    'voor':       ((0, 384, 128, 448), 'vlak', None),    # voorkant tussen bumper en motorkap: grille en koplampen (geen merk)
    'achter':     ((128, 384, 256, 512), 'vlak', None),  # achterdeuren met achterlichten en 'ulocation.com'
    'ruit':       ((256, 384, 320, 448), 'vlak', None),  # voorruit
    'wiel':       ((320, 384, 384, 448), 'vlak', None),  # band met stalen velg en wieldop, van opzij
}
KLEUREN = {'wit': (236, 238, 240), 'donker': (34, 36, 40), 'grijs': (120, 124, 130), 'rood': (200, 20, 24), 'oranje': (240, 140, 20),
           'zwart': (14, 14, 16), 'band': (26, 26, 28), 'ruit': (40, 52, 64)}
KLEUR_VAK = (384, 384, 512, 448)       # vakjes van 16 px, 8 per rij
def kleur_px(naam, vak=None):
    i = list(KLEUREN).index(naam); x0, y0 = KLEUR_VAK[0], KLEUR_VAK[1]
    return (x0 + 16 * (i % 8), y0 + 16 * (i // 8), x0 + 16 * (i % 8) + 16, y0 + 16 * (i // 8) + 16)
def uv_px(px, py): return (px / ATLAS, 1 - py / ATLAS_H)
# maten (m): klasse 12-14 m³ hoge bestelwagen (FOTO Panoramax 2025: witte hoge busjes L2H2 met U Location-belettering); geen merk nagebouwd
LENGTE = 5.56; BREED = 2.02; HOOG = 2.50; ONDER = 0.40      # z van -2,78 (achter) tot +2,78 (neus), +Z = rijrichting
AS_Z = (1.84, -1.84); WIEL_R = 0.35; WIEL_B = 0.22; SPOOR_X = 0.86   # wielbasis 3,68 m, band 225/65 R16 ± 0,70 m
