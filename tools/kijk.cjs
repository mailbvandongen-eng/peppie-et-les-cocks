// node tools/kijk.cjs [naam...] — beelden van het landgoed vanuit vaste standpunten (domein-assen: x west, z naar de rivier), in <tmp>/lot/kijk.
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const UIT = uitmap("kijk");
// [naam, oog (x, y, z), doel (x, y, z)] — y boven de grond/water
const STANDPUNTEN = [
  ["water-huis", [8, 1.2, 48], [8, 3, 0]],
  ["steiger-midden-open", [-5.5, 4.2, -9], [-0.5, 0.3, 3]],   // (Bob 5-12) zoals ref/middelste-steiger-open.jpg
  ["boven", [2, 70, 14], [2, 0, 13.9]],
  ["luchtfoto", [4, 95, 22], [4, 0, -8]],
  ["duiventil-voor", [1.8, 1.6, -0.6], [1.6, 1.0, -4.0]],
  ["duiventil-achter", [1.0, 2.2, -4.0], [2.2, 1.2, -0.5]],
  ["duiventil-deur", [1.7, 1.7, 4.5], [1.7, 1.2, -2.3]],
  ["duiventil-buiten", [3.4, 5.0, 12.5], [3.2, 2.2, -1.0]],     // (Bob 5-12) zoals ref/duiventil-voorkant.jpg: de voordeur naast de toren, het raam met luiken
  ["duiventil-binnenkomen", [4.7, 1.6, -0.45], [4.0, 1.0, -4.3]],   // net binnen: rechts de lamp en het bankje, links de tv, voor je de trap en de glazen deur
  ["duiventil-kamer", [5.6, 1.6, -3.9], [0.5, 1.1, -1.0]],          // vanaf de glazen deur de kamer in (zoals de video duiventil-kamer)
  ["duiventil-trap", [0.6, 1.55, -0.7], [4.4, 1.2, -4.2]],          // vanuit de toren: de trap, de doorgang, de glazen deur
  ["duiventil-gang", [6.4, 1.6, -4.85], [2.4, 1.0, -5.7]],          // het gangetje: de ramen, de deur naar buiten met de boei, de inham
  ["perceel", [0, 150, -22], [0, 0, -22.1]],
  ["drone4", [3, 48, 58], [3, 0, -4]],
  ["parkeer", [18, 9, 14], [22, 0, -12]],
  ["stapstenen", [-6, 6, 12], [0, 0, 4]],
  ["stapstenen", [-6, 6, 12], [0, 0, 4]],
  ["drone5", [24, 34, 44], [-6, 0, -6]],
  ["drone3", [6, 42, 40], [6, 0, -40]],
  ["boomdichtbij", [-4, 1.7, 9], [2.5, 4, 17.5]],
  ["gazon", [-6, 1.7, 9], [-30, 3, 2]],
  ["oprit", [16, 7, -8], [-2, 0, -27]],
  ["achterkant", [9, 1.7, -17], [6, 2.2, -6]],
  ["linker-steiger-water", [16, 1.0, 30], [16, 1.5, 16]],
  ["middel-steiger-kant", [-1, 2.6, 10], [-1, 0.5, 22]],
  ["rechter-steiger-water", [-21, 1.2, 33], [-21, 1.2, 20]],
  ["zwembad", [12, 1.7, 17], [11, 2, -2]],
  ["zwembad2", [7.5, 1.6, 13.5], [2, 2.5, -1]],
  ["kippen", [4, 1.4, 12], [2, 0.3, 6]],
  ["boot", [19, 1.6, 22], [16, 0.3, 19]],
  ["autos", [8, 2.2, -13], [2, 0.6, -19]],
  ["struiken", [-4, 2.2, 31], [-4, 0.8, 18]],
  ["cocks", [-2.2, 1.6, 17.6], [-2.4, 1.2, 22]],
  ["wim", [-4.4, 1.3, 15.2], [-6.2, 0.9, 16]],
  ["vis", [-1, 2.2, 42], [-1, -3, 50]],
  ["overkant", [-1, 2.5, 120], [-1, 0, 160]],
  ["bellyboten", [17.5, 1.3, 27.5], [20.5, 0.2, 24.3]],
  ["bellyboten2", [24, 1.8, 22.6], [20.5, 0.1, 24.3]],
];
(async () => {
  const kies = process.argv.slice(2);
  const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 1200, height: 675 } });
  await serveer(p);
  p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("C", m.text().slice(0, 400)); });
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(() => { document.querySelector("#menu").hidden = true; window.__spel.spel.modus = "kijk"; });
  for (const [naam, oog, doel] of STANDPUNTEN) { if (kies.length && !kies.includes(naam)) continue;
    await p.evaluate(([oog, doel]) => { const s = window.__spel, d = s.W.domein, V = (a) => { const w = d.wereld(a[0], 0, a[2]); w.y = Math.max(0, s.W.hoogte(w.x, w.z)) + a[1]; return w; };
      const o = V(oog), t = V(doel); s.camera.position.copy(o); s.camera.lookAt(t); s.zon.target.position.copy(t); s.zon.position.copy(t).add(new s.THREE.Vector3(40, 70, 25)); }, [oog, doel]);
    await p.waitForTimeout(1500); await p.screenshot({ path: `${UIT}/${naam}.png`, timeout: 300000 }); console.log(naam); }
  console.log(await p.evaluate(() => { const d = window.__spel.W.domein; return JSON.stringify({ oever: [16.5, -1.7, -21, 11].map((x) => +d.oeverZ(x).toFixed(1)), zwembad: d.zwembad }); }));
  await b.close();
})();
