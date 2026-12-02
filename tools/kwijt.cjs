// node tools/kwijt.cjs — spullen overal neerleggen, ze blijven liggen (ook na herladen), en de zoekknop wijst ze aan (Bob 1-12). Beeld: /tmp/lot/kwijt.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".webp": "image/webp", ".mp3": "audio/mpeg", ".ktx2": "image/ktx2" };
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const ctx = await b.newContext({ viewport: { width: 960, height: 540 } }), p = await ctx.newPage();
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  const laad = async () => { await p.goto("http://spel.test/?snel", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 }); await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); }); };
  await laad();
  const r1 = await p.evaluate(() => { const s = window.__spel, W = s.W, d = W.domein, f = W.fys; localStorage.removeItem("peppie-schep");
    const stoel = f.dingen.find((x) => x.soort === "klapstoel" || x.soort === "kunststofstoel") ?? f.dingen[0];
    // ver weg op het gras, bij de schapenweide (buiten de oude 14 m rond de spullen)
    const doel = d.wereld(-12, 0, -36); s.loop.pos.set(doel.x, W.vloer(doel.x, doel.z), doel.z); s.loop.yaw = 0; f.pak(stoel); for (let i = 0; i < 10; i++) f.stap(0.05, { pos: s.loop.pos, yaw: 0 });
    f.laatLos(false, 0); for (let i = 0; i < 120; i++) f.stap(0.05, { pos: s.loop.pos, yaw: 0 });
    const bp = stoel.body.position, grond = W.vloer(bp.x, bp.z);
    // de schep: oppakken bij de zak en neerleggen bij de picknicktafel
    const V = W.spullen.voeren, zak = W.spullen.zak.getWorldPosition(new s.THREE.Vector3()), a = V.acties(zak); a.A?.doe(); const tafel = W.tafel.getWorldPosition(new s.THREE.Vector3()).add(new s.THREE.Vector3(1.5, 0, 1.5));
    const n = V.acties(tafel); n.B?.doe(); for (let i = 0; i < 70; i++) f.stap(0.05, { pos: s.loop.pos, yaw: 0 });
    return { id: stoel.id, pos: [bp.x, bp.y, bp.z], grond, schepA: a.A?.tekst, schepB: n.B?.tekst, schep: V.schepWeg()?.toArray() ?? null, verplaatst: f.verplaatst().length }; });
  console.log(JSON.stringify(r1));
  moet(Math.abs(r1.pos[1] - r1.grond) < 0.6, `de stoel staat op het gras ver van de steigers (${(r1.pos[1] - r1.grond).toFixed(2)} m boven de grond)`);
  moet(r1.schepA === "Schep" && r1.schepB === "Neerleggen" && r1.schep, "de schep kun je overal neerleggen");
  await p.evaluate(() => { const s = window.__spel; s.W.zoek.toon(8); s.W.zoek.stap(0.05); }); const pijlen = await p.evaluate(() => window.__spel.W.zoek.aantal);
  console.log("pijlen", pijlen); moet(pijlen >= 2, "de zoekknop wijst de stoel en de schep aan (" + pijlen + ")");
  await p.screenshot({ path: "/tmp/lot/kwijt.png", timeout: 300000 });
  await laad();
  const r2 = await p.evaluate((id) => { const s = window.__spel, d = s.W.fys.dingen.find((x) => x.id === id), bp = d.body.position; return { pos: [bp.x, bp.y, bp.z], schep: s.W.spullen.voeren.schepWeg()?.toArray() ?? null }; }, r1.id);
  console.log(JSON.stringify(r2));
  moet(Math.hypot(r2.pos[0] - r1.pos[0], r2.pos[2] - r1.pos[2]) < 0.3, "na herladen staat de stoel er nog");
  moet(r2.schep && Math.hypot(r2.schep[0] - r1.schep[0], r2.schep[2] - r1.schep[2]) < 0.3, "na herladen ligt de schep er nog");
  await p.evaluate((id) => window.__spel.W.fys.__terug(), r1.id);
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
