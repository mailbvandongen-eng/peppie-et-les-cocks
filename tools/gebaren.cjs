// node tools/gebaren.cjs — (Bob 4-12, "bouw 6 en 7")
//  A. Praten met een biertje in de hand: de vrije (linker)hand gebaart (src/leven.js gebaar), staand (Dave) en zittend aan de picknicktafel (Wim, kleiner).
//     Gemeten: de pols beweegt (binnen een redelijk bereik), er komen verschillende gebaren, de hand gaat niet door het lijf of de fles, de drankhand
//     houdt de fles, en zittend blijft de hand boven het tafelblad. Beelden: <tmp>/lot/gebaren/{dave,wim}.png
//  B. Dave plast van de steiger (src/dave.js): direct laten gebeuren (forceer), staand (je speelt Paul) en vanaf de picknicktafel (je speelt Wim);
//     alle fases zonder fouten, de straal komt in het water, en hij komt terug (aan tafel: weer zitten). Plus: tellen zijn slokken mee (voor elke_s)?
const fs = require("fs");
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const UIT = uitmap("gebaren");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 720, height: 540 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT (pagina)", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const begin = (naam) => p.evaluate(async (naam) => { const s = window.__spel; s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; s.kiesSpeler(naam); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; }, naam);

  // ---------- A: gebaren ----------
  // jij (de speler) gaat 1,8 m voor hem staan: dan praat hij (src/leven.js: dichtbij < 2,6 m). n stappen van 0,05 s, per stap meten.
  const meet = (wie, n) => p.evaluate(([wie, n]) => { const s = window.__spel, W = s.W, T = s.THREE, w = s.C[wie], m = w.m, V = (x, y, z) => new T.Vector3(x, y, z);
    s.spel.geenBeeld = true; s.spel.vasteDt = 0.05;
    const f = () => V(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y)), u = () => V(Math.cos(w.g.rotation.y), 0, -Math.sin(w.g.rotation.y));   // u = links (de vrije kant)
    if (!window.__gezet?.[wie]) { const q = w.g.position.clone().addScaledVector(f(), 1.8); s.loop.pos.set(q.x, W.vloer(q.x, q.z), q.z); s.loop.yaw = Math.atan2(-f().x, -f().z); (window.__gezet ??= {})[wie] = true; }
    // het lijf: per hoogte (3 cm) en richting (24 vakken om de ruggengraat) hoe ver de huid van romp en heup uitsteekt; een handpunt daarbinnen = door het lijf
    const romp = (() => { const l = []; m.object.traverse((o) => { if (!o.isSkinnedMesh || !o.visible) return; const SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight, nm = o.skeleton.bones.map((x) => x.name);
      for (let i = 0; i < SI.count; i += 2) { let bj = 0, bw = -1; for (let j = 0; j < 4; j++) { const g = SW.getComponent(i, j); if (g > bw) { bw = g; bj = SI.getComponent(i, j); } } if (/spine|hips|chest|breast|pelvis/.test(nm[bj] ?? "")) l.push([o, i]); } }); return l; })();
    const doorLijf = (pts) => { m.object.updateMatrixWorld(true); const as = m.plek("DEF-spine001"), v = V(), R = new Map(); let ymin = Infinity, ymax = -Infinity;
      for (const [o, i] of romp) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); ymin = Math.min(ymin, v.y); ymax = Math.max(ymax, v.y); const k = Math.round(v.y / 0.03) * 100 + ((Math.round((Math.atan2(v.x - as.x, v.z - as.z) / (2 * Math.PI)) * 24) + 24) % 24); R.set(k, Math.max(R.get(k) ?? 0, Math.hypot(v.x - as.x, v.z - as.z))); }
      let diep = 0; for (const q of pts) { if (q.y < ymin || q.y > ymax) continue; const a = (Math.round((Math.atan2(q.x - as.x, q.z - as.z) / (2 * Math.PI)) * 24) + 24) % 24, r = Math.hypot(q.x - as.x, q.z - as.z);
        let rr = 0; for (const dy of [-1, 0, 1]) for (const da of [0]) rr = Math.max(rr, R.get((Math.round(q.y / 0.03) + dy) * 100 + ((a + da + 24) % 24)) ?? 0); diep = Math.max(diep, rr - r); }
      return diep; };
    const L = W.leven.staat(w), uit = { soorten: {}, pols: [], doorLijf: 0, fles: Infinity, drankHand: 0, tafel: Infinity, gw: 0, palm: [] };
    for (let i = 0; i < n; i++) { s.lus("test"); const st = W.leven.staat(w); if (!st) continue; uit.gw = Math.max(uit.gw, st.gw ?? 0); if (st.gebaar) uit.soorten[st.gebaar.soort] = (uit.soorten[st.gebaar.soort] ?? 0) + 1;
      m.object.updateMatrixWorld(true); const h = m.plek("DEF-handL"), o = w.g.position, sh = m.plek("DEF-upper_armL");
      uit.pols.push([h.clone().sub(o).dot(f()), h.clone().sub(o).dot(u()), h.y - o.y].map((x) => +x.toFixed(3)));
      const pts = [h, m.plek("DEF-f_middle03L"), m.plek("DEF-f_index03L"), m.plek("DEF-thumb03L"), m.plek("DEF-forearmL").lerp(h, 0.5)];
      if (i % 3 === 0) uit.doorLijf = Math.max(uit.doorLijf, doorLijf(pts));
      const dr = st.inHand; if (dr) { const fl = dr.position; for (const q of pts) uit.fles = Math.min(uit.fles, Math.hypot(q.x - fl.x, q.z - fl.z) + Math.max(0, Math.max(q.y - fl.y - 0.24, fl.y - q.y))); if (!(st.slok >= 0)) uit.drankHand = Math.max(uit.drankHand, m.plek("DEF-handR").lerp(m.plek("DEF-f_middle01R"), 0.55).distanceTo(fl.clone().add(V(0, 0.1, 0)))); }
      if (w.zit && !w.eigen && W.tafelBlad != null && st.gebaar && st.gebaar.t > 0.2 && st.gebaar.t < 0.8) uit.tafel = Math.min(uit.tafel, ...pts.map((q) => q.y - W.tafelBlad));
      // de handpalm: wijst hij waar het gebaar wil (uitleg: omhoog)? vingers d, duimkant a; links: palm = d × a
      if (st.gebaar?.soort === "uitleg" && st.gebaar.t > 0.35 && st.gebaar.t < 0.65) { const d = m.plek("DEF-f_middle01L").sub(h).normalize(), a = m.plek("DEF-f_index01L").sub(m.plek("DEF-f_pinky01L")).normalize(), nn = d.clone().cross(a).normalize();
        // en de vingers buigen naar de palm toe (vuist-kant): het topje van de middelvinger t.o.v. de knokkel langs nn
        uit.palm.push(+nn.y.toFixed(2)); } }
    const P = uit.pols, ber = [0, 1, 2].map((k) => Math.max(...P.map((q) => q[k])) - Math.min(...P.map((q) => q[k])));
    let weg = 0; for (let i = 1; i < P.length; i++) weg += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]);
    return { zit: !!w.zit, houding: w.houding, soorten: uit.soorten, bereik: ber.map((x) => +x.toFixed(2)), weg: +weg.toFixed(2), doorLijfCm: +(uit.doorLijf * 100).toFixed(1), flesCm: +(uit.fles * 100).toFixed(1),
      drankHandCm: +(uit.drankHand * 100).toFixed(1), tafelCm: isFinite(uit.tafel) ? +(uit.tafel * 100).toFixed(1) : null, gw: uit.gw, palmOmhoog: uit.palm.length ? +(uit.palm.reduce((a, b) => a + b, 0) / uit.palm.length).toFixed(2) : null,
      heup: +(m.plek("DEF-hips").y - w.g.position.y).toFixed(2), laag: +Math.min(...P.map((q) => q[2])).toFixed(2), hoog: +Math.max(...P.map((q) => q[2])).toFixed(2) }; }, [wie, n]);
  /** Eén beeld van dichtbij, van schuin voor aan de vrije kant. */
  const beeld = async (wie, naam, afst = 2.3) => { const png = await p.evaluate(([wie, afst]) => { const s = window.__spel, T = s.THREE, w = s.C[wie], f = new T.Vector3(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y)), u = new T.Vector3(f.z, 0, -f.x);
      const h = w.m.plek("DEF-spine003"); s.camera.position.copy(h).addScaledVector(f, afst).addScaledVector(u, afst * 0.55).add(new T.Vector3(0, 0.15, 0)); s.camera.lookAt(h.x, h.y - 0.1, h.z); s.camera.updateMatrixWorld(true);
      s.spel.geenBeeld = true; s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); }, [wie, afst]);
    fs.writeFileSync(`${UIT}/${naam}.png`, Buffer.from(png.split(",")[1], "base64")); console.log("beeld", `${UIT}/${naam}.png`); };

  await begin("paul");   // Paul: Dave staat (main.js plekken[0]), Wim zit aan de picknicktafel
  let r = await meet("dave", 300); console.log("dave staand", JSON.stringify(r));
  r = await meet("dave", 300); console.log("dave staand", JSON.stringify(r));
  moet(r.houding === "praten" && r.gw > 0.99, "Dave praat (jij staat voor hem)");
  moet(r.bereik.every((x) => x > 0.08) && r.bereik.every((x) => x < 0.75), `de vrije pols beweegt, binnen een redelijk bereik (${r.bereik.join(" / ")} m voor/opzij/hoog)`);
  moet(Object.keys(r.soorten).length >= 3, `verschillende gebaren in 15 s: ${Object.keys(r.soorten).join(", ")}`);
  moet(r.doorLijfCm <= 1.5, `de hand gaat niet door het lijf (hooguit ${r.doorLijfCm} cm in de huid van romp en heup)`);
  moet(r.flesCm >= 4, `de hand blijft van de fles af (dichtstbij ${r.flesCm} cm)`);
  moet(r.drankHandCm < 12, `de drankhand houdt de fles (handpalm ${r.drankHandCm} cm van het midden van de fles)`);
  if (r.palmOmhoog != null) moet(r.palmOmhoog > 0.3, `uitleggen: de handpalm wijst omhoog (${r.palmOmhoog})`);
  await beeld("dave", "dave");
  const staand = r;
  // Wim zit aan de picknicktafel: jij gaat bij hem staan
  r = await meet("wim", 300); r = await meet("wim", 300); console.log("wim zittend", JSON.stringify(r));
  moet(r.zit && r.houding === "zittenPraten", "Wim zit aan tafel en praat");
  moet(r.bereik.every((x) => x > 0.03) && Math.max(...r.bereik) < Math.max(...staand.bereik), `zittend kleiner: ${r.bereik.join(" / ")} m (staand ${staand.bereik.join(" / ")})`);
  moet(r.tafelCm == null || r.tafelCm > 2, `zittend boven het tafelblad (laagste handpunt ${r.tafelCm} cm erboven)`);
  moet(r.doorLijfCm <= 1.5, `zittend niet door het lijf (${r.doorLijfCm} cm)`);
  await beeld("wim", "wim", 2.0);

  // ---------- B: Dave plast ----------
  const plas = (eerst) => p.evaluate(async ([eerst]) => { const s = window.__spel, W = s.W, d = s.dave, P = W.davePlas, S = P.staat; s.spel.geenBeeld = true; s.spel.vasteDt = 0.05;
    if (eerst) { const q = W.domein.wereld(-20, 0, 0); s.loop.pos.set(q.x, W.vloer(q.x, q.z), q.z); for (let i = 0; i < 10; i++) s.lus("test");   // jij een eind weg
      window.__plas = { fases: [], straal: 0, nat: 0, droog: 0, plek0: d.g.position.clone(), zat: !!d.zit, r: P.forceer() }; }
    const z = window.__plas; if (!z.r.ok) return { r: z.r };
    for (let i = 0; i < 300 && !(z.fases.length > 1 && S.fase === "wacht"); i++) { s.lus("test"); if (z.fases[z.fases.length - 1] !== S.fase) z.fases.push(S.fase);
      if (S.straalAan) { z.straal++; const l = S.landingen[S.landingen.length - 1]; if (l) { if (W.inWater(l.x, l.z) && W.opSteiger(l.x, l.z) == null) z.nat++; else z.droog++; } } }
    return { r: { ok: z.r.ok, tafel: z.r.tafel, pad: +z.r.plek.lang.toFixed(1) }, fases: z.fases, klaar: S.fase === "wacht" && z.fases.length > 1, reden: S.reden, straalS: +(z.straal * 0.05).toFixed(1), nat: z.nat, droog: z.droog,
      terugM: +d.g.position.distanceTo(z.plek0).toFixed(2), zit: !!d.zit, zat: z.zat, weg: !!d.weg, terugLoop: !!d.terugLoop }; }, [eerst]);
  const plasHeel = async (wat) => { let r = await plas(true); for (let k = 0; k < 6 && r.r.ok && !r.klaar; k++) r = await plas(false); console.log(wat, JSON.stringify(r)); return r; };
  r = await plasHeel("plassen staand");
  moet(r.r.ok, `Dave mag en vindt een plek (${JSON.stringify(r.r)})`);
  moet(r.klaar && !r.reden, `alle fases zonder onderbreking: ${r.fases?.join(" → ")}`);
  moet(r.straalS > 5 && r.nat > 0 && r.droog === 0, `de straal loopt ${r.straalS} s en komt in het water (${r.nat} nat, ${r.droog} droog)`);
  moet(r.terugM < 0.6 && !r.weg, `terug op zijn plek (${r.terugM} m)`);
  // Wim spelen: Dave zit aan de picknicktafel
  await begin("wim");
  r = await plasHeel("plassen vanaf de tafel");
  moet(r.r.ok && r.r.tafel, `ook vanaf de picknicktafel (${JSON.stringify(r.r)})`);
  moet(r.klaar && !r.reden, `alle fases: ${r.fases?.join(" → ")}`);
  moet(r.straalS > 5 && r.nat > 0 && r.droog === 0, `de straal ${r.straalS} s, in het water (${r.nat} nat, ${r.droog} droog)`);
  // daarna loopt hij terug en gaat zitten (main.js w.terug)
  const zit = await p.evaluate(() => { const s = window.__spel; for (let i = 0; i < 200 && (!s.dave.zit || s.dave.terugLoop); i++) s.lus("test"); return { zit: !!s.dave.zit, terugLoop: !!s.dave.terugLoop }; });
  moet(zit.zit && !zit.terugLoop, `weer aan tafel gaan zitten (${JSON.stringify(zit)})`);
  // tellen zijn slokken mee? (daarmee gaat het sneller: assets/gedrag.json "mensen".plassen.per_bier)
  const sl = await p.evaluate(() => { const s = window.__spel, S = s.W.davePlas.staat; const n0 = S.slokken, t0 = S.tijd; for (let k = 0; k < 4; k++) for (let i = 0; i < 300; i++) s.lus("test"); return { slokken: S.slokken - n0, tijd: +(S.tijd - t0).toFixed(1), T: +S.T.toFixed(0) }; });
  console.log("slokken in 60 s", JSON.stringify(sl)); moet(sl.slokken >= 1, `slokken tellen mee (${sl.slokken} in 60 s; de klok liep ${sl.tijd} s van ${sl.T} s)`);
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
