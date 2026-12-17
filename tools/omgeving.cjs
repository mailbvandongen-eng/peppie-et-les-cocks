// De testopzet van alle browserscripts in tools/, op één plek: playwright-core en Chrome vinden (Windows, Linux, Mac),
// de bestanden van de spelmap serveren onder http://spel.test/ (zonder server), de uitvoermap en de lanceer-opties.
//
//   const { lanceer, serveer, uitmap } = require("./omgeving.cjs");   // vanuit een submap: require("../omgeving.cjs")
//   const b = await lanceer();                         // Chrome via playwright, rustig (R22), SwiftShader of SPEL_GPU=1
//   const p = await b.newPage({ viewport: { width: 720, height: 460 } });
//   await serveer(p);                                  // http://spel.test/... = de bestanden uit de spelmap
//   const UIT = uitmap("kijk");                        // <tmp>/lot/kijk (bestaat daarna)
//
//   node tools/omgeving.cjs                            toont wat er gevonden is en in welke volgorde er gezocht wordt
//
// Omgeving:
//   PW_CORE of PLAYWRIGHT_CORE   pad naar playwright-core   (anders /root/tools/pw, dan gewoon require, <tmp>/node_modules, <spelmap>/node_modules)
//   PUPPETEER_CORE               pad naar puppeteer-core (alleen de greepbank)
//   CHROMIUM of CHROME           de browser                 (anders de vaste plek per platform, zie CHROME_PADEN)
//   SPEL_UIT                     de uitvoermap              (anders <tmp>/lot: op Linux /tmp/lot, op Windows %TEMP%\lot)
//   SPEL_GPU=1                   de echte videokaart (ANGLE/D3D11 op Windows) in plaats van SwiftShader: sneller tekenen, zelfde tellingen.
//                                Niet voor het textuurgeheugen: de NVIDIA kent geen ETC2/ASTC, dus KTX2 wordt daar anders uitgepakt dan op een telefoon.
//   GREEPBANK_RUSTIG=0           niet op lage prioriteit; GREEPBANK_KERNEN=n: hoeveel kernen (zie greepbank/rustig.cjs)
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, "..");
const LOT = path.resolve(process.env.SPEL_UIT ?? path.join(os.tmpdir(), "lot"));

/** Waar een module gezocht wordt, in volgorde: de omgevingsvariabelen, de vaste plekken (`extra`), gewoon require, <tmp>/node_modules, <spelmap>/node_modules. */
function moduleKandidaten(naam, { env = [], extra = [], omgeving = process.env, tmp = os.tmpdir(), root = ROOT } = {}) {
  return [...env.map((k) => omgeving[k]), ...extra, naam, path.join(tmp, "node_modules", naam), path.join(root, "node_modules", naam)].filter(Boolean);
}
/** De eerste kandidaat die te laden is; anders een duidelijke melding en eindcode 2. */
function vind(naam, opties = {}) {
  const lijst = moduleKandidaten(naam, opties);
  for (const p of lijst) { try { return require(p); } catch {} }
  console.error(`${naam} niet gevonden (gezocht: ${lijst.join(", ")})${opties.env?.length ? `: zet ${opties.env[0]} op het pad van ${naam}` : ""}`); process.exit(2);
}
const PW = { env: ["PW_CORE", "PLAYWRIGHT_CORE"], extra: ["/root/tools/pw/node_modules/playwright-core"] };   // /root/tools/pw: Bobs server
const PUPPETEER = { env: ["PUPPETEER_CORE"] };
let pwCache = null;
const playwright = () => (pwCache ??= vind("playwright-core", PW));
const puppeteer = () => vind("puppeteer-core", PUPPETEER);

