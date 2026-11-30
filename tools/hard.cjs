// node tools/hard.cjs — alles heeft een harde kant: boten niet door de steiger, auto, kippen en maten niet door meubels
// Beelden: /tmp/lot/rij{1,2,3}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 720, height: 460 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("paul"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  // wacht tot er sec spelseconden voorbij zijn (ook als start() de klok op 0 zet)
  console.log(await p.evaluate(async () => { const s = window.__spel, W = s.W, D = W.domein, r = [];
    // 1. de groene boot recht op de middelste steiger af
    await s.start("groen"); const boot = W.groen.boot, SM = D.steigers.find((q) => q.naam === "midden"), doel = D.wereld(SM.x, 0, SM.z0 + 1.5);
    const naar = Math.atan2(doel.x - boot.position.x, doel.z - boot.position.z); W.groen.__zetYaw?.(naar); const start = boot.position.clone(), d0 = Math.hypot(boot.position.x - doel.x, boot.position.z - doel.z);
    const water = D.wereld(0, 0, 1).sub(D.wereld(0, 0, 0)).normalize(), uit = Math.atan2(water.x, water.z); W.groen.__zetYaw?.(uit); let door = 0; s.invoer.toets.KeyW = true;
    for (let i = 0; i < 160; i++) s.MISSIES.groen[1](0.05);   // eerst het water op
    const uitGevaren = boot.position.distanceTo(start); const naar2 = Math.atan2(doel.x - boot.position.x, doel.z - boot.position.z); W.groen.__zetYaw?.(naar2);
    for (let i = 0; i < 500; i++) { s.MISSIES.groen[1](0.05); if (!W.rompVrij(boot, boot.position.x, boot.position.z, naar2, 0.3)) door++; } s.invoer.toets.KeyW = false;
    r.push("groene boot: eerst " + uitGevaren.toFixed(1) + " m het water op");
    r.push("groene boot: " + door + " stappen met de romp in de steiger of de kant (moet 0 zijn), afstand tot de steiger " + Math.hypot(boot.position.x - doel.x, boot.position.z - doel.z).toFixed(1) + " m (bij de start " + d0.toFixed(1) + " m, gevaren " + boot.position.distanceTo(start).toFixed(1) + " m)");
    // 2. auto, kippen en een maat bij meubels
    const tafel = W.tafel.getWorldPosition(new s.THREE.Vector3()); r.push("kip mag in de tafel: " + s.kippen.mag(tafel.x, tafel.z));
    const stoel = W.blokken.find((k) => k.x1 - k.x0 < 1.2); if (stoel) { const cx = (stoel.x0 + stoel.x1) / 2, cz = (stoel.z0 + stoel.z1) / 2; r.push("kip mag in een meubel: " + s.kippen.mag(cx, cz) + ", maat botst met dat meubel: " + W.botst(cx, cz, null, s.C.dave)); }
    r.push("iemand bij Dave: " + W.iemandBij(s.C.dave.g.position.x, s.C.dave.g.position.z) + ", niemand op 50 m: " + !W.iemandBij(tafel.x + 50, tafel.z + 50));
    return r.join("\n"); }));
  await b.close(); })();
