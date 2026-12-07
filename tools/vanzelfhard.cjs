// node tools/vanzelfhard.cjs — issue #44 (Bob 2-12: "nieuwe dingen worden vanzelf hard"): alles wat in assets/catalogus.json botsing "blok" heeft en
// stil in de wereld staat, is hard (W.blokken), ook als de code die het neerzet er niet zelf om vroeg.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 800, height: 450 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, W = s.W, cat = await (await fetch("assets/catalogus.json")).json(), hard = new Set(cat.filter((a) => a.botsing?.soort === "blok").map((a) => a.bestand));
    const nieuw = [], mist = []; let alle = 0;
    s.scene.traverse((o) => { const pad = o.userData?.pad; if (!pad || !hard.has(pad)) return; let zicht = true, vast = true, gedekt = false; for (let q = o; q; q = q.parent) { if (!q.visible) zicht = false; if (q.isBone) vast = false; if (q.userData?.blok) gedekt = true; }
      o.traverse((c) => { if (c.userData?.blok) gedekt = true; }); if (!zicht || !vast) return; const m = new s.THREE.Box3().setFromObject(o).getSize(new s.THREE.Vector3()); if (m.y < 0.25 || m.x > 3.2 || m.z > 3.2 || m.y > 3.2) return;   /* zo groot of plat neemt W.blokNeem niet */ alle++; if (o.userData.blokUitCatalogus) nieuw.push(pad); if (!gedekt) mist.push(pad); });
    return { alle, nieuw: [...new Set(nieuw)], mist: [...new Set(mist)], blokken: W.blokken.length }; });
  console.log(JSON.stringify(r));
  moet(r.alle > 0, "er staan blok-assets in de wereld"); moet(r.mist.length === 0, "elk blok-asset dat stilstaat is hard" + (r.mist.length ? ": " + r.mist.join(", ") : ""));
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
