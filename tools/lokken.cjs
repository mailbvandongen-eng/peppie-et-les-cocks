// node tools/lokken.cjs — stilstaan lokt de kippen; daarna een schop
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
  console.log(await p.evaluate(() => { const s = window.__spel, k = s.kippen, t = s.W.tuin, r = [];
    s.loop.pos.set(t.x, 0, t.z); const sp = { x: t.x, z: t.z, v: 0 }; const dicht = () => k.lijst.filter((q) => !q.nat && q.g.visible && Math.hypot(q.g.position.x - t.x, q.g.position.z - t.z) < 2).length;
    r.push("voor: " + dicht() + " kippen binnen 2 m");
    for (let i = 0; i < 600; i++) k.stap(0.05, sp); r.push("na 30 s stilstaan: " + dicht() + " binnen 2 m, " + k.lijst.filter((q) => q.lok).length + " nieuwsgierig");
    s.loop.yaw = Math.atan2(k.lijst.filter((q) => q.lok)[0]?.g.position.x - t.x || 0, k.lijst.filter((q) => q.lok)[0]?.g.position.z - t.z || 1); s.W.vecht.schop();
    for (let i = 0; i < 20; i++) { s.MISSIES.vrij[1](0.05); k.stap(0.05, sp); } r.push("na de schop: " + k.lijst.filter((q) => q.vlucht).length + " in de lucht");
    for (let i = 0; i < 40; i++) k.stap(0.05, { x: t.x + i * 0.2, z: t.z, v: 3.4 }); r.push("weglopen: " + k.lijst.filter((q) => q.lok).length + " nog nieuwsgierig"); return r.join("\n"); }));
  await b.close(); })();
