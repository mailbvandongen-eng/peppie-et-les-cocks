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
    await loopNaar(plat(p).addScaledVector(weg, 0.9), { wat: "naast Wim", max: 40 });
    for (let i = 0; i < 3; i++) { S.invoer.slaTik = true; await wacht(0.6); }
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
    await loopNaar(plat(dave.g.position).addScaledVector(weg, 1.3), { wat: "naast Dave", r: 1.0, max: 40 });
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
