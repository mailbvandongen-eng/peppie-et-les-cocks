// node tools/update.cjs — (Bob, vaste werkwijze §6) versie, wijzigingen en bijwerken (src/bijwerken.js, src/wijzigingen.js, sw.js). Regressietest:
//   1. na een update verschijnt "Wat is er nieuw" één keer vanzelf (met "Niet meer tonen"); tik op het versienummer opent het ook
//   2. "Niet meer tonen" werkt
//   3. een nieuwe versie in versie.json: bolletje op de menuknop en bovenaan het startscherm "Nieuwe versie · bijwerken", maar niet terwijl
//      de chat open is; nooit vanzelf herladen
//   4. bijwerken: een wachtende nieuwe service worker wordt actief, de pagina laadt opnieuw, localStorage blijft staan
//   BEELD=1 node tools/update.cjs   alleen schermafbeeldingen (iPhone liggend en staand, donker en licht) in <tmp>/lot/update
// Een echte server op 127.0.0.1 (een service worker werkt niet met de nep-adressen van tools/omgeving.cjs). versie.json en sw.js kan de test
// tijdens het draaien vervangen (zoals een nieuwe versie die online komt).
const http = require("http"), fs = require("fs"), path = require("path");
const { mime, ROOT, lanceer, uitmap } = require("./omgeving.cjs");
const BEELD = !!(process.env.BEELD || process.env.MOOI);
let versieJson = null, swExtra = "", swGehaald = 0;
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname).replace(/^\/+/, ""); if (p === "" || p.endsWith("/")) p += "index.html";
  let body; try { body = fs.readFileSync(path.join(ROOT, p)); } catch { res.writeHead(404); return res.end(); }
  if (p === "versie.json" && versieJson) body = Buffer.from(JSON.stringify(versieJson));
  if (p === "sw.js") { swGehaald++; body = Buffer.concat([body, Buffer.from(swExtra)]); }
  res.writeHead(200, { "Content-Type": mime(p), "Content-Length": body.length, "Cache-Control": /^(index\.html|sw\.js|versie\.json)$/.test(p) ? "max-age=600" : "max-age=600" }); res.end(body);
});
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
const zichtbaar = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && getComputedStyle(e).display !== "none" && e.getClientRects().length > 0; }, sel);

