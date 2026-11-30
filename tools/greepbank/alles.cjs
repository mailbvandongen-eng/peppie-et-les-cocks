// Alles in één keer: elk tilbaar voorwerp krijgt de automatische greep en gaat door de toets, in één headless Chrome.
// Er wordt niets in de spelmap geschreven: de grepen en de uitslag komen in de map die je opgeeft.
//
//   node tools/greepbank/alles.cjs <klassen.json> <uitmap> [--alleen aas,drank] [--pad a.glb,b.glb] [--tijden 5] [--beeld]
//        [--personages paul,wim] [--limiet 90]
// Standaard alleen Paul en Wim: Paul, Bob en Dave hebben hetzelfde skelet en dezelfde hand; alleen Wim wijkt af (grotere hand, dikkere buik).
// Regel R22: de testbank draait in de zuinige stand (testbank.html?zuinig=1&wie=<--personages>: alleen die personages, geen assetlijst,
// geen tekenlus; getekend wordt alleen voor --beeld) en Chrome op lage prioriteit en een deel van de kernen (rustig.cjs).
// --vol: de testbank zoals Paul hem ziet en gewone prioriteit, alleen om te vergelijken.
//
// klassen.json: { voorwerpen: [{ pad, naam, tillen, groep, handelingen }] } (de indeling van stap 5 van de straat).
// Voorwerpen die al grepen hebben in assets/grepen.json houden die (ze worden wel getoetst); de rest krijgt de automatische greep.
// Uit: <uitmap>/grepen-auto.json (zelfde vorm als assets/grepen.json), uitslag.json, uitslag.md en met --beeld per voorwerp twee plaatjes.
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, "../.."), URL0 = process.env.GREEPBANK_URL ?? "http://127.0.0.1:8080";
const puppeteer = (() => { for (const p of [process.env.PUPPETEER_CORE, "puppeteer-core", path.join(os.tmpdir(), "node_modules/puppeteer-core")].filter(Boolean)) { try { return require(p); } catch {} } throw new Error("puppeteer-core niet gevonden"); })();
const rustig = require("./rustig.cjs");
const CHROME = process.env.CHROME ?? ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/chromium", "/usr/bin/google-chrome"].find((p) => fs.existsSync(p));
const arg = process.argv.slice(2), opt = { tijden: 5, personages: "paul,wim", limiet: 90 }, vrij = [];
for (let i = 0; i < arg.length; i++) { const a = arg[i]; if (a === "--beeld" || a === "--vol") opt[a.slice(2)] = true; else if (a.startsWith("--")) opt[a.slice(2)] = arg[++i]; else vrij.push(a); }
const [klassenPad, UIT] = vrij; if (!klassenPad || !UIT) { console.log("gebruik: node tools/greepbank/alles.cjs <klassen.json> <uitmap>"); process.exit(2); }
fs.mkdirSync(UIT, { recursive: true });
const OPTIES = { executablePath: CHROME, headless: "new", protocolTimeout: 3600000, args: ["--window-size=900,640", "--mute-audio", "--enable-unsafe-swiftshader"], defaultViewport: { width: 900, height: 640 } };
const lanceer = () => (opt.vol ? puppeteer.launch(OPTIES) : rustig.lanceer(puppeteer, OPTIES));
const metLimiet = (b, ms) => { let k; return Promise.race([b, new Promise((_, nee) => { k = setTimeout(() => nee(new Error("tijd")), ms); })]).finally(() => clearTimeout(k)); };

