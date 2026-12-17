// De toets van de greepbank vanaf de opdrachtregel: laadt de greepbank in één headless Chrome, zet elk personage met elk
// voorwerp in elke handeling (op een rij tijdstippen van de beweging) en meet de greep na (toets.js + lijf.js):
// vingertop tot oppervlak, hoe diep de huid in het voorwerp steekt, zwevende handpalm, gewrichten, pols, elleboog, bereik,
// én het lijf: het voorwerp door het lijf, het lijf (hoofd, buik, been) door het voorwerp, een hand in het lijf.
//
//   node tools/greepbank/test.cjs                         alle voorwerpen uit voorwerpen.js, alle handelingen, paul bob dave wim
//   node tools/greepbank/test.cjs drank/fristi.glb        één voorwerp (alle handelingen); of drank/fristi.glb:drinken
//   node tools/greepbank/test.cjs kern                    de vier startvoorwerpen (de recepten uit kern-grepen.js)
//   --personages paul,wim     alleen deze personages          --tijden 9         aantal tijdstippen per handeling (standaard 9;
//                                                                                de sleutelmomenten van de handeling komen er altijd bij)
//   --beeld <map>             beelden erbij: per personage × handeling elke hand van twee vrije kanten en het hele personage van voor en opzij
//   --maak kern               eerst de grepen van de recepten (kern-grepen.js) opnieuw maken en in assets/grepen.json zetten
//   --maak <pad,pad>          alleen die recepten (zonder recept: de automatische greep, zoals "Auto alles")            --json <bestand>    alle metingen als JSON
//   --stil                    alleen de regels met fouten    --limiet 60         seconden per combinatie; erover = fout
//   --dekking                 zonder browser: heeft alles wat je vasthoudt (elke vis) een greep? (R29)
//   --vol                     de testbank zoals Paul hem ziet (alle personages, tekenlus) en gewone prioriteit; alleen om te vergelijken
// Regel R22: de testbank draait in de zuinige stand (testbank.html?zuinig=1&wie=<--personages>): alleen die personages (plus Paul,
// de referentie), geen assetlijst, geen tekenlus; er wordt alleen getekend voor --beeld (window.greepbank.teken()). Chrome draait op
// lage prioriteit en een deel van de kernen (rustig.cjs; GREEPBANK_KERNEN=n, GREEPBANK_RUSTIG=0 om uit te zetten).
// Nodig: de spelmap op http://127.0.0.1:8080 (regel R23: de enige server; een andere: GREEPBANK_URL), Chrome (CHROME of CHROMIUM) en
// puppeteer-core (PUPPETEER_CORE, anders <tmp>/node_modules of de spelmap); zoeken zoals alle browserscripts (tools/omgeving.cjs).
// Uitgang 1 als er fouten zijn. Eén Chrome, venster 1000 × 700, na afloop gesloten (regel R22).
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "../.."), URL0 = process.env.GREEPBANK_URL ?? "http://127.0.0.1:8080";
const { puppeteer, CHROME, SANDBOX } = require("../omgeving.cjs");
const rustig = require("./rustig.cjs");
const KERN = ["spullen/voerschep.glb", "drank/fristi.glb", "hengels/hengel.glb", "proc/meervalhengel"];

const arg = process.argv.slice(2), opt = { personages: null, tijden: 9, beeld: null, maak: null, json: null, stil: false, limiet: 60 }, wat = [];
for (let i = 0; i < arg.length; i++) { const a = arg[i]; if (a === "--stil" || a === "--vol") opt[a.slice(2)] = true; else if (a.startsWith("--")) opt[a.slice(2)] = arg[++i]; else if (a === "kern") wat.push(...KERN); else wat.push(a); }
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
/** Een belofte met een tijdslimiet (ms): erover = een fout "tijd". */
const metLimiet = (belofte, ms) => { let klok; return Promise.race([belofte, new Promise((_, nee) => { klok = setTimeout(() => nee(new Error("tijd")), ms); })]).finally(() => clearTimeout(klok)); };

