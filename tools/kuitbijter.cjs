// node tools/kuitbijter.cjs — de kuitbijter (Bob 3-12): kom je een gîte uit, dan rennen de vijf teckels op je af, één bijt je in je kuit (je springt op,
// "Auw!"), en ze rennen weer weg. Beeld (BEELD=1): <tmp>/lot/kuit-*.png
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap();
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  // binnen in gîte A, dan buiten op het terras-gras: de teckels komen
  const r = await p.evaluate(() => { const s = window.__spel, W = s.W, d = W.domein, K = W.kuit; K.__rust();
    const zet = (x, z, y) => { const q = d.wereld(x, y, z); s.loop.pos.set(q.x, W.vloer(q.x, q.z, q.y), q.z); };
    s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; zet(28.0, 1.0, d.giteA.yv + 0.3); for (let i = 0; i < 3; i++) s.lus("test");
    const binnen = d.binnen(s.loop.pos); zet(25.0, 6.5, 0.5); const fasen = []; let hop = 0, n = 0, dichtst = 99;
    for (let i = 0; i < 600; i++) { s.lus("test"); n++; if (fasen[fasen.length - 1] !== K.fase) fasen.push(K.fase); const y0 = W.vloer(s.loop.pos.x, s.loop.pos.z); hop = Math.max(hop, s.peppie.g.position.y - y0);
      if (K.fase === "komen") for (const t of W.teckels.lijst) dichtst = Math.min(dichtst, t.groep.position.distanceTo(s.loop.pos)); if (K.fase === "rust" && fasen.length > 2) break; }
    s.spel.geenBeeld = false; s.spel.vasteDt = null; return { binnen, fasen, gebeten: K.gebeten, hop: +hop.toFixed(2), dichtst: +dichtst.toFixed(2), n }; });
  console.log(JSON.stringify(r));
  moet(r.binnen, "eerst binnen in gîte A"); moet(r.fasen.includes("komen"), "buiten: de teckels komen op je af"); moet(r.gebeten && r.hop > 0.15, "één bijt je in je kuit; je springt op");
  moet(r.fasen[r.fasen.length - 1] === "rust" && r.fasen.includes("weg"), "daarna rennen ze weer weg");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
