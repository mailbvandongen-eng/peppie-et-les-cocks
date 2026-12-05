// node tools/visinhanden.cjs — (Bob 4-12) met een vis in je handen aan het zwembad: geen bommetje, alleen loslaten; loslaten = handen leeg en de vis
// zwemt in het bad; val je met een vis in het bad, dan zwemt hij weg (je komt er niet met de vis weer uit).
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-vis", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, W = s.W, Z = W.spullen.zwembad, out = {}; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; Z.leeg();
    // een plek op de rand: zoek rond het huis
    let rand = null; const c = W.huis.pos; for (let dx = -30; dx <= 30 && !rand; dx += 0.5) for (let dz = -30; dz <= 30; dz += 0.5) { const q = new s.THREE.Vector3(c.x + dx, 0, c.z + dz); if (W.zwem.bijRand(q) && !W.zwem.inBad(q, -0.3)) { rand = q; break; } }
    s.loop.pos.set(rand.x, W.vloer(rand.x, rand.z), rand.z);
    await Z.neem({ soort: "Meerval", lengte: 1.1 }); s.lus("test"); s.lus("test"); const n0 = Z.vissen.length;   /* het bad is gedeeld (steigertalk): tel het verschil, niet het totaal */
    const A = document.querySelector("#knopA"); out.knopA = A?.getAttribute("aria-label"); out.knopB = document.querySelector("#knopB")?.getAttribute("aria-label");
    s.invoer.Atik = true; s.lus("test"); await new Promise((r) => setTimeout(r, 1500)); s.lus("test");
    out.naLos = { inHand: !!Z.inHand, inBad: Z.vissen.length - n0, modus: s.spel.modus };
    // met een vis in het bad vallen
    await Z.neem({ soort: "Karper", lengte: 0.6 }); const r0 = W.zwem.bijRand(rand); const inw = rand.clone().addScaledVector(r0.naar, 1.2); s.loop.pos.set(inw.x, 0, inw.z); s.lus("test"); await new Promise((r) => setTimeout(r, 1500));
    out.naVal = { modus: s.spel.modus, inHand: !!Z.inHand, inBad: Z.vissen.length - n0 };
    s.spel.geenBeeld = false; s.spel.vasteDt = null; return out; });
  console.log(JSON.stringify(r));
  moet(r.knopA === "Loslaten" && r.knopB !== "Kopsprong", "met een vis aan de rand: de knop is Loslaten, geen bommetje of kopsprong");
  moet(!r.naLos.inHand && r.naLos.inBad === 1 && r.naLos.modus === "vrij", "loslaten: handen leeg, de vis zwemt in het bad, je staat nog op de rand");
  moet(r.naVal.modus === "zwem" && !r.naVal.inHand && r.naVal.inBad === 2, "met een vis het bad in gevallen: de vis zwemt weg, je handen zijn leeg");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
