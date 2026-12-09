// node E:/games/slot.cjs brug -- node tools/brug/kijk.cjs <uitmap> [pc|tel] [naam,naam...]   (TERREIN=<meetmap>/terrein.json uit terrein.py)
// Controlebeelden van de brug (9-12) vanaf de standpunten van de foto's (Commons 1 en 4, Panoramax 182/184/186 op het wegdek),
// een bovenaanzicht met het noorden boven (naast de IGN-luchtfoto ortho19.jpg, zelfde midden en breedte), Paul op het trottoir voor de schaal,
// en dam + brug samen op hun echte plek. Eén Chrome, rustig (R22), daarna dicht; geen server nodig (serveer()).
// Standpunten in model-assen van de brug (maten.py: +X noord langs de brug, +Z oost, y 0 = benedenpeil). Schrijft <naam>.png en meet.json.
const { lanceer, serveer } = require("../omgeving.cjs"); const path = require("path"), fs = require("fs");
const [uit, versie = "pc", alleen = ""] = process.argv.slice(2); fs.mkdirSync(uit, { recursive: true });
const TERREIN = process.env.TERREIN && fs.existsSync(process.env.TERREIN) ? fs.readFileSync(process.env.TERREIN, "utf8") : null;
// Sony DSC-HX200V (EXIF): foto 1 f 5,76 mm = 32 mm kleinbeeld → verticaal 45,7°; foto 4 f 9,39 mm = 53 mm → 28,8°. Panoramax: ± 66° breed, verticaal ± 32° (ronde 2 op de bogen gepast; camera ± 1,4 m boven de weg).
const ST = {
  "c1": [800, 600, { oog: [82, 10.6, -32], doel: [-10, 13, 6], fov: 45.7 }],
  "c4": [800, 600, { oog: [-104, 5.5, -26], doel: [-55, 13, -2], fov: 28.8 }],
  "p182": [800, 358, { oog: [-19.2, 13.3, -1.7], doel: [-60, 13.6, -1.7], fov: 32 }],
  "p184": [800, 358, { oog: [9.9, 13.4, -1.7], doel: [-30, 14.4, -1.7], fov: 32 }],
  "p186": [800, 358, { oog: [34.3, 13.2, -1.7], doel: [-5, 14.6, -1.7], fov: 32 }],
  "boven-ortho19": [800, 800, { boven: true, doel: [-1310.29, -1591.66], breed: 273.1 }],
  "schaal-paul": [800, 600, { oog: [-6, 13.8, -1.5], doel: [0.6, 13.2, -3.7], fov: 50 }, "&mens=paul@0.6,12.15,-3.7,1.5708"],
  "schuin": [900, 500, { oog: [-70, 35, 110], doel: [0, 12, 0], fov: 45 }],
  "dam-en-brug": [900, 700, { boven: true, doel: [-1140, -1330], breed: 700 }, "&dam=1"],
  "dam-en-brug-schuin": [900, 500, { oog: [-160, 90, 60], doel: [300, 10, 400], fov: 50 }, "&dam=1"],
};
(async () => { const b = await lanceer(); try {
  const res = {};
  for (const [naam, [w, h, st, extra = ""]] of Object.entries(ST)) {
    if (alleen && !alleen.split(",").includes(naam)) continue;
    const p = await b.newPage({ viewport: { width: w, height: h } }); await serveer(p);
    if (TERREIN) await p.addInitScript(`window.TERREIN = ${TERREIN};`);
    p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("FOUT console", m.text()); });
    await p.goto(`http://spel.test/tools/brug/kijk.html?${versie === "tel" ? "tel=1" : ""}${extra}`); await p.waitForFunction(() => window.KLAAR, null, { timeout: 180000 });
    res[naam] = { ...(await p.evaluate((st) => window.beeld(st), st)), bestanden: JSON.parse(await p.evaluate(() => window.KLAAR)).bestanden };
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const f = path.join(uit, `${naam}.png`); await p.screenshot({ path: f }); console.log(f, JSON.stringify({ calls: res[naam].calls, driehoeken: res[naam].driehoeken })); await p.close();
  }
  fs.writeFileSync(path.join(uit, "meet.json"), JSON.stringify(res, null, 1)); console.log(JSON.stringify(Object.values(res)[0]?.bestanden));
} finally { await b.close(); } })();
