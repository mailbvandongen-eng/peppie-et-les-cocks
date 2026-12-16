// node tools/gpuproef.cjs — ?gpu-proef (Bob 16-12): na Start telkens 10 s een variant, per variant een "gpu"-record naar de meting; daarna weer alles aan.
const { lanceer, serveer } = require("./omgeving.cjs");
(async () => { const b = await lanceer(); let fout = 0; const moet = (ok, t) => { console.log((ok ? "ok   " : "FOUT ") + t); if (!ok) fout++; };
  const p = await b.newPage({ viewport: { width: 430, height: 932 }, isMobile: true, hasTouch: true }); const pak = [];
  await p.route("**/meting.test/**", async (r) => { try { pak.push(JSON.parse(r.request().postData())); } catch {} await r.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } }); });
  await serveer(p); p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  const TIK = process.argv.includes("--tik");   // de proef aanzetten met 5 tikken op het versienummer in plaats van ?gpu-proef
  await p.goto("http://spel.test/?snel&meting" + (TIK ? "" : "&gpu-proef") + "&metingurl=" + encodeURIComponent("https://meting.test/meting"), { timeout: 900000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 900000 });
  if (TIK) { for (let i = 0; i < 5; i++) { await p.dispatchEvent("#versie", "pointerdown"); await p.waitForTimeout(150); } await p.keyboard.press("Escape"); await p.waitForTimeout(800); await p.evaluate(() => { document.querySelector("#wijzigingen")?.remove?.(); }); }
  await p.evaluate(() => document.querySelector("[data-missie=vrij]").click());
  await p.waitForFunction(() => window.__spel.spel.modus === "vrij", null, { timeout: 60000 }); await p.waitForTimeout(90000);
  const gpu = pak.flatMap((x) => x.stuk ?? []).filter((r) => r.soort === "gpu");
  moet(gpu.length === 8, `8 varianten gemeten: ${gpu.map((r) => r.stap + " " + r.fps).join(", ")}`);
  const na = await p.evaluate(() => { const s = window.__spel, W = s.W; return { spiegel: W.gpuUit.spiegel, schaduw: W.gpuUit.schaduw, grond: W.grond.visible, pr: s.renderer.getPixelRatio() }; });
  moet(!na.spiegel && !na.schaduw && na.grond, `daarna weer alles aan (${JSON.stringify(na)})`);
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
