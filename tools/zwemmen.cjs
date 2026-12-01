// node tools/zwemmen.cjs — knoppen bij het bad, bommetje, schoolslag, duiken, eruit, vissen loslaten. Beelden: /tmp/lot/zwem-*.png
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
  const st = (m, sec) => p.evaluate(([m, sec]) => { const s = window.__spel; for (let t = 0; t < sec; t += 0.05) s.MISSIES[m][1](0.05); }, [m, sec]);
  const knop = () => p.evaluate(() => [document.querySelector("#knopA").dataset.t ?? null, document.querySelector("#knopA").hidden, document.querySelector("#knopB").dataset.t ?? null, document.querySelector("#vecht").hidden]);
  // aan de rand van het bad
  await p.evaluate(() => { const s = window.__spel, Z = s.W.domein.zwembad, q = s.W.domein.wereld(Z.x, 0, Z.z - Z.d / 2 - 0.6); s.loop.pos.set(q.x, 0, q.z); for (let i = 0; i < 4; i++) s.MISSIES.vrij[1](0.05); });
  console.log("aan de rand [A, A verborgen, B, vecht verborgen]:", await knop());
  // vissen in de emmer en loslaten
  await p.evaluate(() => { const s = window.__spel; s.W.zwem.inEmmer({ soort: "Blackbass", lengte: 0.38 }); s.W.zwem.inEmmer({ soort: "Karper", lengte: 0.7 }); s.MISSIES.vrij[1](0.05); });
  console.log("met vissen in de emmer:", await knop()); await p.evaluate(() => { const s = window.__spel; s.invoer.Atik = true; s.MISSIES.vrij[1](0.05); s.invoer.Atik = false; });
  console.log("vissen in het bad:", await p.evaluate(() => window.__spel.W.zwem.vissen.length));
  // bommetje
  await p.evaluate(() => { const s = window.__spel; s.invoer.Atik = true; s.MISSIES.vrij[1](0.05); s.invoer.Atik = false; }); console.log("modus:", await p.evaluate(() => window.__spel.spel.modus + " / " + window.__spel.W.zwem.fase));
  await st("zwem", 0.45); await p.screenshot({ path: "/tmp/lot/zwem-bommetje.png", timeout: 240000 }); console.log("in de lucht:", await p.evaluate(() => window.__spel.W.zwem.fase));
  await st("zwem", 2.5); console.log("na de plons:", await p.evaluate(() => window.__spel.W.zwem.fase));
  // schoolslag
  await p.evaluate(() => { window.__spel.invoer.toets.KeyW = true; }); await st("zwem", 2.2); await p.screenshot({ path: "/tmp/lot/zwem-schoolslag.png", timeout: 240000 }); await p.evaluate(() => { window.__spel.invoer.toets.KeyW = false; });
  console.log("zwemmen [A, -, B]:", await knop());
  await p.evaluate(() => { const s = window.__spel; s.invoer.Atik = true; s.MISSIES.zwem[1](0.05); s.invoer.Atik = false; }); await st("zwem", 1.5); await p.screenshot({ path: "/tmp/lot/zwem-onder.png", timeout: 240000 }); console.log("onder water, knop:", await knop());
  await p.evaluate(() => { const s = window.__spel; s.invoer.Atik = true; s.MISSIES.zwem[1](0.05); s.invoer.Atik = false; }); await st("zwem", 1.5);
  // naar de rand en eruit
  await p.evaluate(() => { const s = window.__spel; s.invoer.toets.KeyS = true; }); await st("zwem", 4); await p.evaluate(() => { window.__spel.invoer.toets.KeyS = false; }); console.log("aan de rand in het water:", await knop());
  await p.evaluate(() => { const s = window.__spel; s.invoer.Btik = true; s.MISSIES.zwem[1](0.05); s.invoer.Btik = false; }); await st("zwem", 1.6); console.log("eruit:", await p.evaluate(() => window.__spel.spel.modus));
  console.log("na het eruit klimmen:", await p.evaluate(() => { const s = window.__spel, p0 = s.loop.pos.clone(); s.invoer.toets.KeyS = true; for (let i = 0; i < 30; i++) s.MISSIES[s.spel.modus][1](0.05); s.invoer.toets.KeyS = false;
    return "modus " + s.spel.modus + ", in het bad: " + s.W.zwem.inBad(p0, 0) + ", gelopen " + s.loop.pos.distanceTo(p0).toFixed(2) + " m (moet > 0 zijn: niet vast)"; }));
  console.log("het bad in lopen:", await p.evaluate(() => { const s = window.__spel, Z = s.W.domein.zwembad, q = s.W.domein.wereld(Z.x, 0, Z.z); s.loop.pos.set(q.x, 0, q.z); s.MISSIES.vrij[1](0.05); return "modus " + s.spel.modus + " / " + s.W.zwem.fase; }));
  await p.screenshot({ path: "/tmp/lot/zwem-eruit.png", timeout: 240000 }); await b.close(); })();
