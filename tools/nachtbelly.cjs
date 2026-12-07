// node tools/nachtbelly.cjs — (Bob 4-12, "bouw 9") de nacht in de bellyboat: je hoofdlamp (rood als je stil zit, wit als je vaart of drilt), het licht van
// het Garmin-scherm op je gezicht, de lampjes van de maten, en 's nachts bijten de meervallen beter (assets/gedrag.json "vis/meerval.glb".nacht).
// Meet: overdag staat alles uit; 's nachts staan de lampen aan en op de goede plek; dezelfde soort vissen pakken 's nachts vaker en sneller;
// de meervallen zwemmen hoger. Beelden (2): <uit>/nachtbelly/zelf.png en hoog.png. Met METEN=1 ook de tekentijd met en zonder schermlicht.
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const UIT = uitmap("nachtbelly");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-nacht", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; s.kiesSpeler("paul"); document.querySelector("#menu").hidden = true; await s.start("belly"); s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; });
  const stappen = (n, voor = "") => p.evaluate(([n, voor]) => { const s = window.__spel; s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; if (voor) (0, eval)(voor); for (let i = 0; i < n; i++) s.lus("test"); }, [n, voor]);
  const meet = () => p.evaluate(() => { const s = window.__spel, N = s.W.nacht, h = N.hoofdlamp, sl = N.schermLicht, u = s.W.water?.mat?.uniforms ?? null, T = s.THREE;
    const sc = s.scene.getObjectByProperty("isPointLight", true) && null; const kop = s.peppie.m.plek("DEF-head"), dir = h.target.position.clone().sub(h.position).normalize();
    let stip = 0, stipZicht = 0; s.scene.traverse((o) => { if (o.userData?.gloed) { stip++; if (o.visible) stipZicht++; } });
    return { mate: +N.mate.toFixed(2), lamp: +h.intensity.toFixed(2), kleur: h.color.toArray().map((x) => +x.toFixed(2)), lampKop: +h.position.distanceTo(kop).toFixed(2), dirY: +dir.y.toFixed(2),
      scherm: +sl.intensity.toFixed(2), kegel: N.kegel.visible, stip, stipZicht, weergave: s.belly.weergave, camLamp: +h.position.distanceTo(s.camera.position).toFixed(2) }; });
  const schermPlek = () => p.evaluate(() => { const s = window.__spel, N = s.W.nacht; let sc = null; s.scene.traverse((o) => { if (o.isMesh && o.visible && o.material?.map && o.material.map.isCanvasTexture && o.name === "beeld") { const w = o.getWorldPosition(new s.THREE.Vector3()); if (!sc || w.distanceTo(s.belly.pos) < sc.distanceTo(s.belly.pos)) sc = w; } });
    return sc ? +sc.distanceTo(N.schermLicht.position).toFixed(2) : null; });
  // water-uniform: de lichtvlek op het water
  const waterLamp = () => p.evaluate(() => { const s = window.__spel; const W = s.scene.children.find((o) => o.material?.uniforms?.uLampK); return W ? +W.material.uniforms.uLampK.value.toArray().reduce((a, b) => a + b, 0).toFixed(3) : null; });

  // 1. overdag: alles uit
  await stappen(20); let r = await meet(); console.log("dag", JSON.stringify(r), "water", await waterLamp());
  moet(r.mate === 0 && r.lamp === 0 && r.scherm === 0 && !r.kegel && r.stipZicht === 0, "overdag: hoofdlamp, schermlicht, bundel en lampjes uit");
  // de vissen overdag: hoe hoog zwemmen de meervallen (meter boven de bodem)
  const hoogte = () => p.evaluate(() => { const s = window.__spel, W = s.W; let som = 0, n = 0; for (const v of s.vb.lijst) if (v.soort === "Meerval" && !v.nieuws && !v.vast && !v.leider) { som += W.diepte(v.x, v.z) - v.d; n++; } return +(som / n).toFixed(2); });
  await stappen(200); const hDag = await hoogte();
  // 2. de nacht aan, stil in de boot (Hoog): rode lamp, schermlicht, lichtvlek op het water, de bundel in de nevel
  await p.evaluate(() => window.__spel.W.nacht.zet(true)); await stappen(90); r = await meet(); const wl = await waterLamp(), sp = await schermPlek();
  console.log("nacht hoog", JSON.stringify(r), "water", wl, "scherm-licht van beeld", sp);
  moet(r.mate === 1 && r.lamp > 3 && r.lampKop < 0.4 && r.dirY < -0.15 /* (6-12) 3,5 m voor de boot vanaf ± 0,7 m hoogte = -0,19..-0,2: -0,2 was precies de grens */, "nacht: de hoofdlamp brandt, vanaf je hoofd, naar het water voor je");
  moet(r.kleur[0] > 0.9 && r.kleur[1] < 0.4, "stil zitten: de lamp is rood");
  moet(r.scherm > 0.5 && sp !== null && sp < 0.25, "het scherm geeft licht, vlak voor het beeld");
  moet(wl > 0.1, "een lichtvlek op het water");
  moet(r.kegel, "van buitenaf: de bundel in de nevel");
  moet(r.stipZicht >= 1, "lampjes op de voorhoofden zichtbaar (" + r.stipZicht + " van " + r.stip + ")");
  await stappen(150); const hNacht = await hoogte(); console.log("meervallen boven de bodem: dag", hDag, "m, nacht", hNacht, "m");
  moet(hNacht > hDag + 0.3, "'s nachts zwemmen de meervallen hoger");
  // 3. varen: de lamp wordt wit
  await stappen(30, "window.__spel.invoer.toets.KeyW = true"); r = await meet(); await p.evaluate(() => { window.__spel.invoer.toets.KeyW = false; });
  console.log("varen", JSON.stringify(r)); moet(r.kleur[1] > 0.8, "varen: de lamp is wit");
  await stappen(60);
  // 4. Zelf: de lamp zit bij je ogen en schijnt waar je kijkt; geen kegel (je zit erin)
  await p.evaluate(() => document.querySelector('#weergave [data-w="zelf"]').click()); await stappen(10); r = await meet(); console.log("nacht zelf", JSON.stringify(r));
  moet(r.weergave === "zelf" && r.camLamp < 0.1 && !r.kegel && r.lamp > 3, "Zelf: de lamp schijnt vanaf je ogen, zonder kegel");
  const png = async (naam) => { const d = await p.evaluate(() => { const s = window.__spel; s.spel.geenBeeld = true; s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); });
    require("fs").writeFileSync(`${UIT}/${naam}.png`, Buffer.from(d.split(",")[1], "base64")); console.log("beeld", `${UIT}/${naam}.png`, new Date().toLocaleTimeString()); };
  if (!process.env.GEEN_BEELD) { await png("zelf");
    await p.evaluate(() => document.querySelector('#weergave [data-w="hoog"]').click()); await stappen(40); await png("hoog"); }
  if (process.env.METEN) { // de tekentijd met en zonder het schermlicht (na een opwarmbeeld, want aan/uit vraagt nieuwe shaders)
    const tijd = (aan) => p.evaluate((aan) => { const s = window.__spel, L = s.W.nacht.schermLicht; L.visible = aan; s.renderer.render(s.scene, s.camera); const t0 = performance.now(); s.renderer.render(s.scene, s.camera); s.renderer.getContext().finish(); return Math.round(performance.now() - t0); }, aan);
    const met = await tijd(true), zonder = await tijd(false); await tijd(true); console.log(`tekentijd (SwiftShader, 640×360): met schermlicht ${met} ms, zonder ${zonder} ms`); }
  // 5. het aasgedrag: dezelfde soort vissen, dag tegen nacht (zonder het "aan"-moment), over 60 s
  const bijt = await p.evaluate(() => { const s = window.__spel, A = s.aasgedrag.constructor, NG = s.W.gedrag?.["vis/meerval.glb"]?.nacht;
    const proef = (nacht) => { let pakt = 0, tijd = 0, n = 0; for (let t = 0; t < 300; t++) { const ag = new A(); ag.aanT = 1e9; ag.nacht = nacht; ag.nachtG = NG;
        const vissen = Array.from({ length: 12 }, (_, i) => { const a = Math.random() * 6.28, r_ = 2 + Math.random() * 5.5; return { soort: "Meerval", lengte: [0.8, 1.3, 2.0][i % 3], x: Math.cos(a) * r_, z: Math.sin(a) * r_, d: 3 + (Math.random() - 0.5) * 2, h: 0 }; });
        for (let k = 0; k < 600; k++) { const r = ag.stap(0.1, vissen, { x: 0, z: 0 }, 3, 5); for (const f of vissen) if (f.tx !== undefined) { f.x += (f.tx - f.x) * 0.05; f.z += (f.tz - f.z) * 0.05; if (f.lok != null) f.d += (f.lok - f.d) * 0.1; }
          if (r.pakt) { if (!vissen.some((f) => f.vast)) { tijd += k * 0.1; n++; } pakt++; r.pakt.vast = true; ag.pakt = null; }   /* tijd tot de eerste beet */ } }
      return { pakt, perMinuut: +(pakt / 300).toFixed(2), gemTijd: +(tijd / Math.max(1, n)).toFixed(1) }; };
    return { dag: proef(0), nacht: proef(1) }; });
  console.log("aasgedrag 300 × 60 s, 12 meervallen:", JSON.stringify(bijt));
  moet(bijt.nacht.pakt > bijt.dag.pakt * 1.15, "'s nachts pakken de meervallen vaker");
  moet(bijt.nacht.gemTijd < bijt.dag.gemTijd, "'s nachts komt de eerste beet sneller");
  moet(bijt.nacht.pakt < bijt.dag.pakt * 3, "klein maar merkbaar (niet alles bijt meteen)");
  // 6. weer dag: alles uit
  await p.evaluate(() => window.__spel.W.nacht.zet(false)); await stappen(90); r = await meet(); console.log("weer dag", JSON.stringify(r), "water", await waterLamp());
  moet(r.mate === 0 && r.lamp === 0 && r.scherm === 0 && !r.kegel && r.stipZicht === 0 && (await waterLamp()) === 0, "weer dag: alles uit");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
