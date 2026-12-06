// node tools/stoelwater.cjs — (Bob 6-12) "Ik schop de stoel onder iemand vandaan … het liefst met stoel en al het water in. Hij roept dan iets …
// Als Paul of een ander in het water ligt, moet hij via het trapje eruit." Regressietest (src/stoelwater.js):
//  1. steigertalk, jij (Dave) staat op: de rest blijft zitten
//  2. een trap tegen Wims stoel aan de waterkant: Wim en zijn stoel vliegen de Lot in, de kreet klinkt, plons
//  3. Wim zwemt naar het RVS-trapje, klimt eruit, druipt en staat weer op de steiger bij zijn plek; de stoel drijft
//  4. een klap (slaan) tegen Bobs stoel: geen water, Bob valt op de steiger (zoals tools/stoelweg.cjs)
//  5. jij zit weer, een ander schopt jouw stoel (samen spelen): jij ligt in het water, zwemt zelf naar het trapje en klimt eruit
// BEELD=1: schermafbeeldingen (iPhone liggend) van de vlucht, het zwemmen en het eruit klimmen in <uit>/stoelwater.
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const path = require("path");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
const BEELD = !!process.env.BEELD, UIT = uitmap("stoelwater");
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: BEELD ? { width: 844, height: 390 } : { width: 800, height: 450 }, deviceScaleFactor: BEELD ? 2 : 1 }); await serveer(p);
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fout++; });
  p.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text().slice(0, 300)); });
  await p.goto("http://spel.test/?snel&kamer=test-stoelwater", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  let nr = 0; const foto = async (naam) => { if (!BEELD) return; await p.evaluate(() => { const s = window.__spel; s.spel.geenBeeld = false; s.spel.teken(); s.spel.geenBeeld = true; }); await p.screenshot({ path: path.join(UIT, `${String(++nr).padStart(2, "0")}-${naam}.png`) }); console.log("beeld", naam); };
  // ---------- 1 + 2: opstaan, Wims stoel het water in schoppen ----------
  const r1 = await p.evaluate(async () => { const s = window.__spel, W = s.W, out = {}; s.kiesSpeler("dave"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; await s.start("talk"); for (let k = 0; k < 5; k++) s.lus("test");
    window.__geluid = []; const sp = s.geluid.speel.bind(s.geluid); s.geluid.speel = (n, o) => { window.__geluid.push(n); return sp(n, o); };
    s.invoer.opstaanTik = true; s.lus("test"); for (let k = 0; k < 5; k++) s.lus("test");
    const T = W.talk, wim = s.wim; out.modus = s.spel.modus; out.talkAan = T.aan; out.wimZit = !!wim.zit; out.daveMee = T.doetMee(s.peppie);
    const d = T.stoelVan(wim); out.stoel = !!d; window.__wimStoel = d;
    // achter Wims stoel, met je gezicht naar het water
    const pw = d.body.position, v = T.waterKant;
    s.loop.pos.set(pw.x - v.x * 0.85, pw.y, pw.z - v.z * 0.85); s.loop.yaw = Math.atan2(v.x, v.z); s.peppie.g.position.copy(s.loop.pos); s.lus("test");
    window.__naarWater = [v.x, v.z];
    s.W.vecht.schop(); for (let k = 0; k < 30 && !W.stoelWater.heeft(wim); k++) s.lus("test");
    out.inLot = W.stoelWater.heeft(wim); out.fase = W.stoelWater.fase(wim); out.kreet = window.__geluid.includes("auw"); out.trap = window.__geluid.includes("trap");
    return out; });
  console.log(JSON.stringify(r1));
  moet(r1.modus === "vrij" && r1.talkAan && r1.wimZit, "opstaan uit de steigertalk: jij loopt, de rest blijft zitten");
  moet(!r1.daveMee, "jij doet niet meer mee aan de steigertalk");
  moet(r1.stoel && r1.inLot, `trap tegen Wims stoel aan de waterkant: Wim gaat de Lot in (fase ${r1.fase})`);
  moet(r1.kreet, "de kreet klinkt (auw.mp3, tot Bobs opname er is)");
  await foto("vlucht-begin");
  // de vlucht: tot de plons
  const fasen = []; let vluchtBeeld = 0;
  for (let ronde = 0; ronde < 40; ronde++) {
    const r = await p.evaluate(() => { const s = window.__spel, W = s.W, wim = s.wim; let f = W.stoelWater.fase(wim); const fl = [];
      for (let k = 0; k < (f === "vlucht" ? 3 : 40) && W.stoelWater.heeft(wim); k++) { s.lus("test"); const n = W.stoelWater.fase(wim); if (n !== f) { fl.push(n); f = n; if (["zwemt", "klimt", "druipt"].includes(n)) break; } }
      const g = wim.g.position, d = window.__wimStoel.body.position;
      return { fase: W.stoelWater.fase(wim), fl, y: +g.y.toFixed(2), inWater: W.inWater(g.x, g.z) && W.opSteiger(g.x, g.z) == null, stoelY: +d.y.toFixed(2), stoelNat: !!window.__wimStoel.nat, opSteiger: W.opSteiger(g.x, g.z), plons: window.__geluid.includes("plons-meerval") }; });
    fasen.push(...r.fl);
    if (r.fase === "vlucht" && vluchtBeeld < 2) { vluchtBeeld++; await foto("vlucht-" + vluchtBeeld); }
    if (r.fl.includes("onder")) { console.log("plons", JSON.stringify(r)); moet(r.plons, "plons bij het neerkomen"); await foto("plons"); }
    if (r.fl.includes("zwemt")) { moet(r.inWater, "Wim zwemt in de Lot"); await foto("zwemt"); }
    if (r.fl.includes("klimt")) { await foto("klimt-trapje"); }
    if (r.fl.includes("druipt")) { console.log("eruit", JSON.stringify(r)); moet(r.opSteiger != null && Math.abs(r.y - r.opSteiger) < 0.1, `Wim staat op de steiger na het trapje (y ${r.y}, dek ${r.opSteiger})`); await foto("druipt"); }
    if (!r.fase) break;
  }
  console.log("fasen", fasen.join(" > "));
  moet(["onder", "zwemt", "klimt", "druipt", "terug"].every((f) => fasen.includes(f)), "Wim: plons, zwemmen, het trapje op, druipen, terug");
  const r3 = await p.evaluate(() => { const s = window.__spel, W = s.W, wim = s.wim; for (let k = 0; k < 20; k++) s.lus("test"); const g = wim.g.position, d = window.__wimStoel;
    const uit = W.stoelWater.uitgangen().find((u) => u.naam === "midden");
    return { bezig: W.stoelWater.heeft(wim), staat: !!wim.staat, zit: !!wim.zit, opSteiger: W.opSteiger(g.x, g.z), y: +g.y.toFixed(2), stoelNat: !!d.nat, stoelInWater: W.inWater(d.body.position.x, d.body.position.z), talk: W.talk.aan, drank: !!wim.eigen }; });
  console.log(JSON.stringify(r3));
  moet(!r3.bezig && r3.staat && r3.opSteiger != null && Math.abs(r3.y - r3.opSteiger) < 0.1, "Wim staat weer op de steiger bij zijn plek (zijn stoel drijft nog)");
  moet(r3.stoelNat && r3.stoelInWater, "de stoel drijft in de Lot");
  moet(r3.drank, "Wim heeft weer een Fristi");
  await foto("terug-op-plek");
  // ---------- 4: een klap tegen Bobs stoel: hij valt op de steiger, niet het water in ----------
  const r4 = await p.evaluate(() => { const s = window.__spel, W = s.W, T = W.talk, bob = T.wie.find((w) => w.m.naam === "bob"); const d = T.stoelVan(bob), pw = d.body.position, v = window.__naarWater;
    s.loop.pos.set(pw.x - v[0] * 0.8, pw.y, pw.z - v[1] * 0.8); s.loop.yaw = Math.atan2(v[0], v[1]); s.peppie.g.position.copy(s.loop.pos); s.lus("test");
    s.W.vecht.sla(); let val = false; for (let k = 0; k < 80; k++) { s.lus("test"); if (bob.valt) val = true; }
    const g = bob.g.position; return { val, lot: W.stoelWater.heeft(bob), staat: !!bob.staat, zit: !!bob.zit, hoogte: +(g.y - W.vloer(g.x, g.z)).toFixed(2) }; });
  console.log(JSON.stringify(r4));
  moet(!r4.lot && (r4.val || r4.staat) && r4.hoogte < 0.15, "een klap: Bob valt op de steiger (niet het water in, niet zweven)");
  // ---------- 5: jij zit, een ander schopt jouw stoel ----------
  const r5 = await p.evaluate(async () => { const s = window.__spel, W = s.W; await s.start("talk"); for (let k = 0; k < 5; k++) s.lus("test"); const v = window.__naarWater;
    W.geschopt([v[0], v[1], 0, 0, 0]); for (let k = 0; k < 3; k++) s.lus("test");
    return { modus: s.spel.modus, lot: W.stoelWater.heeft(s.peppie), talkAan: W.talk.aan, wimZit: !!s.wim.zit }; });
  console.log(JSON.stringify(r5));
  moet(r5.modus === "rivier" && r5.lot, "jouw stoel geschopt: jij gaat met stoel en al de Lot in");
  moet(r5.talkAan, "de steigertalk gaat door zonder jou");
  // zelf zwemmen: de stick naar het trapje, en Eruit
  let r6 = null;
  for (let ronde = 0; ronde < 60; ronde++) {
    r6 = await p.evaluate(() => { const s = window.__spel, W = s.W, w = s.peppie, uit = W.stoelWater.uitgangen().find((u) => u.naam === "midden"); let knop = false, fasen = [];
      for (let k = 0; k < 20; k++) { const j = W.stoelWater.jij(w); if (!j) break; const g = w.g.position;
        s.cam.yaw = Math.atan2(-(uit.water.x - g.x), -(uit.water.z - g.z)); s.invoer.y = j.fase === "zwemt" ? 1 : 0; if (j.bijTrap) { s.invoer.y = 0; s.invoer.Btik = true; knop = true; }
        s.lus("test"); const f = W.stoelWater.fase(w); if (f && !fasen.includes(f)) fasen.push(f); }
      s.invoer.y = 0; const g = w.g.position; return { fase: W.stoelWater.fase(w), fasen, knop, modus: s.spel.modus, opSteiger: W.opSteiger(g.x, g.z), y: +g.y.toFixed(2), afst: +Math.hypot(uit.water.x - g.x, uit.water.z - g.z).toFixed(2) }; });
    if (ronde % 5 === 0 || !r6.fase) console.log(JSON.stringify(r6));
    if (r6.fase === "zwemt" && ronde === 3) await foto("jij-zwemt");
    if (r6.fase === "klimt") await foto("jij-klimt");
    if (!r6.fase) break;
  }
  moet(r6 && !r6.fase && r6.modus === "vrij" && r6.opSteiger != null && Math.abs(r6.y - r6.opSteiger) < 0.12, `jij zwemt naar het trapje, klimt eruit en loopt weer op de steiger (y ${r6?.y}, dek ${r6?.opSteiger})`);
  await foto("jij-eruit");
  // ver weglopen: de steigertalk houdt op en iedereen gaat terug
  const r7 = await p.evaluate(() => { const s = window.__spel, W = s.W; s.loop.pos.copy(W.tuin); s.peppie.g.position.copy(W.tuin); for (let k = 0; k < 4; k++) s.lus("test"); s.spel.geenBeeld = false; s.spel.vasteDt = null; return { talk: W.talk.aan, wimZit: !!s.wim.zit }; });
  moet(!r7.talk, "ver weg gelopen: de steigertalk houdt op");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })().catch((e) => { console.log("FOUT", e.message); process.exit(1); });
