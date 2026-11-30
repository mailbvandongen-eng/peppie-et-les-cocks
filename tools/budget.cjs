#!/usr/bin/env node
// node tools/budget.cjs [--basis] [--rapport map] [--stand telefoon|pc] [--url adres] [--echt] [--plekken]
// De budgettest (plan-snelheid.md, stap 1): laadt het spel in één onzichtbare Chrome, in de telefoonstand (aanraakscherm nagebootst, 430 × 932)
// en in de pc-stand (960 × 540: zelfde beeldverhouding als 1280 × 720, dus dezelfde getallen, minder geheugen), vrije modus. Zet de speler op een vast raster van plekken (tools/budget.json, "plekken"), kijkt in vier
// richtingen en meet na het opwarmen per plek de tekenopdrachten en driehoeken per beeld (renderer.info met autoReset uit, dus schaduw en
// spiegeling tellen mee; gemiddeld over 12 beelden, plus het zwaarste losse beeld, want het spel verdeelt werk over beelden). Eenmalig per stand: textuurgeheugen
// (schatting), JS-heap, download (MB) en de rekentijd per beeld zonder tekenen.
// Vergelijkt met het budget én met de opgeslagen basis in tools/budget.json. Eindcode 0 = alles binnen het budget en niets meer dan de marge
// slechter dan de basis; 1 = iets gaat erover (per plek staat erbij wat); 2 = de test zelf liep vast.
//   --basis          schrijf deze meting als nieuwe basis in tools/budget.json (de budgetcontrole draait gewoon mee)
//   --rapport map    schrijf rapport.md, heatmap.html en meting.json in die map
//   --stand s        alleen telefoon of alleen pc (standaard allebei)
//   --url adres      een draaiende server gebruiken (bv. http://127.0.0.1:8080/); anders SPEL_URL, anders de bestanden rechtstreeks
//   --echt           ook echt tekenen bij het rondlopen (veel trager; de getallen zijn dezelfde, zie onder)
//   --echt-ook       per plek en richting eerst leeg en dan echt tekenen, allebei in meting.json (om dat na te gaan)
//   --plekken        alleen de plekken en hun wereldcoördinaten tonen
//   --plek a,b       alleen deze plekken (namen uit budget.json, of een stuk ervan); voor een snelle controle, niet samen met --basis
//   --vergelijk f    een eerdere meting.json (uit --rapport) opnieuw langs het budget en de basis leggen, zonder browser
// Omgeving (zelfde als tools/test.cjs en de waakhond): PW_CORE (playwright-core), CHROMIUM of CHROME (de browser), SPEL_URL,
// GREEPBANK_RUSTIG=0 (niet op lage prioriteit), GREEPBANK_KERNEN (hoeveel kernen), BUDGET_LEEG_LAAT=1 (pas bij het meten leeg tekenen, ter controle).
//
// Snel: vanaf het laden worden de tekenaanroepen van WebGL zelf (drawElements, drawArrays, ...) leeg gemaakt. three.js telt opdrachten
// en driehoeken vóór die aanroep, en alles daarvoor (wat in beeld is, schaduw, spiegeling) draait gewoon; alleen het inkleuren van pixels
// door de software-videokaart valt weg (dat kost hier seconden per beeld). Met --echt kun je nagaan dat de getallen gelijk zijn.
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, ".."), BESTAND = path.join(__dirname, "budget.json");
const arg = process.argv.slice(2), heeft = (n) => arg.includes(n), waarde = (n) => { const i = arg.indexOf(n); return i >= 0 ? arg[i + 1] : null; };
if (heeft("--help") || heeft("-h")) { console.log(fs.readFileSync(__filename, "utf8").split("\n").filter((r) => r.startsWith("//")).map((r) => r.slice(3)).join("\n")); process.exit(0); }
const CONF = JSON.parse(fs.readFileSync(BESTAND, "utf8"));
if (waarde("--plek")) { const w = waarde("--plek").split(",").map((x) => x.trim().toLowerCase()); CONF.plekken = CONF.plekken.filter((p) => w.some((x) => p[0].toLowerCase().includes(x)));
  if (heeft("--basis")) { console.error("--basis met --plek: dan zou de basis maar een deel van de plekken hebben"); process.exit(2); } }
const STANDEN = (waarde("--stand") ?? "telefoon,pc").split(",").map((s) => s.trim()).filter((s) => s === "telefoon" || s === "pc");
const ECHT = heeft("--echt-ook") ? "beide" : heeft("--echt"), ALLEEN_PLEKKEN = heeft("--plekken");
const RAPPORT = waarde("--rapport") ? path.resolve(waarde("--rapport")) : null;

