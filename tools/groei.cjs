// node tools/groei.cjs [--min 5] [--cpu 4] [--modus vrij|talk] — groeit er iets tijdens het spelen? (Bob 16-12: na 30–60 s zakte het van 55 naar 25 fps)
// Telefoonstand, leeg getekend, CPU vertraagd. Elke 10 s: tekenopdrachten, driehoeken, meshes (alle / zichtbaar), instanties, fysica (wakker),
// bundel, rekentijd van renderer.render, heap. Eindcode 1 als na --min minuten het aantal objecten, meshes of de heap meer dan 10 % boven minuut 1
// ligt (de tekentijd zelf is op deze server met de software-videokaart te wisselvallig om op te toetsen; de opdrachten hangen af van waar je kijkt).
const { lanceer, serveer } = require("./omgeving.cjs");
const arg = process.argv.slice(2), waarde = (n, d) => { const i = arg.indexOf(n); return i >= 0 ? arg[i + 1] : d; };
const MIN = +waarde("--min", 5), CPU = +waarde("--cpu", 4), MODUS = waarde("--modus", "vrij");
(async () => { const b = await lanceer({ args: ["--enable-precise-memory-info"] }); const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
  await p.addInitScript(() => { for (const C of [window.WebGL2RenderingContext]) for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements"]) if (C?.prototype[k]) C.prototype[k] = function () {}; window.WebSocket = class { constructor() { throw new Error("x"); } };
    let z = 20261216; Math.random = () => { z = (z + 0x6d2b79f5) | 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await serveer(p); p.on("pageerror", (e) => console.log("FOUT", e.message.slice(0, 200)));
  const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  await p.goto("http://spel.test/?kamer=groei", { timeout: 900000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1800000 });
  await p.evaluate((MODUS) => { const s = window.__spel; document.querySelector("[data-missie=vrij]").click(); if (MODUS === "talk") setTimeout(() => document.querySelector("#talk")?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })), 3000);
    const R = s.renderer, r = R.render.bind(R); window.__g = { teken: 0, n: 0, calls: 0, tri: 0 }; R.render = (sc, cam) => { const a = performance.now(); const c0 = R.info.render.calls; r(sc, cam); if (!R.getRenderTarget()) { window.__g.teken += performance.now() - a; window.__g.n++; window.__g.calls = R.info.render.calls; window.__g.tri = R.info.render.triangles; } }; }, MODUS);
  const rij = []; const t0 = Date.now();
  while (Date.now() - t0 < MIN * 60000) { await p.waitForTimeout(10000);
    // af en toe lopen en draaien (het meeste spelen is rondlopen)
    await p.evaluate((k) => { const s = window.__spel, t = s.invoer.toets; t.KeyW = k % 3 !== 2; t.KeyA = k % 4 === 1; t.KeyD = k % 4 === 3; }, rij.length);
    const m = await p.evaluate(() => { const s = window.__spel, W = s.W, g = window.__g; let mesh = 0, zicht = 0, inst = 0, licht = 0, pts = 0, totaal = 0; s.scene.traverse((o) => { totaal++; if (o.isMesh) { mesh++; let v = true; for (let a = o; a; a = a.parent) if (!a.visible) { v = false; break; } if (v && o.layers.mask) zicht++; if (o.isInstancedMesh) inst += o.count; } if (o.isLight) licht++; if (o.isPoints) pts++; });
      const wakker = (W.fys?.dingen ?? []).filter((d) => d.body.sleepState !== 2).length; const t = W.bundel?.tel ?? {};
      const uit = { obj: totaal, mesh, zicht, inst, licht, pts, wakker, bouw: t.bouwTel, los: t.losGelaten, calls: g.calls, tri: Math.round(g.tri / 1000), teken: +(g.teken / Math.max(1, g.n)).toFixed(2), beelden: g.n, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, geo: s.renderer.info.memory.geometries, tex: s.renderer.info.memory.textures, prog: s.renderer.info.programs.length, modus: s.spel.modus };
      g.teken = 0; g.n = 0; return uit; });
    rij.push(m); console.log(`${String(rij.length * 10).padStart(4)} s ${JSON.stringify(m)}`); }
  const een = rij.slice(1, 6), laatst = rij.slice(-5), gem = (l, k) => l.reduce((a, x) => a + (x[k] ?? 0), 0) / l.length;
  const dc = gem(laatst, "calls") / gem(een, "calls"), dt = gem(laatst, "teken") / gem(een, "teken");
  console.log(`opdrachten ${gem(een, "calls").toFixed(0)} -> ${gem(laatst, "calls").toFixed(0)} (×${dc.toFixed(2)}), tekentijd ${gem(een, "teken").toFixed(2)} -> ${gem(laatst, "teken").toFixed(2)} ms (×${dt.toFixed(2)}), objecten ${rij[1].obj} -> ${rij.at(-1).obj}, meshes ${rij[1].mesh} -> ${rij.at(-1).mesh}`);
  await b.close(); const groei = (k) => gem(laatst, k) / gem(een, k); const slecht = ['obj', 'mesh', 'heap'].filter((k) => groei(k) > 1.1); console.log(slecht.length ? 'GROEIT: ' + slecht.join(', ') : 'niets groeit (objecten, meshes, heap binnen 10 %)'); process.exit(slecht.length ? 1 : 0); })();
