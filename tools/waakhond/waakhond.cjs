#!/usr/bin/env node
// node tools/waakhond/waakhond.cjs [--scenario naam,naam] [--snel] [--uit map] [--lijst]
// De waakhond: speelt het spel in één onzichtbare Chrome en controleert bij elk beeld vaste regels (zie README.md).
// Hij verandert niets aan het spel; hij leest window.__spel en stuurt alleen invoer. Rapport: rapport.md + rapport.json (+ een
// schermafdruk per nieuwe fout) in de uitvoermap. Eindcode 0 = niets gevonden, 1 = fouten gevonden, 2 = de waakhond zelf liep vast.
// Omgeving (zelfde als tools/test.cjs, tools/assets.cjs en de greepbank): PW_CORE (pad naar playwright-core), CHROMIUM of CHROME (de browser),
// MOOI=1 (zonder ?snel), SPEL_URL (een draaiende server gebruiken in plaats van de bestanden rechtstreeks), WAAKHOND_UIT (uitvoermap).
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, "../..");
const arg = process.argv.slice(2), heeft = (n) => arg.includes(n), waarde = (n) => { const i = arg.indexOf(n); return i >= 0 ? arg[i + 1] : null; };
const ALLE = ["rondlopen", "krat", "wim", "boot", "pellets", "vissen", "proost", "zeil", "drinken", "halibut", "halibutStop", "samenBoot", "praten", "stoelBreekt", "stoelBreektKuip", "visVast", "zitten", "nicoleNet", "badmeester", "beverrat"];
if (heeft("--help") || heeft("-h")) { console.log(fs.readFileSync(path.join(__dirname, "README.md"), "utf8")); process.exit(0); }
if (heeft("--lijst")) { console.log(ALLE.join("\n")); process.exit(0); }
const ZELF = heeft("--zelftest"), KIES = ZELF ? ["zelftest"] : (waarde("--scenario") ?? ALLE.join(",")).split(",").map((s) => s.trim()).filter(Boolean), SNEL = heeft("--snel");
for (const k of KIES) if (!ALLE.includes(k) && !ZELF) { console.error(`onbekend scenario: ${k} (kies uit ${ALLE.join(", ")})`); process.exit(2); }
const UIT = path.resolve(waarde("--uit") ?? process.env.WAAKHOND_UIT ?? path.join(os.tmpdir(), "lot", "waakhond")); fs.mkdirSync(UIT, { recursive: true });
for (const f of fs.readdirSync(UIT)) if (/\.png$|^rapport\.(md|json)$/.test(f)) fs.unlinkSync(path.join(UIT, f));

const pw = (() => { for (const p of [process.env.PW_CORE, process.env.PLAYWRIGHT_CORE, "playwright-core", "/root/tools/pw/node_modules/playwright-core", path.join(os.tmpdir(), "node_modules/playwright-core"), path.join(ROOT, "node_modules/playwright-core")].filter(Boolean)) { try { return require(p); } catch {} }
  console.error("playwright-core niet gevonden: zet PW_CORE op het pad van playwright-core"); process.exit(2); })();
const CHROME = process.env.CHROMIUM ?? process.env.CHROME ?? ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => fs.existsSync(p));
// SPEL_GPU=1: de echte videokaart (ANGLE/D3D11 op Windows, standaard ANGLE op Linux/Mac) in plaats van SwiftShader: veel sneller tekenen, zelfde tellingen.
// Niet voor het textuurgeheugen: de NVIDIA kent geen ETC2/ASTC, dus KTX2 wordt daar anders uitgepakt dan op een telefoon (gemeten 116 i.p.v. 68 MB). De budgettest tekent toch al leeg: daar wint SPEL_GPU niets.
const GL = process.env.SPEL_GPU === "1" ? ["--use-gl=angle", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : []), "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".png": "image/png", ".mp3": "audio/mpeg", ".css": "text/css", ".ktx2": "image/ktx2", ".bin": "application/octet-stream", ".wasm": "application/wasm" };
const BASIS = (process.env.SPEL_URL ?? "http://spel.test/").replace(/\/?$/, "/"), ADRES = BASIS + (process.env.MOOI ? "?" : "?snel&") + "kamer=waakhond";
const PAGINA = fs.readFileSync(path.join(__dirname, "pagina.js"), "utf8"), SCENARIOS = fs.readFileSync(path.join(__dirname, "scenarios.js"), "utf8");