const pw = (() => { for (const p of [process.env.PW_CORE, process.env.PLAYWRIGHT_CORE, "playwright-core", "/root/tools/pw/node_modules/playwright-core", path.join(os.tmpdir(), "node_modules/playwright-core"), path.join(ROOT, "node_modules/playwright-core")].filter(Boolean)) { try { return require(p); } catch {} }
  console.error("playwright-core niet gevonden: zet PW_CORE op het pad van playwright-core"); process.exit(2); })();
const CHROME = process.env.CHROMIUM ?? process.env.CHROME ?? ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => fs.existsSync(p));
// SPEL_GPU=1: de echte videokaart (ANGLE/D3D11 op Windows, standaard ANGLE op Linux/Mac) in plaats van SwiftShader: veel sneller tekenen, zelfde tellingen.
// Niet voor het textuurgeheugen: de NVIDIA kent geen ETC2/ASTC, dus KTX2 wordt daar anders uitgepakt dan op een telefoon (gemeten 116 i.p.v. 68 MB). De budgettest tekent toch al leeg: daar wint SPEL_GPU niets.
const GL = process.env.SPEL_GPU === "1" ? ["--use-gl=angle", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : []), "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const rustig = require("./greepbank/rustig.cjs");
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".png": "image/png", ".mp3": "audio/mpeg", ".css": "text/css", ".ktx2": "image/ktx2", ".bin": "application/octet-stream", ".wasm": "application/wasm" };
const URL_ = waarde("--url") ?? process.env.SPEL_URL ?? null;
const ADRES = (() => { const u = new URL(URL_ ?? "http://spel.test/"); u.searchParams.set("kamer", "budget"); return u.href; })();   // een eigen ?vlag in --url blijft staan; nooit ?snel: dat zet de schaduw uit
const STAND = { telefoon: { viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }, pc: { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 } };
const RICHTING = [0, 90, 180, 270];   // kijkrichting (loop.yaw in graden)

// In de pagina, vóór het spel: vaste toeval (elke ronde dezelfde wereld), geen verbinding met de steigertalk (andere spelers tellen anders mee),
// en elke beeld-aanroep van het spel meten: opdrachten en driehoeken van precies dat ene beeld, en hoe lang de aanroep duurde.
const VOORAF = (leeg) => {
  // tekenaanroepen leeg (zie bovenaan) zolang B.leeg: vanaf het laden, zodat ook het opwarmen geen seconden per beeld kost
  const B = (window.__budget = { n: 0, beelden: [], meet: false, raf: window.requestAnimationFrame.bind(window), tekenMs: 0, leeg });
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue;
    for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements"]) { const f = C.prototype[k]; if (f) C.prototype[k] = function (...x) { if (!B.leeg) return f.apply(this, x); }; }
    const ext = C.prototype.getExtension; C.prototype.getExtension = function (n) { const e = ext.call(this, n);   // multiDraw (BatchedMesh) en instancing in WebGL 1
      if (e && !e.__budget && /multi_draw|instanced_arrays/i.test(n)) { for (const k in Object.getPrototypeOf(e)) if (/^(multiDraw|draw)/.test(k) && typeof e[k] === "function") { const f = e[k].bind(e); e[k] = (...x) => { if (!B.leeg) return f(...x); }; } e.__budget = true; }
      return e; }; }
  let z = 20261201; Math.random = () => { z = (z + 0x6d2b79f5) | 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.WebSocket = class { constructor() { throw new Error("budgettest: geen verbinding"); } };
  try { performance.setResourceTimingBufferSize(100000); } catch {}
  const raf = B.raf;
  window.requestAnimationFrame = (f) => raf((ts) => {
    if (f.__budget) return f(ts);
    const R = window.__spel?.renderer, i = R?.info.render, c0 = i?.calls ?? 0, t0 = i?.triangles ?? 0, a = performance.now();
    if (R && !R.__budget) { const render = R.render; let diep = 0; R.render = function (...x) { const b = performance.now(); diep++; try { return render.apply(this, x); } finally { if (--diep === 0) B.tekenMs += performance.now() - b; } }; R.__budget = true; }   // de spiegeling rendert binnen render: één keer tellen
    B.tekenMs = 0; f(ts); const ms = performance.now() - a; B.n++;
    if (B.meet && i) B.beelden.push({ opdrachten: i.calls - c0, driehoeken: i.triangles - t0, ms, rekenMs: ms - B.tekenMs });
  });
};

