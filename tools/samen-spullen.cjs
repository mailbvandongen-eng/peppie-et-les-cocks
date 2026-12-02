// node tools/samen-spullen.cjs — samen spelen met spullen (Bob 1-12): wat jij neerzet wordt gemeld (W.samen.spul), en wat een ander
// neerlegde, komt bij jou op die plek (stoel en schep). De server zelf: zie de proef in de PR (twee spelers en een latere derde).
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".webp": "image/webp", ".mp3": "audio/mpeg", ".ktx2": "image/ktx2" };
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 720, height: 460 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 2400000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const r = await p.evaluate(() => { const s = window.__spel, W = s.W, f = W.fys, gemeld = []; W.samen.spul = (id, w) => gemeld.push([id, w.length]);
    const d = f.dingen[0]; f.pak(d); for (let i = 0; i < 6; i++) f.stap(0.05, { pos: s.loop.pos, yaw: 0 }); f.laatLos(false, 0); for (let i = 0; i < 160; i++) f.stap(0.05, { pos: s.loop.pos.clone().add(new s.THREE.Vector3(30, 0, 0)), yaw: 0 });
    // een ander legt dezelfde stoel 3 m verder
    const w = [d.body.position.x + 3, d.body.position.y, d.body.position.z, 0, 0, 0, 1], ok = f.zetVanAnder(d.id, w); for (let i = 0; i < 40; i++) f.stap(0.05, { pos: s.loop.pos.clone().add(new s.THREE.Vector3(30, 0, 0)), yaw: 0 });
    const V_ = W.spullen.voeren, sw = [2, 1, -3, 0.5], sok = V_.zetSchepVanAnder(sw), sp = W.spullen.voeren.delen.schep.parent.position;
    return { gemeld, id: d.id, ok, verschil: +Math.abs(d.body.position.x - w[0]).toFixed(3), nagemeld: gemeld.filter((g) => g[0] === d.id).length, sok, schep: [sp.x, sp.z] }; });
  console.log(JSON.stringify(r));
  moet(r.gemeld.some((g) => g[0] === r.id && g[1] === 7), "wat jij neerzet, wordt gemeld");
  moet(r.ok && r.verschil < 0.05 && r.nagemeld === 1, "wat een ander neerlegde, staat bij jou daar (en wordt niet teruggemeld)");
  moet(r.sok && r.schep[0] === 2 && r.schep[1] === -3, "ook de schep");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
