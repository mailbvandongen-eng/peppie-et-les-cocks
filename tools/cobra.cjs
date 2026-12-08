// node tools/cobra.cjs — (Bob 7-12) de cobra: alleen Bob heeft de knop en kan gooien; aansteken → gooien → landen → na de lont de knal.
// Bij de steigertalk: de stoelen binnen de straal vliegen omhoog en liggen daarna weer op de steiger of het gras (niet zwevend, niet door de vloer),
// wie erop zat valt achterover (het hoofd gaat van de knal af) en staat weer op; niemand gewond of verdwenen. Buiten de straal gebeurt niets.
// Daarna: iemand die op het gras staat, valt ook achterover en krabbelt op. Met BEELD=1 ook schermafbeeldingen (iPhone liggend, dag en nacht).
const BEELD = !!process.env.BEELD; if (BEELD) process.env.ZONDERBEELD = "1";   // met BEELD: stappen zonder te tekenen, één beeld per foto (SwiftShader is traag)
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap("cobra");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: BEELD ? { width: 844, height: 390 } : { width: 800, height: 450 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fout++; });
  await p.goto(`http://spel.test/?${BEELD ? "" : "snel&"}kamer=test-cobra`, { timeout: 1800000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1800000 });
  if (BEELD) await p.evaluate(() => { for (const st of document.querySelectorAll("style")) if (/visibility:hidden!important/.test(st.textContent)) st.remove(); });   // het canvas zichtbaar (alleen getekend bij een foto)
  const foto = async (naam) => { if (!BEELD) return; const t0 = Date.now(); await p.evaluate(() => { const s = window.__spel.spel; s.geenBeeld = false; s.teken(); s.teken(); s.geenBeeld = true; }); await p.screenshot({ path: `${UIT}/${naam}.png`, timeout: 2400000 }); console.log("beeld", `${UIT}/${naam}.png`, Math.round((Date.now() - t0) / 1000), "s"); };
  // 1. alleen Bob: Paul heeft geen knop en kan niet gooien
  const r1 = await p.evaluate(async () => { const s = window.__spel, W = s.W, out = {}; s.kiesSpeler("paul"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; for (let k = 0; k < 3; k++) s.lus("test");
    out.paulKnop = !document.querySelector("#cobraKnop").hidden; out.paulGooi = W.cobra.gooi(); out.paulKan = W.cobra.kan;
    s.kiesSpeler("bob"); await s.start("vrij"); for (let k = 0; k < 3; k++) s.lus("test");
    out.bob = s.spel.modus; out.bobKnop = !document.querySelector("#cobraKnop").hidden; out.bobKan = W.cobra.kan;
    const k = document.querySelector("#cobraKnop").getBoundingClientRect(); out.maat = [Math.round(k.width), Math.round(k.height)]; out.icoon = !!document.querySelector("#cobraKnop svg");
    return out; });
  console.log(JSON.stringify(r1));
  moet(!r1.paulKnop && !r1.paulGooi && !r1.paulKan, "als Paul: geen cobraknop en niet gooien");
  moet(r1.bob === "vrij" && r1.bobKnop && r1.bobKan && r1.icoon, "als Bob: de cobraknop (met icoon) staat er");
  moet(r1.maat[0] >= 44 && r1.maat[1] >= 44, `knop minstens 44 px (${r1.maat})`);
  // 2. de steigertalk: Bob staat op, loopt 8 m naar achteren en gooit naar het midden van de rij
  const r2 = await p.evaluate(async (AFSTAND) => { const s = window.__spel, W = s.W, T = W.talk, out = {}; await s.start("talk"); for (let k = 0; k < 5; k++) s.lus("test");
    s.invoer.opstaanTik = true; s.lus("test"); for (let k = 0; k < 3; k++) s.lus("test"); out.modus = s.spel.modus;
    const M = T.midden.clone(), wk = T.waterKant; s.loop.pos.copy(M).addScaledVector(wk, -AFSTAND); s.loop.pos.y = W.vloer(s.loop.pos.x, s.loop.pos.z); s.loop.yaw = Math.atan2(wk.x, wk.z); for (let k = 0; k < 3; k++) s.lus("test");
    const zitters = T.wie.filter((w) => w !== s.peppie && w.zit); out.zitters = zitters.map((w) => w.m.naam);
    // iemand buiten de straal: een bewoner die niet meedoet, 6,5 m opzij van het midden; en een stoel ver weg
    const rij = new s.THREE.Vector3(-wk.z, 0, wk.x), los = (W.bewonersLijst ?? []).find((w) => !T.wie.includes(w));
    if (los) { los.g.position.copy(M).addScaledVector(rij, 6.5).addScaledVector(wk, -1.2); los.g.position.y = W.vloer(los.g.position.x, los.g.position.z); }
    const ver = W.fys.dingen.filter((d) => /stoel|fauteuil|adirondack/.test(d.soort)).find((d) => Math.hypot(d.body.position.x - M.x, d.body.position.z - M.z) > 8); const verVoor = ver?.body.position.clone();
    // vóór de worp: de hoogte van elke stoel en waar het hoofd van elke zitter zit (t.o.v. zijn voeten), om straks mee te vergelijken
    const y0 = new Map(W.fys.dingen.map((d) => [d, d.body.position.y])), hoofd = new Map(zitters.map((w) => { const h = w.m.plek("DEF-head"); return [w, { x: h.x - w.g.position.x, z: h.z - w.g.position.z }]; }));
    window.__t = { M: M.clone(), zitters, los, ver, verVoor, y0, hoofd };
    out.gegooid = W.cobra.gooi({ x: M.x, z: M.z }); out.bezig = W.cobra.bezig;
    // de opnames worden bij het eerste gebruik gehaald; de testlus hieronder geeft de pagina geen tijd, dus hier even wachten
    for (let i = 0; i < 50 && !["cobra-lont", "cobra-knal", "cobra-dreun"].every((n) => s.geluid.buf?.[n]); i++) await new Promise((r) => setTimeout(r, 100));
    out.geluid = ["cobra-lont", "cobra-knal", "cobra-dreun"].filter((n) => s.geluid.buf?.[n]).map((n) => `${n} ${s.geluid.buf[n].duration.toFixed(1)} s`); return out; }, BEELD ? 5.5 : 8);   // voor de foto's dichterbij (nog steeds buiten de straal)
  console.log(JSON.stringify(r2));
  moet(r2.modus === "vrij" && r2.zitters.length >= 3, `steigertalk: Bob staat op, de rest blijft zitten (${r2.zitters})`);
  moet(r2.gegooid && r2.bezig, "Bob steekt de cobra aan en gooit");
  moet(r2.geluid.length === 3, `de drie opnames zijn geladen (${r2.geluid})`);
  // 3. aansteken, vlucht, landen, lont, knal
  const r3 = await p.evaluate(async () => { const s = window.__spel, W = s.W, out = { fasen: [], hand: false }; let t = 0;
    for (let k = 0; k < 140 && !W.cobra.knallen; k++) { s.lus("test"); t += 0.05; const v = W.cobra.vlucht[0];
      if (s.peppie.m.huidig === "OverhandThrow") out.gooiClip = true; if (W.cobra.bezig && !v && t < 0.6) out.hand = true;
      if (v && out.fasen[out.fasen.length - 1] !== v.fase) out.fasen.push(v.fase); if (v?.fase === "ligt" && out.land == null) { out.land = +t.toFixed(2); out.landP = v.p; out.landVloer = +(v.p.y - W.vloer(v.p.x, v.p.z, v.p.y)).toFixed(3); } }
    out.knal = +t.toFixed(2); out.knallen = W.cobra.knallen; const L = W.cobra.laatste; out.laatste = L && { omver: L.omver, stoelen: L.stoelen.length, kippen: L.kippen, jij: L.jij, water: L.water, afstand: +Math.hypot(L.p.x - window.__t.M.x, L.p.z - window.__t.M.z).toFixed(2) };
    out.bukt = s.peppie.m.huidig; out.gehoord = W.cobra.gehoord.slice(-1)[0]; return out; });
  console.log(JSON.stringify(r3));
  moet(r3.hand && r3.gooiClip, "eerst de cobra in de hand (aansteken), dan de worp (OverhandThrow)");
  moet(r3.fasen.join(",") === "lucht,ligt" && r3.landVloer != null && Math.abs(r3.landVloer) < 0.03, `de cobra vliegt en blijft liggen op de steiger (fasen ${r3.fasen}, ${r3.landVloer} m boven de vloer)`);
  moet(r3.knallen === 1 && r3.knal - r3.land >= 1.0 && r3.knal - r3.land <= 1.3, `de knal komt na de lont (${(r3.knal - r3.land).toFixed(2)} s na het landen)`);
  moet(r3.bukt === "Crouch_Idle_Loop", "Bob zit gebukt met zijn handen voor zijn oren");
  moet(r3.laatste?.stoelen >= 3, `stoelen binnen de straal gaan de lucht in (${r3.laatste?.stoelen})`);
  moet(r3.laatste?.omver?.length >= 3 && !r3.laatste.jij, `wie in de straal zat, valt om (${r3.laatste?.omver}); Bob zelf niet (${BEELD ? 5.5 : 8} m)`);
  moet(!!r3.gehoord && r3.gehoord.dreun > 0, `knal en dreun klinken (${JSON.stringify(r3.gehoord)})`);
  if (BEELD) { await p.evaluate(() => { for (let k = 0; k < 4; k++) window.__spel.lus("test"); }); await foto("stoelen-in-de-lucht"); }
  // 4. tijdens de val: de stoelen omhoog, de mensen achterover (hoofd weg van de knal)
  const r4 = await p.evaluate(async () => { const s = window.__spel, W = s.W, T = window.__t, L = W.cobra.laatste, P = L.p, out = { hoogste: 0, achter: [] };
    const om = T.zitters.filter((w) => L.omver.includes(w.m.naam)), stoelen = W.fys.dingen.filter((d) => L.stoelen.includes(d.id)), y0 = T.y0;
    const weg = (w) => { const g = w.g.position, ux = g.x - P.x, uz = g.z - P.z, l = Math.hypot(ux, uz) || 1; return [ux / l, uz / l]; };
    const rel = (w) => { const h = w.m.plek("DEF-head"), g = w.g.position, [ux, uz] = weg(w); return (h.x - g.x) * ux + (h.z - g.z) * uz; };
    const voor = new Map(om.map((w) => { const v = T.hoofd.get(w), [ux, uz] = weg(w); return [w, v.x * ux + v.z * uz]; }));
    for (let k = 0; k < 30; k++) { s.lus("test"); for (const d of stoelen) out.hoogste = Math.max(out.hoogste, d.body.position.y - y0.get(d)); }
    out.achter = om.map((w) => ({ naam: w.m.naam, fase: w.vecht?.fase, hoofd: +(rel(w) - voor.get(w)).toFixed(2), clip: w.m.huidig }));
    return out; });
  console.log(JSON.stringify(r4));
  moet(r4.hoogste > 1.0, `stoelen vliegen omhoog (hoogste ${r4.hoogste.toFixed(2)} m)`);
  moet(r4.achter.length >= 3 && r4.achter.every((a) => a.fase === "omver" && a.hoofd > 0.25), `achterover: het hoofd gaat van de knal af (${r4.achter.map((a) => a.naam + " " + a.hoofd).join(", ")})`);
  if (BEELD) await foto("achterover");
  // 5. 10 s later: stoelen liggen stil op de vloer, iedereen staat weer (of zit), niemand weg; buiten de straal niets gebeurd
  const r5 = await p.evaluate(async () => { const s = window.__spel, W = s.W, T = window.__t, L = W.cobra.laatste, out = {};
    for (let k = 0; k < 220; k++) s.lus("test");
    const stoelen = W.fys.dingen.filter((d) => L.stoelen.includes(d.id)), q = new s.THREE.Vector3(), Q = new s.THREE.Quaternion();
    out.stoelen = stoelen.map((d) => { const b = d.body; Q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); q.set(d.lok.x, d.lok.y, d.lok.z).applyQuaternion(Q).add(new s.THREE.Vector3(b.position.x, b.position.y, b.position.z));
      const nat = W.inWater(q.x, q.z) && W.opSteiger(q.x, q.z) == null, vloer = nat ? 0 : W.vloer(q.x, q.z, q.y), boven = +(q.y - vloer).toFixed(2);
      // de laagste hoek van de doos t.o.v. de vloer daar: ligt hij op de vloer (± 6 cm), of op een andere stoel of ding (dan ligt er iets onder hem)
      let laag = Infinity, lx = 0, lz = 0; for (const a of [-1, 1]) for (const b_ of [-1, 1]) for (const c of [-1, 1]) { const h = new s.THREE.Vector3(a * d.half.x, b_ * d.half.y, c * d.half.z).add(d.lok).applyQuaternion(Q).add(new s.THREE.Vector3(b.position.x, b.position.y, b.position.z)); const o = h.y - (nat ? 0 : W.vloer(h.x, h.z, h.y + 0.1)); if (o < laag) { laag = o; lx = h.x; lz = h.z; } }
      const opIets = W.fys.dingen.some((x) => x !== d && Math.hypot(x.body.position.x - q.x, x.body.position.z - q.z) < 0.9 && x.body.position.y < q.y);
      return { id: d.id, nat, boven, laag: +laag.toFixed(2), opIets, v: +b.velocity.length().toFixed(2) }; });
    const alle = [...Object.values(s.C), ...(W.bewonersLijst ?? [])];
    out.mensen = alle.map((w) => ({ naam: w.m.naam, zicht: w.g.visible, vecht: w.vecht?.fase ?? null, clip: w.m.huidig, ok: [w.g.position.x, w.g.position.y, w.g.position.z].every(Number.isFinite), hoogte: +(w.g.position.y - W.vloer(w.g.position.x, w.g.position.z, w.g.position.y + 0.5)).toFixed(2) }));
    out.los = T.los ? { naam: T.los.m.naam, omver: L.omver.includes(T.los.m.naam), afstand: +Math.hypot(T.los.g.position.x - L.p.x, T.los.g.position.z - L.p.z).toFixed(1) } : null;
    out.ver = T.ver ? +Math.hypot(T.ver.body.position.x - T.verVoor.x, T.ver.body.position.z - T.verVoor.z).toFixed(3) : null;
    out.talk = W.talk.aan; out.staan = T.zitters.map((w) => (w.zit ? "zit" : w.staat ? "staat" : w.m.huidig)); return out; });
  console.log(JSON.stringify(r5));
  moet(r5.stoelen.every((c) => (c.nat ? Math.abs(c.boven) < 0.9 /* drijft, ook op zijn kop */ : c.v < 0.3 && c.laag >= -0.06 && (c.laag <= 0.08 || c.opIets))), `stoelen liggen weer stil op de steiger of het gras (niet zwevend, niet door de vloer): ${r5.stoelen.map((c) => `${c.id} ${c.nat ? "drijft" : "hoek " + c.laag + " m" + (c.opIets ? " (op een ander ding)" : "")}`).join(", ")}`);
  moet(r5.stoelen.filter((c) => !c.nat).length >= r5.stoelen.length / 2, `de meeste stoelen vallen terug op de steiger of het gras (${r5.stoelen.filter((c) => c.nat).length} van ${r5.stoelen.length} in de Lot)`);
  moet(r5.mensen.every((m) => m.zicht && m.ok && !m.vecht && m.clip !== "Death01"), `iedereen staat weer op, niemand gewond of weg (${r5.mensen.map((m) => m.naam + ":" + (m.vecht ?? m.clip)).join(", ")})`);
  moet(r5.mensen.every((m) => m.hoogte > -0.15 && m.hoogte < 0.9), `niemand zweeft of zakt door de vloer (${r5.mensen.map((m) => m.naam + " " + m.hoogte).join(", ")})`);
  moet(!r5.los || !r5.los.omver, `buiten de straal valt niemand om (${r5.los?.naam} op ${r5.los?.afstand} m)`);
  moet(r5.ver === null || r5.ver < 0.01, `een stoel buiten de straal blijft staan (${r5.ver} m verschoven)`);
  // 6. op het gras: Jan of Nicole staat 7 m voor Bob; de cobra landt bij hem, hij valt achterover en staat weer op
  const r6 = await p.evaluate(async () => { const s = window.__spel, W = s.W, out = {}; await s.start("vrij"); for (let k = 0; k < 3; k++) s.lus("test");
    s.loop.pos.copy(W.tuin); s.loop.pos.y = W.vloer(s.loop.pos.x, s.loop.pos.z); for (let k = 0; k < 2; k++) s.lus("test");
    const w = W.bewonersLijst[0], f = new s.THREE.Vector3(Math.sin(s.loop.yaw), 0, Math.cos(s.loop.yaw)); w.g.position.copy(s.loop.pos).addScaledVector(f, 7); w.g.position.y = W.vloer(w.g.position.x, w.g.position.z);
    out.naam = w.m.naam; out.gooi = W.cobra.gooi({ x: w.g.position.x - f.x * 0.8, z: w.g.position.z - f.z * 0.8 }); const n0 = W.cobra.knallen;
    for (let k = 0; k < 140 && W.cobra.knallen === n0; k++) s.lus("test");
    out.knal = W.cobra.knallen > n0; out.omver = W.cobra.laatste.omver; out.fase = w.vecht?.fase;
    for (let k = 0; k < 240; k++) s.lus("test"); out.na = { vecht: w.vecht?.fase ?? null, zicht: w.g.visible, clip: w.m.huidig };
    out.bobKlaar = !W.cobra.bezig && s.spel.modus === "vrij"; return out; });
  console.log(JSON.stringify(r6));
  moet(r6.gooi && r6.knal && r6.omver.includes(r6.naam) && r6.fase === "omver", `op het gras: ${r6.naam} valt achterover`);
  moet(!r6.na.vecht && r6.na.zicht && r6.na.clip !== "Death01", `${r6.naam} krabbelt op en gaat verder`);
  moet(r6.bobKlaar, "Bob is daarna weer vrij");
  if (BEELD) { // 7. nacht: dezelfde knal bij de steiger in het donker
    await p.evaluate(async () => { const s = window.__spel, W = s.W; W.nacht.wissel(); await s.start("talk"); for (let k = 0; k < 5; k++) s.lus("test"); s.invoer.opstaanTik = true; s.lus("test");
      const T = W.talk, M = T.midden.clone(), wk = T.waterKant; s.loop.pos.copy(M).addScaledVector(wk, -8); s.loop.pos.y = W.vloer(s.loop.pos.x, s.loop.pos.z); s.loop.yaw = Math.atan2(wk.x, wk.z); s.lus("test");
      W.cobra.gooi({ x: M.x, z: M.z }); const n0 = W.cobra.knallen; for (let k = 0; k < 140 && W.cobra.knallen === n0; k++) s.lus("test"); s.lus("test"); });
    await foto("nacht-knal"); await p.evaluate(() => { for (let k = 0; k < 8; k++) window.__spel.lus("test"); }); await foto("nacht-stoelen"); }
  await p.evaluate(() => { const s = window.__spel; s.spel.geenBeeld = false; s.spel.vasteDt = null; });
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 15000))]); process.exit(fout ? 1 : 0); })();
