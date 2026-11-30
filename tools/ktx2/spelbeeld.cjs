// node tools/ktx2/spelbeeld.cjs <uitmap> <naam[:afstand[:hoogte]]> ... [--pc] [--iphone] [--namen] [--oud <map met de originele assets>]
// Schermafdrukken in het spel zelf, van dichtbij bij een object (op naam in de scene, bv. vakantieboot, wim, teckel-1-zwart, plant-groot),
// om vóór en na de KTX2-omzetting naast elkaar te leggen. Camera: afstand × de grootte van het object, schuin van voren en iets van boven.
// Telefoonstand (430 × 932, aanraakscherm) tenzij --pc (960 × 600). --iphone: KTX2 als op een iPhone (ETC/ASTC). --namen: alleen de namen tonen.
// Rustig: lage prioriteit, één headless Chrome. De lokale server (127.0.0.1:8080) moet draaien.
const path = require("path"), fs = require("fs"), os = require("os");
const PW = process.env.PLAYWRIGHT_CORE ?? path.join(os.tmpdir(), "claude/e8776558374a48e5/29bd7a28-667b-4b8c-b091-ff0391000952/scratchpad/blik/node_modules/playwright-core");
const { chromium } = require(PW), rustig = require("../greepbank/rustig.cjs");
const arg = process.argv.slice(2), vlag = (k) => { const i = arg.indexOf(k); if (i < 0) return false; arg.splice(i, 1); return true; };
{ const i = arg.indexOf("--oud"); if (i >= 0) arg.splice(i, 2); }
const pc = vlag("--pc"), iphone = vlag("--iphone"), namen = vlag("--namen"), [UIT, ...DOEL] = arg; fs.mkdirSync(UIT, { recursive: true });
(async () => {
  let server;
  const b = await rustig.lanceer({ launch: async (o) => { server = await chromium.launchServer(o); const x = await chromium.connect(server.wsEndpoint()); x.process = () => server.process(); return x; } },
    { executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--mute-audio"] });
  try {
    const ctx = await b.newContext(pc ? { viewport: { width: 960, height: 600 } } : { viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    if (iphone) await ctx.addInitScript(() => { const G = WebGL2RenderingContext.prototype, ge = G.getExtension, gs = G.getSupportedExtensions, V = /s3tc|bptc|rgtc/i;
      G.getExtension = function (n) { return V.test(n) ? null : ge.call(this, n); }; G.getSupportedExtensions = function () { return gs.call(this).filter((n) => !V.test(n)); }; });
    const OUD = (() => { const i = process.argv.indexOf("--oud"); return i < 0 ? null : process.argv[i + 1]; })();   // --oud <map>: .glb's (en losse plaatjes) uit die map, voor de "voor"-meting
    if (OUD) await ctx.route(/\/assets\/.*\.(glb|ktx2|jpg)(\?|$)/, (r) => { const rel = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/assets\//, ""), f = path.join(OUD, rel);
      if (fs.existsSync(f)) r.fulfill({ body: fs.readFileSync(f), contentType: "application/octet-stream" }); else r.continue(); });
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.log("FOUT", e.message.slice(0, 200))); p.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text().slice(0, 200)); });
    await p.goto("http://127.0.0.1:8080/?z=" + Date.now()); await p.waitForSelector("#menu:not([hidden])", { timeout: 600000 });
    await p.evaluate(() => document.querySelector("[data-missie=vrij]").click()); await p.waitForTimeout(3000);
    if (namen) { console.log(await p.evaluate(() => { const s = window.__spel, sc = s.scene ?? s.W.autos.rav4.parent, n = new Set(); sc.traverse((o) => { if (o.name && o.parent && (o.parent === sc || o.parent.parent === sc || o.parent.parent?.parent === sc)) n.add(o.name); }); return [...n].join(", "); })); return; }
    await p.evaluate(() => { const s = window.__spel; s.spel.modus = "kijk"; for (const e of document.querySelectorAll("#hud, .hud, #knoppen, #joystick")) e.style.display = "none"; });
    for (const d of DOEL) {
      const [naam, af = "1.3", hoog = "0.35"] = d.split(":");
      const ok = await p.evaluate(([naam, af, hoog]) => { const s = window.__spel, T = s.THREE, sc = s.scene ?? s.W.autos.rav4.parent; const o = sc.getObjectByName(naam); if (!o) return false;
        const bx = new T.Box3().setFromObject(o), m = bx.getSize(new T.Vector3()), c = bx.getCenter(new T.Vector3()), r = Math.max(m.x, m.y, m.z);
        const kant = new T.Vector3(0.75, 0, 0.65).normalize(); const oog = c.clone().addScaledVector(kant, r * af); oog.y = c.y + r * hoog;
        s.camera.position.copy(oog); s.camera.lookAt(c); s.camera.updateMatrixWorld(); s.zon.target.position.copy(c); s.zon.position.copy(c).add(new T.Vector3(40, 70, 25));
        window.__vast = { p: oog.clone(), c: c.clone() }; return true; }, [naam, +af, +hoog]);
      if (!ok) { console.log(naam, "niet gevonden"); continue; }
      await p.waitForTimeout(2500);
      await p.evaluate(() => { const s = window.__spel; s.camera.position.copy(window.__vast.p); s.camera.lookAt(window.__vast.c); });
      await p.screenshot({ timeout: 300000, path: path.join(UIT, `${d.replace(/[:.]/g, "_")}${pc ? "-pc" : "-tel"}.png`) }); console.log(d);
    }
  } finally { await b.close().catch(() => {}); await server?.close().catch(() => {}); }
})();
