// node tools/duiventil2.cjs — (Bob 5-12) de duiventil beneden opnieuw, naar Bobs uitleg en ref/duiventil-voorkant*.jpg: de voordeur zit niet in de
// toren maar ernaast, in het lage deel onder het pannendak; waar eerst de deur in de toren zat, zit een raam (geen doorgang). Kom je binnen: direct
// rechts de schemerlamp, links de tv, rechts het houten bankje, recht voor je de trap die links omhoog gaat, rechts naast de trap de glazen deur naar
// het gangetje. In het gangetje links de inham achter de trap, rechts de gang naar de keuken (stap 2, tools/keuken.cjs), recht voor je de deur naar buiten.
// Loopt zoals de speler (W.stapNaar en W.inHuis). Beelden (BEELD=1, of BEELD=binnenkomen,toren) in <tmp>/lot/duiventil2: buiten, de entree in, het gangetje.
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap("duiventil2");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-duif2", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; });
  // lopen langs punten in de assen van het domein ([x, z]); y = de hoogte waar je begint ("boven": de slaapkamer, null: de vloer van de duiventil)
  const loop = (pts, y = null) => p.evaluate(([pts, y]) => { const s = window.__spel, W = s.W, d = W.domein, T = d.torenBinnen, q = s.loop.pos; s.spel.geenBeeld = true;
    const a = d.wereld(pts[0][0], y === "boven" ? T.groep.position.y + T.HV + 0.3 : y === "grond" ? d.gy(pts[0][0], pts[0][1]) + 0.1 : T.groep.position.y + T.y0 + 0.3, pts[0][1]); q.set(a.x, W.vloer(a.x, a.z, a.y), a.z);
    for (let i = 1; i < pts.length; i++) { const e = d.wereld(pts[i][0], 0, pts[i][1]); for (let j = 0; j < 400 && Math.hypot(e.x - q.x, e.z - q.z) > 0.05; j++) { const l = Math.hypot(e.x - q.x, e.z - q.z), st = Math.min(0.06, l), nx = q.x + ((e.x - q.x) / l) * st, nz = q.z + ((e.z - q.z) / l) * st; if (W.inHuis(nx, nz) || !W.stapNaar(q, nx, nz)) break; } }
    const l = d.lokaal(q.clone()); return { x: +l.x.toFixed(2), z: +l.z.toFixed(2), y: +l.y.toFixed(2), vloer: +(T.groep.position.y + T.y0).toFixed(2), boven: +(T.groep.position.y + T.HV + 0.1).toFixed(2), gras: +d.gy(l.x, l.z).toFixed(2) }; }, [pts, y]);
  const bij = (r, x, z, w = 0.15) => Math.abs(r.x - x) < w && Math.abs(r.z - z) < w;
  const info = await p.evaluate(() => { const s = window.__spel, d = s.W.domein, T = d.torenBinnen, DT = d.duiventil, k = T.groep.position, M = s.W.binnen.meubels;
    const plek = (o) => { const w = o.getWorldPosition(new s.THREE.Vector3()), l = d.lokaal(w); return [+l.x.toFixed(2), +l.z.toFixed(2)]; };
    return { TX: k.x, TZ: k.z, trap: T.TRAP, deur: T.DEUR, raam: T.RAAMB, y: DT.y, H: DT.H, voordeur: DT.voordeur, glasdeur: DT.glasdeur, achterdeur: DT.achterdeur, gang: DT.gang, entree: DT.entree,
      lamp: plek(M.lamp), tv: plek(M.tv), bankje: plek(M.bankje) }; });
  console.log("info", JSON.stringify(info));
  const dx = (info.voordeur.x0 + info.voordeur.x1) / 2;   // het midden van de voordeur (domein)
  // 1. de voordeur zit naast de toren, in het lage deel; waar eerst de deur zat, zit een raam
  moet(info.voordeur.x0 >= 4.1 && info.voordeur.x0 < 4.6, "de voordeur zit meteen naast de toren, in het lage deel (west)");
  moet(Math.abs(info.TX + info.raam.x - 1.7) < 0.5, "op de oude deurplek in de toren zit nu het raam");
  let r = await loop([[1.7, 1.6], [1.7, -1.0]], "grond"); console.log("oude deurplek", JSON.stringify(r)); moet(r.z > -0.05, "door het raam kun je niet naar binnen");
  // 2. door de voordeur naar binnen: je staat in de woonkamer (de entree), op de tegels
  r = await loop([[dx, 2.0], [dx, 0.6], [dx, -1.0]], "grond"); console.log("voordeur", JSON.stringify(r)); moet(bij(r, dx, -1.0) && Math.abs(r.y - r.vloer) < 0.05, "door de voordeur naar binnen, op de tegelvloer van de woonkamer");
  // 3. de indeling, gezien vanuit de deur (je kijkt naar achteren, -z; rechts = +x)
  moet(info.lamp[0] > dx + 0.3 && info.lamp[1] > -1.2, "direct rechts de schemerlamp");
  moet(info.tv[0] < dx - 0.2 && info.tv[1] < -0.5 && info.tv[1] > -2.6, "links de tv");
  moet(info.bankje[0] > dx + 0.3 && info.bankje[1] < info.lamp[1] - 0.4, "rechts het houten bankje (verder de kamer in dan de lamp)");
  const voet = info.TX + info.trap.x1, top = info.TX + info.trap.x0, trapZ = info.TZ + (info.trap.z0 + info.trap.z1) / 2, gdx = (info.glasdeur.x0 + info.glasdeur.x1) / 2;
  moet(trapZ < -3 && Math.abs(voet - dx) < 2.0, "recht voor je de trap (tegen de achtermuur)");
  moet(info.trap.op === -1 && top < voet, "de trap gaat links omhoog (naar het oosten)");
  moet(gdx > voet && gdx - voet < 2 && info.glasdeur.x0 > voet, "rechts naast de trap de glazen deur naar het gangetje");
  // 4. niet door muren en meubels
  r = await loop([[dx, -3.0], [7.5, -3.0]]); console.log("westmuur", JSON.stringify(r)); moet(r.x < info.entree.x1, "de westmuur van de entree is hard");
  r = await loop([[dx, -1.6], [3.0, -1.6]]); console.log("tv", JSON.stringify(r)); moet(r.x > 4.5, "niet door de tv en de muur van de toren");
  r = await loop([[dx, -1.9], [6.5, -1.9]]); console.log("bankje", JSON.stringify(r)); moet(r.x < 5.65, "niet door het bankje");
  r = await loop([[dx, -0.7], [6.5, -0.7]]); console.log("lamp", JSON.stringify(r)); moet(r.x < 5.5, "niet door de lamp");
  // 5. door de doorgang de kamer in de toren in, tot bij de bank; niet door de bank, niet door de voorgevel
  r = await loop([[dx, -2.65], [3.0, -2.65], [2.0, -2.0]]); console.log("doorgang", JSON.stringify(r)); moet(bij(r, 2.0, -2.0) && Math.abs(r.y - r.vloer) < 0.05, "door de doorgang de kamer in de toren in");
  r = await loop([[dx, -3.0], [2.6, -3.0]]); console.log("brede opening", JSON.stringify(r)); moet(r.x < 2.75 && Math.abs(r.y - r.vloer) < 0.05, "de entree en de toren zijn één kamer: vlak voor de trap loop je zo de toren in");
  r = await loop([[2.0, -2.0], [-1.0, -2.0]]); console.log("bank", JSON.stringify(r)); moet(r.x > 0.7, "niet door de bank");
  r = await loop([[1.7, -1.0], [1.7, 1.5]]); console.log("voorgevel", JSON.stringify(r)); moet(r.z < -0.3, "de voorgevel met het raam is van binnen ook dicht");
  // 6. de trap op (voet in het westen, boven in het oosten) en weer af
  r = await loop([[dx, -2.65], [3.0, -2.65], [info.TX + 1.55, info.TZ - 0.6], [info.TX + 1.55, info.TZ - 1.45], [info.TX - 0.72, info.TZ - 1.45], [info.TX - 0.72, info.TZ - 0.6]]); console.log("trap op", JSON.stringify(r));
  moet(Math.abs(r.y - r.boven) < 0.08 && bij(r, info.TX - 0.72, info.TZ - 0.6), "de trap op, bovenaan opzij de slaapkamer in");
  r = await loop([[info.TX - 0.72, info.TZ - 0.6], [info.TX - 0.72, info.TZ - 1.45], [info.TX + 1.55, info.TZ - 1.45], [info.TX + 1.55, info.TZ - 0.6]], "boven"); console.log("trap af", JSON.stringify(r));
  moet(Math.abs(r.y - r.vloer) < 0.08 && bij(r, info.TX + 1.55, info.TZ - 0.6), "de trap af, weer beneden");
  r = await loop([[info.TX + 0.3, info.TZ + 0.0], [info.TX + 0.3, info.TZ - 1.7]]); console.log("onder de trap", JSON.stringify(r)); moet(r.z > info.TZ - 1.2, "de planken onder de trap zijn hard");
  // 7. door de glazen deur het gangetje in; links de inham, rechts de gang (de keuken in), rechtdoor naar buiten
  r = await loop([[dx, -1.0], [gdx, -3.9], [gdx, -5.2]]); console.log("gangetje", JSON.stringify(r)); moet(bij(r, gdx, -5.2) && Math.abs(r.y - r.vloer) < 0.05, "door de glazen deur het gangetje in");
  r = await loop([[gdx, -5.2], [2.4, -5.3], [0.5, -5.3]]); console.log("inham", JSON.stringify(r)); moet(r.x < 2.6 && r.x > 2.0, "links de inham achter de trap (en daar houdt hij op)");
  r = await loop([[gdx, -5.2], [6.4, -5.05], [8.5, -5.05]]); console.log("gang", JSON.stringify(r)); moet(r.x > 8.3, "rechts de gang, door de doorgang de keuken in (Bob 6-12, stap 2; de keuken zelf: tools/keuken.cjs)");
  r = await loop([[gdx, -5.2], [gdx, -7.2]]); console.log("achterdeur", JSON.stringify(r)); moet(r.z < -6.6 && Math.abs(r.y - r.gras) < 0.35, "rechtdoor door de deur naar buiten, achter de duiventil");
  r = await loop([[gdx, -7.2], [gdx, -5.2], [gdx, -3.9], [dx, -1.0], [dx, 2.0]], "grond"); console.log("terug", JSON.stringify(r)); moet(r.z > 1.5, "en weer terug, door de woonkamer de voordeur uit");
  r = await loop([[3.0, -5.3], [3.0, -3.9]]); console.log("achtermuur toren", JSON.stringify(r)); moet(r.z < -4.6, "vanuit de inham niet door de achtermuur van de toren");
  // 8. beelden (BEELD=1): zelf één beeld tekenen en het canvas uitlezen
  if (process.env.BEELD) {
    const beeld = async (naam, oog, doel) => { if (process.env.BEELD !== "1" && !process.env.BEELD.split(",").includes(naam)) return; const png = await p.evaluate(([oog, doel]) => { const s = window.__spel, d = s.W.domein;
      s.renderer.setPixelRatio(1.5); s.spel.modus = "kijk"; s.camera.position.copy(d.wereld(...oog)); s.camera.lookAt(d.wereld(...doel)); s.camera.updateMatrixWorld(true);
      s.spel.geenBeeld = true; s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); }, [oog, doel]);
      require("fs").writeFileSync(`${UIT}/${naam}.png`, Buffer.from(png.split(",")[1], "base64")); console.log("beeld", `${UIT}/${naam}.png`, new Date().toLocaleTimeString()); };
    const y = info.y;
    await beeld("buiten", [3.6, y + 2.6, 9.5], [3.0, y + 1.8, -1.0]);
    await beeld("binnenkomen", [dx + 0.45, y + 1.6, -0.75], [dx - 1.7, y + 1.2, -4.1]);   // net binnen: links de tv, rechts lamp en bankje, voor je de trap en de glazen deur
    await beeld("entree", [dx, y + 1.6, -0.45], [dx - 0.6, y + 1.0, -4.3]);
    await beeld("kamer", [5.6, y + 1.6, -3.9], [0.5, y + 1.1, -1.0]);
    await beeld("toren", [1.2, y + 1.6, -1.0], [5.6, y + 1.1, -3.6]);   // vanuit de toren: de brede opening, de entree, de voordeur
    await beeld("gang", [gdx - 0.2, y + 1.6, -4.75], [6.8, y + 1.0, -5.6]);
    await beeld("gang-oost", [6.4, y + 1.6, -5.2], [2.0, y + 1.0, -5.3]); }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
