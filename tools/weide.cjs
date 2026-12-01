// node tools/weide.cjs — de schapenweide (Bob 1-12): de dieren in de weide, de ezel buiten de weide, de heg en de erfgrenzen hard,
// de oprit en de poort open, de bok die springt en rijdt (en het schaap dat blaat). Beelden: /tmp/lot/weide-*.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".webp": "image/webp", ".mp3": "audio/mpeg", ".ktx2": "image/ktx2" };
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(() => { document.querySelector("#menu").hidden = true; window.__spel.spel.modus = "kijk"; });
  const r = await p.evaluate(() => { const s = window.__spel, W = s.W, d = W.domein, E = d.erf, wp = d.wereld, wz = W.weide; if (!wz) return { geen: true };
    const lok = (g) => d.lokaal(g.position.clone()), hard = (x, z) => { const q = wp(x, 0, z); return W.inHuis(q.x, q.z, 0.2); };
    for (let i = 0; i < 400; i++) wz.stap(0.05, null);   // 20 s
    const kudde = wz.kudde.map((k) => { const l = lok(k.g); return { naam: k.naam, x: +l.x.toFixed(1), z: +l.z.toFixed(1), in: E.binnen(l.x, l.z) }; }), e = lok(wz.ezel.g);
    // waar je niet door kunt: de heg langs de straat, de erfgrenzen, het hek; wel door de oprit en de poort
    const hegMidden = [10, -101.6], oprit = [37.7, -104.4], west = [45.5, -60], oost = [-50.5, -40], hek = [-5, -42 - (2 * 30) / 61], poort = [0, -43.1];
    const vp = lok(wz.veulen.g);
    return { veulen: +Math.hypot(vp.x - e.x, vp.z - e.z).toFixed(1), kudde, ezel: { x: +e.x.toFixed(1), z: +e.z.toFixed(1), inWeide: E.binnen(e.x, e.z) },
      hard: { heg: hard(...hegMidden), oprit: hard(...oprit), west: hard(...west), oost: hard(...oost), hek: hard(...hek), poort: hard(...poort), weideMidden: hard(0, -70) },
      bomenInWeide: W.bomenLijst.filter((t) => { const l = d.lokaal(new s.THREE.Vector3(t.x, 0, t.z)); return E.binnen(l.x, l.z) && t.soort !== "struik"; }).length }; });
  if (r.geen) { moet(false, "W.weide bestaat"); process.exit(1); }
  console.log(JSON.stringify(r));
  moet(r.kudde.every((k) => k.in), "alle vier de schapen in de weide");
  moet(!r.ezel.inWeide, "de ezel niet in de weide");
  moet(r.veulen < 3.5, "het veulen bij zijn moeder (" + r.veulen + " m)");
  moet(r.hard.heg && r.hard.west && r.hard.oost && r.hard.hek, "heg, erfgrenzen en hek zijn hard");
  moet(!r.hard.oprit && !r.hard.poort && !r.hard.weideMidden, "oprit, poort en weide zelf zijn vrij");
  moet(r.bomenInWeide === 0, "geen bomen in de weide (" + r.bomenInWeide + ")");
  // de bok: van achteren erop, rijden, en het schaap blaat
  const fases = await p.evaluate(() => { const s = window.__spel, wz = s.W.weide, van = wz.gehoord.length;
    wz.__dek(0); const f = []; for (let i = 0; i < 900 && wz.dekken; i++) { wz.stap(0.05, null); const d = wz.dekken; if (d && f[f.length - 1] !== d.fase) f.push(d.fase); if (d?.fase === "rij" && !window.__rijFoto) window.__rijFoto = true; }
    return { f, gespeeld: wz.gehoord.slice(van), klaar: !wz.dekken }; });
  console.log(JSON.stringify(fases));
  moet(["erheen", "op", "rij", "af"].every((x) => fases.f.includes(x)) && fases.klaar, "de bok: erheen, op, rijden, eraf");
  moet(fases.gespeeld.includes("schaap-bang"), "het schaap blaat angstig");
  // beelden: de weide van boven, de bok bezig (van dichtbij), de ezel, de heg met de oprit
  const kijk = (oog, doel) => p.evaluate(([oog, doel]) => { const s = window.__spel, d = s.W.domein, V = (a) => { const w = d.wereld(a[0], 0, a[2]); w.y = Math.max(0, s.W.hoogte(w.x, w.z)) + a[1]; return w; };
    const o = V(oog), t = V(doel); s.camera.position.copy(o); s.camera.lookAt(t); s.zon.target.position.copy(t); s.zon.position.copy(t).add(new s.THREE.Vector3(40, 70, 25)); }, [oog, doel]);
  const foto = async (naam) => { await p.waitForTimeout(1200); await p.screenshot({ path: `/tmp/lot/weide-${naam}.png`, timeout: 300000 }); console.log("beeld", naam); };
  await kijk([2, 75, -55], [2, 0, -70.1]); await foto("boven");
  // de bok op een schaap, van dichtbij
  const plek = await p.evaluate(() => { const s = window.__spel, wz = s.W.weide; wz.__dek(1); for (let i = 0; i < 900; i++) { wz.stap(0.05, null); if (wz.dekken?.fase === "rij") break; } const l = s.W.domein.lokaal(wz.bok.g.position.clone()); return [l.x, l.z]; });
  await kijk([plek[0] + 3.2, 1.4, plek[1] + 1.5], [plek[0], 0.6, plek[1]]); await foto("bok");
  const ez = await p.evaluate(() => { const s = window.__spel, l = s.W.domein.lokaal(s.W.weide.ezel.g.position.clone()); return [l.x, l.z]; });
  await kijk([ez[0] + 3.5, 1.8, ez[1] + 2.5], [ez[0], 0.8, ez[1]]); await foto("ezel");
  await kijk([ez[0] + 0.3, 1.4, ez[1] + 3.2], [ez[0], 1.0, ez[1]]); await foto("ezel-voor");
  await kijk([30, 3, -88], [38, 1, -104]); await foto("oprit-heg");
  await kijk([-38, 3, -4], [-49, 1, -16]); await foto("ren-schuur");
  await kijk([12, 2.2, -40], [0, 0.5, -60]); await foto("poort");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
