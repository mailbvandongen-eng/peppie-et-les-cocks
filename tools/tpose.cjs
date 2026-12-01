// node tools/tpose.cjs — na een beweging met gewicht 0 (zoals bij het zeil) moet lopen gewoon weer lopen (geen armen wijd)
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
  console.log(await p.evaluate(() => { const s = window.__spel, m = s.C.bob.m, r = [];
    const arm = () => { m.object.updateMatrixWorld(true); const a = m.object.getObjectByName("DEF-upper_armL").getWorldPosition(new s.THREE.Vector3()), h = m.object.getObjectByName("DEF-handL").getWorldPosition(new s.THREE.Vector3()); return +(a.y - h.y).toFixed(2); };   // hand ver onder de schouder = arm langs het lijf; ± 0 = T-houding
    m.zet("lopen"); for (let i = 0; i < 20; i++) m.mixer.update(0.05); r.push("lopen eerst: hand " + arm() + " m onder de schouder");
    // zoals het zeil: drie bewegingen met eigen gewichten, lopen op 0, dan los
    const act = {}; for (const n of ["hurken", "lopen", "staan"]) { m.zet(n); act[n] = m.actie; } for (const n in act) { act[n].stopFading(); act[n].enabled = true; act[n].setEffectiveWeight(n === "staan" ? 1 : 0); }
    act.lopen.stop(); act.hurken.stop(); m.actie = act.staan; m.huidig = null;
    m.zet("lopen"); for (let i = 0; i < 20; i++) m.mixer.update(0.05); r.push("lopen na een gewicht 0: hand " + arm() + " m onder de schouder (T-houding als dat ± 0 is)");
    return r.join("\n"); }));
  await b.close(); })();
