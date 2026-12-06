// node tools/ezel.cjs — (Bob 6-12) de ezel loopt niet door bomen en niet door jou heen. 5 minuten nep-tijd; elke stap: afstand tot de
// dichtstbijzijnde stam en tot de speler (die midden op zijn pad staat).
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-ezel", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(() => { const s = window.__spel, W = s.W, e = W.weide.ezel, out = { stam: 9, jou: 9, gelopen: 0 };
    const stammen = W.bomenLijst.filter((b) => b.soort !== "struik" && Math.hypot(b.x - e.g.position.x, b.z - e.g.position.z) < 90);
    let vorig = e.g.position.clone(), jij = null;
    for (let i = 0; i < 3000; i++) {
      if (i % 500 === 0) { const q = e.g.position, f = { x: Math.sin(e.g.rotation.y), z: Math.cos(e.g.rotation.y) }; jij = { x: q.x + f.x * 2.2, z: q.z + f.z * 2.2 }; }   // jij gaat steeds vlak voor hem staan
      W.weide.stap(0.1, jij);
      const q = e.g.position; out.gelopen += q.distanceTo(vorig); vorig = q.clone();
      for (const b of stammen) out.stam = Math.min(out.stam, Math.hypot(b.x - q.x, b.z - q.z));
      out.jou = Math.min(out.jou, Math.hypot(jij.x - q.x, jij.z - q.z)); }
    return out; });
  console.log(JSON.stringify(r));
  moet(r.gelopen > 20, `de ezel loopt nog rond (${r.gelopen.toFixed(0)} m in 5 min)`);
  moet(r.stam >= 0.5, `nooit door een stam (dichtst ${r.stam.toFixed(2)} m)`);
  moet(r.jou >= 0.9, `nooit door jou heen (dichtst ${r.jou.toFixed(2)} m)`);
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
