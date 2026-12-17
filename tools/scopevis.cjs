// node tools/scopevis.cjs [dag12|nacht16|beide] [--sec 55] — de livescope met echt zwemmende meervallen (tools/scopevis.html) opnemen, ping voor ping,
// en daarna met tools/scopevis.py naast Bobs opnames leggen (ref/livescope-echt.mp4 en ref/livescope-meerval-aanbeet.mp4):
// grootte van de echo's, kleuren, korrel van het water, snelheden, vorm (kop–staart), plus beeldstroken en filmpjes naast elkaar.
// Uitvoer: <tmp>/lot/scopevis/<scène>/ (beelden, meta.json) en <tmp>/lot/scopevis/vergelijk-<scène>.json, strook-*.jpg, naast-*.mp4.
// Regressie: geen sprongen (een meerval schuift per ping < 0,12 m) en snelheden binnen het gemeten bereik (zie de uitvoer van scopevis.py).
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const arg = process.argv.slice(2), sc = arg.find((a) => !a.startsWith("--") && !/^\d/.test(a)) ?? "beide", sec = +(arg[arg.indexOf("--sec") + 1] || 0) || null;
const UIT = uitmap("scopevis");
(async () => { const b = await lanceer(); let fout = 0;
  for (const s of sc === "beide" ? ["dag12", "nacht16"] : [sc]) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await serveer(p); const fouten = []; p.on("pageerror", (e) => fouten.push(e.message)); p.on("console", (m) => { if (m.type() === "error") fouten.push(m.text()); });
    await p.goto(`http://spel.test/tools/scopevis.html?sc=${s}`); await p.waitForFunction(() => window.KLAAR, null, { timeout: 120000 });
    const map = path.join(UIT, s); fs.rmSync(map, { recursive: true, force: true }); fs.mkdirSync(map, { recursive: true }); const N = (sec ?? (s === "dag12" ? 55 : 70)) * 10, meta = [];
    for (let i = 0; i < N; i++) { const w = await p.evaluate(() => window.stap()); meta.push(w);
      const d = await p.evaluate(() => document.getElementById("c").toDataURL("image/jpeg", 0.93)); fs.writeFileSync(path.join(map, `f${String(i + 1).padStart(4, "0")}.jpg`), Buffer.from(d.split(",")[1], "base64"));
      if (i % 100 === 0) console.log(`  ${s}: ${i}/${N}`); }
    const kaart = await p.evaluate(() => window.kaart()); fs.writeFileSync(path.join(map, "meta.json"), JSON.stringify({ kaart, fps: 10, pings: meta }));
    // sprongen: per ping per meerval (ware positie in het water; in het beeld schuift alles ook als de boot draait)
    let maxSprong = 0; for (let i = 1; i < meta.length; i++) for (const f of meta[i].vissen) { const o = meta[i - 1].vissen.find((g) => g.id === f.id); if (o) maxSprong = Math.max(maxSprong, Math.hypot(f.x - o.x, f.z - o.z, f.d - o.d)); }
    console.log(`  ${s}: grootste sprong per ping ${maxSprong.toFixed(3)} m`); if (maxSprong > 0.12) { console.log("  FOUT: een meerval springt"); fout++; }
    if (fouten.length) { console.log("  FOUT in de pagina:", fouten.slice(0, 3).join(" | ")); fout++; }
    await p.close(); }
  await b.close();
  if (!arg.includes("--zonder-vergelijk")) try { execFileSync("python3", [path.join(__dirname, "scopevis.py"), UIT, ...(sc === "beide" ? ["dag12", "nacht16"] : [sc])], { stdio: "inherit" }); } catch { fout++; }
  console.log(fout ? `${fout} FOUT(EN)` : "alles goed"); process.exit(fout ? 1 : 0); })();
