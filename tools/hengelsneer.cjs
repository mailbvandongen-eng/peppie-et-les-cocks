// node tools/hengelsneer.cjs — (Bob 3-12) vier punten:
//  1. de livescope-aanwijzer draait mee als je de boot draait (een kaartje met de overkant boven)
//  2. de hengels van de groene boot staan rechtop naast de parasol, met een stoel erbij
//  3. een hengel pakken (Vissen) en neerleggen (Stoppen): hij ligt waar jij stond, ook na herladen; bij zijn steun gaat hij terug erin
//  4. het aas is te zien op de livescope als je het laat zakken en de stang ongeveer vooruit staat
// BEELD=1: schermafbeeldingen in <tmp>/lot/hengels
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const UIT = uitmap("hengels"); let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const ctx = await b.newContext({ viewport: { width: 1000, height: 560 } }); const p = await ctx.newPage(); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  const laad = async () => { await p.goto("http://spel.test/?snel", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
    await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); }); };
  const foto = async (naam) => { if (!process.env.BEELD) return; await p.waitForTimeout(500); await p.screenshot({ path: `${UIT}/${naam}.png`, timeout: 600000 }); console.log("beeld", naam); };
  const stap = (n) => p.evaluate((n) => { const s = window.__spel; s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; for (let i = 0; i < n; i++) s.lus("test"); s.spel.geenBeeld = false; s.spel.vasteDt = null; }, n);
  await laad(); await p.evaluate(() => window.__spel.W.hengelsLos.__terug());

  // 2. de plek naast de parasol
  const r2 = await p.evaluate(() => { const s = window.__spel, W = s.W, h = W.groen.hengels, d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const par = []; s.scene.traverse((o) => { if (o.isMesh && /^par/.test(o.material?.name ?? "")) par.push(o.getWorldPosition(new s.THREE.Vector3())); });
    const recht = h.map((r) => r.richting.y), tegen = par.length ? Math.min(...par.map((q) => Math.min(d(q, h[0].voet), d(q, h[1].voet)))) : -1;
    return { recht, tegen, par: par.length }; });
  console.log("rek", JSON.stringify(r2));
  moet(r2.recht.every((y) => y > 0.9), "de hengels staan bijna rechtop");
  if (process.env.BEELD) { await p.evaluate(() => { const s = window.__spel, W = s.W, h = W.groen.hengels[0].voet, u = W.huis.u; s.loop.pos.set(h.x - u.x * 1.5, 0, h.z - u.z * 1.5); s.loop.yaw = W.huis.yaw; s.cam.yaw = W.huis.yaw + Math.PI + 0.9; s.cam.afstand = 6; s.cam.pitch = 0.35; s.cam.sleep = 99; }); await stap(3); await foto("parasol-1");
    await p.evaluate(() => { const s = window.__spel, W = s.W; s.cam.yaw = W.huis.yaw - 0.6; s.cam.afstand = 7; s.cam.pitch = 0.3; s.cam.sleep = 99; }); await stap(2); await foto("parasol-2"); }

  // 3. pakken en neerleggen
  const r3 = await p.evaluate(() => { const s = window.__spel, W = s.W, L = W.hengelsLos, e = L.lijst[0], u = W.huis.u, t = W.huis.t;
    const v = e.rek(); s.loop.pos.set(v.x - u.x * 0.6, 0, v.z - u.z * 0.6); s.loop.yaw = W.huis.yaw; s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; s.lus("test");
    const bij = L.bij(s.loop.pos)?.id, knop = document.querySelector("#hud")?.innerText ?? "";
    L.pak(L.bij(s.loop.pos)); s.start("kant", { hier: true }); for (let i = 0; i < 3; i++) s.lus("test"); const zicht = e.r.h.g.visible;
    s.loop.pos.addScaledVector(t, 5); s.start("vrij", { hier: true }); for (let i = 0; i < 3; i++) s.lus("test");
    const k = e.r.plek?.kolf, af = k ? Math.hypot(k.x - s.loop.pos.x, k.z - s.loop.pos.z) : -1, vanRek = k ? Math.hypot(k.x - v.x, k.z - v.z) : -1;
    s.spel.geenBeeld = false; s.spel.vasteDt = null;
    return { bij, vissenKnop: /Vissen/.test(knop), zicht, af: +af.toFixed(2), vanRek: +vanRek.toFixed(2), zichtNa: e.r.h.g.visible, y: k ? +(k.y - W.vloer(k.x, k.z)).toFixed(2) : null, opgeslagen: localStorage.getItem("peppie-hengels") }; });
  console.log("neer", JSON.stringify(r3));
  moet(r3.bij === "groen0", "naast de hengel kun je hem pakken");
  moet(r3.zicht === false, "in je handen: weg van de steun");
  moet(r3.af > 0 && r3.af < 1.2 && r3.vanRek > 4, "neergelegd naast je, niet terug op de steun");
  moet(r3.zichtNa && r3.y > 0 && r3.y < 0.2, "hij ligt zichtbaar op de vloer");
  moet(!!r3.opgeslagen && r3.opgeslagen.includes("groen0"), "de plek is bewaard");
  if (process.env.BEELD) { await p.evaluate(() => { const s = window.__spel; s.cam.yaw = s.loop.yaw + Math.PI + 0.8; s.cam.afstand = 4; s.cam.pitch = 0.5; s.cam.sleep = 99; }); await stap(2); await foto("neergelegd"); }

  // herladen: ligt hij er nog?
  await laad();
  const r3b = await p.evaluate(() => { const s = window.__spel, e = s.W.hengelsLos.lijst[0]; s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; for (let i = 0; i < 3; i++) s.lus("test"); s.spel.geenBeeld = false; s.spel.vasteDt = null;
    return { plek: !!e.r.plek, ok: !!e.r.plek && e.r.h.g.position.distanceTo(e.r.plek.kolf) < 1.5 && e.r.h.g.visible }; });
  moet(r3b.plek && r3b.ok, "na herladen ligt hij er nog");
  const r3c = await p.evaluate(() => { const s = window.__spel, W = s.W, L = W.hengelsLos, e = L.lijst[0], k = e.r.plek.kolf; s.loop.pos.set(k.x, 0, k.z); const bij = L.bij(s.loop.pos);
    L.pak(bij); s.start("kant", { hier: true }); const v = e.rek(); s.loop.pos.set(v.x - W.huis.u.x * 0.5, 0, v.z - W.huis.u.z * 0.5); s.start("vrij", { hier: true });
    s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; for (let i = 0; i < 3; i++) s.lus("test"); s.spel.geenBeeld = false; s.spel.vasteDt = null; return { bij: bij?.id, terug: !e.r.plek && !e.r.weg && e.r.h.g.visible }; });
  moet(r3c.bij === "groen0" && r3c.terug, "opgepakt van de grond en terug in de steun gezet");
  const r3d = await p.evaluate(() => { const s = window.__spel, W = s.W, L = W.hengelsLos, e = L.lijst.find((x) => x.id === "gras1"), v = e.rek(); s.loop.pos.set(v.x - W.huis.u.x * 0.6, 0, v.z - W.huis.u.z * 0.6);
    L.pak(e); const weg = !e.r.h.g.visible && !e.r.lijn.visible; s.start("kant", { hier: true }); s.loop.pos.addScaledVector(W.huis.t, -4); s.start("vrij", { hier: true });
    s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; for (let i = 0; i < 5; i++) s.lus("test"); s.spel.geenBeeld = false; s.spel.vasteDt = null; const k = e.r.h.g.position; return { weg, af: +Math.hypot(k.x - v.x, k.z - v.z).toFixed(2), zicht: e.r.h.g.visible }; });
  console.log("gras", JSON.stringify(r3d)); moet(r3d.weg && r3d.af > 2.5 && r3d.zicht, "ook de hengel achter de middelste steiger blijft liggen waar je hem neerlegt");
  // (bouw 2) aan de waterkant neerleggen: de hengel komt in een Ragot-steun met de lijn uit; een beet; aanslaan
  await p.evaluate(() => window.__spel.W.hengelsLos.__terug());
  const r7 = await p.evaluate(() => { const s = window.__spel, W = s.W, L = W.hengelsLos, e = L.lijst[0], SM = W.grasHengels.hengels[0].kolf, u = W.huis.u;
    // op de middelste steiger staan, kijkend naar het water
    let plek = null; for (let d = 0; d < 8 && !plek; d += 0.25) { const q = SM.clone().addScaledVector(u, d); if (W.opSteiger(q.x, q.z) !== null && W.opSteiger(q.x + u.x * 0.6, q.z + u.z * 0.6) !== null) plek = q; }
    s.loop.pos.set(plek.x, 0, plek.z); s.loop.yaw = W.huis.yaw; L.pak(e); s.start("kant", { hier: true }); s.loop.pos.set(plek.x, 0, plek.z); s.loop.yaw = W.huis.yaw; s.start("vrij", { hier: true });
    s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; for (let i = 0; i < 4; i++) s.lus("test");
    const pl = e.r.plek, steun = !!pl?.steun && !!e.steun?.visible, lijn = e.r.lijn.visible, inWater = pl ? W.inWater(pl.punt.x, pl.punt.z) : false, schuin = pl ? pl.richting.y : 0;
    L.__beet(e); s.lus("test"); const beet = L.beetBij(s.loop.pos) === e, knop = document.querySelector("#hud")?.innerText ?? "";
    const d = L.dril(e); const inHand = L.inHand === e && !e.steun.visible;
    s.start("kant", { hier: true, dril: d }); for (let i = 0; i < 3; i++) s.lus("test"); const kant = s.spel.modus;
    s.start("vrij", { hier: true }); for (let i = 0; i < 3; i++) s.lus("test"); const weer = !!e.r.plek?.steun;
    s.spel.geenBeeld = false; s.spel.vasteDt = null;
    return { steun, lijn, inWater, schuin: +schuin.toFixed(2), beet, inHand, kant, weer, opgeslagen: JSON.parse(localStorage.getItem("peppie-hengels") ?? "{}").groen0?.length }; });
  console.log("ragot", JSON.stringify(r7));
  moet(r7.steun && r7.lijn && r7.inWater, "op de steiger neergelegd: in een Ragot-steun, met de lijn het water in");
  moet(r7.schuin > 0.5 && r7.schuin < 0.97, "de hengel staat schuin omhoog naar het water");
  moet(r7.beet, "een beet op die hengel: je kunt aanslaan als je ernaast staat");
  moet(r7.inHand && r7.kant === "kant", "aanslaan: de hengel uit de steun in je handen, de dril vanaf de kant");
  moet(r7.weer && r7.opgeslagen === 7, "na de dril weer in de steun gezet (en zo bewaard)");
  if (process.env.BEELD) { await p.evaluate(() => { const s = window.__spel; s.cam.yaw = s.loop.yaw + Math.PI + 0.7; s.cam.afstand = 5; s.cam.pitch = 0.35; s.cam.sleep = 99; }); await stap(2); await foto("ragot"); }
  await p.evaluate(() => window.__spel.W.hengelsLos.__terug());
  // (punt 3) de groene kuipfauteuils staan alle drie op het gras, niet op de tegels of een steiger
  const r8 = await p.evaluate(() => { const s = window.__spel, W = s.W; return W.fys.dingen.filter((d) => d.soort === "kuipfauteuil").map((d) => { const q = d.start ?? d.g.position; return { gras: Math.abs(W.vloer(q.x, q.z) - W.hoogte(q.x, q.z)) < 0.03 && W.opSteiger(q.x, q.z) === null && !W.inWater(q.x, q.z) }; }); });
  console.log("kuip", JSON.stringify(r8)); moet(r8.length === 3 && r8.every((k) => k.gras), "de drie groene kuipfauteuils staan op het gras");

  // 1 en 4: de bellyboat
  await p.evaluate(async () => { await window.__spel.start("belly"); });
  const scope = (zet) => p.evaluate((zet) => { const s = window.__spel, b = s.belly; let r = null; const org = s.scope.teken; s.scope.teken = function (o) { r = { richting: o.richting, boot: o.boot, aas: o.aas }; return org.call(this, o); };
    s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; for (let i = 0; i < 4; i++) { Object.assign(b, zet); b.scopeT = 0; s.lus("test"); } s.spel.geenBeeld = false; s.spel.vasteDt = null; s.scope.teken = org; return r; }, zet);
  const y0 = await p.evaluate(() => window.__spel.belly.yaw);
  const a = await scope({ sonar: 0, yaw: y0, aas: 0.3 }), c = await scope({ sonar: 0, yaw: y0 + 1.2, aas: 0.3 });
  console.log("scope", JSON.stringify({ a, c }));
  const kh = (x) => Math.atan2(Math.sin(x), Math.cos(x));
  moet(!!a && !!c && Math.abs(kh(c.richting - a.richting - 1.2)) < 0.08 && Math.abs(kh(c.boot - a.boot - 1.2)) < 0.08, "boot 1,2 rad gedraaid: bundel en bootje in het kaartje draaien mee");
  const d1 = await scope({ sonar: 0, yaw: y0, aas: 4 }); console.log("aas", JSON.stringify(d1));
  moet(!!d1?.aas, "aas op 4 m met de stang vooruit: zichtbaar op de livescope");
  const d2 = await scope({ sonar: Math.PI, yaw: y0, aas: 4 }); console.log("achter", JSON.stringify(d2)); moet(!!d2?.aas && d2.aas.v < 0 && d1.aas.v > 0, "stang achteruit: het aas (vlak onder je) staat achter de boot op het scherm");
  const r5 = await p.evaluate(() => { const s = window.__spel, a = s.scene.getObjectByName("bellyAas"); return { zicht: a?.visible, y: a ? +a.position.y.toFixed(2) : null, d: +s.belly.aas.toFixed(2) }; });
  console.log("aas3d", JSON.stringify(r5)); moet(r5.zicht && Math.abs(r5.y + r5.d) < 0.05, "het aas hangt in 3D aan het eind van de lijn, op de diepte van het aas");
  // samen spelen: een ander legt een hengel neer, pakt hem, of hij lag nog "in iemands handen" bij binnenkomen
  const r6 = await p.evaluate(() => { const L = window.__spel.W.hengelsLos, e = L.lijst[1], k = e.rek();
    L.vanAnder("groen1", [k.x + 3, k.y, k.z, 0, 0, 1], true); const neer = !!e.r.plek && Math.abs(e.r.plek.kolf.x - k.x - 3) < 0.01;
    L.vanAnder("groen1", [-1], true); const weg = e.r.weg; L.vanAnder("groen1", [-1], false); const welkom = !e.r.weg && !e.r.plek; return { neer, weg, welkom }; });
  console.log("samen", JSON.stringify(r6)); moet(r6.neer && r6.weg && r6.welkom, "samen spelen: neergelegd/gepakt door een ander klopt; bij binnenkomen telt 'in handen' als in de steun");
  if (process.env.BEELD) { await scope({ sonar: 0.1, yaw: y0 + 0.8, aas: 4 }); await foto("scope"); }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
