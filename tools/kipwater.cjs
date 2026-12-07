// node tools/kipwater.cjs — een kip in het water (Paul, issue #18; Bob 4-12 "bouw 5"):
//  1. een kip die in het water komt, drijft: y rond het water (niet op de bodem, niet erboven), en de stroom neemt hem mee;
//  2. met kans 1 pakt een grote meerval hem binnen een paar seconden: de kip is weg, en later komt er een nieuwe bij het hok (het aantal klopt);
//  3. met kans 1 pakt een beverrat hem (het echte model, src/beverrat.js);
//  4. een kip die in paniek op de rand van de kant/steiger stuit, kan fladderend het water in vallen (valt_erin);
//  5. de rest: kippen.trap werkt nog, de kippen lopen nog, en de spellus geeft geen fouten.
//  KIPWATER_BEELD=1: daarnaast één beeld van de drijvende kip (<tmp>/lot/kipwater/drijft.png; tekenen duurt op SwiftShader minuten).
const fs = require("fs"), path = require("path");
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 640, height: 400 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT (pagina)", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; s.spel.vasteDt = 0.1; s.spel.geenBeeld = true; await s.start("vrij"); s.spel.vasteDt = 0.1; s.spel.geenBeeld = true; });
  console.log("gestart");
  // hulpjes in de pagina: n stappen van de spellus (met de fouten geteld), een plek in het water, de meervallen stilzetten
  await p.evaluate(() => { const s = window.__spel, W = s.W, K = s.kippen;
    window.__kw = {
      stap(n, tot) { let i = 0; for (; i < n; i++) { s.lus("test"); if (tot && tot()) { i++; break; } } return i; },
      /** het punt in het water het dichtst bij de tuin met afstand tot de kant tussen o0 en o1 en genoeg diepte */
      water(o0, o1, diep = 1.2) { let best = null, bd = Infinity; const t = W.tuin;
        for (let dx = -60; dx <= 60; dx += 1.5) for (let dz = -60; dz <= 60; dz += 1.5) { const x = t.x + dx, z = t.z + dz, o = W.oever(x, z);
          if (o < o0 || o > o1 || !K.water.nat(x, z) || W.diepte(x, z) < diep) continue; const d = Math.hypot(dx, dz); if (d < bd) { bd = d; best = { x, z }; } } return best; },
      geenMeerval() { for (const v of s.vb.alle()) v.kipAard = { ziet_m: 0, hapt: 0, komt_s: 4 }; },
      geenRat() { for (const k of K.lijst) if (k.nat) k.nat.ratT = null; },
    }; });

  // ---- 1. drijven en afdrijven ----
  let r = await p.evaluate(() => { const s = window.__spel, W = s.W, K = s.kippen, kw = window.__kw;
    const q = kw.water(6, 30); if (!q) return { geen: true };
    const k = K.lijst[3]; k.actie = null; k.g.position.set(q.x, 0, q.z); kw.geenMeerval(); K.inWater(k); kw.geenRat(); k.nat.a.drijft_s = 999; k.nat.a.peddelt_ms = 0.08;
    const van = k.g.position.clone(); let yLo = 9, yHi = -9, bodem = -W.diepte(q.x, q.z), nat = 0;
    for (let i = 0; i < 150; i++) { s.lus("test"); if (!k.nat) break; nat++; const y = k.g.position.y; yLo = Math.min(yLo, y); yHi = Math.max(yHi, y); }
    const st = K.water.stroom, d = k.g.position.clone().sub(van), mee = d.x * st.x + d.z * st.z;
    return { q, nat, yLo: +yLo.toFixed(3), yHi: +yHi.toFixed(3), bodem: +bodem.toFixed(2), mee: +mee.toFixed(2), zicht: k.g.visible, a: k.nat?.a, oever: +W.oever(k.g.position.x, k.g.position.z).toFixed(2) }; });
  console.log("drijven", JSON.stringify(r));
  moet(!r.geen, "er is een plek in het water bij de tuin");
  moet(r.nat === 150, "de kip blijft 15 s in het water liggen (niet weg, niet meteen op de kant)");
  moet(r.yLo > -0.3 && r.yHi < -0.1 && r.yLo > r.bodem + 0.3, "hij drijft: y tussen -0,3 en -0,1 (de buik onder water, rug erboven), ver boven de bodem");
  moet(r.mee > 0.12 * 15 * 0.6, "de stroom neemt hem mee (" + r.mee + " m in 15 s)");

  // (eventueel) één beeld van de drijvende kip
  if (process.env.KIPWATER_BEELD === "1") {
    const png = await p.evaluate(() => { const s = window.__spel, k = s.kippen.lijst[3], q = k.g.position; s.spel.geenBeeld = true;
      s.camera.position.set(q.x + 1.6, 0.9, q.z + 1.6); s.camera.lookAt(q.x, q.y + 0.1, q.z); s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); });
    const f = path.join(uitmap("kipwater"), "drijft.png"); fs.writeFileSync(f, Buffer.from(png.split(",")[1], "base64")); console.log("beeld:", f);
  }

  // ---- 2. de meerval (kans 1) ----
  r = await p.evaluate(() => { const s = window.__spel, W = s.W, K = s.kippen, kw = window.__kw, k = K.lijst[3], q = k.g.position;
    if (!k.nat) return { droog: true };
    const m = s.vb.alle().find((v) => v.soort === "Meerval"); if (!m) return { geenMeerval: true };
    m.lengte = Math.max(m.lengte, 1.6); m.vast = false; let gezet = false;
    for (let a = 0; a < 6.28 && !gezet; a += 0.4) { const x = q.x + Math.cos(a) * 5, z = q.z + Math.sin(a) * 5; if (W.diepte(x, z) > 1.5) { m.x = m.x0 = m.tx = x; m.z = m.z0 = m.tz = z; m.d = 1.2; gezet = true; } }
    m.kipAard = { ziet_m: 40, hapt: 1, komt_s: 3 }; const n0 = K.tel.meerval, lijst0 = K.lijst.length;
    const n = kw.stap(150, () => k.nat?.lot === "weg"); return { gezet, s: +(n * 0.1).toFixed(1), lot: k.nat?.lot, zicht: k.g.visible, gepakt: K.tel.meerval - n0, lijst0, lijst: K.lijst.length, happer: s.vb.hapBezig != null }; });
  console.log("meerval", JSON.stringify(r));
  moet(r.lot === "weg" && r.gepakt === 1 && r.zicht === false, `een grote meerval pakt de kip (na ${r.s} s) en de kip is weg`);
  moet(r.s <= 10, "binnen 10 s");
  r = await p.evaluate(() => { const s = window.__spel, K = s.kippen, kw = window.__kw, k = K.lijst[3]; const n0 = K.tel.nieuw; if (k.nat) k.nat.nieuw = Math.min(k.nat.nieuw, 2);
    const n = kw.stap(60, () => !k.nat); const q = k.g.position; return { n, nieuw: K.tel.nieuw - n0, zicht: k.g.visible, mag: K.mag(q.x, q.z), lijst: K.lijst.length, zichtbaar: K.lijst.filter((x) => x.g.visible).length }; });
  console.log("nieuwe kip", JSON.stringify(r));
  moet(r.nieuw === 1 && r.zicht && r.mag, "daarna komt er een nieuwe kip bij, op het land");
  moet(r.zichtbaar === r.lijst, "het aantal kippen klopt weer (" + r.zichtbaar + " van " + r.lijst + " te zien)");

  // ---- 3. de beverrat (kans 1) ----
  r = await p.evaluate(() => { const s = window.__spel, W = s.W, K = s.kippen, kw = window.__kw;
    const q = kw.water(2.5, 5, 0.3); if (!q) return { geen: true };
    const g = W.gedrag["dieren/beverrat"].kip; window.__kw.oudRat = { ...g }; Object.assign(g, { grijpt: [1, 1], ziet_m: [40, 40], kijkt_s: [0.5, 0.5] });
    const k = K.lijst[5]; k.actie = null; k.g.position.set(q.x, 0, q.z); kw.geenMeerval(); K.inWater(k); k.nat.a.drijft_s = 999; k.nat.a.peddelt_ms = 0; window.__kw.rk = k; window.__kw.rat0 = K.tel.rat; return { q }; });
  moet(!r.geen, "er is een plek in het water dicht bij de kant (voor de beverrat)");
  let rat = null;
  for (let ronde = 0; ronde < 8 && !r.geen; ronde++) {
    rat = await p.evaluate(() => { const s = window.__spel, K = s.kippen, kw = window.__kw, k = kw.rk;
      const n = kw.stap(150, () => k.nat?.lot === "weg" || !k.nat); return { n, lot: k.nat ? (k.nat.lot ?? "drijft") : "droog" /* (6-12) lot null = drijft nog (de rat is onderweg of het model laadt), niet droog */, zicht: k.g.visible, gepakt: K.tel.rat - kw.rat0, rat: !!K.rat, fase: k.nat?.rat?.fase, klaar: s.W.beverrat.klaar?.() }; });
    console.log("beverrat", ronde, JSON.stringify(rat)); if (rat.lot !== "kip" && (rat.lot === "weg" || rat.lot === "droog")) break;
    await new Promise((z) => setTimeout(z, 2000));   // het model laden
  }
  moet(rat && rat.lot === "weg" && rat.gepakt === 1 && !rat.zicht, "een beverrat zwemt erheen en neemt de kip mee: weg");
  await p.evaluate(() => { const s = window.__spel; Object.assign(s.W.gedrag["dieren/beverrat"].kip, window.__kw.oudRat); const k = window.__kw.rk; if (k.nat) k.nat.nieuw = 0.1; window.__kw.stap(5); });

  // ---- 4. in paniek van de rand het water in ----
  r = await p.evaluate(() => { const s = window.__spel, W = s.W, K = s.kippen, kw = window.__kw;
    // een plek op het land of een steiger, met 1,2 m verderop water
    let A = null, R = null; const t = W.tuin;
    zoek: for (let dx = -40; dx <= 40; dx += 0.5) for (let dz = -40; dz <= 40; dz += 0.5) { const x = t.x + dx, z = t.z + dz; if (!K.mag(x, z)) continue;
      for (let a = 0; a < 6.28; a += 0.5) { const rx = Math.sin(a), rz = Math.cos(a); if (!K.mag(x + rx * 0.1, z + rz * 0.1) && K.water.nat(x + rx * 1.2, z + rz * 1.2) && K.water.nat(x + rx * 1.8, z + rz * 1.8)) { A = { x, z }; R = { x: rx, z: rz }; break zoek; } } }
    if (!A) return { geen: true };
    const k = K.lijst[7]; k.actie = null; k.nat = null; k.vlucht = null; k.g.visible = true; k.g.position.set(A.x, K.grond(A.x, A.z), A.z); k.doel = { x: A.x + R.x * 3, z: A.z + R.z * 3 }; k.ren = 1; k.fladder = 2; k.wacht = 0; k.valt = 1; kw.geenMeerval();
    const w0 = K.tel.water; let vloog = false; const n = kw.stap(40, () => { vloog ||= !!k.vlucht; return !!k.nat; }); kw.geenRat(); if (k.nat) k.nat.a.drijft_s = 5;
    return { A, n, vloog, nat: !!k.nat, water: K.tel.water - w0, y: +k.g.position.y.toFixed(2) }; });
  console.log("rand", JSON.stringify(r));
  moet(!r.geen && r.vloog && r.nat && r.water === 1, "een kip in paniek op de rand fladdert het water in en drijft");

  // ---- 5. de rest: trap, lopen, en geen fouten ----
  r = await p.evaluate(() => { const s = window.__spel, K = s.kippen, kw = window.__kw, V = (x, z) => new s.THREE.Vector3(x, 0, z);
    const k = K.lijst.find((q) => !q.nat && !q.vlucht && q.g.visible && !q.actie && q !== K.lijst[7]); const q = k.g.position, voor = V(q.x - 0.5, q.z);
    const n = K.trap(voor, V(1, 0), 1.2, 1); const vl = !!k.vlucht;
    const pos0 = K.lijst.map((x) => x.g.position.clone()); kw.stap(150);
    const liep = K.lijst.filter((x, i) => x.g.visible && !x.nat && x.g.position.distanceTo(pos0[i]) > 0.3).length;
    const k7 = K.lijst[7]; return { n, vl, liep, k7: k7.nat ? "nat" : k7.vlucht ? "vlucht" : "land", tel: K.tel }; });
  console.log("rest", JSON.stringify(r));
  moet(r.n >= 1 && r.vl, "kippen.trap: de kip vliegt nog de lucht in");
  moet(r.liep >= 4, "de kippen lopen nog rond (" + r.liep + " verplaatst in 15 s)");
  moet(r.k7 !== "nat", "de gevallen kip klautert zelf weer op de kant (drijft_s op 5 gezet)");

  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })().catch((e) => { console.log("FOUT", e); process.exit(1); });
