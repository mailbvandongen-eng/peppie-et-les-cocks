// node tools/ktx2/geheugen.cjs [url] [--pc] [--iphone] — hoeveel GPU-geheugen gebruiken de texturen van het spel echt?
// Telt elke textuur die naar de videokaart gaat (texStorage2D / texImage2D / compressedTexImage2D, min deleteTexture), per soort formaat,
// na het laden en 4 s vrij rondlopen. Telefoonstand (aanraakscherm nagebootst) tenzij --pc.
// --iphone: verbergt de pc-formaten (S3TC/BPTC), zodat KTX2 net als op een iPhone naar ETC/ASTC wordt omgezet.
// Ook: download (bytes van alle bestanden), JS-heap, en de oude schatting uit zwaar.cjs (b × h × 4 × 1,33 van de texturen in de scene).
// --oud <map>: laad de .glb's en losse plaatjes uit die map (de originelen), voor een voor/na-meting.
// --bestanden: ook welke modellen/plaatjes er geladen zijn.
// --lijst: ook de 60 grootste texturen met hun eigenaar in de scene.
// Rustig: lage prioriteit voor node en Chrome (tools/greepbank/rustig.cjs), één headless Chrome, klein venster.
const path = require("path"), os = require("os"), fs = require("fs");
const PW = process.env.PLAYWRIGHT_CORE ?? path.join(os.tmpdir(), "claude/e8776558374a48e5/29bd7a28-667b-4b8c-b091-ff0391000952/scratchpad/blik/node_modules/playwright-core");
const { chromium } = require(PW), rustig = require("../greepbank/rustig.cjs");
const arg = process.argv.slice(2), url = arg.find((a, i) => !a.startsWith("--") && arg[i - 1] !== "--oud") ?? "http://127.0.0.1:8080/", pc = arg.includes("--pc"), iphone = arg.includes("--iphone");