// In de pagina: de stand meten (na het starten van de vrije modus). Geeft de plekken met per richting het gemiddelde en de piek over `beelden` beelden.
const MEET = async ({ plekken, echt, alleenPlekken, richtingen, beelden }) => {
  const s = window.__spel, W = s.W, d = W.domein, R = s.renderer, B = window.__budget, THREE = s.THREE;
  const wacht = (n) => new Promise((ok) => { const doel = B.n + n; const kijk = () => (B.n >= doel ? ok() : B.raf(kijk)); kijk(); });
  let wortel = s.zon ?? s.camera; while (wortel.parent) wortel = wortel.parent;
  // plekken: [naam, lx, lz] in domein-assen, of [naam, "steiger", i] (midden van het grootste dekstuk van steiger i), of [naam, "start"]
  const waar = (p) => { const v = new THREE.Vector3();
    if (p[1] === "start") return W.tuin.clone();
    if (p[1] === "steiger") { const st = W.steigers[p[2]]; if (!st) return null; let best = null, opp = -1; for (const k of st.stukken) { const b = k.children[0].geometry.parameters; if (b.width * b.depth > opp) { opp = b.width * b.depth; best = k; } } best.updateWorldMatrix(true, false); return best.getWorldPosition(v); }
    return d.wereld(p[1], 0, p[2]); };
  const lijst = plekken.map((p) => { const w = waar(p); if (!w) return { naam: p[0], fout: "plek bestaat niet" }; const l = d.lokaal(w.clone());
    return { naam: p[0], x: +w.x.toFixed(2), z: +w.z.toFixed(2), lx: +l.x.toFixed(1), lz: +l.z.toFixed(1), inHuis: !!W.inHuis?.(w.x, w.z) }; });
  if (alleenPlekken) return { plekken: lijst, steigers: W.steigers.map((st, i) => `${i}: ${st.naam} x=${st.x}`), huis: d.lokaal(W.huis.pos.clone()).toArray().map((v) => +v.toFixed(1)) };

  const uit = { telefoonstand: matchMedia("(pointer: coarse)").matches, schaduw: R.shadowMap.enabled, pixelratio: R.getPixelRatio() };
  // download: alles wat tot nu toe binnenkwam (zonder cache: een verse browser)
  uit.downloadMB = +(performance.getEntriesByType("resource").reduce((a, r) => a + (r.encodedBodySize || r.transferSize || 0), 0) / 1048576).toFixed(2);
  // textuurgeheugen (schatting): alle unieke texturen aan materialen in de scène, plus achtergrond en omgeving. Gewone plaatjes uitgepakt
  // (b × h × 4, met mipmaps × 4/3); gecomprimeerde (KTX2) en datatexturen naar hun echte grootte.
  const tex = new Set(), pak = (t) => { if (t?.isTexture) tex.add(t); };
  pak(wortel.background); pak(wortel.environment);
  wortel.traverse((o) => { for (const m of [o.material].flat()) { if (!m) continue; for (const k in m) pak(m[k]); if (m.uniforms) for (const k in m.uniforms) pak(m.uniforms[k]?.value); } });
  let bytes = 0;
  for (const t of tex) { if (t.isRenderTargetTexture) continue;
    if (t.isCompressedTexture) { bytes += (t.mipmaps ?? []).reduce((a, m) => a + (m.data?.byteLength ?? 0), 0); continue; }
    const im = t.image, b = im?.width ?? im?.videoWidth ?? 0, h = im?.height ?? im?.videoHeight ?? 0, diep = t.isData3DTexture || t.isDataArrayTexture ? (im?.depth ?? 1) : 1;
    if (im?.data?.byteLength) { bytes += im.data.byteLength * (t.generateMipmaps ? 4 / 3 : 1); continue; }
    bytes += b * h * diep * 4 * (t.generateMipmaps !== false && t.minFilter !== THREE.LinearFilter && t.minFilter !== THREE.NearestFilter ? 4 / 3 : 1); }
  uit.textuurMB = Math.round(bytes / 1048576); uit.texturen = tex.size; uit.textuurGPU = R.info.memory.textures; uit.geometrieen = R.info.memory.geometries;
  let meshes = 0, werpers = 0; wortel.traverse((o) => { if (o.isMesh) { meshes++; if (o.castShadow) werpers++; } }); uit.meshes = meshes; uit.schaduwwerpers = werpers;
  // JS-heap, na opruimen
  if (window.gc) { window.gc(); await wacht(2); window.gc(); } uit.heapMB = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null;

  // rondlopen: per plek en richting twee beelden opwarmen, dan `beelden` (12) beelden meten: gemiddeld en piek. Het spel verdeelt werk over
  // beelden (telefoon: spiegeling om het andere beeld, schaduwkaart niet in hetzelfde beeld); 12 dekt een ritme van 2, 3, 4 en 6 beelden, dus
  // het maakt niet uit in welk beeld je begint. Elk beeld duurt hier langer dan 50 ms, dus het spel rekent elk beeld met dt = 0,05 s.
  const stil = (aan) => { B.leeg = aan; }; if (echt !== true) stil(true);
  R.info.autoReset = false;
  // rekentijd per beeld zonder tekenen: op de startplek 60 beelden lang de hele beeld-aanroep timen, min de tijd in renderer.render
  // (de render-aanroep leeg maken werkt niet: dan maakt headless Chrome bijna geen beelden meer)
  await wacht(5); B.beelden = []; B.meet = true; await wacht(60); B.meet = false;
  const ms = B.beelden.map((b) => b.rekenMs).sort((a, b) => a - b); uit.rekenBeelden = ms.length;
  uit.rekenMs = +(ms[ms.length >> 1] ?? 0).toFixed(2); uit.rekenMsP90 = +(ms[Math.floor(ms.length * 0.9)] ?? 0).toFixed(2);
  const t0 = performance.now(); uit.plekken = [];
  for (const p of lijst) { if (p.fout) { uit.plekken.push(p); continue; }
    const x = p.x, z = p.z, rij = { ...p, richtingen: {} };
    s.loop.pos.set(x, W.vloer ? W.vloer(x, z) : W.hoogte(x, z), z); s.loop.v = 0;
    for (const r of richtingen) { const yaw = (r * Math.PI) / 180; s.loop.yaw = yaw; s.cam.yaw = yaw + Math.PI;
      await wacht(2); B.beelden = []; B.meet = true; await wacht(beelden); B.meet = false;
      const m = B.beelden, gem = (k) => Math.round(m.reduce((a, b) => a + b[k], 0) / m.length), max = (k) => Math.max(...m.map((b) => b[k]));
      rij.richtingen[r] = { opdrachten: gem("opdrachten"), piek: max("opdrachten"), driehoeken: gem("driehoeken"), driehoekenPiek: max("driehoeken"), beelden: m.map((b) => b.opdrachten) };
      if (echt === "beide") { stil(false); await wacht(2); B.beelden = []; B.meet = true; await wacht(beelden); B.meet = false; stil(true); rij.richtingen[r].echt = B.beelden.map((b) => [b.opdrachten, b.driehoeken]); rij.richtingen[r].leeg = m.map((b) => [b.opdrachten, b.driehoeken]); } }
    uit.plekken.push(rij); }
  uit.rondlopenS = +((performance.now() - t0) / 1000).toFixed(1);
  R.info.autoReset = true; if (echt !== true) stil(false);
  return uit;
};

