// node tools/raak.cjs — niet door de tafel lopen of slaan, Jan en Nicole zijn te raken en je loopt niet door ze heen (Bob 30-11)
// Beelden: /tmp/lot/rij{1,2,3}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 720, height: 460 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  // wacht tot er sec spelseconden voorbij zijn (ook als start() de klok op 0 zet)
  // de spelstappen direct uitrekenen (zonder te tekenen): de speler (vrij) en de vechtstap van de maten, Jan en Nicole
  await p.evaluate(() => { const s = window.__spel; window.__stap = (sec) => { for (let t = 0; t < sec; t += 0.05) { s.MISSIES.vrij[1](0.05); for (const w of [s.C.wim, s.C.dave, s.C.paul, ...s.W.bewonersLijst]) if (w !== s.peppie) s.W.vecht.stapMaat(w, 0.05); } }; });
  const uit = await p.evaluate(() => { const s = window.__spel, V = s.THREE.Vector3, T = s.W.tafel.getWorldPosition(new V()), r = [];
    // 1. recht op de tafel af lopen
    s.loop.pos.set(T.x, 0, T.z + 2.2); s.cam.yaw = 0; s.invoer.toets.KeyW = true; window.__stap(2.5); s.invoer.toets.KeyW = false;
    r.push("in de tafel gelopen: " + s.W.inTafel(s.loop.pos.x, s.loop.pos.z));
    // 2. Wim naast de tafel steeds raken, richting de tafel
    const w = s.C.wim; w.zit = false; w.g.position.set(T.x, w.g.position.y, T.z + 1.5); s.loop.pos.set(T.x, 0, T.z + 2.4); s.loop.yaw = Math.PI; let inT = false;
    for (let i = 0; i < 10; i++) { s.W.vecht.sla(); window.__stap(0.4); inT = inT || s.W.inTafel(w.g.position.x, w.g.position.z); }
    r.push("Wim geraakt: " + !!w.vecht + " | Wim in de tafel geslagen: " + inT);
    // 3. Jan en Nicole: raken, en er niet doorheen lopen
    for (const b of s.W.bewonersLijst) { window.__stap(3); for (const q of s.W.bewonersLijst) q.vecht = null; s.loop.pos.set(b.g.position.x, 0, b.g.position.z + 0.95); s.loop.yaw = Math.PI; s.W.vecht.sla(); window.__stap(1.0); const geraakt = !!b.vecht;
      s.loop.pos.set(b.g.position.x, 0, b.g.position.z + 1.5); s.cam.yaw = 0; s.invoer.toets.KeyW = true; window.__stap(1.5); s.invoer.toets.KeyW = false;
      r.push(b.m.naam + " geraakt: " + geraakt + " | door heen gelopen: " + (Math.hypot(s.loop.pos.x - b.g.position.x, s.loop.pos.z - b.g.position.z) < 0.4)); }
    return r.join("\n"); });
  console.log(uit); await b.close(); })();
