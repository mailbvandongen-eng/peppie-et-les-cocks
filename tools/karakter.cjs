// node tools/karakter.cjs — (Bob 5-12) Kies karakter, Jan en Nicole speelbaar. Echte routes in de browser (zonder beeld; BEELD=1 voor plaatjes):
//  1. startscherm: het gekozen karakter groot, "Kies karakter" opent het paneel met alle karakters (plaatjes geladen), tik = kiezen + dicht
//  2. Jan: geen tweede Jan in de wereld, geen vis-/bootknoppen, stapt op de zitmaaier, rijdt en maait (het gras wordt aantoonbaar korter),
//     het gras groeit weer aan, uitstappen
//  3. Nicole: geen tweede Nicole, ruimt een hoopje op, schopt een kip, springt in het zwembad (zwemmen)
//  4. herladen bewaart de keuze; een oude of onbekende waarde wordt Paul
//  5. controller: kruis + A opent het paneel en kiest, B sluit, A start
//  6. terug naar Paul: alles zoals het was (twee maten buiten, Jan en Nicole weer bewoners)
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const LOT = uitmap("karakter");
let fout = 0; const moet = (ok, wat, extra = "") => { console.log((ok ? "ok   " : "FOUT ") + wat + (extra ? "  " + extra : "")); if (!ok) fout++; };
const ADRES = "http://spel.test/?snel&kamer=test-karakter";
(async () => { const b = await lanceer(); const ctx = await b.newContext({ viewport: { width: 844, height: 390 } }); const p = await ctx.newPage(); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT (pagina)", e.message); fout++; });
  await p.addInitScript(() => { const knoppen = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__pad = { id: "nep (STANDARD GAMEPAD)", index: 0, connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons: knoppen, timestamp: 0 };
    navigator.getGamepads = () => (window.__padAan ? [window.__pad, null, null, null] : [null, null, null, null]); });
  await p.goto(ADRES, { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const zichtbaar = (sel) => p.evaluate((sel) => { const e = document.querySelector(sel); return !!e && !e.hidden && getComputedStyle(e).display !== "none"; }, sel);

  // ---------- 1. startscherm ----------
  await p.evaluate(() => window.__spel.kiesSpeler("paul"));
  let r = await p.evaluate(async () => { const out = {}; out.naam = document.querySelector("#gekozenNaam").textContent; out.img = document.querySelector("#gekozenImg").getAttribute("src");
    out.paneelDicht = document.querySelector("#karakterPaneel").hidden; document.querySelector("#kiesKarakter").click(); out.paneelOpen = !document.querySelector("#karakterPaneel").hidden;
    const knoppen = [...document.querySelectorAll("#spelers button")]; out.namen = knoppen.map((k) => k.dataset.speler);
    await Promise.all(knoppen.map((k) => { const i = k.querySelector("img"); return i.complete ? 0 : new Promise((ok) => { i.onload = i.onerror = ok; }); }));
    out.plaatjes = knoppen.map((k) => k.querySelector("img").naturalWidth); out.klein = Math.min(...knoppen.map((k) => Math.min(k.getBoundingClientRect().width, k.getBoundingClientRect().height)));
    out.dicht44 = document.querySelector("#karakterDicht").getBoundingClientRect().width;
    return out; });
  moet(r.naam === "Paul" && /assets\/karakter\/paul\.png/.test(r.img), "startscherm: het gekozen karakter (Paul) groot met zijn 3D-plaatje", r.img);
  moet(r.paneelDicht && r.paneelOpen, "Kies karakter opent het paneel");
  moet(JSON.stringify(r.namen) === JSON.stringify(["paul", "dave", "bob", "wim", "jan", "nicole"]), "zes karakters in het paneel", r.namen.join(","));
  moet(r.plaatjes.every((w) => w > 100), "alle karakterplaatjes geladen", r.plaatjes.join(","));
  moet(r.klein >= 44 && r.dicht44 >= 44, "knoppen minstens 44 px", `${r.klein.toFixed(0)} / ${r.dicht44.toFixed(0)}`);
  if (process.env.BEELD || process.env.MOOI) await p.screenshot({ path: `${LOT}/paneel-liggend.png` });
  r = await p.evaluate(() => { document.querySelector('#spelers [data-speler="jan"]').click(); return { dicht: document.querySelector("#karakterPaneel").hidden, naam: document.querySelector("#gekozenNaam").textContent, opgeslagen: localStorage.getItem("peppie-speler") }; });
  moet(r.dicht && r.naam === "Jan" && r.opgeslagen === "jan", "tik op Jan: gekozen, paneel dicht, onthouden", JSON.stringify(r));
  r = await p.evaluate(() => { document.querySelector("#kiesKarakter").click(); document.querySelector("#karakterPaneel").dispatchEvent(new MouseEvent("click", { bubbles: true })); return document.querySelector("#karakterPaneel").hidden; });
  moet(r, "tik naast het paneel sluit het");

  // ---------- 2. Jan ----------
  r = await p.evaluate(async () => { const s = window.__spel, W = s.W, out = {}; s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; document.querySelector("#spelen").click(); s.lus("test"); const jan = W.bewonersLijst[0];
    out.modus = s.spel.modus; out.isJan = s.peppie === jan; out.bestuurd = !!jan.bestuurd; out.rest = s.rest.map((w) => w.m.naam); out.talk = !document.querySelector("#talk").hidden;
    // loopt hij niet vanzelf weg (de bewoner)? 60 stappen stilstaan
    const p0 = jan.g.position.clone(); for (let i = 0; i < 60; i++) s.lus("test"); out.stil = jan.g.position.distanceTo(p0);
    // op de steiger: geen "Vissen"
    const st = W.domein.steigers[1], q = W.domein.wereld(st.x, 0, st.z0 + 1.5); s.loop.pos.set(q.x, W.vloer(q.x, q.z), q.z); for (let i = 0; i < 5; i++) s.lus("test");
    out.opSteiger = W.opSteiger(s.loop.pos.x, s.loop.pos.z) !== null; out.knoppenSteiger = [document.querySelector("#knopA").dataset.t, document.querySelector("#knopB").dataset.t].filter((t, i) => !document.querySelector(i ? "#knopB" : "#knopA").hidden);
    // bij de groene boot: niet instappen
    const gb = W.groen.boot.position; s.loop.pos.set(gb.x, 0, gb.z); for (let i = 0; i < 3; i++) s.lus("test"); out.groen = s.knoppen.instap;
    // naar de maaier
    const m = W.maaier.g.position; s.loop.pos.set(m.x + 1.2, W.vloer(m.x + 1.2, m.z), m.z); for (let i = 0; i < 3; i++) s.lus("test"); out.instap = s.knoppen.instap;
    s.invoer.Atik = true; s.lus("test"); out.modusMaai = s.spel.modus;
    out.kort0 = W.maaier.kort(); const start = m.clone();
    // rijden: vol gas, licht sturen, 12 s
    s.invoer.y = 1; s.invoer.x = 0.25; const spoor = []; for (let i = 0; i < 240; i++) { s.lus("test"); if (i % 20 === 19) spoor.push(W.maaier.g.position.clone()); }
    s.invoer.y = 0; s.invoer.x = 0; for (let i = 0; i < 30; i++) s.lus("test");
    out.gereden = W.maaier.g.position.distanceTo(start); out.kort1 = W.maaier.kort(); out.spoorLengte = spoor.map((q) => W.maaier.lengte(q.x, q.z)).filter((l) => l != null).map((l) => +l.toFixed(2));
    out.janOpStoel = s.peppie.g.position.distanceTo(W.maaier.g.position) < 1.2 && s.peppie.g.position.y > W.maaier.g.position.y + 0.1;
    // aangroeien: 3 minuten later
    const g0 = out.spoorLengte.length ? spoor.find((q) => W.maaier.lengte(q.x, q.z) != null) : null; if (g0) { for (let i = 0; i < 90; i++) W.maaier.altijd(2.01, s.loop.pos); out.later = +W.maaier.lengte(g0.x, g0.z).toFixed(2); }
    s.invoer.Btik = true; s.lus("test"); for (let i = 0; i < 3; i++) s.lus("test"); out.uit = s.spel.modus;
    return out; });
  console.log(JSON.stringify(r));
  moet(r.modus === "vrij" && r.isJan && r.bestuurd, "Jan spelen: jij bent de figuur van Jan");
  moet(r.stil < 0.05, "geen tweede Jan: de bewoner loopt niet vanzelf weg", r.stil.toFixed(3));
  moet(r.rest.length === 3 && !r.rest.includes("jan"), "drie Cocks buiten, Bob in de toren", r.rest.join(","));
  moet(!r.talk, "geen steigertalk-knop voor Jan");
  moet(r.opSteiger && !r.knoppenSteiger.includes("Vissen"), "op de steiger: geen Vissen", JSON.stringify(r.knoppenSteiger));
  moet(r.groen !== "groen", "bij de groene boot: niet instappen", String(r.groen));
  moet(r.instap === "maaier" && r.modusMaai === "maai", "Jan stapt op de zitmaaier");
  moet(r.gereden > 8, "hij rijdt", r.gereden.toFixed(1) + " m");
  moet(r.kort1 > r.kort0 + 0.002 && r.spoorLengte.length >= 5 && r.spoorLengte.every((l) => l < 0.2), "het gras waar hij reed is kort", `kort ${(r.kort0 * 100).toFixed(2)}% → ${(r.kort1 * 100).toFixed(2)}%, spoor ${r.spoorLengte.join(" ")}`);
  moet(r.janOpStoel, "Jan zit op de maaier");
  moet(r.later > 0.4, "het gras groeit weer aan", String(r.later));
  moet(r.uit === "vrij", "uitstappen");
  if (process.env.BEELD || process.env.MOOI) { await p.evaluate(async () => { const s = window.__spel, W = s.W, m = W.maaier.g.position; s.loop.pos.set(m.x + 1.2, 0, m.z); s.invoer.Atik = true; s.lus("test"); s.invoer.y = 0.6; for (let i = 0; i < 30; i++) s.lus("test"); s.invoer.y = 0; s.spel.geenBeeld = false; s.spel.tekenNu = true; s.lus("test"); s.spel.geenBeeld = true; });
    await p.waitForTimeout(500); await p.screenshot({ path: `${LOT}/jan-maaier.png`, timeout: 600000 }); await p.evaluate(() => { const s = window.__spel; s.invoer.Btik = true; s.lus("test"); }); }

  // ---------- 3. Nicole ----------
  await p.evaluate(() => { window.__spel.spel.geenBeeld = true; document.querySelector("#stop").click(); });
  r = await p.evaluate(async () => { const s = window.__spel, W = s.W, out = {}; s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; document.querySelector("#kiesKarakter").click(); document.querySelector('#spelers [data-speler="nicole"]').click(); document.querySelector("#spelen").click(); s.lus("test"); const nic = W.bewonersLijst[1], jan = W.bewonersLijst[0];
    out.isNicole = s.peppie === nic && nic.bestuurd && !jan.bestuurd;
    // een hoopje voor haar voeten
    const L = s.loop, f = { x: Math.sin(L.yaw), z: Math.cos(L.yaw) }; for (let i = 0; i < 2; i++) s.lus("test");
    const d = W.teckels.drolOp(L.pos.x + f.x * 0.7, L.pos.z + f.z * 0.7); for (let i = 0; i < 3; i++) s.lus("test");
    out.knopA = document.querySelector("#knopA").hidden ? null : document.querySelector("#knopA").dataset.t;
    s.invoer.Atik = true; s.lus("test"); out.hurkt = s.peppie.m.huidig; for (let i = 0; i < 60; i++) s.lus("test"); out.opgeruimd = !W.drollen.includes(d);
    // de bewoner Nicole loopt niet ook nog: niemand anders raapt het op, zij staat waar jij staat
    out.eenNicole = nic.g.position.distanceTo(L.pos) < 0.3;
    // schoppen: een kip voor haar
    const k = s.kippen.lijst[2], q = k.g.position; L.pos.set(q.x, q.y, q.z - 0.7); L.yaw = 0; s.invoer.schopTik = true; s.lus("test"); for (let i = 0; i < 12; i++) s.lus("test"); out.kipVliegt = !!k.vlucht || k.g.position.y > q.y + 0.2;
    out.vischKnoppen = [...document.querySelectorAll("#knopA,#knopB")].filter((e) => !e.hidden).map((e) => e.dataset.t); out.talk = !document.querySelector("#talk").hidden;
    // zwemmen: in het zwembad stappen
    const zb = W.domein.zwembad, c = W.domein.wereld(zb.x, 0, zb.z); L.pos.set(c.x, W.vloer(c.x, c.z), c.z); for (let i = 0; i < 4; i++) s.lus("test"); out.zwem = s.spel.modus;
    for (let i = 0; i < 20; i++) s.lus("test");
    return out; });
  console.log(JSON.stringify(r));
  moet(r.isNicole, "Nicole spelen: jij bent de figuur van Nicole (Jan weer bewoner)");
  moet(r.knopA === "Opruimen" && r.opgeruimd, "Nicole ruimt een hoopje op", `${r.knopA}, ${r.hurkt}`);
  moet(r.eenNicole, "geen tweede Nicole");
  moet(r.kipVliegt, "Nicole schopt een kip de lucht in");
  moet(!r.talk && !r.vischKnoppen.includes("Vissen") && !r.vischKnoppen.includes("Sla aan!"), "geen vis-knoppen voor Nicole", JSON.stringify(r.vischKnoppen));
  moet(r.zwem === "zwem", "Nicole zwemt in het zwembad", r.zwem);
  if (process.env.BEELD || process.env.MOOI) { await p.evaluate(() => { const s = window.__spel; s.spel.geenBeeld = false; s.spel.tekenNu = true; s.lus("test"); s.spel.geenBeeld = true; }); await p.waitForTimeout(500); await p.screenshot({ path: `${LOT}/nicole-zwemt.png`, timeout: 600000 }); }

  // ---------- 4. herladen ----------
  await p.reload({ timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  r = await p.evaluate(() => ({ naam: document.querySelector("#gekozenNaam").textContent, speler: window.__spel.spelerNaam }));
  moet(r.naam === "Nicole" && r.speler === "nicole", "herladen: Nicole is nog gekozen", JSON.stringify(r));
  await p.evaluate(() => localStorage.setItem("peppie-speler", "piet")); await p.reload({ timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  r = await p.evaluate(() => ({ naam: document.querySelector("#gekozenNaam").textContent, speler: window.__spel.spelerNaam }));
  moet(r.speler === "paul" && r.naam === "Paul", "een onbekende opgeslagen waarde wordt Paul", JSON.stringify(r));
  await p.evaluate(() => localStorage.setItem("peppie-speler", "wim")); await p.reload({ timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  r = await p.evaluate(() => window.__spel.spelerNaam); moet(r === "wim", "een oude waarde (wim) werkt nog", r);

  // ---------- 5. controller ----------
  r = await p.evaluate(async () => { const s = window.__spel, P = window.__pad, out = {}; window.__padAan = true; s.spel.geenBeeld = true; s.spel.vasteDt = 0.05;
    const druk = (i) => { P.buttons[i].pressed = true; s.lus("test"); P.buttons[i].pressed = false; s.lus("test"); };
    const focus = () => [...document.querySelectorAll("#menu .focus, #spelers .focus")].map((e) => e.id || e.dataset.speler);
    druk(12); out.f1 = focus(); druk(0); out.open = !document.querySelector("#karakterPaneel").hidden; out.f2 = focus();
    druk(15); out.f3 = focus(); druk(1); out.dichtB = document.querySelector("#karakterPaneel").hidden;
    druk(14); druk(0); druk(15); druk(15); druk(13); out.f4 = focus(); druk(0); out.gekozen = s.spelerNaam; out.dicht = document.querySelector("#karakterPaneel").hidden;
    druk(13); out.f5 = focus(); druk(0); out.modus = s.spel.modus;
    window.__padAan = false; return out; });
  console.log(JSON.stringify(r));
  moet(r.f1[0] === "kiesKarakter" && r.open && r.f2[0] === "wim", "controller: ↑ kiest Kies karakter, A opent het paneel (op het gekozen karakter)", JSON.stringify([r.f1, r.f2]));
  moet(r.f3[0] === "jan" && r.dichtB, "controller: → verplaatst de keuze, B sluit", JSON.stringify(r.f3));
  moet(r.dicht && r.gekozen !== "wim", "controller: A kiest een ander karakter en sluit het paneel", `${r.gekozen} (focus ${r.f4})`);
  moet(r.f5[0] === "spelen" && r.modus === "vrij", "controller: ↓ naar Spelen, A start", r.modus);

  // ---------- 6. terug naar Paul ----------
  await p.evaluate(() => { window.__spel.spel.geenBeeld = true; document.querySelector("#stop").click(); });
  r = await p.evaluate(() => { const s = window.__spel, W = s.W; s.kiesSpeler("paul"); return { rest: s.rest.map((w) => w.m.naam), bestuurd: W.bewonersLijst.map((w) => !!w.bestuurd), peppie: s.peppie.m.naam, boot: !!s.eigenBoot() }; });
  moet(r.peppie === "paul" && r.rest.length === 2 && !r.bestuurd.some(Boolean) && r.boot, "terug naar Paul: alles zoals het was", JSON.stringify(r));
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
