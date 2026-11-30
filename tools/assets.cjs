// node tools/assets.cjs — de assets-catalogus: een voorbeeldplaatje per asset (assets/_voorbeeld/), assets/catalogus.json en assets.html.
// Per asset: naam, map, grootte, driehoeken, texturen (max px), bron, licentie, en "nieuw" als het minder dan 3 dagen oud is.
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), A = path.join(ROOT, "assets"), VB = path.join(A, "_voorbeeld"); fs.mkdirSync(VB, { recursive: true });
const bronnen = JSON.parse(fs.readFileSync(path.join(A, "bronnen.json"), "utf8"));
const alle = []; (function loop(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (f.startsWith("_") || f === "bronnen.json" || f === "catalogus.json") continue; if (fs.statSync(p).isDirectory()) loop(p); else alle.push(path.relative(A, p).split(path.sep).join("/")); } })(A);
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".glb": "model/gltf-binary", ".png": "image/png", ".jpg": "image/jpeg" };
// Botsing (regel R28, Paul 30-11: "alles heeft een harde kant"): elk model (.glb) heeft in bronnen.json een veld "botsing" met een soort:
//   blok  staat stil, je loopt er niet doorheen (W.blokken)      — "kader": [breed, hoog, diep] in m, of leeg: dan meet deze tool het model
//   romp  een boot (W.rompVrij, W.botsBoot)                      — "omtrek": [[x, z], ...] in m, of leeg: dan de bolle omtrek zoals src/main.js vormVan
//   los   natuurkunde, op te pakken (W.fys, cannon-es)           — "vorm": "doos", "massa" in kg, "drijft"; de doos meet deze tool
//   geen  doet niet mee                                          — "reden" verplicht (bel aan een hengel, iets in de hand, kleding …)
//   ?     nog niet bekend: alleen een waarschuwing, met "waarom"
// Zonder botsing of met een onvolledige botsing is het een fout (eindcode 1, de catalogus wordt wel gemaakt). --controle: alleen dit nakijken, zonder browser.
const SOORTEN = ["blok", "romp", "los", "geen", "?"], getal = (v) => typeof v === "number" && isFinite(v);
const fouten = [], twijfel = [];
for (const rel of alle.filter((r) => r.endsWith(".glb")).sort()) { const z = bronnen[rel]?.botsing;
  if (!z) fouten.push(`${rel}: zonder botsing`);
  else if (!SOORTEN.includes(z.soort)) fouten.push(`${rel}: onbekende botsing-soort "${z.soort}" (kies ${SOORTEN.join(", ")})`);
  else if (z.soort === "?") twijfel.push(`${rel}${z.waarom ? " (" + z.waarom + ")" : ""}`);
  else if (z.soort === "geen" && !z.reden) fouten.push(`${rel}: botsing "geen" zonder reden`);
  else if (z.soort === "los" && !(getal(z.massa) && z.massa > 0)) fouten.push(`${rel}: botsing "los" zonder massa (kg)`);
  else if (z.soort === "blok" && z.kader && !(Array.isArray(z.kader) && z.kader.length === 3 && z.kader.every((v) => getal(v) && v > 0))) fouten.push(`${rel}: kader moet [breed, hoog, diep] in m zijn`);
  else if (z.soort === "romp" && z.omtrek && !(Array.isArray(z.omtrek) && z.omtrek.length >= 3 && z.omtrek.every((p) => p.length === 2 && p.every(getal)))) fouten.push(`${rel}: omtrek moet minstens 3 punten [x, z] zijn`); }
const meldBotsing = () => { for (const f of fouten) console.log("FOUT botsing:", f); for (const t of twijfel) console.log("waarschuwing botsing ?:", t);
  console.log(`botsing: ${fouten.length} fout(en), ${twijfel.length} met "?"`); if (fouten.length) process.exitCode = 1; };
