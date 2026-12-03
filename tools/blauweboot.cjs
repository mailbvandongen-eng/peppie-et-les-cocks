// node tools/blauweboot.cjs — het blauwe bootje het water in (Bob 2-12): bij het omgekeerde bootje doet de grote knop omdraaien, het water in en
// instappen; varen op de motor; uitstappen aan de kant; het bootje blijft in het water liggen en je stapt er weer in. Beelden (BEELD=1): <tmp>/lot/blauw-*.png
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap();
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const st = (n = 4, stuur = null) => p.evaluate(([n, stuur]) => { const s = window.__spel, I = s.invoer; if (stuur) I.toets.KeyW = true; for (let i = 0; i < n; i++) { s.MISSIES[s.spel.modus][1](0.05); I.Atik = I.Btik = false; } I.toets.KeyW = false; }, [n, stuur]);
  const stand = () => p.evaluate(() => { const s = window.__spel, W = s.W, g = W.blauw.boot, q = g.getWorldPosition(new s.THREE.Vector3()); return { modus: s.spel.modus, fase: W.blauw.fase, A: document.querySelector("#knopA").hidden ? null : document.querySelector("#knopA").getAttribute("aria-label"), weg: document.querySelector("#knopWeg").hidden ? null : document.querySelector("#knopWeg").getAttribute("aria-label"), x: +q.x.toFixed(2), z: +q.z.toFixed(2), nat: W.inWater(q.x, q.z), ring: s.ring?.m.visible }; });
  // naast het omgekeerde bootje op het gras
  await p.evaluate(() => { const s = window.__spel, W = s.W, q = W.blauw.boot.getWorldPosition(new s.THREE.Vector3()); for (let a = 0; a < 6.3; a += 0.3) { const x = q.x + Math.sin(a) * 1.6, z = q.z + Math.cos(a) * 1.6; if (!W.inWater(x, z) && !W.inBlok?.(x, z, 0.3)) { s.loop.pos.set(x, W.vloer(x, z), z); break; } } });
  await st(); let r = await stand(); console.log("bij het bootje", JSON.stringify(r)); moet(r.A === "Instappen" && r.ring, "bij het bootje: de grote knop (instappen), de ring om het bootje");
  const plek0 = { x: r.x, z: r.z };
  await p.evaluate(() => { const s = window.__spel; s.invoer.Atik = true; s.MISSIES.vrij[1](0.05); s.invoer.Atik = false; }); await st(4); r = await stand(); console.log("erin", JSON.stringify(r));
  moet(r.modus === "blauw" && r.fase === "water" && r.nat, "omgedraaid, het water in, en je zit erin");
  if (process.env.BEELD) { await p.waitForTimeout(600); await p.screenshot({ path: UIT + "/blauw-erin.png", timeout: 300000 }); }
  await st(80, true); const r2 = await stand(); console.log("gevaren", JSON.stringify(r2)); moet(Math.hypot(r2.x - r.x, r2.z - r.z) > 2 && r2.nat, "varen op de motor");
  if (process.env.BEELD) { await p.waitForTimeout(600); await p.screenshot({ path: UIT + "/blauw-varen.png", timeout: 300000 }); }
  // terug naar de kant en uitstappen
  await p.evaluate(([x, z]) => { const s = window.__spel, g = s.W.blauw.boot; g.position.x = x; g.position.z = z; }, [r.x, r.z]); await st(2); r = await stand(); console.log("aan de kant", JSON.stringify(r)); moet(r.weg === "Uitstappen", "aan de kant: uitstappen op de weg-knop");
  await p.evaluate(() => { const s = window.__spel; s.invoer.Btik = true; s.MISSIES.blauw[1](0.05); s.invoer.Btik = false; }); await st(4); r = await stand(); console.log("eruit", JSON.stringify(r));
  moet(r.modus === "vrij" && r.fase === "water" && r.nat, "uitgestapt; het bootje blijft in het water liggen");
  const vrij = await p.evaluate(([x, z]) => !window.__spel.W.inBlok(x, z, 0.1), [plek0.x, plek0.z]); moet(vrij, "waar het bootje op het gras lag, is geen blok meer");
  r = await stand(); moet(r.A === "Instappen", "je kunt er weer instappen");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
