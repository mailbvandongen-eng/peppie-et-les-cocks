// node tools/wimtafel.cjs — (Bob 3-12: "Wim zit vast in de tafel") wie terugloopt naar zijn plek, gaat om de lange tafel heen, niet erdoorheen; en wie er
// toch in staat, komt eruit.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 800, height: 450 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const loop = (van, naar) => p.evaluate(([van, naar]) => { const s = window.__spel, W = s.W, w = s.C.wim, V = (x, z) => new s.THREE.Vector3(x, 0, z);
    W.tafel.updateMatrixWorld(true); const mid = W.tafel.getWorldPosition(V(0, 0)), q = W.tafel.getWorldQuaternion(new s.THREE.Quaternion()), as = new s.THREE.Vector3(1, 0, 0).applyQuaternion(q).setY(0).normalize(), dw = new s.THREE.Vector3(-as.z, 0, as.x);
    const P = ([a, d]) => mid.clone().addScaledVector(as, a).addScaledVector(dw, d); const a = P(van), e = P(naar); w.zit = false; w.vecht = w.volgt = null; w.g.position.set(a.x, W.vloer(a.x, a.z), a.z);
    let klaar = false; w.terugLoop = { p: e, r: 0.3, klaar: () => { klaar = true; } }; let erin = 0, n = 0; s.spel.vasteDt = 0.05; s.spel.geenBeeld = true;
    for (let i = 0; i < 400 && !klaar; i++) { s.lus("test"); n++; if (W.inTafel(w.g.position.x, w.g.position.z)) erin++; }
    s.spel.geenBeeld = false; s.spel.vasteDt = null; return { klaar, erin, n, af: +w.g.position.distanceTo(e).toFixed(2), nu: W.inTafel(w.g.position.x, w.g.position.z) }; }, [van, naar]);
  let r = await loop([0, 2.2], [0, -2.2]); console.log("overkant", JSON.stringify(r)); moet(r.klaar && r.erin === 0 && r.af < 0.6, "naar de overkant: om de tafel heen, nooit erin, en echt aangekomen");
  r = await loop([0, 0], [0, -2.5]); console.log("eruit", JSON.stringify(r)); moet(!r.nu, "wie in de tafel staat, komt eruit");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
