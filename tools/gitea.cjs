// node tools/gitea.cjs — gîte A van binnen (Bob 2-12): het trapje op, over het terras door de openslaande deuren de woonkamer in, de eethoek, de
// keukenhoek, het gangetje en door de achterdeur naar buiten; de muren hard; de leuning hard. Beelden (BEELD=1): <tmp>/lot/gitea-*.png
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
    const a = d.wereld(pts[0][0], y ?? d.giteA.yv + 0.3, pts[0][1]); q.set(a.x, W.vloer(a.x, a.z, a.y), a.z);
    for (let i = 1; i < pts.length; i++) { const e = d.wereld(pts[i][0], 0, pts[i][1]); for (let j = 0; j < 600 && Math.hypot(e.x - q.x, e.z - q.z) > 0.05; j++) { const l = Math.hypot(e.x - q.x, e.z - q.z), st = Math.min(0.06, l), nx = q.x + ((e.x - q.x) / l) * st, nz = q.z + ((e.z - q.z) / l) * st; if (W.inHuis(nx, nz) || !W.stapNaar(q, nx, nz)) break; } }   // zoals de speler: ook W.inHuis (de muren, src/main.js)
    const l = d.lokaal(q.clone()); return { x: +l.x.toFixed(2), y: +l.y.toFixed(2), z: +l.z.toFixed(2), yv: +d.giteA.yv.toFixed(2) }; }, [pts, y]);
  const bij = (r, x, z, w = 0.2) => Math.abs(r.x - x) < w && Math.abs(r.z - z) < w;
  const dek = await p.evaluate(() => window.__spel.W.domein.giteA.dek);
  let r = await loop([[25.6, 4.1], [26.6, 4.1], [27.6, 4.1], [28.0, 3.2], [28.0, 1.5]], dek); console.log("binnen", JSON.stringify(r));
  moet(bij(r, 28.0, 1.5) && Math.abs(r.y - r.yv) < 0.1, "het trapje op, over het terras, door de deuren de woonkamer in");
  r = await loop([[29.3, 4.0], [29.3, 6.5]], dek); console.log("leuning", JSON.stringify(r)); moet(r.z < 5.4, "de leuning van het terras is hard");
  r = await loop([[28.0, 1.5], [26.5, 0.3], [24.0, -1.5]]); console.log("eethoek", JSON.stringify(r)); moet(bij(r, 24.0, -1.5, 0.4), "door de doorgang naar de eethoek en de keukenhoek");
  r = await loop([[24.0, -1.0], [24.0, 3.5]]); console.log("muur", JSON.stringify(r)); moet(r.z < 2.3, "de voorgevel is van binnen hard");
  r = await loop([[26.0, 0.0], [28.0, 0.0], [29.4, -0.5], [29.4, -3.0], [29.4, -5.0]]); console.log("achterdeur", JSON.stringify(r)); moet(r.z < -4.0, "het gangetje door en de achterdeur uit");
  r = await loop([[29.4, -2.5], [31.5, -2.5]]); console.log("gangmuur", JSON.stringify(r)); moet(r.x < 30.0, "de wand van het gangetje is hard");
  if (process.env.BEELD) { const kijk = async (n, oog, doel) => { await p.evaluate(([oog, doel]) => { const s = window.__spel, d = s.W.domein, y = d.giteA.yv; s.spel.modus = "kijk"; s.camera.position.copy(d.wereld(oog[0], y + oog[1], oog[2])); s.camera.lookAt(d.wereld(doel[0], y + doel[1], doel[2])); }, [oog, doel]); await p.waitForTimeout(800); await p.screenshot({ path: `${UIT}/gitea-${n}.png`, timeout: 300000 }); };
    await kijk("woon", [27.6, 1.6, 1.9], [32.5, 0.6, 0.2]); await kijk("eet", [27.0, 1.6, 1.9], [22.2, 0.7, -1.5]); await kijk("keuken", [26.4, 1.6, -1.2], [22.8, 0.7, -3.5]);
    await kijk("gang", [28.4, 1.6, 1.8], [29.4, 1.2, -3.8]); await kijk("terras", [25.0, 2.2, 7.5], [29.5, 0.6, 3.0]); }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
