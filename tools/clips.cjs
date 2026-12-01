// node tools/clips.cjs — per beweging: binden de sporen aan de botten, en hangt de arm langs het lijf (geen T-houding)?
// Beelden: /tmp/lot/rij{1,2,3}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 720, height: 460 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  // wacht tot er sec spelseconden voorbij zijn (ook als start() de klok op 0 zet)
  console.log(await p.evaluate(() => { const s = window.__spel, r = [], Z = s.W.domein.zwembad, q = s.W.domein.wereld(Z.x, 0, Z.z - Z.d / 2 - 0.6);
    const hoek = () => { const h = s.peppie.m.object.getObjectByName("DEF-hips"), k = s.peppie.m.object.getObjectByName("DEF-head"); s.peppie.g.updateMatrixWorld(true); const a = h.getWorldPosition(new s.THREE.Vector3()), b = k.getWorldPosition(new s.THREE.Vector3()); return Math.round(Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)) * 57.3); };
    s.loop.pos.set(q.x, 0, q.z); for (let i = 0; i < 10; i++) s.MISSIES.vrij[1](0.05); s.W.zwem.spring("bommetje", s.peppie, s.loop.pos); s.start("zwem");
    for (let t = 0; t < 4; t += 0.05) s.MISSIES.zwem[1](0.05); r.push("stil: lijf " + hoek() + " graden (90 = rechtop, 0 = liggend), hoofd " + (s.peppie.m.plek("DEF-head").y - (Z.y - 0.12)).toFixed(2) + " m boven water");
    s.invoer.toets.KeyW = true; for (let t = 0; t < 2; t += 0.05) s.MISSIES.zwem[1](0.05); r.push("zwemmend: lijf " + hoek() + " graden"); s.invoer.toets.KeyW = false;
    return r.join("\n"); }));
  await p.screenshot({ path: "/tmp/lot/zwem-stil.png", timeout: 240000 }); await b.close(); })();
