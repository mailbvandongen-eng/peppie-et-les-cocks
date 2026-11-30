# Build spec: vakantieboot (AM 780, Le Temple-sur-Lot), v2

Output: `assets/boten/vakantieboot.glb`. Working files go in `tools/vakantieboot/` only. Do not commit or redistribute the photos in `foto/`.

v2 (2026-11-29) reconciles v1 with three independent reports (published specifications, exterior photo measurement, interior photo measurement), measures the game characters, and adds walkability requirements. Every value has a source and a confidence:

- **hoog**: published by several sources, or measured in two independent photos that agree within ±0.03 m.
- **middel**: measured in one good photo with a stated scale, or published by one source.
- **laag**: inferred, single uncertain reading, or an explicit assumption (marked **aanname**).

Photo-scale shorthand used below:

| Code | Photo | Scale | Basis |
|---|---|---|---|
| P1 | `ref-mazury-am_780.jpg` (2048 px wide, telephoto, near-orthographic, underway with ~2.5° bow-up trim) | **185 px/m** | swim-platform aft end x≈300 to stem top x≈1746 = 1446 px = 7.80 m. Cross-check: port fender Ø 40 px ≈ 0.22 m standard fender → 182 px/m. Static WL taken at y≈1112 (see §2). |
| P2 | `eigen-zijkant-stuurboord-steiger.jpg` (1992×1494, owners' boat) | **225 px/m** at the hull side | transom x≈162 to stem x≈1756 = 1594 px = 7.09 m (hull without platform, from P1). Cross-check: life ring 132 px = 0.59 m (standard 0.60 m ring). |
| P3 | `eigen-zijkant-stuurboord-varend.jpg` (440 px wide) | 49.4 px/m | LOA platform end x≈32 to stem x≈417; perspective (stern nearer). |
| P4 | `am780b-zijkant-bakboord-trailer-romp.jpg` | none | height ratios within one station only. |
| i1 | `am780-interieur-naar-achter-keuken-trap.jpg` (1000×660) | ≈239–241 px/m at the bathroom-door / aft-bulkhead plane | floor y≈546–548 to ceiling y≈88–93 = 455–458 px = 1.90 m published headroom. Horizon (vanishing point) y≈330, camera ≈0.91 m above the cabin floor. Cross-check: ladder width 0.39 at the foot and 0.41 at the sill. |
| i2 | `am780b-interieur-keuken-trap-deur.jpg` | ≈308 px/m at the door plane | floor y640 to ceiling y55 = 585 px = 1.90 m. |

Grid tool: `tools/vakantieboot/meetrooster.py` (`python -I meetrooster.py foto out.png x0 y0 x1 y1 step`); labels are original pixel coordinates.

## 1. Identity (confidence ~95%)

- **Model:** AM 780 (sold as "Amyard AM 780"), a GRP displacement cabin motorboat. Builder: AM Yacht Sp. z o.o. / AM Jacht Service (A. Margalski), Ostróda, Poland. The builder has no web page, brochure or data sheet for the 780 (amyacht.pl only lists boats up to 6.25 m). **No source gives LWL, air draft, CE category, cockpit size or berth sizes**; those come from photo measurement only. Do not put a CE category in the model or metadata.
- **The owners' boat:** French registration **AC F39010**, moored at the owners' own jetty in Le Temple-sur-Lot.
  - Click&Boat and ScanSail list it as built 2009 and refitted 2021.
  - The owners' page says "ingebouwde 30 PK diesel", "two bow thrusters", central hot-air heating that also warms "de gezellige afsluitbare kuip", a lockable aft cabin for 2, a bathroom with shower, washbasin and toilet, a galley with stove, sink and fridge, a large table, cockpit benches for 4 and 2 raised helm seats, fish finder at the helm, outdoor shower on the swim platform, TV/radio, 230 V on shore power.
  - Click&Boat says 40 hp (snippet only; page now 404). Model the inboard version either way (see §3).
- **Evidence:**
  - The owners' site has an image named `boot-AM780.jpg`.
  - Click&Boat and ScanSail list it as "Amyard AM 780" at Le Temple-sur-Lot.
  - Its hull, window band, oval hull port, cockpit horseshoe bench and helm seats match the Mazury AM 780 photos and the builder's 3D render exactly.
  - P3 shows the registration "AC F39010" on the owners' boat in an older livery (navy lower hull band, see §4).
  - It is **not** a Delphia/Nautika 830 (ruled out). The `ref-830*`, `ref-delphia*` and `ref-nautica/nautika*` files are for comparison only.
- **Model the owners' boat** (photo `eigen-zijkant-stuurboord-steiger.jpg`, 2021+ livery), not the Polish charter version. It differs as follows:
  - white/cream bimini on a 2-bow stainless frame
  - **closable cockpit enclosure exists** (owners: "afsluitbare kuip") but is not up in the steiger photo: model it as an optional node `kuiptent`, hidden by default (v1 said "no canvas enclosure").
  - cream/white cockpit upholstery and white helm seats
  - **white topsides down to the waterline** (repainted; P3 shows the older navy band) and a dark bottom (see §4)
  - moulded centre step box on the swim platform and **no outboard** (inboard diesel)
  - folding antenna mast at the windscreen
  - life ring on the bow pulpit
  - a loose wooden step stool stands on the owners' jetty abreast the forward cabin (P2 x 1395–1565, ≈ z +2.2…+2.9). It is not part of the boat; it shows that the owners board from the starboard side.

Sources (checked 2026-11-29; pages that returned 403/404 were not bypassed):
- https://chezjanetnicole.nl/vakantieboot/ (owners)
- https://clickandboat.com/en/boat-rental/le-temple-sur-lot/houseboat/amyard-am-780-1z74bj (**now 404; snippet only**)
- https://www.scansail.com/uk/boat-hire/le-temple-sur-lot/motorboat/amyard-am-780-1z74bj (**403; snippet only**)
- https://wypozyczalnia.mazury.pl/am-780/ (charter specs)
- https://interjacht.pl/jacht/am-780/54263 (also /53758, /54366, /Motorowy-AM-780/43474/…); "Długość kadłuba" = hull length
- https://marigo.pl/am-780/
- https://www.charternavigator.pl/yacht/am-780
- https://mjacht.pl/am-780
- http://www.czarterjachtu.com/czarter/30/am-780
- http://wodniak.mazury.info.pl/?pl_am-780%2C21=
- https://www.czarter-mazury.com/am-780/
- https://www.lodzie-motorowe.pl/lodzie-mazury/male-jachty/am-780/ and …/am-780-diesel/
- https://kajakowemazury.pl/am-780/
- https://motogratka.pl/motoryzacja/jacht-motorowy-am-780/oi/42632979 (inboard Sole Diesel version "BOROMA"; interior joinery by a private boatbuilder, so use it only for hull-fixed facts)
- https://www.theyachtmarket.com/en/boats-for-sale/am/am-yachts-780/id2839917/ (**403; snippet only**; 2010 demo boat)
- https://skipper.adac.de/gebrauchtboote/details/643040/am-yacht-780 (**now 404; snippet only**; same 2010 demo boat)
- https://www.jonesboatyard.co.uk/boat-sales/am-780-boat-for-sale-7447.html (**403/404; snippet only**; 2014 boat "That's Nice")
- https://rejestr.io/krs/726218/am-yacht

## 2. Main dimensions (meters)

There is no official drawing with dimensions. Published figures come from charter and broker listings; all heights are photo measurements (± about 0.07 m exterior, ± about 0.05 m interior, plus the LOA-definition question: if the 7.80 excluded the platform, P1 would be 168 px/m and every P1 value would grow by 10%; "includes platform" is chosen because 7.80 + platform would make LOA ≈8.55 and the UK broker's 26 ft / 7.92 fits 7.80 better).

**Static waterline in P1.** P1 is underway, bow up ~2.5°: water at y≈1080 at the stern, y≈1140 at the stem. The static WL is taken at **y≈1112** (midships), confirmed by P3 (rubrail freeboard 44 px = 0.89 m at the oval-port station) and P4 (rubrail→boot stripe 108 px vs roof→rubrail 110 px, with P1 roof→rubrail 0.89 → rubrail 0.87 above WL). Note: P1's lower hull is retouched (a ruler-straight black band plus a cream strip at x≈450–1000, y≈1060–1135, and a pasted water patch by the outboard), so read P1 heights from the hull above y≈1050 only; `overlay.cjs` should use WL y≈1112, not 1126.

| Item | Value | Source / method | Confidence |
|---|---|---|---|
| Length overall (hull incl. moulded swim platform, excl. pulpit/fittings) | **7.80** | 7.80 in interjacht (×4, "Długość kadłuba"), wypozyczalnia, charternavigator, marigo, mjacht, czarterjachtu, wodniak, czarter-mazury.com, lodzie-motorowe (780 cm "długość całkowita"), theyachtmarket ("7.80 m + engine and protective rail"), ADAC, Click&Boat (owners' boat). Jones 26 ft = 7.92 (probably incl. pulpit). Owners "bijna 8 meter". | hoog |
| Hull length without platform (transom to stem) | **7.09** | P1 1311 px at 185 px/m | middel |
| Swim platform depth aft of transom | **0.70** (0.65–0.73) | P1 135 px; P3 30–35 px | middel |
| Waterline length | **≈6.65** | derived: bow crossing z +3.32 (v1 hull loft) to immersed transom z −3.33. Not published anywhere. | laag |
| Beam max (at rubrail, ~z −0.5) | **2.52** over the rubrails (v3: hull skin 2.452 + 2 × 0.034 rubrail; "Szerokość całkowita" = overall) | interjacht (×4), wypozyczalnia, charternavigator, mjacht, czarterjachtu, wodniak, czarter-mazury.com, ADAC/theyachtmarket. marigo 2.50; Jones 8 ft 4 in = 2.54. (Click&Boat "7.8 m" is a copy error.) | hoog |
| Stern in plan (v3) | **round U, no flat transom**: the deck edge curves from the straight side to the centreline over the aft **0.58 m** (superellipse, exponent 2.2); the platform and step box follow the curve. Replaces v1's "transom width 2.30". | `ref-mazury-am_780_houseboat.jpg`: step-box lid 0.70 m = 280 px (x 970–1250) → 400 px/m; lid depth 0.40 m projects to 45 px (y 995–1040) → sin(elevation) = 0.28; the rubrail's lower edge drops 64 px from the starboard tangent point (x≈1300, y≈885) to the centreline (x≈1105, y≈949) → 64 / (400 × 0.28) = 0.57 m. A first coarse reading (hull 860 px ≈ 2.30 m → 374 px/m, 85 px drop) gave 0.55–0.61. `ref-mazury-AM_780_schemat.jpg` and `am780-kuip-achter-boven.jpg` show the same U qualitatively. | middel |
| Draft (bottom of keel) | **0.65** | interjacht (×4), wypozyczalnia, charternavigator, czarterjachtu, wodniak, ADAC; Jones 2 ft 2 in. Outboard versions 0.45–0.55 (lodzie-motorowe, marigo). Canoe body bottom ≈ −0.45, keel/skeg to −0.65. | hoog |
| Propeller depth (owners' inboard) | possibly to −0.85 | Click&Boat 0.85 for the owners' boat (snippet only, unverified); would fit a shaft prop below the keel line | laag |
| Cabin headroom | **1.90** | wypozyczalnia, interjacht 54263/53758/43474, mjacht, lodzie-motorowe diesel, theyachtmarket. Range 1.85 (interjacht 54366 = Yanmar inboard, czarterjachtu, wodniak) to 1.95 (marigo, lodzie-motorowe outboard, czarter-mazury.com, interjacht 54263 text). | hoog (value), middel (inboard may be 1.85) |
| Displacement / own weight | 2400 / 2800 kg | charternavigator ("displacement") / czarter-mazury.com ("masa własna"). An unsourced "2100 kg" was discarded. | laag (conflict) |
| Freeboard at rubrail (white/navy line), midships x1100 | **0.90** | P1 y945; P3 0.89; P4 ratio 0.87 | hoog |
| Freeboard at rubrail, stern x440 | **0.88** | P1 y950 (P3 0.81, underway squat) | middel |
| Freeboard at stem top (deck) | **1.06** (v3: the deck camber of 0.035 fades out towards the stem, so the walking surface at the stem is 1.06) | P1 y916 (P3 ≈0.97, bow farther from camera, underestimate) | middel |
| Side-deck edge, midships | **1.12** | P1 stanchion base y905 | middel |
| Swim platform top | **0.30** (range 0.22–0.39) | P1 and P3 both 0.49–0.50 below the stern rubrail (90 px / 25 px); P3 water clearance 0.20–0.24 underway | middel |
| Centre step box on platform | top **0.43 above the platform** (= 0.73 WL) | P1 y960 vs y1040 | middel |
| Cockpit sole | **0.85** (±0.08) | three routes: (a) cabin floor −0.20 + companionway rise 1.05 = 0.85 (fotometing) / +1.09 = 0.89 (interior report); (b) roof 1.77 − (1.90 headroom + 0.06 roof) + 1.05 = 0.86; (c) helm seat cushion 1.30 − 0.50…0.60 = 0.71–0.80. (a) and (b) are independent of each other and agree. | middel |
| Cockpit / stern coaming top | **1.18** (top of the rounded coaming rim; v3: the hull edge below it is 1.148) | P1 y893 | middel |
| Bench backrest bolster top | **1.43** | P1 y848 | middel |
| Cabin roof: side edge (x1200) | **1.85** | P1 y770; P2 roof 0.84 above its deck edge; P1 0.95 above the rubrail | middel |
| Cabin roof: crown (with camber) | **≈1.90** | P1 + camber | middel |
| Aft roof / windscreen base / console top | **1.77** | P1 y785; P2 windscreen base 0.15 below the roof edge | middel |
| Windscreen glass top | **2.20** (glass 0.45–0.47 tall) | P2 y730→835 = 105 px = 0.47; P2 top 0.31 above roof edge → 2.16 | middel |
| Window band | bottom **1.20**; top **1.53** (aft) to **1.66** (forward, lower forward end); z **−0.64 … +2.64** | P1 bottom y885–891, top y805–828, x934–1540; P2 top 0.33 / bottom 0.73 below the roof (1.52 / 1.12) | middel |
| Oval hull port | centre z **−1.42**, y **0.68**, **0.31 × 0.20** | P1 58×37 px at (790, 987) | middel |
| Bow pulpit above foredeck | **0.57** | P1 105 px | middel |
| Owners' bimini top (raised) | **2.80** (2.75–2.85) | P2: 0.89 above the roof edge, +0–10% because it sits on the centreline (farther from the camera). The navy Mazury bimini reaches ~3.0. | middel |
| Antenna mast top (raised) | **2.75** | P2 y≈600, level with the bimini top | laag |
| Helm seat cushion top | **1.30** (±0.07) | P1 helmsman head top y≈705 minus a seated height of 0.90 m; head partly hidden | laag |
| Tanks | owners' inboard: not published. Inboard listings 100 l fuel / 100 l water (interjacht 54366) or 140/140 (charternavigator); outboard charter 48/90 + 20 l boiler (wypozyczalnia, theyachtmarket). | listings; no modelling impact | laag |

## 3. Layout and coordinates

Axes: three.js, meters. **+Z = bow**, +Y up, **+X = port**. With +Z forward, a right-handed system puts +X on the boat's left (port), so starboard is −X. Origin: centreline, y = 0 at the static waterline, z = 0 such that the stem top at deck is **+3.75** and the platform aft end **−4.05** (P1 gives −4.07). This keeps v1's frame; it is no longer exactly the LWL midpoint (that is now ≈ 0.00 by coincidence: −3.33 … +3.32). Pulpit/anchor roller to +4.25.

### Stations (z)

| Part | z range / position | Source | Confidence |
|---|---|---|---|
| Swim platform (teak, one main level at 0.30) | −4.05 … −3.33 | P1 (§2). v1's two levels 0.22 / 0.40 are not confirmed; the measured range 0.22–0.39 may span both. | middel |
| Centre step box (moulded, on the platform): top 0.73 WL, i.e. 0.43 above the platform | x 0, against the transom | P1. It also exists on the outboard Mazury boats, so it is a boarding step up to the dip in the transom coaming (the aft boarding route, `am780b-kuip-bank-blauw.jpg`), not an engine box. Width/depth: keep v1 0.70 W × 0.40 D (**aanname**, not re-measured). Keep the lid node `motorkist-deksel` (storage). | middel (height), laag (plan) |
| Transom | **−3.33** | P1 | middel |
| Cockpit: horseshoe/U bench round a pedestal table | −3.30 … −1.45 | v1 layout, aft end moved with the transom | middel |
| U-bench (seat 0.42 above sole = 1.27 WL, depth 0.45, bolster top 1.43) | −3.25 … −2.30 | seat height standard 0.42 (**aanname**), bolster P1 | laag / middel |
| Cockpit table (round/oval ~0.80 × 0.60, pedestal, foldable) | v3: **round Ø 0.56 on one pedestal, centre z −2.47**, top 1.50 (z −2.85 would put the pedestal in the aft bench; at −2.47 it clears the bench edge −2.78 and the helm seats) | v1; `am780-kuip-naar-voor-stoelen.jpg` (small table on a single pedestal) | laag |
| Helm seat (starboard, raised pedestal bucket, white), cushion top 1.30 | x −0.55, z −1.85 | P1 height; position v1 | laag |
| Step to the coaming / side deck (v3) | moulded step **top 1.06**, starboard, in front of the end of the side bench beside the helm seat: x −1.07 … −0.86, z −2.30 … −2.10. Bench 1.27 → step −0.21 → coaming rim 1.18 +0.12 → along the rim to the side deck (no jump). From the cockpit sole the step is reached from the strip beside the helm seat (+0.21). | **aanname** (no photo shows a step; it replaces an undocumented 0.33 step) | laag |
| Co-pilot seat (port), cushion top 1.30 | **x ≈ +0.78**, z −1.85 | moved outboard: the companionway is *between* the two seats (`am780-kuip-naar-voor-stoelen.jpg`, `am780-kuip-achter-boven.jpg`, `am780-stuur-binnenkant-kuip.jpg`). Inner edge must clear the companionway opening (x ≤ +0.49), seat width 0.45 (**aanname**) → centre ≥ +0.72. | laag |
| Helm console (starboard): wheel Ø0.36, dash, throttle on its right; console top 1.77 | x −0.55, z −1.45 | P1/P2 | middel |
| Companionway: framed doorway in the console bulkhead, just **port of the centreline**, sliding roof hatch above | opening centre **x ≈ +0.20**, sill at z **−1.45** | interior report (photos): "between the seats, just port of the centreline, beside the bathroom bulkhead"; x measured only as an ordering, so the number is derived from the 0.58 opening placed against the bathroom bulkhead | laag (x), middel (z) |
| Windscreen (curved glass, stainless top frame), top 2.20 | −1.45 (aft top edge) … +0.20 (base) | P1/P2 | middel |
| Cabin roof / coachroof with grab rails along both edges | −0.75 … +2.60 | v1 | middel |
| Window band (both sides), y 1.20 → 1.53/1.66, swept aft end | **−0.64 … +2.64** | P1 | middel |
| Foredeck (sun mattresses ~1.6 × 0.6 on roof/foredeck), deck 1.06 at the stem | +1.4 … +3.75 | v1 / P1 | middel |
| Overhead hatch (opening, smoked acrylic), roof forward, above the forward part of the dinette table | x −0.15, z +2.05, 0.50 × 0.50 | v1; position confirmed qualitatively by `am780-interieur-naar-voor-vkooi.jpg` | laag |
| Bow rail (pulpit), stainless, 0.57 above deck; runs aft along both sides | +1.2 … +4.0 | P1 | middel |
| Side decks: narrow (~0.22) moulded gangways from the cockpit (step up at the windscreen) to the foredeck, edge 1.12 | −1.45 … +2.6 | P1 | middel (height), laag (width) |

### Interior (under the deck)

All interior photos (owners' older photos, Mazury "Spocznij", BOROMA) show the same plan. Interior heights from i1/i2 at the published 1.90 headroom.

| Part | Value | Source | Confidence |
|---|---|---|---|
| **Cabin floor** (teak-and-holly sole, one level from ladder foot to the dinette) | **y −0.20** | roof 1.77 − 1.96 (headroom + roof) = −0.19; sole 0.85 − rise 1.05 = −0.20. Owners' older `interieur-salon.jpg` may show one step up between the forward seats (unconfirmed). | middel |
| **Companionway rise** (cabin floor → sill = cockpit sole) | **1.05** (1.05–1.09) | i1 255/458 × 1.90 = 1.06; i2 325/585 × 1.90 = 1.06; interior report horizon method 1.09 ±0.08 | hoog |
| Steps | **3 wooden treads + the sill = 4 equal risers of 0.2625**, no inside landing (the sill is the top step) | i1 tread tops y 476 / 413 / 351 / 291, foot 554; i2 | hoog |
| Ladder | width **0.40** outside of stringers (treads ≈0.40–0.43), steep (~70°) | i1 97 px at the foot (k 246), 88 px at the sill (k 217) | middel |
| Ladder run (sill → foot) | **≈0.40**, so the foot is at **z ≈ −1.05** | derived: rise 1.05 at ~70°; the photos give only the ordering (sill plane ≈13% farther than the ladder foot), the lens is unknown | laag |
| Companionway clear opening | **0.58 wide**; timber frame top ≈1.97 above the cabin floor = **0.88 above the sill** (fotometing 0.76–0.83); the sliding hatch `luik-kajuit` opens the roof above it | i1 frame x 538–663, y 100–293; i1 127×184 px; i2 opening height 255 px | middel |
| Cockpit sole + liner thickness under the sill | ≈0.18; underside ≈0.67 WL (0.87 above cabin floor; interior report 0.91) | i1 white liner bottom y≈329 | middel |
| **Bathroom** (WC, corner basin, shower, white moulded liner, opening oval hull port = the exterior oval port) | **starboard aft**, aft of the galley, extends aft under the helm console: z ≈ **−1.85 … −1.05** (laag), x from the starboard hull to **−0.092** (v3: the inner wall is in the plane of the companionway frame, so the 0.58 opening stays clear). v3 choice: **you can stand upright only in the forward part** (z −1.22 … −1.05, under the dashboard, which now rises from 1.36 at z −1.45 to 1.77 at z −1.15); free height there 1.77–1.87, under the door head 1.73. The WC sits aft under the cockpit sole (seated). Node `badkamer` moved to the standing part. (Option "raised helm platform" rejected: it would put the helm seat above the measured 1.30.) | i1, i2, BOROMA, `am780-badkamer-*.jpg`. Plan size not measurable (**aanname** from the door plane and the helm seat station). | middel (position), laag (size) |
| Bathroom door | **0.53 wide × 1.77 high** (1.71–1.79), threshold ≈0.03; in a transverse bulkhead, **faces forward**, in the same plane as the ladder foot (z ≈ −1.05). v3: **hinged on its inboard side** (next to the ladder): in i1 the knob is at x≈378 near the outboard edge of the door (x 360–490). Opens forward; the game file has it **open 90°** (it then stands against the starboard side of the ladder foot); an outboard hinge could only open ~34° before hitting the galley. | i1 432×127 px (1.78 × 0.52) / horizon method 128 × 428 px at 239 px/m (0.53 × 1.79); i2 527×167 px (1.71 × 0.54); BOROMA same proportions | hoog |
| **Galley**, starboard, forward of the bathroom bulkhead | z ≈ −1.05 … +0.4 (**aanname**: forward end where the curved wooden end-post meets the starboard V-seat); black worktop **0.83 above floor** (= 0.63 WL) with sink and 2-burner hob, drawers, front-loading fridge low at the aft end, TV on an arm above it | worktop height i1 corner y≈352; layout i1, `am780-interieur-naar-voor-vkooi.jpg`, `am780-interieur-salon-tafel-keuken.jpg` | middel (height), laag (length) |
| **Port settee** (= the single berth): one long straight seat from the dinette aft; padded backrest, lockers above; 12 V / radio panel on the aft bulkhead beside the aft-cabin entrance | v3: **z −0.50 … +1.95** (2.45 m). It stops 0.55 m short of the aft bulkhead so that the aft-cabin entrance (next row) is reachable from the cabin floor. i1 can also be read as the settee running to the bulkhead; v2 had that, and it contradicted the entrance row below, so v3 follows the entrance row. | i1, `am780-interieur-naar-voor-vkooi.jpg`, `am780-interieur-trap-en-achterkooi.jpg` | middel (layout), laag (z) |
| Walkway between galley/fridge and port settee (aft part) | **0.70** | i1 210 px at y 600 (k≈297) | middel |
| **U-dinette = V-berth**, forward: two seats follow the hull and join at the front under the forward lockers; pedestal table on the centreline; with the table lowered and an infill cushion it becomes one V double. 3 forward-facing windows in the cabin front. | z ≈ +1.3 … +3.30 (**aanname**, v1 forward end kept); seat/berth top ≈ **0.45 above floor = 0.25 WL** (V-berth top level with the settee top, `am780-interieur-naar-voor-vkooi.jpg` y414–420; seat height standard 0.42–0.45, **aanname**) | `am780-interieur-salon-tafel.jpg`, `am780-interieur-naar-voor-vkooi.jpg`, `am780b-interieur-salon-ramen.jpg`, `interieur-salon.jpg`; Jones snippet "2 V berths forward, infill converts to double; dinette to port" | middel (layout), laag (z, height) |
| **Aft cabin**: transverse double under the cockpit sole ("large transverse double to port", Jones; "3-person aft berth", interjacht/marigo; owners "voor 2 personen en afsluitbaar") | mattress top **0.35 above the cabin floor = 0.15 WL**, **≈0.52 clear** under the sole underside; platform starts right behind the ladder foot and continues under the sill; z ≈ **−2.6 … −1.05** (**aanname**: 1.5 m deep fore-aft, not measurable), across most of the beam | i1 mattress edge y≈465–480 at the ladder-foot plane; `am780-interieur-trap-en-achterkooi.jpg`, `am780b-interieur-achterkooi.jpg`; 230 V sockets on the platform front under the bottom tread | middel (heights), laag (plan) |
| Aft cabin entrance | from the cabin floor, **port of the ladder**, x ≈ +0.40 … +0.95 (laag), opening height = floor → sole underside = **0.87** (v3: built this way; the berth front is 0.35 high just behind the bulkhead, the 3 sliding leaves close the part above it). Closing panel: marigo "za rozsuwanymi drzwiami" (sliding doors), owners "afsluitbaar"; no photo shows it → model a **sliding panel** `deur-achterkajuit` (slides to port), open by default. | i1; marigo; owners | middel (height), laag (form) |
| Interior finish | timber-panelled aft bulkhead with a framed opening (not a white bulkhead); white liner ceiling; separate framed windows inside (3 forward plus several per side) | i1, `am780-interieur-naar-voor-vkooi.jpg` | middel |
| Oval hull ports | both sides, z −1.42, y 0.68, 0.31 × 0.20 (starboard one opens into the bathroom) | P1 | middel |

### Fittings and gameplay points

| Node | Position (x, y, z) | Note | Confidence |
|---|---|---|---|
| `stuur` | (−0.55, 1.55, −1.42) | centre of the helm wheel; the wheel is a separate child mesh `stuurwiel` so it can rotate | laag |
| `stoel-stuur` | (−0.55, **1.30**, −1.85) | sitting point (cushion top), faces +Z | laag |
| `stoel-bijrijder` (new) | (**+0.78**, 1.30, −1.85) | co-pilot sitting point | laag |
| `stuur-boven` | — | **none: the AM 780 has no flybridge.** Do not create it. | hoog |
| `instap-links` | v3: (**+1.04**, 1.18, −2.90) | port, on the coaming rim in the bolster opening. x 1.20 lies outside the hull at z −2.90 (round stern, beam 2.52 over the rubrails), so the node is on the middle of the rim | middel |
| `instap-rechts` | v3: (**−1.04**, 1.18, −2.90) | starboard, same (side of the owners' jetty) | middel |
| `instap-achter` | (0, **0.30**, −3.85) | swim platform | middel |
| `opstap-achter` (new) | (0, 0.73, −3.45) | top of the centre step box | middel |
| `opstap-spiegel` (v2, builder) | (0, 1.18, −3.29) | coaming rim in the centre bolster opening: step box 0.73 → rim +0.45, over the rubrail (0.06 m horizontal) | laag |
| `opstap-kuip` (v3) | (−0.96, 1.06, −2.20) | top of the step beside the helm seat (see Stations) | laag |
| `trap-boven` (new) | (+0.20, 0.85, −1.45) | companionway sill (top step) | middel / laag (x) |
| `trap-onder` (new) | (+0.20, −0.20, −1.05) | ladder foot on the cabin floor | laag |
| `badkamer` (new) | v3: (**−0.36**, −0.17, **−1.16**) | standing point inside the bathroom; −1.45 was under the cockpit sole (0.83 free) | laag |
| `kooi-achter` (new) | (+0.30, 0.15, −1.90) | lying point on the aft berth | laag |
| `kooi-voor` (new) | (0, 0.25, +2.6) | lying point on the V-berth (table lowered) | laag |
| `zit-salon` (new) | v3: (**+0.55**, 0.25, +0.5) | sitting point on the port settee (x 0.75 is under the lockers) | laag |
| `zwemtrap` | v3: (+0.60, 0.30, **−3.88**) (on the round platform edge at x 0.60) | fold-down ladder on the platform edge; ladder is its own node `zwemtrap-ladder`. Position uncertain (Mazury boats have it centreline or port). | laag |
| `motor` | (0, −0.45, −3.15) | propeller (inboard diesel, shaft under the hull aft; drive type unknown); moved forward with the transom | laag |
| `boegschroef`, `hekschroef` | (0, −0.20, +2.55), (0, −0.25, −3.00) | thrusters (owners: "two bow thrusters"). Bow thruster lies inside the forefoot. | laag |
| `anker-voor` | (0, **1.11**, +4.05) | anchor roller at the stem (deck 1.06 + roller) | laag |
| `bolder-voor` | (0, **1.08**, +3.45) | bow cleat on the foredeck | middel |
| `bolder-midden-links` / `-rechts` | v3: (±1.18, **1.12**, +0.40) | spring cleats on the gunwale: y 0.92 lies 4 cm inside the hull side, so cleat and node are on the deck edge (1.12), inside the rubrail | middel |
| `bolder-achter-links` / `-rechts` | v3: (**±0.72**, 1.20, −3.20) | stern quarter cleats on the coaming rim, along the rim; x 1.05 lies outside the round stern at z −3.20 | middel |
| `reddingsboei` | (0, **1.55**, +3.95) | orange life ring hung on the pulpit (mesh) | laag |
| fenders | 3 per side, navy, hung at z +1.5, −0.3, −2.4 | v3: group node `fenders` (extras `verborgen: 1`) with `fenders-stuurboord` and `fenders-bakboord`; hidden by default because P2 shows none on the jetty side | laag |

### Openable parts (separate nodes, pivot at the hinge)

- `luik-kajuit`: sliding companionway hatch in the aft roof, slides forward. Open by default in the game file. (The companionway is a framed doorway, not a 2-panel door: no doors are visible in any photo; v1's `deur-kajuit` may stay as an optional hidden washboard/door but must not narrow the 0.58 opening when open.)
- `deur-achterkajuit`: aft-cabin sliding panel (see above), slides to port.
- `deur-badkamer`: bathroom door, faces forward, hinged on its outboard (starboard) edge, opens forward into the cabin.
- `luik-voordek`: overhead hatch, hinged at its aft edge.
- `motorkist-deksel`: lid of the centre step box.
- `zwemtrap-ladder`: fold-out ladder.
- `bimini`: frame and canvas, pivot at the lower mounts.
- `antennemast`: folds aft.
- `tafel-kuip`: cockpit table, can be lowered.
- `tafel-salon` (new): dinette table, can be lowered to make the V double.
- `kuiptent` (new): optional cockpit enclosure, hidden by default.

## 4. Colours and materials (hex, owners' boat, 2021+ livery)

Colour samples from P2 were white-balanced against the white hull (raw hull #B6A591 under golden-hour light → #F1EEE4). P3 is the older livery and is shown for comparison only.

| Part | Colour | Material | Source / confidence |
|---|---|---|---|
| Topsides (rubrail **down to the boot line**), superstructure, cockpit mouldings | #F1EEE4 | gelcoat, roughness 0.35 | P2: white from the rubrail crease down to the jetty edge along the aft 2/3 of the hull, including round the oval port and the registration. hoog |
| Old navy lower-hull band (rubrail → WL) | **not on the owners' boat any more** | — | P3 (older photo, AC F39010) shows navy #0E1016 from the rubrail to a thin white boot stripe; P2 (2021+) shows it painted white. hoog |
| Bottom / antifouling below the boot line | near-black #1E2018 (P2 sample #18180D raw → white-balanced #202315; P3 old navy #0E1016) | matte, roughness 0.8 | middel (colour) |
| Boot line height | aft: WL + 0.05 (**aanname**, Paul's request "wit tot de waterlijn"; the jetty hides the aft WL in P2). Forward of z ≈ +1.7 the dark is visible above the jetty and its upper edge rises towards the stem: in P2 it lies 37–40 px (≈0.17 m projected) below the rubrail crease at x 1300–1600 (y 1012–1033 vs crease 990–1005) and reaches y≈988 at x 1720. The camera looks down on the flaring bow, so the true height is uncertain. | — | laag. Recommendation: a slight forward sweep (WL+0.05 aft → ~0.25 above WL at the forefoot) matches both Paul's request and P2. |
| Boot stripe | **none visible in P2**; the old livery (P3) had a thin white stripe at the WL (~2 px ≈0.04 m, too small to measure reliably) | — | laag. Do not model, or at most a 0.03 m #E6E2D6 stripe if the render looks too abrupt. |
| Rubrail | #D8D6CF | rubber/PVC | v1. middel |
| Window band (side windows) | outside: near-black **#0E0D0C** (P2 sample #0C0B09) with a **pink/mauve sheen** where the sky reflects: raw #2D1C1B (darker panes) to #796564 (forward pane), white-balanced **≈ #A294A9** | glass, opaque-looking from outside: roughness 0.05, metalness 0, strong specular; use a mauve-tinted reflection/sheen (KHR_materials_sheen or iridescence-free specular tint #A294A9) over the black base; inside a lighter transparent pane (transmission 0.6–0.7) | P2 crop x 900–1520, y 850–980. middel |
| Windscreen | clear, slightly smoked #9AA3A8 | transmission 0.9 | v1. middel |
| Stainless (rails, bimini frame, pulpit, cleats, ladder) | #C9CDD1 | metallic 1, roughness 0.2 | v1 |
| Bimini canvas (owners') | #ECE6D6 | fabric, roughness 0.9 | P2. middel |
| Cockpit cushions / bolster (owners') | #E4DED0 cream vinyl | roughness 0.5 (navy #1F2E5A with white piping = Mazury charter look, alt) | P2. middel |
| Helm seats | #F3F1EA white | vinyl | P2 |
| Teak (cockpit sole, swim platform, step-box lid) | #8A5A33 planks, caulk #E8E0C8 | wood texture (ambientCG/Poly Haven) | v1 |
| Cabin sole | teak-and-holly strips (dark teak, thin light holly lines) | wood texture | i1 / `am780-interieur-naar-voor-vkooi.jpg` |
| Interior joinery | #6B3A22 → lighter satin mahogany/teak in the photos | wood | v1 / interior photos |
| Galley worktop | black stone-look | roughness 0.3 | i1 |
| Interior upholstery | #C9B99A beige patterned fabric | fabric | interior photos |
| Interior ceiling / liner | white | gelcoat/vinyl | interior photos |
| Fenders | #22304A | rubber | v1 |
| Life ring | #E8502A with white bands | | P2 |
| Registration "AC F39010" on both sides aft, black lettering, height 0.12 | #111 | decal | P2 |
| Sun mattresses foredeck | #E4DED0 | | v1 |

Use real tiling textures from Poly Haven or ambientCG (teak planks, gelcoat noise, canvas). Do not use plain flat colours.

## 5. Reference photos (`tools/vakantieboot/foto/`, see `index.md` for the source URLs)

| View | Files |
|---|---|
| Starboard side (owners' boat) | `eigen-zijkant-stuurboord-steiger.jpg` (best, 1992×1494, 2021+ livery), `eigen-zijkant-stuurboord-varend.jpg` (older navy livery) |
| Port side, profile and scale | `ref-mazury-am_780.jpg` (2048×1368), `am780-zijkant-bakboord-huif.jpg`, `am780-zijkant-huif.jpg`. **`am780-zijkant-bakboord-varend-groot.jpg` is a mirrored copy of `ref-mazury-am_780.jpg`** ("Spocznij" and "PL 15795" are mirrored), not an independent view (`index.md` is wrong about this). |
| Hull below the WL | `am780b-zijkant-bakboord-trailer-romp.jpg` |
| Stern, platform, ladder, step box | `ref-mazury-am_780_houseboat.jpg` (person for scale), `am780b-achter-zwemplatform-motorkist.jpg`, `am780-achter-zwemplatform-trap.jpg`, `am780-achter-schuin-steiger.jpg`, `am780b-achter-bimini.jpg`, `am780b-kuip-bank-blauw.jpg` (coaming dip, aft boarding route) |
| Bow | `am780b-voor-schuin.jpg` (angled only) |
| Top / deck plan | `ref-mazury-AM_780_schemat.jpg` (builder's 3D render, angled; no true top view exists) |
| Cockpit + helm | `am780-kuip-achter-boven.jpg`, `kuip-tafel.jpg`, `am780-kuip-naar-voor-stoelen.jpg`, `am780-kuip-naar-voor-2.jpg`, `am780b-kuip-bank-blauw.jpg`, `stuur-buiten.jpg`, `am780-stuur-dashboard.jpg`, `am780-stuur-binnenkant-kuip.jpg`, `am780b-stuur-stoel.jpg`, `ref-mazury-am_780_czarter_jachtow_motorowych-768x507.jpg`, `ref-mazury-am_780_fotel_sternika-768x507.jpg` |
| Saloon / galley | `interieur-salon.jpg`, `interieur-keuken.jpg`, `am780-interieur-salon-tafel.jpg`, `am780-interieur-salon-tafel-keuken.jpg`, `am780b-interieur-salon-ramen.jpg`, `am780b-interieur-keuken-trap-deur.jpg` (i2), `interieur-spoelbak.gif`, `interieur-salon-klein.gif` |
| Cabins / steps | `am780-interieur-naar-voor-vkooi.jpg`, `interieur-overzicht-naar-achter.jpg`, `am780-interieur-naar-achter-keuken-trap.jpg` (i1), `am780-interieur-trap-en-achterkooi.jpg`, `am780b-interieur-achterkooi.jpg` |
| Bathroom | `am780-badkamer-toilet.jpg`, `am780-badkamer-2.jpg` |
| Not the AM 780 (ignore) | `ref-830_gizycko-1024x682.jpg`, `ref-delphia_830_kokpit-1024x683.jpg`, `ref-nautica-01.webp`, `ref-nautika_830_plan.jpg`, `ref-nautika_830_schemat.jpg` |

Missing: a drawing with dimensions, a true top view, a straight-on bow view, the owners' boat from the bow/stern/inside, a photo of the aft-cabin closure, and close-ups of the cleats and anchor. Use the stated estimates. Interior plan lengths (galley, dinette, aft berth) could still be measured from the teak-and-holly sole strips if a standard strip pitch is confirmed for this boat.

## 6. Build approach: from scratch in Blender (Python script, one Blender instance)

- No AM 780 model exists anywhere searched (Sketchfab API, Poly Haven, Kenney, Quaternius).
- The scripted build `tools/vakantieboot/vakantieboot.py` stays the method; v2 changes are listed in "Wijzigingen t.o.v. v1".

Method:
1. Loft the hull from about 8 cross-sections along a sheer line and keel line traced from P1 (static WL y≈1112, 185 px/m), moderate-V displacement hull, fine entry. Transom at z −3.33.
2. Mirror in X.
3. Superstructure as a separate mesh.
4. Cockpit inset with the U-bench, sole at 0.85.
5. Stainless from curves bevelled to Ø0.025 (rails) and Ø0.03 (bimini).
6. Interior as textured joinery (real layout, §3), all under node `binnen`.
7. Overlay check against P1 (ortho camera, background at 185 px/m, WL y 1112) and P2 (225 px/m).

## 7. Game requirements

- Units: meters. Apply scale and rotation before export.
- Waterline at **y = 0**, hull below. **Bow points +Z.** Frame as in §3.
- Export with the Blender glTF exporter (+Y up) to `tools/vakantieboot/vakantieboot-ruw.glb`, then from the gltf-transform node_modules dir `<map met gltf-transform>`:
  `npx gltf-transform optimize ruw.glb assets/boten/vakantieboot.glb --compress meshopt --texture-compress webp --texture-size 1024 --simplify false --join false --flatten false --instance false`
- `optimize` drops empty nodes. Re-add them afterwards with a copy of `tools/zwembad/punten.mjs` (do not edit the original), passing all empty node names from §3 (including the new ones: `stoel-bijrijder opstap-achter trap-boven trap-onder badkamer kooi-achter kooi-voor zit-salon`).
- Budget: **≤ 60k triangles total, ≤ 3 MB** file. Suggested split: hull + superstructure 12k, cockpit 10k, stainless 8k, interior 15k, bimini 4k, rest 5k.
- Empty nodes named exactly as in §3; no `stuur-boven`, no `kikker`.
- Helper meshes (`loopvlak`, `romp-botsing`, `water-masker`) use the magenta material `onzichtbaar`; the testbank hides them, the game hides them by name.
- **`romp-botsing`:** simple closed hull collision mesh (≤ 300 triangles) for outside collisions only; it must not be used to block walking on deck or inside (the walkable area is defined by `loopvlak`).
- **`water-masker`:** depth-only mesh at y = 0 covering the cockpit, platform openings **and the whole interior footprint** — the cabin floor (−0.20), the bathroom and the aft cabin are below the waterline, so without it the water plane shows inside the cabin.
- **`loopvlak`** and **`binnen`**: see "Beloopbaar".
- Quality check (CLAUDE.md): render side, stern, 3/4, top and interior views next to the reference photos and check them at phone size before delivering.

## 8. Open questions / uncertainty

- Whether the 7.80 m includes the swim platform (taken as yes; otherwise all P1 heights +10%).
- Cockpit sole 0.85 ±0.08 (routes agree, but the helm-seat route gives 0.71–0.80).
- Interior plan lengths (galley, dinette/V-berth, aft cabin depth, bathroom size) and the companionway x position are **aannames**; only heights and widths were measured.
- Aft-cabin closure form (sliding panel assumed; marigo says sliding doors).
- Boot-line height forward (jetty hides the WL in P2).
- Engine 30 hp (owners) or 40 hp (Click&Boat snippet); shaft or sterndrive unknown; prop depth possibly 0.85.
- Swim ladder position; whether the "two bow thrusters" are a bow plus a stern thruster.
- Possible single step up in the cabin floor between the forward seats (owners' older photo only).

## 9. Personages (game characters, measured)

Measured on `assets/mensen/{paul,bob,dave,wim}.glb` with @gltf-transform/core: skinned vertices transformed by joint world matrix × inverse bind matrix (bind pose = T-pose). The game uses these four at scale 1 (`src/mensen.js:80`); `cartoon()` (head ×1.12) exists in `src/mensen.js:341` but is not called anywhere, so no extra head scale.

| Measure | Paul | Bob | Dave | Wim | Source |
|---|---|---|---|---|---|
| Standing height (top of hair / cap) | **1.81** | 1.78 | **1.83** (glb cap `Pet`; `src/mensen.js:319` may add a runtime cap on the head bone) | 1.78 | body `RegularMale` max y 1.779; hair meshes 1.809 (Paul), 1.754 (Wim), cap 1.834 (Dave) |
| Eye height | 1.65–1.68 | same | same | same | `Eyes` mesh y 1.652–1.682 |
| Shoulder width (outside of upper arms, arms down) | **≈0.53** | same | same | same | upper-arm joints ±0.192 (span 0.384) + upper-arm half-thickness 0.073 (vertical extent 1.368–1.515 at x 0.25) |
| Chest width (y 1.20–1.30) | 0.32 | 0.32 | 0.29 | 0.35 | torso vertices |
| Body depth front-back | 0.36 | 0.36 | 0.35 | **0.41** (belly) | body mesh z −0.168…+0.242 |
| Hip joint height | 0.92 | same | same | same | `DEF-hips` 0.917, `DEF-thigh` 0.932 |

**How characters walk and climb now (src):** the player's y is snapped every frame to the surface below: `loop.pos.y = W.opSteiger(x, z) ?? Math.max(W.hoogte(x, z), -0.2)` (`src/main.js:269`); walkability is a 2D yes/no test (`mag()`, `src/main.js:264`). There is **no step-height limit and no climb animation**; `loopvlak` is not read by `src/` yet (grep: no hits). Available clips in `bewegingen.glb`: `Walk_Loop`, `Jog_Fwd_Loop`, `Crouch_Idle_Loop`, `Sitting_Idle_Loop`, `LayToIdle`, `Jump_Loop` (no ladder/climb clip). The game's jetty deck is 0.42 above the water (`src/domein.js:245`, `DEK`).

## 10. Beloopbaar (walkability requirements)

### Clearances vs. character size

| Passage | Real size | Characters (1.78–1.83 tall, 0.53 shoulders, 0.36–0.41 deep) | Decision |
|---|---|---|---|
| Between the helm seats to the companionway | ≥ 0.58 (opening width) | fits | keep real; co-pilot seat outboard (x ≈ +0.78) |
| Companionway opening | 0.58 wide; frame top 0.88 above the sill, open roof above when `luik-kajuit` is open | width fits (0.05 spare per side); height only works with the hatch open, exactly as on the real boat (people go down facing the ladder with the hatch slid forward) | keep real size; `luik-kajuit` open by default; the hatch slot must run forward at least over the ladder run plus head depth (≥ 0.40 + 0.25 = **0.65** from the sill, **aanname**) so a 1.83 head never intersects the roof while descending the ramp |
| Ladder | 0.40 wide, 4 × 0.2625 rise | fits (hips 0.33–0.36 wide) | keep real |
| Saloon headroom | 1.90 (1.85–1.95) | 0.07–0.12 clear | keep real; characters stand upright |
| Bathroom door | 0.53 × 1.77 | width tight (shoulders 0.53); Dave/Paul clip 0.04–0.06 at the head | keep real size; not on the main route; characters may clip slightly (real people duck) |
| Aft cabin entrance | 0.87 high from the cabin floor | cannot walk in upright | keep real; treat as crawl/sit/lie only (`Crouch_Idle_Loop`, `LayToIdle`) at node `kooi-achter` |
| Walkway galley ↔ settee | 0.70 | fits | keep real |

Rule: **keep the boat at real scale everywhere**; do not enlarge openings for gameplay. Where a character is taller than a real opening (bathroom door, aft cabin), the character ducks, crouches or clips slightly; report this in the delivery notes.

### Maximum step rise

- Along any walking route, adjacent `loopvlak` faces may differ by at most **0.30** (game choice: passes the real 0.2625 ladder risers with margin; the game snaps y without a limit, so larger jumps look like teleports).
- Larger real rises are allowed only at the marked boarding nodes, where the game may play a short step/jump: jetty 0.42 → coaming 1.18 (`instap-rechts` / `instap-links`, +0.76), platform 0.30 → step box 0.73 (`opstap-achter`, +0.43), step box 0.73 → coaming rim 1.18 (`opstap-spiegel`, +0.45, over the rubrail: up to 0.06 m horizontal), cockpit bench 1.27 ↔ cockpit sole 0.85 (v3: **0.42, stepping off/onto the seat**; it was used in v2 without being listed), cabin floor → settee/V-berth top (+0.45), cabin floor → aft berth (+0.35, crawl).
- A named jump may bridge up to 0.06 m horizontally (the rubrail or the front of a seat/box); ordinary steps must be directly adjacent (no gap).
- v3 headroom classes used by `looptoets.mjs`: standing 1.83 (cockpit sole, ladder ramp, cabin floor, platform, step box), bathroom 1.70 (inside 1.77–1.87, door head 1.73: characters duck slightly, like at the door), aft-cabin entrance under the bulkhead 0.85 (crawl), seats 0.95, berths 0.50 (lie), outside on rim/bench/decks/roof 1.00 (duck under the bimini).
- Steep parts (companionway) are modelled as a ramp, not as vertical treads, so the snapped y is continuous.

### `loopvlak` (separate low-poly mesh, ~300–700 triangles, material `onzichtbaar`)

Must cover, with these heights (y WL):

1. **Jetty-side boarding (starboard)**: coaming/bench top strip at `instap-rechts`, 1.18–1.27, z −3.2 … −2.4; same on port.
2. **Swim platform** 0.30 (z −4.05 … −3.33, full width) and the **step-box top** 0.73; the **transom coaming dip** (height not measured; read it from `am780b-kuip-bank-blauw.jpg` at build time and keep each rise ≤ 0.30 or mark it as an `opstap`).
3. **Cockpit sole** 0.85 (z −3.30 … −1.45 between the benches), **bench seats** 1.27, the space **between the helm seats** to the sill.
4. **Side decks** 1.12 (z −1.45 … +2.6) and the step up from the cockpit at the windscreen; **foredeck** (1.06 at the stem) and **cabin roof** (1.77 aft → 1.90 crown).
5. **Companionway**: one ramp 0.40 wide from the sill (x +0.20, y 0.85, z −1.45) to the ladder foot (y −0.20, z −1.05).
6. **Salon / cabin floor** −0.20 from the ladder foot to the dinette, including the 0.70 walkway, and the floor between the V seats.
7. **Bathroom floor** −0.17 (threshold +0.03) behind the forward-facing door.
8. **V-berth / dinette top** 0.25 and **aft berth** mattress 0.15 (sit/lie surfaces, reached only via their nodes).

Faces must stay inside the hull and joinery (no walking through the galley, settee or bulkheads): the 2D outline of `loopvlak` is the walkable area.

### `binnen` (interior group node)

- One empty parent node named **`binnen`** containing every interior-only mesh: cabin liner and ceiling, aft bulkhead panelling, galley, settee, dinette/V-berth and table (`tafel-salon`), bathroom with `deur-badkamer`, aft cabin with `deur-achterkajuit`, interior window panes, ladder treads, cabin sole, lights.
- Hiding `binnen` must leave the exterior closed and correct: hull, superstructure, dark window glass, cockpit, helm, companionway frame and `luik-kajuit` stay outside `binnen`.
- `loopvlak`, `romp-botsing` and `water-masker` stay outside `binnen` (single meshes, the game hides them by name).

## Wijzigingen t.o.v. v1

| Item | v1 | v2 | Change | Basis |
|---|---|---|---|---|
| P1 scale | 174 px/m (at 2000 px display) | 185 px/m (at 2048 px original) | different endpoints; ≈ +4% after resolution correction | fotometing |
| P1 waterline (overlay) | y 1126 | y 1112 | −14 px | trim + retouch, P3/P4 cross-check |
| Hull length without platform | 7.28 | 7.09 | −0.19 | P1 |
| Swim platform depth | 0.52 | 0.70 | +0.18 | P1, P3 |
| Transom z | −3.53 | −3.33 | +0.20 | P1 |
| LWL | 6.85 | ≈6.65 | −0.20 | derived |
| Platform top | 0.22 (+ inner step 0.40) | 0.30, one level | +0.08 | P1, P3 |
| "Engine box" | 0.70 × 0.45 × 0.55 H engine box | moulded step box, top 0.43 above platform (0.73 WL) | −0.12 high; renamed in meaning (node name kept) | P1; same box on outboard boats |
| Freeboard at rubrail midships | 0.95 | 0.90 | −0.05 | P1, P3, P4 |
| Freeboard at rubrail stern | — | 0.88 | new | P1 |
| Freeboard at stem (deck) | 1.25 | 1.06 | −0.19 | P1 |
| Side-deck edge | — | 1.12 | new | P1 |
| Cockpit sole | 0.85 | 0.85 | 0 (now cross-checked) | interior + exterior |
| Coaming / bench top | 1.40–1.45 (one value) | coaming 1.18, bolster 1.43 | split; coaming −0.22…−0.27 | P1 |
| Cabin roof | 1.90 | crown 1.90, side edge 1.85, aft 1.77 | 0 / −0.05 / −0.13 (new detail) | P1, P2 |
| Windscreen glass top | 2.10 | 2.20 | +0.10 | P2 |
| Window band | y 1.25–1.65, z −0.75 … +2.60 | y 1.20–1.53/1.66, z −0.64 … +2.64 | bottom −0.05; top −0.12 aft / +0.01 fwd; z +0.11 aft, +0.04 fwd | P1, P2 |
| Oval hull port | z −1.55, y 0.78, 0.30 × 0.15 | z −1.42, y 0.68, 0.31 × 0.20 | +0.13 z, −0.10 y, +0.01 × +0.05 | P1 |
| Bow pulpit height | 0.60 | 0.57 | −0.03 | P1 |
| Bimini top | 2.75 | 2.80 (2.75–2.85) | +0.05 | P2 |
| Antenna mast top | 2.95 | 2.75 | −0.20 | P2 |
| Helm sitting point (`stoel-stuur` y) | 1.45 | 1.30 | −0.15 | P1 |
| Co-pilot seat x | +0.55 | ≈ +0.78 | +0.23 outboard | companionway between the seats |
| Cabin floor | −0.05 | −0.20 | −0.15 | i1, i2, roof route |
| Companionway | x +0.45, 3 steps over ≈0.90, z −1.45 … −0.70, inside landing, 2-panel door | x ≈ +0.20, 4 risers × 0.2625 = 1.05, sill z −1.45, foot ≈ −1.05, no landing, framed doorway 0.58 wide, ladder 0.40 wide (model had 0.56) | rise +0.15; run 0.75 → 0.40; x −0.25; ladder −0.16 wide | i1, i2 |
| Bathroom | z −1.20 … +0.20 (forward of the steps), door facing the companionway | starboard aft, z ≈ −1.85 … −1.05, under the helm; door 0.53 × 1.77 facing forward in the ladder-foot plane | moved ≈0.9 aft; door turned 90° | i1, i2, BOROMA |
| Saloon / V-berth | separate V-berth z +1.70 … +3.30 (top 0.45 WL) + saloon with port dinette | U-dinette = V-berth forward (top 0.25 WL), long port settee to the aft bulkhead, galley starboard aft of the V seat | V top −0.20; layout changed | interior photos, Jones snippet |
| Galley worktop | — | 0.83 above floor (0.63 WL) | new | i1 |
| Aft cabin | fore-aft double, z −3.30 … −1.20, top 0.20 WL, hinged door on centreline at z −1.20 (0.49 × 0.76) | transverse double, top 0.15 WL (0.52 clear), entrance port of the ladder 0.87 high, sliding panel | top −0.05; door moved to port and becomes sliding | i1, Jones, marigo |
| Hull colour | navy band rubrail → WL, cream boot band, grey bottom | white topsides to the boot line (WL+0.05 aft, slight forward sweep), near-black bottom, no boot stripe | livery changed (2021 refit) | P2 vs P3 |
| Window tint | #15181D, slight magenta | #0E0D0C with mauve-pink sheen ≈ #A294A9 | stronger, pinker sheen | P2 |
| Cockpit enclosure | "no canvas enclosure" | optional hidden node `kuiptent` | new | owners' page |
| Tanks note | 48 / 90 / 20 l | inboard listings 100/100 or 140/140; charter outboard 48/90/20 | source clarified | listings |
| Weight | — | 2400 / 2800 kg (conflict) | new | charternavigator / czarter-mazury.com |
| Node heights | `instap-links/-rechts` 1.00, `instap-achter`/`zwemtrap` 0.22, `bolder-voor` 1.27, `anker-voor` 1.30, `bolder-midden` 1.00, `bolder-achter` 1.05 @ z −3.40, `reddingsboei` 1.70, `motor` z −3.35, `hekschroef` z −3.20 | 1.18, 0.30, 1.08, 1.11, 0.92, 1.20 @ z −3.20, 1.55, z −3.15, z −3.00 | +0.18, +0.08, −0.19, −0.19, −0.08, +0.15 / +0.20 z, −0.15, +0.20 z, +0.20 z | follow the measured surfaces |
| New nodes | — | `binnen`, `stoel-bijrijder`, `opstap-achter`, `trap-boven`, `trap-onder`, `badkamer`, `kooi-achter`, `kooi-voor`, `zit-salon`, `tafel-salon`, `kuiptent` | new | walkability |
| Unchanged | LOA 7.80, beam 2.52, draft 0.65, headroom 1.90, transom width 2.30, cockpit sole 0.85 | — | 0 | |

## Wijzigingen ronde 1 (v3, 2026-11-29)

Reviewer findings on v2 and what v3 does. Measurements and sources are in the rows above; "aanname" means no source.

| Item | v2 | v3 | Basis |
|---|---|---|---|
| Beam | 2.52 hull skin, 2.59 over the rubrails | 2.52 over the rubrails (hull skin 2.452) | interjacht "Szerokość całkowita 2,52" |
| Stern in plan | flat transom 2.30, 5 cm corners | round U over the aft 0.58 m; platform and step box follow it | houseboat photo, see §2 |
| Deck at the stem | 1.095 (camber on top of 1.06) | 1.06 (camber fades out to the stem) | P1 |
| Coaming rim | 1.21 | 1.18 | P1 y893 |
| Cockpit bench | 0.45 deep, deeper at the stern corners | inner edge a superellipse, 0.45 deep at the centre and sides | spec §3 |
| Bolster | sides + stern, gap only at the centre | stern U from z −3.15 round to x ±0.33; openings: centre (aft boarding) and each side z −3.15 … −2.30 (`instap-*`). **Deviation:** P2 shows the side bolster running to z ≈ −2.27 | reviewer; P2 |
| Cockpit table | 0.80 × 0.60 at z −2.72, top over the aft bench | round Ø 0.56 at z −2.47 | photos |
| Helm seats | boxy armchairs | white bucket shell with side wings, cream cushions, round pedestal | photos, spec "raised pedestal bucket" |
| Windscreen side | glass down to the coaming, thick black frame | glass on a white wing (bottom 1.42 at its aft end), concave sweep to the coaming at z −1.60, thin stainless top rail, narrow black base seal | P2 (sweep measured to ≈ −1.78; −1.60 so it clears the co-pilot seat) |
| Companionway frame | wooden posts | flush 4 cm timber trim on the console back face | photos |
| Dashboard | 1.36 → 1.77 over z −1.45 … −1.05 | 1.36 → 1.77 over z −1.45 … −1.15 (bathroom headroom) | aanname |
| Bathroom | inner wall x −0.05; node under the cockpit sole | inner wall x −0.092; standing part z −1.22 … −1.05; door hinged inboard, open 90° | i1 |
| Aft cabin | entered over the settee end (0.42 high opening) | entered from the floor (0.87 high); settee z −0.50 … +1.95 | spec §3 entrance row |
| Side decks | only via an undocumented 0.42 jump | step 1.06 beside the helm seat; bench → step → rim → side deck without a jump | aanname |
| Front windows inside | narrow slit | 3 openings in the liner (centre ±0.34, sides 0.42–0.80) behind the same band; 2 mullions at ±0.38 outside | spec §3, `am780-interieur-naar-voor-vkooi.jpg` |
| TV | flat on the bathroom bulkhead | on an arm from the starboard hull side above the galley end, turned 45° to the salon | i1 |
| Fridge | hidden behind the galley front | grey door 1.5 cm proud of the front, black grille, handle | i1 |
| Window tint | #0E0D0C + mauve sheen | aft #1F1719, forward part (z > 1.28) #3B282A (P2 raw #2D1C1B white-balanced), sheen #A294A9 | P2 |
| Interior colours | white | beige lining #CFC3B0, grey-beige cushions with a wavy line pattern, off-white ceiling #E6E1D4 | i1 |
| Fenders | always shown | group `fenders`, hidden by default | P2 |
| Cleats | mid cleats 9 cm outboard of their nodes; stern cleats outside the round stern | on the deck edge / coaming rim, node = mesh | — |

## Wijzigingen ronde 2 (v4, 2026-11-29)

Review round 2 (walkability and look). Every new number has its source in this table or in the code comment next to it.

| Item | v3 | v4 | Source / reason |
|---|---|---|---|
| Galley front (`X_KOMB`) | x −0.40 (walkway 0.70) | **x −0.60** (walkway at the aft end 0.90) | i1: the front edge of the worktop is a line parallel to the hull axis, (85,520)–(355,420) towards the vanishing point; in the door plane (240 px/m) it ends at x 355 px, the outboard edge of the bathroom door, 0.81 m from the ladder centre. The fridge stands beside the door, not in front of it. With −0.40 the outboard 0.22 of the 0.53 door lay 0.10 behind the fridge (entry only 0.31 wide). The spec's 0.70 (i1 y600) is kept as the deviation. Sink and hob moved with the front (centre x −0.86). The starboard V-seat keeps its front at −0.40. |
| Bathroom door default | open 90° forward, leaf in the walkway | **closed** (`deur-badkamer` rotation 0, the game opens it, local y up to 90° forward) | Inward opening is impossible: the dashboard underside is lower than the door top aft of z −1.28, and the cockpit liner at 0.67 aft of −1.45. The walk test treats the door leaf as openable. |
| Cockpit table | Ø0.56 at (0, −2.47) | **Ø0.56 at (+0.06, −2.64)**; the top overhangs the aft bench by 0.14 (0.23 above the cushion), the pedestal stays in front of the bench (−2.78) | aanname: the gap at thigh height (table top 0.65 above the sole) to the helm seat was 0.25 at starboard; now ≥ 0.36 on both sides |
| Helm-seat footprint in `loopvlak` | block 0.60 × 0.75 | half-ellipse of the shell incl. the 11° reclined back + 0.03 | geometry |
| Cockpit sole beside/behind the helm seats outside the bench-front line | walkable (0.18–0.25 wide) | not walkable; the step `opstap-kuip` is reached from the bench (1.27 → 1.06) | width check |
| `instap-links` / `instap-rechts` | (±1.04, 1.18, −2.90) | **(±1.09, 1.18, −2.40)**, forward end of the bolster opening | shortest crossing of the side bench under the canvas; the aft bimini arch is beside, not above, the rim there |
| Settee (`zitbank`) in `loopvlak` | the whole length (route to the V-berth ran 1.5 m over the cushions) | only a seat patch round `zit-salon` (z 0.30–0.70) and the dinette seats beside the table (z 1.35–1.95), reached from the end of the cabin floor with one named jump +0.45 | review |
| Dashboard panel | 4 mm *below* the console surface (normal pointed into the console) | 15 mm above it, raised instrument pod (side cheeks + visor) | review; `stuur-buiten.jpg` |
| Throttle | left of (inboard of) the wheel, x −0.16 | **right of the wheel**, against the starboard console side (x ≈ −0.87), lever forward | `stuur-buiten.jpg` |
| Interior windows | the lining boolean left the band empty (big holes) | per window a lining tile closing the band, a white raised frame 3 cm wide / 13 mm high with rounded corners (r 0.055/0.085) and a reveal to the glass; inner glass tinted #A294A9, alpha 0.42 | `interieur-salon.jpg`, i1; spec 4 tint |
| Bow paint | dark only up to WL+0.25 at the forefoot | dark up to **0.17 below the rubrail crease** from z +1.70 forward, 0.05 below at the stem; blend from WL+0.05 between z +1.10 and +1.70 (**aanname**, hidden by the jetty in P2) | P2 x 1300–1600 (z +1.70…+3.03) and x 1720 |
| Cockpit bench | flat seat slab + bolster | padded backrest from the seat (1.27) up into the bolster (top 1.43 stays, P1), piping along the seat front and the top of the back | `am780-kuip-naar-voor-stoelen.jpg`; height bound by the measured bolster |
| Helm seats | smooth shell + cushions | darker lower shell, seat cushion with front roll and raised side bolsters, back cushion in three panels, piping/seams front and back (piping colour #A79D88 **aanname**) | photos; owners' seats white (P2) |
| Interior parts against the hull | rompkast/schot 0.5–1 cm from the inner skin | 2.5 cm (cabinets) / 6 cm (bulkheads) | thin lines in far renders; see note |
| TV | (−0.60, 1.40, −0.80) | (−0.78, 1.40, −0.70) | follows the galley front; out of the shoulder space of the bathroom door |

Note on the thin vertical lines through the hull (review round 2): dense sampling of the bulkhead faces finds no point outside the hull, a telephoto render from the same camera shows no line, and the same far view without antialiasing shows no line. The lines are a SwiftShader multisample artefact on edge-on interior panels, not geometry. They should not appear on a normal GPU.

Known limit (not fixable in the model): every route from the jetty or the swim platform into the cockpit crosses a bench (1.27) under the bimini canvas (≈2.70), so a standing 1.81 m character reaches above the canvas for 1–2 steps (looptoets 'rechtop' warning). The real boat needs ducking there; the game needs a crouch walk or a folded bimini while boarding.
