// node tools/talk.cjs — steigertalk: met z'n vieren op de steiger, de iPad met de sonar, een beet en aanslaan. /tmp/lot/talk{1,2,3}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1000, height: 650 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const fps = await p.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else ok(n / 3); }; requestAnimationFrame(f); }));
  const wacht = (g) => p.waitForTimeout((g / Math.min(1, fps * 0.05)) * 1000);
  console.log("🍺 zichtbaar:", await p.evaluate(() => !document.querySelector("#talk").offsetParent === false));
  await p.evaluate(() => document.querySelector("#talk").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })));
  await wacht(2); console.log("modus:", await p.evaluate(() => window.__spel.spel.modus), "knoppen:", await p.evaluate(() => [document.querySelector("#knopA").textContent, document.querySelector("#knopB").textContent, !document.querySelector("#opstaan").hidden]));
  await p.screenshot({ path: "/tmp/lot/talk1.png", timeout: 180000 });
  // de iPad van dichtbij
  await p.evaluate(() => { const s = window.__spel, i = s.W.talk.ipad, q = i.getWorldPosition(new s.THREE.Vector3()), n = new s.THREE.Vector3(0, 0, 1).applyQuaternion(i.getWorldQuaternion(new s.THREE.Quaternion())); s.spel.modus = "kijk"; s.camera.position.copy(q).addScaledVector(n, 0.5).add(new s.THREE.Vector3(0, 0.05, 0)); s.camera.lookAt(q); });
  await p.waitForTimeout(2000); await p.screenshot({ path: "/tmp/lot/talk2.png", timeout: 180000 }); await p.evaluate(() => { window.__spel.spel.modus = "talk"; });
  // een beet: aanslaan
  await p.evaluate(() => window.__spel.W.talk.testBeet()); await wacht(0.3);
  console.log("bij beet:", await p.evaluate(() => document.querySelector("#knopA").textContent));
  await p.evaluate(() => { window.__spel.invoer.Atik = true; }); await wacht(1.5);
  console.log("na aanslaan:", await p.evaluate(() => window.__spel.spel.modus + " " + window.__spel.kant.fase));
  await p.screenshot({ path: "/tmp/lot/talk3.png", timeout: 180000 });
  await b.close(); })();
