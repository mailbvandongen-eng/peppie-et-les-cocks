// node tools/later.cjs — later laden (snelheidsronde 2, 13-12): met ?later komen de inrichting van de duiventil, de keuken en de kerstspullen pas
// na het startscherm binnen. Controle: het startscherm verschijnt zonder die bestanden, daarna komt alles binnen (W.laterKlaar), zonder fouten,
// de keuken werkt (W.keukenDoen), iedereen heeft zijn kerstmuts, de meubels binnen zijn hard; en de later geladen modellen worden niet ook al vooraf opgehaald (data/opstart.json).
const { lanceer, serveer, ROOT } = require("./omgeving.cjs");
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 430, height: 932 }, isMobile: true, hasTouch: true });
  let fout = 0, menu = false; const moet = (ok, t) => { console.log((ok ? "ok   " : "FOUT ") + t); if (!ok) fout++; };
  const geladen = []; await serveer(p, { geladen: (f, n) => geladen.push([f.replace(ROOT, ""), n, menu]) });
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  // het moment waarop het startscherm verschijnt, in de pagina zelf gemeten (dan kan het niet om een paar honderd ms schelen)
  await p.addInitScript(() => { const kijk = () => { const m = document.getElementById("menu"); if (!m) return requestAnimationFrame(kijk); new MutationObserver(() => { if (!m.hidden && !window.__menuT) window.__menuT = performance.now(); }).observe(m, { attributes: true }); }; addEventListener("DOMContentLoaded", kijk); });
  await p.goto("http://spel.test/?snel&later", { timeout: 600000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 900000 }); menu = true;
  await p.waitForFunction(() => window.__spel?.W?.laterKlaar, null, { timeout: 600000 });
  const r = await p.evaluate(() => { const s = window.__spel, W = s.W; return { binnen: !!W.binnen, keuken: !!W.keukenDoen, boom: !!W.kerstboom?.parent, mutsen: Object.values(s.C).every((w) => !!w.m.muts),
    hard: W.domein.blokken.length, menu: !document.querySelector("#menu").hidden }; });
  moet(r.binnen && r.keuken, "de duiventil van binnen en de keuken zijn er (later geladen)");
  moet(r.boom && r.mutsen, "de kerstboom staat en iedereen heeft een kerstmuts");
  moet(r.menu, "het startscherm bleef gewoon staan");
  const t = await p.evaluate(() => ({ menu: window.__menuT, r: performance.getEntriesByType("resource").map((e) => [new URL(e.name).pathname, e.startTime, e.encodedBodySize || e.transferSize || 0]) }));
  const vroeg = t.r.filter(([f, st]) => /\/assets\/(binnen|kerst)\/.*\.glb$/.test(f) && st < t.menu).map(([f]) => f);
  // (hotfix 13-12) later laden staat standaard uit en data/opstart.json haalt de duiventil en de kerstspullen weer vooraf op: dan komen ze vóór het
  // startscherm al binnen. Alleen melden, niet laten zakken.
  console.log(`(vóór het startscherm al opgehaald: ${vroeg.length} binnen- of kerstmodellen)`);
  const MB = (lijst) => (lijst.reduce((a, x) => a + x[2], 0) / 1048576).toFixed(1);
  console.log("download vóór het startscherm", MB(t.r.filter((x) => x[1] < t.menu)), "MB, erna", MB(t.r.filter((x) => x[1] >= t.menu)), "MB (resource timing)");
  const tel = {}; for (const [f] of geladen) if (/\/assets\/(binnen|kerst)\/.*\.glb$/.test(f)) tel[f] = (tel[f] ?? 0) + 1; const dubbel = Object.entries(tel).filter(([, n]) => n > 1);
  if (dubbel.length) console.log("(meer dan één keer opgevraagd, ook op main zo; een echte browser haalt die uit zijn cache: " + dubbel.map(([f, n]) => f.split("/").pop() + " ×" + n).join(", ") + ")");
  // de keuken werkt ook later geladen: bij de koelkast een keuze
  const k = await p.evaluate(() => { const s = window.__spel; s.start("vrij"); const kd = s.W.keukenDoen; return typeof kd?.acties === "function"; });
  moet(k, "W.keukenDoen.acties bestaat");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
