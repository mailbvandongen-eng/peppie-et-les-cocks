// node tools/chezjan.cjs — belletje, kaart, Jan brengt (altijd) kip cashew. Beelden: /tmp/lot/chez-*.png
// Beelden: /tmp/lot/rij{1,2,3}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 720, height: 460 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  await p.evaluate(() => { const s = window.__spel, o = s.W.zeg; s.W.zegLog = []; s.W.zeg = (n, ...r) => { s.W.zegLog.push(n); return o?.(n, ...r); }; });   // welke echte zinnen klinken (Bob 1-12)
  // wacht tot er sec spelseconden voorbij zijn (ook als start() de klok op 0 zet)
  const st = (sec) => p.evaluate((sec) => { const s = window.__spel; for (let t = 0; t < sec; t += 0.05) { s.MISSIES.vrij[1](0.05); s.W.bewoners.stap(0.05); } }, sec);
  console.log("bij de bel:", await p.evaluate(() => { const s = window.__spel, T = s.W.tafel; T.updateMatrixWorld(true); const b = T.getObjectByName("bel") ?? null; let p0 = null; T.traverse((o) => { if (!p0 && /bel/i.test(o.name)) p0 = o.getWorldPosition(new s.THREE.Vector3()); });
    const q = p0 ?? T.getWorldPosition(new s.THREE.Vector3()); s.loop.pos.set(q.x + 0.9, 0, q.z + 0.3); for (let i = 0; i < 4; i++) s.MISSIES.vrij[1](0.05); return document.querySelector("#knopA").dataset.t; }));
  await p.evaluate(() => { const s = window.__spel; s.invoer.Atik = true; s.MISSIES.vrij[1](0.05); s.invoer.Atik = false; });
  console.log("kaart open:", await p.evaluate(() => window.__spel.W.chez.open)); if (process.env.BEELD) await p.screenshot({ path: "/tmp/lot/chez-kaart.png", timeout: 240000 });
  await p.evaluate(() => window.__spel.W.chez.__kies(9));   // de entrecôte
  console.log("verzamelen:", await p.evaluate(() => { const s = window.__spel; return (s.W.aanTafel ?? []).map(({ w }) => w.m.naam + " " + w.g.position.distanceTo(s.W.tafel.getWorldPosition(new s.THREE.Vector3())).toFixed(1) + " m").join(", ") + " | uit bed: " + (s.W.uitBed?.m.naam ?? "-") + " | wacht op Jan: " + s.W.chez.wachtOpJan; }));
  const wachtSpel = (sec) => p.evaluate((sec) => new Promise((ok) => { let som = 0, vorig = window.__spel.spel.t; const f = () => { const t = window.__spel.spel.t; som += t >= vorig ? t - vorig : t; vorig = t; if (som >= sec || !window.__spel.W.chez.wachtOpJan) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), sec);
  // de echte spellus, zelf gestapt (SwiftShader tekent een beeld per 20 s): de maten lopen naar de tafel
  for (let k = 0; k < 4; k++) await p.evaluate(() => { const s = window.__spel; s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; for (let i = 0; i < 160 && s.W.chez.wachtOpJan; i++) s.lus("test"); s.spel.geenBeeld = false; s.spel.vasteDt = null; });
  console.log("aan tafel:", await p.evaluate(() => { const s = window.__spel; return (s.W.aanTafel ?? []).map(({ w }) => w.m.naam + (w.zit ? " zit" : " staat") + " " + w.g.position.distanceTo(s.W.tafel.getWorldPosition(new s.THREE.Vector3())).toFixed(1) + " m").join(", ") + " | Jan komt: " + s.W.bewoners.bezig; }));
  console.log("kaart dicht:", !(await p.evaluate(() => window.__spel.W.chez.open)), "Jan onderweg:", await p.evaluate(() => window.__spel.W.bewoners.bezig));
  for (let i = 0; i < 40 && await p.evaluate(() => window.__spel.W.bewoners.bezig); i++) await st(3);
  console.log("borden op tafel:", await p.evaluate(() => window.__spel.W.chez.borden.length));
  console.log("slabak:", await p.evaluate(() => { const s = window.__spel, E = s.W.chez.__E; E.t = 26; const r = []; for (let i = 0; i < 6 && s.W.chez.fase !== "lepelen"; i++) { s.MISSIES.vrij[1](0.05); s.W.chez.stap(0.05); }
    r.push("fase " + s.W.chez.fase + ", Wim zit " + s.C.wim.zit); for (let t = 0; t < 4; t += 0.05) { s.MISSIES.vrij[1](0.05); } r.push("na 4 s: hap " + E.hap); return r.join(" | "); }));
  await p.evaluate(() => { const s = window.__spel, w = s.C.wim; s.spel.modus = "kijk"; const v = new s.THREE.Vector3(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y)); s.camera.position.copy(w.g.position).addScaledVector(v, 1.6).add(new s.THREE.Vector3(0.6, 1.3, 0)); s.camera.lookAt(w.g.position.clone().add(new s.THREE.Vector3(0, 0.9, 0))); });
  for (let i = 0; i < 3; i++) { await p.evaluate(() => { const s = window.__spel; for (let t = 0; t < 1.1; t += 0.05) { s.W.chez.stap(0.05); } }); }
  if (process.env.BEELD) { await p.waitForTimeout(1500); await p.screenshot({ path: "/tmp/lot/chez-wim.png", timeout: 240000 }); }   // beelden alleen met BEELD=1 (SwiftShader tekent traag)
  for (let k = 0; k < 20; k++) { const f = await p.evaluate(() => { const s = window.__spel; s.spel.modus = "vrij"; s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; for (let i = 0; i < 200 && s.W.chez.fase !== "leeg"; i++) s.lus("test"); s.spel.geenBeeld = false; s.spel.vasteDt = null; return s.W.chez.fase; }); if (f === "leeg") break; }   // de echte lus, in stukjes, tot de slabak leeg is
  console.log("leeg:", await p.evaluate(() => window.__spel.W.chez.fase + ", hap " + window.__spel.W.chez.__E.hap));
  await p.waitForTimeout(2500);   // de rekening klinkt 1,8 s na "leeg"
  await p.evaluate(() => { const s = window.__spel, b = s.W.chez.borden[0]; if (b) { s.camera.position.copy(b.position).add(new s.THREE.Vector3(0.6, 0.6, 0.6)); s.camera.lookAt(b.position); s.spel.modus = "kijk"; } });
  if (process.env.BEELD) { await p.waitForTimeout(3000); await p.screenshot({ path: "/tmp/lot/chez-bord.png", timeout: 240000 }); }
  // het blauwe bootje: ertegenaan lopen, het wiebelt, Jan zegt het (Bob 1-12)
  const boot = await p.evaluate(() => { const s = window.__spel, W = s.W, B = W.stemmen.boot, g = W.stalenBootje; W.stemmen.stap(0.05, null); const c = g.localToWorld(B.mid.clone()), uit = [];
    const zet = (afstand) => ({ x: c.x + afstand, z: c.z, v: 2 }); for (const [af, sec] of [[5, 0.5], [0.2, 0.5], [5, 5], [0.2, 0.5]]) { for (let t = 0; t < sec; t += 0.05) W.stemmen.stap(0.05, zet(af)); uit.push(+B.t.toFixed(2)); } return uit; });
  await p.waitForTimeout(1500); const log = await p.evaluate(() => window.__spel.W.zegLog);
  console.log("bootje wiebelt (tijd sinds bots):", JSON.stringify(boot)); console.log("zinnen:", JSON.stringify(log));
  const ok = ["wim-heerlijk", "rekening-120", "jan-niet-om", "jan-stabiel"].every((n) => log.includes(n)); console.log(ok ? "ok   alle vier de zinnen klinken" : "FOUT niet alle zinnen"); await b.close(); process.exit(ok ? 0 : 1); })();
