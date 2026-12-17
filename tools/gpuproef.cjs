// node tools/gpuproef.cjs — ?gpu-proef (Bob 16-12): na Start telkens 10 s een variant, per variant een "gpu"-record naar de meting; daarna weer alles aan.
const { lanceer, serveer } = require("./omgeving.cjs");
(async () => { const b = await lanceer(); let fout = 0; const moet = (ok, t) => { console.log((ok ? "ok   " : "FOUT ") + t); if (!ok) fout++; };
  const p = await b.newPage({ viewport: { width: 430, height: 932 }, isMobile: true, hasTouch: true }); const pak = [];
  await p.route("**/meting.test/**", async (r) => { try { pak.push(JSON.parse(r.request().postData())); } catch {} await r.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } }); });
  await serveer(p); p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  const TIK = process.argv.includes("--tik");   // de proef aanzetten met 5 tikken op het versienummer in plaats van ?gpu-proef
  await p.goto("http://spel.test/?snel&meting" + (TIK ? "" : "&gpu-proef") + "&metingurl=" + encodeURIComponent("https://meting.test/meting"), { timeout: 900000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 900000 });
  const scherm = () => p.evaluate(() => { const w = document.querySelector("#wijzigingen"); return !!w && !w.hidden && getComputedStyle(w).display !== "none"; });
  if (TIK) { // echte tikken op het versienummer (Bob 16-12: het scherm "Wat is er nieuw" mag dan niet opengaan)
    await p.waitForTimeout(2500); if (await scherm()) { await p.evaluate(() => window.__bijwerken?.sluitWijzigingen?.()); await p.waitForTimeout(500); }   // het scherm na een update (vanzelf, 0,8 s na het startscherm) eerst dicht
    // één tik: het scherm opent wel, maar pas ± 600 ms na de tik (gemeten in de pagina zelf; deze server is te traag om het van buiten te timen)
    await p.evaluate(() => { const v = document.querySelector("#versie"); v.addEventListener("click", () => { window.__klik = performance.now(); }, { capture: true, once: true });
      const iv = setInterval(() => { const w = document.querySelector("#wijzigingen"); if (window.__klik && w && !w.hidden) { window.__open = performance.now(); clearInterval(iv); } }, 10); });
    await p.tap("#versie"); await p.waitForFunction(() => window.__open, null, { timeout: 20000 }).catch(() => {});
    const d = await p.evaluate(() => window.__open ? Math.round(window.__open - window.__klik) : null);
    moet(d != null && d >= 500, `één tik opent 'Wat is er nieuw' nog gewoon, ${d} ms na de tik`); await p.evaluate(() => window.__bijwerken?.sluitWijzigingen?.()); await p.waitForTimeout(500);
    moet(!(await scherm()), "scherm weer dicht");
    for (let i = 0; i < 5; i++) { await p.tap("#versie"); await p.waitForTimeout(200); } await p.waitForTimeout(1000);
    moet(!(await scherm()), "5 snelle tikken: 'Wat is er nieuw' gaat niet open"); }
  await p.evaluate(() => document.querySelector("[data-missie=vrij]").click());
  await p.waitForFunction(() => window.__spel.spel.modus === "vrij", null, { timeout: 60000 }); await p.waitForTimeout(90000);
  const gpu = pak.flatMap((x) => x.stuk ?? []).filter((r) => r.soort === "gpu");
  moet(gpu.length === 8, `8 varianten gemeten: ${gpu.map((r) => r.stap + " " + r.fps).join(", ")}`);
  const na = await p.evaluate(() => { const s = window.__spel, W = s.W; return { spiegel: W.gpuUit.spiegel, schaduw: W.gpuUit.schaduw, grond: W.grond.visible, pr: s.renderer.getPixelRatio() }; });
  moet(!na.spiegel && !na.schaduw && na.grond, `daarna weer alles aan (${JSON.stringify(na)})`);
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
