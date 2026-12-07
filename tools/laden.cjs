// Sneller laden (Bob 5-12): meten en bewaken hoe het spel opstart, zoals op een telefoon met 4G.
//
//   node tools/laden.cjs            meten + controleren (regressietest): drie starts na elkaar in dezelfde browser
//                                   1. eerste start (lege cache)  2. tweede start (HTTP-cache leeg, zoals iOS doet; de service worker blijft)
//                                   3. na een "update": index.html zegt dat één bestand (populier.glb) een nieuw kenmerk heeft
//   node tools/laden.cjs lijst      schrijft data/opstart.json: welke bestanden tot het startscherm nodig zijn, in volgorde (telefoon)
//   MAP=<map>                       een andere spelmap meten (bv. een checkout van main, om vóór/na te vergelijken)
//   MBIT=10 MS=60                   de lijn: 10 Mbit/s en 60 ms per verzoek (4G); MBIT=0 = onbeperkt
//
// Een echte server op 127.0.0.1 (een service worker werkt niet met de nep-adressen van tools/omgeving.cjs), met Cache-Control max-age=600 en
// ETag zoals GitHub Pages. De lijn wordt in de server zelf geknepen (de service worker valt buiten de netwerkemulatie van Chrome).
// Gemeten wordt aan de serverkant: wat er echt over de lijn gaat. De testbrowser tekent niet (window.__zonderBeeld): tekentijd zegt hier niets.
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { mime, ROOT } = require("./omgeving.cjs");
const MAP = path.resolve(process.env.MAP ?? ROOT), LIJST = process.argv[2] === "lijst";
const MBIT = Number(process.env.MBIT ?? 10), MS = Number(process.env.MS ?? 60), BPS = MBIT * 125000;

// ---------- de server ----------
let log = [], t0 = Date.now(), indexAanpassen = null, lijnVrij = Date.now();
const s = () => (Date.now() - t0) / 1000;
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname).replace(/^\/+/, ""); if (p === "" || p.endsWith("/")) p += "index.html";
  const f = path.join(MAP, p); let body;
  try { if (!fs.statSync(f).isFile()) throw 0; body = fs.readFileSync(f); } catch { log.push({ p, a: s(), e: s(), b: 0, st: 404 }); res.writeHead(404); return res.end(); }
  if (p === "index.html" && indexAanpassen) body = Buffer.from(indexAanpassen(body.toString()));
  const etag = '"' + crypto.createHash("sha1").update(body).digest("hex").slice(0, 16) + '"';
  const rij = { p, v: u.searchParams.get("v"), a: s(), b: 0, st: 200 }; log.push(rij);
  await wacht(MS);
  if (req.headers["if-none-match"] === etag) { rij.st = 304; res.writeHead(304, { ETag: etag, "Cache-Control": "max-age=600" }); return res.end(); }
  res.writeHead(200, { "Content-Type": mime(f), "Content-Length": body.length, ETag: etag, "Cache-Control": "max-age=600" });
  // de lijn: alle verbindingen samen BPS bytes per seconde, in stukjes van 16 kB
  for (let i = 0; i < body.length; i += 16384) { const stuk = body.subarray(i, i + 16384);
    if (BPS) { const nu = Date.now(), klaar = Math.max(nu, lijnVrij) + (stuk.length / BPS) * 1000; lijnVrij = klaar; if (klaar - nu > 1) await wacht(klaar - nu); }
    if (!res.write(stuk)) await new Promise((r) => res.once("drain", r)); rij.b += stuk.length; }
  res.end(); rij.e = s();
});

