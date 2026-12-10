// node E:/games/slot.cjs uexpress -- node tools/uexpress/kijk.cjs <uitmap> [pc|tel] [naam,naam...]
// Controlebeelden van de U Express (9-12): vanaf de standpunten van de Panoramax-foto's p21/p22 (RD 225, Pixel 6a: ± 66° breed, 32,6° hoog,
// camera 1,4 m boven de weg), voor, schuin, achter (laadkant), door de open deuren naar binnen, van binnen naar buiten, Paul bij de ingang
// voor de schaal, een bovenaanzicht (noorden boven, naast de IGN-luchtfoto), en dam + brug + winkel samen op hun echte plek (de camera zoekt
// zelf de afstand waarop alle drie in beeld zijn; meet.json zegt waar ze staan). Eén Chrome, rustig (R22), daarna dicht; geen server nodig.
// Standpunten: 'oog'/'doel' in wereld (spel x, y = m NGF − 30,60, spel z) of met model: true in model-assen van de winkel (maten.py).
const { lanceer, serveer } = require("../omgeving.cjs"); const path = require("path"), fs = require("fs");
const [uit, versie = "pc", alleen = ""] = process.argv.slice(2); fs.mkdirSync(uit, { recursive: true });
const ST = {
  "p21": [800, 360, { oog: [-869.37, 12.3, -2215.86], doel: [-907.1, 12.0, -2183.0], fov: 32.6 }],
  "p22": [800, 360, { oog: [-880.2, 12.3, -2209.67], doel: [-906.7, 12.0, -2167.3], fov: 32.6 }],
  "voor": [800, 500, { model: true, oog: [10, 1.6, 46], doel: [10, 3, 17], fov: 50 }],
  "schuin": [900, 500, { model: true, oog: [75, 32, 80], doel: [5, 0, 8], fov: 45 }],
  "achter": [800, 500, { model: true, oog: [-48, 7, 32], doel: [-15, 2, 4], fov: 50 }],
  "binnen-in": [800, 500, { model: true, oog: [20.3, 1.6, 27], doel: [16, 1.4, 0], fov: 60 }, "&open=1"],
  "binnen-uit": [800, 500, { model: true, oog: [12, 1.6, -2], doel: [16, 1.6, 22], fov: 70 }, "&land=0"],   // zonder maaiveld: dat tekende de kijker door de binnenvloer heen (zie kijk.html)
  "schaal-paul": [800, 500, { model: true, oog: [25.5, 1.7, 27], doel: [20.3, 1.3, 19.5], fov: 45 }, "&mens=paul@20.3,20.2,0"],
  "boven": [800, 600, { boven: true, doel: [-883.97, -2165.64], breed: 130 }],   // midden = model (20, 14); luchtfoto: ortho_spel.py met hetzelfde kader
  // ronde 4: standpunten van de referentiefoto's (E:/games/reserve/uexpress-castelmoron/gevel, alleen lokaal; geschat uit de foto's)
  "foto-bouw": [800, 600, { model: true, oog: [4, 1.6, 62], doel: [4, 3.2, 17], fov: 40 }, "&land=0"],          // bouwfoto recht van voren (2022)
  "foto-sv": [1024, 512, { model: true, oog: [14, 2.4, 52], doel: [2, 3, 17], fov: 31 }],                        // Street View vanaf de RD 225
  // ronde 6: tankstation en wasplaats (oostelijk van de winkel)
  "station-sv": [1024, 512, { model: true, oog: [14, 2.4, 52], doel: [-33, 2.6, 43], fov: 40 }],                 // Street View yaw 85 (zelfde standpunt)
  "station-schuin": [900, 560, { model: true, oog: [-8, 20, 68], doel: [-36, 0, 26], fov: 50 }],
  "station-pomp": [900, 560, { model: true, oog: [-24, 1.7, 35.5], doel: [-33, 1.4, 43], fov: 60 }],
  "station-was": [900, 560, { model: true, oog: [-36, 2.0, -5], doel: [-44, 1.4, 12], fov: 60 }],
  "wagenhok": [900, 560, { model: true, oog: [26.5, 1.8, 29.5], doel: [31.6, 1.0, 20.5], fov: 55 }],               // ronde 6b: winkelwagenhok
  "karren": [800, 500, { model: true, oog: [28.3, 1.4, 23.5], doel: [31.0, 0.7, 20.0], fov: 55 }],
  "foto-karren": [1024, 512, { model: true, oog: [14, 2.4, 52], doel: [24, 2.4, 17], fov: 55 }],                  // Street View yaw 160 (benadering)
  "station-boven": [800, 800, { boven: true, doel: [-833.07, -2191.9], breed: 70 }],
  "foto-laverie": [600, 800, { model: true, oog: [-8.2, 1.5, 26], doel: [-9.2, 3.6, 17.3], fov: 62 }],           // close-up laverie en pakketkluis
  "foto-bulletin": [1000, 420, { model: true, oog: [-27, 1.7, 42], doel: [6, 3.0, 17], fov: 26 }],              // gemeentebulletin vanaf de parking
  "binnen-foto": [600, 800, { model: true, oog: [3.8, 1.55, -13.9], doel: [2.5, 1.35, -11.2], fov: 66 }, "&land=0"],      // binnenfoto: kopstelling sterkedrank
  "binnen-ingang": [900, 500, { model: true, oog: [20.5, 1.7, 15.5], doel: [8, 1.0, -8], fov: 70 }, "&land=0"],      // net binnen, naar groente en gondels
  "binnen-vers": [900, 500, { model: true, oog: [10, 1.7, -7], doel: [10, 1.0, -17], fov: 75 }, "&land=0"],           // achtergang met de toonbanken
  "binnen-kassa": [900, 500, { model: true, oog: [16.3, 1.7, 10.8], doel: [5, 0.9, 15], fov: 70 }, "&land=0"],             // kassa's en uitbouw
  "binnen-schap": [900, 500, { model: true, oog: [6.7, 1.6, -3.6], doel: [8.2, 1.15, -5.6], fov: 60 }, "&land=0"],      // close-up stelling op ooghoogte
  "overzicht": [1000, 600, { past: true, fov: 45 }, "&alles=1"],
  "overzicht-boven": [900, 900, { boven: true, doel: [-1060, -1640], breed: 1300 }, "&alles=1"],
};
(async () => { const b = await lanceer(); try {
  const res = {};
  for (const [naam, [w, h, st, extra = ""]] of Object.entries(ST)) {
    if (alleen && !alleen.split(",").includes(naam)) continue;
    const p = await b.newPage({ viewport: { width: w, height: h } }); await serveer(p);
    p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("FOUT console", m.text()); });
    await p.goto(`http://spel.test/tools/uexpress/kijk.html?${versie === "tel" ? "tel=1" : ""}${extra}`); await p.waitForFunction(() => window.KLAAR, null, { timeout: 180000 });
    res[naam] = { ...(await p.evaluate((st) => window.beeld(st), st)), bestanden: JSON.parse(await p.evaluate(() => window.KLAAR)).bestanden };
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const f = path.join(uit, `${naam}.png`); await p.screenshot({ path: f }); console.log(f, JSON.stringify({ calls: res[naam].calls, driehoeken: res[naam].driehoeken, inbeeld: res[naam].inbeeld, onder: res[naam].onder })); await p.close();
  }
  fs.writeFileSync(path.join(uit, "meet.json"), JSON.stringify(res, null, 1)); console.log(JSON.stringify(Object.values(res)[0]?.bestanden));
} finally { await b.close(); } })();