// --dekking (regel R29, 2-12): zonder browser. Heeft alles wat je vasthoudt een greep? Elke vis in assets/grepen.json "vissen" moet
// in voorwerpen.js VISSEN staan en voor elke houding die hij kan krijgen grepen in assets/grepen.json hebben; elk model in assets/vis/
// dat gevangen wordt (src/main.js VISSEN, src/spullen.js VISMODEL, src/ultralight.js) ook. Wat ontbreekt = fout (uitgang 1): de
// asset gaat niet door de straat. Losse spullen (botsing "los" in bronnen.json) zonder greep: een waarschuwing.
if (process.argv.includes("--dekking")) {
  const G = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/grepen.json"), "utf8")), VW = fs.readFileSync(path.join(__dirname, "voorwerpen.js"), "utf8"), F = [], L = [];
  const lijst = new Set([...VW.matchAll(/pad: "(vis\/[^"]+)", naam: "[^"]*", houdingen/g)].map((m) => m[1]));
  const greep = (pad, h) => { const v = G.voorwerpen?.[pad]; const ids = v?.handelingen?.[h]?.grepen ?? []; return ids.length && ids.every((id) => v.grepen.some((g) => g.id === id)); };
  const soorten = G.vissen?.soorten ?? {}; if (!Object.keys(soorten).length) F.push(`assets/grepen.json heeft geen "vissen": niemand weet hoe je een vis vasthoudt`);
  for (const [soort, s] of Object.entries(soorten)) { if (!lijst.has(s.model)) F.push(`${soort}: ${s.model} staat niet in tools/greepbank/voorwerpen.js VISSEN (de greepbank toetst hem dan niet)`);
    for (const h of s.houdingen ?? []) { if (!G.vissen.houdingen?.[h.handeling]) F.push(`${soort}: houding "${h.handeling}" staat niet in vissen.houdingen`); if (!greep(s.model, h.handeling)) F.push(`${soort}: ${s.model} heeft geen greep voor "${h.handeling}" in assets/grepen.json (maak hem: node tools/greepbank/test.cjs --maak ${s.model})`); } }
  // wat het spel vangt en in de hand neemt: de soorten in src/main.js VISSEN en de blackbass van de ultralight
  const spel = [...fs.readFileSync(path.join(ROOT, "src/main.js"), "utf8").matchAll(/\["([A-Z][a-z]+)", [\d.]+, [\d.]+, [\d.]+\]/g)].map((m) => m[1]);
  if (/vis\/blackbass\.glb/.test(fs.readFileSync(path.join(ROOT, "src/ultralight.js"), "utf8"))) spel.push("Blackbass");
  for (const soort of new Set(spel)) if (!soorten[soort]) F.push(`${soort} wordt gevangen en vastgehouden, maar staat niet in assets/grepen.json "vissen"`);
  const B = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/bronnen.json"), "utf8"));
  for (const [pad, b] of Object.entries(B)) if (b?.botsing?.soort === "los" && !G.voorwerpen?.[pad]?.grepen?.length) L.push(`${pad}: los (op te pakken), maar nog geen greep in assets/grepen.json`);
  for (const x of F) console.log("✗ " + x); for (const x of L) console.log("· " + x);
  console.log(F.length ? `
${F.length} fout(en): niet alles wat je vasthoudt heeft een greep (regel R29)` : `
alles wat je vasthoudt heeft een greep (${Object.keys(soorten).length} vissoorten)` + (L.length ? `; ${L.length} losse spullen nog zonder greep (waarschuwing)` : ""));
  process.exit(F.length ? 1 : 0);
}
(async () => {
  const pp = puppeteer(), O = { executablePath: CHROME, headless: "new", protocolTimeout: 3600000, args: [...SANDBOX(), "--window-size=1000,700", "--mute-audio", "--enable-unsafe-swiftshader"], defaultViewport: { width: 1000, height: 700 } };
  const b = await (opt.vol ? pp.launch(O) : rustig.lanceer(pp, O));
  let fouten = 0, p = null, main = null;
  /** Een verse pagina met de greepbank (ook na een combinatie die vastliep: de oude pagina gaat dicht). */
  const open = async () => {
    if (p) await metLimiet(p.close({ runBeforeUnload: false }), 5000).catch(() => {});
    p = await b.newPage(); p.on("pageerror", (e) => console.log("PAGINAFOUT", e.message));
    await p.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch {} });   // geen werkdata van een eerdere keer: wat in grepen.json staat telt
    const zuinig = opt.vol ? "" : `zuinig=1&${opt.personages ? `wie=${opt.personages}&` : ""}`;
    await p.goto(`${URL0}/tools/testbank.html?${zuinig}t=${Date.now()}#greep/paul/drank/fristi.glb/vasthouden`, { waitUntil: "load" });
    await p.waitForFunction(() => window.greepbank && Object.values(window.greepbank.figuren).some((F) => F.item), { timeout: 180000 }); main = await p.$("main");
  };
  try {
    await open();
    if (opt.maak) {
      const paden = opt.maak === "kern" ? KERN : opt.maak.split(",");
      // de recepten: kern-grepen.js plus elk ander bestand <groep>-grepen.js in deze map (dat zijn recepten bij RECEPTEN zet)
      const extra = fs.readdirSync(__dirname).filter((f) => /-grepen\.js$/.test(f) && f !== "kern-grepen.js");
      const { nieuw, log } = await p.evaluate(async (paden, extra) => { const K = await import("/tools/greepbank/kern-grepen.js"); for (const f of extra) await import("/tools/greepbank/" + f); const gb = window.greepbank, log = [], met = (paden ?? Object.keys(K.RECEPTEN)).filter((p) => K.RECEPTEN[p]), n = await K.maakKern(gb, met, "paul", (x) => log.push(x));
        // (8-12) zonder recept: de automatische grepen, zoals de knop "Auto alles" in de greepbank (auto.js maakGrepen), op Paul
        const { maakGrepen } = await import("/tools/greepbank/auto.js");
        for (const pad of (paden ?? []).filter((p) => !K.RECEPTEN[p])) {
          const v = gb.voorwerpen().find((x) => x.pad === pad); if (!v) { log.push(`${pad}: niet in de greepbank (voorwerpen.js)`); continue; }
          await gb.zetStand({ naam: "paul", pad, handeling: v.handelingen[0], t: 0 }); const F = gb.figuren.paul; F.m.object.updateMatrixWorld(true);
          const l = [], k = maakGrepen(F.H, F.item, (x) => l.push(x));
          n[pad] = { versie: 2, soort: k.soort, regel: "automatisch: " + k.regel, grepen: k.grepen, handelingen: k.handelingen };
          log.push(`${pad}: automatisch (${k.soort}), ${k.grepen.length} grepen, handelingen ${Object.keys(k.handelingen).join(", ")}${l.length ? "; " + l.join("; ") : ""}`);
        }
        return { nieuw: n, log }; }, paden, extra);
      // alleen de gemaakte voorwerpen vervangen in het bestand zoals het NU op schijf staat (een ander kan intussen andere voorwerpen hebben opgeslagen)
      const schijf = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/grepen.json"), "utf8")); Object.assign((schijf.voorwerpen ??= {}), nieuw); schijf.versie = 2;
      const tekst = await p.evaluate((d) => { window.greepbank.zetData(d); return window.greepbank.alsTekst(); }, schijf);
      fs.writeFileSync(path.join(ROOT, "assets/grepen.json"), tekst); for (const x of log) console.log("  " + x); console.log(`assets/grepen.json geschreven (${opt.maak})`);
      await wacht(500); await open();
    }
    const alles = await p.evaluate(() => ({ voorwerpen: window.greepbank.voorwerpen(), personages: window.greepbank.personages }));
    const lijst = [];
    for (const w of wat.length ? wat : alles.voorwerpen.map((v) => v.pad)) { const [pad, h] = w.split(":"), v = alles.voorwerpen.find((x) => x.pad === pad); if (!v) { console.log(`onbekend voorwerp: ${pad}`); fouten++; continue; } for (const hh of h ? [h] : v.handelingen) lijst.push([pad, hh]); }
    const personages = opt.personages ? opt.personages.split(",") : alles.personages, N = Math.max(1, +opt.tijden), LIMIET = Math.max(5, +opt.limiet) * 1000, uit = [];
    if (opt.beeld) fs.mkdirSync(opt.beeld, { recursive: true });
    let goed = 0, totaal = 0;
    for (const [pad, handeling] of lijst) for (const naam of personages) {
      totaal++;
      const meet = () => p.evaluate(async (naam, pad, handeling, N) => {
        const gb = window.greepbank; await gb.zetStand({ naam, pad, handeling, t: 0 }); const duur = gb.duur(), stappen = [];
        // N tijdstippen gelijk verdeeld, plus de sleutelmomenten van de handeling (de uiterste standen van een zwaai)
        const T = [...new Set([...Array.from({ length: N }, (_, i) => (N === 1 ? 0 : (duur * i) / (N - 1) * 0.999)), ...gb.sleutels().filter((t) => t < duur)].map((t) => Math.round(t * 1000) / 1000))].sort((a, b) => a - b);
        for (const t of T) { await gb.zetStand({ naam, pad, handeling, t }); const M = gb.toets(naam); stappen.push({ t, ...M, regels: [...Object.values(M?.handen ?? {}).map(gb.alsRegel), ...(M?.zit ? [`zit: ${M.zit.gat} mm lucht tussen billen en zitvlak · laagste voetzool ${M.zit.voet} mm boven de grond`] : [])] }); }
        return { duur, stappen, sleutels: gb.sleutels().filter((t) => t < duur) };
      }, naam, pad, handeling, N);
      let r; try { r = await metLimiet(meet(), LIMIET); } catch (e) { r = { fout: e.message === "tijd" ? `geen uitkomst binnen ${LIMIET / 1000} s (de pagina hing of rekende te lang)` : e.message }; await open().catch((x) => console.log("FOUT bij opnieuw openen", x.message)); }
      if (r.fout) { console.log(`✗ ${naam.padEnd(5)} ${pad} · ${handeling}: ${r.fout}`); fouten++; uit.push({ naam, pad, handeling, fout: r.fout }); continue; }
      // samenvatten: elke fout één keer, met de tijdstippen (en de ergste waarde)
      const F = new Map(), W = new Map(), erg = (x) => Math.max(0, ...(x.match(/[\d.]+(?= ?(mm|°|cm|%))/g) ?? []).map(Number));
      const tel = (K, f, t) => { const k = f.replace(/[\d.,]+/g, "#"), o = K.get(k); K.set(k, { tekst: !o || erg(f) > erg(o.tekst) ? f : o.tekst, t: [...(o?.t ?? []), t.toFixed(2)] }); };
      for (const s of r.stappen) { for (const f of s.fouten ?? ["geen meting"]) tel(F, f, s.t); for (const f of s.letOp ?? []) tel(W, f, s.t); }
      const slechtste = r.stappen.reduce((a, s) => ((s.fouten?.length ?? 9) > (a.fouten?.length ?? 9) ? s : a), r.stappen[0]);
      fouten += F.size; if (!F.size) goed++; uit.push({ naam, pad, handeling, ...r });
      if (!opt.stil || F.size) {
        console.log(`${F.size ? "✗" : "✓"} ${naam.padEnd(5)} ${pad} · ${handeling}   (${r.stappen.length} tijdstippen)`);
        for (const x of slechtste.regels) console.log(`      ${x}${r.stappen.length > 1 ? `   (t = ${slechtste.t.toFixed(2)} s)` : ""}`);
        for (const x of F.values()) console.log(`    ✗ ${x.tekst}  [t = ${x.t.join(", ")}]`);
        if (!opt.stil) for (const x of W.values()) console.log(`    · ${x.tekst}  [t = ${x.t.join(", ")}]`);
      }
      if (opt.beeld) {
        const basis = path.join(opt.beeld, `${pad.replace(/[\/.]/g, "-").replace(/-glb$/, "")}-${handeling.replace(/\s/g, "-")}-${naam}`), n = r.stappen[0].handen ? Object.keys(r.stappen[0].handen).length : 1;
        const beeld = async (t, soort, nr, welk, bestand) => { await p.evaluate(async (naam, pad, handeling, t, soort, nr, welk) => { const gb = window.greepbank, st = window.__st; await gb.zetStand({ naam, pad, handeling, t }); const F = gb.figuren[naam];
          if (soort === "heel") { const k = gb.palmAs(naam).k; st.doel.set(F.g.position.x, F.g.position.y + 1.0, 0.2); st.afstand = 3.3; st.hoogte = 0.12; st.hoek = (k === "R" ? -1 : 1) * (welk ? 1.75 : 0.5); }
          else gb.kijkHand(naam, nr, welk);
          if (gb.teken) await gb.teken();   // zuinige stand: precies één beeld; daarna laat Chrome het zien
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))); }, naam, pad, handeling, t, soort, nr, welk); await main.screenshot({ path: bestand }); };
        // de hand(en) op het midden van de handeling; het hele personage op begin, midden, eind en de sleutelmomenten
        const tm = handeling === "vasthouden" ? 0 : r.duur * 0.45;
        for (let nr = 0; nr < n; nr++) for (const welk of [0, 1]) await beeld(tm, "hand", nr, welk, `${basis}-hand${n > 1 ? nr + 1 : ""}${welk ? "b" : "a"}.png`);
        const TH = handeling === "vasthouden" ? [0] : [...new Set([0, ...(r.sleutels.length ? r.sleutels : [r.duur * 0.45]), r.duur * 0.999].map((t) => Math.round(t * 100) / 100))].sort((a, b) => a - b);
        for (const t of TH) { await beeld(t, "heel", 0, 0, `${basis}-heel-t${t.toFixed(2)}-voor.png`); await beeld(t, "heel", 0, 1, `${basis}-heel-t${t.toFixed(2)}-zij.png`); }
      }
    }
    if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(uit, null, 1));
    console.log(`\n${goed} van ${totaal} combinaties goed` + (fouten ? `, ${fouten} fout(en)` : ": alles goed"));
  } catch (e) { console.log("FOUT", e.message); fouten++; } finally { await metLimiet(b.close(), 10000).catch(() => { try { b.process()?.kill(); } catch {} }); }
  process.exit(fouten ? 1 : 0);
})();