const getal = (n) => (n == null ? "?" : Math.round(n).toLocaleString("nl-NL"));
const mln = (n) => (n / 1e6).toLocaleString("nl-NL", { maximumFractionDigits: 2 }) + " M";

(async () => {
  const t0 = Date.now(), VERGELIJK = waarde("--vergelijk");
  let meting, mislukt = null;
  if (VERGELIJK) meting = JSON.parse(fs.readFileSync(VERGELIJK, "utf8"));   // een eerdere meting.json opnieuw langs budget en basis leggen, zonder browser
  else {
  if (!CHROME) { console.error("geen Chrome/Chromium gevonden: zet CHROME of CHROMIUM"); process.exit(2); }
  // rustig.lanceer verwacht puppeteer (launch + process()); playwright via een server, zodat het proces bekend is
  const lanceerder = { launch: async (o) => { const srv = await pw.chromium.launchServer(o), b = await pw.chromium.connect(srv.wsEndpoint());
    b.process = () => srv.process(); const sluit = b.close.bind(b); b.close = async () => { await sluit().catch(() => {}); await srv.close().catch(() => {}); }; return b; } };
  const b = await rustig.lanceer(lanceerder, { executablePath: CHROME, args: [...(process.platform === "linux" ? ["--no-sandbox"] : []), ...GL, "--mute-audio", "--enable-precise-memory-info", "--js-flags=--expose-gc"] });
  meting = { tijd: new Date().toISOString(), adres: ADRES, chrome: CHROME, platform: process.platform, echt: ECHT, standen: {} };
  try {
    for (const stand of STANDEN) {
      const ts = Date.now(); process.stdout.write(`${stand}: laden… `);
      const ctx = await b.newContext(STAND[stand]), p = await ctx.newPage(), fouten = [];
      await p.addInitScript(VOORAF, ECHT !== true && !process.env.BUDGET_LEEG_LAAT);
      await p.route("**/talk.bobvindt.nl/**", (r) => r.abort());
      if (!URL_) await p.route("http://spel.test/**", (r) => { let f = decodeURIComponent(new URL(r.request().url()).pathname); if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f);
        r.fulfill(fs.existsSync(f) && fs.statSync(f).isFile() ? { body: fs.readFileSync(f), contentType: T[path.extname(f).toLowerCase()] ?? "application/octet-stream" } : { status: 404 }); });
      p.on("pageerror", (e) => fouten.push(e.message.slice(0, 300)));
      for (let poging = 0; ; poging++) { try { await p.goto(ADRES, { timeout: 300000, waitUntil: "domcontentloaded" }); break; } catch (e) { if (poging >= 1) throw e; } }
      await p.waitForSelector("#menu:not([hidden])", { timeout: 900000 }); const laadS = (Date.now() - ts) / 1000;
      await p.evaluate(() => document.querySelector("[data-missie=vrij]").click()); await p.waitForTimeout(3000);
      process.stdout.write(`meten… `);
      const r = await p.evaluate(MEET, { plekken: CONF.plekken, echt: ECHT, alleenPlekken: ALLEEN_PLEKKEN, richtingen: RICHTING, beelden: aantalBeelden(stand) });
      if (ALLEEN_PLEKKEN) { console.log(); console.log(JSON.stringify(r, null, 1)); await ctx.close(); break; }
      r.laadS = +laadS.toFixed(0); r.duurS = +((Date.now() - ts) / 1000).toFixed(0); r.paginafouten = fouten; meting.standen[stand] = r;
      console.log(`${r.duurS} s (laden ${r.laadS} s, rondlopen ${r.rondlopenS} s)`);
      await ctx.close();
    }
  } catch (e) { mislukt = e.message; console.error("\nde budgettest liep vast:", e.message); }
  finally { await b.close(); }
  if (ALLEEN_PLEKKEN) process.exit(0);
  meting.duurS = +((Date.now() - t0) / 1000).toFixed(0);
  if (mislukt) process.exit(2);
  }

  // ---- vergelijken ----
  const basis = CONF.basis, M = CONF.marge, RUIS = CONF.ruis, fout = [], streef = [];
  const slechter = (k, nu, toen) => toen != null && nu > toen * (1 + (M[k] ?? 0.03)) + (RUIS[k] ?? 0);
  const pct = (nu, toen) => `${nu >= toen ? "+" : ""}${(((nu - toen) / Math.max(toen, 1e-9)) * 100).toFixed(1)} %`;
  for (const [stand, r] of Object.entries(meting.standen)) {
    const bud = CONF.budget[stand] ?? {}, bas = basis?.standen?.[stand];
    for (const k of ["textuurMB", "downloadMB", "rekenMs"]) { const g = bud[k]?.hard; if (g != null && r[k] > g) fout.push({ stand, plek: "(hele spel)", wat: `${k} ${r[k]} > budget ${g}` }); }
    if (bas) for (const k of ["textuurMB", "downloadMB", "heapMB", "rekenMs"]) if (r[k] != null && slechter(k, r[k], bas[k])) fout.push({ stand, plek: "(hele spel)", wat: `${k} ${r[k]} t.o.v. basis ${bas[k]} (${pct(r[k], bas[k])})` });
    for (const p of r.plekken) { if (p.fout) { fout.push({ stand, plek: p.naam, wat: p.fout }); continue; }
      const bp = bas?.plekken?.find((q) => q.naam === p.naam);
      for (const [rr, m] of Object.entries(p.richtingen)) { const waar = `${p.naam} ${rr}°`;
        if (bud.opdrachten?.hard != null && m.opdrachten > bud.opdrachten.hard) fout.push({ stand, plek: waar, wat: `${getal(m.opdrachten)} opdrachten > hard ${bud.opdrachten.hard}`, soort: `opdrachten boven ${bud.opdrachten.hard}`, kort: `${rr}° ${getal(m.opdrachten)}` });
        else if (bud.opdrachten?.streef != null && m.opdrachten > bud.opdrachten.streef) streef.push({ stand, plek: waar, wat: `${getal(m.opdrachten)} opdrachten > streef ${bud.opdrachten.streef}` });
        if (bud.driehoeken?.hard != null && m.driehoeken > bud.driehoeken.hard) fout.push({ stand, plek: waar, wat: `${mln(m.driehoeken)} driehoeken > budget ${mln(bud.driehoeken.hard)}`, soort: `driehoeken boven ${mln(bud.driehoeken.hard)}`, kort: `${rr}° ${mln(m.driehoeken)}` });
        const bm = bp?.richtingen?.[rr]; if (!bm) continue;
        if (slechter("opdrachten", m.opdrachten, bm.opdrachten)) fout.push({ stand, plek: waar, wat: `${getal(m.opdrachten)} opdrachten t.o.v. basis ${getal(bm.opdrachten)} (${pct(m.opdrachten, bm.opdrachten)})`, basis: true });
        if (slechter("driehoeken", m.driehoeken, bm.driehoeken)) fout.push({ stand, plek: waar, wat: `${mln(m.driehoeken)} driehoeken t.o.v. basis ${mln(bm.driehoeken)} (${pct(m.driehoeken, bm.driehoeken)})`, basis: true });
        if (bm.piek != null && slechter("opdrachten", m.piek, bm.piek)) fout.push({ stand, plek: waar, wat: `piek ${getal(m.piek)} opdrachten t.o.v. basis ${getal(bm.piek)} (${pct(m.piek, bm.piek)})`, basis: true });
      } }
    // opgeteld over alle plekken en richtingen: dat schommelt nauwelijks (< 0,2 %), dus hier geen ruis, alleen de marge
    r.totaal = totaal(r);
    if (bas?.totaal) for (const k of ["opdrachten", "driehoeken"]) if (r.totaal[k] > bas.totaal[k] * (1 + (M[k] ?? 0.03))) fout.push({ stand, plek: "(alle plekken samen)", wat: `${k} ${k === "driehoeken" ? mln(r.totaal[k]) : getal(r.totaal[k])} t.o.v. basis ${k === "driehoeken" ? mln(bas.totaal[k]) : getal(bas.totaal[k])} (${pct(r.totaal[k], bas.totaal[k])})`, basis: true });
  }
  meting.fouten = fout; meting.streef = streef;

  // ---- uitvoer ----
  const kort = [];
  for (const [stand, r] of Object.entries(meting.standen)) {
    const alle = r.plekken.flatMap((p) => Object.values(p.richtingen ?? {}).map((m) => m.opdrachten)).sort((a, b) => a - b), bas = basis?.standen?.[stand];
    const zw = r.plekken.filter((p) => p.richtingen).map((p) => ({ n: p.naam, m: Math.max(...Object.values(p.richtingen).map((m) => m.opdrachten)) })).sort((a, b) => b.m - a.m)[0];
    const piek = Math.max(...r.plekken.flatMap((p) => Object.values(p.richtingen ?? {}).map((m) => m.piek)));
    kort.push(`${stand}: opdrachten per beeld mediaan ${getal(alle[alle.length >> 1])}, hoogste ${getal(alle.at(-1))} (${zw?.n}), laagste ${getal(alle[0])}, zwaarste losse beeld ${getal(piek)}; textuur ± ${r.textuurMB} MB; download ${r.downloadMB} MB; heap ${r.heapMB} MB; rekentijd ${r.rekenMs} ms/beeld (p90 ${r.rekenMsP90})${r.paginafouten.length ? `; ${r.paginafouten.length} paginafout(en)` : ""}`
      + (bas ? ` [basis: mediaan ${getal(bas.mediaan)}, hoogste ${getal(bas.hoogste)}]` : ""));
    r.mediaan = alle[alle.length >> 1]; r.hoogste = alle.at(-1);
  }
  console.log(kort.join("\n"));
  const nb = fout.filter((f) => !f.basis).length, nbas = fout.filter((f) => f.basis).length;
  meting.uitslag = `Budget: ${nb ? `ZAKT (${nb} keer erover)` : "goed"}. Basis: ${!basis ? "nog geen (draai --basis)" : nbas ? `ZAKT (${nbas} keer meer dan de marge slechter)` : "goed (niets meer dan de marge slechter)"}.`;
  console.log(`\n${meting.uitslag}`);
  if (fout.length) {   // per stand en plek één regel: budgetoverschrijdingen samengevat per soort, verslechteringen t.o.v. de basis los
    const per = new Map(); for (const f of fout) { const k = `${f.stand} — ${f.plek.replace(/ \d+°$/, "")}`; if (!per.has(k)) per.set(k, new Map()); const g = per.get(k), s_ = f.soort ?? f.plek.match(/\d+°$/)?.[0] ?? "";
      if (!g.has(s_)) g.set(s_, []); g.get(s_).push(f.soort ? f.kort : f.wat); }
    meting.regels = [...per].map(([k, g]) => `${k}: ${[...g].map(([s_, l]) => (s_ ? `${s_}: ` : "") + l.join(", ")).join("; ")}`); for (const r of meting.regels) console.log(`  ${r}`); }
  if (streef.length) console.log(`(${streef.length} plek-richtingen boven de streefwaarde, onder de harde grens)`);
  console.log(`Ronde: ${meting.duurS} s.`);

  if (heeft("--basis")) {
    const nieuw = JSON.parse(fs.readFileSync(BESTAND, "utf8"));   // vers inlezen: alleen de basis vervangen
    nieuw.basis = { tijd: meting.tijd, adres: meting.adres, standen: Object.fromEntries(Object.entries(meting.standen).map(([s, r]) => [s, {
      mediaan: r.mediaan, hoogste: r.hoogste, totaal: r.totaal, textuurMB: r.textuurMB, downloadMB: r.downloadMB, heapMB: r.heapMB, rekenMs: r.rekenMs,
      plekken: r.plekken.filter((p) => p.richtingen).map((p) => ({ naam: p.naam, richtingen: Object.fromEntries(Object.entries(p.richtingen).map(([k, m]) => [k, { opdrachten: m.opdrachten, piek: m.piek, driehoeken: m.driehoeken }])) })) }])) };
    if (basis?.standen) for (const s of Object.keys(basis.standen)) if (!nieuw.basis.standen[s]) nieuw.basis.standen[s] = basis.standen[s];   // een stand die niet gemeten is: oude basis houden
    fs.writeFileSync(BESTAND, opmaak(nieuw)); console.log(`Basis geschreven in ${path.relative(process.cwd(), BESTAND)}.`);
  }
  if (RAPPORT) { fs.mkdirSync(RAPPORT, { recursive: true }); fs.writeFileSync(path.join(RAPPORT, "meting.json"), JSON.stringify(meting, null, 1));
    fs.writeFileSync(path.join(RAPPORT, "rapport.md"), rapport(meting, kort)); fs.writeFileSync(path.join(RAPPORT, "heatmap.html"), heatmap(meting));
    console.log(`Rapport: ${path.join(RAPPORT, "rapport.md")} en heatmap.html`); }
  process.exit(fout.length ? 1 : 0);
})().catch((e) => { console.error("de budgettest liep vast:", e); process.exit(2); });

