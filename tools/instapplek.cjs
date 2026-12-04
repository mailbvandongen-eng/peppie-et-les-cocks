// node tools/instapplek.cjs — (Bob 4-12, ref/instapplek.mp4) de instapplek naast de linker steiger: daar kun je in het water staan (± 80 cm),
// je loopt er vanaf het gras in, je bellyboat ligt er, je stapt er in, en bij het uitstappen sta je daar weer in het water.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 800, height: 450 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, W = s.W, u = W.huis.u, out = {}; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    s.spel.geenBeeld = true; s.spel.vasteDt = 0.05;   // tot het eind: niet tekenen (software-renderer)
    const wp = W.waadPlek(); out.waad = W.waad(wp.x, wp.z); out.diepte = +W.diepte(wp.x, wp.z).toFixed(2); out.vloer = +W.vloer(wp.x, wp.z).toFixed(2); out.water = W.oever(wp.x, wp.z) > 0;
    out.ernaastDiep = +W.diepte(wp.x + u.x * 4, wp.z + u.z * 4).toFixed(2);
    // vanaf het gras het water in lopen, recht naar de rivier
    s.loop.pos.set(wp.x - u.x * 3.2, 0, wp.z - u.z * 3.2); s.loop.pos.y = W.vloer(s.loop.pos.x, s.loop.pos.z); const yaw = Math.atan2(u.x, u.z); s.cam.sleep = 99; s.invoer.y = 1; let laagste = 9;
    for (let i = 0; i < 120; i++) { s.cam.yaw = yaw + Math.PI; s.lus("test"); laagste = Math.min(laagste, s.loop.pos.y); } s.invoer.y = 0; s.lus("test");
    out.laagste = +laagste.toFixed(2); out.inWater = W.oever(s.loop.pos.x, s.loop.pos.z) > 0; out.modus = s.spel.modus; out.instap = s.knoppen.instap ?? null;
    // instappen en weer uitstappen
    const eb = s.eigenBoot(); out.boot = eb ? W.waad(eb.b.position.x, eb.b.position.z) || Math.hypot(eb.b.position.x - wp.x, eb.b.position.z - wp.z) < 2.5 : false;
    await s.start("belly", { boot: eb }); for (let i = 0; i < 3; i++) s.lus("test"); s.uitstappen(); for (let i = 0; i < 3; i++) s.lus("test");
    out.na = { modus: s.spel.modus, waad: W.waad(s.loop.pos.x, s.loop.pos.z), y: +s.loop.pos.y.toFixed(2) };
    s.spel.geenBeeld = false; s.spel.vasteDt = null; return out; });
  console.log(JSON.stringify(r));
  moet(r.waad && r.water && r.diepte > 0.6 && r.diepte < 1.0 && r.vloer < -0.6, "de instapplek: water van ± 80 cm, met een bodem waar je op staat");
  moet(r.ernaastDiep > 2, "een paar meter verder is het gewoon diep");
  moet(r.inWater && r.laagste < -0.5 && r.modus === "vrij", "vanaf het gras loop je het water in en sta je erin");
  moet(r.boot && r.instap === "belly", "je bellyboat ligt er, je kunt instappen");
  moet(r.na.modus === "vrij" && r.na.waad && r.na.y < -0.5, "uitstappen bij de instapplek: je staat weer in het water");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
