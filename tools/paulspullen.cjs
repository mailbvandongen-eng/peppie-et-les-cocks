// node tools/paulspullen.cjs — (Bob 17-12) Pauls spullen uit PR #130 in het spel (src/paulspullen.js) en de redding met heli en boot (src/redding.js).
// 1. Alles staat er, op zijn plek (buitentafel, gras, schuurtje, keuken, slaapkamer, gîte A), niet zwevend en niet in iets: recht eronder ligt binnen
//    2 cm iets (tafel, aanrecht, plank, vloer, gras). Wat "los" is in de catalogus, ligt in de natuurkunde en blijft liggen, ook als het wakker wordt
//    (een tafelblad of aanrecht eronder: het valt er niet doorheen). Het kledingrek is hard; de looproute in de slaapkamer blijft vrij.
// 2. Het tuingereedschap leunt tegen de muur van het schuurtje: de voet op de grond, de steel tegen de muur.
// 3. De tennisbal rolt; de dichtstbijzijnde teckel rent erachteraan.
// 4. De heli: fluit de badmeester (kans 1 voor de test), dan komt hij aanvliegen, hangt boven het zwembad, deur open, de lierhaak zakt tot
//    ± 2 m boven het water en weer op, en hij vliegt weg; nooit lager dan 10 m boven het water. De boot: komt over de rivier (altijd in het water),
//    ligt stil naast wie er in de Lot ligt, vaart verder en is weg.
// Beelden (BEELD=1): iPhone liggend (844 × 390), dag en nacht, in <tmp>/lot/paulspullen.
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap("paulspullen"), fs = require("fs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fout++; });
  const gezien = new Set(); p.on("console", (m) => { const t = m.text(); if ((/paulspullen|redding/.test(t) || m.type() === "error") && !/favicon|404/.test(t) && !gezien.has(t.slice(0, 120))) { gezien.add(t.slice(0, 120)); console.log("console", m.type(), t.slice(0, 400)); } });
  await p.goto(`http://spel.test/?snel&kamer=test-paulspullen-${Date.now()}`, { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("dave"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true; s.spel.vasteDt = 0.05;
    // alles op zijn eigen plek (een eerdere ronde in dezelfde browser kan verplaatste spullen bewaard hebben), met de draai erbij
    for (const d of s.W.fys.dingen) { if (!d.start) continue; d.body.position.set(d.start.x, d.start.y + 0.002, d.start.z); if (d.startQ) d.body.quaternion.set(d.startQ.x, d.startQ.y, d.startQ.z, d.startQ.w); d.body.velocity.setZero(); d.body.angularVelocity.setZero(); d.body.sleep(); }
    try { localStorage.removeItem("peppie-spullen-v1"); } catch {} s.W.fys.stap(0.01, { pos: s.loop.pos, yaw: 0 }); });

  // ---------- 1. alles er, op zijn plek, niet zwevend ----------
  const r1 = await p.evaluate(() => { const s = window.__spel, W = s.W, d = W.domein, T = s.THREE, U = W.paul?.spullen ?? {}, uit = {};
    const ray = new T.Raycaster(); ray.camera = s.camera;
    for (const [k, o] of Object.entries(U)) { o.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(o), c = bb.getCenter(new T.Vector3()), l = d.lokaal(c.clone());
      // wat eronder ligt: een straal van net boven de onderkant recht naar beneden, alles behalve het ding zelf
      ray.set(new T.Vector3(c.x, bb.min.y + 0.03, c.z), new T.Vector3(0, -1, 0)); ray.far = 3; const eigen = new Set(); o.traverse((x) => eigen.add(x));
      const hit = ray.intersectObjects(s.scene.children, true).find((h) => !eigen.has(h.object) && h.object.isMesh && ![h.object.material].flat().some((m) => m?.name === "onzichtbaar") && !/botsing|masker/.test(h.object.name) && !h.object.isSprite && !h.object.isPoints && !/water|lucht|hemel/i.test(h.object.name + (h.object.material?.name ?? "")));
      const vloer = W.vloer(c.x, c.z, bb.min.y + 0.05), onder = Math.min(hit ? bb.min.y - hit.point.y : 9, Math.abs(bb.min.y - vloer));
      const ding = W.fys.dingen.find((x) => x.g === o);
      uit[k] = { x: +l.x.toFixed(2), z: +l.z.toFixed(2), y: +(bb.min.y - d.groep.position.y).toFixed(3), onder: +onder.toFixed(3), los: !!ding, slaapt: ding ? ding.body.sleepState === 2 : null, hard: !!o.userData.blok }; }
    return uit; });
  console.log(JSON.stringify(r1));
  const alle = ["tafel-asbak", "tafel-pakje", "tafel-slof", "tennisbal", "riek", "schop", "schep", "hark", "schoffel", "eierdoos", "jampot-leeg", "jampot-vol", "kledingrek", "broek", "telefoon", "bloempotjes"];
  for (const k of alle) moet(!!r1[k], `${k} staat in het spel`);
  for (const [k, v] of Object.entries(r1)) if (k !== "broek") moet(v.onder > -0.03 && v.onder < 0.025, `${k} staat ergens op, zweeft niet en zakt er niet in (${v.onder} m)`);
  for (const k of alle.filter((k) => !["kledingrek", "broek"].includes(k))) moet(r1[k]?.los, `${k} is los (natuurkunde, op te pakken)`);
  moet(r1.kledingrek?.hard, "het kledingrek is hard");
  const K = await p.evaluate(() => { const d = window.__spel.W.domein; return { K: d.duiventil.keuken, GA: { kamers: d.giteA.kamers } }; });
  const inR = (v, x0, x1, z0, z1) => v && v.x > x0 && v.x < x1 && v.z > z0 && v.z < z1, S = K.K.slaap;
  for (const k of ["eierdoos", "jampot-leeg", "jampot-vol"]) moet(inR(r1[k], K.K.x0, K.K.x1, K.K.z0, K.K.z1), `${k} staat in de keuken van de duiventil`);
  for (const k of ["kledingrek", "broek"]) moet(inR(r1[k], S.x0, S.x1, S.z0, S.z1), `${k} staat in de slaapkamer`);
  for (const k of ["telefoon", "bloempotjes"]) moet(K.GA.kamers.some((q) => inR(r1[k], q.x0, q.x1, q.z0, q.z1)), `${k} staat in gîte A`);

  // de looproute in de slaapkamer: van de doorgang langs het kledingrek naar het raam en naar het bed
  const loop = await p.evaluate((S) => { const s = window.__spel, W = s.W, d = W.domein, DT = d.duiventil, q = s.loop.pos, uit = [];
    for (const pts of [[[10.6, -5.05], [12.0, -5.2], [12.4, -6.2], [12.4, -7.9]], [[10.6, -5.05], [12.4, -5.6], [13.2, -5.6]]]) {
      const a = d.wereld(pts[0][0], DT.y + 0.3, pts[0][1]); q.set(a.x, W.vloer(a.x, a.z, a.y), a.z);
      for (let i = 1; i < pts.length; i++) { const e = d.wereld(pts[i][0], 0, pts[i][1]); for (let j = 0; j < 400 && Math.hypot(e.x - q.x, e.z - q.z) > 0.05; j++) { const l = Math.hypot(e.x - q.x, e.z - q.z), st = Math.min(0.06, l), nx = q.x + ((e.x - q.x) / l) * st, nz = q.z + ((e.z - q.z) / l) * st; if (W.inHuis(nx, nz) || !W.stapNaar(q, nx, nz)) break; } }
      const l = d.lokaal(q.clone()), e = pts[pts.length - 1]; uit.push({ x: +l.x.toFixed(2), z: +l.z.toFixed(2), doel: e, ok: Math.hypot(l.x - e[0], l.z - e[1]) < 0.2 }); }
    return uit; }, S);
  console.log("loop", JSON.stringify(loop)); moet(loop.every((x) => x.ok), "in de slaapkamer loop je langs het kledingrek naar het raam en naar het bed");

  // ---------- 2. het gereedschap leunt tegen het schuurtje ----------
  const g2 = await p.evaluate(() => { const s = window.__spel, W = s.W, d = W.domein, T = s.THREE, U = W.paul.spullen, uit = {};
    for (const n of ["riek", "schop", "schep", "hark", "schoffel"]) { const o = U[n]; const bb = new T.Box3().setFromObject(o), hoog = bb.max.y - bb.min.y; uit[n] = { hoog: +hoog.toFixed(2) }; }
    return uit; });
  console.log("gereedschap", JSON.stringify(g2)); for (const [n, v] of Object.entries(g2)) moet(v.hoog > 1.0, `${n} staat schuin rechtop (${v.hoog} m hoog)`);

  // ---------- de natuurkunde: 4 s rekenen, alles blijft liggen; wakker gemaakt valt niets door tafel of aanrecht ----------
  const f = await p.evaluate(() => { const s = window.__spel, W = s.W, U = W.paul.spullen, voor = {}, na = {}, sp = { pos: s.loop.pos, yaw: 0 };
    const lijst = ["tafel-asbak", "tafel-pakje", "tafel-slof", "eierdoos", "jampot-leeg", "jampot-vol", "telefoon", "bloempotjes"].filter((k) => U[k]?.userData.ding);
    for (const k of lijst) voor[k] = U[k].userData.ding.body.position.y;
    for (const k of lijst) U[k].userData.ding.body.wakeUp();
    for (let i = 0; i < 80; i++) W.fys.stap(0.05, sp);
    for (const k of lijst) na[k] = +(U[k].userData.ding.body.position.y - voor[k]).toFixed(3); return na; });
  console.log("wakker", JSON.stringify(f)); for (const [k, v] of Object.entries(f)) moet(Math.abs(v) < 0.03, `${k} blijft op tafel of aanrecht als hij wakker wordt (${v} m)`);

  // ---------- 3. de tennisbal en de teckel ----------
  const t3 = await p.evaluate(() => { const s = window.__spel, W = s.W, b = W.paul.bal, sp = { pos: new s.THREE.Vector3(999, 0, 999), yaw: 0 }; if (!b) return null;
    const t0 = W.teckels.lijst.reduce((a, t) => (!a || t.groep.position.distanceTo(b.body.position) < a.groep.position.distanceTo(b.body.position) ? t : a), null);
    t0.groep.position.set(b.body.position.x + 4, t0.groep.position.y, b.body.position.z + 3); t0.jacht = null; t0.veren = 30;   // een teckel in de buurt (niet net achter een kip aan)
    const r = s.W.domein.wereld(-5.2, 0, 11.6).sub(s.W.domein.wereld(-5.2, 0, 14.6)).normalize();   // over het open gras, naar het huis
    b.body.wakeUp(); b.body.velocity.set(r.x * 3.2, 0.4, r.z * 3.2); const van = b.body.position.clone(); let rolde = 0, ach = 0;
    for (let i = 0; i < 60; i++) { W.fys.stap(0.05, sp); W.paul.stap(0.05); W.teckels.stap(0.05, null); rolde = Math.max(rolde, Math.hypot(b.body.position.x - van.x, b.body.position.z - van.z)); if (t0.doel && Math.hypot(t0.doel.x - b.body.position.x, t0.doel.z - b.body.position.z) < 0.5) ach++; }
    return { van: [van.x, van.y, van.z].map((v) => +v.toFixed(2)), naar: [b.body.position.x, b.body.position.y, b.body.position.z].map((v) => +v.toFixed(2)), rolde: +rolde.toFixed(2), achter: ach, dichtbij: +t0.groep.position.distanceTo(b.body.position).toFixed(2), bol: b.bol }; });
  console.log("bal", JSON.stringify(t3)); moet(t3 && t3.bol && t3.rolde > 1, "de tennisbal rolt (een bol)"); moet(t3 && t3.achter > 10, "een teckel rent achter de bal aan");

  // de lus van het spel roept de redding en de bal aan (eerst stond die aanroep per ongeluk achter een //)
  const lus = await p.evaluate(async () => { const s = window.__spel, W = s.W; let r = 0, b = 0; const r0 = W.redding.stap, b0 = W.paul.stap; W.redding.stap = (dt) => { r++; return r0(dt); }; W.paul.stap = (dt) => { b++; return b0(dt); };
    for (let i = 0; i < 60 && (r === 0 || b === 0); i++) await new Promise((ok) => setTimeout(ok, 500)); W.redding.stap = r0; W.paul.stap = b0; return { r, b }; });   // (een drukke server tekent soms seconden over één beeld)
  if (process.env.BEELD) console.log("lus", JSON.stringify(lus), "(niet getoetst: met BEELD tekent SwiftShader elk beeld en duurt één beeld soms minuten)");
  else moet(lus.r > 0 && lus.b > 0, `de lus van het spel stapt de redding en de bal (${JSON.stringify(lus)})`);

  // ---------- 4. de redding: heli via de badmeester, en de boot ----------
  const h = await p.evaluate(async () => { const s = window.__spel, W = s.W, R = W.redding, ZB = W.domein.zwembad, water = ZB.y - 0.12, uit = { fasen: [], laagst: Infinity, haakLaagst: Infinity };
    W.gedrag.redding = { ...(W.gedrag.redding ?? {}), heli_kans: 1 }; s.spel.geenBeeld = true;
    // de badmeester: iemand in het zwembad (Bob is een bot, want jij speelt Dave)
    const p_ = W.domein.wereld(ZB.x, 0, ZB.z); p_.y = water - 0.5; W.badmeester.alarm(p_);
    // de echte route: wacht tot hij fluit (de badmeester stapt in de lus), dan start de heli; laden duurt even
    const t0 = performance.now(); while (R.info().heli.fase === "weg" && performance.now() - t0 < 60000) { W.badmeester.stap(0.1); R.stap(0.1); await new Promise((r) => setTimeout(r, 20)); }
    uit.badmeester = W.badmeester.fase; const t1 = performance.now(); while (R.info().heli.fase === "laden" && performance.now() - t1 < 120000) await new Promise((r) => setTimeout(r, 100));
    let vorige = null; for (let i = 0; i < 2400; i++) { R.stap(0.05); const inf = R.info().heli; if (inf.fase !== vorige) { uit.fasen.push(inf.fase); vorige = inf.fase; } if (inf.fase === "weg") break;
      const hp = R.heli.position; if (["deur", "zakt", "haak", "op", "dicht", "wacht"].includes(inf.fase)) uit.laagst = Math.min(uit.laagst, hp.y - water);
      if (inf.haak != null) uit.haakLaagst = Math.min(uit.haakLaagst, inf.haak - water); }
    uit.eind = R.info().heli; uit.zicht = R.heli.visible; return uit; });
  console.log("heli", JSON.stringify(h));
  moet(h.fasen.join(",") === "aan,deur,zakt,haak,op,dicht,wacht,vertrek,weg", `de heli: aanvliegen, deur open, haak zakken, hangen, ophalen, deur dicht, wegvliegen (${h.fasen.join(",")})`);
  moet(h.laagst > 10, `de heli hangt hoog genoeg boven het water (${h.laagst?.toFixed?.(1)} m)`);
  moet(h.haakLaagst > 1.5 && h.haakLaagst < 3.5, `de lierhaak zakt tot ± 2 m boven het water (${h.haakLaagst?.toFixed?.(2)} m)`);
  moet(!h.zicht, "de heli is weer weg");

  // 's nachts: de lampen van de heli en het zoeklicht op het water (Bob 18-12)
  const hn = await p.evaluate(async () => { const s = window.__spel, W = s.W, R = W.redding; if (!W.nacht.aan) W.nacht.wissel(); for (let i = 0; i < 80; i++) W.nacht.stap(0.05);
    await R.nu("heli"); for (let i = 0; i < 4000 && R.info().heli.fase !== "haak"; i++) R.stap(0.05); for (let i = 0; i < 60; i++) R.stap(0.05); const inf = R.info().heli;
    for (let i = 0; i < 3000 && R.info().heli.fase !== "weg"; i++) R.stap(0.05); W.nacht.wissel(); for (let i = 0; i < 80; i++) W.nacht.stap(0.05); return { lampen: inf.lampen, zoeklicht: inf.zoeklicht, na: R.info().heli.zoeklicht }; });
  console.log("heli nacht", JSON.stringify(hn)); moet(hn.lampen === 4 && hn.zoeklicht && !hn.na, "'s nachts heeft de heli zijn vier lampen en schijnt het zoeklicht op het water; daarna is het uit");

  const bo = await p.evaluate(async () => { const s = window.__spel, W = s.W, R = W.redding, d = W.domein, uit = { fasen: [], droog: 0, stil: null };
    const wie = d.wereld(-4, 0, d.oeverZ(-4) + 5); wie.y = -0.3; await R.nu("boot", wie);
    let vorige = null; for (let i = 0; i < 4000; i++) { R.stap(0.05); const inf = R.info().boot; if (inf.fase !== vorige) { uit.fasen.push(inf.fase); vorige = inf.fase; } if (inf.fase === "weg") break;
      const bp = R.boot.position; if (!W.inWater(bp.x, bp.z)) uit.droog++; if (inf.fase === "ligt" && !uit.stil) uit.stil = +Math.hypot(bp.x - wie.x, bp.z - wie.z).toFixed(1); }
    uit.zicht = R.boot.visible; return uit; });
  console.log("boot", JSON.stringify(bo));
  moet(bo.fasen.join(",") === "aan,ligt,verder,weg", `de boot: aanvaren, stil liggen, verder varen, weg (${bo.fasen.join(",")})`);
  moet(bo.droog === 0, `de boot vaart alleen door water (${bo.droog} keer niet)`); moet(bo.stil != null && bo.stil < 14, `de boot ligt stil vlak bij wie in de Lot ligt (${bo.stil} m)`); moet(!bo.zicht, "de boot is weer weg");

  // ---------- beelden ----------
  if (process.env.BEELD) {
    await p.evaluate(() => { const s = window.__spel; for (const d of s.W.fys.dingen) { if (!d.start) continue; d.body.position.set(d.start.x, d.start.y + 0.002, d.start.z); if (d.startQ) d.body.quaternion.set(d.startQ.x, d.startQ.y, d.startQ.z, d.startQ.w); d.body.velocity.setZero(); d.body.angularVelocity.setZero(); d.body.sleep(); } s.W.fys.stap(0.01, { pos: s.loop.pos, yaw: 0 }); });   // na de proeven alles terug op zijn plek
    const beeld = async (naam, oog, doel, ref = "") => { if (process.env.BEELD !== "1" && !process.env.BEELD.split(",").some((x) => naam.startsWith(x))) return; const png = await p.evaluate(([oog, doel, ref]) => { const s = window.__spel, d = s.W.domein;
      const y = ref === "dt" ? d.duiventil.y : ref === "ga" ? d.giteA.yv : ref === "g" ? s.W.vloer(...(() => { const w = d.wereld(oog[0], 0, oog[2]); return [w.x, w.z]; })()) - d.groep.position.y : 0;
      s.renderer.setPixelRatio(1); s.spel.modus = "kijk"; s.camera.position.copy(d.wereld(oog[0], oog[1] + y, oog[2])); s.camera.lookAt(d.wereld(doel[0], doel[1] + y, doel[2])); s.camera.updateMatrixWorld(true);
      s.spel.geenBeeld = true; s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/jpeg", 0.85); }, [oog, doel, ref]);
      fs.writeFileSync(`${UIT}/${naam}.jpg`, Buffer.from(png.split(",")[1], "base64")); console.log("beeld", `${UIT}/${naam}.jpg`); };
    const plekken = await p.evaluate(() => { const s = window.__spel, d = s.W.domein, U = s.W.paul.spullen, l = (o) => { const bb = new s.THREE.Box3().setFromObject(o), c = d.lokaal(bb.getCenter(new s.THREE.Vector3())); return [c.x, c.y, c.z]; }; return Object.fromEntries(Object.entries(U).map(([k, o]) => [k, l(o)])); });
    const reeks = async (tijd) => { const a = plekken["tafel-asbak"], ba = plekken.tennisbal, sc = plekken.schep;
      await beeld(`${tijd}-buitentafel`, [a[0] + 1.6, a[1] + 1.0, a[2] - 1.2], [a[0], a[1], a[2]]);
      await beeld(`${tijd}-tennisbal`, [ba[0] + 1.8, ba[1] + 1.1, ba[2] - 1.6], [ba[0], ba[1], ba[2]]);
      await beeld(`${tijd}-gereedschap`, [sc[0] + 1.2, sc[1] + 0.9, sc[2] + 3.2], [sc[0], sc[1] + 0.1, sc[2]]);
      await beeld(`${tijd}-keuken-buffet`, [9.4, 1.6, -4.6], [8.0, 0.9, -3.0], "dt");
      await beeld(`${tijd}-keuken-tafel`, [9.6, 1.6, -5.7], [9.6, 0.8, -3.9], "dt");
      await beeld(`${tijd}-slaapkamer`, [14.2, 1.6, -5.2], [11.5, 1.0, -7.4], "dt");
      await beeld(`${tijd}-slaapkamer-kast`, [13.5, 1.5, -6.5], [12.5, 1.3, -4.5], "dt");
      await beeld(`${tijd}-gite-telefoon`, [30.6, 1.5, 1.9], [32.45, 0.6, 1.2], "ga");
      await beeld(`${tijd}-gite-kast`, [24.0, 1.3, 1.6], [22.2, 0.3, 1.0], "ga"); };
    await reeks("dag");
    // de heli boven het zwembad en de boot op de rivier: midden in hun tafereel
    const zet = async (soort, fase) => p.evaluate(async ([soort, fase]) => { const s = window.__spel, R = s.W.redding, d = s.W.domein; for (let i = 0; i < 4000 && !["weg", "laden"].includes(R.info()[soort].fase); i++) R.stap(0.05);   /* eerst een vorige ronde afmaken */ if (soort === "heli") await R.nu("heli"); else { const wie = d.wereld(-4, 0, d.oeverZ(-4) + 5); await R.nu("boot", wie); }
      for (let i = 0; i < 4000 && R.info()[soort].fase !== fase; i++) R.stap(0.05); for (let i = 0; i < 40; i++) R.stap(0.05); const g = soort === "heli" ? R.heli : R.boot; const l = d.lokaal(g.position.clone()); return [l.x, l.y, l.z]; }, [soort, fase]);
    const hp = await zet("heli", "haak"); const ZB = await p.evaluate(() => { const z = window.__spel.W.domein.zwembad; return [z.x, z.y, z.z]; });
    await beeld("dag-heli-zwembad", [ZB[0] + 9, ZB[1] + 1.7, ZB[2] + 2], [hp[0], hp[1] - 6, hp[2]]);
    await beeld("dag-heli-onder", [ZB[0] + 2, ZB[1] + 1.6, ZB[2] + 5], [hp[0], hp[1], hp[2]]);
    const bp = await zet("boot", "ligt");
    await beeld("dag-boot", [bp[0] + 3, 1.8, bp[2] - 6], [bp[0], 0.5, bp[2]]);
    // nacht
    await p.evaluate(() => { const W = window.__spel.W; if (!W.nacht.aan) W.nacht.wissel(); for (let i = 0; i < 80; i++) W.nacht.stap(0.05); });   // de nacht, helemaal ingevallen (src/nacht.js)
    await reeks("nacht");
    const hp2 = await zet("heli", "haak"); await beeld("nacht-heli-zwembad", [ZB[0] + 9, ZB[1] + 1.7, ZB[2] + 2], [hp2[0], hp2[1] - 6, hp2[2]]);
    const bp2 = await zet("boot", "ligt");
    await beeld("nacht-boot", [bp2[0] + 3, 1.8, bp2[2] - 6], [bp2[0], 0.5, bp2[2]]);
  }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
