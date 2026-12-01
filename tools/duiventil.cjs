// node tools/duiventil.cjs — de duiventil van binnen (Bob 1-12): door de deur naar binnen, de muren hard, de trap op naar de slaapkamer en weer
// af, en de grap: Wim breekt zijn hengeltop op de draaiende ventilator. Beelden: /tmp/lot/duif-*.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".webp": "image/webp", ".mp3": "audio/mpeg", ".ktx2": "image/ktx2" };
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  // lopen langs een rij punten (in de assen van de toren) met W.stapNaar, zoals de speler loopt: hoe ver kom je en hoe hoog?
  const loop = (pts) => p.evaluate((pts) => { const s = window.__spel, W = s.W, T = W.domein.torenBinnen, k = T.groep, V = (x, y, z) => new s.THREE.Vector3(x, y, z), q = s.loop.pos;
    const a = k.localToWorld(V(pts[0][0], 0, pts[0][1])); q.set(a.x, W.vloer(a.x, a.z, pts[0][2] ?? -1) , a.z); let gelukt = 0, n = 0;
    for (let i = 1; i < pts.length; i++) { const d = k.localToWorld(V(pts[i][0], 0, pts[i][1])); for (let j = 0; j < 400 && Math.hypot(d.x - q.x, d.z - q.z) > 0.05; j++) { const l = Math.hypot(d.x - q.x, d.z - q.z), st = Math.min(0.06, l); n++; if (W.stapNaar(q, q.x + ((d.x - q.x) / l) * st, q.z + ((d.z - q.z) / l) * st) && !W.inHuis(q.x, q.z)) gelukt++; else break; } }
    const l = k.worldToLocal(q.clone()); return { x: +l.x.toFixed(2), y: +l.y.toFixed(2), z: +l.z.toFixed(2), HV: T.HV, y0: +T.y0.toFixed(2) }; }, pts);
  const D = await p.evaluate(() => { const T = window.__spel.W.domein.torenBinnen; return { x: T.DEUR.x, bi: T.bi, tr: T.TRAP }; });
  let r = await loop([[D.x, D.bi + 1.5], [D.x, D.bi + 0.2], [D.x, 0], [-0.4, -0.5]]); console.log("binnen", JSON.stringify(r));
  moet(Math.abs(r.x + 0.4) < 0.1 && Math.abs(r.z + 0.5) < 0.1 && Math.abs(r.y - r.y0) < 0.1, "door de deur naar binnen, op de tegelvloer");
  r = await loop([[0, 0, 0.3], [-3.5, 0]]); console.log("muur", JSON.stringify(r)); moet(r.x > -D.bi - 0.05, "de oostmuur is hard");
  const xm = (D.tr.x0 + D.tr.x1) / 2; r = await loop([[0.6, 1.8, 0.3], [xm, 1.8], [xm, -1.85], [0.4, -1.6]]); console.log("trap op", JSON.stringify(r));
  moet(r.y > r.HV - 0.05 && Math.abs(r.x - 0.4) < 0.15, "de trap op, de slaapkamer in");
  r = await loop([[0.4, -1.6, 9], [xm, -1.85], [xm, 1.85], [0.4, 1.5]]); console.log("trap af", JSON.stringify(r)); moet(r.y < r.y0 + 0.15, "de trap af, weer beneden");
  // de grap
  const kijk = (oog, doel) => p.evaluate(([oog, doel]) => { const s = window.__spel, k = s.W.domein.torenBinnen.groep, o = k.localToWorld(new s.THREE.Vector3(...oog)), t = k.localToWorld(new s.THREE.Vector3(...doel)); s.spel.modus = "kijk"; s.camera.position.copy(o); s.camera.lookAt(t); }, [oog, doel]);
  await kijk([1.0, 1.6, 1.7], [-1.0, 1.0, -1.2]); await p.waitForTimeout(800); await p.screenshot({ path: "/tmp/lot/duif-kamer.png", timeout: 300000 });
  await kijk([-1.5, 1.5, -1.5], [0.8, 1.2, 1.5]); await p.waitForTimeout(800); await p.screenshot({ path: "/tmp/lot/duif-kamer2.png", timeout: 300000 });
  const g = await p.evaluate(() => { const s = window.__spel, W = s.W, k = W.domein.torenBinnen.groep, V = (x, y, z) => new s.THREE.Vector3(x, y, z); s.spel.modus = "vrij"; const q = k.localToWorld(V(-1.0, 0, 1.2)); s.C.bob.g.position.copy(q); s.loop.pos.copy(q);
    W.binnen.__grap(); const fases = []; let knap = null; for (let i = 0; i < 700; i++) { W.binnen.stap(0.05); s.C.wim.m.mixer.update(0.05); const f = W.binnen.G.fase; if (fases[fases.length - 1] !== f) fases.push(f); if (f === "knap" && !knap) { knap = i; break; } }
    return { fases, knap, stukken: W.binnen.stukken.length, dbg: W.binnen.G.dbg }; });
  console.log("grap", JSON.stringify(g)); moet(g.knap != null && g.stukken === 1, "Wim breekt zijn hengeltop op de ventilator");
  await kijk([0.9, 1.5, 1.6], [-0.2, 2.4, 0.3]); await p.waitForTimeout(500); await p.screenshot({ path: "/tmp/lot/duif-knap.png", timeout: 300000 });
  const e = await p.evaluate(() => { const s = window.__spel, W = s.W; for (let i = 0; i < 900 && W.binnen.G.fase; i++) { W.binnen.stap(0.05); s.C.wim.m.mixer.update(0.05); } return { fase: W.binnen.G.fase, helpt: !!s.C.wim.helpt, ligt: W.binnen.stukken.every((x) => x.ligt) }; });
  console.log("na", JSON.stringify(e)); moet(!e.fase && !e.helpt && e.ligt, "het topje ligt op de vloer en Wim loopt weer weg");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
