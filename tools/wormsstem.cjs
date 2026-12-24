// node tools/wormsstem.cjs — (Bob 25-12) "Gebruik de Worms geluiden random in de app." Regressietest voor src/wormsstem.js:
//  1. op het startscherm: geen Worms-opname gehaald en niets te horen (de intro); de echte stemmen worden wel gewoon geladen
//  2. na het startscherm: alle opnames komen binnen (één voor één), de echte stemmen (talk-lach, talk-zin) blijven er
//  3. elke gebeurtenis: een zin uit de goede soort, van de goede persoon (dader, slachtoffer of omstander), vanaf zijn plek
//  4. de rustpauze (rust_s), de wraak die eerder mag (vervolg_min_s), nooit twee keer dezelfde zin achter elkaar, de kans
//  5. geluid uit (de geluidsmotor gepauzeerd), een echte stem die klinkt, de chat open: dan niets
//  6. de echte haakjes in het spel: de cobra (gooien en de knal), een klap, de meter van Wim, een vangst, een vis kwijt
//  7. geen fouten in de console
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer({ args: ["--autoplay-policy=no-user-gesture-required"] }); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  const fouten = []; p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fouten.push(e.message); });
  p.on("console", (m) => { if (m.type() === "error") { console.log("console:", m.text().slice(0, 300)); fouten.push(m.text()); } });
  const gehaald = []; p.on("request", (r) => { if (/\/geluid\/worms\//.test(r.url())) gehaald.push(r.url()); });
  await p.goto(`http://spel.test/?snel&kamer=test-wormsstem-${Date.now() % 1e6}`, { timeout: 2400000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 2400000 });
  const ev = (fn, arg) => p.evaluate(async ([src, arg]) => { const s = window.__spel; s.spel.vasteDt = 0.05; try { return await (0, eval)("(" + src + ")")(arg); } finally { s.spel.vasteDt = 0; } }, [fn.toString(), arg ?? null]);

  // ---------- 1. het startscherm ----------
  const r1 = await ev(async () => { const s = window.__spel, g = s.geluid, W = s.W; g.start(); await g.ctx.resume(); for (let i = 0; i < 120 && !(g.stemmen.length && g.stemmen.filter((x) => !x.lui).every((x) => x.buf)); i++) await new Promise((r) => setTimeout(r, 250));
    for (let k = 0; k < 20; k++) W.worms.stap(0.1);
    const echt = g.stemmen.filter((x) => !x.lui), worms = g.stemmen.filter((x) => x.wanneer?.startsWith("worms-"));
    const z = W.worms.zeg("praat", { dader: s.C.paul, kans: 1 });
    return { modus: s.spel.modus, ctx: g.ctx.state, binnen: W.worms.binnen, wormsBuf: worms.filter((x) => x.buf).length, worms: worms.length, echt: echt.length, echtBuf: echt.filter((x) => x.buf).length, zeg: z, laatste: W.worms.log.at(-1)?.uitkomst }; });
  console.log(JSON.stringify(r1));
  moet(r1.modus === "menu" && r1.ctx === "running", `startscherm met geluid aan (${r1.ctx})`);
  moet(r1.binnen === 0 && r1.wormsBuf === 0 && gehaald.length === 0, `op het startscherm geen Worms-opname gehaald (${gehaald.length} verzoeken)`);
  moet(r1.zeg === null && r1.laatste === "menu", "op het startscherm (de intro) zegt niemand iets");
  moet(r1.worms === 61 && r1.echt >= 12 && r1.echtBuf === r1.echt, `stemmen.json: ${r1.worms} Worms-regels (lui), ${r1.echtBuf}/${r1.echt} echte stemmen geladen`);

  // ---------- 2. na het startscherm: alles binnen ----------
  const r2 = await ev(async () => { const s = window.__spel, g = s.geluid, W = s.W; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    s.spel.geenBeeld = true; for (let k = 0; k < 3; k++) s.lus("test"); const t0 = performance.now(); await W.worms.haal(); const duur = performance.now() - t0;
    const echt = g.stemmen.filter((x) => !x.lui); return { modus: s.spel.modus, binnen: W.worms.binnen, alle: g.stemmen.filter((x) => x.lui && x.buf).length, echt: echt.filter((x) => x.buf).length, nEcht: echt.length, duur: Math.round(duur),
      langste: Math.max(...g.stemmen.filter((x) => x.lui).map((x) => x.buf.duration)), kanalen: Math.max(...g.stemmen.filter((x) => x.lui).map((x) => x.buf.numberOfChannels)) }; });
  console.log(JSON.stringify(r2));
  moet(r2.binnen === 54 && r2.alle === 61, `na het startscherm alle 54 opnames binnen (${r2.binnen}, ${r2.duur} ms)`);
  moet(r2.echt === r2.nEcht, "de echte stemmen zijn er nog");
  moet(r2.kanalen === 1 && r2.langste < 10.5, `mono, kort (langste ${r2.langste.toFixed(1)} s)`);
  moet(new Set(gehaald.map((u) => u.split("?")[0])).size === 54, `elk bestand één keer gehaald (${gehaald.length} verzoeken)`);

  // ---------- 3. elke gebeurtenis ----------
  const r3 = await ev(async () => { const s = window.__spel, W = s.W, C = s.C, wk = W.worms, G = W.gedrag.wormsstem; G.kans.praat = 0; wk.rnd = () => 0.001; const uit = {};
    const zet = (w, dx, dz) => { w.g.visible = true; w.g.position.set(s.peppie.g.position.x + dx, s.peppie.g.position.y, s.peppie.g.position.z + dz); };
    zet(C.paul, 2, 0); zet(C.dave, -2, 1); zet(C.wim, 0, 2.5);
    s.camera.position.set(s.peppie.g.position.x, s.peppie.g.position.y + 2, s.peppie.g.position.z - 4); s.camera.lookAt(s.peppie.g.position);
    const proef = (naam, o) => { wk.reset(); const r = wk.zeg(naam, o); return r ? { wanneer: r.wanneer, wie: r.wie, bestand: r.bestand, gain: r.gain } : { niets: wk.log.at(-1)?.uitkomst }; };
    uit.gooi = proef("cobra-gooi", { dader: s.peppie });
    uit.raak = [0, 0.6].map((x) => { wk.rnd = () => x; return proef("cobra-raak", { dader: s.peppie, slachtoffer: C.paul, kans: 1 }); }); wk.rnd = () => 0.001;
    uit.water = [0.001, 0.6].map((x) => { wk.rnd = () => x; return proef("water", { slachtoffer: C.paul, kans: 1 }); }); wk.rnd = () => 0.001;
    uit.valt = proef("valt", { slachtoffer: C.dave });
    uit.wraak = proef("wraak", { slachtoffer: C.paul, dader: null });
    uit.klap = [...Array(12)].map((_, i) => { wk.rnd = () => (i + 0.5) / 12 * 0.999; return proef("klap", { slachtoffer: C.paul, zwaar: true, kans: 1 }); }); wk.rnd = () => 0.001;
    uit.klapLicht = [...Array(12)].map((_, i) => { wk.rnd = () => (i + 0.5) / 12 * 0.999; return proef("klap", { slachtoffer: C.paul, zwaar: false, kans: 1 }).wanneer; }); wk.rnd = () => 0.001;
    uit.vangst = proef("vangst", {});
    uit.kwijt = proef("kwijt", {});
    uit.meter = proef("meter", { dader: C.wim });
    uit.spring = proef("spring", { dader: C.dave });
    uit.praat = proef("praat", { bij: s.camera.position, kans: 1 });
    // de kans voor een grote vis is groter dan voor een kleine
    uit.kansGroot = G.kans["vangst-groot"] > G.kans.vangst;
    // ver weg (verder dan hoorbaar_m): niemand
    zet(C.paul, 200, 0); uit.ver = proef("wraak", { slachtoffer: C.paul, dader: null }); zet(C.paul, 2, 0);
    // links of rechts: de toon per persoon
    uit.toon = G.toon; return uit; });
  console.log(JSON.stringify(r3));
  const in_ = (r, w, wie) => r && r.wanneer === w && (!wie || r.wie === wie) && r.bestand?.startsWith("worms/");
  moet(in_(r3.gooi, "worms-gooi", "bob"), `cobra gooien: Bob zegt iets uit worms-gooi (${r3.gooi.bestand})`);
  moet(r3.raak.some((x) => in_(x, "worms-raak", "bob")) && r3.raak.some((x) => in_(x, "worms-geraakt", "paul")), `cobra raak: Bob (${r3.raak.map((x) => x.bestand)}) of wie omvalt`);
  moet(r3.water.some((x) => in_(x, "worms-weg-dader", "bob")) && r3.water.some((x) => in_(x, "worms-weg", "paul")), `het water in: de dader of het slachtoffer (${r3.water.map((x) => x.bestand)})`);
  moet(in_(r3.valt, "worms-weg", "dave") || (in_(r3.valt, "worms-weg-dader") && r3.valt.wie !== "dave"), `van de stoel: ${r3.valt.wie}: ${r3.valt.bestand}`);
  moet(in_(r3.wraak, "worms-wraak", "paul"), `wraak van wie erin lag: ${r3.wraak.bestand}`);
  moet(r3.klap.every((x) => ["worms-klap", "worms-afblijven", "worms-stoot"].includes(x.wanneer)) && r3.klap.some((x) => in_(x, "worms-stoot", "bob")), `een zware klap: ${r3.klap.map((x) => x.wie + ":" + x.bestand)}`);
  moet(!r3.klapLicht.includes("worms-stoot") && r3.klapLicht.includes("worms-klap") && r3.klapLicht.includes("worms-afblijven"), "een lichte klap: alleen het slachtoffer (au / laat me met rust)");
  moet(in_(r3.vangst, "worms-vangst"), `een vangst: ${r3.vangst.wie}: ${r3.vangst.bestand}`);
  moet(in_(r3.kwijt, "worms-kwijt", "bob"), `vis kwijt: ${r3.kwijt.bestand}`);
  moet(in_(r3.meter, "worms-meter") && r3.meter.wie !== "wim", `de meter van Wim: een ander (${r3.meter.wie}) zegt ${r3.meter.bestand}`);
  moet(in_(r3.spring, "worms-spring", "dave"), `springen: ${r3.spring.bestand}`);
  moet(in_(r3.praat, "worms-praat") && r3.praat.wie !== "bob", `tussendoor: ${r3.praat.wie}: ${r3.praat.bestand}`);
  moet(r3.kansGroot, "een grote vis: grotere kans");
  moet(r3.ver.niets === "niemand", "te ver weg: niemand");

  // ---------- 4 + 5. rust, vervolg, nooit dezelfde twee keer, kans, geluid uit, echte stem, chat ----------
  const r4 = await ev(async () => { const s = window.__spel, g = s.geluid, W = s.W, C = s.C, wk = W.worms, G = W.gedrag.wormsstem, uit = {}; wk.reset(); wk.rnd = null;
    const z = (n, o = {}) => { const r = wk.zeg(n, { dader: s.peppie, kans: 1, ...o }); return r ? "speelt" : wk.log.at(-1)?.uitkomst; };
    uit.eerste = z("cobra-gooi"); uit.meteen = z("kwijt"); for (let k = 0; k < 20; k++) wk.stap(0.1); uit.na2s = z("kwijt");
    uit.wraak2 = z("wraak", { slachtoffer: C.paul, dader: null, vervolg: true });
    for (let k = 0; k < 40; k++) wk.stap(0.1); uit.wraak6 = z("wraak", { slachtoffer: C.paul, dader: null, vervolg: true });
    uit.rustTot = +(wk.toestand.rustTot - wk.toestand.t).toFixed(1); uit.rust = G.rust_s;
    for (let k = 0; k < 410; k++) wk.stap(0.1); uit.na41 = z("kwijt");
    // nooit twee keer dezelfde (springen heeft er maar twee)
    const oud = G.rust_s; G.rust_s = [0, 0]; wk.reset(); const rij = []; for (let i = 0; i < 30; i++) { wk.stap(0.1); const r = wk.zeg("spring", { dader: C.dave, kans: 1 }); rij.push(r?.bestand); }
    uit.dubbel = rij.some((x, i) => i && x === rij[i - 1]); uit.beide = new Set(rij).size;
    const rij2 = []; for (let i = 0; i < 40; i++) { wk.stap(0.1); rij2.push(wk.zeg("praat", { bij: s.camera.position, kans: 1 })?.bestand); } uit.dubbel2 = rij2.some((x, i) => i && x === rij2[i - 1]); uit.soorten2 = new Set(rij2).size;
    // de kans: met een hoge worp niets
    wk.rnd = () => 0.99; uit.kans = z("klap", { slachtoffer: C.paul, kans: undefined }); wk.rnd = null;
    // geluid uit: de geluidsmotor gepauzeerd (de app op de achtergrond)
    await g.ctx.suspend(); uit.uit = z("kwijt"); await g.ctx.resume();
    // een echte stem uit Bobs video's klinkt: die gaat voor
    g.stemTot = g.ctx.currentTime + 5; uit.stem = z("kwijt"); g.stemTot = 0;
    // de chat open
    const chat = document.querySelector("#chatInvoer"); let chatOud = null; if (chat) { chatOud = chat.hidden; chat.hidden = false; uit.chat = z("kwijt"); chat.hidden = chatOud; } else uit.chat = "geen chat";
    // terug naar het startscherm: niets
    const m = s.spel.modus; s.spel.modus = "menu"; uit.menu = z("kwijt"); s.spel.modus = m;
    // gedrag.json aan = false
    G.aan = false; uit.aan = z("kwijt"); G.aan = true;
    uit.daarna = z("kwijt"); G.rust_s = oud; return uit; });
  console.log(JSON.stringify(r4));
  moet(r4.eerste === "speelt" && r4.meteen === "rust" && r4.na2s === "rust", "na een zin: rust");
  moet(r4.rustTot >= r4.rust[0] - 6.5 && r4.rustTot <= r4.rust[1], `rustpauze binnen rust_s (${r4.rust}): nog ${r4.rustTot} s`);
  moet(r4.wraak2 === "rust" && r4.wraak6 === "speelt", "de wraak mag eerder, maar niet binnen vervolg_min_s");
  moet(r4.na41 === "speelt", "na de rustpauze weer een zin");
  moet(!r4.dubbel && r4.beide === 2 && !r4.dubbel2 && r4.soorten2 >= 5, `nooit twee keer dezelfde zin achter elkaar (springen ${r4.beide} soorten, praten ${r4.soorten2})`);
  moet(r4.kans === "kans", "de kans: niet elke keer");
  moet(r4.uit === "stil", "geluid uit (gepauzeerd): niets");
  moet(r4.stem === "stem", "een echte stem klinkt: niets ertussendoor");
  moet(r4.chat === "chat" || r4.chat === "geen chat", `de chat open: niets (${r4.chat})`);
  moet(r4.menu === "menu", "op het startscherm: niets");
  moet(r4.aan === "uit" && r4.daarna === "speelt", "gedrag.json aan = false zet het uit");

  // ---------- 6. de echte haakjes in het spel ----------
  const r6 = await ev(async () => { const s = window.__spel, W = s.W, C = s.C, wk = W.worms, uit = {}, gezegd = []; const zeg = wk.zeg.bind(wk); wk.zeg = (n, o) => { gezegd.push({ n, o: Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, v?.m?.naam ?? (typeof v === "object" && v ? "plek" : v)])) }); return zeg(n, o); };
    const welke = () => gezegd.map((x) => x.n);
    // (Dave staat vaak boven in het huis: neem iemand die op de grond staat, en sta vlak voor hem, zoals tools/vecht.cjs)
    gezegd.length = 0; const d = [C.paul, C.wim, C.dave].find((w) => w.g.visible && w.g.position.y < 1.5 && !w.zit && !w.weg && !w.vecht) ?? C.wim; const L = s.loop; s.loop.trap = null; uit.klapOp = d.m.naam;
    const f = { x: Math.sin(d.g.rotation.y), z: Math.cos(d.g.rotation.y) }; L.pos.set(d.g.position.x + f.x * 0.9, d.g.position.y, d.g.position.z + f.z * 0.9); L.yaw = Math.atan2(-f.x, -f.z); s.peppie.g.position.copy(L.pos);
    for (const w of [C.paul, C.wim, C.dave]) if (w !== d) w.g.position.x += 40;
    W.vecht.sla(); for (let k = 0; k < 20; k++) s.lus("test"); uit.klap = gezegd.map((x) => x.n + ":" + x.o.slachtoffer); uit.daveVecht = d.vecht?.fase ?? null;
    for (const w of [C.paul, C.wim, C.dave]) if (w !== d) w.g.position.x -= 40; d.vecht = null;
    // de cobra: Bob gooit (vrij); de knal vlak bij Paul
    for (let k = 0; k < 5; k++) s.lus("test");
    uit.gooi = W.cobra.gooi(); uit.naGooi = welke();
    for (let k = 0; k < 120 && W.cobra.bezig; k++) s.lus("test");
    gezegd.length = 0; const pp = C.paul.g.position.clone(); C.paul.g.visible = true; C.paul.vecht = null; W.cobra.ontplof(pp.clone().add(new s.THREE.Vector3(0.6, 0, 0)), false);
    uit.knal = gezegd.map((x) => x.n + ":" + (x.o.slachtoffer ?? "-")); uit.omver = W.cobra.laatste.omver;
    // de meter van Wim
    gezegd.length = 0; W.meter.doe(C.wim, { leider: true }); uit.meter = gezegd.map((x) => x.n + ":" + x.o.dader);
    for (let k = 0; k < 60; k++) s.lus("test");
    // het zwembad: springen
    gezegd.length = 0; try { W.zwem.spring("bommetje", s.peppie, s.peppie.g.position.clone()); } catch (e) { uit.springFout = e.message; } uit.spring = welke();
    wk.zeg = zeg;
    // de wachtrij loopt af: de zinnen klinken echt (met de kans op 1)
    const G = W.gedrag.wormsstem, oudK = { ...G.kans }; for (const k in G.kans) G.kans[k] = 1; G.kans.praat = 0; wk.reset(); wk.rnd = null;
    wk.zeg("cobra-gooi", { dader: s.peppie, na: 0.35 }); for (let k = 0; k < 10; k++) wk.stap(0.05); uit.wachtrij = wk.log.map((x) => x.gebeurtenis + ":" + x.uitkomst);
    G.kans = oudK; return uit; });
  console.log(JSON.stringify(r6));
  moet(r6.gooi && r6.naGooi.includes("cobra-gooi"), "cobra gooien: de Worms-stem wordt gevraagd");
  moet(r6.omver.includes("paul") && r6.knal.includes("cobra-raak:paul") && r6.knal.includes("wraak:paul"), `de knal: ${r6.knal}`);
  moet(r6.meter.includes("meter:wim"), `de meter van Wim: ${r6.meter}`);
  moet(r6.klap.includes(`klap:${r6.klapOp}`), `een klap tegen ${r6.klapOp}: ${r6.klap} (${r6.daveVecht})`);
  moet(r6.spring.includes("spring") && !r6.springFout, `springen in het zwembad: ${r6.spring} ${r6.springFout ?? ""}`);
  moet(r6.wachtrij.join() === "cobra-gooi:speelt", `met wachttijd: klinkt na 0,35 s (${r6.wachtrij})`);

  // vangst en vis kwijt (src/main.js): zitten in de code van het vissen; controleer dat de aanroep er staat
  const fs = require("fs"), main = fs.readFileSync(require("path").join(__dirname, "../src/main.js"), "utf8");
  moet(/W\.worms\?\.zeg\("vangst"/.test(main) && (main.match(/W\.worms\?\.zeg\("kwijt"/g) ?? []).length >= 4, "vangst en vis kwijt (lijnbreuk, los, te laat, mis) vragen een Worms-stem");
  const eigen = fouten.filter((x) => !/talk\.bobvindt|WebSocket|ERR_|net::|Failed to load resource|computeBoundingBox\(\): Computed min\/max have NaN/.test(x));   // de NaN-melding van three.js kwam er al vóór de Worms-stemmen (zie git stash-proef)
  moet(eigen.length === 0, `geen fouten in de console (${eigen.length}${fouten.length - eigen.length ? `, ${fouten.length - eigen.length} netwerk` : ""})`);
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
