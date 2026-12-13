// node tools/draaien.cjs — de telefoon draaien (hotfix 13-12, Bob: liggend vulde het spel maar de linkerhelft van het scherm).
// Staand starten, dan liggend en weer staand; ook als de browser GEEN resize-gebeurtenis geeft (zoals iOS soms doet: die worden hier
// weggevangen). Controle: het canvas en de tekenmaat beslaan het hele venster, de camera heeft de goede verhouding.
const { lanceer, serveer } = require("./omgeving.cjs");
(async () => { const b = await lanceer(); let fout = 0; const moet = (ok, t) => { console.log((ok ? "ok   " : "FOUT ") + t); if (!ok) fout++; };
  for (const zonder of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
    if (zonder) await p.addInitScript(() => { const ae = window.addEventListener; window.addEventListener = function (t, ...r) { if (t === "resize" || t === "orientationchange") return; return ae.call(this, t, ...r); }; if (window.visualViewport) window.visualViewport.addEventListener = () => {}; });
    await serveer(p); p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
    await p.goto("http://spel.test/?snel"); await p.waitForSelector("#menu:not([hidden])", { timeout: 900000 });
    await p.evaluate(() => document.querySelector("[data-missie=vrij]").click());
    const maat = () => p.evaluate(() => new Promise((ok) => { window.__spel.spel.teken?.(); requestAnimationFrame(() => requestAnimationFrame(() => { const s = window.__spel, c = s.renderer.domElement, r = c.getBoundingClientRect(), v = new s.THREE.Vector2(); s.renderer.getSize(v);
      ok({ iw: innerWidth, ih: innerHeight, cw: Math.round(r.width), ch: Math.round(r.height), rw: v.x, rh: v.y, asp: +s.camera.aspect.toFixed(3) }); })); }));
    for (const [w, h] of [[932, 430], [430, 932]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(600); const m = await maat();
      moet(m.cw === m.iw && m.ch === m.ih && m.rw === m.iw && m.rh === m.ih && Math.abs(m.asp - m.iw / m.ih) < 0.01, `${zonder ? "zonder resize-gebeurtenis, " : ""}${w > h ? "liggend" : "staand"}: beeld ${m.cw}×${m.ch}, tekenmaat ${m.rw}×${m.rh}, venster ${m.iw}×${m.ih}, camera ${m.asp}`); }
    await ctx.close(); }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
