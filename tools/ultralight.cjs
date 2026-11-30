// node tools/ultralight.cjs — Wim wisselt van hengel en tikt zijn ultralight overboord. Beelden: /tmp/lot/ultralight-*.png
// Beelden: /tmp/lot/rij{1,2,3}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 720, height: 460 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("wim"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  // wacht tot er sec spelseconden voorbij zijn (ook als start() de klok op 0 zet)
  await p.evaluate(async () => { const s = window.__spel, eb = s.eigenBoot(); await s.start("belly", { boot: eb }); const k = s.W.kolken[0]; s.belly.pos.set(k[0], 0, k[1]); for (let i = 0; i < 6; i++) s.MISSIES.belly[1](0.05); });
  await p.waitForTimeout(4000); await p.screenshot({ path: "/tmp/lot/ultralight-voor.png", timeout: 240000 });
  console.log("knop B:", await p.evaluate(() => [document.querySelector("#knopB").dataset.t ?? document.querySelector("#knopB").textContent, !document.querySelector("#knopB").hidden]));
  console.log(await p.evaluate(() => { const s = window.__spel, r = []; const zichtbaar = () => s.wimHengels.map((h) => h.g.visible);
    r.push("voor: actief " + s.wimH.actief + ", ultralight " + s.wimH.ultralight + ", zichtbaar " + zichtbaar());
    s.invoer.Btik = true; s.MISSIES.belly[1](0.05); s.invoer.Btik = false; r.push("na wissel: actief " + s.wimH.actief + ", valt " + !!s.wimH.val);
    let t = 0; while (s.wimH.val && t < 5) { s.MISSIES.belly[1](0.05); t += 0.05; } r.push("in het water na " + t.toFixed(2) + " s, ultralight weg: " + !s.wimH.ultralight + ", zichtbaar " + zichtbaar());
    s.invoer.Btik = true; s.MISSIES.belly[1](0.05); s.invoer.Btik = false; r.push("nog eens wisselen: actief " + s.wimH.actief + " (geen 2 meer)"); return r.join("\n"); }));
  await p.waitForTimeout(3000); await p.screenshot({ path: "/tmp/lot/ultralight-na.png", timeout: 240000 }); await b.close(); })();
