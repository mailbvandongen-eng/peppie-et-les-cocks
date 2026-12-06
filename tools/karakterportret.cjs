// node tools/karakterportret.cjs [naam ...] — maakt assets/karakter/<naam>.png: het plaatje van het 3D-karakter zelf (kop en schouders,
// doorzichtige achtergrond, voor iedereen dezelfde camerahoek en hetzelfde licht) voor het startscherm (Kies karakter) en de sprekende kop.
// Zonder namen: alle karakters uit src/karakters.js. Pagina: tools/karakter.html.
const fs = require("fs"), path = require("path"); const { lanceer, serveer } = require("./omgeving.cjs");
const ROOT = path.resolve(__dirname, "..");
const alle = [...fs.readFileSync(path.join(ROOT, "src/karakters.js"), "utf8").matchAll(/naam: "([a-z]+)"/g)].map((m) => m[1]);
const namen = process.argv.slice(2).length ? process.argv.slice(2) : alle;
(async () => { const b = await lanceer();
  for (const wie of namen) { const p = await b.newPage({ viewport: { width: 512, height: 512 } }); await serveer(p, { basis: "http://m.test" });
    p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text()); });
    await p.goto(`http://m.test/tools/karakter.html?wie=${wie}`); await p.waitForFunction(() => window.KLAAR, null, { timeout: 600000 });
    const uit = path.join(ROOT, "assets/karakter", `${wie}.png`); const data = await p.evaluate(() => document.querySelector("canvas").toDataURL("image/png")); fs.writeFileSync(uit, Buffer.from(data.split(",")[1], "base64")); console.log(uit, await p.evaluate(() => window.KLAAR)); await p.close(); }
  await b.close(); })();
