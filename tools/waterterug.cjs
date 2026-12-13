// node tools/waterterug.cjs — (hotfix 13-12, Bob) een los ding dat in de Lot valt, stuiterde heen en weer (de plons telkens opnieuw) en dreef de
// verkeerde kant op. Nu: één plons, en na 6 s staat het weer op zijn eigen plek, stil. In het zwembad blijft het drijven; een stoel met iemand erin
// (src/stoelwater.js) blijft in het water.
const { lanceer, serveer } = require("./omgeving.cjs");
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }); let fout = 0;
  const moet = (ok, t) => { console.log((ok ? "ok   " : "FOUT ") + t); if (!ok) fout++; };
  await serveer(p); p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel"); await p.waitForSelector("#menu:not([hidden])", { timeout: 900000 });
  const r = await p.evaluate(() => { const s = window.__spel, W = s.W, F = W.fys; s.start("vrij"); const uit = {};
    let plons = 0; const pl = s.geluid.plons; s.geluid.plons = (...a) => { plons++; return pl?.apply(s.geluid, a); };
    const d = F.dingen.find((x) => x.soort === "klapstoel" || x.soort === "kunststofstoel"); if (!d) return { geen: true };
    // een plek in de Lot, 3 m voorbij het eind van de middelste steiger
    const e = W.steiger.eind, m = W.steiger.midden, r = e.clone().sub(m).setY(0).normalize(), w = e.clone().addScaledVector(r, 3);
    const speler = { pos: W.tuin.clone(), yaw: 0 }, stap = (n) => { for (let i = 0; i < n; i++) F.stap(0.05, speler); };
    d.body.position.set(w.x, 1.2, w.z); d.body.velocity.set(0, -3, 0); d.body.wakeUp(); d.body.type = 1;
    stap(20); uit.nat = d.nat; uit.inWater = W.inWater(d.body.position.x, d.body.position.z);
    stap(40); uit.plons = plons; const xs = []; for (let i = 0; i < 4; i++) { stap(10); xs.push(d.body.position.x); }
    stap(80); uit.terug = Math.hypot(d.body.position.x - d.start.x, d.body.position.z - d.start.z); uit.terugGezet = d.terugGezet ?? 0; uit.slaapt = d.body.sleepState === 2; uit.plonsNa = plons;
    // met iemand erin: niet terug
    const d2 = F.dingen.find((x) => x !== d && (x.soort === "klapstoel" || x.soort === "kunststofstoel")); const oud = W.stoelWater.stoelBezig; W.stoelWater.stoelBezig = (x) => x === d2;
    d2.body.position.set(w.x + 1, 0.3, w.z); d2.body.wakeUp(); stap(200); uit.bezigBlijft = Math.hypot(d2.body.position.x - d2.start.x, d2.body.position.z - d2.start.z) > 2; W.stoelWater.stoelBezig = oud;
    return uit; });
  moet(!r.geen, "er is een losse stoel om te testen");
  moet(r.nat && r.inWater, `de stoel ligt in de Lot (nat ${r.nat})`);
  moet(r.plons <= 1 && r.plonsNa <= 1, `één plons, niet telkens opnieuw (${r.plons}, daarna ${r.plonsNa})`);
  moet(r.terugGezet >= 1 && r.terug < 0.3, `na 6 s weer op zijn eigen plek (${r.terug?.toFixed(2)} m ervandaan, ${r.terugGezet}×)`);
  moet(r.bezigBlijft, "een stoel met iemand erin blijft in het water");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
