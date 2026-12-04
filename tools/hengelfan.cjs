// node tools/hengelfan.cjs — (Bob 5-12) jouw hengel door de draaiende plafondventilator: hij knapt (zoals die van Wim), het topje valt, werpen kan niet meer
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 800, height: 450 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-fan", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, W = s.W, B = W.binnen, out = {}; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; const c = B.fanPlek();
    // met de ventilator uit: niets
    B.F.aan = false; await s.start("kant", { hier: true }); s.loop.pos.set(c.x + 0.25, 0, c.z); s.loop.pos.y = W.vloer(s.loop.pos.x, s.loop.pos.z); for (let i = 0; i < 20; i++) s.lus("test"); out.uit = { gebroken: s.kant.gebroken, stukken: B.stukken.length };
    B.F.aan = true; const n0 = B.stukken.length; for (let i = 0; i < 20; i++) s.lus("test"); out.aan = { gebroken: s.kant.gebroken, stukken: B.stukken.length - n0, lengte: +s.peppie?.m ? 0 : 0 };
    out.werp = document.querySelector("#knopA")?.getAttribute("aria-label") ?? null;
    for (let i = 0; i < 60; i++) s.lus("test"); out.ligt = B.stukken.some((x) => x.ligt);
    await s.start("vrij", { hier: true }); await s.start("kant", { hier: true }); out.nieuw = !s.kant.gebroken;
    s.spel.geenBeeld = false; s.spel.vasteDt = null; return out; });
  console.log(JSON.stringify(r));
  moet(!r.uit.gebroken && r.uit.stukken === 0, "ventilator uit: je hengel blijft heel");
  moet(r.aan.gebroken && r.aan.stukken === 1, "ventilator aan: je hengel knapt en het topje vliegt weg");
  moet(r.werp !== "Werp", "met een geknapte hengel kun je niet werpen");
  moet(r.ligt, "het topje ligt op de vloer");
  moet(r.nieuw, "stop je en pak je een nieuwe hengel, dan is hij weer heel");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