// al bekend van vóór dit werk (ook op main): een NaN in een model (three.js-melding) en de 404 van favicon.ico (staat apart in "404:")
const BEKEND = /computeBoundingBox\(\): Computed min\/max have NaN|status of 404/;
async function start(ctx, naam, poort) {
  log = []; t0 = Date.now(); const p = await ctx.newPage(), fouten = [];
  p.on("pageerror", (e) => fouten.push(e.message)); p.on("console", (m) => { if (m.type() === "error" && !BEKEND.test(m.text())) fouten.push(m.text().slice(0, 200)); });
  // DEBUG=1: elke 20 s wat de pagina doet (laadbalk, verzoeken die nog lopen)
  const open = new Map(); let hart = null;
  if (process.env.DEBUG) { p.on("request", (r) => open.set(r, s())); p.on("requestfinished", (r) => open.delete(r)); p.on("requestfailed", (r) => { console.log("  mislukt", r.url().slice(-60), r.failure()?.errorText); open.delete(r); });
    p.on("console", (m) => console.log("  console", m.type(), m.text().slice(0, 150)));
    hart = setInterval(async () => { const v = await p.evaluate(() => getComputedStyle(document.querySelector("#laden")).getPropertyValue("--v")).catch(() => "?");
      console.log(`  ${s().toFixed(0)} s: laadbalk ${v}, open ${open.size}: ${[...open].slice(0, 4).map(([r, t]) => r.url().replace(/^.*\/\/[^/]+\//, "").slice(0, 50) + "@" + t.toFixed(0)).join(" ")}`); }, 20000); }
  await p.goto(`http://127.0.0.1:${poort}/?snel&kamer=test-laden${LIJST ? "&geenvooraf&geensw" : ""}`, { timeout: 1800000, waitUntil: "domcontentloaded" });
  await p.waitForSelector("#menu:not([hidden])", { timeout: 1800000 }); const tMenu = s(); clearInterval(hart); const voorMenu = log.filter((r) => r.a <= tMenu);
  // rustig na het menu (de service worker bergt op): 4 s geen verzoek meer, en minstens 20 s (src/opstart.js laat na 5 s bewaren)
  for (let n = log.length, stil = 0, t = 0; stil < 4 || t < 20; t++) { await wacht(1000); if (log.length === n && log.every((r) => r.e || r.st === 304)) stil++; else { stil = 0; n = log.length; } }
  const r = { naam, tMenu, n: voorMenu.length, MB: voorMenu.reduce((a, x) => a + x.b, 0) / 1e6, netKlaar: Math.max(0, ...voorMenu.map((x) => x.e ?? x.a)),
    na: log.length - voorMenu.length, MBna: log.filter((x) => x.a > tMenu).reduce((a, x) => a + x.b, 0) / 1e6, log: [...log], fouten, p };
  if (naam[0] !== "1") for (const x of log.filter((x) => x.b > 100000)) console.log(`  ${(x.b / 1e6).toFixed(2)} MB ${x.p}`);
  const niet = log.filter((x) => x.st === 404).map((x) => x.p); if (niet.length) console.log(`  404: ${[...new Set(niet)].join(", ")}`);
  console.log(`${naam}: startscherm na ${tMenu.toFixed(1)} s · ${r.n} verzoeken, ${r.MB.toFixed(2)} MB over de lijn · netwerk klaar na ${r.netKlaar.toFixed(1)} s · daarna nog ${r.na} (${r.MBna.toFixed(2)} MB)${fouten.length ? " · FOUTEN: " + fouten.join(" | ") : ""}`);
  return r;
}

