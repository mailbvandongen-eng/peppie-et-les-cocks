// node tools/haperen.cjs [--map <spelmap>] [--cpu 4] [--loop 60] [--vlag "later"] — haperingen meten (hotfix 13-12, Bob: "na Start een minuut niets", "het bevriest af en toe").
// Telefoonstand, CPU vertraagd (CDP Emulation.setCPUThrottlingRate), tekenaanroepen leeg (zoals de budgettest: dan meet je het werk van de JavaScript
// en three.js, niet de software-videokaart). Meet lange taken (PerformanceObserver "longtask", > 50 ms) en de langste pauze tussen twee beelden:
//  1. van het startscherm tot Start (1 s na het startscherm getikt, zoals Bob doet),
//  2. van Start tot het spel speelt (eerste 10 beelden in de vrije modus),
//  3. --loop seconden rondlopen en rondkijken.
// Eindcode 1 als een lange taak na Start langer duurt dan --max ms (standaard 250) of de langste pauze na Start langer dan --max.
const path = require("path");
const { lanceer, serveer, ROOT } = require("./omgeving.cjs");
const arg = process.argv.slice(2), waarde = (n, d) => { const i = arg.indexOf(n); return i >= 0 ? arg[i + 1] : d; };
const MAP = waarde("--map", ROOT), CPU = +waarde("--cpu", 4), LOOP = +waarde("--loop", 60), VLAG = waarde("--vlag", "later"), MAX = +waarde("--max", 250);
(async () => { const b = await lanceer(); const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.addInitScript(() => { for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements"]) if (C?.prototype[k]) C.prototype[k] = function () {};
    window.WebSocket = class { constructor() { throw new Error("geen verbinding"); } };
    const L = (window.__lang = { taken: [], fase: "laden" }); try { new PerformanceObserver((l) => { for (const e of l.getEntries()) L.taken.push([L.fase, Math.round(e.duration), Math.round(e.startTime)]); }).observe({ type: "longtask", buffered: true }); } catch {}
    let vorig = 0; L.gat = {}; const raf = window.requestAnimationFrame.bind(window); const kijk = (t) => { if (vorig) { const g = t - vorig; L.gat[L.fase] = Math.max(L.gat[L.fase] ?? 0, g); } vorig = t; raf(kijk); }; raf(kijk); });
  await serveer(p, { map: MAP }); p.on("pageerror", (e) => console.log("FOUT", e.message.slice(0, 200)));
  const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  const t0 = Date.now(); await p.goto("http://spel.test/?kamer=haperen" + (VLAG ? "&" + VLAG : ""), { timeout: 900000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1800000 });
  const laadS = (Date.now() - t0) / 1000;
  await p.evaluate(() => { window.__lang.fase = "startscherm"; }); await p.waitForTimeout(1000);
  await p.evaluate(() => { window.__lang.fase = "start"; window.__lang.tStart = performance.now(); document.querySelector("[data-missie=vrij]").click(); });
  await p.waitForFunction(() => { const s = window.__spel; if (s?.spel.modus !== "vrij") return false; window.__lang.n = (window.__lang.n ?? 0) + 1; return window.__lang.n > 10; }, null, { polling: "raf", timeout: 600000 });
  const startMs = await p.evaluate(() => Math.round(performance.now() - window.__lang.tStart));
  await p.evaluate(() => { window.__lang.fase = "spelen"; });
  const tL = Date.now(); while (Date.now() - tL < LOOP * 1000) { const k = Math.floor((Date.now() - tL) / 4000) % 4;
    await p.evaluate((k) => { const s = window.__spel, t = s.invoer.toets; t.KeyW = k !== 3; t.KeyA = k === 1; t.KeyD = k === 2; s.cam.yaw += k === 2 ? 0.08 : 0; }, k); await p.waitForTimeout(250); }
  const L = await p.evaluate(() => ({ taken: window.__lang.taken, gat: window.__lang.gat, later: !!window.__spel.W.laterKlaar }));
  const per = {}; for (const [f, d] of L.taken) { const x = (per[f] ??= { n: 0, som: 0, max: 0 }); x.n++; x.som += d; x.max = Math.max(x.max, d); }
  console.log(`map ${path.basename(MAP)}, CPU ×${CPU}, laden ${laadS.toFixed(0)} s, Start → spelen ${startMs} ms, later klaar: ${L.later}`);
  for (const f of ["laden", "startscherm", "start", "spelen"]) { const x = per[f] ?? { n: 0, som: 0, max: 0 }; console.log(`  ${f.padEnd(12)} lange taken ${String(x.n).padStart(3)}, samen ${String(x.som).padStart(6)} ms, langste ${String(x.max).padStart(5)} ms, langste pauze tussen beelden ${Math.round(L.gat[f] ?? 0)} ms`); }
  const top = L.taken.filter(([f]) => f === "spelen").sort((a, c) => c[1] - a[1]).slice(0, 8).map(([, d, t]) => `${d} ms @${(t / 1000).toFixed(1)} s`); console.log("  zwaarste tijdens spelen:", top.join(", "));
  const slecht = Math.max(per.start?.max ?? 0, per.spelen?.max ?? 0, L.gat.spelen ?? 0) > MAX;
  await b.close(); process.exit(slecht ? 1 : 0); })();
