// node tools/zwembad2.cjs — (Bob 6-12, ref/zwembad-tegels-pad-zeehond.jpg) het zwembad met mozaïektegeltjes, de thermometer met het zeehondje en de dikke pad:
//  1. de texturen: het bad en de treden met zwembad-tegels(.ktx2) + normal map, de rand met zwembad-rand(.ktx2); de KTX2-bestanden zijn echt opgehaald en gevuld
//  2. de thermometer drijft op het waterpeil (± 1 cm), blijft binnen het bad (niet boven de treden), beweegt, en wordt opzij geduwd door een zwemmer
//  3. de pad: overdag kruipt hij door de tuin (buiten het bad, op de grond), springt in het bad, zwemt; Nicole vist hem eruit en zet hem op het gras
// BEELD=1: schermafbeeldingen (<tmp>/lot/zwembad2): het bad met de tegels, de thermometer en de pad; Nicole met de pad in het net. MOOI=1 voor de mooie instellingen.
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const UIT = uitmap("zwembad2"); let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: process.env.MOOI ? 2 : 1 }); await serveer(p);   // iPhone liggend
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  const gehaald = new Set(); p.on("requestfinished", (r) => { const m = r.url().match(/assets\/(zwembad-[a-z-]+\.(?:ktx2|jpg))/); if (m) gehaald.add(m[1]); });
  // met BEELD: het spel tekent alleen als de test erom vraagt (spel.teken()); met MOOI duurt één beeld bij het zwembad minuten (SwiftShader)
  if (process.env.BEELD) await p.addInitScript(() => { window.__zonderBeeld = true; });
  await p.goto(`http://spel.test/?${process.env.MOOI ? "" : "snel&"}kamer=test-zb2`, { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.W.nacht?.zet(false); });
  // met BEELD: tussen de metingen niet tekenen (SwiftShader: minuten per beeld bij het zwembad); alleen bij een schermafbeelding één beeld
  if (process.env.BEELD) await p.evaluate(() => { window.__testStil = true; window.__spel.spel.geenBeeld = true; });
  await p.waitForTimeout(3000);

  if (!process.env.ALLEEN_BEELD) {   // ALLEEN_BEELD=1: alleen de schermafbeeldingen
  // 1. texturen
  const r1 = await p.evaluate(() => { const s = window.__spel, uit = {}; s.W.dom ??= null;
    s.scene.traverse((o) => { if (!o.isMesh) return; const m = o.material; if (!m?.name || uit[m.name]) return; if (["bak", "zwembadrand"].includes(m.name)) uit[m.name] = { map: !!m.map?.isCompressedTexture, gevuld: (m.map?.mipmaps?.length ?? 0) > 0, normaal: !!m.normalMap, normaalGevuld: (m.normalMap?.mipmaps?.length ?? 0) > 0, rep: m.map?.repeat.x }; });
    let trap = 0; s.scene.traverse((o) => { if (o.isMesh && o.material?.name === "bak") trap++; }); uit.bakStukken = trap; return uit; });
  console.log("texturen", JSON.stringify(r1), [...gehaald].join(" "));
  moet(r1.bak?.map && r1.bak.gevuld && r1.bak.normaal && r1.bak.normaalGevuld && Math.abs(r1.bak.rep - 1 / 0.6) < 1e-3, "het bad heeft de mozaïektegeltjes (KTX2, 60 cm per beeld) met reliëf");
  moet(r1.zwembadrand?.map && r1.zwembadrand.gevuld, "de rand heeft de korrelige steen (KTX2)");
  moet(r1.bakStukken >= 5 + 4, "de treden hebben dezelfde tegeltjes als het bad");
  moet(gehaald.has("zwembad-tegels.ktx2") && gehaald.has("zwembad-tegels-normaal.ktx2") && gehaald.has("zwembad-rand.ktx2") && ![...gehaald].some((f) => f.endsWith(".jpg")), "de KTX2-bestanden zijn opgehaald (geen .jpg)");

  // 2. de thermometer: 3 minuten drijven
  const r2 = await p.evaluate(() => { const s = window.__spel, W = s.W, T = W.thermometer; if (!T) return null; s.spel.vasteDt = 0.1; s.spel.geenBeeld = true;
    const p0 = T.p.clone(); let yMin = 9, yMax = -9, buiten = 0, weg = 0;
    for (let i = 0; i < 1800; i++) { s.lus("test"); yMin = Math.min(yMin, T.p.y - T.WATER); yMax = Math.max(yMax, T.p.y - T.WATER); if (!T.binnen()) buiten++; weg = Math.max(weg, Math.hypot(T.p.x - p0.x, T.p.z - p0.z)); }
    // een zwemmer vlak naast hem: hij gaat opzij
    const echt = W.zwem, pe = s.peppie.g.position, oud = pe.clone(); W.zwem = { fase: "zwemt" }; const v = T.p.clone(), plek = W.dom ? null : null;
    const wq = T.g.parent.localToWorld(T.p.clone().add(new s.THREE.Vector3(0.25, 0, 0))); pe.set(wq.x, wq.y, wq.z); const a0 = 0.25;
    for (let i = 0; i < 20; i++) T.stap(0.05); const lq = T.g.parent.worldToLocal(pe.clone()), a1 = Math.hypot(T.p.x - lq.x, T.p.z - lq.z);
    W.zwem = echt; pe.copy(oud); s.spel.geenBeeld = !!window.__testStil; s.spel.vasteDt = null;
    return { yMin, yMax, buiten, weg, a0, a1, x0: T.BIN.x0, trapX1: T.BIN.x0 }; });
  console.log("thermometer", JSON.stringify(r2));
  moet(!!r2, "de thermometer is er");
  moet(r2 && r2.yMin > -0.012 && r2.yMax < 0.012, "hij drijft op het waterpeil (deint hoogstens 1 cm)");
  moet(r2 && r2.buiten === 0, "hij blijft binnen het bad (niet boven de treden)");
  moet(r2 && r2.weg > 0.3, "hij dobbert rond (in 3 minuten meer dan 30 cm)");
  moet(r2 && r2.a1 > r2.a0 + 0.05, "een zwemmer duwt hem opzij");

  // 3. de pad overdag: kruipen in de tuin, het bad in, Nicole vist hem eruit
  const r3 = await p.evaluate(() => { const s = window.__spel, W = s.W, P = W.pad, ZB = W.zwembadInfo ?? null; if (!P) return null; s.spel.vasteDt = 0.1; s.spel.geenBeeld = true;
    // de speler ver weg (anders blijft de pad stil zitten en kijkt Nicole naar jou)
    if (s.spel.modus !== "vrij") s.start("vrij"); { const ver = W.domein.wereld(-30, 0, -40); s.loop.pos.set(ver.x, W.vloer(ver.x, ver.z), ver.z); } for (let i = 0; i < 3; i++) s.lus("test"); P.zetTuin();   /* echt ver weg: de pad schrikt van wie dichtbij is */ const t0 = P.lokaal.clone(); let fasen = new Set(), inBad = 0, minW = 9, kroop = 0;
    for (let i = 0; i < 600; i++) { s.lus("test"); fasen.add(P.fase); if (P.inBad) inBad++; const l = P.lokaal; kroop = Math.max(kroop, Math.hypot(l.x - t0.x, l.z - t0.z)); }
    const tuinOk = !fasen.has("zwemt"), grond = Math.abs(P.pad.position.y - W.vloer(P.pad.position.x, P.pad.position.z)) < 0.02;
    // naar het bad
    P.naarHetBad(); let sprong = -1; for (let i = 0; i < 3000 && !P.inBad; i++) { s.lus("test"); if (P.fase === "springt" && sprong < 0) sprong = i; }
    const zwom = P.inBad, waterY = W.zwem.peil, dy = P.pad.position.y - waterY;
    // Nicole
    const nn = W.nicoleNet, nic = W.bewonersLijst[1]; const nf = new Set(); let hebbes = false, gras = null;
    for (let i = 0; i < 3000; i++) { s.lus("test"); nf.add(nn.N.fase); if (nn.N.fase === "hebbes") hebbes = true; if (hebbes && P.fase === "tuin" && !gras) { gras = { l: P.lokaal, y: P.pad.position.y, vloer: W.vloer(P.pad.position.x, P.pad.position.z), zichtbaar: P.pad.visible }; } if (gras && nn.N.fase === "rust") break; }
    s.spel.geenBeeld = !!window.__testStil; s.spel.vasteDt = null;
    return { fasen: [...fasen], kroop, tuinOk, grond, sprong, zwom, dy, nicole: [...nf], hebbes, gras, nu: nn.N.fase, padNu: P.fase }; });
  console.log("pad", JSON.stringify(r3));
  moet(!!r3, "de pad is er");
  moet(r3 && r3.tuinOk && r3.kroop > 0.3 && r3.fasen.includes("tuin") && r3.grond, "overdag kruipt hij door de tuin (op de grond, niet in het bad)");
  moet(r3 && r3.sprong >= 0 && r3.zwom && Math.abs(r3.dy + 0.045) < 0.02, "hij springt in het bad en zwemt, de kop boven water");
  moet(r3 && r3.hebbes && r3.nicole.includes("padNaarGras"), "Nicole vist hem eruit met haar netje");
  const ZB = await p.evaluate(() => { const Z = window.__spel.W.zwem.__ZB; return { x: Z.x, z: Z.z, b: Z.b, d: Z.d }; });
  const opGras = r3?.gras && (Math.abs(r3.gras.l.z - ZB.z) > ZB.d / 2 + 1.8 || Math.abs(r3.gras.l.x - ZB.x) > ZB.b / 2 + 1.8) && Math.abs(r3.gras.y - r3.gras.vloer) < 0.02 && r3.gras.zichtbaar;
  moet(!!opGras, "en zet hem op het gras (buiten de tegelrand, op de grond)");
  moet(r3 && r3.nu === "rust", "daarna zet ze het netje terug");
  }

  if (process.env.BEELD) {
    // vaste standpunten (modus "kijk": de camera staat waar de test hem zet), in de assen van het domein; de speler ver weg (de pad blijft anders stil zitten)
    // eerst 40 stappen zonder beeld (de pad, de thermometer en Nicole bewegen), dan precies één beeld (spel.teken()) en vastleggen
    const shot = async (naam, doe, arg) => { const ok = await p.evaluate(doe, arg); if (ok === false) { console.log("geen beeld", naam); return; }
      await p.evaluate(() => { const s = window.__spel; s.spel.vasteDt = 0.001; s.spel.geenBeeld = false; s.spel.teken(); s.spel.geenBeeld = true; s.spel.vasteDt = null; });
      await p.screenshot({ path: `${UIT}/${naam}.png`, timeout: 900000 }); console.log("beeld", `${UIT}/${naam}.png`); };
    await p.evaluate(() => { const s = window.__spel, W = s.W, Z = W.dom ?? null; const T = W.thermometer, wer = (x, y, z) => T.g.parent.localToWorld(new s.THREE.Vector3(x, y, z)), ZB = W.zwem.__ZB;
      const ver = wer(ZB.x + 12, 0, ZB.z - ZB.d / 2 - 12); s.loop.pos.set(ver.x, s.loop.pos.y, ver.z); s.peppie.g.position.set(ver.x, s.peppie.g.position.y, ver.z); s.spel.modus = "kijk";
      window.__kijk = (oog, doel) => { const o = wer(...oog), t = wer(...doel); s.camera.position.copy(o); s.camera.lookAt(t); for (const k of s.kippen.lijst ?? []) if (k.g && k.g.position.distanceTo(t) < 1.6) k.g.visible = false;   /* geen kip voor de lens */ s.zon.target.position.copy(t); s.zon.position.copy(t).add(new s.THREE.Vector3(40, 70, 25)); };
      window.__stappen = (n = 40) => { s.spel.vasteDt = 0.05; for (let i = 0; i < n; i++) s.lus("test"); s.spel.vasteDt = null; }; });
    // 1. van bovenaf de hoek van het bad (zoals Bobs foto): de tegeltjes, de rand, de thermometer en de pad op de rand
    await shot("tegels-boven", () => { const s = window.__spel, W = s.W, T = W.thermometer, P = W.pad, Z = W.zwem.__ZB, wer = (x, y, z) => T.g.parent.localToWorld(new s.THREE.Vector3(x, y, z)), hd = Z.d / 2;
      __stappen(1); T.p.set(Z.x + 1.4, T.WATER, Z.z - hd + 0.35); P.zetTuin(wer(Z.x + 2.05, 0, Z.z - hd - 0.18)); __stappen(2); T.p.set(Z.x + 1.4, T.WATER, Z.z - hd + 0.35); T.stap(0.01);
      P.pad.rotation.y = Math.atan2(...(() => { const d = wer(0, 0, 1).sub(wer(0, 0, 0)); return [d.x, d.z]; })());
      __kijk([Z.x + 1.75, Z.y + 1.25, Z.z - hd - 0.55], [Z.x + 1.75, Z.y - 0.35, Z.z - hd + 0.45]); });
    // 2. de thermometer van dichtbij
    await shot("thermometer", () => { const s = window.__spel, T = s.W.thermometer;
      __kijk([T.p.x - 0.12, T.p.y + 0.55, T.p.z - 0.3], [T.p.x, T.p.y + 0.02, T.p.z]);   /* schuin van boven: zonder horizon (anders minuten per beeld) */ });
    // 3. de dikke pad van dichtbij
    await shot("pad", () => { const s = window.__spel, P = s.W.pad, l = P.lokaal;
      __kijk([l.x + 0.12, l.y + 0.45, l.z - 0.25], [l.x, l.y + 0.02, l.z]); });
    // 4. Nicole met de pad in haar netje
    await shot("nicole-pad", () => { const s = window.__spel, W = s.W, P = W.pad, nn = W.nicoleNet; P.naarHetBad();
      for (let i = 0; i < 4000 && nn.N.fase !== "padNaarGras"; i++) { s.spel.vasteDt = 0.1; s.lus("test"); } s.spel.vasteDt = null; if (nn.N.fase !== "padNaarGras") return false;
      __stappen(15); const n = W.dom ? null : null, nic = W.bewonersLijst[1].g.position, l = W.thermometer.g.parent.worldToLocal(nic.clone());
      __kijk([l.x + 0.9, l.y + 3.2, l.z - 1.2], [l.x, l.y + 0.5, l.z]); });
  }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