(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r)); const poort = server.address().port, ADRES = `http://127.0.0.1:${poort}/?snel&kamer=test-update`;
  const b = await lanceer(); const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: BEELD ? 1.5 : 1 });
  // een speler die al eerder speelde (een vorige versie): de eerste keer in dit tabblad zijn bewaarde gegevens neerzetten
  await ctx.addInitScript((zonder) => { if (zonder) window.__zonderBeeld = true;
    if (!sessionStorage.getItem("__opgezet")) { sessionStorage.setItem("__opgezet", "1"); localStorage.setItem("peppie-speler", "bob"); localStorage.setItem("peppie-ogen", "achter");
      localStorage.setItem("peppie-test", "blijft"); localStorage.setItem("peppie-wijzigingen-gezien", "een oudere versie"); } }, !BEELD);
  const p = await ctx.newPage(); let ladingen = 0;
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fout++; }); p.on("load", () => ladingen++);
  const naarMenu = async () => { await p.waitForSelector("#menu:not([hidden])", { timeout: 1800000 }); await wacht(1500); };
  const t0 = Date.now(); await p.goto(ADRES, { timeout: 1800000, waitUntil: "domcontentloaded" }); await naarMenu(); console.log(`startscherm na ${Math.round((Date.now() - t0) / 1000)} s`);

  if (BEELD) {   // ---------- schermafbeeldingen ----------
    const UIT = uitmap("update"), foto = async (naam) => { await p.evaluate(() => { const s = window.__spel?.spel; if (!s) return; s.geenBeeld = false; s.teken?.(); s.geenBeeld = true; }).catch(() => {}); await wacht(400); await p.screenshot({ path: path.join(UIT, naam + ".png"), timeout: 900000 });   /* één beeld tekenen, dan stil: SwiftShader is traag */ console.log(path.join(UIT, naam + ".png")); };
    versieJson = { versie: "nieuw-test", datum: "7-12, 09:00" };
    await p.evaluate(() => window.__bijwerken.kijk());
    for (const [naam, vp] of [["liggend", { width: 844, height: 390 }], ["staand", { width: 390, height: 844 }]]) {
      await p.setViewportSize(vp);
      for (const kleur of ["dark", "light"]) { await p.emulateMedia({ colorScheme: kleur });
        await p.evaluate(() => window.__bijwerken.openWijzigingen({ vanzelf: true })); await foto(`wijzigingen-${naam}-${kleur}`);
        await p.evaluate(() => window.__bijwerken.sluitWijzigingen()); await foto(`menu-bijwerken-${naam}-${kleur}`); }
      await p.emulateMedia({ colorScheme: "dark" });
    }
    await p.evaluate(async () => { const s = window.__spel; document.querySelector("#menu").hidden = true; await s.start("vrij"); });
    for (const [naam, vp] of [["liggend", { width: 844, height: 390 }], ["staand", { width: 390, height: 844 }]]) { await p.setViewportSize(vp); await wacht(500); await foto(`spel-bolletje-${naam}`); }
    await b.close(); server.close(); process.exit(fout ? 1 : 0);
  }

  // ---------- 1. na een update: één keer vanzelf ----------
  moet(await zichtbaar(p, "#wijzigingen") && await zichtbaar(p, "#wzNooit"), "na een update: 'Wat is er nieuw' verschijnt vanzelf, met 'Niet meer tonen'");
  const id = await p.evaluate(() => window.__bijwerken.nieuwsteId());
  moet(await p.evaluate(() => localStorage.getItem("peppie-wijzigingen-gezien")) === id, "het nieuwste blok staat als gezien bewaard");
  moet(!(await zichtbaar(p, "#bijwerkKnop")), "geen bijwerkknop zolang versie.json gelijk is");
  await p.click("#wzOk"); moet(!(await zichtbaar(p, "#wijzigingen")), "Sluiten sluit het scherm");
  await p.click("#versie"); await wacht(900); /* (16-12) het scherm opent 600 ms na de tik (5 snelle tikken: gpu-proef) */ moet(await zichtbaar(p, "#wijzigingen") && !(await zichtbaar(p, "#wzNooit")), "tik op het versienummer opent het scherm (zonder 'Niet meer tonen')");
  const tekst = await p.$eval("#wijzigingen .lijst", (e) => e.textContent); moet(tekst.includes("Met stoel en al het water in") && tekst.includes("Kies je karakter"), "de lijst toont de versies");
  await p.keyboard.press("Escape"); moet(!(await zichtbaar(p, "#wijzigingen")), "Escape sluit het scherm");
  // de service worker heeft de pagina overgenomen (eerste start: clients.claim)
  const metSw = await p.evaluate(async () => { for (let i = 0; i < 60 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 500)); return !!navigator.serviceWorker.controller; });
  moet(metSw, "de service worker beheert de pagina");
  await p.reload({ timeout: 1800000, waitUntil: "domcontentloaded" }); await naarMenu(); await wacht(1500);
  moet(!(await zichtbaar(p, "#wijzigingen")), "na opnieuw openen: het scherm komt niet nog een keer");

  // ---------- 2. Niet meer tonen ----------
  const r2 = await p.evaluate(() => { const B = window.__bijwerken; localStorage.setItem("peppie-wijzigingen-gezien", "oud"); const eerst = B.naUpdate();
    document.querySelector("#wzNooit").click(); const nooit = localStorage.getItem("peppie-wijzigingen-nooit");
    localStorage.setItem("peppie-wijzigingen-gezien", "oud"); const daarna = B.naUpdate(); const open = !document.querySelector("#wijzigingen").hidden;
    localStorage.removeItem("peppie-wijzigingen-nooit"); return { eerst, nooit, daarna, open }; });
  moet(r2.eerst && r2.nooit === "1" && !r2.daarna && !r2.open, "'Niet meer tonen': bij de volgende update komt het scherm niet vanzelf");

  // ---------- 3. nieuwe versie online ----------
  await p.evaluate(async () => { const s = window.__spel; document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const ladingenVoor = ladingen;
  versieJson = { versie: "nieuw-test", datum: "7-12, 09:00" };
  swExtra = `\nself.addEventListener("message", (e) => { if (e.data === "welke") e.source.postMessage("v2"); });\n`;   // (16-12) een echte uitrol: nieuwe sw.js en versie.json tegelijk (het spel haalt de sw.js al op zodra het de nieuwe versie ziet)
  const r3 = await p.evaluate(async () => { const B = window.__bijwerken, chat = document.querySelector("#chatInvoer"); chat.hidden = false; chat.querySelector("input").focus();
    await B.kijk(); await new Promise((r) => setTimeout(r, 4500)); const tijdensChat = { gevonden: !!B.staat().nieuweVersie, bolletje: document.querySelector("#stop").classList.contains("nieuw"), knop: !!document.querySelector("#bijwerkKnop") };
    chat.hidden = true; chat.querySelector("input").blur(); await new Promise((r) => setTimeout(r, 3000));
    return { tijdensChat, bolletje: document.querySelector("#stop").classList.contains("nieuw"), knop: !!document.querySelector("#bijwerkKnop") }; });
  console.log(JSON.stringify(r3));
  moet(r3.tijdensChat.gevonden && !r3.tijdensChat.bolletje && !r3.tijdensChat.knop, "nieuwe versie gevonden, maar geen bolletje of menuregel zolang de chat open is");
  moet(r3.bolletje && r3.knop, "chat dicht: oranje bolletje op de menuknop en de menuregel");
  const dot = await p.$eval("#stop", (e) => { const a = getComputedStyle(e, "::after"); return { bg: a.backgroundColor, w: a.width }; }); moet(dot.bg === "rgb(249, 115, 22)" && dot.w === "12px", `het bolletje is oranje (${dot.bg}, ${dot.w})`);
  await p.evaluate(() => { document.dispatchEvent(new Event("visibilitychange")); }); await wacht(5000);
  moet(ladingen === ladingenVoor && (await p.evaluate(() => window.__spel.spel.modus)) === "vrij", "nooit vanzelf herladen: het spel loopt gewoon door");
  await p.click("#stop"); await wacht(800);
  const r3b = await p.evaluate(() => { const k = document.querySelector("#bijwerkKnop"), m = document.querySelector("#menu"); const r = k.getBoundingClientRect();
    return { eerste: m.firstElementChild === k, tekst: k.textContent, h: r.height, zicht: !m.hidden && r.width > 0 }; });
  moet(r3b.eerste && r3b.zicht && r3b.tekst === "Nieuwe versie · bijwerken" && r3b.h >= 44, `bovenaan het startscherm: "${r3b.tekst}" (${Math.round(r3b.h)} px hoog)`);

  // ---------- 4. bijwerken ----------
  const voor = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
  const swVoor = swGehaald;
  versieJson = null;   // na het herladen is de pagina zelf de nieuwste
  const ladingenVoor4 = ladingen;
  await p.click("#bijwerkKnop");
  for (let i = 0; i < 120 && ladingen === ladingenVoor4; i++) await wacht(500);
  moet(ladingen > ladingenVoor4, "na de tik: de pagina laadt opnieuw");
  await naarMenu(); await wacht(1500);
  const r4 = await p.evaluate(async () => { const sw = navigator.serviceWorker; const antw = await new Promise((r) => { const t = setTimeout(() => r(null), 3000);
      sw.addEventListener("message", (e) => { clearTimeout(t); r(e.data); }, { once: true }); sw.controller?.postMessage("welke"); });
    return { antw, url: location.href, ls: Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])), knop: !!document.querySelector("#bijwerkKnop"), wz: !!document.querySelector("#wijzigingen") && !document.querySelector("#wijzigingen").hidden }; });
  console.log(JSON.stringify({ antw: r4.antw, url: r4.url, swGehaald: swGehaald - swVoor }));
  moet(r4.antw === "v2", "de nieuwe service worker is actief (geen wachten tot de app dicht is geweest)");
  moet(!/bijgewerkt/.test(r4.url) && /kamer=test-update/.test(r4.url), "het adres is weer netjes (zonder ?bijgewerkt, de rest blijft)");
  const kwijt = Object.keys(voor).filter((k) => !(k in r4.ls)), anders = ["peppie-speler", "peppie-ogen", "peppie-test", "peppie-wijzigingen-gezien"].filter((k) => voor[k] !== r4.ls[k]);
  moet(!kwijt.length && !anders.length, `bijwerken wist niets van de speler (${Object.keys(voor).length} bewaarde gegevens${kwijt.length ? ", kwijt: " + kwijt : ""}${anders.length ? ", anders: " + anders : ""})`);
  moet(!r4.knop && !r4.wz, `na het bijwerken: geen bijwerkknop en geen wijzigingen-scherm meer (knop ${r4.knop}, scherm ${r4.wz})`);

  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); server.close(); process.exit(fout ? 1 : 0);
})().catch(async (e) => { console.log("FOUT", e.message); process.exit(1); });
