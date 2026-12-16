// node tools/wimmove.cjs — (Bob 16-12) de meter van Wim (src/meter.js): "armen strak tegen het lijf, iets naar achteren leunen en dan je
// onderarmen met gestrekte handen naar voren stekend, iets naar buiten toe. Alsof je een metervis aanwijst maar met je ellebogen strak tegen je heupen."
//  1. Alleen Wim heeft de knop (en kan hem doen); de knop is minstens 44 px en heeft een icoon.
//  2. Staand: de ellebogen bij de heupen, de onderarmen naar voren en iets naar buiten, het bovenlijf achterover, de handen plat met de duim
//     omhoog (handpalmen naar elkaar), niet door het lijf; daarna weer gewoon (armen omlaag).
//  3. Nadoen: wie dichtbij is en niets doet, doet het na (kans geforceerd); wie drinkt niet; jij (de speler) nooit; met kans 0 niemand.
//  4. Zittend bij de steigertalk: armen en achterover, de Fristi blijft in zijn hand, de hengel ligt even op de steun.
//  5. Samen spelen: de teller gaat met je stand mee; doet een ander (als Wim) hem, dan zie je het bij zijn figuur.
// Met BEELD=1 ook beelden op telefoonformaat (voor, opzij; dag en nacht; zittend): <tmp>/lot/wimmove/*.png
const BEELD = !!process.env.BEELD;
const fs = require("fs");
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap("wimmove");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-meter", { timeout: 1800000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1800000 });
  // de meetfunctie (in de pagina): houding van w in zijn eigen richting (voor, links, omhoog)
  await p.evaluate(() => { const s = window.__spel, T = s.THREE, V = (x, y, z) => new T.Vector3(x, y, z);
    window.__romp = new Map();
    window.__meet = (w) => { const m = w.m; m.object.updateMatrixWorld(true); const yaw = w.g.rotation.y, f = V(Math.sin(yaw), 0, Math.cos(yaw)), l = V(Math.cos(yaw), 0, -Math.sin(yaw)), o = w.g.position;
      const P = (n) => m.plek(n), r = {}, heup = P("DEF-hips"), nek = P("DEF-neck"), lijf = nek.clone().sub(heup).normalize();
      r.leun = +Math.atan2(-lijf.dot(f), lijf.y).toFixed(3);   // + = achterover
      for (const k of ["L", "R"]) { const zij = k === "L" ? l : l.clone().negate(), sch = P(`DEF-upper_arm${k}`), el = P(`DEF-forearm${k}`), h = P(`DEF-hand${k}`), d = h.clone().sub(el).normalize();
        const mid1 = P(`DEF-f_middle01${k}`), mid3 = P(`DEF-f_middle03${k}`), hd = mid1.clone().sub(h).normalize(), vd = mid3.clone().sub(mid1).normalize(), dw = P(`DEF-f_index01${k}`).sub(P(`DEF-f_pinky01${k}`)).normalize();
        r[k] = { elHoogteBovenHeup: +(el.y - heup.y).toFixed(3), elOpzij: +el.clone().sub(heup).dot(zij).toFixed(3), elVoor: +el.clone().sub(heup).dot(f).toFixed(3), heupOpzij: +P(`DEF-thigh${k}`).sub(heup).dot(zij).toFixed(3),
          voor: +d.dot(f).toFixed(2), buiten: +d.dot(zij).toFixed(2), op: +d.y.toFixed(2), bovenarmLangs: +el.clone().sub(sch).normalize().dot(heup.clone().sub(nek).normalize()).toFixed(2),
          pols: +(Math.acos(Math.min(1, hd.dot(d))) * 57.3).toFixed(0), vinger: +(Math.acos(Math.min(1, vd.dot(hd))) * 57.3).toFixed(0), duimOp: +dw.y.toFixed(2), hand: h.clone() }; }
      return r; };
    // door het lijf? per hoogte en richting hoe ver de huid van romp en heup uitsteekt (zoals tools/gebaren.cjs)
    window.__doorLijf = (w) => { const m = w.m; let romp = window.__romp.get(m); if (!romp) { romp = []; m.object.traverse((o) => { if (!o.isSkinnedMesh || !o.visible) return; const SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight, nm = o.skeleton.bones.map((x) => x.name);
        for (let i = 0; i < SI.count; i += 2) { let bj = 0, bw = -1; for (let j = 0; j < 4; j++) { const g = SW.getComponent(i, j); if (g > bw) { bw = g; bj = SI.getComponent(i, j); } } if (/spine|hips|chest|breast|pelvis/.test(nm[bj] ?? "")) romp.push([o, i]); } }); window.__romp.set(m, romp); }
      m.object.updateMatrixWorld(true); const as = m.plek("DEF-spine001"), v = V(), R = new Map(); let ymin = Infinity, ymax = -Infinity;
      for (const [o, i] of romp) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); ymin = Math.min(ymin, v.y); ymax = Math.max(ymax, v.y); const k = Math.round(v.y / 0.03) * 100 + ((Math.round((Math.atan2(v.x - as.x, v.z - as.z) / (2 * Math.PI)) * 24) + 24) % 24); R.set(k, Math.max(R.get(k) ?? 0, Math.hypot(v.x - as.x, v.z - as.z))); }
      let diep = 0; const pts = []; for (const k of ["L", "R"]) { pts.push(m.plek(`DEF-hand${k}`), m.plek(`DEF-f_middle03${k}`), m.plek(`DEF-f_index03${k}`), m.plek(`DEF-thumb03${k}`)); const e = m.plek(`DEF-forearm${k}`), h = m.plek(`DEF-hand${k}`); pts.push(e.clone().lerp(h, 0.4), e.clone().lerp(h, 0.75)); }
      for (const q of pts) { if (q.y < ymin || q.y > ymax) continue; const a = (Math.round((Math.atan2(q.x - as.x, q.z - as.z) / (2 * Math.PI)) * 24) + 24) % 24, r = Math.hypot(q.x - as.x, q.z - as.z);
        let rr = 0; for (const dy of [-1, 0, 1]) rr = Math.max(rr, R.get((Math.round(q.y / 0.03) + dy) * 100 + a) ?? 0); diep = Math.max(diep, rr - r); }
      // de ellebogen: hoe ver het elleboogbot (midden in de arm) van de dichtstbijzijnde huid van romp en heup is
      const gat = ["L", "R"].map((k) => { const q = m.plek(`DEF-forearm${k}`); let d = Infinity; for (const [o, i] of romp) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); d = Math.min(d, v.distanceTo(q)); } return +(d * 100).toFixed(1); });
      return { diep: +(diep * 100).toFixed(1), gat }; };
    window.__stap = (n) => { for (let i = 0; i < n; i++) window.__spel.lus("test"); }; });
  const begin = (naam, modus = "vrij") => p.evaluate(async ([naam, modus]) => { const s = window.__spel; s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; s.kiesSpeler(naam); document.querySelector("#menu").hidden = true; await s.start(modus); s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; window.__stap(6); }, [naam, modus]);
  const beeld = async (wie, naam, hoek, afst = 2.6) => { const png = await p.evaluate(([wie, hoek, afst]) => { const s = window.__spel, T = s.THREE, w = s.C[wie] ?? s.peppie;
      const yaw = w.g.rotation.y + hoek, f = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), h = w.m.plek("DEF-spine002");
      s.camera.position.copy(h).addScaledVector(f, afst).add(new T.Vector3(0, 0.25, 0)); s.camera.lookAt(h.x, h.y - 0.05, h.z); s.camera.updateMatrixWorld(true);
      s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); }, [wie, hoek, afst]);
    fs.writeFileSync(`${UIT}/${naam}.png`, Buffer.from(png.split(",")[1], "base64")); console.log("beeld", `${UIT}/${naam}.png`); };

  // ---------- 1. alleen Wim ----------
  await begin("paul");
  const r1 = await p.evaluate(() => { const s = window.__spel, W = s.W, out = {}; out.paulKnop = !document.querySelector("#meterKnop").hidden; out.paulDoet = W.meter.knop(); out.paulKan = W.meter.kan; return out; });
  await begin("wim");
  Object.assign(r1, await p.evaluate(() => { const s = window.__spel, W = s.W, k = document.querySelector("#meterKnop"), r = k.getBoundingClientRect(); return { wimKnop: !k.hidden, wimKan: W.meter.kan, maat: [Math.round(r.width), Math.round(r.height)], icoon: !!k.querySelector("svg path"), tekst: k.textContent.trim() }; }));
  console.log(JSON.stringify(r1));
  moet(!r1.paulKnop && !r1.paulDoet && !r1.paulKan, "als Paul: geen meterknop en geen meter");
  moet(r1.wimKnop && r1.wimKan && r1.icoon && !r1.tekst, "als Wim: de knop staat er, met een icoon en zonder tekst");
  moet(r1.maat[0] >= 44 && r1.maat[1] >= 44, `knop minstens 44 px (${r1.maat})`);

  // ---------- 2. staand ----------
  // Wim op een vrije plek in de tuin, niemand anders dichtbij (die zou hem nadoen); eerst de gewone stand
  const r2 = await p.evaluate(() => { const s = window.__spel, W = s.W; W.meter.kans = () => 1;   // niemand doet na (dat komt in 3)
    window.__heupY0 = +(s.peppie.m.plek("DEF-hips").y - s.peppie.g.position.y).toFixed(3);
    const voor = window.__meet(s.peppie); const ok = W.meter.knop(); window.__stap(1); const fase = W.meter.fase(s.peppie);
    window.__stap(Math.round((fase.duur * 0.45) / 0.05)); const midden = window.__meet(s.peppie), lijf = window.__doorLijf(s.peppie);
    midden.heupY = +(s.peppie.m.plek("DEF-hips").y - s.peppie.g.position.y).toFixed(3); midden.heupY0 = window.__heupY0;
    // de knikjes: de onderarmen gaan even omlaag (de hoek tijdens de meter, elke stap)
    return { ok, voor, midden, lijf, duur: +fase.duur.toFixed(2), knop: document.querySelector("#meterKnop").classList.contains("bezig") }; });
  console.log("staand", JSON.stringify({ ...r2, voor: undefined }));
  const m = r2.midden;
  moet(r2.ok && r2.knop, "Wim doet de meter (knop half doorzichtig zolang hij bezig is)");
  for (const k of ["L", "R"]) { const a = m[k];
    const g = r2.lijf.gat[k === "L" ? 0 : 1];
    moet(a.elHoogteBovenHeup > 0.05 && a.elHoogteBovenHeup < 0.34 && a.elVoor < 0.06 && g < 10, `${k}: de elleboog tegen de heup (${a.elHoogteBovenHeup} m boven het heupmidden, ${a.elVoor} m voor, het elleboogbot ${g} cm van de huid van het lijf)`);
    moet(a.bovenarmLangs > 0.88, `${k}: de bovenarm langs het lijf (${a.bovenarmLangs})`);
    moet(a.voor > 0.8 && a.buiten > 0.25 && a.buiten < 0.6 && Math.abs(a.op) < 0.35, `${k}: de onderarm naar voren en iets naar buiten (voor ${a.voor}, buiten ${a.buiten}, omhoog ${a.op})`);
    moet(a.pols < 20 && a.vinger < 30 && a.duimOp > 0.75, `${k}: de hand plat en gestrekt, duim omhoog (pols ${a.pols}°, vingers ${a.vinger}°, duim ${a.duimOp})`); }
  moet(m.leun - r2.voor.leun > 0.07, `het bovenlijf leunt achterover (${(((m.leun - r2.voor.leun) * 180) / Math.PI).toFixed(1)}° meer dan gewoon)`);
  moet(r2.lijf.diep <= 1.5, `de handen en onderarmen gaan niet door het lijf (${r2.lijf.diep} cm)`);
  moet(Math.abs(m.heupY - m.heupY0) < 0.06, `hij blijft staan (heup ${m.heupY0} → ${m.heupY} m boven de voeten)`);
  const r2b = await p.evaluate(() => { const s = window.__spel, W = s.W; window.__stap(70); return { doet: W.meter.doet(s.peppie), na: window.__meet(s.peppie), knop: !document.querySelector("#meterKnop").hidden, kan: W.meter.kan }; });
  moet(!r2b.doet && r2b.na.L.op < -0.4 && r2b.na.R.op < -0.4 && Math.abs(r2b.na.leun - r2.voor.leun) < 0.05 && r2b.knop && r2b.kan, `daarna weer gewoon: armen omlaag (${r2b.na.L.op} / ${r2b.na.R.op}), rechtop (${r2b.na.leun}), knop weer klaar`);
  // lopen breekt hem af
  const r2c = await p.evaluate(() => { const s = window.__spel, W = s.W; W.meter.knop(); window.__stap(8); s.invoer.toets.KeyW = true; window.__stap(14); const doet = W.meter.doet(s.peppie), v = s.loop.v; s.invoer.toets.KeyW = false; window.__stap(20); return { doet, v: +v.toFixed(2) }; });
  moet(r2c.v > 0.5, `lopen: hij houdt op en loopt weer (v = ${r2c.v})`);

  // ---------- 3. nadoen ----------
  const r3 = await p.evaluate(() => { const s = window.__spel, W = s.W, T = s.THREE, out = {}; window.__stap(30);
    const wim = s.peppie, f = new T.Vector3(Math.sin(s.loop.yaw), 0, Math.cos(s.loop.yaw)), l = new T.Vector3(f.z, 0, -f.x);
    // Dave en Bob 2,5 m voor Wim, naar hem toe; Paul ver weg (15 m)
    const zet = (w, pos) => { w.g.position.copy(pos); w.g.position.y = W.vloer(pos.x, pos.z); w.g.rotation.y = Math.atan2(wim.g.position.x - pos.x, wim.g.position.z - pos.z); w.plekYaw = w.g.rotation.y; w.volgt = false; w.terugLoop = null; };
    const pd = wim.g.position.clone().addScaledVector(f, 2.5).addScaledVector(l, 0.8), pb = wim.g.position.clone().addScaledVector(f, 2.5).addScaledVector(l, -0.8), pp = wim.g.position.clone().addScaledVector(f, -15);
    const plek = () => { zet(s.C.dave, pd); zet(s.C.bob, pb); zet(s.C.paul, pp); };
    plek(); window.__stap(4); plek(); window.__stap(2);
    for (let i = 0; i < 400 && !(W.meter.vrij(s.C.dave) && W.meter.vrij(s.C.bob)); i++) { window.__stap(1); plek(); }   // tot ze allebei niets doen (geen slok)
    out.rust = ["dave", "bob", "paul"].map((n) => [n, s.C[n].m.huidig, W.meter.vrij(s.C[n])]);
    // Bob neemt een slok: hij is bezig
    W.leven.slok(s.C.bob); window.__stap(2); plek();
    W.meter.kans = () => 0;   // iedereen die mag, doet het na
    W.meter.knop(); out.wacht = W.meter.wacht.map((x) => x.wie); out.na = W.meter.wacht.map((x) => x.na);
    const daveDoet = []; for (let i = 0; i < 60; i++) { window.__stap(1); plek(); if (W.meter.doet(s.C.dave)) daveDoet.push(i); if (W.meter.doet(s.C.dave) && W.meter.fase(s.C.dave).k > 0.99 && !out.dave) out.dave = window.__meet(s.C.dave); }
    out.daveVanaf = daveDoet[0] ?? null; out.bob = W.meter.log.some((x) => x.wie === "bob"); out.paul = W.meter.log.some((x) => x.wie === "paul");
    window.__stap(80); plek();
    // met kans 1: niemand
    W.meter.kans = () => 1; const n0 = W.meter.log.length; W.meter.knop(); out.kans1 = W.meter.wacht.length; window.__stap(80);
    // jij doet nooit na: speel Paul, Wim (bot) doet het vlak voor je neus
    return out; });
  console.log("nadoen", JSON.stringify({ ...r3, dave: r3.dave && { L: { voor: r3.dave.L.voor, buiten: r3.dave.L.buiten }, leun: r3.dave.leun } }));
  moet(r3.rust.find((x) => x[0] === "dave")[2], `Dave (zit of staat) doet niets (${JSON.stringify(r3.rust)})`);
  moet(r3.wacht.includes("dave") && !r3.wacht.includes("bob") && !r3.wacht.includes("paul"), `nadoen: Dave gaat het doen; Bob (drinkt) en Paul (15 m weg) niet (${r3.wacht})`);
  moet(r3.na.every((x) => x >= 0.5 && x <= 2), `na een korte pauze (${r3.na.map((x) => x.toFixed(2))} s)`);
  moet(r3.daveVanaf != null && r3.dave && r3.dave.L.voor > 0.75 && r3.dave.R.buiten > 0.2, `Dave (${r3.rust[0][1]}) doet het na (na ${((r3.daveVanaf ?? 0) * 0.05).toFixed(2)} s; onderarm voor ${r3.dave?.L.voor}, buiten ${r3.dave?.R.buiten})`);
  moet(!r3.bob && !r3.paul, "Bob (drinkt) en Paul (ver weg) doen het niet");
  moet(r3.kans1 === 0, "met kans 0 doet niemand het na");
  await begin("paul");
  const r3b = await p.evaluate(() => { const s = window.__spel, W = s.W, wim = s.C.wim; W.meter.kans = () => 0; s.loop.pos.copy(wim.g.position).add(new s.THREE.Vector3(Math.sin(wim.g.rotation.y) * 1.8, 0, Math.cos(wim.g.rotation.y) * 1.8)); s.loop.yaw = wim.g.rotation.y + Math.PI; window.__stap(4);
    const ok = W.meter.doe(wim, { leider: true }); const wacht = W.meter.wacht.map((x) => x.wie), fig = (n) => s.C[n] ?? s.W.bewonersLijst.find((w) => w.m.naam === n), zat = wacht.filter((n) => fig(n)?.zit); window.__stap(60); return { ok, wacht, jij: W.meter.log.some((x) => x.wie === "paul"), zit: !!wim.zit }; });
  console.log("jij", JSON.stringify(r3b));
  moet(r3b.ok && !r3b.wacht.includes("paul") && !r3b.jij, `jij (Paul) doet het nooit vanzelf na, ook niet vlak bij Wim${r3b.zit ? " (die zit aan tafel)" : ""}`);

  // ---------- 4. zittend bij de steigertalk ----------
  await begin("wim", "talk");
  const r4 = await p.evaluate(() => { const s = window.__spel, W = s.W, wim = s.peppie; W.meter.kans = () => 1; window.__stap(20);
    const st = W.leven.staat(wim), drank = st?.inHand, hand = () => wim.m.plek("DEF-handR"), afst = () => (drank ? +drank.getWorldPosition(new s.THREE.Vector3()).distanceTo(hand()).toFixed(3) : null);
    const out = { zit: !!wim.zit, kan: W.meter.kan, knop: !document.querySelector("#meterKnop").hidden, voor: window.__meet(wim), drankVoor: afst() };
    // geen slok midden in de test
    if (st) st.slokT = 99; for (let i = 0; i < 200 && !W.meter.kan; i++) window.__stap(1); out.kan = W.meter.kan; out.knop = !document.querySelector("#meterKnop").hidden; out.ok = W.meter.knop(); const fase = W.meter.fase(wim); if (!fase) return { ...out, waarom: { zit: !!wim.zit, staat: !!wim.staat, valt: !!wim.valt, mep: !!wim.mep, slok: st?.slok, modus: s.spel.modus, huidig: wim.m.huidig } }; window.__stap(Math.round((fase.duur * 0.5) / 0.05));
    out.midden = window.__meet(wim); out.drankMidden = afst(); out.lijf = window.__doorLijf(wim);
    out.hengelInHand = (() => { const h = W.talk; return W.meter.doet(wim); })();
    out.dij = (() => { const m = wim.m; let laag = Infinity; for (const k of ["L", "R"]) { const e = m.plek(`DEF-forearm${k}`), h = m.plek(`DEF-hand${k}`); for (let t = 0.3; t <= 1; t += 0.1) { const q = e.clone().lerp(h, t); laag = Math.min(laag, q.y - Math.max(m.plek(`DEF-shinL`).y, m.plek(`DEF-shinR`).y)); } } return +laag.toFixed(3); })();
    return out; });
  console.log("zittend", JSON.stringify({ ...r4, voor: undefined }));
  if (!r4.midden) moet(false, `steigertalk: Wim kan de meter niet doen (${JSON.stringify(r4.waarom)})`); else {
  moet(r4.zit && r4.kan && r4.knop && r4.ok, "bij de steigertalk: Wim zit, de knop staat er en hij doet de meter");
  for (const k of ["L", "R"]) { const a = r4.midden[k];
    moet(a.elHoogteBovenHeup > 0.05 && a.elHoogteBovenHeup < 0.34 && a.voor > 0.75 && a.buiten > 0.2 && a.op > -0.1, `${k} zittend: elleboog bij de heup (${a.elHoogteBovenHeup} m), onderarm naar voren/buiten/iets omhoog (${a.voor}/${a.buiten}/${a.op})`); }
  moet(r4.midden.leun - r4.voor.leun > 0.04, `zittend leunt hij iets achterover (${(((r4.midden.leun - r4.voor.leun) * 180) / Math.PI).toFixed(1)}°)`);
  moet(r4.lijf.diep <= 1.5 && r4.lijf.gat.every((g) => g < 10), `zittend niet door het lijf (${r4.lijf.diep} cm), ellebogen tegen het lijf (${r4.lijf.gat} cm)`);
  moet(r4.drankVoor == null || Math.abs(r4.drankMidden - r4.drankVoor) < 0.02, `de Fristi blijft in zijn hand (${r4.drankVoor} → ${r4.drankMidden} m van de pols)`);
  moet(r4.dij > 0.02, `de onderarmen boven de dijen (${r4.dij} m boven de knie)`);
  }
  // de anderen bij de steigertalk doen het na (zittend)
  const r4b = await p.evaluate(() => { const s = window.__spel, W = s.W; window.__stap(80); W.meter.kans = () => 0; const n0 = W.meter.log.length;
    // even geen slokken, en wachten tot Wim mag en er iemand anders bij de steigertalk niets doet
    const rust = () => { for (const w of W.talk.wie) { const st = W.leven.staat(w); if (st && st.slok < 0) st.slokT = 99; } };
    for (let i = 0; i < 300 && !(W.meter.kan && W.talk.wie.some((w) => w !== s.peppie && W.meter.vrij(w))); i++) { rust(); window.__stap(1); } rust(); W.meter.knop(); const wacht = W.meter.wacht.map((x) => x.wie), fig = (n) => s.C[n] ?? s.W.bewonersLijst.find((w) => w.m.naam === n), zat = wacht.filter((n) => fig(n)?.zit); window.__stap(60);
    const wie = W.meter.log.slice(n0).filter((x) => !x.leider).map((x) => x.wie); return { wacht, wie, zat, zitten: wie.map((n) => !!fig(n)?.zit) }; });
  console.log("talk nadoen", JSON.stringify(r4b));
  moet(r4b.wie.length >= 1, `bij de steigertalk doen anderen het na (${r4b.wie}; zaten bij de knop: ${r4b.zat.join(",") || "niemand"}; zittend nadoen: zie Dave aan de picknicktafel in 3)`);

  // ---------- 5. samen spelen ----------
  await begin("paul");
  const r5 = await p.evaluate(() => { const s = window.__spel, W = s.W, out = {}; W.meter.kans = () => 1;
    let gestuurd = null; const oud = W.samen.stap; W.samen.stap = (dt, st) => { gestuurd = st; return oud(dt, st); }; window.__stap(2); W.samen.stap = oud; out.velden = gestuurd && "meter" in gestuurd;
    const dave = s.C.dave, o = { naam: "dave", p: [dave.g.position.x, dave.g.position.y, dave.g.position.z], yaw: dave.g.rotation.y, houding: "Idle_Loop", meter: 0 };
    for (let i = 0; i < 200 && W.meter.doet(dave); i++) window.__stap(1);
    W.samen.online.set("dave", o); window.__stap(3); out.voor = W.meter.doet(dave); o.meter = 1; window.__stap(2); out.na = W.meter.doet(dave); W.samen.online.delete("dave"); window.__stap(3); return out; });
  console.log("samen", JSON.stringify(r5));
  moet(r5.velden, "je stand stuurt de meter-teller mee");
  moet(!r5.voor && r5.na, "doet een andere speler de meter, dan zie je het bij zijn figuur");
  // ---------- 6. beelden (BEELD=1): Wim halverwege de meter, van voren en opzij, dag en nacht; en zittend ----------
  if (BEELD) for (const [modus, nacht] of [["vrij", false], ["vrij", true], ["talk", false], ["talk", true]]) { await begin("wim", modus);
    await p.evaluate(([nacht]) => { const s = window.__spel, W = s.W; W.meter.kans = () => 1; W.nacht.zet(nacht); window.__stap(160); const st = W.leven.staat(s.peppie); if (st) st.slokT = 99; W.meter.knop(); window.__stap(26); }, [nacht]);
    const n = `${modus === "talk" ? "zittend" : "staand"}-${nacht ? "nacht" : "dag"}`; await beeld("wim", `${n}-voor`, 0.15, modus === "talk" ? 2.3 : 2.7); await beeld("wim", `${n}-opzij`, Math.PI / 2 - 0.2, modus === "talk" ? 2.3 : 2.7);
    await p.evaluate(() => { window.__spel.W.nacht.zet(false); window.__stap(60); }); }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })().catch((e) => { console.log("FOUT", e); process.exit(1); });