/** budget.json leesbaar houden: wat op één regel past (een plek, een grens), staat op één regel. */
function opmaak(v, in_ = "") {
  const een = JSON.stringify(v, null, 1).replace(/\s*\n\s*/g, " ").replace(/\[ /g, "[").replace(/ \]/g, "]");   // JSON-teksten hebben geen echte regeleinden
  if (v === null || typeof v !== "object" || een.length + in_.length <= 260) return een;
  const in2 = in_ + " ";
  if (Array.isArray(v)) return "[\n" + v.map((x) => in2 + opmaak(x, in2)).join(",\n") + "\n" + in_ + "]";
  return "{\n" + Object.entries(v).map(([k, x]) => in2 + JSON.stringify(k) + ": " + opmaak(x, in2)).join(",\n") + "\n" + in_ + "}";
}

function totaal(r) { const t = { opdrachten: 0, driehoeken: 0 }; for (const p of r.plekken) for (const m of Object.values(p.richtingen ?? {})) { t.opdrachten += m.opdrachten; t.driehoeken += m.driehoeken; } return t; }

function aantalBeelden(stand) { const b = CONF.beelden; return (typeof b === "object" ? b?.[stand] : b) ?? 12; }

function cel(stand, n) { const g = CONF.budget[stand]?.opdrachten ?? {}; return n > (g.hard ?? Infinity) ? "over" : n > (g.streef ?? Infinity) ? "streef" : "goed"; }

