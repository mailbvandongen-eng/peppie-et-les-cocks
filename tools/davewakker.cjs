// node tools/davewakker.cjs — (Bob 5-12) de slaper in de toren wakker slaan, door je eigen ogen overal, en geen uitknop/hengel in de slaapkamer.
//  1. slaan of schoppen raakt de slaper in bed (Dave, als jij Bob speelt): hij schrikt, slaat wild om zich heen, valt uit bed (op de vloer, niet in het
//     bed), staat op, moppert en ligt daarna weer in bed; ook een trap tegen het bed maakt hem wakker
//  2. door je ogen: je vuist is in beeld bij een klap, je voet bij een trap; je hoofd is weg, je lijf niet
//  3. wisselen van weergave (#weergave en de controller): lopend buiten én binnen, van achter ⇄ door je ogen
//  4. in de slaapkamer (en beneden in de duiventil) geen Vissen en dus geen uitknop, ook niet met een hengel die beneden ligt; met een hengel
//     naar binnen lopen: de hengel blijft buiten en je loopt gewoon verder
//  5. nooit in het bed: je loopt er niet in, en wie erin staat, staat er meteen naast
// Beelden (FOTO=1): <tmp>/lot/davewakker/*.png, liggend 844×390 en staand 390×844.
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap("davewakker");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
const FOTO = !!(process.env.FOTO || process.env.MOOI);
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; }); p.on("crash", () => console.log("FOUT de pagina is gecrasht (vaak: geheugen op)"));
  await p.addInitScript(() => { const knoppen = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__pad = { id: "nep (STANDARD GAMEPAD)", index: 0, connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons: knoppen, timestamp: 0 };
    navigator.getGamepads = () => [window.__pad, null, null, null]; try { localStorage.removeItem("peppie-ogen"); localStorage.removeItem("peppie-hengels"); } catch {} });
  await p.goto("http://spel.test/?snel&kamer=test-davewakker", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  // hulp in de pagina: lopen (n stappen), zetten in de toren (lokale assen), knoppen lezen
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true; s.spel.vasteDt = 0.05;
    const T = s.W.domein.torenBinnen, V = (x, y, z) => new s.THREE.Vector3(x, y, z);
    window.__h = {
      stap: (n = 1) => { for (let i = 0; i < n; i++) s.lus("test"); },
      toren: (x, z, boven = true) => { const y = T.groep.position.y + (boven ? T.HV + 0.1 : T.y0); const q = T.groep.localToWorld(V(x, 0, z)); s.loop.pos.set(q.x, s.W.vloer(q.x, q.z, y + 0.05), q.z); s.peppie.g.position.copy(s.loop.pos); return s.loop.pos.clone(); },
      lokaal: (p) => T.groep.worldToLocal(p.clone()),
      knoppen: () => { const z = (sel) => { const e = document.querySelector(sel); return !!e && !e.hidden; }; return { weg: z("#knopWeg"), A: z("#knopA") ? document.querySelector("#knopA").getAttribute("aria-label") : null, B: z("#knopB") ? document.querySelector("#knopB").getAttribute("aria-label") : null, modus: s.spel.modus }; },
      kijkNaar: (q) => { const d = q.clone().sub(s.loop.pos); s.cam.yaw = Math.atan2(-d.x, -d.z); s.loop.yaw = s.cam.yaw + Math.PI; s.peppie.g.rotation.y = s.loop.yaw; },
      inBeeld: (q) => { s.camera.updateMatrixWorld(true); const v = q.clone().project(s.camera); return Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98 && v.z < 1 && v.z > -1; },
    }; });
  // Beelden: één beeld tekenen en het canvas zelf opslaan (een gewone schermafbeelding wacht op het samenstellen van de pagina en duurde hier >10 min
  // per beeld); met KNOPPEN=1 ook de pagina met de knoppen als <naam>-knoppen.png.
  const fs = require("fs");
  const ALLEEN = process.env.ALLEEN ? process.env.ALLEEN.split(",") : null;   // ALLEEN=naam1,naam2: alleen die beelden tekenen (de stappen ertussen gaan wel door)
  const beeld = async (naam, klaar) => { if (!FOTO || (ALLEEN && !ALLEEN.includes(naam))) return;
    const url = await p.evaluate(() => { const s = window.__spel, r = s.renderer, pr = r.getPixelRatio(); s.spel.modus = "kijk"; s.spel.geenBeeld = false; r.setPixelRatio(Math.max(1, pr)); s.spel.teken(); const u = r.domElement.toDataURL("image/png"); r.setPixelRatio(pr); s.spel.geenBeeld = true; return u; });
    fs.writeFileSync(`${UIT}/${naam}.png`, Buffer.from(url.split(",")[1], "base64")); if (process.env.KNOPPEN) await p.screenshot({ path: `${UIT}/${naam}-knoppen.png`, timeout: 600000 });   /* de pagina met knoppen: hier vaak >10 min */
    await p.evaluate((m) => { window.__spel.spel.modus = m; }, klaar ?? "vrij"); };

  // DEEL=ogen: alleen het stuk door je ogen (2 + 3) en de beelden; DEEL=foto: alleen de beelden (met FOTO=1)
  let r; const DEEL = process.env.DEEL ?? "";
  if (!DEEL || DEEL === "dave") {
  // ---------- 5 (eerst): nooit in het bed ----------
  r = await p.evaluate(() => { const s = window.__spel, h = window.__h, W = s.W, d = W.huis.bedDoos, uit = {};
    h.toren(d.c.x, d.c.z); h.stap(2); uit.inBedNa = !!W.inMeubel(s.loop.pos.x, s.loop.pos.z, s.loop.pos.y, 0.2); uit.totBed = +W.wakker.totBed(s.loop.pos).toFixed(2);
    // vanaf de zijkant recht op het bed af lopen
    h.toren(d.c.x + d.half.x + 0.8, d.c.z + 0.3); const doel = W.huis.uit(d.c.x, d.c.y, d.c.z + 0.3); h.kijkNaar(doel); s.invoer.y = 1; let erin = false, min = 9;
    for (let i = 0; i < 60; i++) { h.stap(1); if (W.inMeubel(s.loop.pos.x, s.loop.pos.z, s.loop.pos.y, 0.05)) erin = true; min = Math.min(min, W.wakker.totBed(s.loop.pos)); } s.invoer.y = 0;
    uit.erinGelopen = erin; uit.minTotBed = +min.toFixed(2); uit.y = +(s.loop.pos.y - W.huis.vloerY).toFixed(2);
    // beneden loop je gewoon onder het bed door
    h.toren(d.c.x, d.c.z, false); uit.benedenVrij = !W.inMeubel(s.loop.pos.x, s.loop.pos.z, s.loop.pos.y, 0.2); return uit; });
  console.log("bed", JSON.stringify(r));
  moet(!r.inBedNa && r.totBed > 0.1, "wie in het bed staat, staat meteen ernaast");
  moet(!r.erinGelopen && r.minTotBed > 0.05 && Math.abs(r.y) < 0.15, "je loopt niet het bed in (je blijft op de vloer ernaast)");
  moet(r.benedenVrij, "beneden (onder de slaapkamer) is het bed geen muur");

  // ---------- 4: geen Vissen / uitknop binnen ----------
  r = await p.evaluate(() => { const s = window.__spel, h = window.__h, W = s.W, T = W.domein.torenBinnen, uit = { plekken: [] };
    // (diagnose) wat er in de slaapkamer zonder de nieuwe regel een Vissen-knop gaf: boven een steiger, of een losse hengel binnen 2,2 m (horizontaal)
    uit.oorzaak = []; for (let x = -1.6; x <= 1.6; x += 0.8) for (let z = -0.8; z <= 1.6; z += 0.8) { const q = h.toren(x, z); const st = W.opSteiger(q.x, q.z) !== null, lh = W.hengelsLos.bij(q), stoel = W.zit?.stoelBij?.(q); if (st || lh || stoel) uit.oorzaak.push([x, z, st, lh?.id ?? null, !!stoel]); }
    // een hengel beneden in de duiventil leggen (zoals Bob die er misschien ooit neerlegde)
    const pakEen = () => { W.hengelsLos.__terug(); for (const q of [...(W.grasHengels?.hengels ?? []), ...(W.groen?.hengels ?? [])]) { const p = q.kolf ?? q.voet; const e = p && W.hengelsLos.bij(p); if (e) return e; } return null; };
    const e = pakEen(); uit.hengelGevonden = !!e; if (!e) return uit; W.hengelsLos.pak(e); const beneden = h.toren(-0.6, 0.6, false); W.hengelsLos.legNeer(beneden, 0);
    const bi = T.bi - 0.35; for (const [x, z, boven] of [[1.2, 0.5, 1], [1.2, 1.4, 1], [-1.0, 1.2, 1], [-1.2, -0.2, 1], [0.15, 1.6, 1], [-0.6, 0.6, 0], [0.5, 0.8, 0], [-1.0, -0.6, 0]]) {
      h.toren(Math.max(-bi, Math.min(bi, x)), Math.max(-bi, Math.min(bi, z)), !!boven); h.stap(3); const k = h.knoppen(); uit.plekken.push([x, z, boven, k.weg, k.A, k.B, k.modus]); }
    uit.fout = uit.plekken.filter((q) => q[3] || /Vissen|Stoppen/.test(`${q[4]} ${q[5]}`) || q[6] !== "vrij");
    // met een hengel in je hand naar binnen lopen: buiten vlak voor de deur beginnen en de deur door
    const e2 = pakEen(); W.hengelsLos.pak(e2);
    const D = T.DEUR, buiten = T.groep.localToWorld(new s.THREE.Vector3(D.x, 0, T.bi + 1.6)), deur = T.groep.localToWorld(new s.THREE.Vector3(D.x, 0, 0));
    s.loop.pos.set(buiten.x, W.vloer(buiten.x, buiten.z), buiten.z); s.start("kant", { hier: true }); s.spel.geenBeeld = true; h.kijkNaar(deur); h.stap(2); uit.kantBuiten = s.spel.modus === "kant" && !!W.hengelsLos.inHand;
    s.invoer.y = 1; for (let i = 0; i < 80 && s.spel.modus === "kant"; i++) h.stap(1); s.invoer.y = 0; h.stap(2);
    uit.naBinnen = { modus: s.spel.modus, inHand: !!W.hengelsLos.inHand, binnen: !!W.domein.binnen(s.loop.pos), weg: h.knoppen().weg };
    const ligt = e2.r.plek ? (e2.r.plek.kolf ?? e2.r.plek.voet) : null; uit.hengelBuiten = !!ligt && !W.domein.binnen(ligt);
    W.hengelsLos.__terug(); return uit; });
  console.log("binnen", JSON.stringify(r));
  moet(r.hengelGevonden, "een losse hengel om mee te testen");
  if (!r.hengelGevonden) r = { fout: [], naBinnen: {} };
  moet(r.fout.length === 0, `in de duiventil (boven en beneden) geen Vissen en geen uitknop (${JSON.stringify(r.fout)})`);
  moet(r.kantBuiten && r.naBinnen.modus === "vrij" && !r.naBinnen.inHand && r.naBinnen.binnen && !r.naBinnen.weg, "met een hengel naar binnen: zonder hengel en zonder uitknop verder lopen");
  moet(r.hengelBuiten, "de hengel blijft buiten liggen");

  // ---------- 1: de slaper wakker slaan ----------
  const wek = (soort, plek) => p.evaluate(([soort, plek]) => { const s = window.__spel, h = window.__h, W = s.W, d = W.huis.bedDoos, uit = { fases: [] }, dave = s.cocks;
    s.start("vrij", { hier: true }); s.spel.geenBeeld = true; h.stap(2);
    uit.wie = dave.m.naam; uit.slaaptEerst = !dave.wakker && !W.wakker.fase;
    if (plek === "kop") { h.toren(d.c.x + d.half.x + 0.35, d.c.z - 0.65); h.kijkNaar(dave.m.plek("DEF-head")); }
    else { h.toren(d.c.x + 0.1, d.c.z + d.half.z + 0.3); h.kijkNaar(W.huis.uit(d.c.x, d.c.y, d.c.z)); }   // aan het voeteneind, tegen het bed
    h.stap(1); const voor = s.loop.pos.clone(); if (soort === "sla") W.vecht.sla(); else W.vecht.schop(); s.lus("test");
    let maxHand = -9, laagste = 9, inBedOpVloer = false, handOmhoog = false;
    for (let i = 0; i < 400; i++) { h.stap(1); const f = W.wakker.fase; if (uit.fases[uit.fases.length - 1] !== f) uit.fases.push(f);
      if (f === "slaan") { const hand = Math.max(dave.m.plek("DEF-handL").y, dave.m.plek("DEF-handR").y), borst = dave.m.plek("DEF-spine003").y; maxHand = Math.max(maxHand, hand - borst); if (hand - borst > 0.25) handOmhoog = true; }
      if (f === "ligt") { const kop = dave.m.plek("DEF-head"), mid = dave.m.plek("DEF-spine001"); laagste = Math.min(laagste, mid.y - W.huis.vloerY); if (W.wakker.totBed(kop) < 0.02 || W.wakker.totBed(mid) < 0.02) inBedOpVloer = true; }
      if (i > 20 && !f) break; }
    uit.handBovenBorst = +maxHand.toFixed(2); uit.handOmhoog = handOmhoog; uit.lijfBovenVloer = +laagste.toFixed(2); uit.inBedOpVloer = inBedOpVloer;
    uit.terug = !dave.wakker && !W.wakker.fase && s.W.huis.bed.distanceTo(dave.g.position) < 1.2; uit.jijVerschoven = +voor.distanceTo(s.loop.pos).toFixed(2); uit.jijInBed = !!W.inMeubel(s.loop.pos.x, s.loop.pos.z, s.loop.pos.y, 0.05);
    return uit; }, [soort, plek]);
  r = await wek("sla", "kop"); console.log("sla", JSON.stringify(r));
  moet(r.wie === "dave" && r.slaaptEerst, "als Bob: Dave ligt te slapen in de toren");
  moet(["schrik", "slaan", "val", "ligt", "op", "mopper", "terug"].every((f) => r.fases.includes(f)), `een klap tegen zijn kop: hij schrikt, slaat, valt, staat op, moppert, gaat terug (${r.fases.join(" → ")})`);
  moet(r.handOmhoog, "hij slaat wild om zich heen (de vuisten omhoog, boven zijn borst)");
  moet(r.lijfBovenVloer < 0.35 && !r.inBedOpVloer, "uit bed gevallen: hij ligt op de vloer naast het bed, niet erin");
  moet(r.terug && !r.jijInBed, "daarna ligt hij weer in bed; jij staat niet in het bed");
  r = await wek("schop", "bed"); console.log("schop", JSON.stringify(r));
  moet(r.fases.includes("schrik") && r.fases.includes("val") && r.terug, "een trap tegen het bed maakt hem ook wakker");

  }
  if (DEEL !== "foto") {
  // ---------- 2 + 3: door je ogen, overal ----------
  r = await p.evaluate(async () => { const s = window.__spel, h = window.__h, W = s.W, uit = {};
    s.start("vrij"); s.spel.geenBeeld = true; h.stap(3);
    window.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); h.stap(1);   // op het scherm tikken: de schermknoppen terug (de nep-controller zette op het startscherm de controllerstand aan)
    const wg = document.querySelector("#weergave"), knop = (w) => wg.querySelector(`[data-w="${w}"]`), zicht = (e) => !!e && !e.hidden && getComputedStyle(e).display !== "none";
    uit.knoppenBuiten = zicht(wg) && zicht(knop("hoog")) && zicht(knop("zelf")) && !zicht(knop("vol")); uit.fpBuitenVoor = !!s.cam.fp;
    const r_ = (sel) => { const b = sel.getBoundingClientRect(); return [b.width, b.height]; }; uit.maat = r_(knop("zelf"));
    knop("zelf").click(); h.stap(2); const hoofd = s.peppie.m.object.getObjectByName("DEF-head");
    uit.fpBuiten = !!s.cam.fp && s.peppie.g.visible && hoofd.scale.x < 0.01 && knop("zelf").classList.contains("aan");
    // lopen door je ogen
    const p0 = s.loop.pos.clone(); s.invoer.y = 1; h.stap(20); s.invoer.y = 0; h.stap(1); uit.gelopen = +p0.distanceTo(s.loop.pos).toFixed(2); uit.fpNaLopen = !!s.cam.fp;
    // slaan: je vuist in beeld; schoppen: je voet in beeld
    const zie = (soort, botten) => { soort === "sla" ? W.vecht.sla() : W.vecht.schop(); let ja = false; for (let i = 0; i < 30 && (i < 2 || W.vecht.bezig); i++) { h.stap(1); if (W.vecht.deel > 0.3 && W.vecht.deel < 0.8 && botten.some((n) => h.inBeeld(s.peppie.m.plek(n)))) ja = true; } h.stap(12); return ja; };
    uit.vuistInBeeld = zie("sla", ["DEF-handL", "DEF-handR"]); uit.voetInBeeld = zie("schop", ["DEF-footL", "DEF-footR", "DEF-toeL", "DEF-toeR"]);
    // terug naar van achter
    knop("hoog").click(); h.stap(2); uit.achter = !s.cam.fp && hoofd.scale.x > 0.99 && s.camera.position.distanceTo(s.peppie.m.plek("DEF-head")) > 1.5;
    // binnen: de keuze geldt ook daar (van achter), en weer door je ogen
    h.toren(1.2, 0.9); h.stap(3); uit.binnenAchter = !s.cam.fp; knop("zelf").click(); h.stap(2); uit.binnenOgen = !!s.cam.fp;
    // met de controller (Share = weergave)
    const P = window.__pad, druk = (i) => { P.buttons[i].pressed = true; s.lus("test"); P.buttons[i].pressed = false; s.lus("test"); };
    druk(8); uit.padWissel = !s.cam.fp; druk(8); uit.padTerug = !!s.cam.fp;
    window.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); s.lus("test");
    // bewaard na herladen
    uit.bewaard = localStorage.getItem("peppie-ogen"); return uit; });
  console.log("ogen", JSON.stringify(r));
  moet(r.knoppenBuiten && !r.fpBuitenVoor && r.maat[0] >= 44 && r.maat[1] >= 44, "lopend: de weergaveknoppen (camera, oog, ≥ 44 px) staan in beeld; buiten eerst van achter");
  moet(r.fpBuiten, "buiten door je ogen: je hoofd weg, je lijf zichtbaar");
  moet(r.gelopen > 1 && r.fpNaLopen, "door je ogen lopen");
  moet(r.vuistInBeeld, "door je ogen: je vuist is in beeld als je slaat");
  moet(r.voetInBeeld, "door je ogen: je voet is in beeld als je schopt");
  moet(r.achter, "terug naar van achter: hoofd terug, camera achter je");
  moet(r.binnenAchter && r.binnenOgen, "binnen geldt je keuze ook (van achter, en weer door je ogen)");
  moet(r.padWissel && r.padTerug, "met de controller (Share) wisselen");
  moet(r.bewaard === "ogen", "je keuze wordt bewaard");

  }
  // ---------- beelden ----------
  if (FOTO) {
    if (!ALLEEN || ALLEEN.some((n) => /^(ogen-klap-liggend|dave-)/.test(n))) {   // (met ALLEEN zonder deze beelden: overslaan, scheelt honderden stappen)
    // door je ogen in de slaapkamer: een klap naar Dave
    await p.evaluate(() => { const s = window.__spel, h = window.__h, W = s.W, d = W.huis.bedDoos; s.start("vrij", { hier: true }); s.spel.geenBeeld = true; h.stap(2); document.querySelector('#weergave [data-w="zelf"]').click(); h.toren(d.c.x + d.half.x + 0.35, d.c.z - 0.5); h.kijkNaar(s.cocks.m.plek("DEF-spine003")); s.cam.pitch = 0.75; h.stap(2); W.vecht.sla(); for (let i = 0; i < 30 && W.vecht.deel < 0.5; i++) h.stap(1); });
    await beeld("ogen-klap-liggend", "vrij");
    await p.evaluate(() => { const s = window.__spel, h = window.__h; for (let i = 0; i < 40 && s.W.wakker.fase !== "slaan"; i++) h.stap(1); h.stap(14); s.cam.pitch = 0.6; h.stap(0); });
    await p.evaluate(() => { const s = window.__spel, T = s.W.domein.torenBinnen, k = T.groep, d = s.W.huis.bedDoos, V = (x, y, z) => new s.THREE.Vector3(x, y, z); s.spel.modus = "kijk"; s.camera.position.copy(k.localToWorld(V(d.c.x + 1.6, T.HV + 1.9, d.c.z + 1.4))); s.camera.lookAt(k.localToWorld(V(d.c.x, T.HV + 0.7, d.c.z - 0.2))); });
    await beeld("dave-slaat-liggend", "kijk");
    await p.evaluate(() => { const s = window.__spel, h = window.__h; s.spel.modus = "vrij"; for (let i = 0; i < 80 && s.W.wakker.fase !== "ligt"; i++) h.stap(1); h.stap(6); const T = s.W.domein.torenBinnen, k = T.groep, d = s.W.huis.bedDoos, V = (x, y, z) => new s.THREE.Vector3(x, y, z); s.spel.modus = "kijk"; s.camera.position.copy(k.localToWorld(V(d.c.x - 0.3, T.HV + 2.0, d.c.z + 1.6))); s.camera.lookAt(s.cocks.m.plek("DEF-spine001")); });
    await beeld("dave-vloer-liggend", "kijk");
    await p.evaluate(() => { const s = window.__spel, h = window.__h; s.spel.modus = "vrij"; for (let i = 0; i < 400 && s.W.wakker.fase; i++) h.stap(1); });
    }
    // binnen door je ogen: een trap tegen het bed (liggend), daarna staand een klap; buiten pas als laatste (dat beeld is het zwaarst om te tekenen)
    const wekOgen = (soort, plek) => p.evaluate(([soort, plek]) => { const s = window.__spel, h = window.__h, W = s.W, d = W.huis.bedDoos; s.spel.modus = "vrij"; for (let i = 0; i < 400 && W.wakker.fase; i++) h.stap(1);
      if (!s.cam.fp) document.querySelector('#weergave [data-w="zelf"]').click();
      if (plek === "voet") { h.toren(d.c.x + 0.1, d.c.z + d.half.z + 0.45); h.kijkNaar(W.huis.uit(d.c.x, d.c.y, d.c.z)); } else { h.toren(d.c.x + d.half.x + 0.35, d.c.z - 0.5); h.kijkNaar(s.cocks.m.plek("DEF-spine003")); }
      s.cam.pitch = soort === "sla" ? 0.75 : 0.32; h.stap(2); soort === "sla" ? W.vecht.sla() : W.vecht.schop();   /* schoppen: gewoon vooruit kijken (de camera kijkt zelf mee omlaag) */ for (let i = 0; i < 30 && W.vecht.deel < 0.5; i++) h.stap(1); }, [soort, plek]);
    await wekOgen("schop", "voet"); await beeld("ogen-trap-liggend", "vrij");
    await p.setViewportSize({ width: 390, height: 844 }); await wekOgen("sla", "kop"); await beeld("ogen-klap-staand", "vrij");
    await p.evaluate(() => { const s = window.__spel, h = window.__h, W = s.W, d = W.huis.bedDoos; for (let i = 0; i < 400 && W.wakker.fase; i++) h.stap(1); document.querySelector('#weergave [data-w="hoog"]').click(); h.toren(d.c.x + d.half.x + 0.45, d.c.z + 0.2); h.kijkNaar(s.cocks.m.plek("DEF-spine003")); h.stap(4); });
    await beeld("achter-slaapkamer-staand", "vrij");
    await p.evaluate(() => { const s = window.__spel, h = window.__h, W = s.W; s.start("vrij"); s.spel.geenBeeld = true; document.querySelector('#weergave [data-w="zelf"]').click(); s.cam.pitch = 0.32; h.stap(3); W.vecht.schop(); for (let i = 0; i < 30 && W.vecht.deel < 0.5; i++) h.stap(1); });
    await beeld("ogen-trap-buiten-staand", "vrij");
  }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
