// node tools/talkkosten.cjs — (Bob 17-12, meting: in de steigertalk zakte het van 50 naar 26 fps) kost een beeld in de steigertalk niet veel meer
// dan vrij rondlopen? Telt per beeld de texturen die naar de videokaart gaan (texImage2D/texSubImage2D, bytes) en de rekentijd van de beeldlus,
// telkens 8 s vrij en 8 s steigertalk, leeg getekend. Zakt als de steigertalk per beeld meer uploads doet dan vrij (+10 %, +2) of meer dan
// 600 kB per beeld extra (het sonarscherm van de iPad: 6 à 15 keer per seconde), of als er per beeld meer dan 70 uploads zijn (de geraamtes).
const { lanceer, serveer } = require("./omgeving.cjs");
(async () => { const b = await lanceer(); let fout = 0; const moet = (ok, t) => { console.log((ok ? "ok   " : "FOUT ") + t); if (!ok) fout++; };
  const p = await b.newPage({ viewport: { width: 932, height: 430 }, isMobile: true, hasTouch: true });
  await p.addInitScript(() => { const G = (window.__gl = { bytes: 0, n: 0 }); for (const C of [window.WebGL2RenderingContext]) { for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements"]) if (C?.prototype[k]) C.prototype[k] = function () {};
      for (const k of ["texImage2D", "texSubImage2D"]) { const f = C.prototype[k]; C.prototype[k] = function (...a) { G.n++; const bron = a.find((x) => x && (x.width || x.byteLength)); G.bytes += bron?.byteLength ?? ((bron?.width ?? 0) * (bron?.height ?? 0) * 4); return f.apply(this, a); }; } }
    window.WebSocket = class { constructor() { throw new Error("x"); } }; });
  await serveer(p); p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?kamer=talkkosten", { timeout: 900000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1800000 });
  await p.evaluate(() => document.querySelector("[data-missie=vrij]").click()); await p.waitForTimeout(4000);
  const meet = () => p.evaluate(async () => { const s = window.__spel, G = window.__gl; G.bytes = 0; G.n = 0; let n = 0, ms = 0; const r = s.renderer.render.bind(s.renderer); let tr = 0;
    s.renderer.render = (...a) => { const t = performance.now(); r(...a); tr += performance.now() - t; };
    await new Promise((ok) => { const t0 = performance.now(); let v = 0; const f = (t) => { if (v) { n++; } v = t; if (performance.now() - t0 < 8000) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
    s.renderer.render = r; return { kB: Math.round(G.bytes / Math.max(1, n) / 1024), uploads: +(G.n / Math.max(1, n)).toFixed(2), beelden: n, modus: s.spel.modus }; });
  const vrij = await meet();
  await p.evaluate(() => document.querySelector("#talk")?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))); await p.waitForTimeout(6000);
  const talk = await meet();
  console.log(JSON.stringify({ vrij, talk }));
  moet(talk.modus === "talk", "in de steigertalk");
  moet(talk.uploads <= vrij.uploads * 1.1 + 2 && talk.kB <= vrij.kB + 600, `texturen naar de videokaart per beeld: vrij ${vrij.kB} kB (${vrij.uploads} keer), steigertalk ${talk.kB} kB (${talk.uploads} keer)`);
  moet(vrij.uploads < 70 && talk.uploads < 70, "minder dan 70 uploads per beeld (de botten van elk mens maar één keer)");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
