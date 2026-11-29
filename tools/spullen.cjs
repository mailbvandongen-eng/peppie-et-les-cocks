// node tools/spullen.cjs — Pauls spullen in het spel (#12): madenbak, pellets/schep/halibut, tent met JBL, zwembadrobot.
// Beelden: /tmp/lot/spul{1..5}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 900, height: 700 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("paul"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const fps = await p.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else ok(n / 3); }; requestAnimationFrame(f); }));
  const wacht = (g) => p.waitForTimeout((g / Math.min(1, fps * 0.05)) * 1000);
  // camera kijkt naar een object (wereld), van afstand a, hoogte h; daarna weer spelen
  const kijk = async (naam, wat, a = 2.2, h = 1.2) => { await p.evaluate(([wat, a, h]) => { const s = window.__spel, o = eval(wat), q = o.getWorldPosition(new s.THREE.Vector3()), d = s.W.domein;
      s.spel.modus = "kijk"; const u = d.wereld(0, 0, 1).sub(d.wereld(0, 0, 0)), t = d.wereld(1, 0, 0).sub(d.wereld(0, 0, 0)); s.camera.position.copy(q).addScaledVector(u, a * 0.8).addScaledVector(t, a * 0.6).add(new s.THREE.Vector3(0, h, 0)); s.camera.lookAt(q.x, q.y + 0.2, q.z); }, [wat, a, h]);
    await p.waitForTimeout(1500); await p.screenshot({ path: `/tmp/lot/${naam}.png` }); await p.evaluate(() => { window.__spel.spel.modus = "vrij"; }); };
  const ALLEEN2 = process.argv[2] === "voer";
  // 1. madenbak
  if (!ALLEEN2) await kijk("spul1", "s.W.domein.groep.children.find((o) => o.getObjectByName && o.getObjectByName('klepje'))", 1.6, 0.9);
  // 2. pellets: naar de zak, schep pakken, voeren, halibut
  const naarZak = () => p.evaluate(() => { const s = window.__spel, z = s.W.spullen.zak.getWorldPosition(new s.THREE.Vector3()); s.loop.pos.set(z.x + 0.6, z.y, z.z + 0.6); s.loop.yaw = 0; });
  await naarZak(); await wacht(0.3);
  console.log("bij de zak:", await p.evaluate(() => [document.querySelector("#knopA").textContent, document.querySelector("#knopB").textContent]));
  await p.evaluate(() => { window.__spel.invoer.Btik = true; }); await wacht(1.6); await kijk("spul2", "s.W.spullen.zak", 1.8, 1.0);
  await p.evaluate(() => { window.__spel.invoer.Atik = true; }); await wacht(0.3);
  await p.evaluate(() => { const s = window.__spel, d = s.W.domein, u = d.wereld(0, 0, 1).sub(d.wereld(0, 0, 0)); s.loop.pos.addScaledVector(u, 1.0).add(d.wereld(1, 0, 0).sub(d.wereld(0, 0, 0)).multiplyScalar(-2.2)); s.loop.yaw = Math.atan2(u.x, u.z); }); await wacht(0.3);
  console.log("met schep:", await p.evaluate(() => document.querySelector("#knopA").textContent));
  await p.evaluate(() => { window.__spel.invoer.Atik = true; }); await wacht(0.62); await kijk("spul3", "s.peppie.g", 2.6, 1.2); console.log("pellets in de lucht:", await p.evaluate(() => window.__spel.scene?.children?.length ?? 0));
  if (ALLEEN2) { await b.close(); return; }
  // 3. tent, 4. JBL aan
  await p.evaluate(() => { const s = window.__spel, j = s.W.spullen.jbl.getWorldPosition(new s.THREE.Vector3()); s.loop.pos.set(j.x + 1.5, j.y, j.z + 1.5); }); await wacht(0.3);
  console.log("bij de tent:", await p.evaluate(() => document.querySelector("#knopA").textContent));
  await kijk("spul4", "s.W.spullen.jbl", 5, 2.2);
  // 5. de robot
  await wacht(2); await kijk("spul5", "s.W.domein.groep.children.find((o) => o.getObjectByName && o.getObjectByName('kabel-aansluiting'))", 3.2, 2.4);
  await b.close(); })();
