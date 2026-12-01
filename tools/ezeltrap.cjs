// node tools/ezeltrap.cjs — achter de ezel langs (Bob 1-12): hij trapt, je vliegt ondersteboven, ligt, en krabbelt op; de ezel heeft geen deken meer.
// Beelden: /tmp/lot/trap-*.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".webp": "image/webp", ".mp3": "audio/mpeg", ".ktx2": "image/ktx2" };
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel"); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const deken = await p.evaluate(() => { let n = 0; window.__spel.W.weide.ezel.g.traverse((o) => { if (o.isMesh && o.material.vertexColors) n++; }); return n; });
  moet(deken === 0, "de ezel heeft geen deken (" + deken + ")");
  const stap = (sec, foto) => p.evaluate(([sec]) => { const s = window.__spel, uit = []; for (let t = 0; t < sec; t += 0.05) { s.MISSIES.vrij[1](0.05); s.W.weide.stap(0.05, { x: s.loop.pos.x, z: s.loop.pos.z, v: 0 }); } return { trap: !!s.loop.trap, t: s.loop.trap?.t ?? null, pos: [s.loop.pos.x, s.loop.pos.z], trappen: s.W.weide.trappen, ezel: s.W.weide.ezel.toestand }; }, [sec]);
  // achter de ezel zetten: de ezel staat stil (staan), 1,4 m achter zijn staart
  const begin = await p.evaluate(() => { const s = window.__spel, e = s.W.weide.ezel; e.toestand = "staan"; e.wacht = 99; s.W.weide.ezel.g.updateMatrixWorld(true);
    const f = new s.THREE.Vector3(Math.sin(e.g.rotation.y), 0, Math.cos(e.g.rotation.y)), q = e.g.position.clone().addScaledVector(f, -1.4); s.loop.pos.set(q.x, s.W.vloer(q.x, q.z), q.z); s.loop.yaw = e.g.rotation.y + Math.PI / 2; return [q.x, q.z]; });
  let r = await stap(0.5); console.log(JSON.stringify(r)); moet(r.ezel === "trap" || r.trap, "de ezel trapt als je achter hem staat");
  r = await stap(0.45); console.log(JSON.stringify(r)); moet(r.trap && r.trappen === 1, "je bent geraakt");
  await p.screenshot({ path: "/tmp/lot/trap-vlucht.png", timeout: 300000 });
  r = await stap(1.0); const weg = Math.hypot(r.pos[0] - begin[0], r.pos[1] - begin[1]); console.log(JSON.stringify(r), "weg", weg.toFixed(2)); moet(weg > 1.5, "je vliegt weg (" + weg.toFixed(1) + " m)");
  await p.screenshot({ path: "/tmp/lot/trap-lig.png", timeout: 300000 });
  r = await stap(2.0); await p.screenshot({ path: "/tmp/lot/trap-op.png", timeout: 300000 });
  r = await stap(2.0); console.log(JSON.stringify(r)); moet(!r.trap, "je krabbelt weer op en loopt verder");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
