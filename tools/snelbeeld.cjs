// node tools/snelbeeld.cjs <uitmap> [--map <spelmap>] [--pc] [--vlag "?x&y"] [--plek "naam:x,z,yaw;..."] — vaste schermbeelden voor een voor/na-vergelijking
// (snelheidsronde 13-12): de speler op vaste plekken (domein-assen, zoals tools/budget.json), dag en nacht, telefoonformaat (430 × 932) of pc.
// Vaste toeval en geen steigertalk (elke ronde dezelfde wereld). Tijdens het wachten wordt er leeg getekend (snel); de laatste beelden echt.
// Voor: --map /root/wt/wt-main (main), na: deze map. Vergelijk daarna met tools/snelverschil.cjs.
const fs = require("fs"), path = require("path");
const { lanceer, serveer, ROOT } = require("./omgeving.cjs");
const arg = process.argv.slice(2), waarde = (n) => { const i = arg.indexOf(n); return i >= 0 ? arg[i + 1] : null; };
const UIT = path.resolve(arg[0]); fs.mkdirSync(UIT, { recursive: true });
const MAP = waarde("--map") ?? ROOT, PC = arg.includes("--pc"), VLAG = waarde("--vlag") ?? "";
// plek: "naam:x,z,yaw" (domein-assen, yaw in graden), "naam:x,z,@tx,tz" (kijk naar het punt tx,tz) of "naam:@soort,d" (d meter van het eerste meubel van die soort, kijkend ernaar)
const PLEKKEN = (waarde("--plek") ?? "tuin:-3,6.5,270;steiger-links:16.5,21.7,0;zwembad:24,20,0;huis:0,-10,180;toren:36,10,90;west:-24,0,180").split(";").map((p) => { const [n, r] = p.split(":"); return { n, r }; });
const TIJDEN = (waarde("--tijd") ?? "dag,nacht").split(",");
(async () => { const b = await lanceer();
  const ctx = await b.newContext(PC ? { viewport: { width: 960, height: 540 } } : { viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.addInitScript(() => { const B = (window.__leeg = { aan: true });
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements"]) { const f = C?.prototype[k]; if (f) C.prototype[k] = function (...x) { if (!B.aan) return f.apply(this, x); }; }
    let z = 20261201; Math.random = () => { z = (z + 0x6d2b79f5) | 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    window.WebSocket = class { constructor() { throw new Error("geen verbinding"); } };
    // vastleggen: direct na een beeld van het spel het canvas uitlezen (in dezelfde taak is de tekening er nog; page.screenshot zou nog een beeld laten tekenen)
    const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((ts) => { f(ts); if (B.vang && window.__spel && f.name === "lus") { B.vang--; if (!B.vang) B.png = window.__spel.renderer.domElement.toDataURL("image/png"); } }); });
  await serveer(p, { map: MAP }); p.on("pageerror", (e) => console.log("FOUT", e.message.slice(0, 200)));
  await p.goto("http://spel.test/?kamer=beeld" + (VLAG ? "&" + VLAG.replace(/^\?/, "") : "")); await p.waitForSelector("#menu:not([hidden])", { timeout: 900000 });
  await p.evaluate(() => document.querySelector("[data-missie=vrij]").click());
  const beelden = (n) => p.evaluate((n) => new Promise((ok) => { const R = window.__spel.renderer; let i = 0; const f = () => (++i >= n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  await beelden(300);   // bundel klaar (2 s stil + 8 s voor de stijve dingen)
  for (const tijd of TIJDEN) {
    if (tijd === "nacht") { await p.evaluate(() => document.querySelector("#nachtKnop").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))); await beelden(120); }
    for (const pl of PLEKKEN) {
      await p.evaluate(({ r }) => { const s = window.__spel, W = s.W, d = W.domein, T = s.THREE; let w, doel = null, yaw = 0;
        if (r.startsWith("@")) { const [soort, af] = r.slice(1).split(","); const m = d.meubels.find((x) => x.soort === soort); doel = m.g.getWorldPosition(new T.Vector3()); const u = W.tuin.clone().sub(doel).setY(0).normalize(); w = doel.clone().addScaledVector(u, +af); }
        else { const q = r.split(","); w = d.wereld(+q[0], 0, +q[1]); if (q[2].startsWith("@")) doel = d.wereld(+q[2].slice(1), 0, +q[3]); else yaw = (+q[2] * Math.PI) / 180; }
        if (doel) yaw = Math.atan2(doel.x - w.x, doel.z - w.z);
        if (s.spel.modus !== "vrij") s.start("vrij", { hier: true }); s.loop.pos.set(w.x, W.vloer ? W.vloer(w.x, w.z) : W.hoogte(w.x, w.z), w.z); s.loop.v = 0; s.loop.yaw = yaw; s.cam.yaw = s.loop.yaw + Math.PI; }, pl);
      await beelden(60); await p.evaluate(() => { window.__leeg.aan = false; window.__leeg.png = null; window.__leeg.vang = 4; });
      await p.waitForFunction(() => !!window.__leeg.png, null, { timeout: 3600000, polling: 1000 });
      const png = await p.evaluate(() => { const u = window.__leeg.png; window.__leeg.png = null; window.__leeg.aan = true; return u; });
      fs.writeFileSync(path.join(UIT, `${pl.n}-${tijd}.png`), Buffer.from(png.split(",")[1], "base64"));
      console.log(pl.n, tijd); } }
  await b.close(); })();