function haak(iphone) {   // draait in de pagina vóór alles
  const G = WebGL2RenderingContext.prototype, M = new WeakMap(), soort = {}, uit = { tot: 0, soort };
  const VERBORGEN = iphone ? /s3tc|bptc|rgtc/i : null;
  if (VERBORGEN) { const ge = G.getExtension, gs = G.getSupportedExtensions;
    G.getExtension = function (n) { return VERBORGEN.test(n) ? null : ge.call(this, n); };
    G.getSupportedExtensions = function () { return gs.call(this).filter((n) => !VERBORGEN.test(n)); }; }
  // bytes per pixel per intern formaat (gecomprimeerd: per blok omgerekend)
  const BPP = { 0x8058: 4, 0x8c43: 4, 0x8051: 4, 0x8c41: 4, 0x881a: 8, 0x8814: 16, 0x822f: 4, 0x822e: 4, 0x8229: 1, 0x822b: 2, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8d48: 1, 0x8cad: 8, 0x8c3a: 4, 0x8881: 8, 0x8815: 12, 0x822d: 2, 0x8d62: 2, 0x8056: 2, 0x8057: 2, 0x1908: 4, 0x1907: 4 };
  const BLOK = (f) => { if ([0x9274, 0x9275, 0x9276, 0x9277, 0x8d64, 0x83f0, 0x83f1, 0x8c4c, 0x8c4d, 0x9270, 0x9271].includes(f)) return 0.5;   // ETC2 RGB, ETC1, DXT1: 4 bit/px
    if ((f >= 0x93b0 && f <= 0x93bd) || (f >= 0x93d0 && f <= 0x93dd)) { const b = [[4, 4], [5, 4], [5, 5], [6, 5], [6, 6], [8, 5], [8, 6], [8, 8], [10, 5], [10, 6], [10, 8], [10, 10], [12, 10], [12, 12]][f & 0xf]; return 16 / (b[0] * b[1]); }
    if ([0x9278, 0x9279, 0x83f2, 0x83f3, 0x8c4e, 0x8c4f, 0x8e8c, 0x8e8d, 0x8e8e, 0x8e8f].includes(f)) return 1;   // ETC2 RGBA, DXT5, BC7: 8 bit/px
    if (f >= 0x8c00 && f <= 0x8c03) return 0.5; return null; };
  const NAAM = (f) => ({ 0x8058: "RGBA8", 0x8c43: "sRGB8_A8", 0x8051: "RGB8", 0x8c41: "sRGB8", 0x881a: "RGBA16F", 0x8814: "RGBA32F", 0x9274: "ETC2-RGB", 0x9275: "ETC2-sRGB", 0x9278: "ETC2-RGBA", 0x9279: "ETC2-sRGBA", 0x93b0: "ASTC4x4", 0x93d0: "ASTC4x4-sRGB", 0x83f0: "DXT1", 0x83f1: "DXT1a", 0x83f3: "DXT5", 0x8e8c: "BC7", 0x8e8d: "BC7-sRGB", 0x8c4c: "DXT1-sRGB", 0x8c4f: "DXT5-sRGB", 0x8d64: "ETC1", 0x81a6: "DEPTH24", 0x88f0: "D24S8", 0x8cac: "DEPTH32F", 0x81a5: "DEPTH16" })[f] ?? "0x" + f.toString(16);
  const bpp = (f) => BLOK(f) ?? BPP[f] ?? 4, gecompr = (f) => BLOK(f) != null;
  const unit = { a: 0 }, gebonden = {};   // per (unit, target) de gebonden textuur
  const at = G.activeTexture; G.activeTexture = function (u) { unit.a = u; return at.call(this, u); };
  const bt = G.bindTexture; G.bindTexture = function (t, x) { gebonden[unit.a + ":" + t] = x; return bt.call(this, t, x); };
  const zet = (gl, target, f, bytes) => { const t = target >= 0x8515 && target <= 0x851a ? 0x8513 : target, x = gebonden[unit.a + ":" + t]; if (!x) return;
    const r = M.get(x) ?? { b: 0, f }; uit.tot += bytes; r.b += bytes; r.f = f; M.set(x, r); const k = NAAM(f); soort[k] = (soort[k] ?? 0) + bytes; };
  const ts = G.texStorage2D; G.texStorage2D = function (t, lv, f, w, h) { let b = 0; for (let i = 0; i < lv; i++) b += Math.max(1, w >> i) * Math.max(1, h >> i) * bpp(f); zet(this, t, f, t === 0x8513 ? b * 6 : b); return ts.apply(this, arguments); };
  const ts3 = G.texStorage3D; G.texStorage3D = function (t, lv, f, w, h, d) { let b = 0; for (let i = 0; i < lv; i++) b += Math.max(1, w >> i) * Math.max(1, h >> i) * bpp(f) * d; zet(this, t, f, b); return ts3.apply(this, arguments); };
  const ti = G.texImage2D; G.texImage2D = function (t, lv, f) { let w, h; if (arguments.length >= 8) { w = arguments[3]; h = arguments[4]; } else { const s = arguments[5]; w = s?.width ?? s?.videoWidth ?? 0; h = s?.height ?? s?.videoHeight ?? 0; }
    zet(this, t, f, w * h * bpp(f) * (lv === 0 ? 1.33 : 0)); return ti.apply(this, arguments); };   // mips via generateMipmap: 1/3 erbij
  const ci = G.compressedTexImage2D; G.compressedTexImage2D = function (t, lv, f, w, h) { zet(this, t, f, w * h * bpp(f)); return ci.apply(this, arguments); };
  const dt = G.deleteTexture; G.deleteTexture = function (x) { const r = x && M.get(x); if (r) { uit.tot -= r.b; const k = NAAM(r.f); soort[k] -= r.b; M.delete(x); } return dt.call(this, x); };
  window.__texgeheugen = uit;
}

