// node tools/stoelwater.cjs — (Bob 6-12) "Ik schop de stoel onder iemand vandaan … het liefst met stoel en al het water in. Hij roept dan iets …
// Als Paul of een ander in het water ligt, moet hij via het trapje eruit." Regressietest (src/stoelwater.js):
//  1. steigertalk, jij (Dave) staat op: de rest blijft zitten
//  2. een trap tegen Wims stoel aan de waterkant: Wim en zijn stoel vliegen de Lot in, de kreet klinkt, plons
//  3. Wim zwemt naar het RVS-trapje, klimt eruit, druipt en staat weer op de steiger bij zijn plek; de stoel drijft
//  4. een klap (slaan) tegen Bobs stoel: geen water, Bob valt op de steiger (zoals tools/stoelweg.cjs)
//  5. jij zit weer, een ander schopt jouw stoel (samen spelen): jij ligt in het water, zwemt zelf naar het trapje en klimt eruit
// BEELD=1: schermafbeeldingen (iPhone liggend) van de vlucht, het zwemmen en het eruit klimmen in <uit>/stoelwater.
if (process.env.BEELD) process.env.ZONDERBEELD = "1";   // stappen zonder tekenen; alleen voor elke foto één beeld (zoals tools/talkjn-beeld.cjs)
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const path = require("path");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
const BEELD = !!process.env.BEELD, UIT = uitmap("stoelwater");
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: BEELD ? { width: 844, height: 390 } : { width: 800, height: 450 }, deviceScaleFactor: Number(process.env.DPR ?? 1), isMobile: BEELD, hasTouch: BEELD }); await serveer(p);
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fout++; });
  p.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text().slice(0, 300)); });
  await p.goto(`http://spel.test/?${process.env.MOOI ? "" : "snel&"}kamer=test-stoelwater-${Date.now() % 1e6}`, { timeout: 2400000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 2400000 });
  // foto(naam, opWim): opWim = de camera schuin van opzij op Wim (modus "kijk" voor dat ene beeld), anders de gewone camera achter jou
  // ev: elke stap van de test met vasteDt 0,05; daartussen (en tijdens een foto, die minuten kan duren) staat het spel stil (vasteDt 0), anders
  // speelt de beeldlus van de pagina intussen verder en missen we de vlucht
  const ev = (fn, arg) => p.evaluate(async ([src, arg]) => { const s = window.__spel; s.spel.vasteDt = 0.05; try { return await (0, eval)("(" + src + ")")(arg); } finally { s.spel.vasteDt = 0; } }, [fn.toString(), arg ?? null]);
  let nr = 0; const foto = async (naam, opWim = false) => { if (!BEELD) return; await ev((opWim) => { const s = window.__spel, W = s.W, m = s.spel.modus;
      if (opWim) { const g = s.wim.g.position, v = W.talk.waterKant, zij = new s.THREE.Vector3(-v.z, 0, v.x); s.spel.modus = "kijk"; const y0 = Math.max(g.y, 0); s.camera.position.set(g.x + v.x * 1.6 + zij.x * 4.2, y0 + 1.3, g.z + v.z * 1.6 + zij.z * 4.2); s.camera.lookAt(g.x, y0 + 0.5, g.z); document.querySelector("#hud").hidden = true; }   // vanaf het water, schuin, zonder knoppen
      for (const st of document.querySelectorAll("style")) if (/visibility:hidden!important/.test(st.textContent)) st.remove();   // het canvas weer zichtbaar
      s.spel.vasteDt = 0; s.spel.geenBeeld = false; s.spel.teken(); s.spel.teken(); s.spel.geenBeeld = true; s.spel.modus = m; document.querySelector("#hud").hidden = false; }, opWim); await p.screenshot({ path: path.join(UIT, `${String(++nr).padStart(2, "0")}-${naam}.png`), timeout: 2400000 }); console.log("beeld", naam); };
  // ---------- 1 + 2: opstaan, Wims stoel het water in schoppen ----------
  const r1 = await ev(async () => { const s = window.__spel, W = s.W, out = {}; s.kiesSpeler("dave"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; W.talk.erbijTest = { jan: false, nicole: false }; await s.start("talk"); for (let k = 0; k < 5; k++) s.lus("test");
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
    const r = await ev(() => { const s = window.__spel, W = s.W, wim = s.wim; let f = W.stoelWater.fase(wim); const fl = [];
      for (let k = 0; k < (f === "vlucht" ? 4 : 40) && W.stoelWater.heeft(wim); k++) { s.lus("test"); const n = W.stoelWater.fase(wim); if (n !== f) { fl.push(n); f = n; if (["onder", "zwemt", "klimt", "druipt"].includes(n)) break; } }
      const g = wim.g.position, d = window.__wimStoel.body.position;
      return { fase: W.stoelWater.fase(wim), fl, y: +g.y.toFixed(2), inWater: W.inWater(g.x, g.z) && W.opSteiger(g.x, g.z) == null, stoelY: +d.y.toFixed(2), stoelNat: !!window.__wimStoel.nat, opSteiger: W.opSteiger(g.x, g.z), plons: window.__geluid.includes("plons-meerval") }; });
    fasen.push(...r.fl);
    if (r.fase === "vlucht" && vluchtBeeld < 2) { vluchtBeeld++; await foto("vlucht-" + vluchtBeeld, vluchtBeeld > 1); }
    if (r.fl.includes("onder")) { console.log("plons", JSON.stringify(r)); moet(r.plons, "plons bij het neerkomen"); await foto("plons", true); await ev(() => { for (let k = 0; k < 4; k++) window.__spel.lus("test"); }); await foto("plons-spetters", true); }
    if (r.fl.includes("zwemt")) { moet(r.inWater, "Wim zwemt in de Lot"); await foto("zwemt", true); }
    if (r.fl.includes("klimt")) { await foto("klimt-trapje", true); for (const n of [16, 22]) { await ev((n) => { for (let k = 0; k < n; k++) window.__spel.lus("test"); }, n); await foto("klimt-" + n, true); } }
    if (r.fl.includes("druipt")) { console.log("eruit", JSON.stringify(r)); moet(r.opSteiger != null && Math.abs(r.y - r.opSteiger) < 0.1, `Wim staat op de steiger na het trapje (y ${r.y}, dek ${r.opSteiger})`); await foto("druipt", true); }
    if (!r.fase) break;
  }
  console.log("fasen", fasen.join(" > "));
  moet(["onder", "zwemt", "klimt", "druipt", "terug"].every((f) => fasen.includes(f)), "Wim: plons, zwemmen, het trapje op, druipen, terug");
  const r3 = await ev(() => { const s = window.__spel, W = s.W, wim = s.wim; for (let k = 0; k < 20; k++) s.lus("test"); const g = wim.g.position, d = window.__wimStoel;
    const uit = W.stoelWater.uitgangen().find((u) => u.naam === "midden");
    return { bezig: W.stoelWater.heeft(wim), staat: !!wim.staat, zit: !!wim.zit, opSteiger: W.opSteiger(g.x, g.z), y: +g.y.toFixed(2), stoelNat: !!d.nat, stoelInWater: W.inWater(d.body.position.x, d.body.position.z), talk: W.talk.aan, drank: !!wim.eigen }; });
  console.log(JSON.stringify(r3));
  moet(!r3.bezig && r3.staat && r3.opSteiger != null && Math.abs(r3.y - r3.opSteiger) < 0.1, "Wim staat weer op de steiger bij zijn plek (zijn stoel drijft nog)");
  moet(r3.stoelNat && r3.stoelInWater, "de stoel drijft in de Lot");
  moet(r3.drank, "Wim heeft weer een Fristi");
  await foto("terug-op-plek", true);
  // ---------- 4: een klap tegen Bobs stoel: hij valt op de steiger, niet het water in ----------
  const r4 = await ev(() => { const s = window.__spel, W = s.W, T = W.talk, bob = T.wie.find((w) => w.m.naam === "bob"); const d = T.stoelVan(bob), pw = d.body.position, v = window.__naarWater;
    s.loop.pos.set(pw.x - v[0] * 0.8, pw.y, pw.z - v[1] * 0.8); s.loop.yaw = Math.atan2(v[0], v[1]); s.peppie.g.position.copy(s.loop.pos); s.lus("test");
    const o = W.stoelWater.schop; let res = "niet"; W.stoelWater.schop = (...a) => { const r = o(...a); res = r ? r.soort + ":" + r.w.m.naam : "null:" + a[3].map((z) => z.w.m.naam).join(); return r; }; const p0 = d.body.position.clone();
    // een klap (kracht 0,6, zoals src/vechten.js bij slaan) recht op zijn stoel; via vecht.sla() draait je figuur naar wat het dichtst staat (vaak een kip bij het madentafeltje)
    W.stoelWater.schop(s.loop.pos, new s.THREE.Vector3(v[0], 0, v[1]), 0.6, W.talk.zitters()); let val = false; for (let k = 0; k < 80; k++) { s.lus("test"); if (bob.valt) val = true; }
    const g = bob.g.position; W.stoelWater.schop = o; return { res, schuif: +p0.distanceTo(d.body.position).toFixed(2), type: d.body.type, val, lot: W.stoelWater.heeft(bob), staat: !!bob.staat, zit: !!bob.zit, hoogte: +(g.y - W.vloer(g.x, g.z)).toFixed(2) }; });
  console.log(JSON.stringify(r4));
  moet(!r4.lot && (r4.val || r4.staat) && r4.hoogte < 0.15, "een klap: Bob valt op de steiger (niet het water in, niet zweven)");
  // ---------- 5: jij zit, een ander schopt jouw stoel ----------
  const r5 = await ev(async () => { const s = window.__spel, W = s.W; W.talk.erbijTest = { jan: false, nicole: false }; await s.start("talk"); for (let k = 0; k < 5; k++) s.lus("test"); const v = window.__naarWater;
    W.geschopt([v[0], v[1], 0, 0, 0]); for (let k = 0; k < 3; k++) s.lus("test");
    return { modus: s.spel.modus, lot: W.stoelWater.heeft(s.peppie), talkAan: W.talk.aan, wimZit: !!s.wim.zit }; });
  console.log(JSON.stringify(r5));
  moet(r5.modus === "rivier" && r5.lot, "jouw stoel geschopt: jij gaat met stoel en al de Lot in");
  moet(r5.talkAan, "de steigertalk gaat door zonder jou");
  // zelf zwemmen: de stick naar het trapje, en Eruit
  let r6 = null;
  for (let ronde = 0; ronde < 60; ronde++) {
    r6 = await ev(() => { const s = window.__spel, W = s.W, w = s.peppie, uit = W.stoelWater.uitgangen().find((u) => u.naam === "midden"); let knop = false, fasen = [];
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
  const r7 = await ev(() => { const s = window.__spel, W = s.W; const ver = W.talk.midden.clone().addScaledVector(W.talk.waterKant, -32); ver.y = W.vloer(ver.x, ver.z); s.loop.pos.copy(ver); s.peppie.g.position.copy(ver); for (let k = 0; k < 4; k++) s.lus("test"); s.spel.geenBeeld = false; s.spel.vasteDt = null; return { talk: W.talk.aan, wimZit: !!s.wim.zit }; });
  moet(!r7.talk, "ver weg gelopen: de steigertalk houdt op");
  // ---------- 6: samen spelen: een echte speler (hier nagebootst) zit bij hem op een stoel ----------
  const r8 = await ev(() => { const s = window.__spel, W = s.W, T = W.talk; s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; const out = {};
    const sp = W.samen.spul; const verstuurd = []; W.samen.spul = (id, w) => verstuurd.push([id, w]);
    // Wim (een echte speler) zit op de rand van de middelste steiger, maar hier staat daar geen stoel: hij moet staan, niet zweven
    const m = T.midden, v = T.waterKant, plek = m.clone().addScaledVector(v, 0.6); plek.y = W.vloer(plek.x, plek.z) + 0.05;
    W.samen.online.set("wim", { naam: "wim", p: [plek.x, plek.y, plek.z], yaw: Math.atan2(v.x, v.z), houding: "Sitting_Idle_Loop", talk: true, t: performance.now() });
    for (let k = 0; k < 6; k++) s.lus("test"); const g = s.wim.g.position; out.extern = !!s.wim.extern; out.zweeftNiet = !!s.wim.zweeftNiet; out.hoogte = +(g.y - W.vloer(g.x, g.z)).toFixed(2); out.houding = s.wim.m.huidig;
    // nu wel een stoel onder hem: dan zit hij; een trap ertegen stuurt hem een bericht (hij gaat er op zijn eigen scherm in)
    const d = W.fys.dingen.find((x) => /stoel/.test(x.soort) && !x.nat && x.soort !== "adirondack"); d.body.type = 1; d.body.position.set(plek.x, W.vloer(plek.x, plek.z) + 0.001, plek.z); d.body.velocity.setZero(); d.body.sleep();
    for (let k = 0; k < 4; k++) s.lus("test"); out.zitMetStoel = !s.wim.zweeftNiet && /^Sitting/.test(s.wim.m.huidig ?? "");
    s.start("vrij", { hier: true }); s.loop.pos.set(plek.x - v.x * 0.85, W.vloer(plek.x - v.x * 0.85, plek.z - v.z * 0.85), plek.z - v.z * 0.85); s.loop.yaw = Math.atan2(v.x, v.z); s.peppie.g.position.copy(s.loop.pos); s.lus("test");
    s.W.vecht.schop(); for (let k = 0; k < 30 && !verstuurd.some((x) => x[0] === "schop-wim"); k++) s.lus("test");
    out.bericht = verstuurd.find((x) => x[0] === "schop-wim")?.[1] ?? null; out.stoelVliegt = d.body.velocity.length() > 1 || !!d.nat;
    W.samen.online.delete("wim"); W.samen.spul = sp; s.wim.extern = false; s.spel.geenBeeld = false; s.spel.vasteDt = null; return out; });
  console.log(JSON.stringify(r8));
  moet(r8.extern && r8.zweeftNiet && Math.abs(r8.hoogte) < 0.08 && !/^Sitting/.test(r8.houding ?? ""), "samen: een echte speler die bij hem zit, staat hier op de steiger als er geen stoel onder hem staat (niet zweven)");
  moet(r8.zitMetStoel, "samen: staat er wel een stoel onder hem, dan zit hij");
  moet(!!r8.bericht && r8.stoelVliegt, "samen: een trap tegen zijn stoel stuurt hem een bericht (schop-wim) en de stoel vliegt");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })().catch((e) => { console.log("FOUT", e.message); process.exit(1); });
