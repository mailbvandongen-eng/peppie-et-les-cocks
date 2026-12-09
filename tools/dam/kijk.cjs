// node tools/dam/kijk.cjs <uitmap> [tel] [naam,naam...]   (via E:/games/slot.cjs: node E:/games/slot.cjs dam -- node tools/dam/kijk.cjs ...)
// Controlebeelden van de dam (9-12) vanuit dezelfde standpunten als de beste naslagfoto's (lijst: E:\games\reserve\dam-temple\fotos\lijst.md),
// een bovenaanzicht met het noorden boven (naast ortho19.jpg) en een beeld met Paul op het looppad voor de schaal. Model-assen: maten.py
// (+X oost langs de stuwas, +Z bovenstrooms, y 0 = stuwpeil). Eén Chrome, rustig (R22), daarna dicht; geen server nodig (serveer()).
// Schrijft per standpunt <naam>.png en meet.json (driehoeken, tekenopdrachten, texturen, knopen per bestand).
const { lanceer, serveer } = require("../omgeving.cjs"); const path = require("path"), fs = require("fs");
const [uit, versie = "pc", alleen = ""] = process.argv.slice(2); fs.mkdirSync(uit, { recursive: true });
const DELEN = (process.env.DAM_DELEN ?? "dam/dam.glb").split(",");   // ronde 4: één bestand; oude vier: DAM_DELEN=dam/stuw.glb,dam/centrale.glb,...
// naam: [breed, hoog, { oog, doel, fov } of { boven, doel, breed }, extra adres]
const ST = {
  "cargo-reddit-MG2208": [800, 600, { oog: [-55, 1.5, 62], doel: [-14, 8, 18], fov: 34 }],
  "zonderzorg-2014-buzet45": [800, 600, { oog: [45, -5.5, -175], doel: [36, -3.5, -75], fov: 62 }],
  "sudouest-2013-chantier-8740046": [800, 500, { oog: [-175, 85, -175], doel: [-35, -3, -5], fov: 30 }],
  "sudouest-2025-lotenimages-4292844-big": [800, 533, { oog: [-90, 115, 255], doel: [-5, 0, 5], fov: 36 }],
  "centerblog-a826490b": [800, 464, { oog: [-441, 60, -214], doel: [-40, 8, -10], fov: 8 }],
  "boven-ortho19": [800, 800, { boven: true, doel: [-18, 0, 30], breed: 272.6 }],
  "schaal-paul": [800, 600, { oog: [5.5, 6.0, 15], doel: [12.45, 5.2, 3], fov: 50 }, "&mens=paul@12.45,3.65,5.9,3.1416"],
  "open": [800, 500, { oog: [70, 12, -75], doel: [20, 0, 0], fov: 45 }, "&zet=schuif-2:y=10.98;sluisdeur:y=7.3;bovendeur:rx=1.5708;kraan:x=8"],
  "boven-stuw": [800, 500, { boven: true, doel: [0, 0, -15], breed: 130, noord: false }],   // pijlerneuzen benedenstrooms zichtbaar = het water-masker werkt
  "toren-dichtbij": [800, 600, { oog: [-44, 3.5, 32], doel: [-24.9, 12, 0], fov: 42 }],
  "sluis": [800, 500, { oog: [110, 14, -70], doel: [82, -3, -20], fov: 45 }],
  // ronde 4: standpunt van de cargo-foto teruggerekend uit de vier torens (torens 2-5; toren 1 en de centrale vallen links buiten beeld)
  "cargo-nauwkeurig": [800, 600, { oog: [-91.9, 3.9, 61.3], doel: [-41.8, 9.3, 28.8], fov: 21.4 }],
  "kraan-dichtbij": [800, 600, { oog: [-6, 9.5, 30], doel: [6.5, 7.5, 4], fov: 30 }],
  "hefdeur-open": [800, 600, { oog: [70, -6.5, -84], doel: [79, -3, -36], fov: 40 }, "&zet=sluisdeur:y=6.0"],
  "huisje": [800, 600, { oog: [118, 3, -18], doel: [94, 2.5, -23], fov: 45 }],
};
(async () => { const b = await lanceer(); try {
  const res = {};
  for (const [naam, [w, h, st, extra = ""]] of Object.entries(ST)) {
    if (alleen && !alleen.split(",").includes(naam)) continue;
    const p = await b.newPage({ viewport: { width: w, height: h } }); await serveer(p);
    p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("FOUT console", m.text()); });
    await p.goto(`http://spel.test/tools/dam/kijk.html?m=${DELEN.join(",")}${versie === "tel" ? "&tel=1" : ""}${extra}`); await p.waitForFunction(() => window.KLAAR, null, { timeout: 180000 });
    if (!res.bestanden) res.bestanden = JSON.parse(await p.evaluate(() => window.KLAAR)).bestanden;
    res[naam] = await p.evaluate((st) => window.beeld(st), st);
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const f = path.join(uit, `${naam}.png`); await p.screenshot({ path: f }); console.log(f, JSON.stringify(res[naam])); await p.close();
  }
  fs.writeFileSync(path.join(uit, "meet.json"), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res.bestanden));
} finally { await b.close(); } })();