(async () => {
  const O = { executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-precise-memory-info", "--mute-audio", "--window-size=430,932"] };
  let server;
  const b = await rustig.lanceer({ launch: async (o) => { server = await chromium.launchServer(o); const br = await chromium.connect(server.wsEndpoint()); br.process = () => server.process(); return br; } }, O);
  try {
    const ctx = await b.newContext(pc ? { viewport: { width: 960, height: 600 } } : { viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    await ctx.addInitScript(haak, iphone);
    const OUD = (() => { const i = process.argv.indexOf("--oud"); return i < 0 ? null : process.argv[i + 1]; })();   // --oud <map>: .glb's (en losse plaatjes) uit die map, voor de "voor"-meting
    if (OUD) await ctx.route(/\/assets\/.*\.(glb|ktx2|jpg)(\?|$)/, (r) => { const rel = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/assets\//, ""), f = path.join(OUD, rel);
      if (fs.existsSync(f)) r.fulfill({ body: fs.readFileSync(f), contentType: "application/octet-stream" }); else r.continue(); });
    const p = await ctx.newPage(); const fouten = []; p.on("pageerror", (e) => fouten.push(e.message.slice(0, 160))); p.on("console", (m) => { if (m.type() === "error" || /KTX2|basis/i.test(m.text())) fouten.push("console: " + m.text().slice(0, 160)); });
    const t0 = Date.now(); await p.goto(url + (url.includes("?") ? "&" : "?") + "z=" + Date.now()); await p.waitForSelector("#menu:not([hidden])", { timeout: 600000 }); const laad = (Date.now() - t0) / 1000;
    const bytes = await p.evaluate(() => performance.getEntriesByType("resource").reduce((a, r) => a + (r.transferSize || r.encodedBodySize || 0), 0));
    await p.evaluate(() => document.querySelector("[data-missie=vrij]").click()); await p.waitForTimeout(4000);
    const r = await p.evaluate((lijst) => { const s = window.__spel, R = s.renderer, sc = s.scene ?? s.W.autos.rav4.parent, tex = new Set(), soorten = {};
      sc.traverse((o) => { for (const m of [o.material].flat()) if (m) for (const k in m) { const t = m[k]; if (t?.isTexture) tex.add(t); } });
      let px = 0; for (const t of tex) { const im = t.image; if (im?.width) px += im.width * im.height; const k = t.isCompressedTexture ? "ktx2" : t.userData?.mimeType ?? "los"; soorten[k] = (soorten[k] ?? 0) + 1; }
      const g = window.__texgeheugen, MB = (x) => Math.round(x / 1048576 * 10) / 10;
      return { telefoonstand: matchMedia("(pointer: coarse)").matches, textuurMB_echt: MB(g.tot), per_formaat: Object.fromEntries(Object.entries(g.soort).filter(([, v]) => v > 1e5).sort((a, c) => c[1] - a[1]).map(([k, v]) => [k, MB(v)])),
        textuurMB_oude_schatting: Math.round(px * 4 * 1.33 / 1048576), texturen_in_scene: tex.size, soorten, renderer_texturen: R.info.memory.textures,
        grootste: lijst ? [...tex].map((t) => { const im = t.image ?? {}; let o = null; sc.traverse((x) => { if (!o && [x.material].flat().some((m) => m && Object.values(m).includes(t))) o = x; });
          const pad = []; for (let a = o; a && a !== sc; a = a.parent) if (a.name) pad.unshift(a.name); const w = im.width ?? 0, h = im.height ?? 0;
          return [Math.round(w * h * (t.isCompressedTexture ? 1 : 4 * 1.33) / 1024), `${w}x${h}`, t.isCompressedTexture ? "ktx2" : (t.userData?.mimeType ?? "los") + (t.colorSpace === "srgb" ? " sRGB" : ""), t.name || (typeof im.src === "string" ? im.src.split("/").pop().slice(0, 40) : ""), pad.slice(0, 3).join(">").slice(0, 70)]; }).sort((a, c) => c[0] - a[0]).slice(0, 60) : undefined,
        heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }; }, arg.includes("--lijst"));
    if (arg.includes("--bestanden")) console.log((await p.evaluate(() => performance.getEntriesByType("resource").map((r) => decodeURIComponent(new URL(r.name).pathname)).filter((n) => /\.(glb|ktx2|jpg|png|webp)$/.test(n)))).join("\n"));
    console.log(JSON.stringify({ url, stand: pc ? "pc" : iphone ? "telefoon (iPhone-formaten)" : "telefoon", laad_s: laad, MB_geladen: Math.round(bytes / 1048576 * 10) / 10, ...r, fouten: fouten.slice(0, 8) }, null, 1));
  } finally { await b.close().catch(() => {}); await server?.close().catch(() => {}); }
})();
