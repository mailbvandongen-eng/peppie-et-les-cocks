// node tools/giteb.cjs — gîte B van binnen (Bob 1-12): door de serre naar binnen, de hal achter, de keuken, de gang, de hal bij de toren
// en door het gangetje, het portaal en de deur naast de trap de duiventil in; de binnenmuren hard; de camera blijft in de kamer. Beelden (BEELD=1): <tmp>/lot/giteb-*.png
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap();
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  // lopen langs punten in de assen van het domein, met W.stapNaar en W.inHuis zoals de speler loopt
  const loop = (pts, y = null) => p.evaluate(([pts, y]) => { const s = window.__spel, W = s.W, d = W.domein, q = s.loop.pos;
    const a = d.wereld(pts[0][0], y ?? d.giteB.yv + 0.3, pts[0][1]); q.set(a.x, W.vloer(a.x, a.z, a.y), a.z);
    for (let i = 1; i < pts.length; i++) { const e = d.wereld(pts[i][0], 0, pts[i][1]); for (let j = 0; j < 600 && Math.hypot(e.x - q.x, e.z - q.z) > 0.05; j++) { const l = Math.hypot(e.x - q.x, e.z - q.z), st = Math.min(0.06, l), nx = q.x + ((e.x - q.x) / l) * st, nz = q.z + ((e.z - q.z) / l) * st; if (W.inHuis(nx, nz) || !W.stapNaar(q, nx, nz)) break; } }   // zoals de speler: ook W.inHuis (de muren, src/main.js)
    const l = d.lokaal(q.clone()); return { x: +l.x.toFixed(2), y: +l.y.toFixed(2), z: +l.z.toFixed(2), yv: +d.giteB.yv.toFixed(2) }; }, [pts, y]);
  const bij = (r, x, z, w = 0.15) => Math.abs(r.x - x) < w && Math.abs(r.z - z) < w;
  let r = await loop([[-1.2, -18.2], [-1.2, -16.2], [-2.45, -16.0], [-2.45, -14], [-2.45, -11], [-2.45, -8.5]]); console.log("serre", JSON.stringify(r));
  moet(bij(r, -2.45, -8.5) && Math.abs(r.y - r.yv) < 0.1, "door de serre en de vleugel de hal achter in, op de tegelvloer");
  r = await loop([[-2.45, -8.5], [-2.45, -6], [-3.6, -6], [-7.0, -6.0], [-7.0, -8.8]]); console.log("keuken", JSON.stringify(r)); moet(bij(r, -7.0, -8.8), "door de deur de keuken in (langs de eethoek, Bob 4-12)");
  r = await loop([[-7.0, -7.5], [-7.0, -3]]); console.log("muur", JSON.stringify(r)); moet(r.z < -5.3, "de keukenmuur naar de gang is hard");
  r = await loop([[-6, -6.2], [-3.6, -6], [-2.45, -6], [-2.45, -4.7], [-7, -4.7]]); console.log("gang", JSON.stringify(r)); moet(bij(r, -7, -4.7), "de gang door");
  r = await loop([[-7, -4.7], [-2.2, -4.7], [-2.2, -2], [-6, -2]]); console.log("hal", JSON.stringify(r)); moet(r.x > -3.6 && bij(r, r.x, -2), "de hal in; de muur naar de slaapkamer is hard");
  r = await loop([[-4.85, -4.7], [-4.85, -3], [-6, -2]]); console.log("slaapkamer", JSON.stringify(r)); moet(bij(r, -6, -2, 0.4), "door de deur de slaapkamer in (of tot het bed)");
  r = await loop([[-2.2, -4.9], [-0.2, -5.0], [0.25, -4.95], [0.25, -3.5]]); console.log("toren", JSON.stringify(r)); moet(r.z > -4.0, "door het gangetje en het portaal de duiventil in (Bob 4-12: de deur naast de trap)");
  // de camera in de keuken blijft binnen
  const c = await p.evaluate(() => { const s = window.__spel, d = s.W.domein, doel = d.wereld(-6, d.giteB.yv + 1.2, -7.5), oog = d.wereld(-6, d.giteB.yv + 3, -2); const k = d.klemBinnen(oog.clone(), doel); const l = k ? d.lokaal(k) : null; return l && { x: +l.x.toFixed(2), y: +l.y.toFixed(2), z: +l.z.toFixed(2) }; });
  console.log("camera", JSON.stringify(c)); moet(c && c.z < -5.4 && c.y < 0 + 99, "de camera blijft in de keuken");
  if (process.env.BEELD) { const kijk = async (n, oog, doel) => { await p.evaluate(([oog, doel]) => { const s = window.__spel, d = s.W.domein, y = d.giteB.yv; s.spel.modus = "kijk"; s.camera.position.copy(d.wereld(oog[0], y + oog[1], oog[2])); s.camera.lookAt(d.wereld(doel[0], y + doel[1], doel[2])); }, [oog, doel]); await p.waitForTimeout(800); await p.screenshot({ path: `${UIT}/giteb-${n}.png`, timeout: 300000 }); };
    await kijk("keuken", [-4.6, 1.7, -5.7], [-7.2, 0.9, -9.2]); await kijk("keuken2", [-5.0, 1.7, -6.0], [-7.8, 1.2, -6.8]);
    await kijk("toilet", [-8.4, 1.6, -7.3], [-9.3, 0.6, -9.6]); await kijk("slaap", [-3.9, 1.7, -0.6], [-7.5, 0.8, -3]);
    await kijk("slaap2", [-8.1, 1.7, -3.7], [-4.2, 1.0, -0.8]); await kijk("gang", [-1.2, 1.7, -4.7], [-11, 1.0, -4.9]);
    await kijk("hal", [-1.1, 1.7, -0.6], [-3.6, 1.3, -2.5]); await kijk("achter", [-3.9, 1.7, -14.5], [-0.8, 1.2, -11.5]); await kijk("serre", [-4.2, 1.7, -16.9], [-0.8, 0.8, -15.5]); }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
