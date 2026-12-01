// De scenario's van de waakhond: korte stukjes spel, elk met een eigen vast zaadje voor de willekeur.
// Draait in de pagina (na pagina.js). Elk scenario begint met kiesSpeler + start("vrij") en speelt dan alleen met invoer:
// de stuurknop (loopNaar/vaarNaar zetten invoer.x/y), knop A/B (knop), slaan (invoer.slaTik) en rennen (invoer.ren).
// moment() = nu ook de zware metingen (lijf, voorwerpen); die lopen verder elke seconde vanzelf.
(() => {
  const H = window.__waak, sc = H.scenarios;
  const plat = (p) => { const q = p.clone(); q.y = 0; return q; };
  const naast = (S, doel, af) => { const p = S.loop.pos, d = plat(p).sub(plat(doel)); if (d.length() < 1e-3) d.set(1, 0, 0); return plat(doel).addScaledVector(d.normalize(), af); };

  // 1. vrij rondlopen over gras, steigers, de tegelrand en het terras van het zwembad (en het stenen terras)
  sc.rondlopen = { zaad: 101, speler: "paul", async doe({ S, W, L, wacht, loopNaar, moment, snel }) {
    const d = W.domein, ZB = d.zwembad, st = (n) => d.steigers.find((s) => s.naam === n), SM = st("midden"), SL = st("links");
    const xW = ZB.x - ZB.b / 2 - 0.85, xO = ZB.x + ZB.b / 2 + 0.85, zV = ZB.z - ZB.d / 2 - 2.0, zA = ZB.z + ZB.d / 2 + 0.85;
    const route = [["gras", L(-2, 5)], ["stenen terras", L(-8.4, 1.5)], ["gras bij de middelste steiger", L(SM.x, SM.z0 - 2.5)], ["middelste steiger", L(SM.x, SM.z0 + 0.3)], ["kop van de middelste steiger", L(SM.x, SM.z0 + 1.5)],
      ["gras", L(SM.x + 2, SM.z0 - 3)], ["tegelterras zwembad", L(xW, zV)], ["tegelrand west", L(xW, zA)], ["tegelrand noord", L(xO - 1.5, zA)], ["gras bij de linker steiger", L(SL.x, SL.z0 - 2)], ["linker steiger", L(SL.x, SL.z0 + 0.6)],
      ["terug over het gras (rennend)", L(SL.x - 6, SL.z0 - 6), true], ["tegelterras oost (rennend)", L(ZB.x + 2, zV), true], ["tuin", plat(W.tuin), true]];
    for (const [wat, p, ren] of snel ? route.filter((_, i) => i % 2 === 0) : route) { await loopNaar(p, { wat, ren, max: 30 }); moment(); await wacht(snel ? 0.3 : 0.8); }
  } };

  // 2. een krat oppakken, ermee rennen en gooien
  sc.krat = { zaad: 202, speler: "paul", async doe({ S, W, wacht, loopNaar, knop, moment, notitie }) {
    const kratten = W.fys.dingen.filter((x) => x.soort === "krat"); if (!kratten.length) { notitie("geen krat gevonden in W.fys.dingen"); return; }
    const p0 = S.loop.pos, k = kratten.sort((a, b) => a.g.position.distanceTo(p0) - b.g.position.distanceTo(p0))[0];
    await loopNaar(naast(S, k.g.position, 0.85), { wat: "het krat", max: 40 }); await loopNaar(naast(S, k.g.position, 0.7), { r: 0.15, max: 3 });
    if (!(await knop("A", "Pak op"))) return; await wacht(0.5); moment();
    const t = W.huis.u.clone().multiplyScalar(-1);   // van de rivier af
    await loopNaar(plat(S.loop.pos).addScaledVector(t, 3), { wat: "3 m lopen met het krat" }); moment();
    await loopNaar(plat(S.loop.pos).addScaledVector(t, 7), { ren: true, wat: "7 m rennen met het krat" }); moment();
    if (!(await knop("B", "Gooien"))) return; await wacht(0.3); moment(); await wacht(3); moment(); await wacht(2);
  } };

  // 3. Wim aan de picknicktafel klappen geven, weglopen, wachten tot hij terug zit (de eerste bug: Wim op de grond naast de bank)
  sc.wim = { zaad: 303, speler: "paul", async doe({ S, W, T, wacht, tot, loopNaar, moment, notitie }) {
    const wim = S.C.wim; if (!wim.zit) notitie("Wim zit aan het begin niet");
    const tafel = new T.Box3().setFromObject(W.tafel).getCenter(new T.Vector3()), p = wim.g.position.clone(), weg = plat(p).sub(plat(tafel)).normalize();
    await loopNaar(plat(p).addScaledVector(weg, 0.9), { wat: "naast Wim", r: 1.3, max: 40 });   /* (2-12) r 1,3: aan het eind van de bank kwam hij er niet dichter bij en sloeg hij in de lucht */
    S.loop.yaw = Math.atan2(wim.g.position.x - S.loop.pos.x, wim.g.position.z - S.loop.pos.z);   // naar Wim toe kijken
    for (let i = 0; i < 4 && !wim.vecht; i++) { S.invoer.slaTik = true; await wacht(0.6); }
    if (!wim.vecht) notitie("Wim is na drie klappen niet aan het vechten"); moment();
    await wacht(1.5); moment();
    const vlucht = plat(S.loop.pos).addScaledVector(W.huis.u, -14);   // van de rivier af, het gras op
    await loopNaar(vlucht, { ren: true, wat: "weg van Wim (14 m het gras op)", max: 15 }); moment();
    const terug = await tot(() => wim.zit && !wim.terugLoop && !wim.vecht, 70);
    if (!terug) notitie(`Wim is na 70 s niet terug op zijn plek (zit=${wim.zit}, vecht=${!!wim.vecht}, terugLoop=${!!wim.terugLoop})`);
    moment(); await wacht(4); moment();
  } };

  // 4. in de bellyboat stappen, varen, tegen een andere boot aan, uitstappen (de tweede bug: zithouding op het water zonder boot)
  sc.boot = { zaad: 404, speler: "paul", async doe({ S, W, V, wacht, loopNaar, vaarNaar, knop, moment, notitie, lokaal }) {
    const eb = S.eigenBoot(), d = W.domein, u = W.huis.u; const bp = eb.b.position.clone(), l = d.lokaal(V(bp.x, 0, bp.z));
    await loopNaar(plat(d.wereld(l.x, 0, d.oeverZ(l.x) + 0.1)), { wat: "de kant bij de eigen bellyboat", max: 40 });
    if (!(await knop("A", "Instappen"))) return; await wacht(1); moment();
    if (S.spel.modus !== "belly") { notitie("instappen lukte niet: modus " + S.spel.modus); return; }
    await vaarNaar(plat(bp).addScaledVector(u, 9), { wat: "9 m de rivier op", max: 25 }); moment();
    // de dichtstbijzijnde andere aangemeerde bellyboat: daar vaar je tegenaan
    const scene = S.peppie.g.parent;
    const bb = scene.children.filter((o) => o.getObjectByName?.("stang") && o.visible && o !== eb.b && o.position.distanceTo(S.belly.pos) > 1.2);
    const doel = bb.sort((a, b) => a.position.distanceTo(bp) - b.position.distanceTo(bp))[0];
    if (!doel) { notitie("geen andere bellyboat gevonden om tegenaan te varen"); return; }
    await vaarNaar(plat(doel.position), { r: 1.6, max: 18, wat: "tegen de boot bij " + lokaal(doel.position).join(", ") }); moment();
    for (let i = 0; i < 2 * 30; i++) { S.invoer.y = 1; await wacht(1 / 30); } S.invoer.y = 0; moment(); await wacht(1.5); moment();
    await vaarNaar(plat(bp).addScaledVector(u, 2.5), { wat: "terug naar de kant", max: 30, gas: 0.7 }); await wacht(1);
    if (!(await knop("B", "Uitstappen"))) { await vaarNaar(plat(bp).addScaledVector(u, 1.2), { r: 0.8, max: 15, gas: 0.5 }); if (!(await knop("B", "Uitstappen"))) return; }
    await wacht(2); moment();
  } };

  // 5. pellets op het gras gooien en wachten (kippen en teckels komen eten)
  sc.pellets = { zaad: 505, speler: "paul", async doe({ S, W, T, wacht, loopNaar, knop, moment }) {
    const zak = W.spullen.zak.getWorldPosition(new T.Vector3()), u = W.huis.u;
    await loopNaar(plat(zak).addScaledVector(u, -1.1), { wat: "de zak pellets", max: 40 });
    if (!(await knop("A", "Schep"))) return; await wacht(0.5); moment();
    await loopNaar(plat(zak).addScaledVector(u, -6), { wat: "het gras achter de steiger" }); moment();
    if (!(await knop("A", "Voeren"))) return; await wacht(1.6); moment();
    if (!(await knop("A", "Voeren"))) return; await wacht(4); moment(); await wacht(12); moment();
    await loopNaar(plat(zak).addScaledVector(u, -1.1), { wat: "terug naar de zak" }); await knop("B", "Neerleggen");   /* (1-12, S11/S17) Neerleggen staat nu onder B; A is daar "Bak vullen" */ await wacht(1);
  } };

  // 6. in de vis-minigame gaan zitten en een beet afwachten (en aanslaan)
  sc.vissen = { zaad: 606, speler: "paul", async doe({ S, W, T, V, wacht, tot, loopNaar, knop, moment, notitie, snel }) {
    const p0 = S.loop.pos, stoelen = W.fys.dingen.filter((x) => /stoel|adirondack/.test(x.soort) && W.zit.stoelBij(V(x.body.position.x, x.body.position.y, x.body.position.z)) === x);
    if (!stoelen.length) { notitie("geen stoel met water ervoor gevonden"); return; }
    const st = stoelen.sort((a, b) => a.g.position.distanceTo(p0) - b.g.position.distanceTo(p0))[0];
    await loopNaar(naast(S, st.g.position, 0.8), { wat: "de stoel (" + st.soort + ")", max: 50 });
    if (!(await knop("B", "Zitten"))) return; await wacht(1.5); moment();
    if (!(await knop("A", "Slok"))) return; await wacht(1.2); moment(); await wacht(2.5);
    const beet = await tot(() => W.zit.beet, snel ? 45 : 120); moment();
    if (!beet) { notitie(`geen beet binnen ${snel ? 45 : 120} s`); return; }
    if (!(await knop("A", "Sla aan!"))) return; await wacht(0.5); moment(); await wacht(1.5); moment(); await wacht(2);
  } };

  // 7. met een biertje proosten (Dave bij de middelste steiger)
  sc.proost = { zaad: 707, speler: "paul", async doe({ S, W, T, wacht, loopNaar, knop, moment }) {
    const dave = S.C.dave, zak = W.spullen.zak.getWorldPosition(new T.Vector3()), weg = plat(dave.g.position).sub(plat(zak)).normalize();   // aan de kant van Dave weg van de zak (bij de zak wint knop A "Schep")
    await loopNaar(plat(dave.g.position).addScaledVector(weg, 1.3), { wat: "naast Dave", r: 1.5, max: 40 });
    if (!(await knop("A", "Proost"))) return;
    for (let i = 0; i < 6; i++) { await wacht(0.7); moment(); }
  } };

  // 8. het zeil uitklappen en eroverheen lopen
  sc.zeil = { zaad: 808, speler: "paul", async doe({ S, W, V, wacht, tot, loopNaar, knop, moment, notitie }) {
    const z = W.spullen.zeil, o = z.o, hoek = o.localToWorld(V(-1.3125, 0, -1.8));
    await loopNaar(naast(S, hoek, 0.9), { wat: "het opgevouwen zeil", max: 40 });
    if (!(await knop("A", "Uitklappen"))) return;
    const open = await tot(() => z.open && !z.bezig, 90); moment();
    if (!open) { notitie("het zeil is na 90 s niet open"); return; }
    for (const [lx, lz, wat] of [[0, 0, "het midden van het zeil"], [0.6, 1.7, "de verre rand van het zeil"], [-0.8, -1.6, "de andere rand"], [0, -3.2, "naast het zeil"]]) { const q = o.localToWorld(V(lx, 0, lz)); q.y = 0; await loopNaar(q, { wat, max: 20 }); moment(); await wacht(0.5); }
  } };
  // 9. drinken (1-12, Pauls melding: een bierflesje blijft hangen op de plek waar Paul of Dave stond): proosten tot het eind en weglopen, en een slok
  //    onderbreken door een gevecht, door meelopen ("Ga je mee?"), door opstaan van de stoel en door de "terug naar je plek"-routine (menu en opnieuw).
  sc.drinken = { zaad: 1001, speler: "paul", async doe({ S, W, T, V, wacht, tot, loopNaar, knop, moment, notitie, snel }) {
    const dave = S.C.dave, wim = S.C.wim, zak = W.spullen.zak.getWorldPosition(new T.Vector3()), u = W.huis.u;
    const tafel = new T.Box3().setFromObject(W.tafel).getCenter(new T.Vector3());
    // naast Dave, aan de kant weg van de zak; zegt de A-knop daar niet "Proost" (de zak of de bak is dichterbij, dan wint voeren), dan een andere kant (lokaal 1-12)
    const knopA = () => { const e = document.querySelector("#knopA"); return e && !e.hidden ? e.textContent.trim() : null; };
    const naarDave = async () => { const weg = plat(dave.g.position).sub(plat(zak)).normalize(); let ok = false;
      for (const a of [0, 0.8, -0.8, 1.6, -1.6, Math.PI]) { const d = weg.clone().applyAxisAngle(new T.Vector3(0, 1, 0), a), q = plat(dave.g.position).addScaledVector(d, 1.3);
        if (W.inWater(q.x, q.z) && W.opSteiger(q.x, q.z) == null) continue; ok = await loopNaar(q, { wat: "naast Dave", r: 2.0, max: 40 }); await wacht(0.2); if (ok && knopA() === "Proost") return true; }
      return ok; };
    const naarWim = () => { const weg = plat(wim.g.position).sub(plat(tafel)).normalize(); return loopNaar(plat(wim.g.position).addScaledVector(weg, 0.9), { wat: "naast Wim", r: 1.3, max: 50 }); };
    const kijk = async (sec, stap = 0.5) => { for (let t = 0; t < sec; t += stap) { await wacht(stap); moment(); } };
    const slaan = async (n) => { for (let i = 0; i < n; i++) { S.invoer.slaTik = true; await wacht(0.6); } };
    const rust = async (w, wat) => { const ok = await tot(() => !w.vecht && !w.terugLoop && !w.volgt, 70); if (!ok) notitie(`${wat} is na 70 s niet terug op zijn plek`); moment(); await kijk(2); };
    // a. proosten met Dave tot het eind, dan weglopen
    if (await naarDave()) { if (await knop("A", "Proost")) { await kijk(5.5); await loopNaar(plat(S.loop.pos).addScaledVector(u, -4), { wat: "4 m weg van Dave" }); await kijk(2); } }
    // b. proosten met Dave en hem midden in zijn slok slaan: hij vecht, jij rent weg, hij loopt terug naar zijn plek
    if (await naarDave()) { if (await knop("A", "Proost")) { await wacht(2.4); moment(); await slaan(3); await kijk(1.5);
      await loopNaar(plat(S.loop.pos).addScaledVector(u, -14), { ren: true, wat: "weg van Dave (14 m)", max: 15 }); moment(); await rust(dave, "Dave"); } }
    // c. Wim aan tafel: proosten (hij pakt zijn Fristi van tafel) en hem midden in de slok meevragen; daarna "Blijf hier" (hij loopt terug)
    if (await naarWim()) { if (await knop("A", "Proost")) { await wacht(1.2); moment();
      if (await knop("B", "Ga je mee?")) { await kijk(1); await loopNaar(plat(S.loop.pos).addScaledVector(u, -5), { wat: "5 m met Wim erachter" }); await kijk(2.5);
        if (!(await knop("B", "Blijf hier"))) { wim.volgt = false; notitie("knop Blijf hier kwam niet; Wim volgt niet meer"); }
        await rust(wim, "Wim"); await tot(() => wim.zit, 20); await kijk(2); } } }
    // d. Wim aan tafel: proosten en hem midden in de slok slaan (hij staat op van de bank en vecht)
    if (await naarWim()) { if (await knop("A", "Proost")) { await wacht(1.3); moment(); await slaan(3); await kijk(1.5);
      await loopNaar(plat(S.loop.pos).addScaledVector(u, -14), { ren: true, wat: "weg van Wim (14 m)", max: 15 }); moment(); await rust(wim, "Wim"); } }
    // e. proosten met Dave en midden in de proost naar het menu en opnieuw beginnen (de "terug naar je plek"-routine: iedereen terug, jij in de tuin)
    if (await naarDave()) { if (await knop("A", "Proost")) { await wacht(1.8); moment(); document.querySelector("#terug").click(); await wacht(0.5); document.querySelector('#menu [data-missie="vrij"]').click(); await kijk(3); } }
    // f. zelf op een stoel zitten, een slok nemen en midden in de slok opstaan; dan weglopen
    if (!snel) { const p0 = S.loop.pos, stoelen = W.fys.dingen.filter((x) => /stoel|adirondack/.test(x.soort) && W.zit.stoelBij(V(x.body.position.x, x.body.position.y, x.body.position.z)) === x);
      const st = stoelen.sort((a, b) => a.g.position.distanceTo(p0) - b.g.position.distanceTo(p0))[0];
      if (st && (await loopNaar(naast(S, st.g.position, 0.8), { wat: "de stoel (" + st.soort + ")", max: 50 })) && (await knop("B", "Zitten"))) { await wacht(1.5); if (await knop("A", "Slok")) { await wacht(1.0); moment(); S.invoer.opstaanTik = true; await kijk(1.5);
        await loopNaar(plat(S.loop.pos).addScaledVector(u, -3), { wat: "3 m weg van de stoel" }); await kijk(2); } } }
  } };

  // 10. voeren met halibut (1-12, Pauls melding: de halibut-fles blijft in de lucht hangen; bij het omscheppen valt hij van de steiger):
  //     de bak vullen, halibut gieten, de fles terugzetten, omscheppen, de schep neerleggen en weglopen.
  const bijBakEnZak = (S, W, T) => { const vr = W.spullen.voeren, zak = plat(W.spullen.zak.getWorldPosition(new T.Vector3())), bak = plat(vr.bakInfo().c), m = zak.clone().lerp(bak, 0.5);
    for (const r of [0.7, 0.9, 1.1, 0.5]) for (let a = 0; a < 6.28; a += 0.4) { const q = m.clone().add(new T.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r)); if (q.distanceTo(zak) < 1.5 && q.distanceTo(bak) < 1.5 && W.opSteiger(q.x, q.z) != null && !W.botst?.(q.x, q.z)) return q; }
    return m; };
  const kijkTot = async ({ wacht, moment }, f, max, stap = 0.3) => { for (let t = 0; t < max; t += stap) { if (f()) return true; await wacht(stap); moment(); } return f(); };
  sc.halibut = { zaad: 1101, speler: "paul", async doe(h) { const { S, W, T, wacht, loopNaar, knop, moment, notitie } = h, vr = W.spullen.voeren, u = W.huis.u;
    if (!(await loopNaar(bijBakEnZak(S, W, T), { wat: "tussen de zak en de bak", r: 0.2, max: 50 }))) return;
    if (!(await knop("A", "Schep"))) return; await wacht(0.5);
    if (!(await knop("A", "Bak vullen"))) return; if (!(await kijkTot(h, () => !vr.bezig, 30))) notitie("bak vullen is na 30 s niet klaar");
    if (!(await knop("B", "Neerleggen"))) return; await wacht(0.5); moment();
    if (!(await knop("B", "Halibut"))) return; if (!(await kijkTot(h, () => !vr.bezig, 45))) notitie("halibut gieten is na 45 s niet klaar"); await wacht(1.5); moment();
    if (!(await knop("A", "Schep"))) { if (!(await loopNaar(bijBakEnZak(S, W, T), { wat: "terug tussen zak en bak", r: 0.2 })) || !(await knop("A", "Schep"))) return; } await wacht(0.5);
    if (!(await knop("A", "Omscheppen"))) return; if (!(await kijkTot(h, () => !vr.bezig, 30, 0.2))) notitie("omscheppen is na 30 s niet klaar"); await wacht(1); moment();
    if (!(await knop("B", "Neerleggen"))) return; await wacht(0.5); moment();
    await loopNaar(plat(S.loop.pos).addScaledVector(u, -3), { wat: "3 m weg van de bak" }); await wacht(2); moment();
  } };
  // 11. voeren onderbreken: midden in het gieten naar het menu en opnieuw beginnen, en met de schep in de hand hetzelfde
  sc.halibutStop = { zaad: 1102, speler: "paul", async doe(h) { const { S, W, T, wacht, tot, loopNaar, knop, moment, notitie } = h, vr = W.spullen.voeren;
    const opnieuw = async () => { document.querySelector("#terug").click(); await wacht(0.5); document.querySelector('#menu [data-missie="vrij"]').click(); for (let i = 0; i < 6; i++) { await wacht(0.5); moment(); } };
    if (!(await loopNaar(bijBakEnZak(S, W, T), { wat: "tussen de zak en de bak", r: 0.2, max: 50 }))) return;
    if (!(await knop("A", "Schep"))) return; await wacht(0.5);
    if (!(await knop("A", "Bak vullen"))) return; await tot(() => !vr.bezig, 30);
    if (!(await knop("B", "Neerleggen"))) return; await wacht(0.5);
    if (!(await knop("B", "Halibut"))) return;
    if (!(await tot(() => vr.act?.fles && vr.act.i >= 5 && vr.act.t > 2, 40))) notitie("het gieten begon niet binnen 40 s"); moment();
    S.invoer.slaTik = true; await wacht(0.8); moment();   // een klap uitdelen midden in het gieten
    await opnieuw();
    if (!(await loopNaar(bijBakEnZak(S, W, T), { wat: "terug tussen de zak en de bak", r: 0.2, max: 60 }))) return;
    if (!(await knop("A", "Schep"))) return; await wacht(1); moment();
    await opnieuw();
  } };

  // 12. samen spelen (2-12, de tweede bug: Paul in zithouding op het water zonder bellyboat): een echte speler (hier Dave, nagebootst in W.samen.online,
  //     zoals de steigertalk-server hem doorgeeft: alleen plek, richting en houding) vaart in zijn bellyboat en stapt uit op de steiger.
  //     De mensen-regels slaan echte spelers over (w.extern), dus dit scenario kijkt zelf: boot onder hem, zijn aangemeerde boot weg, en na het uitstappen andersom.
  sc.samenBoot = { zaad: 1201, speler: "paul", async doe({ S, W, V, wacht, moment, notitie }) {
    const dave = S.C.dave, u = W.huis.u, bb = S.peppie.g.parent.children.filter((o) => o.getObjectByName?.("stang")), varend = bb[3], aan = bb[5];   // 0-3 varend paul,bob,wim,dave; 4-7 aangemeerd wim,dave,bob,paul
    const water = W.steiger.eind.clone().addScaledVector(u, 7), yaw = Math.atan2(u.x, u.z);
    W.samen.online.set("dave", { naam: "dave", p: [water.x, 0.14 - dave.m.zithoogte(), water.z], yaw, houding: "Sitting_Idle_Loop", talk: false });
    await wacht(1.5); moment();
    const d = Math.hypot(varend.position.x - dave.g.position.x, varend.position.z - dave.g.position.z);
    if (!varend.visible || d > 0.4) notitie(`Dave zit in zijn bellyboat, maar zijn boot is ${varend.visible ? d.toFixed(2) + " m naast hem" : "onzichtbaar"}`);
    if (aan.visible) notitie("Dave vaart, maar zijn aangemeerde boot ligt er ook nog");
    const kant = W.steiger.eind.clone().addScaledVector(u, -1), vb = varend.position.clone();
    W.samen.online.set("dave", { naam: "dave", p: [kant.x, W.vloer(kant.x, kant.z), kant.z], yaw, houding: "Idle_Loop", talk: false });
    await wacht(1.5); moment();
    if (varend.visible) notitie("Dave is uitgestapt, maar zijn varende boot is nog zichtbaar");
    if (!aan.visible || Math.hypot(aan.position.x - vb.x, aan.position.z - vb.z) > 1) notitie("na het uitstappen ligt Daves boot niet waar hij uitstapte");
    W.samen.online.delete("dave"); dave.extern = false;
  } };

  // 13. praten met een biertje in de hand (30-11, Pauls wens S5): wie praat, gebaart met de vrije arm; de hand met de drank blijft rustig
  //     (voor de borst of op heuphoogte, rechtop). Staand (Dave, jij ernaast: hij praat) en zittend (steigertalk: de bots kletsen).
  //     Naast de vaste regels (drank-kantel, in-hand, door-lijf) meet dit scenario zelf hoeveel de drank tegenover het lijf heen en weer gaat.
  sc.praten = { zaad: 1301, speler: "paul", async doe({ S, W, T, wacht, loopNaar, moment, notitie }) {
    const dave = S.C.dave, zak = W.spullen.zak.getWorldPosition(new T.Vector3()), weg = plat(dave.g.position).sub(plat(zak)).normalize();
    const drankBij = (w) => { if (w.eigen?.visible) return w.eigen; const h = w.m.plek("DEF-handR"); let best = null, bd = 0.3;
      for (const o of S.peppie.g.parent.children) { if (!o.visible || o === w.g || o.isLight) continue; const b = new T.Box3().setFromObject(o), m = b.getSize(new T.Vector3()); if (b.isEmpty() || Math.max(m.x, m.y, m.z) > 0.4) continue; const d = b.getCenter(new T.Vector3()).distanceTo(h); if (d < bd) { bd = d; best = o; } } return best; };
    const meet = async (lijst, sec, wat) => { const sp = new Map(); for (let t = 0; t < sec; t += 0.1) { await wacht(0.1); if (Math.round(t * 10) % 10 === 0) moment();
        for (const w of lijst) { const d = drankBij(w); if (!d) continue; w.g.updateMatrixWorld(true); const c = w.g.worldToLocal(new T.Box3().setFromObject(d).getCenter(new T.Vector3())); const s = sp.get(w) ?? { min: c.clone(), max: c.clone(), n: 0 }; s.min.min(c); s.max.max(c); s.n++; sp.set(w, s); } }
      for (const [w, s] of sp) { const d = s.max.clone().sub(s.min), cm = Math.round(d.length() * 100); notitie(`${wat}: de drank van ${w.m.naam} gaat ${cm} cm heen en weer tegenover zijn lijf (${s.n} metingen)${cm > 8 ? " — te onrustig" : ""}`); } };
    // a. staand: naast Dave (binnen 2,6 m gaat hij praten)
    if (await loopNaar(plat(dave.g.position).addScaledVector(weg, 1.4), { wat: "naast Dave", r: 1.5, max: 40 })) { await wacht(1.5); await meet([dave], 5, "staand praten"); }
    // b. zittend: de steigertalk, de drie bots kletsen met hun drank in de hand
    S.start("talk"); await wacht(2); moment();
    await meet(S.W.talk ? [S.C.dave, S.C.bob, S.C.wim] : [], 10, "steigertalk");
  } };

  // 13. stoelbreuk (2-12, Paul: Wim zakt door een kunststof stoeltje; src/stoelbreuk.js): de kans en de poot-kans op 1, Wim gaat zitten, zakt erdoor,
  //     de poot blijft in zijn kont, hij trekt hem eruit (knop A), loopt mank, slaat Dave ermee en gooit hem weg. Met beelden van elk moment.
  // een gevangen vis vasthouden (2-12, regel R29): elke soort uit grepen.json "vissen" in je handen (zwembad-spel, S16), stilstaand en lopend;
  // dan de blackbass met de ultralight (klein: aan de bek, groot: horizontaal). De regels "in-hand" en "door-lijf" meten de vis (pagina.js).
  sc.visVast = { zaad: 1401, speler: "wim", async doe({ S, W, wacht, loopNaar, moment, notitie }) {
    const Z = W.spullen?.zwembad; if (!Z) { notitie("geen zwembad (W.spullen.zwembad)"); return; }
    for (const [soort, L] of [["Meerval", 0.6], ["Meerval", 1.4], ["Meerval", 2.1], ["Karper", 0.75], ["Brasem", 0.4], ["Snoekbaars", 0.6], ["Barbeel", 0.55]]) {
      await Z.neem({ soort, lengte: L }); await wacht(0.6); notitie(`${soort} ${L} m in de handen`); moment();
      await loopNaar(plat(S.loop.pos).add(new S.THREE.Vector3(1.5, 0, 0)), { wat: `lopen met ${soort}`, max: 6 }); moment(); }
    Z.terug(); await wacht(0.3);
    for (const L of [0.3, 0.5]) { const eb = S.eigenBoot(); await S.start("belly", { boot: eb }); const k = W.kolken[0]; S.belly.pos.set(k[0], 0, k[1]); S.wimH.actief = 2; await wacht(0.3);
      const U = W.ul, st = U?.__S; if (!st) { notitie("geen ultralight (W.ul)"); return; }
      st.vis = { soort: "Blackbass", lengte: L, kracht: 0.3 }; st.fase = "landen"; st.t = 0; await wacht(2.2); notitie(`blackbass ${L} m aan de hand`); moment(); await wacht(1.2); moment(); await wacht(1.5); }
  } };
  // soort: de kunststof tuinstoel (stoelBreekt) of de groene kuipfauteuil bij het zwembad (stoelBreektKuip, Paul 2-12: "doe maar die witte en groene stoeltjes")
  const breekStoel = (soort, fotoNaam) => ({ zaad: 1302, speler: "wim", async doe({ S, W, T, V, wacht, tot, loopNaar, knop, moment, notitie }) {
    const R = W.gedrag?.mensen?.stoelbreuk; if (!R || !W.breuk) { notitie("geen stoelbreuk (gedrag.json mensen.stoelbreuk of W.breuk ontbreekt)"); return; }
    R.kans = { ...R.kans, wim: 1 }; R.poot_kans = 1; R.wacht_s = [0.6, 0.6];
    const wim = S.peppie, hulp = H.hulp(), r = S.renderer, cam = new T.PerspectiveCamera(45, r.domElement.width / r.domElement.height, 0.05, 300);
    const foto = (naam, af = 2.4, hoog = 0.9, hoek = 0.6, op = null) => { const h = op ?? wim.m.heup.getWorldPosition(new T.Vector3()), y = wim.g.rotation.y + hoek; cam.position.set(h.x + Math.sin(y) * af, h.y + hoog, h.z + Math.cos(y) * af); cam.lookAt(h.x, h.y - 0.1, h.z); cam.updateMatrixWorld(); hulp.teken(cam, fotoNaam + "-" + naam); };
    const p0 = S.loop.pos, stoelen = W.fys.dingen.filter((x) => x.soort === soort && W.zit.stoelBij(V(x.body.position.x, x.body.position.y, x.body.position.z)) === x);
    if (!stoelen.length) { notitie(`geen ${soort} met water ervoor`); return; }
    const st = stoelen.sort((a, b) => a.g.position.distanceTo(p0) - b.g.position.distanceTo(p0))[0];
    await loopNaar(naast(S, st.g.position, 0.8), { wat: "de " + soort, max: 60 });
    if (!(await knop("B", "Zitten"))) return; await wacht(0.3); moment(); foto("0-zit");
    if (!(await tot(() => W.breuk.bezig, 5))) { notitie("de stoel bezwijkt niet (kans 1)"); return; }
    await wacht(0.25); foto("1-zakt-erdoor", 2.6, 0.7, 1.2); await wacht(0.3); foto("2-op-de-grond", 2.6, 0.8, 1.3); moment();
    if (!W.breuk.poten.length) notitie("geen poot in zijn kont (poot_kans 1)");
    if (!(await tot(() => S.spel.modus === "vrij", 8))) { notitie("na 8 s nog niet opgestaan: modus " + S.spel.modus); return; }
    await wacht(0.5); moment(); foto("3-poot-in-kont", 1.7, 0.4, Math.PI - 0.7);
    // na het opstaan staat hij naast het wrak, niet erin (2-12, Paul: "op die foto staat hij DOOR de stoel heen"); de regel in-meubel meet het,
    // en hier nog eens: zijn voeten buiten de omtrek van de stukken. Twee beelden: van opzij en van voren, met het wrak erbij.
    { const kapot = st.g.getObjectByName("kapotte stoel"), bb = kapot ? new T.Box3().setFromObject(kapot) : null, h = wim.m.heup.getWorldPosition(new T.Vector3()), mid = bb ? bb.getCenter(new T.Vector3()).lerp(h, 0.5).setY(h.y - 0.3) : h;
      foto("3b-naast-wrak-opzij", 2.6, 0.5, Math.PI / 2, mid); foto("3c-naast-wrak-voren", 2.6, 0.5, 0, mid);
      const voet = ["L", "R"].map((k) => wim.m.plek("DEF-foot" + k, new T.Vector3())), erin = bb && voet.some((v) => v.x > bb.min.x + 0.03 && v.x < bb.max.x - 0.03 && v.z > bb.min.z + 0.03 && v.z < bb.max.z - 0.03);
      if (erin) notitie("na het opstaan staat Wim met een voet in de kapotte stoel");
      // het wrak is hard: recht erop af lopen, je komt er niet in
      if (bb) { const c = bb.getCenter(new T.Vector3()); await loopNaar(V(c.x, c.y, c.z), { wat: "het wrak in (hoort niet te lukken)", r: 0.05, max: 2.5 }); moment();
        const p = S.loop.pos; if (p.x > bb.min.x && p.x < bb.max.x && p.z > bb.min.z && p.z < bb.max.z) notitie(`Wim loopt de kapotte stoel in (staat ${Math.min(p.x - bb.min.x, bb.max.x - p.x, p.z - bb.min.z, bb.max.z - p.z).toFixed(2)} m binnen de rand)`);
        foto("3d-tegen-het-wrak", 2.4, 0.6, Math.PI / 2, c.clone().lerp(wim.m.heup.getWorldPosition(new T.Vector3()), 0.5)); } }
    if (st.soort !== "wrak") notitie("de kapotte stoel is geen wrak: " + st.soort); if (W.zit.stoelBij(st.g.position) === st) notitie("je kunt nog op de kapotte stoel zitten");
    if (!(wim.mankT > 0)) notitie("Wim loopt niet mank na het opstaan");
    if (!(await knop("A", "Poot eruit"))) return; await wacht(0.35); foto("4-uittrekken", 1.8, 0.5, Math.PI - 1.0); await wacht(0.8); moment();
    const poot = W.fys.vast; if (!poot?.knuppel) { notitie("na het uittrekken heb je de poot niet in je hand"); return; } foto("5-poot-in-de-hand", 2.0, 0.6, 0.7);
    { const k = W.breuk.hand?.(wim) ?? "R", pp = poot.g.getWorldPosition(new T.Vector3()), d = (h) => wim.m.plek("DEF-hand" + h, new T.Vector3()).distanceTo(pp);   // linkshandig: de poot in de goede hand (2-12)
      notitie(`poot in hand ${k}: ${(d(k) * 100).toFixed(0)} cm van DEF-hand${k}, ${(d(k === "L" ? "R" : "L") * 100).toFixed(0)} cm van de andere`); if (d(k) > d(k === "L" ? "R" : "L")) notitie(`de poot zit in de verkeerde hand (hoort ${k})`);
      foto("5b-hand-van-voren", 1.3, 0.75, 0, wim.m.plek("DEF-hand" + k, new T.Vector3()));
      S.invoer.slaTik = true; await wacht(0.4); foto("5c-zwaai", 2.6, 0.5, 0.5); await wacht(0.8); }   // een zwaai in de lucht (linkshandig: gespiegeld), van voren-opzij
    // mank lopen: de stuurknop 1,5 s naar voren (het beeld midden in de pas), dan naar de dichtstbijzijnde maat
    S.invoer.y = 1; await wacht(1.0); foto("6-mank-lopen", 3.0, 0.6, 1.4); await wacht(0.5); S.invoer.y = 0; moment();
    if (!(wim.mankT > 0)) notitie("Wim loopt niet meer mank tijdens het lopen");
    // de poot als wapen: de dichtstbijzijnde maat een klap geven, en dan de poot weggooien
    if (!Object.values(S.C).some((w) => w !== wim && w.g.visible && !w.weg && !w.zit)) { notitie("geen staande maat om te slaan"); return; }
    const maat = Object.values(S.C).filter((w) => w !== wim && w.g.visible && !w.weg && !w.zit)   /* niet wie aan tafel zit: de tafel staat ertussen */.sort((a, b) => a.g.position.distanceTo(S.loop.pos) - b.g.position.distanceTo(S.loop.pos))[0];
    await loopNaar(naast(S, maat.g.position, 1.1), { wat: "naast " + maat.m.naam, r: 1.3, max: 60 });
    S.loop.yaw = Math.atan2(maat.g.position.x - S.loop.pos.x, maat.g.position.z - S.loop.pos.z); await wacht(0.1);
    S.invoer.slaTik = true; await wacht(0.45); foto("7-slaan-met-de-poot", 2.8, 0.6, 1.5); await wacht(0.6); moment();
    if (!maat.vecht) notitie(`${maat.m.naam} is niet geraakt door de klap met de poot (afstand ${maat.g.position.distanceTo(S.loop.pos).toFixed(2)} m)`);
    if (!(await knop("B", "Gooien"))) return; await wacht(0.35); foto("8-gooien", 3.2, 0.8, 1.6); await wacht(2); moment();
    if (W.fys.vast) notitie("na het gooien heb je de poot nog vast");
    // de bundel (src/bundel.js) mag het wrak en de poot niet opslokken: hun meshes blijven zichtbaar en los
    for (const [wat, g] of [["wrak", st.g], ["poot", poot.g]]) g.traverse((o) => { if (!o.isMesh) return; let a = o, los = false; for (; a; a = a.parent) if (a.userData.bundel?.soort === "los") los = true; if (!los) notitie(`${wat}: een mesh zonder "los" (kan in de bundel komen)`); });
    const kapot = st.g.getObjectByName("kapotte stoel"); if (!kapot) notitie("de kapotte stoel heeft geen stukken"); else kapot.traverse((o) => { if (o.isMesh && o.layers.mask === 0) notitie("wrak: een stuk is door de bundel verborgen"); });
    foto("9-wrak", 1.9, 0.9, 0.8, st.g.getWorldPosition(new T.Vector3()));
    await wacht(2); moment();
  } });
  sc.stoelBreekt = breekStoel("kunststofstoel", "stoelBreekt");
  sc.stoelBreektKuip = breekStoel("kuipfauteuil", "stoelBreektKuip");

  // zitten (2-12, regel R30; Paul: "in steigertalk zit Wim verkeerd op de klapstoel"): elke soort stoel waarop je kunt zitten, met alle vier de Cocks,
  // via de echte code van het spel (start("zit"), src/zitten.js zetOpStoel), en daarna de steigertalk. Per keer drie metingen:
  //   zit-stoel: de onderkant van de billen (binnen 13 cm van het heupbot) ligt hooguit 3 cm boven of in de zitting van díe stoel (straal op het model);
  //   door-stoel: geen punt van de stoel steekt meer dan 1,5 cm in het lijf (tools/greepbank/lijf.js, zoals door-lijf);
  //   voet-stoel: beide voeten op de vloer (W.vloer, -2 tot +2,5 cm). Met een beeld van opzij per stoel en persoon (zitten-<soort>-<naam>.png).
  sc.zitten = { zaad: 1501, speler: "paul", async doe({ S, W, T, V, wacht, moment, notitie }) {
    const h = H.hulp(), L = h.lijf(), R = W.gedrag?.mensen?.stoelbreuk, kans = R?.kans; if (R) R.kans = {};   // niet doorzakken (src/stoelbreuk.js): dat is een ander scenario
    const r = S.renderer, cam = new T.PerspectiveCamera(32, r.domElement.width / r.domElement.height, 0.05, 300), ray = new T.Raycaster();
    const isStoel = (d) => /stoel|adirondack|fauteuil/.test(d.soort) && !d.knuppel && d.soort !== "stoelpoot", soorten = new Map();
    for (const d of W.fys.dingen) if (isStoel(d) && !soorten.has(d.soort)) soorten.set(d.soort, d);
    const SM = W.domein.steigers.find((s) => s.naam === "midden"), plek = W.domein.wereld(SM.x - 0.85, 0, SM.z0 + 1.55); plek.y = W.opSteiger(plek.x, plek.z) ?? SM.dek;
    const meet = (w, d, wat) => { w.g.updateMatrixWorld(true); d.g.updateMatrixWorld(true); const info = h.huidInfo(w), heup = w.m.heup.getWorldPosition(V()), b = h.billen(info, heup), uit = [];
      // de zitting onder de billen: het hoogste van vijf stralen (2 cm uit elkaar; één straal valt soms tussen twee latten van de zitting)
      let raak = null; for (const [dx, dz] of [[0, 0], [0.02, 0], [-0.02, 0], [0, 0.02], [0, -0.02]]) { ray.set(b.clone().add(V(dx, 0.3, dz)), V(0, -1, 0)); ray.far = 0.6; const x_ = ray.intersectObject(d.g, true).find((x) => { if (x.point.y > b.y + 0.06) return false; for (let o = x.object; o; o = o.parent) if (!o.visible) return false; return true; }); if (x_ && (!raak || x_.point.y > raak.point.y)) raak = x_; }
      if (!raak) { h.meld("zit-stoel", `${w.m.naam} op ${d.soort}`, 1, `${wat}: ${w.m.naam} zit niet boven de zitting van de ${d.soort} (de billen ernaast)`, b); uit.push("billen naast de zitting"); }
      else { const gat = b.y - raak.point.y; uit.push(`billen ${Math.round(gat * 1000)} mm ${gat >= 0 ? "boven" : "in"} de zitting`); if (Math.abs(gat) > 0.03) h.meld("zit-stoel", `${w.m.naam} op ${d.soort}`, gat, `${wat}: de billen van ${w.m.naam} ${gat > 0 ? "zweven " + Math.round(gat * 100) + " cm boven" : "zakken " + Math.round(-gat * 100) + " cm in"} de zitting van de ${d.soort}`, b); }
      if (L) { const LV = L.lijfVorm(w.m, {}); let diep = 0, bot = "", waar = null; for (const q of h.oppWereld(d.g)) { if (!LV.box.containsPoint(q) || !LV.binnen(q)) continue; const a = LV.afstand(q); if (a.d > diep) { diep = a.d; bot = a.bot; waar = q; } }
        uit.push(`stoel ${Math.round(diep * 1000)} mm in het lijf${diep > 0 ? " (" + L.DEEL(bot) + ", op de stoel " + ["x", "y", "z"].map((k) => Math.round(d.g.worldToLocal(waar.clone())[k] * 100)).join("/") + " cm)" : ""}`); if (diep > 0.015) h.meld("door-stoel", `${w.m.naam} op ${d.soort}`, diep, `${wat}: de ${d.soort} steekt ${Math.round(diep * 100)} cm in ${L.DEEL(bot)} van ${w.m.naam}`, waar, { bot }); }
      // (2-12) met de hiel omhoog (src/zitten.js, monobloc) staat de voet op de neus van de schoen: zweven = ook het laagste punt van de héle voet (met de neus) los van de vloer
      const heel = (k) => { let lo = null; const v = V(); w.m.object.traverse((o) => { if (!o.isSkinnedMesh || !o.visible) return; const SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight, bn = o.skeleton.bones.map((x) => x.name);
        for (let i = 0; i < SI.count; i++) { let bj = 0, bw = -1; for (let j = 0; j < 4; j++) { const g = SW.getComponent(i, j); if (g > bw) { bw = g; bj = SI.getComponent(i, j); } } const n = bn[bj] ?? ""; if (!/foot|toe/.test(n) || !n.endsWith(k)) continue; o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); if (!lo || v.y < lo.y) lo = v.clone(); } }); return lo; };
      for (const k of ["L", "R"]) { const v0 = h.laagste(info.voet[k]), d0 = v0.y - W.vloer(v0.x, v0.z), vh = w.zitHak ? heel(k) : null, v = vh ?? v0, dv = vh ? Math.min(d0, vh.y - W.vloer(vh.x, vh.z)) : d0; uit.push(`voet ${k} ${Math.round(dv * 1000)} mm`); if (dv < -0.02 || dv > 0.025) h.meld("voet-stoel", `${w.m.naam} op ${d.soort} ${k}`, dv, `${wat}: de ${k === "L" ? "linker" : "rechter"}voet van ${w.m.naam} ${dv < 0 ? "zakt " + Math.round(-dv * 100) + " cm door" : "zweeft " + Math.round(dv * 100) + " cm boven"} de vloer (op de ${d.soort})`, v); }
      notitie(`${wat}: ${w.m.naam} op ${d.soort}: ${uit.join(", ")}`); };
    const beeld = (w, d, naam) => { const o = d.g.getWorldPosition(V()).add(V(0, 0.55, 0)), y = w.g.rotation.y; for (const [k, a] of [["opzij", Math.PI / 2], ["voor", 0.35]]) { cam.position.set(o.x + Math.sin(y + a) * 2.6, o.y + 0.2, o.z + Math.cos(y + a) * 2.6); cam.lookAt(o); cam.updateMatrixWorld(); h.teken(cam, `${naam}-${k}`, 1); } };
    const terug = (d, o) => { d.body.type = 1; d.body.position.copy(o.p); d.body.quaternion.copy(o.q); d.body.velocity.setZero(); d.body.angularVelocity.setZero(); d.body.sleep(); d.g.position.copy(o.p); d.g.quaternion.copy(o.q); };
    for (const [soort, d] of soorten) { const oud = { p: d.body.position.clone(), q: d.body.quaternion.clone() }; for (const naam of ["paul", "dave", "bob", "wim"]) {
      S.kiesSpeler(naam); S.start("vrij"); await wacht(0.2);
      const q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), 0.3); d.body.type = 1; d.body.position.set(plek.x, plek.y + 0.001, plek.z); d.body.quaternion.set(q.x, q.y, q.z, q.w); d.body.velocity.setZero(); d.body.angularVelocity.setZero(); d.body.sleep(); d.g.position.copy(d.body.position); d.g.quaternion.copy(d.body.quaternion);
      S.start("zit", { stoel: d }); await wacht(0.6); if (S.spel.modus !== "zit") { notitie(`${naam} kon niet gaan zitten op ${soort} (modus ${S.spel.modus})`); continue; }
      meet(S.peppie, d, "zelf zitten"); beeld(S.peppie, d, `zitten-${soort}-${naam}`); W.zit.stop(); S.peppie.m.zet("staan", 1, 0, true); /* direct staan: anders stond hij na het wisselen van speler nog even in zithouding op het gras */ S.start("vrij"); await wacht(0.2); }
      terug(d, oud); }   // de stoel terug waar hij stond (anders pakt de steigertalk hierna de proefstoelen)
    // de steigertalk: ieder op zijn eigen stoel
    S.kiesSpeler("paul"); S.start("vrij"); await wacht(0.3); S.start("talk"); await wacht(1.5); moment();
    for (const w of [S.C.paul, S.C.dave, S.C.bob, S.C.wim]) { const hp = w.m.heup.getWorldPosition(V()); let d = null, bd = 1; for (const x of W.fys.dingen) { if (!isStoel(x)) continue; const l = Math.hypot(x.g.position.x - hp.x, x.g.position.z - hp.z); if (l < bd) { bd = l; d = x; } }
      if (!d) { h.meld("zit-stoel", `${w.m.naam} steigertalk`, 1, `steigertalk: geen stoel onder ${w.m.naam}`, hp); continue; } meet(w, d, "steigertalk"); beeld(w, d, `zitten-steigertalk-${w.m.naam}`); }
    // (2-12) de picknicktafel: wie er als bot op de bank zit (zit-3), met elke speler (als Wim zat Dave 30 cm boven de bank)
    const bank = { g: W.tafel, soort: "picknicktafel" };
    for (const naam of ["paul", "dave", "bob", "wim"]) { S.kiesSpeler(naam); S.start("vrij"); await wacht(0.5);
      for (const w of [S.C.paul, S.C.dave, S.C.bob, S.C.wim]) if (w !== S.peppie && w.zit && W.tafel.getWorldPosition(V()).distanceTo(w.m.heup.getWorldPosition(V())) < 2.5) { meet(w, bank, `picknicktafel (speler ${naam})`); if (naam === "wim") { const o = w.m.billen().add(V(0, 0.3, 0)), y = w.g.rotation.y; for (const [k, a] of [["opzij", Math.PI / 2], ["voor", 0.5]]) { cam.position.set(o.x + Math.sin(y + a) * 2.4, o.y + 0.3, o.z + Math.cos(y + a) * 2.4); cam.lookAt(o); cam.updateMatrixWorld(); h.teken(cam, `zitten-picknicktafel-${w.m.naam}-${k}`, 1); } } } }
    if (R) R.kans = kans;
  } };

  // nicoleNet (lokaal 2-12, Paul: "als Nicole vissen in het zwembad ziet zwemmen wordt ze helemaal gek"; src/nicolenet.js): vier vissen in het bad,
  // Nicole op het terras, en het hele tafereel tot het netje weer tegen de muur staat. Per fase een beeld (nicoleNet-<nr>-<fase>.png), bij het
  // scheppen een paar halen van opzij langs de rand. Meet elke 0,1 s: het netje niet in de tegelrand, de wand of de bodem (W.nicoleNet.inRand,
  // > 1 cm), niet in haar lijf (zonder armen, lijf.js, > 1,5 cm), Nicole niet in het water, en geen vis gevangen (het netje leeg).
  sc.nicoleNet = { zaad: 1601, speler: "paul", async doe({ S, W, T, V, wacht, moment, notitie }) {
    const h = H.hulp(), LJ = h.lijf(), NN = W.nicoleNet, Z = W.spullen?.zwembad, d = W.domein, ZB = d.zwembad, nic = W.bewonersLijst?.[1];
    if (!NN || !Z || !nic) { notitie("geen W.nicoleNet, zwembad of Nicole"); return; }
    const G = W.gedrag["spullen/schepnet.glb"].nicole; G.probeert_s = 16; G.ziet_s = 1; G.praat_s = 3;
    Z.leeg(); for (const [soort, l] of [["Karper", 0.7], ["Brasem", 0.4], ["Snoekbaars", 0.55], ["Karper", 0.6]]) { await Z.neem({ soort, lengte: l }); Z.laatLos(null); }
    await wacht(1.5); notitie(`${Z.vissen.filter((v) => v.g).length} vissen in het bad`);
    const p0 = d.wereld(10.5, 0, 2.6); nic.g.position.set(p0.x, W.vloer(p0.x, p0.z), p0.z);
    const r = S.renderer, cam = new T.PerspectiveCamera(40, r.domElement.width / r.domElement.height, 0.05, 300);
    const foto = (naam, af = 3.2, hoog = 1.2, hoek = 0.7, op = null) => { const c = op ?? nic.g.position.clone().add(V(0, 0.7, 0)), y = nic.g.rotation.y + hoek; cam.position.set(c.x + Math.sin(y) * af, c.y + hoog, c.z + Math.cos(y) * af); cam.lookAt(c); cam.updateMatrixWorld(); h.teken(cam, "nicoleNet-" + naam); };
    // het netje in rust, van dichtbij
    { const c = NN.net.getWorldPosition(V()).add(V(0, 0.5, 0)), n = d.wereld(0, 0, 1).sub(d.wereld(0, 0, 0)), x = d.wereld(1, 0, 0).sub(d.wereld(0, 0, 0)); cam.position.copy(c).addScaledVector(n, 2.2).addScaledVector(x, 1.2).add(V(0, 0.3, 0)); cam.lookAt(c); cam.updateMatrixWorld(); h.teken(cam, "nicoleNet-0-rust"); }
    NN.nu(); let vorige = "", nr = 1, halen = 0, maxRand = 0, maxLijf = 0, inWater = 0, haalT = -1, voetMin = Infinity, voetMax = -Infinity, voetWater = 0, zichtMax = 0; const fasen = [], info = h.huidInfo(nic), ray = new T.Raycaster();
    // de voeten tijdens het scheppen (regel vloer-voet, ± 2 cm): elke voet apart (de vaste regel kijkt alleen naar de laagste voet), en niet boven het water
    const voeten = (t) => { for (const k of ["L", "R"]) { const v = h.laagste(info.voet[k]); if (!v) continue; const dv = v.y - W.vloer(v.x, v.z), lv = d.lokaal(v.clone()); voetMin = Math.min(voetMin, dv); voetMax = Math.max(voetMax, dv);
      // ook tegen wat je ziet: een straal van 40 cm boven de zool recht omlaag op het domein (tegels, rand)
      ray.set(v.clone().add(V(0, 0.4, 0)), V(0, -1, 0)); ray.far = 1; ray.camera = cam;   /* (sprites willen een camera) */ const hit = ray.intersectObject(nic.g.parent, true).find((x) => { for (let o = x.object; o; o = o.parent) { if (!o.visible || o === nic.g || o === NN.net) return false; } return true; });   // de hele scene (de bundel van src/bundel.js tekent de tegels, niet het domein zelf) if (hit) { const dz = v.y - hit.point.y; zichtMax = Math.max(zichtMax, Math.abs(dz)); if (Math.abs(dz) > 0.02) h.meld("vloer-voet", `Nicole (scheppen, zicht)`, dz, `Nicole schept met haar ${k === "L" ? "linker" : "rechter"}voet ${Math.round(dz * 100)} cm ${dz > 0 ? "boven" : "in"} het zichtbare oppervlak`, v); }
      if (lv.x > ZB.x - ZB.b / 2 && lv.x < ZB.x + ZB.b / 2 && lv.z > ZB.z - ZB.d / 2 && lv.z < ZB.z + ZB.d / 2) { voetWater++; h.meld("vloer-voet", "Nicole (scheppen, boven het water)", dv, `Nicole schept met haar ${k === "L" ? "linker" : "rechter"}voet boven het water`, v); }
      else if (Math.abs(dv) > 0.02) h.meld("vloer-voet", `Nicole (scheppen, ${dv > 0 ? "zweeft" : "erdoor"})`, dv, `Nicole schept met haar ${k === "L" ? "linker" : "rechter"}voet ${Math.round(Math.abs(dv) * 100)} cm ${dv > 0 ? "boven" : "door"} de vloer (t ${t.toFixed(1)} s)`, v); } };
    for (let t = 0; t < 120; t += 0.1) {
      await wacht(0.1); const f = NN.N.fase;
      if (f !== vorige) { fasen.push(f); vorige = f; if (f !== "rust") { await wacht(f === "pakken" ? 0.6 : 0.4); foto(`${nr++}-${f}`, 3.0, 1.0, 0.8); } moment(); }
      if (f === "rust" && fasen.length > 2) break;
      if (f === "scheppen" && NN.N.haal && halen < 5 && NN.N.haal !== haalT && NN.N.haal.t > NN.N.haal.duur * 0.5) { haalT = NN.N.haal; halen++;
        const n = d.wereld(1, 0, 0).sub(d.wereld(0, 0, 0)); cam.position.copy(nic.g.position).addScaledVector(n, 2.4).add(V(0, 0.75, 0)).add(d.wereld(0, 0, 0.3).sub(d.wereld(0, 0, 0))); cam.lookAt(nic.g.position.clone().add(d.wereld(0, 0, 0.3).sub(d.wereld(0, 0, 0))).add(V(0, 0.2, 0))); cam.updateMatrixWorld(); h.teken(cam, `nicoleNet-haal${halen}-opzij`);
        if (halen === 1) foto("haal1-voor", 2.6, 0.9, Math.PI * 0.85); }
            maxRand = Math.max(maxRand, NN.inRand()); if (NN.N.haal) { H.voorMax = Math.max(H.voorMax ?? 0, NN.N.haal.voor); H.laagMax = Math.max(H.laagMax ?? 0, NN.N.haal.laag ?? 0); H.diepMin = Math.min(H.diepMin ?? 9, NN.N.haal.diep); } if (f === "scheppen") { voeten(t); }
      const lp = d.lokaal(nic.g.position.clone()); if (lp.x > ZB.x - ZB.b / 2 && lp.x < ZB.x + ZB.b / 2 && lp.z > ZB.z - ZB.d / 2 && lp.z < ZB.z + ZB.d / 2) inWater++;
      if (LJ && f !== "rust" && Math.round(t * 10) % 3 === 0) { const L = LJ.lijfVorm(nic.m, { armen: false }); let diep = 0; for (const q of h.oppWereld(NN.net)) if (L.box.containsPoint(q) && L.binnen(q)) diep = Math.max(diep, L.afstand(q).d); maxLijf = Math.max(maxLijf, diep); }
    }
    { const c = nic.g.position.clone().add(V(0, 0.8, 0)); cam.position.copy(d.wereld(ZB.x - 2, 0, ZB.z - ZB.d / 2 - 1.2)).setY(c.y + 1.2); cam.lookAt(c); cam.updateMatrixWorld(); h.teken(cam, "nicoleNet-9-terug-aan-het-werk"); } { const c = NN.net.getWorldPosition(V()).add(V(0, 0.5, 0)), n = d.wereld(0, 0, 1).sub(d.wereld(0, 0, 0)), x = d.wereld(1, 0, 0).sub(d.wereld(0, 0, 0)); cam.position.copy(c).addScaledVector(n, 2.2).addScaledVector(x, 1.2).add(V(0, 0.3, 0)); cam.lookAt(c); cam.updateMatrixWorld(); h.teken(cam, "nicoleNet-9-netje-terug"); }
    notitie(`fasen: ${fasen.join(" > ")}; ${halen} halen bekeken; netje hooguit ${Math.round(maxRand * 1000)} mm in rand/bodem, ${Math.round(maxLijf * 1000)} mm in haar lijf; ${inWater} keer Nicole boven het water; voeten bij het scheppen ${Math.round(voetMin * 1000)} tot ${Math.round(voetMax * 1000)} mm boven de vloer, hooguit ${Math.round(zichtMax * 1000)} mm van het zichtbare oppervlak (${voetWater} keer boven het water); handen hooguit ${Math.round((H.voorMax ?? 0) * 100)} cm extra naar voren en ${Math.round((H.laagMax ?? 0) * 100)} cm lager, steel minstens ${Math.round((H.diepMin ?? 0) * 57)}° omlaag (getoetst in de greepbank: hooguit 4 cm, 0 cm, minstens 46°); nog ${Z.vissen.length} vissen in het bad`);
    if (maxRand > 0.01) notitie(`FOUT: het netje steekt ${Math.round(maxRand * 100)} cm in de rand of de bodem`); if (maxLijf > 0.015) notitie(`FOUT: het netje steekt ${Math.round(maxLijf * 100)} cm in Nicoles lijf`); if (inWater) notitie("FOUT: Nicole stond boven het water"); if (voetMax > 0.02 || voetMin < -0.02 || voetWater) notitie(`FOUT: de voeten staan bij het scheppen niet op de tegels (${Math.round(voetMin * 1000)} tot ${Math.round(voetMax * 1000)} mm, ${voetWater} keer boven het water)`);
    if (NN.N.fase !== "rust") notitie("FOUT: na 120 s is Nicole nog niet klaar: fase " + NN.N.fase);
  } };

  // Scenario 2-12: `badmeester` (src/badmeester.js). Dave springt in het zwembad (nagebootst: Bobs zwemmen zit nog niet in deze tak; de sprong is
  // een boog van de rand het water in, daarna watertrappen met het hoofd boven water). Bob is een bot: hij verschijnt in het raam van het torentje,
  // fluit, gooit de boei; de teckels blaffen onder het raam; daarna pak je de boei vanaf de rand op. Beelden badmeester-<nr>-<wat>.png.
  sc.badmeester = { zaad: 1701, speler: "paul", async doe({ S, W, T, V, wacht, tot, loopNaar, knop, moment, notitie }) {
    const h = H.hulp(), BM = W.badmeester, d = W.domein, ZB = d.zwembad, WATER = ZB.y - 0.12, dave = S.C.dave, bob = S.C.bob, hu = W.huis;
    if (!BM) { notitie("FOUT: geen W.badmeester"); return; }
    const r = S.renderer, cam = new T.PerspectiveCamera(40, r.domElement.width / r.domElement.height, 0.05, 300);
    const kijk = (naam, van, naar) => { cam.position.copy(van); cam.lookAt(naar); cam.updateMatrixWorld(); h.teken(cam, "badmeester-" + naam); };
    const bobVoor = { p: bob.g.position.clone(), clip: bob.m.huidig };
    // Paul op de rand aan de kant van het torentje, een eind van de plek waar de boei komt
    await loopNaar(plat(d.wereld(ZB.x + 3, 0, ZB.z - ZB.d / 2 - 0.6)), { wat: "de rand van het zwembad", max: 40 }); moment();
    // de sprong: Dave van de verre rand in een boog het water in
    const van = d.wereld(ZB.x + 2, 0, ZB.z + ZB.d / 2 + 0.3); van.y = ZB.y; const naar = d.wereld(ZB.x + 2, 0, ZB.z + ZB.d / 2 - 1.6); naar.y = WATER - 1.3;
    dave.weg = true; dave.badmeester = true; dave.zit = false; dave.m.zet("vliegen", 1, 0, true); const yaw = Math.atan2(naar.x - van.x, naar.z - van.z); let ts = 0, gesprongen = false;
    H.naStap = () => { ts += 1 / 30; const u = Math.min(1, ts / 0.9), p = van.clone().lerp(naar, u); p.y = van.y + (naar.y - van.y) * u + Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.9;
      dave.g.position.copy(p); dave.g.rotation.set(0, yaw, 0); if (u >= 1 && !gesprongen) { gesprongen = true; dave.m.zet("watertrappen", 1, null, true); } dave.m.mixer.update(1 / 30); };
    await wacht(0.35); kijk("1-sprong", d.wereld(ZB.x - 2, 0, ZB.z - ZB.d / 2 - 2).setY(ZB.y + 2.2), dave.g.position.clone());
    // Bob in het raam
    if (!(await tot(() => BM.fase === "fluit", 6))) { notitie(`FOUT: Bob komt niet bij het raam (fase ${BM.fase})`); H.naStap = null; return; }
    const rp = hu.raam.clone(), buiten = hu.uit(0, 0, 1).sub(hu.uit(0, 0, 0)).setY(0).normalize(), opzij = V(buiten.z, 0, -buiten.x);
    notitie(`Bob bij het raam: ${bob.g.position.distanceTo(BM.raam).toFixed(2)} m van de plek in de opening; zijn hoofd ${(bob.m.plek("DEF-head").y - (rp.y - hu.RAAM.h / 2)).toFixed(2)} m boven de vensterbank`);
    await wacht(1.45);
    { const m = BM.fluitje.getObjectByName("mond").getWorldPosition(V()), hd = bob.m.plek("DEF-head"), f = V(Math.sin(bob.g.rotation.y), 0, Math.cos(bob.g.rotation.y));
      notitie(`fluitje bij de mond: het mondstuk ${((m.y - hd.y) * 100).toFixed(1)} cm boven het hoofdbot, ${(m.clone().sub(hd).dot(f) * 100).toFixed(1)} cm ervoor; handpalm tot de knoop greep ${(h.palm(bob, "R").distanceTo(BM.fluitje.getObjectByName("greep").getWorldPosition(V())) * 100).toFixed(1)} cm`); }
    kijk("2-fluit", rp.clone().addScaledVector(buiten, 2.2).add(V(0, -0.35, 0)).addScaledVector(opzij, 0.6), rp.clone().add(V(0, 0.15, 0)));
    { const g = BM.fluitje.getObjectByName("greep").getWorldPosition(V()); kijk("2d-fluit-dichtbij", g.clone().addScaledVector(buiten, 0.55).addScaledVector(opzij, -0.45).add(V(0, 0.05, 0)), g); }
    kijk("2b-fluit-ver", d.wereld(ZB.x - 3, 0, ZB.z - ZB.d / 2 - 1).setY(ZB.y + 1.7), rp.clone().add(V(0, -1.6, 0)));
    // de boei: in de lucht en in het water
    // de boei in de handen, elk beeld: hoe ver is de verste handpalm van de ring (de waakhond telt tot 6 cm als vastgehouden); beeld 2c bij het uithalen
    let ergst = 0, ergstT = "", foto2c = false;
    for (let i = 0; i < 240 && BM.fase !== "kijkt"; i++) { const b = BM.boei?.g;
      if (b?.visible && (BM.fase === "boei" || BM.fase === "gooi")) { b.updateMatrixWorld(true); const pts = h.oppWereld(b), af = Math.max(...["L", "R"].map((k) => { const pk = h.palm(bob, k); return pts.reduce((m, q) => Math.min(m, q.distanceTo(pk)), Infinity); })); if (af > ergst) { ergst = af; ergstT = `${BM.fase} op ${H.tijd.toFixed(2)} s`; }
        if (!foto2c && BM.fase === "gooi") { foto2c = true; await wacht(0.25); kijk("2c-boei-vast", rp.clone().addScaledVector(buiten, 2.6).add(V(0, -0.2, 0)).addScaledVector(opzij, -0.8), b.localToWorld(BM.boei.lok.clone())); } }
      await wacht(1 / 30); }
    notitie(`boei in Bobs handen (elk beeld): de verste handpalm hooguit ${(ergst * 100).toFixed(1)} cm van de ring (${ergstT})`);
    if (!(await tot(() => BM.fase === "kijkt", 8))) notitie(`FOUT: Bob gooit de boei niet (fase ${BM.fase})`);
    await wacht(0.6); const bp = () => BM.boei?.g.position.clone() ?? V();
    kijk("3-boei-lucht", d.wereld(ZB.x - 2, 0, ZB.z + ZB.d / 2 + 4).setY(ZB.y + 3), bp().lerp(rp, 0.35));
    await wacht(3.5); const B_ = BM.boei, mid = B_ ? B_.g.localToWorld(B_.lok.clone()) : V(), ld = d.lokaal(mid.clone());
    const inBad = Math.abs(ld.x - ZB.x) < ZB.b / 2 && Math.abs(ld.z - ZB.z) < ZB.d / 2;
    notitie(`boei na 3,5 s: ${inBad ? "in het bad" : "NIET in het bad"} (lokaal ${ld.x.toFixed(2)}, ${ld.z.toFixed(2)}), midden ${((mid.y - WATER) * 100).toFixed(1)} cm t.o.v. het water, snelheid ${B_?.body.velocity.length().toFixed(2)} m/s, nat ${B_?.nat}`);
    if (!inBad) notitie("FOUT: de boei ligt niet in het zwembad"); else if (Math.abs(mid.y - WATER) > 0.06) notitie(`FOUT: de boei drijft niet op het water (${((mid.y - WATER) * 100).toFixed(1)} cm)`);
    kijk("4-boei-water", mid.clone().add(V(0, 2.2, 0)).addScaledVector(buiten, 2.5), mid);
    // de teckels onder het raam (Bob staat er nog)
    await tot(() => [...BM.honden.values()].filter((x) => x.aan).length >= 3 || BM.fase === "weg", 14); await wacht(0.6);
    const aan = [...BM.honden.entries()].filter(([, x]) => x.aan); notitie(`teckels onder het raam: ${aan.length} van ${W.teckels.lijst.length}; blaffen tot nu: ${BM.tel.blaf}, fluiten: ${BM.tel.fluit}`);
    if (aan.length) { const c = aan.reduce((s, [t]) => s.add(t.groep.position), V()).multiplyScalar(1 / aan.length); kijk("5-teckels", c.clone().addScaledVector(opzij, 2.4).addScaledVector(buiten, 0.6).add(V(0, 0.35, 0)), c.clone().add(V(0, 0.25, 0)));
      kijk("5b-teckels-raam", c.clone().addScaledVector(buiten, 6).addScaledVector(opzij, 2.5).add(V(0, 1.2, 0)), c.clone().add(V(0, 2.2, 0)).addScaledVector(buiten, -0.8)); }
    // Bob weer weg, terug waar hij was; de teckels houden na een tijdje op
    if (!(await tot(() => BM.fase === "rust", 10))) notitie(`FOUT: Bob is na 10 s nog bij het raam (fase ${BM.fase})`);
    notitie(`Bob na afloop ${bob.g.position.distanceTo(bobVoor.p).toFixed(3)} m van waar hij was, beweging ${bob.m.huidig} (was ${bobVoor.clip}), weg=${!!bob.weg}`);
    kijk("6-raam-leeg", rp.clone().addScaledVector(buiten, 2.6).add(V(0, -0.3, 0)), rp.clone());
    const stil = await tot(() => BM.honden.size === 0, 16); notitie(stil ? "teckels: na afloop weer hun eigen gang" : `FOUT: nog ${BM.honden.size} teckels bij het raam na 16 s`);
    // de boei oppakken vanaf de rand (net als elk los ding)
    H.naStap = null;
    if (B_) { const m2 = B_.g.localToWorld(B_.lok.clone()), l2 = d.lokaal(m2.clone()), rand = d.wereld(l2.x, 0, ZB.z - ZB.d / 2 - 0.35);
      await loopNaar(plat(rand), { wat: "de rand bij de boei", r: 0.15, max: 30 }); S.loop.yaw = Math.atan2(m2.x - S.loop.pos.x, m2.z - S.loop.pos.z); await wacht(0.3);
      const ok = await knop("A", "Pak op"); await wacht(0.6); moment(); notitie(ok && W.fys.vast === B_ ? "boei opgepakt vanaf de rand" : `FOUT: boei niet op te pakken (afstand ${S.loop.pos.distanceTo(m2).toFixed(2)} m)`);
      kijk("7-opgepakt", S.peppie.g.position.clone().addScaledVector(buiten, -2.8).add(V(0, 1.6, 0)), S.peppie.g.position.clone().add(V(0, 0.9, 0))); }
    dave.weg = false; dave.terug?.(true); await wacht(0.2); dave.badmeester = false;
  } };

  // Scenario 2-12: `beverrat` (src/beverrat.js): twee kippen na elkaar in het water bij de middelste steiger; de beverrat komt (kans op 1, de meerval
  // even uit), zwemt erheen, bijt en zwemt de eerste keer met de kip weg en duikt de tweede keer meteen. Notities: of het model pas bij de eerste kip
  // laadt, de fasen met tijden, waterlijn (kop boven water), afstand kip-bek in de bek, en of hij daarna weg is. Beelden `beverrat-<kip>-<nr>-<fase>.png`.
  sc.beverrat = { zaad: 1801, speler: "paul", async doe({ S, W, T, V, wacht, tot, moment, notitie }) {
    const h = H.hulp(), K = S.kippen, Wt = K.water, br = W.beverrat; if (!br || !Wt?.ratStap) { notitie("FOUT: geen W.beverrat"); return; }
    notitie(`voor de eerste kip: beverratmodel ${K.scene.getObjectByName("beverrat") ? "AL geladen (FOUT)" : "nog niet geladen"}`);
    const kg = Wt.gedrag["dieren/beverrat"].kip, oud = { ...kg }, mv = Wt.meerval; Object.assign(kg, { grijpt: 1, kijkt_s: 2.5, ziet_m: 80 }); Wt.meerval = () => null;
    const r = S.renderer, cam = new T.PerspectiveCamera(38, r.domElement.width / r.domElement.height, 0.05, 300);
    const kijk = (naam, van, naar) => { cam.position.copy(van); cam.lookAt(naar); cam.updateMatrixWorld(); h.teken(cam, "beverrat-" + naam); };
    // een plek in het water: 6-16 m van de middelste steiger, minstens 3 m van de kant
    const m = W.steiger.midden; let plek = null;
    for (let d = 6; d <= 16 && !plek; d += 0.5) for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d; if (Wt.nat(x, z) && W.oever(x, z) > 3) { plek = V(x, 0, z); break; } }
    if (!plek) { notitie("FOUT: geen water bij de steiger gevonden"); return; }
    for (const [nr, duikt] of [[1, 0], [2, 1]]) {
      kg.duikt = duikt; const k = K.lijst[nr + 2]; k.vlucht = null; k.actie = null; k.g.position.set(plek.x, 0, plek.z); K.inWater(k); const t0 = H.tijd;
      if (!(await tot(() => k.nat?.rat, 15))) { notitie(`FOUT: kip ${nr}: de beverrat komt niet (model ${S.kippen.scene.getObjectByName("beverrat") ? "geladen" : "niet geladen"})`); continue; }
      const R = k.nat.rat, g = R.g, u = g.userData, fasen = [`zwemt ${(H.tijd - t0).toFixed(1)} s`]; let fase = R.fase, ergst = 0, kopOnder = 0, beelden = 0;
      notitie(`kip ${nr}: beverrat verschijnt ${g.position.distanceTo(k.g.position).toFixed(1)} m van de kip; model ${g.getObjectByName("vacht") ? "beverrat.glb" : "?"}`);
      const zij = () => { const w = g.position.clone().sub(m).setY(0).normalize(), o = V(w.z, 0, -w.x); return g.position.clone().addScaledVector(w, 1.25).addScaledVector(o, 0.5).add(V(0, 0.65, 0)); };   // vanaf de kant van het open water (niet de steiger)
      await wacht(1.6); kijk(`${nr}-1-zwemt`, zij(), g.position.clone().add(V(0, 0.05, 0)));
      { const bk = u.bek(); notitie(`kip ${nr} zwemt: bek ${(bk.y * 100).toFixed(1)} cm t.o.v. het water, groep ${(g.position.y * 100).toFixed(1)} cm`); }
      for (let i = 0; i < 30 * 40 && k.nat?.rat; i++) { await wacht(1 / 30);
        if (R.fase !== fase) { fase = R.fase; fasen.push(`${fase} ${(H.tijd - t0).toFixed(1)} s`); if (fase === "weg" || fase === "duik") { await wacht(0.1); kijk(`${nr}-3-${fase}`, zij(), g.position.clone()); } }
        if (R.vast && R.fase !== "duik") { const bk = u.bek(); ergst = Math.max(ergst, k.g.position.distanceTo(bk)); if (bk.y < 0) kopOnder++; if (R.fase === "bijt" && !beelden++) { await wacht(0.2); kijk(`${nr}-2-bijt`, zij(), bk); } } }
      fasen.push(`weg ${(H.tijd - t0).toFixed(1)} s`); notitie(`kip ${nr} (duikt ${duikt}): ${fasen.join(" → ")}; kip-oorsprong tot de bek hooguit ${(ergst * 100).toFixed(0)} cm; bek onder water in ${kopOnder} beelden met de kip vast`);
      notitie(`kip ${nr} daarna: beverrat ${g.visible ? "NOG ZICHTBAAR (FOUT)" : "weg"}, kip ${k.g.visible ? "nog zichtbaar" : "weg"}, K.rat ${K.rat ? "bezet (FOUT)" : "vrij"}`); moment();
      kijk(`${nr}-4-na`, zij(), g.position.clone().setY(0));
    }
    Object.assign(kg, oud); Wt.meerval = mv;
  } };

  // Zelftest (alleen met --zelftest): doet de twee oude fouten na en kijkt of de waakhond ze ziet. Dit is het enige stuk dat iets aan het spel
  // verschuift, en alleen in deze onzichtbare browser: Wim in zithouding op de grond naast de bank, en Paul in zithouding op het water zonder boot.
  sc.zelftest = { zaad: 909, speler: "paul", zelftest: true, async doe({ S, W, T, V, wacht, moment }) {
    const wim = S.C.wim, tafel = new T.Box3().setFromObject(W.tafel).getCenter(new T.Vector3()), weg = plat(wim.g.position).sub(plat(tafel)).normalize();
    const o = wim.g.position.clone(), boven = o.y - W.vloer(o.x, o.z), naast = o.clone().addScaledVector(weg, 0.55);
    H.naStap = () => { const p = wim.g.position; p.x = naast.x; p.z = naast.z; p.y = W.vloer(p.x, p.z) + boven - 0.45; };   // 55 cm opzij en 45 cm lager: naast de bank, billen op het gras
    await wacht(1.2); moment(); H.naStap = null;
    S.start("belly"); const boten = S.peppie.g.parent.children.filter((o) => o.getObjectByName?.("stang"));
    H.naStap = () => { for (const b of boten) b.visible = false; };   // de bellyboat weg: Paul zit in zithouding op het water
    await wacht(1.2); moment(); H.naStap = null;
  } };
})();