// waar je in de code moet zoeken, per regel (een eerste wegwijzer; de echte oorzaak staat in het rapport van de ronde)
const WAAR = {
  zit: "src/main.js plekken() en w.terug (r. ± 134-139), src/vechten.js krijgt(), src/zitten.js begin(), src/main.js stapBelly (peppie op bb.zit)",
  "vloer-voet": "src/main.js W.vloer (r. ± 133), src/domein.js opSteiger/opVlak, src/main.js stapLopen (loop.pos.y)",
  "vloer-zicht": "src/domein.js steiger(): op() geeft het midden van het dek (DEK), niet de bovenkant; vlakken[] voor tegels en terras; W.extraVloer (zeil)",
  "vloer-dier": "src/kippen.js / src/teckels.js (grond = W.vloer)", "vloer-ding": "src/fysica.js (hoogteveld = alleen W.hoogte), src/spullen.js (pellets, zeil), src/teckels.js drolOp",
  verspringen: "src/main.js volgMaat (d > 25 → direct erheen), w.terug(direct), start()/kiesSpeler", water: "src/main.js stapBelly/uitstappen, src/vechten.js stapMaat (duw)",
  boten: "src/main.js W.botsBoot (je eigen boot is één cirkel van 0,7 m om zijn midden)", "in-hand": "src/main.js stapVrij (dragen: armen naar draagPlek), src/leven.js (drank), src/main.js houdHengel/bellyHengel",
  "door-lijf": "src/fysica.js draagPlek, src/main.js houdHengel/bellyHengel, src/leven.js", "in-meubel": "src/stoelbreuk.js uitstap/hard (na het doorzakken), src/main.js W.botst/W.blokken", "drank-kantel": "src/leven.js stap() (kantel, rotation.set)", paginafout: "zie de stapel bij de fout",
  zweeft: "wie het laatst vasthield: src/leven.js (drank; ruimOp/los: wie niet meer gestapt wordt), src/main.js proostMet/stapVrij (jouw proost), src/zitten.js, src/steigertalk.js, src/dave.js (bier), src/voeren.js (halibut-fles, schep: opruimen), src/fysica.js (losse spullen)",
  "slok-mond": "src/leven.js (aan de mond: aanLip), src/mensen.js lippen() (de mond gemeten op het gezicht)",
  "na-handeling": "src/main.js stapVrij (proostT, peppie.eigen), src/voeren.js (act, voer.inHand, opruimen)",
  "zit-stoel": "src/zitten.js zetOpStoel/zittingVan (de zitting gemeten op het model), src/mensen.js billen(); het model zelf: voorkant naar +z (tools/meubels/maak.py, meubels.json extra)", "door-stoel": "src/zitten.js zetOpStoel (rugAchter: hoe ver de rug achter de billen zit), het model (gedraaid? knoop 'zit'?)", "voet-stoel": "src/zitten.js zetOpStoel; zitting te hoog of te laag voor dit personage",
};
const UITLEG = { zit: "wie zit heeft een zitting onder zijn billen (zitvlak binnen 3 cm; niet op de grond of het water)", "vloer-voet": "voeten tegen W.vloer (± 2 cm; geen beeld erdoor, niet 0,5 s erboven)", "vloer-zicht": "W.vloer klopt met het zichtbare oppervlak onder de voet (± 2 cm)",
  "vloer-dier": "pootjes van kippen en teckels tegen de vloer (± 2 cm)", "vloer-ding": "onderkant van stilliggende voorwerpen, hoopjes en pellets tegen de vloer (± 2 cm)", verspringen: "niemand verspringt meer dan 1 m in één beeld (behalve bij een overgang)",
  water: "niemand zit of staat op het water zonder boot", boten: "geen twee boten door elkaar (meer dan 5 cm)", "in-hand": "wat iemand vasthoudt zit in zijn hand (handpalm binnen 4 cm)", "door-lijf": "wat iemand vasthoudt steekt niet door zijn lijf (meer dan 1,5 cm)",
  "drank-kantel": "drank in de hand kantelt niet meer dan 20° (behalve tijdens een slok)", "slok-mond": "op het diepst van een slok zit de opening van de fles of het blik op de lippen (hooguit 3 cm van de mond, zelf gemeten op het gezicht)", paginafout: "geen paginafouten",
  "in-meubel": "wie staat, staat niet in een stoel, fauteuil of kapotte stoel (hun oppervlak hooguit 3 cm in lijf of benen)",
  zweeft: "een los voorwerp buiten een hand en buiten het water staat op iets (onderkant hooguit 2 cm erboven, niet langer dan 1 s)", "na-handeling": "wie vrij rondloopt, heeft na een handeling niets meer in zijn hand (0,5 s)",
  "zit-stoel": "scenario zitten (R30): de billen hooguit 3 cm boven of in de zitting van de stoel", "door-stoel": "scenario zitten (R30): de stoel steekt nergens meer dan 1,5 cm in het lijf", "voet-stoel": "scenario zitten (R30): wie op een stoel zit, heeft beide voeten op de vloer (-2 tot +2,5 cm)" };

