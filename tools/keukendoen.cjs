// node tools/keukendoen.cjs — (Bob 5-12) spelen in de keuken van de duiventil (src/keukendoen.js): de vier routes via de echte knoppen
// (invoer.Atik / Btik) en de echte lus, door je eigen ogen (binnen) en één keer van achteren:
//  1. de koelkast: Open → Pak bier → Dicht → een Slok (het flesje komt aan je lippen) → Neerzetten → Pak op → Neerzetten
//  2. eieren: Op een bord (het ei dat er al lag) → Eten (drie happen) → Neerzetten → Ei bakken (rauw, sist, stolt) → Op een bord
//  3. koffie: Koffie zetten (een mok onder het apparaat loopt vol) → Pak mok → Drink (de mok raakt leger) → Neerzetten
//  4. de tv: bij de afstandsbediening Tv aan (het scherm licht op, naar de kamer) → Tv uit
// En: Wim pakt Fristi in plaats van bier. Beelden (BEELD=1) in <tmp>/lot/keukendoen, iPhone liggend (844 × 390).
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap("keukendoen");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  p.on("console", (m) => { if (m.type() === "error" && !/favicon|404/.test(m.text())) console.log("console", m.text().slice(0, 300)); if (/keuken:/.test(m.text())) console.log("console", m.text()); });
  await p.goto("http://spel.test/?snel&kamer=test-keukendoen", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1500000 });
  await p.evaluate(async () => { const s = window.__spel; s.spel.geenBeeld = true; s.spel.vasteDt = 0.1; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true; s.W.samen?.af?.(); });
  // n stappen van de echte lus (hooguit 300 per evaluate); knop = "A" of "B" in de eerste stap; tot = stop zodra dit waar is; meet = per stap uitrekenen, het kleinste komt terug
  const stap = (n, knop = null, tot = null, meet = null) => p.evaluate(([n, knop, tot, meet]) => { const s = window.__spel; s.spel.geenBeeld = true; s.spel.vasteDt = 0.1;
    const f = tot ? new Function("s", "W", "K", `return (${tot})`) : null, g = meet ? new Function("s", "W", "K", "T", `return (${meet})`) : null; let i = 0, min = Infinity;
    for (; i < n; i++) { if (i === 0 && knop) s.invoer[knop + "tik"] = true; s.lus("test"); if (g) min = Math.min(min, g(s, s.W, s.W.keukenDoen.staat(), s.THREE)); if (f && f(s, s.W, s.W.keukenDoen.staat())) break; } return { i, min }; }, [n, knop, tot, meet]);
  const kijk = (code) => p.evaluate(new Function(`const s = window.__spel, W = s.W, KD = W.keukenDoen, K = KD?.staat(), T = s.THREE; return (${code});`));
  const knoppen = () => p.evaluate(() => ["#knopA", "#knopB"].map((k) => { const e = document.querySelector(k); return e && !e.hidden ? e.getAttribute("aria-label") : "-"; }));
  /** Ga staan op een plek (wereld, uit __plekken) en kijk naar een ander punt. */
  const ga = (plek, naar) => kijk(`(() => { const P = KD.__plekken(), a = P["${plek}"], c = P["${naar}"]; s.loop.pos.set(a.x, W.vloer(a.x, a.z, a.y + 0.2), a.z); s.loop.yaw = Math.atan2(c.x - a.x, c.z - a.z); s.cam.yaw = s.loop.yaw + Math.PI; s.cam.pitch = 0.75; s.cam.sleep = 5; s.loop.v = 0; s.loop.wankel = 0; return 1; })()`);   // door je ogen draait je lijf mee met de camera
  const weg = () => kijk(`(() => { const a = W.domein.wereld(9.7, W.domein.duiventil.y, -5.6); s.loop.pos.set(a.x, W.vloer(a.x, a.z, a.y + 0.2), a.z); s.loop.yaw = 0; s.cam.yaw = Math.PI; s.loop.wankel = 0; return 1; })()`);   // naar de eettafel kijken
  const lip = "(() => { const h = W.keukenDoen.__hand?.(); if (!h) return 9; const l = s.peppie.m.lippen?.() ?? s.peppie.m.plek('DEF-head'); return Math.min(new T.Box3().setFromObject(h).distanceToPoint(l), 9); })()";   // hoe dicht de drank bij je lippen komt
  const beeld = async (naam) => { if (!process.env.BEELD) return; const png = await p.evaluate(() => { const s = window.__spel; s.renderer.setPixelRatio(1.5); s.spel.geenBeeld = false; s.spel.teken(); s.spel.geenBeeld = true; return s.renderer.domElement.toDataURL("image/png"); });
    require("fs").writeFileSync(`${UIT}/${naam}.png`, Buffer.from(png.split(",")[1], "base64")); console.log("beeld", `${UIT}/${naam}.png`, new Date().toLocaleTimeString()); };

  const ogenDbg = (wat) => kijk(`(() => { const h = KD.__hand(); if (!h) return null; KD.stapSpeler(0); const pm = s.peppie.m, y_ = s.peppie.g.rotation.y, f_ = new T.Vector3(Math.sin(y_), 0, Math.cos(y_)), r_ = new T.Vector3(-Math.cos(y_), 0, Math.sin(y_)), doel = pm.plek('DEF-hips').addScaledVector(f_, 0.42).addScaledVector(r_, 0.16).add(new T.Vector3(0, 0.4, 0)), naDoel = +pm.plek('DEF-handR').distanceTo(doel).toFixed(3), direct = (() => { pm.arm('R', doel, new T.Vector3(0, -1, 0).addScaledVector(r_, 0.6)); const na1 = +pm.plek('DEF-handR').distanceTo(doel).toFixed(3); W.leven.inHand(pm, h, { yaw: y_, pols: true }); return [na1, +pm.plek('DEF-handR').distanceTo(doel).toFixed(3), s.peppie.proostT ?? null, s.spel.modus, s.peppie.eigen === h]; })(), schouder = +pm.plek('DEF-upper_armR').distanceTo(doel).toFixed(3); s.camera.updateMatrixWorld(true); const c = s.camera.position, d = new T.Vector3(); s.camera.getWorldDirection(d); const m = new T.Box3().setFromObject(h).getCenter(new T.Vector3()), v = m.clone().sub(c);
    return { wat: "${wat}", hoek: +(Math.acos(v.normalize().dot(d)) * 57.3).toFixed(1), hand: +m.distanceTo(s.peppie.m.plek("DEF-handR")).toFixed(3), fp: !!s.cam.fp, pitch: s.cam.pitch, loopYaw: +s.loop.yaw.toFixed(2), lijfYaw: +s.peppie.g.rotation.y.toFixed(2), camYaw: +s.cam.yaw.toFixed(2), camDir: [+d.x.toFixed(2), +d.z.toFixed(2)], naarDrank: [+(m.x - c.x).toFixed(2), +(m.y - c.y).toFixed(2), +(m.z - c.z).toFixed(2)], wankel: s.loop.wankel, naDoel, schouder, direct }; })()`).then((r) => console.log("in beeld?", JSON.stringify(r)));
  const st0 = await kijk("K"); console.log("staat", JSON.stringify(st0));
  moet(!!st0, "de keuken doet mee (W.keukenDoen)");
  moet(st0.plank1 > 1.0 && st0.plank1 < 1.2 && st0.plank2 > st0.plank1 + 0.15 && st0.deurVak > 0.85 && st0.deurVak < 1.2, `de planken en het deurvak gevonden (${st0.plank1}, ${st0.plank2}, deur ${st0.deurVak})`);
  moet(st0.flessen === 5 && st0.fristi === 2 && !st0.inKast && st0.koelkast === 0, "in de dichte koelkast: vijf flesjes bier en twee Fristi in de deur");

  // ---------- 1. de koelkast ----------
  await ga("koelkast", "kg"); await stap(3); let k = await knoppen(); console.log("bij de koelkast", k);
  moet(await kijk("s.cam.fp"), "binnen kijk je door je eigen ogen");
  moet(k[0] === "Open", "bij de dichte koelkast: A = Open");
  await stap(20, "A", "K.koelkast >= 1"); let st = await kijk("K");
  moet(st.koelkast === 1 && st.deurHoek < -1.6 && st.inKast, `de deur zwaait open (${st.deurHoek} rad) en je ziet wat erin staat`);
  k = await knoppen(); console.log("open koelkast", k); moet(k[0] === "Pak bier" && k[1] === "Dicht", "open: A = Pak bier, B = Dicht");
  await beeld("koelkast-open");
  await stap(2, "A"); st = await kijk("K");
  moet(st.hand?.soort === "bier" && st.flessen === 4, "een biertje in je hand, één minder in de deur");
  const handAfst = await kijk("(() => { const h = KD.__hand(), b = new T.Box3().setFromObject(h).getCenter(new T.Vector3()); return +b.distanceTo(s.peppie.m.plek('DEF-handR')).toFixed(3); })()");
  moet(handAfst < 0.16, `het flesje zit in je rechterhand (${handAfst} m)`);
  k = await knoppen(); moet(k[1] === "Dicht", "met het bier in je hand: B = Dicht");
  await stap(20, "B", "K.koelkast <= 0"); st = await kijk("K"); moet(st.koelkast === 0 && st.deurHoek > -0.01 && !st.inKast, "Dicht: de deur gaat weer dicht");
  await weg(); await kijk("(s.cam.pitch = 0.7, 1)"); await stap(12); await ogenDbg("bier"); await beeld("bier-in-de-hand-ogen"); k = await knoppen(); console.log("met bier", k); moet(k[0] === "Slok" && k[1] === "Neerzetten", "met een biertje in de kamer: A = Slok, B = Neerzetten");
  let r = await stap(40, "A", "s.peppie.proostT <= 0 && s.loop.wankel <= 0", lip); st = await kijk("K");
  moet(r.min < 0.08, `een slok: het flesje komt aan je lippen (${r.min.toFixed(3)} m)`); moet(st.hand?.soort === "bier" && st.hand.zichtbaar, "na de slok heb je het flesje nog");
  // van achteren
  await kijk("(s.cam.keuze = 'achter', s.cam.pitch = 0.3, s.cam.afstand = 2.2, 1)"); await stap(3); moet(!(await kijk("s.cam.fp")), "van achteren kijken kan ook");
  k = await knoppen(); moet(k[0] === "Slok", "van achteren: dezelfde knoppen");
  await beeld("bier-van-achteren");
  r = await stap(40, "A", "s.peppie.proostT <= 0 && s.loop.wankel <= 0", lip); moet(r.min < 0.08, "ook van achteren een slok");
  await kijk("(s.cam.keuze = null, 1)");
  await stap(3, "B"); st = await kijk("K"); moet(!st.hand && st.los.includes("bier"), "Neerzetten: het flesje staat neer");
  const neer = await kijk("(() => { const h = KD.__los().find((q) => q.soort === 'bier').obj, bb = new T.Box3().setFromObject(h); return { y: +(bb.min.y - W.domein.groep.position.y).toFixed(3), weg: !s.peppie.eigen || s.peppie.eigen !== h }; })()");
  moet(neer.weg && neer.y > 0, `het staat op iets (${neer.y} m boven het domein), en is niet meer van jou`);
  await stap(3); k = await knoppen(); moet(k[0] === "Pak op", "erbij: A = Pak op"); await stap(2, "A"); st = await kijk("K"); moet(st.hand?.soort === "bier", "Pak op: weer in je hand");
  await stap(3, "B"); st = await kijk("K"); moet(!st.hand, "en weer neergezet");

  // ---------- 2. eieren bakken ----------
  await ga("pan", "panW"); await stap(3); k = await knoppen(); console.log("bij de pan", k);
  moet(k[0] === "Op een bord", "het ei dat in de pan lag: A = Op een bord");
  await stap(2, "A"); st = await kijk("K"); moet(st.hand?.soort === "bord" && st.pan === "leeg", "het bord met het ei in je hand, de pan is leeg");
  await weg(); await stap(3); k = await knoppen(); moet(k[0] === "Eten", "met het bord: A = Eten");
  await stap(60, "A", "!K.eten && K.hand.happen >= 3"); st = await kijk("K"); moet(st.hand?.happen === 3, "drie happen: het ei is op");
  await stap(3, "B"); await ga("pan", "panW"); await stap(3); k = await knoppen(); moet(k[0] === "Ei bakken", "bij de lege pan: A = Ei bakken");
  await stap(2, "A"); st = await kijk("K"); moet(st.pan === "bakt" && st.gaar < 0.05, "een rauw ei in de pan");
  await beeld("ei-rauw");
  await stap(40); st = await kijk("K"); moet(st.pan === "bakt" && st.gaar > 0.05 && st.gaar < 0.9, `het ei stolt (${st.gaar})`);
  k = await knoppen(); moet(k[0] === "-", "terwijl het bakt: geen knop");
  await stap(80, null, "K.pan === 'klaar'"); st = await kijk("K"); moet(st.pan === "klaar" && st.gaar === 1, "het ei is gaar");
  await beeld("ei-gebakken");
  await stap(2, "A"); st = await kijk("K"); moet(st.hand?.soort === "bord", "Op een bord: weer een bord met een ei");
  await stap(3, "B"); st = await kijk("K"); moet(!st.hand, "het bord staat neer");

  // ---------- 3. koffie zetten ----------
  await ga("koffie", "kz"); await stap(3); k = await knoppen(); console.log("bij de koffie", k); moet(k[0] === "Koffie zetten", "bij het koffiezetapparaat: A = Koffie zetten");
  await stap(2, "A"); st = await kijk("K"); moet(st.koffie === "loopt" && st.mokVol !== null, "een mok onder het apparaat, de koffie loopt");
  await stap(50); const half = (await kijk("K")).mokVol; await beeld("koffie-loopt");
  await stap(80, null, "K.koffie === 'klaar'"); st = await kijk("K"); moet(st.koffie === "klaar" && st.mokVol > half, `de mok loopt vol (${half} → ${st.mokVol})`);
  await stap(2); k = await knoppen(); moet(k[0] === "Pak mok", "klaar: A = Pak mok");
  await stap(2, "A"); st = await kijk("K"); moet(st.hand?.soort === "mok" && st.hand.koffie === 1, "de volle mok in je hand");
  await weg(); await stap(3); k = await knoppen(); moet(k[0] === "Drink", "met de mok: A = Drink");
  r = await stap(40, "A", "s.peppie.proostT <= 0 && s.loop.wankel <= 0", lip); st = await kijk("K");
  moet(r.min < 0.08 && st.hand?.koffie < 0.7, `een slok koffie: de mok aan je lippen (${r.min.toFixed(3)} m) en leger (${st.hand?.koffie})`);
  await kijk("(s.cam.pitch = 0.7, 1)"); await stap(12); await ogenDbg("mok"); await beeld("koffie-in-de-hand");
  await stap(3, "B"); st = await kijk("K"); moet(!st.hand && st.los.includes("mok"), "de mok staat neer");

  // ---------- 4. de tv ----------
  st = await kijk("K"); if (st.hand) { await stap(3, "B"); }
  // voor de tv gaan staan (het scherm wordt gezocht op de vlakke voorkant), op 1,1 m, met de afstandsbediening binnen bereik
  await kijk(`(() => { const s_ = KD.__maakScherm(), n = new T.Vector3(0, 0, 1).applyQuaternion(s_.quaternion).setY(0).normalize(), a = KD.__plekken().tv; let best = null;
    for (let i = 0; i < 24; i++) { const h = i / 24 * Math.PI * 2, q = a.clone().add(new T.Vector3(Math.sin(h) * 0.9, 0, Math.cos(h) * 0.9)); q.y = W.vloer(q.x, q.z, a.y); if (W.inHuis(q.x, q.z) || W.botst(q.x, q.z, null)) continue; const v = q.clone().sub(s_.position).setY(0).normalize().dot(n); if (!best || v > best.v) best = { q, v }; }
    s.loop.pos.copy(best.q); s.loop.yaw = Math.atan2(s_.position.x - best.q.x, s_.position.z - best.q.z); s.cam.yaw = s.loop.yaw + Math.PI; s.cam.pitch = 0.5; s.loop.wankel = 0; return 1; })()`);
  await stap(3); k = await knoppen(); console.log("bij de afstandsbediening", k, JSON.stringify(await kijk("({ ik: s.loop.pos, ab: KD.__plekken().tv, d: KD.__dichtste(s.loop.pos, s.loop.yaw)?.n ?? null, K, modus: s.spel.modus, vast: !!W.fys.vast })"))); moet(k[0] === "Tv aan", "bij de afstandsbediening: A = Tv aan");
  await stap(3, "A"); st = await kijk("K"); moet(st.tv && st.scherm, "de tv is aan: het scherm licht op");
  const scherm = await kijk("(() => { const s_ = KD.__scherm(), n = new T.Vector3(0, 0, 1).applyQuaternion(s_.quaternion), naar = s.loop.pos.clone().sub(s_.position).setY(0).normalize(); const g = s_.geometry.parameters; return { naar: +n.dot(naar).toFixed(2), b: +g.width.toFixed(2), h: +g.height.toFixed(2) }; })()");
  console.log("scherm", JSON.stringify(scherm)); moet(scherm.naar > 0.3 && scherm.b > 0.4 && scherm.b < 0.85 && scherm.h > 0.2 && scherm.h < 0.55, "het scherm kijkt de kamer in en past op de tv");
  await kijk("(s.cam.keuze = 'achter', s.cam.pitch = 0.25, s.cam.afstand = 2.0, 1)");
  await stap(3); await beeld("tv-aan");
  await kijk("(s.cam.keuze = null, 1)");
  await stap(3); k = await knoppen(); moet(k[0] === "Tv uit", "A = Tv uit"); await stap(3, "A"); st = await kijk("K"); moet(!st.tv && !st.scherm, "de tv is weer uit");
  await kijk(`(() => { const s_ = KD.__scherm(), n = new T.Vector3(0, 0, 1).applyQuaternion(s_.quaternion).setY(0).normalize(), q = s_.position.clone().addScaledVector(n, -0.75); s.loop.pos.set(q.x, W.vloer(q.x, q.z, s.loop.pos.y + 0.3), q.z); return 1; })()`);
  await stap(3); k = await knoppen(); moet(k[0] !== "Tv aan", `achter de muur van de tv: geen Tv aan (${k[0]})`);

  // ---------- Wim: Fristi ----------
  await kijk("(s.kiesSpeler('wim'), 1)"); await stap(3);
  await ga("koelkast", "kg"); await stap(3); await stap(20, "A", "K.koelkast >= 1"); k = await knoppen(); console.log("Wim bij de koelkast", k);
  moet(k[0] === "Pak Fristi", "Wim drinkt alleen Fristi: A = Pak Fristi"); await stap(2, "A"); st = await kijk("K"); moet(st.hand?.soort === "fristi" && st.fristi === 1, "Wim heeft een Fristi");
  await stap(20, "B", "K.koelkast <= 0");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