function rapport(m, kort) {
  const L = [`# Budgettest ${new Date(m.tijd).toLocaleString("nl-NL", { dateStyle: "short", timeStyle: "short" })}`, "", `Adres: ${m.adres}. Ronde: ${m.duurS} s${m.echt ? " (echt getekend)" : ""}.`, "", ...kort.map((k) => `- ${k}`), "",
    `**${m.uitslag}**`, ""];
  for (const [stand, r] of Object.entries(m.standen)) {
    const g = CONF.budget[stand]?.opdrachten ?? {};
    L.push(`## ${stand} — tekenopdrachten per beeld (plek × kijkrichting)`, "", `Gemiddeld over ${aantalBeelden(stand)} beelden. Grens: ${g.streef ? `streef ${g.streef}, ` : ""}hard ${g.hard}. \`!!\` = boven de harde grens, \`!\` = boven de streefwaarde. Tussen haakjes: verschil met de basis. Piek = het zwaarste losse beeld op die plek (alle richtingen).`, "",
      `| plek | (x, z) lokaal | ${RICHTING.map((r) => r + "°").join(" | ")} | piek | driehoeken (max) |`, `|---|---|${RICHTING.map(() => "---:").join("|")}|---:|---:|`);
    for (const p of r.plekken) { if (!p.richtingen) { L.push(`| ${p.naam} | — | ${p.fout} |`); continue; }
      const bp = CONF.basis?.standen?.[stand]?.plekken?.find((q) => q.naam === p.naam);
      L.push(`| ${p.naam} | (${p.lx}, ${p.lz}) | ${RICHTING.map((rr) => { const x = p.richtingen[rr], c = cel(stand, x.opdrachten), b0 = bp?.richtingen?.[rr]?.opdrachten;
        return `${getal(x.opdrachten)}${c === "over" ? " !!" : c === "streef" ? " !" : ""}${b0 != null && b0 !== x.opdrachten ? ` (${x.opdrachten > b0 ? "+" : ""}${getal(x.opdrachten - b0)})` : ""}`; }).join(" | ")} | ${getal(Math.max(...Object.values(p.richtingen).map((x) => x.piek)))} | ${mln(Math.max(...Object.values(p.richtingen).map((x) => x.driehoeken)))} |`); }
    L.push("", `Verder: ${r.meshes} meshes, ${r.schaduwwerpers} schaduwwerpers, ${r.texturen} texturen (${r.textuurGPU} op de videokaart), ${r.geometrieen} geometrieën; pixelratio ${r.pixelratio}; laden ${r.laadS} s.`, "");
  }
  if (m.regels?.length) { L.push("## Wat er misgaat (per plek)", ""); for (const r of m.regels) L.push(`- ${r}`); L.push(""); }
  return L.join("\n");
}