(async () => {
  const t0 = Date.now();
  if (!CHROME) { console.error("geen Chrome/Chromium gevonden: zet CHROME of CHROMIUM"); process.exit(2); }
  const ARGS = [...(process.platform === "linux" ? ["--no-sandbox"] : []), ...GL, "--mute-audio"];
  const rustig = (() => { try { return require("../greepbank/rustig.cjs"); } catch { return null; } })();   // lage prioriteit en de helft van de kernen (R22): wie achter de pc zit, merkt er niets van
  const lanceer = { launch: async (o) => { const b = await pw.chromium.launch(o); b.process = () => ({ pid: chromePid() }); return b; } };
  const b = await (rustig ? rustig.lanceer(lanceer, { executablePath: CHROME, args: ARGS }) : pw.chromium.launch({ executablePath: CHROME, args: ARGS }));
  const ronde = { begon: new Date().toISOString(), snel: SNEL, adres: ADRES, chrome: CHROME, scenarios: [], fouten: [], notities: [], paginafouten: [], console: [], log: [] };
  let mislukt = false;
  try {
    for (const naam of KIES) {
      const ts = Date.now(); process.stdout.write(`${naam}: laden… `);
      const ctx = await b.newContext({ viewport: { width: 640, height: 360 } }), p = await ctx.newPage();
      await p.addInitScript(PAGINA);
      await p.route("**/talk.bobvindt.nl/**", (r) => r.abort());
      if (!process.env.SPEL_URL) await p.route("http://spel.test/**", (r) => { let f = decodeURIComponent(new URL(r.request().url()).pathname); if (f.endsWith("/")) f += "index.html"; f = process.env.WAAKHOND_SRC && f.startsWith("/src/") ? path.join(process.env.WAAKHOND_SRC, f.slice(5)) : path.join(ROOT, f);   /* WAAKHOND_SRC: een andere map src/ (bv. een kopie van vóór een reparatie) */
        r.fulfill(fs.existsSync(f) && fs.statSync(f).isFile() ? { body: fs.readFileSync(f), contentType: T[path.extname(f).toLowerCase()] ?? "application/octet-stream" } : { status: 404 }); });
      p.on("pageerror", (e) => ronde.paginafouten.push({ scenario: naam, t: null, tekst: e.message.slice(0, 400), stapel: "", n: 1, bron: "pageerror" }));
      p.on("console", (m) => { if (m.type() !== "error") return; const t = m.text(); if (/Failed to load resource|ERR_FAILED|ERR_ABORTED/.test(t)) return; if (!ronde.console.some((c) => c.tekst === t.slice(0, 300))) ronde.console.push({ scenario: naam, tekst: t.slice(0, 300) }); });
      for (let poging = 0; ; poging++) { try { await p.goto(ADRES, { timeout: 300000, waitUntil: "domcontentloaded" }); break; } catch (e) { if (poging >= 1) throw e; } }   // een drukke pc: ruim wachten, één keer opnieuw
      await p.waitForFunction(() => !!window.__spel, null, { timeout: 900000, polling: 500 });
      const st = await p.evaluate(() => window.__waak.start()); if (!st.lijf) ronde.log.push("lijf.js (greepbank) niet geladen: de controle 'door-lijf' is overgeslagen");
      await p.evaluate(SCENARIOS); process.stdout.write(`spelen… `);
      if (waarde("--eval")) { console.log(await p.evaluate(`(async () => { const H = window.__waak; ${fs.readFileSync(waarde("--eval"), "utf8")} })()`)); const og = await p.evaluate(() => window.__waak.oogst()); for (const f of og.fotos) fs.writeFileSync(path.join(UIT, f.naam + ".png"), Buffer.from(f.url.split(",")[1], "base64")); for (const n of og.notities) console.log("notitie:", n.t, n.tekst); for (const f of og.fouten) console.log("fout:", f.regel, f.wie, f.eerste.tekst); await ctx.close(); continue; }   // beelden van H.hulp().teken komen in de uitvoermap   // voor onderzoek: een eigen stuk code in de pagina
      const uit = await p.evaluate(([n, o]) => window.__waak.speel(n, o), [naam, { snel: SNEL, gefoto: ronde.fouten.filter((f) => f.foto).map((f) => `${f.regel}|${f.wie}`) }]);   // een fout die al op de foto staat, niet nog eens
      const og = await p.evaluate(() => window.__waak.oogst());
      for (const f of og.fotos) fs.writeFileSync(path.join(UIT, f.naam + ".png"), Buffer.from(f.url.split(",")[1], "base64"));
      ronde.fouten.push(...og.fouten); ronde.notities.push(...og.notities); ronde.log.push(...og.log.map((l) => `${naam}: ${l}`));
      for (const f of og.paginafouten) ronde.paginafouten.push({ ...f, scenario: f.scenario || naam });
      uit.echt = (Date.now() - ts) / 1000; ronde.scenarios.push(uit);
      console.log(`${uit.spelTijd} s spel in ${uit.echt.toFixed(0)} s (s echt: ${Object.entries(uit.klok ?? {}).map(([k, v]) => `${k} ${v}`).join(", ")}), ${og.fouten.length} soort(en) fout${og.notities.length ? `, ${og.notities.length} notitie(s)` : ""}${uit.fout ? " (afgebroken: " + uit.fout + ")" : ""}`);
      await ctx.close();
    }
  } catch (e) { mislukt = true; console.error("\nde waakhond liep vast:", e.message); ronde.log.push("vastgelopen: " + e.message); }
  finally { await b.close(); }
  // paginafouten die zowel via de pagina als via pageerror binnenkwamen: één keer
  ronde.paginafouten = ronde.paginafouten.filter((f, i, l) => l.findIndex((g) => g.tekst === f.tekst && g.scenario === f.scenario) === i);
  ronde.duur = (Date.now() - t0) / 1000; ronde.klaar = new Date().toISOString();
  fs.writeFileSync(path.join(UIT, "rapport.json"), JSON.stringify(ronde, null, 1));
  fs.writeFileSync(path.join(UIT, "rapport.md"), rapport(ronde));
  if (ZELF) {   // de twee oude fouten moeten gevonden zijn
    const wim = ronde.fouten.find((f) => f.regel === "zit" && /^Wim/.test(f.wie) && /de grond/.test(f.eerste.tekst)), water = ronde.fouten.find((f) => f.regel === "water" && /^Paul/.test(f.wie));
    console.log(`zelftest: Wim op de grond naast de bank ${wim ? "GEZIEN (" + wim.eerste.tekst + ")" : "NIET gezien"}; Paul op het water zonder boot ${water ? "GEZIEN (" + water.eerste.tekst + ")" : "NIET gezien"}`);
    process.exit(wim && water && !mislukt ? 0 : 1); }
  const n = ronde.fouten.length + ronde.paginafouten.length;
  console.log(`\n${n ? n + " soort(en) fout gevonden" : "niets gevonden"} in ${(ronde.duur / 60).toFixed(1)} min. Rapport: ${path.join(UIT, "rapport.md")}`);
  process.exit(mislukt ? 2 : n ? 1 : 0);
})();