/** De vaste plekken van Chrome/Chromium per platform (de eerste die bestaat wint). */
function chromePaden(platform = process.platform, omgeving = process.env) {
  if (platform === "win32") return [...["PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"].map((k) => omgeving[k] && path.win32.join(omgeving[k], "Google/Chrome/Application/chrome.exe").split("\\").join("/")),
    "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].filter((p, i, l) => p && l.indexOf(p) === i);
  if (platform === "darwin") return ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium"];
  return ["/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/snap/bin/chromium"];
}
/** CHROMIUM of CHROME, anders de eerste vaste plek die bestaat (null: niets gevonden). */
function zoekChrome({ platform = process.platform, omgeving = process.env, bestaat = fs.existsSync } = {}) {
  return omgeving.CHROMIUM || omgeving.CHROME || chromePaden(platform, omgeving).find((p) => bestaat(p)) || null;
}
const CHROME = zoekChrome();

/** De MIME-typen voor alles wat het spel en de hulppagina's laden. */
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css",
  ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".bin": "application/octet-stream", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".webp": "image/webp", ".ktx2": "image/ktx2", ".hdr": "application/octet-stream", ".mp3": "audio/mpeg", ".wasm": "application/wasm" };
const mime = (f) => MIME[path.extname(f).toLowerCase()] ?? "application/octet-stream";

/**
 * Serveer de bestanden van de spelmap onder `basis` (standaard http://spel.test), op een pagina of een context, zonder server.
 * Een pad dat op / eindigt krijgt index.html; wat er niet is (of een map is) wordt 404.
 *   map:     een andere map dan de spelmap (bv. tools/bomen)
 *   bestand: (pad in de url) => eigen bestand of null (dan gewoon uit de map); bv. WAAKHOND_SRC
 *   geladen: (bestand, bytes) => ... bij elk geleverd bestand (zwaar.cjs telt zo de download)
 */
// Zonder beeld (Bob 4-12): op deze server tekent de software-renderer (SwiftShader) tot 155 s over één beeld bij het zwembad; tests die alleen de
// spelregels meten, hoeven niets te zien. Dan tekent het spel niet (window.__zonderBeeld; src/main.js) en is een test minuten in plaats van uren.
// Tekenen blijft aan bij BEELD=1 of MOOI=1, bij scripts die altijd beelden maken (BEELDSCRIPTS), en met ZONDERBEELD=0. ZONDERBEELD=1 dwingt het af.
// Een test die toch één beeld wil, roept window.__spel.spel.teken() aan (tekent precies één beeld).
const BEELDSCRIPTS = new Set(["assets", "duiventil", "ezeltrap", "huis", "kant", "kwijt", "model", "portret", "rondje", "scope", "tafel", "telefoon", "verte", "zwembadtrap", "kijk", "omgeving", "budget", "livescope923"]);
function zonderBeeld(omgeving = process.env, script = process.argv[1]) {
  if (omgeving.ZONDERBEELD === "1") return true; if (omgeving.ZONDERBEELD === "0" || omgeving.BEELD || omgeving.MOOI) return false;
  return !BEELDSCRIPTS.has(path.basename(script ?? "", ".cjs")); }
function serveer(doel, { basis = "http://spel.test", map = ROOT, bestand = null, geladen = null } = {}) {
  if (zonderBeeld()) doel.addInitScript(() => { window.__zonderBeeld = true;
    // ook de pagina zelf niet laten samenstellen: zonder videokaart kost het wazige glas achter de knoppen (backdrop-filter) en elke animatie
    // bijna een hele kern per test. Het canvas onzichtbaar (er wordt toch niet getekend), effecten uit. Knoppen en hun maten blijven gewoon bestaan.
    const st = document.createElement("style"); st.textContent = "*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;animation:none!important;transition:none!important;filter:none!important;box-shadow:none!important}canvas{visibility:hidden!important}";
    const zet = () => (document.head ?? document.documentElement)?.appendChild(st); if (document.documentElement) zet(); else document.addEventListener("DOMContentLoaded", zet, { once: true }); });   /* het script draait vóór er een pagina is */
  return doel.route(basis.replace(/\/$/, "") + "/**", (r) => {
    let u = decodeURIComponent(new URL(r.request().url()).pathname); if (u.endsWith("/")) u += "index.html";
    const f = bestand?.(u) ?? path.join(map, u);
    let st = null; try { st = fs.statSync(f); } catch {}
    if (!st?.isFile()) return r.fulfill({ status: 404 });
    geladen?.(f, st.size);
    return r.fulfill({ body: fs.readFileSync(f), contentType: mime(f) });
  });
}