if (process.argv.includes("--controle")) { meldBotsing(); return; }
(async () => {
  const { chromium } = require(process.env.PW_CORE ?? "/root/tools/pw/node_modules/playwright-core");
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 320, height: 240 } });
  await p.route("http://a.test/**", (r) => { const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname)); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  const lijst = [];
  for (const rel of alle.sort()) { const ext = path.extname(rel), st = fs.statSync(path.join(A, rel)), info = bronnen[rel] ?? {}, rij = { bestand: rel, map: rel.includes("/") ? rel.split("/")[0] : "texturen", naam: info.naam ?? rel, bron: info.bron ?? "?", licentie: info.licentie ?? "?", kb: Math.round(st.size / 1024), nieuw: Date.now() - st.mtimeMs < 3 * 864e5, oud: !!info.oud, ...(info.botsing ? { botsing: info.botsing } : {}) };
    if (ext === ".glb") { await p.goto(`http://a.test/tools/model.html?m=../assets/${rel}&zij=${rel.startsWith("boten") || rel.startsWith("vis") ? "1" : ""}`); await p.waitForFunction(() => window.KLAAR, null, { timeout: 120000 });
      Object.assign(rij, await p.evaluate(() => { let tri = 0, maxpx = 0, tex = new Set(); window.SCENE?.traverse((o) => { if (o.isMesh) { const g = o.geometry; tri += (g.index ? g.index.count : g.attributes.position.count) / 3; for (const k of ["map", "normalMap"]) { const t = o.material?.[k]; if (t?.image) { tex.add(t.uuid); maxpx = Math.max(maxpx, t.image.width || 0); } } } }); return { driehoeken: Math.round(tri), texturen: tex.size, maxpx }; }));
      // de botsmaten uit het model zelf (zoals het spel ze meet): kader en midden van de zichtbare delen, en voor een boot de bolle omtrek op de waterlijn
      const z = info.botsing; if (z && ["blok", "romp", "los"].includes(z.soort)) { const m = await p.evaluate(() => { const S = window.SCENE; S.updateMatrixWorld(true); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const pts = [];
          S.traverse((o) => { if (!o.isMesh || [o.material].flat().some((q) => q?.name === "onzichtbaar")) return; const P = o.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 3000)), v = { x: 0, y: 0, z: 0 }, e = o.matrixWorld.elements;
            for (let i = 0; i < P.count; i += st) { const x = P.getX(i), y = P.getY(i), zz = P.getZ(i); v.x = e[0] * x + e[4] * y + e[8] * zz + e[12]; v.y = e[1] * x + e[5] * y + e[9] * zz + e[13]; v.z = e[2] * x + e[6] * y + e[10] * zz + e[14];
              lo = [Math.min(lo[0], v.x), Math.min(lo[1], v.y), Math.min(lo[2], v.z)]; hi = [Math.max(hi[0], v.x), Math.max(hi[1], v.y), Math.max(hi[2], v.z)]; if (v.y > -0.6 && v.y < 0.3) pts.push([v.x, v.z]); } });
          pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const kr = (o_, a, b) => (a[0] - o_[0]) * (b[1] - o_[1]) - (a[1] - o_[1]) * (b[0] - o_[0]), l = [], h = [];
          for (const q of pts) { while (l.length >= 2 && kr(l[l.length - 2], l[l.length - 1], q) <= 0) l.pop(); l.push(q); } for (let i = pts.length - 1; i >= 0; i--) { const q = pts[i]; while (h.length >= 2 && kr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); }
          const r = (v) => +v.toFixed(3); return { kader: [0, 1, 2].map((k) => r(hi[k] - lo[k])), midden: [0, 1, 2].map((k) => r((hi[k] + lo[k]) / 2)), omtrek: l.slice(0, -1).concat(h.slice(0, -1)).map(([x, zz]) => [r(x), r(zz)]) }; });
        rij.botsing = z.soort === "blok" ? { ...z, kader: z.kader ?? m.kader, midden: m.midden } : z.soort === "romp" ? { ...z, omtrek: z.omtrek ?? m.omtrek } : { ...z, doos: m.kader.map((v) => +(v / 2).toFixed(3)), midden: m.midden }; }
      await p.screenshot({ path: path.join(VB, rel.replace(/\//g, "_") + ".jpg"), type: "jpeg", quality: 80 }); rij.voorbeeld = "assets/_voorbeeld/" + rel.replace(/\//g, "_") + ".jpg"; }
    else if ([".jpg", ".png"].includes(ext)) rij.voorbeeld = "assets/" + rel;
    else if (ext === ".mp3") rij.geluid = "assets/" + rel;
    lijst.push(rij); console.log(rel); }
  await b.close();
  fs.writeFileSync(path.join(A, "catalogus.json"), JSON.stringify(lijst, null, 1));
  const kaart = (r) => `<div class="kaart${r.oud ? " oud" : ""}">${r.voorbeeld ? `<img src="${r.voorbeeld}" loading="lazy">` : r.geluid ? `<div class="snd">♪</div>` : ""}${r.nieuw ? '<span class="nieuw">nieuw</span>' : ""}<b>${r.bestand.split("/").pop()}</b><small>${r.naam}</small><small>${r.kb >= 1024 ? (r.kb / 1024).toFixed(1) + " MB" : r.kb + " kB"}${r.driehoeken ? " · " + r.driehoeken.toLocaleString("nl") + " driehoeken" : ""}${r.texturen ? ` · ${r.texturen} texturen (max ${r.maxpx} px)` : ""}</small>${r.geluid ? `<audio controls preload="none" src="${r.geluid}"></audio>` : ""}${r.bestand.endsWith(".glb") ? `<a class="uit" href="tools/testbank.html#${r.bestand}">Uitproberen</a>` : ""}${r.botsing ? `<small>botsing: ${r.botsing.soort}${r.botsing.reden ? " (" + r.botsing.reden + ")" : ""}</small>` : r.bestand.endsWith(".glb") ? `<small>botsing: ontbreekt</small>` : ""}<small class="bron">${r.bron}; ${r.licentie}</small></div>`;
  const mappen = [...new Set(lijst.map((r) => r.map))];
  fs.writeFileSync(path.join(ROOT, "assets.html"), `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Assets — Peppie et les Cocks</title><style>
body{margin:0;font-family:system-ui,sans-serif;background:#16302c;color:#fff;padding:14px}h1{margin:4px 0 4px}h2{margin:22px 0 8px;color:#f2c230;text-transform:capitalize}p{opacity:.8;margin:0 0 10px}
.rij{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}.kaart{position:relative;background:#f4f2ec;color:#1a1a1a;border-radius:14px;padding:10px;border:3px solid #3e8a4e;display:flex;flex-direction:column;gap:4px}.kaart.oud{opacity:.55;border-color:#999}
.kaart img{width:100%;aspect-ratio:4/3;object-fit:contain;background:#dfe6ea;border-radius:8px}.snd{font-size:60px;text-align:center;background:#dfe6ea;border-radius:8px;aspect-ratio:4/3;display:grid;place-items:center}.kaart b{font-size:17px}.kaart small{opacity:.75}.bron{font-size:12px}
.nieuw{position:absolute;left:18px;top:18px;background:#3e8a4e;color:#fff;border-radius:14px;padding:3px 10px;font-weight:700}audio{width:100%}.uit{align-self:flex-start;background:#3e8a4e;color:#fff;text-decoration:none;border-radius:8px;padding:3px 10px;font-size:13px;font-weight:600}.uit:hover{background:#2f6e3c}</style></head><body>
<h1>Assets</h1><p>${lijst.length} bestanden. Gemaakt met <code>node tools/assets.cjs</code>; bron en licentie in <code>assets/bronnen.json</code>.</p>
${mappen.map((m) => `<h2>${m}</h2><div class="rij">${lijst.filter((r) => r.map === m).map(kaart).join("")}</div>`).join("\n")}
</body></html>`);
  console.log("klaar:", lijst.length, "assets; zonder bron:", lijst.filter((r) => r.bron === "?").map((r) => r.bestand).join(", ") || "geen");
  meldBotsing();
})();