// Elke start een eigen browser op hetzelfde profiel (zoals de app dichtdoen en weer openen); daartussen de gewone cache weg (zoals iOS
// doet), de service worker en zijn cache blijven. Eén browser met meerdere pagina's na elkaar werd op deze server steeds trager.
const PROFIEL = path.join(require("./omgeving.cjs").uitmap("laden"), `profiel-${process.pid}`);   // SPEL_UIT of <tmp>/lot
const { playwright, CHROME, chromeArgs } = require("./omgeving.cjs");
async function browser() {
  const ctx = await playwright().chromium.launchPersistentContext(PROFIEL, { executablePath: CHROME, args: chromeArgs(), headless: true,
    viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" });
  await ctx.addInitScript(() => { window.__zonderBeeld = true; }); for (const p of ctx.pages()) await p.close(); return ctx; }
const gewoneCacheWeg = () => { for (const m of ["Default/Cache", "Default/Code Cache"]) fs.rmSync(path.join(PROFIEL, m), { recursive: true, force: true }); };

(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r)); const poort = server.address().port; fs.rmSync(PROFIEL, { recursive: true, force: true });
  let ctx = await browser();
  console.log(`map ${MAP}, lijn ${MBIT ? MBIT + " Mbit/s" : "onbeperkt"}, ${MS} ms per verzoek`);
  let fout = 0; const eis = (ok, tekst) => { console.log(`${ok ? "  ok " : "  FOUT"} ${tekst}`); if (!ok) fout++; };
  const klaar = async (code) => { await ctx.close().catch(() => {}); fs.rmSync(PROFIEL, { recursive: true, force: true }); server.close(); process.exit(code); };
  if (LIJST) {
    const r = await start(ctx, "lijst", poort); eis(await r.p.evaluate(() => matchMedia("(pointer: coarse)").matches), "telefoon (pointer: coarse)");
    const lijst = r.log.filter((x) => x.a <= r.tMenu && x.st === 200 && /^(assets|data|lib)\//.test(x.p) && !/\.m?js$/.test(x.p)).map((x) => x.p).filter((x, i, l) => l.indexOf(x) === i);
    fs.writeFileSync(path.join(MAP, "data/opstart.json"), JSON.stringify(lijst, null, 0).replace(/","/g, '",\n"') + "\n"); console.log(`data/opstart.json: ${lijst.length} bestanden`);
    return klaar(fout ? 1 : 0); }
  const opnieuw = async () => { await ctx.close(); gewoneCacheWeg(); ctx = await browser(); };
  const een = await start(ctx, "1. eerste start", poort);
  // de kenmerken in index.html kloppen met de bestanden
  const H = await een.p.evaluate(() => window.HASH ?? null);
  if (H) { const mis = Object.entries(H).filter(([f, k]) => crypto.createHash("sha1").update(fs.readFileSync(path.join(MAP, f))).digest("hex").slice(0, 8) !== k);
    eis(mis.length === 0, `kenmerk per bestand klopt (${Object.keys(H).length} bestanden${mis.length ? "; mis: " + mis.slice(0, 5).map((m) => m[0]).join(", ") : ""})`);
    const zonder = een.log.filter((x) => H[x.p] && x.v !== H[x.p]); eis(zonder.length === 0, `elk verzoek heeft het eigen kenmerk (${zonder.length} zonder: ${zonder.slice(0, 6).map((x) => x.p + "?v=" + x.v).join(", ")})`);
    const dubbel = een.log.filter((x, i, l) => x.st === 200 && l.findIndex((y) => y.p === x.p && y.v === x.v && y.st === 200) !== i);
    eis(dubbel.length === 0, `geen bestand twee keer gedownload (${dubbel.map((x) => x.p).slice(0, 8).join(", ")})`); }
  const sw = await een.p.evaluate(() => !!navigator.serviceWorker?.controller); console.log(`  service worker actief: ${sw}`);
  await opnieuw();
  const twee = await start(ctx, "2. tweede start", poort);
  if (H) { const kies = "assets/bomen/populier.glb"; indexAanpassen = (html) => html.replace(`"${kies}":"${H[kies]}"`, `"${kies}":"0000beef"`);
    await opnieuw();
    const drie = await start(ctx, "3. na een update van populier.glb", poort);
    const groot = drie.log.filter((x) => x.b > 20000 && x.p !== "index.html").map((x) => x.p);
    eis(drie.log.some((x) => x.p === kies && x.v === "0000beef" && x.b > 0), "na de update komt populier.glb opnieuw");
    eis(groot.every((p) => p === kies), `en verder niets groots (${groot.join(", ")})`);
    // Spelen werkt
    await drie.p.click("#spelen"); await wacht(3000); eis(await drie.p.evaluate(() => window.__spel?.spel?.modus === "vrij"), "Spelen werkt (modus vrij)");
    eis(twee.MB < 0.5, `tweede start haalt bijna niets (${twee.MB.toFixed(2)} MB)`); }
  eis([een, twee].every((r) => !r.fouten.length), "geen fouten op de pagina");
  console.log("GROOTSTE (eerste start)"); for (const x of [...een.log].sort((a, b) => b.b - a.b).slice(0, 12)) console.log(`  ${(x.b / 1e6).toFixed(2)} MB  ${x.a.toFixed(1)}-${(x.e ?? x.a).toFixed(1)} s  ${x.p}`);
  console.log("TIJDLIJN eerste start (per 5 s: verzoeken, MB)"); const bak = {}; for (const x of een.log) { const k = Math.floor(x.a / 5) * 5; (bak[k] ??= { n: 0, b: 0 }).n++; bak[k].b += x.b; }
  console.log("  " + Object.entries(bak).map(([k, v]) => `${k}s:${v.n}/${(v.b / 1e6).toFixed(1)}`).join("  "));
  console.log(fout ? `${fout} FOUT(EN)` : "KLAAR, alles goed");
  await klaar(fout ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