(async () => {
  let lijst = JSON.parse(fs.readFileSync(klassenPad, "utf8")).voorwerpen.filter((v) => v.tillen !== "niet" && v.groep !== "niet");
  if (opt.alleen) lijst = lijst.filter((v) => opt.alleen.split(",").includes(v.groep));
  if (opt.pad) lijst = lijst.filter((v) => opt.pad.split(",").includes(v.pad));
  const schijf = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/grepen.json"), "utf8"));
  let b = await lanceer();
  let p = null, main = null; const T0 = Date.now(), uit = [];
  const open = async (data, vers = false) => {
    if (vers) { try { b.process()?.kill(); } catch {} b = await lanceer(); p = null; }
    if (p) await metLimiet(p.close({ runBeforeUnload: false }), 5000).catch(() => {});
    p = await b.newPage(); p.on("pageerror", (e) => console.log("PAGINAFOUT", e.message.slice(0, 200)));
    await p.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch {} });
    await p.goto(`${URL0}/tools/testbank.html?${opt.vol ? "" : `zuinig=1&wie=${opt.personages}&`}t=${Date.now()}#greep/paul/drank/fristi.glb/vasthouden`, { waitUntil: "load" });
    await p.waitForFunction(() => window.greepbank && Object.values(window.greepbank.figuren).some((F) => F.item), { timeout: 180000 }); main = await p.$("main");
    if (data) await p.evaluate((d) => window.greepbank.zetData(d), data);
  };
  // "had" = heeft een met de hand gemaakte greep (het voorwerp staat met eigen handelingen in voorwerpen.js). Wat alleen in grepen.json staat
  // van een eerdere automatische ronde (algemene handelingen), wordt opnieuw gemaakt: daar gaat deze toets juist over.
  const eigen = new Set([...fs.readFileSync(path.join(__dirname, "voorwerpen.js"), "utf8").matchAll(/\{ pad: "([^"]+)"/g)].map((m) => m[1]));
  let data = schijf; await open();
  for (const v of lijst) {
    const t0 = Date.now(), had = eigen.has(v.pad) && !!schijf.voorwerpen?.[v.pad]?.grepen?.length, rij = { pad: v.pad, naam: v.naam, groep: v.groep, tillen: v.tillen, had };
    try {
      const r = await metLimiet(p.evaluate(async (pad, had, N, WIE, tillen) => {
        const gb = window.greepbank, A = await import("/tools/greepbank/auto.js"), hs0 = gb.voorwerpen().find((x) => x.pad === pad)?.handelingen ?? [];
        await gb.zetStand({ naam: "paul", pad, handeling: hs0.includes("vasthouden") || !hs0.length ? "vasthouden" : hs0[0], t: 0 });   // (een krat heeft geen "vasthouden": dan zijn eerste handeling)
        if (!had) { A.zetHint({ tillen }); try { await gb.autoAlles(); } finally { A.zetHint(null); } }
        const v = gb.data.voorwerpen[pad], mijn = gb.voorwerpen().find((x) => x.pad === pad), H = Object.keys(v?.handelingen ?? {}).filter((h) => mijn?.handelingen.includes(h)), fouten = {}, let_ = {};
        if (!v?.grepen?.length) return { soort: v?.soort, regel: v?.regel, grepen: 0, handelingen: [], fouten: { "geen greep gevonden": ["-"] }, v };
        for (const handeling of H.length ? H : ["vasthouden"]) for (const naam of WIE) {
          await gb.zetStand({ naam, pad, handeling, t: 0 }); const duur = gb.duur();
          for (let i = 0; i < N; i++) { const t = N === 1 ? 0 : (duur * i) / (N - 1) * 0.999; await gb.zetStand({ naam, pad, handeling, t }); const M = gb.toets(naam);
            for (const f of M?.fouten ?? ["geen meting"]) { const k = f.replace(/[\d.,]+/g, "#"); (fouten[k] ??= []).push(`${naam}·${handeling}·${t.toFixed(1)}: ${f}`); }
            for (const f of M?.letOp ?? []) { const k = f.replace(/[\d.,]+/g, "#"); (let_[k] ??= []).push(`${naam}·${handeling}`); } } }
        return { soort: v.soort, regel: v.regel, grepen: v.grepen.length, handelingen: H, fouten, letOp: Object.keys(let_), v };
      }, v.pad, had, +opt.tijden, opt.personages.split(","), v.tillen), +opt.limiet * 1000);
      Object.assign(rij, r, { sec: Math.round((Date.now() - t0) / 100) / 10 }); data = await p.evaluate(() => window.greepbank.data);
      if (opt.beeld && r.grepen) {
        const basis = path.join(UIT, v.pad.replace(/[\/.]/g, "-").replace(/-glb$/, ""));
        for (const [soort, welk] of [["hand", 0], ["heel", 0]]) { await p.evaluate(async (pad, soort, welk) => { const gb = window.greepbank, st = window.__st; await gb.zetStand({ naam: "paul", pad, handeling: "vasthouden", t: 0 });
          if (soort === "heel") { const F = gb.figuren.paul; st.doel.set(F.g.position.x, F.g.position.y + 1.0, 0.2); st.afstand = 3.3; st.hoogte = 0.12; st.hoek = 0.6; } else gb.kijkHand("paul", 0, welk);
          if (gb.teken) await gb.teken();   // zuinige stand: precies één beeld
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))); }, v.pad, soort, welk); await main.screenshot({ path: `${basis}-${soort}.png` }); }
      }
    } catch (e) { rij.fouten = { [e.message === "tijd" ? `geen uitkomst binnen ${opt.limiet} s (rekent te lang of hangt)` : "fout: " + e.message.slice(0, 160)]: ["-"] }; rij.sec = Math.round((Date.now() - t0) / 100) / 10; await open(data, true).catch((x) => console.log("herstart mislukt", x.message)); }
    delete rij.v; const n = Object.keys(rij.fouten ?? {}).length; uit.push(rij);
    console.log(`${n ? "✗" : "✓"} ${v.pad.padEnd(44)} ${String(rij.soort ?? "-").padEnd(18)} ${rij.grepen ?? 0} greep(en) ${n ? n + " soort(en) fout" : "goed"}  ${rij.sec}s`);
    fs.writeFileSync(path.join(UIT, "uitslag.json"), JSON.stringify(uit, null, 1));
  }
  const tekst = await p.evaluate(() => window.greepbank.alsTekst()).catch(() => JSON.stringify(data, null, 1));
  fs.writeFileSync(path.join(UIT, "grepen-auto.json"), tekst);
  const goed = uit.filter((r) => !Object.keys(r.fouten ?? {}).length);
  const md = [`# Alle tilbare voorwerpen door de automatische greep en de toets`, ``, `${goed.length} van ${uit.length} goed · ${Math.round((Date.now() - T0) / 1000)} s`, ``, `| | Voorwerp | Groep | Tillen | Greep | Fouten (ergste eerst) |`, `|---|---|---|---|---|---|`,
    ...uit.map((r) => `| ${Object.keys(r.fouten ?? {}).length ? "✗" : "✓"} | ${r.pad} | ${r.groep} | ${r.tillen} | ${r.soort ?? "-"}${r.had ? " (bestaand)" : ""} | ${Object.entries(r.fouten ?? {}).sort((a, b) => b[1].length - a[1].length).slice(0, 3).map(([k, l]) => `${l[0].split(": ").slice(1).join(": ") || k} (${l.length}×)`).join("; ")} |`)].join("\n");
  fs.writeFileSync(path.join(UIT, "uitslag.md"), md + "\n");
  console.log(`\n${goed.length} van ${uit.length} goed in ${Math.round((Date.now() - T0) / 1000)} s → ${UIT}`);
  await metLimiet(b.close(), 10000).catch(() => { try { b.process()?.kill(); } catch {} });
})();