/** De uitvoermap (SPEL_UIT of <tmp>/lot), met een submap; bestaat daarna. */
function uitmap(...delen) { const m = path.join(LOT, ...delen); fs.mkdirSync(m, { recursive: true }); return m; }

/** De vlaggen voor het tekenen: SwiftShader (standaard, voorspelbaar en overal gelijk) of de echte videokaart (gpu, SPEL_GPU=1). */
const GL = (gpu = process.env.SPEL_GPU === "1", platform = process.platform) => gpu
  ? ["--use-gl=angle", ...(platform === "win32" ? ["--use-angle=d3d11"] : []), "--enable-gpu", "--ignore-gpu-blocklist"]
  : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
/** Linux als root (Bobs server) kan niet in de sandbox van Chrome. */
const SANDBOX = (platform = process.platform) => (platform === "linux" ? ["--no-sandbox"] : []);
/** Alle Chrome-vlaggen: sandbox, tekenen, stil, plus `extra`. */
const chromeArgs = (extra = [], { gpu } = {}) => [...SANDBOX(), ...GL(gpu), "--mute-audio", ...extra];

/**
 * Start Chrome via playwright: rustig (lage prioriteit en een deel van de kernen, regel R22; GREEPBANK_RUSTIG=0 zet het uit).
 *   args: extra vlaggen; gpu: true = de echte videokaart (standaard SPEL_GPU=1); de rest gaat door naar chromium.launchServer.
 * Via launchServer, zodat het Chrome-proces bekend is (rustig.cjs houdt het op Windows op lage prioriteit); b.close() sluit ook de server.
 */
async function lanceer({ args = [], gpu, ...opties } = {}) {
  const { chromium } = playwright();
  if (!CHROME) { console.error("geen Chrome/Chromium gevonden: zet CHROME of CHROMIUM (gezocht: " + chromePaden().join(", ") + ")"); process.exit(2); }
  const lanceerder = { launch: async (o) => { const srv = await chromium.launchServer(o), b = await chromium.connect(srv.wsEndpoint());
    b.process = () => srv.process(); const sluit = b.close.bind(b); b.close = async () => { await sluit().catch(() => {}); await srv.close().catch(() => {}); }; return b; } };
  return require("./greepbank/rustig.cjs").lanceer(lanceerder, { executablePath: CHROME, args: chromeArgs(args, { gpu }), ...opties });
}

module.exports = { ROOT, LOT, MIME, mime, serveer, zonderBeeld, BEELDSCRIPTS, uitmap, lanceer, playwright, puppeteer, vind, moduleKandidaten, CHROME, zoekChrome, chromePaden, GL, SANDBOX, chromeArgs, PW, PUPPETEER };

if (require.main === module) {   // node tools/omgeving.cjs: wat er gevonden is
  const rij = (naam, lijst, gevonden, env = []) => console.log(`${naam}:\n${env.filter((k) => !process.env[k]).map((k) => `    (${k} niet gezet)\n`).join("")}${lijst.map((p) => `  ${p === gevonden ? "→" : " "} ${p}`).join("\n")}`);
  const pwPad = moduleKandidaten("playwright-core", PW).find((p) => { try { require.resolve(p); return true; } catch { return false; } });
  rij("playwright-core (zoekvolgorde)", moduleKandidaten("playwright-core", PW), pwPad, PW.env);
  const ppPad = moduleKandidaten("puppeteer-core", PUPPETEER).find((p) => { try { require.resolve(p); return true; } catch { return false; } });
  rij("puppeteer-core (zoekvolgorde, alleen de greepbank)", moduleKandidaten("puppeteer-core", PUPPETEER), ppPad, PUPPETEER.env);
  rij(`Chrome (${process.env.CHROMIUM ? "CHROMIUM" : process.env.CHROME ? "CHROME" : "vaste plekken voor " + process.platform})`, process.env.CHROMIUM || process.env.CHROME ? [CHROME] : chromePaden(), CHROME);
  console.log(`uitvoermap: ${LOT}${process.env.SPEL_UIT ? " (SPEL_UIT)" : ""}\nChrome-vlaggen: ${chromeArgs().join(" ")}\nrustig: ${require("./greepbank/rustig.cjs").AAN ? "aan" : "uit"}`);
  if (!pwPad || !CHROME) process.exitCode = 2;
}
