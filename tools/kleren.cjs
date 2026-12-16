// node tools/kleren.cjs [wie] — de kleren van dichtbij (tools/kleren.html), iPhone-formaat staand (390×520, ×2): voor, schuin, opzij, achter,
// bij dag en bij nacht, met en zonder kerstmuts, en in een paar bewegingen. Beelden in <tmp>/lot/kleren/<wie>-<beeld>.png.
// EXTRA='hoek=30&houding=lopen&t=0.3' voegt één beeld toe (naam "extra").
const fs = require("fs"); const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap("kleren");
const wie = process.argv[2] ?? "bob";
const BEELDEN = process.env.EXTRA ? [["extra", process.env.EXTRA]] : [
  ["voor", "hoek=0"], ["schuin", "hoek=35"], ["zij", "hoek=90"], ["achter", "hoek=180"], ["schuin-achter", "hoek=-135"],
  ["voor-nacht", "hoek=20&nacht=1"], ["achter-nacht", "hoek=200&nacht=1"], ["muts", "hoek=30&muts=1"], ["muts-achter", "hoek=160&muts=1"],
  ["lopen", "hoek=30&houding=lopen&t=0.3&ver=1.6&doelY=-0.2"], ["inwerpen", "hoek=60&houding=inwerpen&t=0.5&ver=1.6&doelY=-0.2"], ["zitten", "hoek=25&houding=zitten&t=0.4&ver=1.6&doelY=-0.2"],
  ["boven-achter", "hoek=180&hoog=0.5&ver=0.9"]];
(async () => { const b = await lanceer();
  for (const [naam, qs] of BEELDEN) { const p = await b.newPage({ viewport: { width: 780, height: 1040 } }); await serveer(p, { basis: "http://m.test" });
    p.on("pageerror", (e) => console.log("FOUT", e.message));
    await p.goto(`http://m.test/tools/kleren.html?wie=${wie}&${qs}`); await p.waitForFunction(() => window.KLAAR, null, { timeout: 600000 });
    const d = await p.evaluate(() => document.querySelector("canvas").toDataURL("image/png")); const f = `${UIT}/${wie}-${naam}.png`; fs.writeFileSync(f, Buffer.from(d.split(",")[1], "base64")); console.log(f); await p.close(); }
  await b.close(); })();
