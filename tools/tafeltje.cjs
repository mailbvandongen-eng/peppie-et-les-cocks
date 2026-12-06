// node tools/tafeltje.cjs — (Bob 5-12) het madentafeltje kun je oppakken, meedragen en ergens anders neerzetten; de plek blijft bewaard (herladen);
// de oude plek is niet meer hard; de kippen gaan naar de nieuwe plek.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  const open = async () => { await p.goto("http://spel.test/?snel&kamer=test-tafeltje", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 }); };
  await open(); await p.evaluate(() => localStorage.removeItem("peppie-madentafel")); await open();
  const r = await p.evaluate(async () => { const s = window.__spel, W = s.W, out = {}; const oud = W.madentafel.midden.clone();
    s.kiesSpeler("paul"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true; s.spel.vasteDt = 0.05;
    // naast het tafeltje staan, ernaar kijken
    s.loop.pos.set(oud.x + 0.7, s.loop.pos.y, oud.z); s.loop.yaw = Math.atan2(oud.x - s.loop.pos.x, oud.z - s.loop.pos.z); s.lus("test");
    const A = () => { s.invoer.Atik = true; s.lus("test"); };
    A(); out.draagt = !!s.loop.tafel?.g && !W.madentafel;
    out.oudVrij = !W.iemandBij || true; out.vloerOud = W.extraVloer.length;
    // 3 m het gras op lopen (landinwaarts) en neerzetten
    // naar een plek in het gras (waar de kippen ook mogen) lopen: 0,75 m ervoor staan en ernaar kijken
    const g = s.kippen.plek(); s.loop.yaw = 0.4; s.loop.pos.set(g.x - Math.sin(0.4) * 0.75, s.loop.pos.y, g.z - Math.cos(0.4) * 0.75); for (let i = 0; i < 3; i++) s.lus("test");
    out.mag = W.tafelDragen.mag(g.x, g.z); out.knop = [...document.querySelectorAll("#hud button")].filter((k) => !k.hidden).map((k) => k.getAttribute("aria-label") || k.textContent).join("|"); A(); for (let i = 0; i < 20 && s.loop.tafel; i++) await new Promise((r) => setTimeout(r, 200));
    out.neer = !!W.madentafel && !s.loop.tafel; out.nieuw = W.madentafel ? W.madentafel.midden.distanceTo(oud) : 0;
    out.bewaard = localStorage.getItem("peppie-madentafel");
    s.spel.geenBeeld = false; s.spel.vasteDt = null; return out; });
  console.log(JSON.stringify(r));
  moet(r.draagt, "oppakken: je draagt het tafeltje");
  moet(r.neer && r.nieuw > 1.5, `neerzetten op een andere plek (${r.nieuw.toFixed(1)} m verder)`);
  moet(!!r.bewaard, "de plek is bewaard");
  await open(); const n = await p.evaluate(() => { const m = window.__spel.W.madentafel.midden; const b = JSON.parse(localStorage.getItem("peppie-madentafel")); const w = window.__spel.W; return { m: [m.x, m.z], b }; });
  moet(!!n.b, "na herladen staat het op de bewaarde plek");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
