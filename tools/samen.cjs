// node tools/samen.cjs — samen spelen: dit spel is Bob. Wim is eerst een bot; dan meldt een proefspeler zich aan als Wim via
// talk.bobvindt.nl, loopt naast Bob en zegt iets: Wims figuur volgt hem (extern), het bericht staat in de chat. Een tweede
// Bob wordt geweigerd (bezet). Na het uitloggen is Wim weer een bot. Beeld: /tmp/lot/samen.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const WebSocket = require("/root/apps/steigertalk/node_modules/ws");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1000, height: 650 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/?kamer=test" + (process.env.MOOI ? "" : "&snel"));   /* vaste kamer: de test verbindt zelf ook met kamer test */ await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const wachtOp = (f, arg) => p.waitForFunction(f, arg, { timeout: 600000, polling: 500 });
  await wachtOp(() => window.__spel.spel.t > 0.3 && window.__spel.W.samen.verbonden);
  console.log("vooraf (bots zichtbaar):", await p.evaluate(() => ["paul", "dave", "wim"].map((n) => `${n}=${window.__spel.C[n].g.visible}/${!!window.__spel.C[n].extern}`).join(" ")));
  const wim = new WebSocket("wss://talk.bobvindt.nl/ws?naam=wim&kamer=test"); await new Promise((ok) => wim.on("open", ok));
  const bob = await p.evaluate(() => { const q = window.__spel.peppie.g.position; return [q.x, q.y, q.z]; });
  const stand = setInterval(() => wim.send(JSON.stringify({ soort: "stand", p: [bob[0] + 1.6, bob[1], bob[2] + 0.4], yaw: 0, houding: "Idle_Talking_Loop", talk: false })), 150);
  await wachtOp(() => window.__spel.C.wim.extern); wim.send(JSON.stringify({ soort: "chat", tekst: "Proost Bob! Ik heb Fristi." }));
  await wachtOp(() => document.querySelector("#chat").textContent.length > 0);
  const t0 = await p.evaluate(() => window.__spel.spel.t); await wachtOp((t0) => window.__spel.spel.t > t0 + 0.3, t0);
  console.log("Wim online:", await p.evaluate(() => { const s = window.__spel, w = s.C.wim.g.position, b = s.peppie.g.position; return `extern=${s.C.wim.extern} afstand=${Math.hypot(w.x - b.x, w.z - b.z).toFixed(2)}`; }), "| chat:", await p.evaluate(() => document.querySelector("#chat").textContent), "| 💬", await p.evaluate(() => document.querySelector("#chatKnop").dataset.n));
  await p.screenshot({ path: "/tmp/lot/samen.png", timeout: 180000 });
  const bob2 = new WebSocket("wss://talk.bobvindt.nl/ws?naam=bob&kamer=test"); console.log("tweede Bob:", await new Promise((ok) => bob2.on("close", (c, r) => ok(`${c} ${r}`))));
  clearInterval(stand); wim.close(); await wachtOp(() => !window.__spel.C.wim.extern).catch(() => {});
  console.log("Wim uitgelogd:", await p.evaluate(() => `extern=${!!window.__spel.C.wim.extern} zichtbaar=${window.__spel.C.wim.g.visible}`));
  await b.close(); })();
