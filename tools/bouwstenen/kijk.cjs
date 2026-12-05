// node tools/bouwstenen/kijk.cjs <pad vanaf de spelmap> <uitmap> [standpunten] [zet]
// Gedeelde controlebeelden van een klein voorwerp (5-12, proces "Zuinig werken" punt 3): vaste standpunten (schuin, voor, opzij, boven,
// achter, onder) op een vloer met een raster van 1 cm, met schaduw. standpunten: komma-lijst, standaard "schuin,voor,opzij,boven".
// Een standpunt "schuin@punt*4" kijkt 4x zo dichtbij naar de knoop "punt" (5-12).
// zet: knopen verzetten vóór het beeld, bv. "deksel:rx=-1.9" (deksel open) of "ei-3:zicht=0"; ";" tussen meerdere.
// Eén Chrome (playwright, rustig: tools/omgeving.cjs), klein venster, daarna dicht (R22). Geen server nodig (de bestanden komen via serveer()).
const { lanceer, serveer } = require("../omgeving.cjs"); const path = require("path"), fs = require("fs");
const [pad, uit, st = "schuin,voor,opzij,boven", zet = ""] = process.argv.slice(2); fs.mkdirSync(uit, { recursive: true });
(async () => { const b = await lanceer(); try {
  const p = await b.newPage({ viewport: { width: 640, height: 640 } }); await serveer(p); p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("FOUT console", m.text()); });
  await p.goto(`http://spel.test/tools/bouwstenen/kijk.html?m=${encodeURIComponent(pad)}&zet=${encodeURIComponent(zet)}`); await p.waitForFunction(() => window.KLAAR, null, { timeout: 120000 });
  console.log(path.basename(pad), await p.evaluate(() => window.KLAAR));
  const naam = pad.split(",").map((x) => { const [a, n] = x.split("*"); return path.basename(a, ".glb") + (n ? "x" + n : ""); }).join("+") + (zet ? "-" + zet.replace(/[^a-z0-9]+/gi, "_") : "");
  for (const s of st.split(",")) { await p.evaluate((s) => window.beeld(s), s); const f = path.join(uit, `${naam}-${s.replace(/[@*]/g, "-")}.png`); await p.screenshot({ path: f }); console.log(f); }
} finally { await b.close(); } })();
