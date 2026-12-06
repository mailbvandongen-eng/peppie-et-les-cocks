// node tools/stront.cjs — (Bob 5-12) Nicole met strontschep en poepzakje; bij het begin al hoopjes op het terrein; de teckels groter
// (geen kip-maat meer) en ze poepen vaker; opruimen werkt.  MOOI=1: schermafbeelding van Nicole met schep (log/stront-*.png).
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-stront", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, W = s.W, out = {};
    out.drollenBegin = W.drollen.length;
    const lengte = (t) => { const bx = new s.THREE.Box3(); t.o.traverse((x) => { if (x.isBone) bx.expandByPoint(x.getWorldPosition(new s.THREE.Vector3())); }); const m = bx.getSize(new s.THREE.Vector3()); return Math.max(m.x, m.z); };
    W.teckels.lijst.forEach((t) => t.groep.updateMatrixWorld(true)); out.teckel = Math.min(...W.teckels.lijst.map(lengte));
    s.kiesSpeler("nicole"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true; s.spel.vasteDt = 0.05;
    for (let i = 0; i < 4; i++) s.lus("test");
    const hR = s.peppie.m.object.getObjectByName("DEF-handR"), hL = s.peppie.m.object.getObjectByName("DEF-handL"), V3 = () => new s.THREE.Vector3();
    const x = W.stront?.van(s.peppie.m); out.schepBijHand = !!x?.schep.visible && x.schep.getWorldPosition(V3()).distanceTo(hR.getWorldPosition(V3())) < 0.4;
    out.zakBijHand = !!x?.zak.visible && x.zak.getWorldPosition(V3()).distanceTo(hL.getWorldPosition(V3())) < 0.15;
    // een hoopje vlak voor je: Opruimen
    const lp = s.loop.pos; W.teckels.drolOp(lp.x + 0.6, lp.z, 1); const voor = W.drollen.length; s.lus("test");
        s.invoer.Atik = true; s.lus("test"); for (let i = 0; i < 80; i++) s.lus("test"); out.opgeruimd = voor - W.drollen.length;
    // poepen: 3 minuten nep-tijd
    const n0 = W.drollen.length; for (let i = 0; i < 1200; i++) W.teckels.stap(0.15, null); out.nieuw = W.drollen.length - n0;
    s.spel.geenBeeld = false; s.spel.vasteDt = null; return out; });
  console.log(JSON.stringify(r));
  moet(r.drollenBegin >= 10, `bij het begin ${r.drollenBegin} hoopjes op het terrein`);
  moet(r.teckel >= 0.65, `teckels ± ${r.teckel.toFixed(2)} m (was 0,5-0,6, zo groot als een kip)`);
  moet(r.schepBijHand && r.zakBijHand, "Nicole: schep in de rechterhand, zakje aan de linkerhand");
  moet(r.opgeruimd >= 1, "een hoopje opruimen");
  moet(r.nieuw >= 3, `in 3 minuten ${r.nieuw} nieuwe hoopjes`);
  if (process.env.MOOI || process.env.BEELD) { await p.evaluate(() => { const s = window.__spel; s.spel.vasteDt = 0.05; const g = s.peppie.g, c = s.camera; for (let i = 0; i < 3; i++) s.lus("test"); }); await p.screenshot({ path: "/root/wt/log/stront-nicole.png" }); }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