/** Windows: het Chrome-hoofdproces dat playwright net onder deze node startte (voor rustig.cjs: dat houdt alle Chrome-processen op lage prioriteit). */
function chromePid() { if (process.platform !== "win32") return null;
  try { const uit = require("child_process").execFileSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", `(Get-CimInstance Win32_Process -Filter "ParentProcessId=${process.pid} AND Name='chrome.exe'" | Select-Object -First 1).ProcessId`], { encoding: "utf8", windowsHide: true }).trim(); return +uit || null; } catch { return null; } }

function rapport(r) {
  const fmt = (p) => (p ? `(${p.join(", ")})` : "?"), regels = [...new Set([...r.fouten.map((f) => f.regel), ...(r.paginafouten.length ? ["paginafout"] : [])])];
  const L = [`# Waakhond ${r.begon.slice(0, 16).replace("T", " ")}`, "",
    `Ronde: ${r.scenarios.map((s) => `${s.naam} (${s.spelTijd} s spel, ${s.echt.toFixed(0)} s echt)`).join(", ")}; samen ${(r.duur / 60).toFixed(1)} min${r.snel ? " (--snel)" : ""}.`,
    `Gevonden: ${r.fouten.length + r.paginafouten.length} melding(en)${regels.length ? " — " + regels.map((g) => `${g}: ${g === "paginafout" ? r.paginafouten.length : new Set(r.fouten.filter((f) => f.regel === g).map((f) => f.wie)).size}`).join(", ") : ""} (per regel: hoeveel verschillende gevallen).`, "",
    "Plekken: (x, z) in domein-assen (x langs de gevel, z naar de rivier), tijd in seconden spel vanaf het begin van het scenario. Hetzelfde geval in meer scenario's staat één keer, met de scenario's erachter.", ""];
  for (const g of regels.filter((g) => g !== "paginafout")) {
    L.push(`## ${g}: ${UITLEG[g] ?? ""}`, "", `Zoeken in: ${WAAR[g] ?? "?"}`, "");
    const per = new Map(); for (const f of r.fouten.filter((f) => f.regel === g)) { if (!per.has(f.wie)) per.set(f.wie, []); per.get(f.wie).push(f); }
    for (const [wie, l] of per) {
      const f = l[0], e = f.eerste, erg = l.map((x) => x.ergste).sort((a, b) => Math.abs(b.waarde) - Math.abs(a.waarde))[0], foto = l.find((x) => x.foto)?.foto;
      L.push(`- **${wie}**: ${e.tekst}. Eerst in ${f.scenario} op ${e.t} s (modus ${e.modus}) op ${fmt(e.lokaal)} (${e.ondergrond ?? "?"})` + (erg.tekst !== e.tekst ? `; ergste: ${erg.tekst} op ${fmt(erg.lokaal)}` : "") + `. Gezien in ${l.map((x) => `${x.scenario} (${x.n}×, ${x.eerste.t}–${x.laatste.t} s)`).join(", ")}` + (foto ? `. Beeld: ${foto}` : "") + ".");
    }
    L.push("");
  }
  if (r.paginafouten.length) { L.push("## Paginafouten", ""); for (const f of r.paginafouten) L.push(`- **${f.scenario}**${f.t != null ? ` op ${f.t} s` : ""}: ${f.tekst}${f.n > 1 ? ` (${f.n}×)` : ""}${f.stapel ? ` — ${f.stapel}` : ""}`); L.push(""); }
  if (r.notities.length) { L.push("## Notities (het scenario liep anders dan bedoeld; geen regel)", ""); for (const n of r.notities) L.push(`- ${n.scenario} op ${n.t} s: ${n.tekst}`); L.push(""); }
  if (r.console.length) { L.push("## Console (fouten die geen paginafout zijn)", ""); for (const c of r.console.slice(0, 20)) L.push(`- ${c.scenario}: ${c.tekst}`); L.push(""); }
  if (r.log.length) { L.push("## De waakhond zelf", ""); for (const l of r.log) L.push(`- ${l}`); L.push(""); }
  return L.join("\n");
}
