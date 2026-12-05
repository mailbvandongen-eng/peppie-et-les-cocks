// node tools/onthaakmat-af.cjs [--beeld] — (Bob 4-12) de onthaakmat afmaken: de mat natgooien met een emmer, de foto door Nicole of Jan als er
// geen maat is, het fotoboekje (tikken en de controller), en bij het snel terugzetten de handschoen en de lange onthaaktang.
// Alles via de echte knoppen (invoer.Atik / Btik, een nep-controller) en de echte lus, zonder beeld (spel.geenBeeld).
// Met --beeld: twee beelden in <tmp>/lot/onthaakmat-af (de mat wordt natgegooid; handschoen en tang bij de bek).
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const BEELD = process.argv.includes("--beeld"), UIT = BEELD ? uitmap("onthaakmat-af") : null;
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 800, height: 450 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fout++; });
  p.on("console", (m) => { if (m.type() === "error" || /onthaakmat|foto:/.test(m.text())) console.log("CONSOLE", m.text().slice(0, 200)); });
  await p.addInitScript(() => { const knoppen = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__pad = { id: "nep (STANDARD GAMEPAD)", index: 0, connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons: knoppen, timestamp: 0 };
    navigator.getGamepads = () => [window.__pad, null, null, null]; });
  await p.goto("http://spel.test/?snel&kamer=test-mat2", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1500000 });
  await p.evaluate(async () => { const s = window.__spel; s.spel.geenBeeld = true; s.spel.vasteDt = 0.1; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    s.W.samen.af?.(); window.__gestuurd = []; s.W.samen.spul = (id, w) => window.__gestuurd.push([id, w]); });
  const stap = (n, knop = null, tot = null) => p.evaluate(([n, knop, tot]) => { const s = window.__spel; s.spel.geenBeeld = true; s.spel.vasteDt = 0.1; const f = tot ? new Function("s", "W", "M", `return (${tot})`) : null; let i = 0;
    for (; i < n; i++) { if (i === 0 && knop) s.invoer[knop + "tik"] = true; s.lus("test"); if (f && f(s, s.W, s.W.mat.M)) break; } return i; }, [n, knop, tot]);
  const kijk = (code) => p.evaluate(new Function(`const s = window.__spel, W = s.W, M = W.mat?.M, T = s.THREE; return (${code});`));
  const knopB = () => p.evaluate(() => { const e = document.querySelector("#knopB"); return e && !e.hidden ? e.getAttribute("aria-label") : "-"; });
  const pad = (i) => p.evaluate((i) => { const s = window.__spel, P = window.__pad; P.buttons[i].pressed = true; s.lus("test"); P.buttons[i].pressed = false; s.lus("test"); }, i);
  const beeld = async (naam, code) => { if (!BEELD) return; const png = await p.evaluate(new Function(`const s = window.__spel, W = s.W, M = W.mat.M, T = s.THREE; ${code}; s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png");`));
    require("fs").writeFileSync(`${UIT}/${naam}.png`, Buffer.from(png.split(",")[1], "base64")); console.log("beeld", `${UIT}/${naam}.png`); };

  moet(await kijk("!!W.mat && !!W.mat.tang"), "de mat en de onthaaktang zijn geladen");
  const ALLEEN4 = process.env.DEEL === "4";   // DEEL=4: alleen het snel terugzetten (handschoen en tang)
  if (!ALLEEN4) {
  // ---------- 1. natmaken ----------
  await kijk("(M.u = W.mat.__.L, M.open = true, W.mat.vorm(), 1)");
  const em = await kijk(`(() => { const d = W.fys.dingen.find((d) => d.soort === "emmer"); if (!d) return false; const c = W.mat.o.localToWorld(new T.Vector3(0, 0, -1.5)); s.loop.pos.set(c.x, W.vloer(c.x, c.z), c.z); s.loop.yaw = W.mat.o.rotation.y; W.fys.pak(d); return d.id; })()`);
  moet(!!em, `een emmer in je handen (${em})`);
  await stap(2); const kb = await knopB(); console.log("knop B met de emmer bij de mat:", kb);
  moet(kb === "Natmaken", "met een emmer bij de open mat: B = Natmaken");
  const droog = await kijk("[W.mat.o.children[0].material[0].color.getHSL({}).l, W.mat.o.children[0].material[0].roughness]");
  await stap(6, "B");
  moet(await kijk("M.natT != null && W.fys.haal > 0.3"), "je tilt de emmer op");
  await beeld("natmaken", `const c = W.mat.o.localToWorld(new T.Vector3(0.9, 0, -0.6)); s.camera.position.copy(c).add(new T.Vector3(0, 1.6, 0)).addScaledVector(new T.Vector3(Math.cos(W.mat.o.rotation.y), 0, -Math.sin(W.mat.o.rotation.y)), 1.8); s.camera.lookAt(W.mat.o.localToWorld(new T.Vector3(0, 0.4, -0.9))); s.zon.target.position.copy(c); s.zon.position.copy(c).add(new T.Vector3(40, 70, 25))`);
  await stap(20, null, "M.natT == null");
  const nat = await kijk("[W.mat.o.children[0].material[0].color.getHSL({}).l, W.mat.o.children[0].material[0].roughness, M.nat, W.fys.vast?.soort ?? null]");
  console.log("droog", droog, "nat", nat);
  moet(nat[2] > 0.6 && nat[0] < droog[0] * 0.8 && nat[1] < droog[1] * 0.6, "de mat is nat: donkerder en glanzender");
  moet(nat[3] === "emmer", "de emmer zit nog in je handen");
  moet(await kijk("window.__gestuurd.filter((g) => g[0] === 'onthaakmat').pop()?.[1][6] === 1"), "de anderen horen dat hij nat is");
  await kijk("(W.fys.laatLos(false, s.loop.yaw), 1)"); await stap(3);
  moet((await kijk("W.mat.natActie(s.loop.pos, { soort: 'krukje' })")) === null, "met iets anders dan een emmer: geen Natmaken");
  // ---------- 2. de foto, zonder maten: Nicole of Jan ----------
  await kijk("(W.maten().forEach((w) => { w.__weg = w.weg; w.weg = true; }), 1)");
  await p.evaluate(async () => { await window.__spel.W.spullen.zwembad.neem({ soort: "Meerval", lengte: 1.35 }); });
  await kijk(`(() => { const c = W.mat.o.localToWorld(new T.Vector3(-0.3, 0, -0.3)); s.loop.pos.set(c.x, W.vloer(c.x, c.z), c.z); return 1; })()`);
  await stap(2); await stap(30, "A", "M.fase === 'ligt'"); moet(await kijk("M.fase === 'ligt'"), "de vis ligt op de natte mat");
  await kijk("(M.klapT = 99, 1)"); await stap(1, "A"); moet(await kijk("M.gemeten"), "gemeten");
  await kijk("(M.klapT = 99, 1)"); await stap(1, "A");
  const fg = await kijk("({ fase: M.fase, naam: M.fotograaf?.m.naam ?? null, bewoner: !!M.fotograaf?.bewoner })"); console.log("fotograaf", JSON.stringify(fg));
  moet(fg.fase === "foto" && fg.bewoner && /jan|nicole/i.test(fg.naam ?? ""), "geen maat in de buurt: Nicole of Jan komt de foto maken");
  await kijk("(M.fotograaf.g.position.copy(W.mat.__.fotoPlek()).add(new T.Vector3(1.2, 0, 0.6)), 1)");   // (de test is traag: ze staat er al bijna)
  const nf = await stap(120, null, "M.fase === 'ligt'");
  const fo = await kijk("({ n: W.mat.fotos.length, fase: M.fase, vrij: W.bewonersLijst.every((w) => !w.helpt), knop: !document.querySelector('#fotoKnop').hidden })"); console.log("foto", JSON.stringify(fo), "na", nf, "stappen");
  moet(fo.n === 1 && fo.fase === "ligt" && fo.vrij, "de foto is gemaakt, de bewoner gaat weer haar/zijn eigen gang");
  moet(fo.knop, "de knop van het fotoboekje staat er");
  // ---------- 3. het fotoboekje ----------
  await kijk("(W.mat.fotos.unshift({ url: null, vis: { soort: 'Karper', lengte: 0.82 }, t: Date.now() - 6e4 }), 1)");
  await p.evaluate(() => document.querySelector("#fotoKnop").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true })));
  const b1 = await kijk("({ open: W.mat.boek.isOpen, i: W.mat.boek.i, lengte: W.mat.__.boekEl.querySelector('.lengte').textContent, stippen: W.mat.__.boekEl.querySelectorAll('.stippen i').length })"); console.log("boek", JSON.stringify(b1));
  moet(b1.open && b1.i === 1 && b1.lengte === "1,35 m" && b1.stippen === 2, "tik op het boek: het opent op de laatste foto (de lengte eronder)");
  await p.evaluate(() => document.querySelector("#matBoek").dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 30, clientY: 200 })));
  moet(await kijk("W.mat.boek.i === 0 && W.mat.__.boekEl.querySelector('.lengte').textContent === '82 cm'"), "tik links: de vorige foto");
  await p.evaluate(() => document.querySelector("#matBoek .dicht").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  moet(await kijk("!W.mat.boek.isOpen"), "✕: dicht");
  // met de controller: ≡, het boek in het menu, kiezen; ← → bladeren, B = dicht
  await pad(9); const tegels = await p.evaluate(() => [...document.querySelectorAll("#padMenu .tegel")].map((t) => t.getAttribute("aria-label"))); console.log("controllermenu:", tegels.join(", "));
  const ib = tegels.indexOf("Fotoboekje"); moet(ib >= 0, "het controllermenu heeft het fotoboekje");
  for (let i = 0; i < ib; i++) await pad(15); await pad(0);
  moet(await kijk("W.mat.boek.isOpen && W.mat.boek.i === 1"), "controller: A op het boek opent het");
  await pad(14); moet(await kijk("W.mat.boek.i === 0"), "controller: ← = vorige foto");
  await pad(15); moet(await kijk("W.mat.boek.i === 1 && W.mat.boek.isOpen"), "controller: → = volgende foto");
  await pad(1); moet(await kijk("!W.mat.boek.isOpen"), "controller: B = dicht");
  await kijk("(W.fotoTest = W.mat.fotos.shift(), 1)");
  // ---------- 4. snel terugzetten: handschoen en onthaaktang ----------
  await kijk("(W.maten().forEach((w) => { w.weg = w.__weg; }), 1)");
  await kijk("(M.klapT = 99, 1)"); await stap(20, "B", "!M.vis && !M.fase");
  } else await p.evaluate(async () => { await window.__spel.W.spullen.zwembad.neem({ soort: "Meerval", lengte: 1.35 }); });
  moet(await kijk("!M.vis && W.spullen.zwembad.inHand?.lengte === 1.35"), "verlaat: de vis weer in je handen");
  await kijk(`(() => { s.loop.pos.copy(W.steiger.midden); s.loop.pos.y = W.vloer(s.loop.pos.x, s.loop.pos.z); return 1; })()`);
  await stap(2); await stap(1, "B"); moet(await kijk("M.fase === 'terug'"), "terug: knielen aan de rand");
  await stap(17);
  const tg = await kijk(`(() => { const T_ = M.terug, v = T_.vis, bek = v.g.position.clone().addScaledVector(new T.Vector3(0, 0, 1).applyQuaternion(v.g.quaternion), v.v.lengte * 0.47), punt = W.mat.tang.localToWorld(new T.Vector3(0, 0, 0.29)),
    hs = s.peppie.m.handschoen?.L ?? [], hand = s.peppie.m.plek("DEF-handL"), vp = new T.Vector3(); let n = 0, som = 0; for (const d of hs) { if (!d.hs.visible) continue; const c = d.hs.geometry.attributes.position.count; n += c; for (let i = 0; i < c; i += 37) { d.hs.getVertexPosition(i, vp).applyMatrix4(d.hs.matrixWorld); som = Math.max(som, vp.distanceTo(hand)); } }
    return { t: +T_.t.toFixed(1), tang: W.mat.tang.visible, tip: +punt.distanceTo(bek).toFixed(3), greep: +W.mat.tang.position.distanceTo(s.peppie.m.plek("DEF-handR")).toFixed(3), handschoen: hs.some((d) => d.hs.visible), punten: n, verst: +som.toFixed(3), handL: +hand.distanceTo(bek).toFixed(3), armL: +(s.peppie.m.plek("DEF-upper_armL").distanceTo(s.peppie.m.plek("DEF-forearmL")) + s.peppie.m.plek("DEF-forearmL").distanceTo(hand)).toFixed(3), schouderL: +s.peppie.m.plek("DEF-upper_armL").distanceTo(bek).toFixed(3), schouderR: +s.peppie.m.plek("DEF-upper_armR").distanceTo(bek).toFixed(3), handR: +s.peppie.m.plek("DEF-handR").distanceTo(bek).toFixed(3), visser: +s.loop.pos.distanceTo(bek).toFixed(2), bekY: +bek.y.toFixed(2), vis: +T_.vis.g.position.distanceTo(s.loop.pos).toFixed(2) }; })()`);
  console.log("terug", JSON.stringify(tg));
  moet(tg.tang && tg.tip < 0.12, "de onthaaktang in de andere hand, met de punt bij de bek");
  moet(tg.greep < 0.13, "de tang zit in de hand");
  moet(tg.handschoen && tg.punten > 150 && tg.verst < 0.3, "de handschoen zit om de hand"); moet(tg.handL < 0.2, "de hand met de handschoen bij de bek");
  await beeld("handschoen-tang", `const v = M.terug.vis, c = s.peppie.m.plek("DEF-handL").lerp(s.peppie.m.plek("DEF-handR"), 0.5); const y = s.loop.yaw; s.camera.position.copy(c).add(new T.Vector3(Math.sin(y + 1.3) * 1.5, 1.0, Math.cos(y + 1.3) * 1.5)); s.camera.lookAt(c.clone().add(new T.Vector3(0, 0.2, 0))); s.zon.target.position.copy(c); s.zon.position.copy(c).add(new T.Vector3(40, 70, 25))`);
  await stap(40, null, "!M.fase");
  moet(await kijk("!M.fase && !W.mat.tang.visible && !(s.peppie.m.handschoen?.L ?? []).some((d) => d.hs.visible)"), "losgelaten: tang weg, handschoen uit");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