function heatmap(m) {
  const kleur = (stand, n) => { const g = CONF.budget[stand]?.opdrachten ?? {}, h = g.hard ?? 1000, f = Math.min(1, n / (2 * h)); return `hsl(${Math.round(120 - 120 * f)} 70% ${n > h ? 42 : 48}%)`; };
  let h = `<!doctype html><meta charset="utf-8"><title>Budgettest</title><style>body{font:14px system-ui;margin:16px;background:#fff;color:#111}table{border-collapse:collapse;margin:8px 0 24px}td,th{padding:4px 8px;border:1px solid #ccc;text-align:right}td.n,th.n{text-align:left}td.c{color:#fff;font-weight:600}</style><h1>Budgettest ${new Date(m.tijd).toLocaleString("nl-NL", { dateStyle: "short", timeStyle: "short" })}</h1><p>${m.adres} — tekenopdrachten per beeld (scherm + schaduw + spiegeling, gemiddeld over ${STANDEN.map((s) => `${aantalBeelden(s)} (${s})`).join(" / ")} beelden). Groen = ruim binnen, rood = ver over de harde grens.</p>`;
  for (const [stand, r] of Object.entries(m.standen)) { const g = CONF.budget[stand]?.opdrachten ?? {};
    h += `<h2>${stand} (streef ${g.streef ?? "—"}, hard ${g.hard})</h2><table><tr><th class=n>plek</th><th>(x, z)</th>${RICHTING.map((x) => `<th>${x}°</th>`).join("")}</tr>`;
    for (const p of r.plekken) if (p.richtingen) h += `<tr><td class=n>${p.naam}</td><td>(${p.lx}, ${p.lz})</td>${RICHTING.map((rr) => { const n = p.richtingen[rr].opdrachten; return `<td class=c style="background:${kleur(stand, n)}">${getal(n)}</td>`; }).join("")}</tr>`;
    h += `</table>`; }
  return h;
}
