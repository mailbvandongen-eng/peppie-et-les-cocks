# python3 tools/visspul/bronnen.py — zet de assets van Bobs lijst (5-12, asset manager 8-12) in assets/bronnen.json (naam, bron, maker, licentie, botsing).
# Alleen deze sleutels worden gezet of bijgewerkt; de rest van het bestand blijft zoals het is.
import json, collections
P = 'assets/bronnen.json'
EIGEN = "Eigen werk"; Z = "Zelf gebouwd in Blender met de bouwstenen (tools/bouwstenen/bs.py), "
def e(naam, bron, botsing, licentie=EIGEN, maker="eigen werk"): return {"naam": naam, "bron": bron, "maker": maker, "licentie": licentie, "botsing": botsing}
geen = lambda r: {"soort": "geen", "reden": r}
los = lambda kg, drijft=False: {"soort": "los", "vorm": "doos", "massa": kg, "drijft": drijft}
N = {
 "hengels/westin-ul-183.glb": e("Ultralight-hengel 1,83 m, UL 1-5 g, 2 delen (naar de Westin W3 StreetStick 2nd 6'1\"); knoop molenvoet voor hengels/molen-1000.glb", Z + "tools/visspul/vissen.py; lengte en werpgewicht van westin-fishing.com en fishing-mart.com.pl, greep en ogen geschat uit productfoto's; zonder logo", geen("in de hand, op de steun of in de boot")),
 "hengels/witvishengel-360.glb": e("Witvishengel (feeder) 3,60 m, 3 delen, kurken greep, wit-oranje toppje; knoop molenvoet voor hengels/molen-3000.glb", Z + "tools/visspul/vissen.py; gangbare maten van 12 ft-feederhengels; geen merk", geen("in de hand of op de steun")),
 "hengels/molen-1000.glb": e("Molen maat 1000 (zoals een Shimano 1000: spoel ⌀ 42 mm), zwart met zilver, zonder opdruk; vaste assen als de Penn (R10)", "Zelf gebouwd in Blender: tools/molen/penn-spinfisher.py met MOLEN_SCHAAL=0.70 (spoelrand 60 → 42 mm), eigen kleuren, zonder opdruk", geen("aan de hengel of in de hand")),
 "hengels/molen-3000.glb": e("Molen maat 3000 (spoel ⌀ 50 mm), antraciet met blauwgrijs, zonder opdruk; vaste assen als de Penn (R10)", "Zelf gebouwd in Blender: tools/molen/penn-spinfisher.py met MOLEN_SCHAAL=0.83, eigen kleuren, zonder opdruk", geen("aan de hengel of in de hand")),
 "hengels/reel-rond.glb": e("Ronde werpreel in de maat van een Ambassadeur 6500 (zijplaten ⌀ 62 mm), zilver met zwart, gele lijn; bovenop de hengel, oorsprong onder de voet", Z + "tools/visspul/vissen.py; maat naar de Abu Garcia Ambassadeur 6500; geen merk", geen("aan de hengel of in de hand")),
 "hengels/reel-laag.glb": e("Laagprofiel-werpreel (Curado/Tatula-maat), zwart met blauwgrijs, groene lijn; bovenop de hengel", Z + "tools/visspul/vissen.py; gangbare maat van 100/150-laagprofielreels; geen merk", geen("aan de hengel of in de hand")),
 "hengels/steigersteun.glb": e("Hengelsteun voor op de steiger: platte aluminium voet 70 cm, V-kop op 20 cm en kolfklem achter; de hengel ligt haaks op de steigerrand naar het water (+z)", Z + "tools/visspul/vissen.py; geen bestaand product, maten zoals gangbare rodpods", {"soort": "blok", "kader": [0.30, 0.24, 0.70]}),
 "aas/shad-23-firetiger.glb": e("Grote shad 23 cm, groen/oranje, op een jigkop van ± 40 g met grote enkele haak", Z + "tools/visspul/vissen.py; maat van 22-23 cm-shads (Savage Gear Cannibal, Westin ShadTeez); geen merk", geen("klein kunstaas: in de hand of aan de lijn")),
 "aas/shad-23-wit.glb": e("Grote shad 23 cm, parelwit, op een jigkop van ± 40 g met grote enkele haak", Z + "tools/visspul/vissen.py; zelfde vorm als de firetiger", geen("klein kunstaas: in de hand of aan de lijn")),
 "aas/kunstaasdoos-groot.glb": e("Doorzichtige kunstaasdoos 35,6 x 22,9 x 4,6 cm (Plano 3700-maat) met shads en spinners; deksel scharniert (knoop deksel)", Z + "tools/visspul/vissen.py; maat van de Plano 3700; geen opdruk", geen("platter dan 25 cm, in de hand of in de tas")),
 "aas/kunstaasdoos-klein.glb": e("Doorzichtige kunstaasdoos 27,6 x 18,4 x 4,4 cm (Plano 3600-maat) met wobblers, spinners en jigkoppen", Z + "tools/visspul/vissen.py; maat van de Plano 3600; geen opdruk", geen("platter dan 25 cm, in de hand of in de tas")),
 "spullen/vistas-schouder.glb": e("Schoudertas voor kunstaas 38 x 26 x 22 cm, grijs met zwart, met schouderband", Z + "tools/visspul/vissen.py; zoals Westin W3 Lure Loader / Savage Gear Specialist Sling; geen logo", los(3.0)),
 "spullen/vistas-eva.glb": e("Waterdichte EVA-tas 50 x 30 x 30 cm, donkergrijs, met deksel en twee handvatten", Z + "tools/visspul/vissen.py; zoals Westin W3 EVA / Savage Gear WPMP; geen logo", los(4.0)),
 "spullen/leefnet.glb": e("Leefnet 3 m, ringen ⌀ 45 cm, knooploos donkergroen net, kantelbare kop (uitgerold)", Z + "tools/visspul/vissen.py; netmaas zelf getekend (alfa, KTX2); maten van gangbare 3 m-leefnetten", geen("ligt in het water aan de kant; je loopt er niet tegenaan")),
 "spullen/leefnet-opgevouwen.glb": e("Leefnet 3 m, opgevouwen: alle ringen plat op elkaar op de grond", Z + "tools/visspul/vissen.py", los(1.0)),
 "kleding/meervalhandschoen.glb": e("Meervalhandschoen (los), zwart met oranje boord, rechterhand, maat L", Z + "tools/visspul/vissen.py; zoals de handschoen in Bobs video ref/meerval-landen.mp4 (in het spel draagt de hand hem al: src/onthaakmat.js)", geen("klein, in de hand of aan de hand")),
 "spullen/samla-45l.glb": e("IKEA SAMLA 45 l, doorzichtig, met deksel, 57 x 39 x 28 cm", Z + "tools/visspul/opslag.py, naar de productfoto en maten van IKEA (voorbeeld/samla-45l.jpg)", los(1.5)),
 "spullen/samla-22l.glb": e("IKEA SAMLA 22 l, doorzichtig, met deksel, 39 x 28 x 28 cm", Z + "tools/visspul/opslag.py, naar de productfoto en maten van IKEA (voorbeeld/samla-22l.png)", los(0.9)),
 "kleding/regenjas.glb": e("Regenjas (olijfgroen hengelsportjack met capuchon) aan een kleerhanger, 82 cm; knoop haak", Z + "tools/visspul/opslag.py; geen merk", geen("kleding aan het rek")),
 "kleding/waadpak-neopreen-groen.glb": e("Waadpak groen neopreen (aan te trekken, op Bobs skelet; geen bepaald merk)", "Zelf gebouwd in Blender met tools/waadpak/bouw.py (zoals de vier pakken), regel 'neopreen-groen' in tools/waadpak/waadpakken.json", geen("kleding")),
 "kleding/waadpak-neopreen-groen-hangend.glb": e("Waadpak groen neopreen, dubbelgevouwen over een railing (knoop railing)", "Zelf gebouwd in Blender met tools/waadpak/bouw.py", geen("kleding over een railing")),
 "kleding/waadpak-bob-bruin.glb": e("Bobs bruine neopreen borstwaadpak met waadriem en grijze laarzen (aan te trekken, op Bobs skelet)", "Zelf gebouwd in Blender met tools/waadpak/bouw.py, regel 'bob-bruin' in tools/waadpak/waadpakken.json, naar Bobs foto ref/bob-waadpak-meerval.jpg (riem: tools/waadpak/textuur.py)", geen("kleding")),
 "kleding/waadpak-bob-bruin-hangend.glb": e("Bobs bruine neopreen borstwaadpak, dubbelgevouwen over een railing (knoop railing)", "Zelf gebouwd in Blender met tools/waadpak/bouw.py", geen("kleding over een railing")),
 "elektronica/stekkerdoos-6.glb": e("Stekkerdoos met 6 Franse stopcontacten (type E), schakelaar, 1,5 m snoer met stekker; 41 x 4 x 5,6 cm", Z + "tools/visspul/boot.py; maten van gangbare 6-voudige stekkerdozen; geen merk", geen("platter dan 25 cm, ligt op de grond")),
 "elektronica/accu-lifepo4-100ah.glb": e("Lithium-accu 12,8 V 100 Ah (LiFePO4), 330 x 172 x 215 mm, ± 11 kg, met draaglussen", Z + "tools/visspul/boot.py; gangbare kastmaat van 100 Ah-LiFePO4; geen merk", los(11.0)),
 "elektronica/acculader.glb": e("Waterdichte acculader voor in de boot (IP65, 12 V, lithiumstand), 195 x 86 x 60 mm, met netsnoer en accukabels", Z + "tools/visspul/boot.py; maten zoals NOCO Genius10 / Victron Blue Smart IP65; geen merk", geen("klein, vast in de boot")),
 "bootspul/scotty-ballmount.glb": e("Scotty Ball Mounting System met gear head (± 24 cm), zwart, zonder opdruk", Z + "tools/visspul/boot.py naar voorbeeld/scotty-ball-mount.jpg; maten geschat uit de foto (gear head ⌀ 41 mm)", geen("vast op de boot of de arm")),
 "bootspul/scotty-blok.glb": e("Scotty-houder voor zij- en dekmontage (241), 76 x 51 x 45 mm, zwart, zonder opdruk", Z + "tools/visspul/boot.py; maten bij benadering", geen("vast op de boot")),
 "bootspul/scotty-telefoonhouder.glb": e("Scotty-telefoonhouder (universele klem) op een gear head, zonder telefoon", Z + "tools/visspul/boot.py; maten bij benadering", geen("vast in een Scotty-houder")),
 "bootspul/boottafel.glb": e("Ultimate Boat Table & Mount: zwart kunststof blad ± 40 x 30 cm met opstaande rand en bevestigingsgaatjes, op een draaibare voet met rode vergrendelhendel en railvoet; zonder opdruk", Z + "tools/visspul/boot.py naar voorbeeld/ultimate-boat-table.png (visdeal.nl); blad volgens Bob ± 40 x 30 cm, voet geschat uit de foto", geen("vast op de boot (railvoet)")),
 "elektronica/garmin-striker-4.glb": e("Garmin STRIKER 4 (strepenkijker), 91,6 x 150,8 x 42,8 mm, 3,5 inch staand, toetsen onder het beeld, op een beugel; zonder logo", "Zelf gebouwd in Blender met tools/schermen/schermen.py (via tools/visspul/boot.py); maten van Garmin via force4.co.uk; de echte draaivoet met snelsluiting is hier de beugel van de andere schermen", geen("klein, op de boot of in de hand")),
 "elektronica/garmin-echomap-uhd2-93sv.glb": e("Garmin ECHOMAP UHD2 93sv, 9 inch-aanraakscherm, toestel 264 x 166 mm, op de draaibeugel; zonder logo", "Zelf gebouwd in Blender met tools/schermen/schermen.py (via tools/visspul/boot.py); maten van defender.com / ampedupmarine.com, diepte geschat", geen("op de boot")),
 "drank/wodka.glb": e("Fles wodka 70 cl, helder glas, ⌀ 7,6 x 29 cm, wit etiket met rode band en 'VODKA' (geen merk)", Z + "tools/visspul/drank.py; maat van een gewone 70 cl-fles (Smirnoff No. 21: 76 x 290 mm)", geen("fles: in de hand of op de tafel")),
}
# als tekst invoegen (de opmaak van de bestaande regels blijft precies zoals hij is); bestaat een sleutel al, dan eerst eruit
t = open(P).read(); d = json.loads(t)
eerste = [k for k in N if k in d]
if eerste:   # dit blok staat er al (achteraan, aaneengesloten): eruit en opnieuw zetten
    i = min(t.index("\n " + json.dumps(k, ensure_ascii=False) + ":") for k in eerste); t = t[:i].rstrip().rstrip(",") + "\n}"
blok = ",\n".join(" " + json.dumps(k, ensure_ascii=False) + ": " + json.dumps(v, ensure_ascii=False, indent=1).replace("\n", "\n ") for k, v in N.items())
t = t.rstrip(); assert t.endswith('}'); t = t[:-1].rstrip() + ",\n" + blok + "\n}\n"
json.loads(t); open(P, 'w').write(t)
print(len(N), 'bijgewerkt')
