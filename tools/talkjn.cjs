// node tools/talkjn.cjs — (Bob 5-12) Jan en Nicole bij de steigertalk (src/rookwijn.js):
//  - Jan alleen (met Paul en Dave): hij vraagt binnen een paar seconden een sigaret aan Paul of Dave, rookt hem op en vraagt daarna een nieuwe;
//  - Jan drinkt rode wijn uit de fles; is die leeg, dan valt hij van zijn stoel, krabbelt op, pakt een nieuwe fles en zit weer;
//  - boeren en scheten klinken met regelmaat, en zijn stil zolang de chat open staat;
//  - Jan en Nicole samen: geen sigaretten; Nicole drinkt witte wijn uit een glas; Nicole alleen vraagt wel;
//  - speel je Jan of Nicole zelf, dan kun je naar de steigertalk (de knop 🍺) en zit je erbij, zonder hengel.
// De getallen worden voor de test kort gezet (anders duurt een sigaret anderhalve minuut). Lang: start op de achtergrond.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 800, height: 450 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message, e.stack?.split("\n").slice(0, 3).join(" | ")); fout++; }); p.on("console", (m) => { if (m.text().startsWith("[stap]")) console.log(m.text()); });
  await p.goto("http://spel.test/?snel&kamer=test-talkjn", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, W = s.W, g = s.geluid, out = {}; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); g.start?.();
    for (let i = 0; i < 360 && !(g.buf["talk/boer-1"] && g.buf["talk/scheet-6"] && g.buf["talk/aansteker"]); i++) await new Promise((r) => setTimeout(r, 500));
    out.geluiden = ["boer-1", "boer-2", "boer-3", "boer-4", "boer-5", "boer-6", "scheet-1", "scheet-2", "scheet-3", "scheet-4", "scheet-5", "scheet-6", "aansteker"].filter((n) => g.buf["talk/" + n]).length;
    console.log("[stap] geluiden geladen", out.geluiden);
    s.spel.geenBeeld = true; s.spel.vasteDt = 0.2;   /* op deze server kost één stap van de steigertalk ± 5 s: grotere stappen */ const T = W.gedrag.steigertalk;
    Object.assign(T, { sigaret_eerste_s: [1, 1.5], sigaret_s: [6, 7], trek_s: [1.5, 2], sigaret_pauze_s: [1, 2], jan_slok_s: [0.8, 1.2], jan_fles_slokken: [3, 3], jan_val_na_leeg_s: [0.5, 1], jan_grond_s: [1, 1.2], boer_s: [3, 4], scheet_s: [4, 5], pauze_s: [0.5, 1] });
    const naam = (w) => w?.m?.naam, wie = () => W.talk.wie.map(naam).join(",");
    // ---------- Jan alleen ----------
    W.talk.erbijTest = { jan: true, nicole: false }; await s.start("talk"); const jan = W.talk.wie.find((w) => naam(w) === "jan"), rw = W.talk.rw;
    out.janWie = wie(); out.janDrank = jan?.eigen?.userData?.pad; const inBeeld = (d) => !!d && d.visible && !!d.parent; out.janFlesZicht = inBeeld(jan?.eigen); out.roker = naam(rw.roker); out.janOpTalk = !!jan?.opTalk;
    const fases = new Set(), val = new Set(), gevers = new Set(); let rookte = 0, sigOpLip = false, sigInHand = 0, vallen = 0, wasVal = false, zitNa = null, maxSlok = 0; const t0 = rw.gespeeld.length;
    for (let i = 0; i < 450; i++) { s.lus("test"); const st = rw.toestand(jan); if (st.rook) { fases.add(st.rook.fase); if (st.rook.gever) gevers.add(st.rook.gever); rookte = st.rook.rookte; if (st.rook.sigaret && st.rook.fase === "rook") sigInHand++; }
      if (st.val) { val.add(st.val); wasVal = true; } else if (wasVal) { wasVal = false; vallen++; zitNa = { zit: !!jan.zit, pad: jan.eigen?.userData?.pad, zicht: !!jan.eigen?.visible, leeg: st.leeg }; }
      if (i % 25 === 0) console.log("[stap] jan alleen", i, JSON.stringify(st)); if (rookte >= 2 && vallen >= 1) break; }
    out.fases = [...fases]; out.gevers = [...gevers]; out.rookte = rookte; out.sigInHand = sigInHand; out.val = [...val]; out.vallen = vallen; out.zitNa = zitNa; out.lege = rw.toestand(jan).lege;
    out.geluidJan = rw.gespeeld.slice(t0).map((x) => x.soort + ":" + x.wie);
    // typen: stil, en niets nieuws
    const chat = document.querySelector("#chatInvoer"); rw.nu("boer"); const voor = rw.gespeeld.length, stopVoor = rw.gestopt; chat.hidden = false; T.boer_s = [1, 1.5]; T.scheet_s = [1.5, 2];
    for (let i = 0; i < 20; i++) s.lus("test"); out.typen = { nieuw: rw.gespeeld.length - voor, gestopt: rw.gestopt - stopVoor, spelend: rw.spelend };
    chat.hidden = true; for (let i = 0; i < 20; i++) s.lus("test"); out.naTypen = rw.gespeeld.length - voor;
    // opstaan: (Bob 6-12) de rest blijft zitten tot je ver weg loopt; dan gaat Jan weer zijn eigen gang
    s.invoer.opstaanTik = true; s.lus("test"); out.blijft = !!jan.opTalk && W.talk.aan;
    { const ver = W.talk.midden.clone().addScaledVector(W.talk.waterKant, -32); ver.y = W.vloer(ver.x, ver.z); s.loop.pos.copy(ver); s.peppie.g.position.copy(ver); s.lus("test"); s.lus("test"); }
    out.naStop = { opTalk: !!jan.opTalk, zit: !!jan.zit, zicht: jan.g.visible, valt: !!jan.valt };
    // ---------- Jan en Nicole samen ----------
    await s.start("vrij"); W.talk.erbijTest = { jan: true, nicole: true }; await s.start("talk"); const nic = W.talk.wie.find((w) => naam(w) === "nicole"), jan2 = W.talk.wie.find((w) => naam(w) === "jan");
    out.samenWie = wie(); out.samenRoker = naam(rw.roker) ?? null; out.nicDrank = nic?.eigen?.userData?.pad; out.samenZicht = [nic?.eigen, jan2?.eigen].every((d) => !!d && d.visible && !!d.parent); out.janDrank2 = jan2?.eigen?.userData?.pad;
    let samenRook = 0; for (let i = 0; i < 50; i++) { s.lus("test"); if (rw.toestand(jan2).rook || rw.toestand(nic).rook || rw.sigaret(jan2) || rw.sigaret(nic)) samenRook++; } out.samenRook = samenRook;
    out.zesStoelen = W.talk.wie.filter((w) => w.zit || w.valt).length;
    s.invoer.opstaanTik = true; s.lus("test");
    // ---------- Nicole alleen ----------
    await s.start("vrij"); W.talk.erbijTest = { jan: false, nicole: true }; await s.start("talk"); const nic2 = W.talk.wie.find((w) => naam(w) === "nicole");
    out.nicWie = wie(); out.nicRoker = naam(rw.roker); let nicRook = false; for (let i = 0; i < 150 && !nicRook; i++) { s.lus("test"); nicRook = rw.toestand(nic2).rook?.fase === "rook"; } out.nicRookt = nicRook;
    s.invoer.opstaanTik = true; s.lus("test");
    // ---------- zelf Jan spelen ----------
    s.kiesSpeler("jan"); await s.start("vrij"); s.lus("test"); out.knopJan = !document.querySelector("#talk").hidden;
    document.querySelector("#talk").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); for (let i = 0; i < 5; i++) s.lus("test");
    out.zelfJan = { modus: s.spel.modus, wie: wie(), zit: !!W.talk.wie.find((w) => naam(w) === "jan")?.zit, hengelBijJan: false };
    s.invoer.opstaanTik = true; s.lus("test"); s.kiesSpeler("nicole"); await s.start("vrij"); s.lus("test"); out.knopNicole = !document.querySelector("#talk").hidden;
    s.kiesSpeler("bob"); await s.start("vrij"); s.lus("test"); out.knopBob = !document.querySelector("#talk").hidden;
    return out; });
  console.log(JSON.stringify(r));
  moet(r.geluiden === 13, "de 6 boeren, 6 scheten en de aansteker laden");
  moet(r.janWie.includes("jan") && !r.janWie.includes("nicole") && r.janOpTalk, "Jan komt als bewoner bij de steigertalk zitten (" + r.janWie + ")");
  moet(r.janDrank === "drank/wijnfles-rood.glb" && r.janFlesZicht, "Jan drinkt rode wijn uit de fles (en de fles is te zien)");
  moet(r.roker === "jan" && ["vraag", "pak", "gooi", "neem", "terug", "steek", "rook", "uit"].every((f) => r.fases.includes(f)), "Jan alleen: vraagt, krijgt het pakje, neemt een sigaret, steekt op, rookt en schiet hem weg (" + r.fases + ")");
  moet(r.gevers.length >= 1 && r.gevers.every((x) => x === "paul" || x === "dave"), "de sigaret komt van Paul of Dave (" + r.gevers + ")");
  moet(r.rookte >= 2, "is hij op, dan vraagt hij een nieuwe (" + r.rookte + " gerookt)");
  moet(r.sigInHand > 20, "de sigaret zit tijdens het roken in zijn hand");
  moet(r.vallen >= 1 && ["wankel", "glijd", "grond", "op", "pak", "zit"].every((f) => r.val.includes(f)), "fles leeg: Jan valt van zijn stoel, krabbelt op, pakt een nieuwe fles en gaat zitten (" + r.val + ")");
  moet(r.zitNa?.zit && r.zitNa.pad === "drank/wijnfles-rood.glb" && r.zitNa.zicht && !r.zitNa.leeg, "daarna zit hij weer, met een volle fles rode wijn in zijn hand");
  moet(r.lege >= 1, "de lege fles ligt op de steiger");
  moet(r.geluidJan.length >= 8 && r.geluidJan.some((x) => x.startsWith("boer")) && r.geluidJan.some((x) => x.startsWith("scheet")), "boeren en scheten klinken met regelmaat (" + r.geluidJan.length + ")");
  moet(r.typen.nieuw === 0 && r.typen.gestopt >= 1 && r.typen.spelend === 0, "de chat open: meteen stil en niets nieuws");
  moet(r.naTypen >= 1, "de chat weer dicht: ze gaan verder");
  moet(r.blijft, "jij staat op: Jan blijft zitten (de steigertalk gaat door)");
  moet(!r.naStop.opTalk && !r.naStop.zit && r.naStop.zicht && !r.naStop.valt, "ver weg gelopen: de steigertalk houdt op en Jan gaat weer zijn eigen gang");
  moet(r.samenWie.includes("jan") && r.samenWie.includes("nicole") && r.zesStoelen === 6, "Jan en Nicole samen: zes op een rij");
  moet(r.samenRoker === null && r.samenRook === 0, "Jan en Nicole samen: geen sigaretten");
  moet(r.nicDrank === "drank/wijnglas-wit.glb" && r.janDrank2 === "drank/wijnfles-rood.glb" && r.samenZicht, "Nicole witte wijn uit een glas, Jan rode wijn (allebei te zien)");
  moet(r.nicRoker === "nicole" && r.nicRookt, "Nicole alleen: zij vraagt wel een sigaret en rookt");
  moet(r.knopJan && r.knopNicole && r.knopBob, "de knop 🍺 voor Jan, Nicole en Bob");
  moet(r.zelfJan.modus === "talk" && r.zelfJan.wie.includes("jan") && r.zelfJan.zit, "speel je Jan, dan zit je zelf bij de steigertalk");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
