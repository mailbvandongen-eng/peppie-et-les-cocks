// node tools/onthaakmat.cjs [--beeld] — (Bob 4-12) de onthaakmat: uitrollen, een meerval erop, meten, staartklap, foto, weer oppakken,
// oprollen, meenemen en neerleggen, en snel terugzetten vanaf de steiger. Alles via de echte knoppen (invoer.Atik / Btik) en de echte lus.
// Met --beeld: twee beelden in <tmp>/lot/onthaakmat (de vis op de mat met de visser en een maat; de half uitgerolde mat).
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const BEELD = process.argv.includes("--beeld"), UIT = BEELD ? uitmap("onthaakmat") : null;
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 800, height: 450 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fout++; });
  p.on("console", (m) => { if (m.type() === "error" || /onthaakmat|foto:/.test(m.text())) console.log("CONSOLE", m.text().slice(0, 200)); });
  await p.goto("http://spel.test/?snel&kamer=test-mat", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1500000 });
  await p.evaluate(async () => { const s = window.__spel; s.spel.geenBeeld = true; s.spel.vasteDt = 0.1; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    s.W.samen.af?.(); window.__gestuurd = []; s.W.samen.spul = (id, w) => window.__gestuurd.push([id, w]); });   // niet naar de echte server; wel bijhouden wat er gestuurd wordt
  // n stappen van de echte lus (hooguit 300 per evaluate); knop = "A" of "B" in de eerste stap; tot = stop zodra dit waar is
  const stap = (n, knop = null, tot = null) => p.evaluate(([n, knop, tot]) => { const s = window.__spel; s.spel.geenBeeld = true; s.spel.vasteDt = 0.1; const f = tot ? new Function("s", "W", "M", `return (${tot})`) : null; let i = 0;
    for (; i < n; i++) { if (i === 0 && knop) s.invoer[knop + "tik"] = true; s.lus("test"); if (f && f(s, s.W, s.W.mat.M)) break; } return i; }, [n, knop, tot]);
  const kijk = (code) => p.evaluate(new Function(`const s = window.__spel, W = s.W, M = W.mat?.M, T = s.THREE; return (${code});`));
  const knoppen = () => p.evaluate(() => ["#knopA", "#knopB"].map((k) => { const e = document.querySelector(k); return e && !e.hidden ? e.getAttribute("aria-label") : "-"; }).join(" | "));

  moet(await kijk("!!W.mat && M.u === 0 && !M.open"), "de mat ligt er, opgerold");
  console.log("plek", await kijk(`(() => { const r = W.mat.__.rolPunt(), l = W.domein.lokaal(r.clone()); return [l.x.toFixed(1), l.z.toFixed(1), W.mat.__.past(W.mat.o.localToWorld(new T.Vector3(0, 0, W.mat.__.Z0)), W.mat.o.rotation.y)]; })()`));
  // naast de rol gaan staan
  await kijk(`(() => { const r = W.mat.__.rolPunt(), f = new T.Vector3(Math.sin(W.mat.o.rotation.y), 0, Math.cos(W.mat.o.rotation.y)); s.loop.pos.copy(r).addScaledVector(f, -0.7); s.loop.pos.y = W.vloer(s.loop.pos.x, s.loop.pos.z); s.loop.yaw = W.mat.o.rotation.y; return 1; })()`);
  await stap(2); console.log("knoppen bij de rol:", await knoppen());
  moet((await kijk("W.spullen.acties(s.loop.pos).A?.tekst")) === "Uitrollen", "bij de rol: A = Uitrollen");
  await stap(40, "A", "!M.rol && M.open");
  moet(await kijk("M.open && Math.abs(M.u - W.mat.__.L) < 1e-6"), "uitgerold: helemaal open");
  const vl = await kijk(`(() => { const c = W.mat.o.localToWorld(new T.Vector3(0, 0, 0)); return [W.vloer(c.x, c.z) - W.hoogte(c.x, c.z), W.mat.o.children[0].geometry.boundingSphere.radius]; })()`);
  moet(vl[0] > 0.004 && vl[0] < 0.02, `de mat is vloer: ${(vl[0] * 100).toFixed(1)} cm boven het gras`); moet(vl[1] > 1.3 && vl[1] < 1.6, `open is hij 2,60 x 1,25 m (straal ${vl[1].toFixed(2)})`);
  moet(await kijk("W.mat.o.children[0].geometry.attributes.position.array.every(Number.isFinite)"), "geen NaN in de punten van de mat");
  moet((await kijk("window.__gestuurd.filter((g) => g[0] === 'onthaakmat').length")) >= 1, "de anderen horen dat hij open ligt (steigertalk)");
  moet(await kijk("(() => { const g = window.__gestuurd.filter((g) => g[0] === 'onthaakmat').pop()[1], k = W.mat.o.localToWorld(new T.Vector3(0, 0, W.mat.__.Z0)); return Math.hypot(g[0] - k.x, g[1] - k.z) < 0.01 && g[3] === 1; })()"), "ze krijgen het kopeinde en 'open' (dan ligt hij bij hen op dezelfde plek)");

  // een meerval van 1,95 m in je handen, op de mat
  await p.evaluate(async () => { const s = window.__spel; await s.W.spullen.zwembad.neem({ soort: "Meerval", lengte: 1.95 }); });
  await kijk(`(() => { const c = W.mat.o.localToWorld(new T.Vector3(-0.3, 0, -0.3)); s.loop.pos.set(c.x, W.vloer(c.x, c.z), c.z); return 1; })()`);
  await stap(2); console.log("knoppen met de vis op de mat:", await knoppen());
  await stap(30, "A", "M.fase === 'ligt'");
  moet(await kijk("M.fase === 'ligt' && !W.spullen.zwembad.inHand && !!M.vis"), "op de mat: de vis ligt erop, niet meer in je handen");
  const ligt = await kijk(`(() => { const l = W.mat.o.worldToLocal(M.vis.g.position.clone()); const k = s.peppie.g.position.distanceTo(M.plek.clone().setY(s.peppie.g.position.y)); return { x: +l.x.toFixed(2), y: +l.y.toFixed(2), z: +l.z.toFixed(2), knielt: s.peppie.m.huidig, k: +k.toFixed(2), helper: M.helper?.m.naam ?? null }; })()`);
  console.log("vis op de mat", JSON.stringify(ligt));
  moet(Math.abs(ligt.z - (-1.25 + 0.975)) < 0.05 && ligt.x > 0 && ligt.x < 0.45, "de bek bij de 0 van het lint, naast het lint");
  moet(await kijk("M.vis.g.visible && M.vis.g.parent === s.scene && M.vis.g.children[0].getWorldPosition(new T.Vector3()).distanceTo(M.vis.g.position) < 0.01"), "de vis is te zien, echt op de mat (niet waar hij in je handen zat)");
  moet(/Crouch/.test(ligt.knielt) && ligt.k < 0.2, "de visser knielt achter de vis");
  moet(!!ligt.helper, "een reus (1,95 m): er komt een maat helpen");
  await kijk("(M.helper.g.position.copy(s.loop.pos).add(new T.Vector3(0.8, 0, 0.8)), 1)");   // (de test is traag: de maat staat er al bijna)
  await stap(40, null, "M.helper && M.helper.m.huidig && /Crouch/.test(M.helper.m.huidig)");
  moet(await kijk("!!M.helper && /Crouch/.test(M.helper.m.huidig)"), "de maat knielt naast je");
  // meten
  await kijk("(M.klapT = 99, 1)");
  await stap(1, "A");
  moet(await kijk("M.gemeten && !!M.label && M.label.parent === s.scene"), "meten: de lengte staat kort bij de staart");
  if (BEELD) { const png = await p.evaluate(() => { const s = window.__spel, W = s.W, M = W.mat.M, T = s.THREE, c = M.vis.g.position, f = new T.Vector3(Math.sin(W.mat.o.rotation.y + 1.2), 0, Math.cos(W.mat.o.rotation.y + 1.2));
      s.camera.position.copy(c).addScaledVector(f, 2.3).add(new T.Vector3(0, 1.9, 0)); s.camera.lookAt(c.clone().add(new T.Vector3(0, 0.15, 0))); s.zon.target.position.copy(c); s.zon.position.copy(c).add(new T.Vector3(40, 70, 25));
      s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); });
    require("fs").writeFileSync(`${UIT}/vis-op-de-mat.png`, Buffer.from(png.split(",")[1], "base64")); console.log("beeld", `${UIT}/vis-op-de-mat.png`); }
  // de staartklap
  await kijk("(M.klapT = 0, 1)"); await stap(3);
  moet(await kijk("M.fase === 'klap' && /Knockback/.test(s.peppie.m.huidig)"), "staartklap: je valt achterover");
  await stap(30, null, "M.fase === 'ligt'"); moet(await kijk("M.fase === 'ligt'"), "na de klap kniel je weer");
  // de foto
  await kijk("(M.klapT = 99, 1)");
  await stap(1, "A"); moet(await kijk("M.fase === 'foto'"), "foto: een maat komt de foto maken");
  await stap(1); await kijk("(M.fotograaf && M.fotograaf.g.position.copy(W.mat.__.fotoPlek()).add(new T.Vector3(0.6, 0, 0.4)), 1)");   // (de test is traag: hij staat er al bijna)
  const n = await stap(80, null, "M.fase === 'ligt'");
  const fo = await kijk("({ n: W.mat.fotos.length, fase: M.fase, maat: M.fotograaf?.m.naam ?? null })"); console.log("foto", JSON.stringify(fo), "na", n, "stappen");
  moet(fo.n === 1 && fo.fase === "ligt", "de foto is gemaakt, de fotograaf is weer weg");
  // verlaat
  await kijk("(M.klapT = 99, 1)");
  await stap(20, "B", "!M.vis && !M.fase");
  moet(await kijk("!M.vis && W.spullen.zwembad.inHand?.lengte === 1.95 && !M.helper"), "verlaat: de vis weer in je handen, de maat gaat terug");
  // de vis terug van de steiger (snel terugzetten)
  await kijk(`(() => { s.loop.pos.copy(W.steiger.midden); s.loop.pos.y = W.vloer(s.loop.pos.x, s.loop.pos.z); return 1; })()`);
  await stap(2); console.log("knoppen op de steiger met de vis:", await knoppen());
  await stap(1, "B"); moet(await kijk("M.fase === 'terug'"), "terug: knielen aan de rand");
  await stap(20); const tr = await kijk("({ y: M.terug?.vis.g.position.y, nat: W.inWater(M.terug?.vis.g.position.x, M.terug?.vis.g.position.z), knielt: s.peppie.m.huidig })"); console.log("terug", JSON.stringify(tr));
  moet(tr.nat && tr.y < 0.05, "de vis ligt in het water, de kop naar de kant");
  await stap(40, null, "!M.fase"); moet(await kijk("!M.fase && !W.spullen.zwembad.inHand"), "losgelaten: hij zwemt weg");
  // oprollen, meenemen, ergens anders neerleggen
  await kijk(`(() => { const c = W.mat.o.localToWorld(new T.Vector3(0, 0, 1.0)); s.loop.pos.set(c.x, W.vloer(c.x, c.z), c.z); return 1; })()`);
  await stap(2); moet((await kijk("W.spullen.acties(s.loop.pos).A?.tekst")) === "Oprollen", "op de mat: A = Oprollen");
  await stap(40, "A", "!M.rol && !M.open"); moet(await kijk("!M.open && M.u === 0"), "opgerold");
  await kijk(`(() => { const r = W.mat.__.rolPunt(); s.loop.pos.set(r.x + 0.5, W.vloer(r.x + 0.5, r.z), r.z); return 1; })()`);
  await stap(2); await stap(1, "B"); moet(await kijk("M.draagt"), "meenemen: je draagt de rol");
  const van = await kijk("[W.mat.o.position.x, W.mat.o.position.z]");
  await kijk(`(() => { s.loop.pos.x += 3; s.loop.pos.y = W.vloer(s.loop.pos.x, s.loop.pos.z); return 1; })()`); await stap(3);
  const naar = await kijk("[W.mat.o.position.x, W.mat.o.position.z]"); moet(Math.hypot(naar[0] - van[0], naar[1] - van[1]) > 2, "de rol gaat met je mee");
  await stap(1, "A"); moet(await kijk("!M.draagt && !M.open"), "neerleggen: hij ligt weer opgerold");
  // samen spelen: een ander legt hem open neer met een vis erop
  await p.evaluate(async () => { const s = window.__spel, W = s.W, r = W.mat.__.rolPunt(); await W.mat.vanAnder([r.x, r.z, W.mat.o.rotation.y, 1, 0, 2.1]); });
  moet(await kijk("M.open && M.vis?.ander && M.vis.v.lengte === 2.1"), "van een ander: open, met zijn vis erop");
  if (BEELD) { await kijk("(M.vis.g.removeFromParent(), M.vis = null, M.u = 1.1, W.mat.vorm(), 1)");
    const png = await p.evaluate(() => { const s = window.__spel, W = s.W, T = s.THREE, c = W.mat.o.localToWorld(new T.Vector3(0, 0, -0.4)), f = new T.Vector3(Math.sin(W.mat.o.rotation.y + 2.2), 0, Math.cos(W.mat.o.rotation.y + 2.2));
      s.camera.position.copy(c).addScaledVector(f, 2.2).add(new T.Vector3(0, 1.1, 0)); s.camera.lookAt(c); s.zon.target.position.copy(c); s.zon.position.copy(c).add(new T.Vector3(40, 70, 25));
      s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); });
    require("fs").writeFileSync(`${UIT}/half-uitgerold.png`, Buffer.from(png.split(",")[1], "base64")); console.log("beeld", `${UIT}/half-uitgerold.png`); }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
