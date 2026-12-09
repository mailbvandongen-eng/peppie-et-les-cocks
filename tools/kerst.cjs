// node tools/kerst.cjs — (Bob 7-12) iedereen een kerstmuts op (Daves pet af), en de kerstboom op het veld vóór de buitentafel, hard.
// MOOI=1: beelden van de koppen en de boom in <tmp>/lot/kerst/.
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap("kerst");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-kerst", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(() => { const s = window.__spel, W = s.W, V3 = () => new s.THREE.Vector3(); const mensen = [...Object.values(s.C), ...W.bewonersLijst];
    const metMuts = mensen.filter((w) => w.m.muts && w.m.muts.parent).map((w) => w.m.naam); const daveP = s.C.dave.m.pet ? s.C.dave.m.pet.visible : null;
    // de muts boven op het hoofd: boven het hoofdbot
    const hoog = mensen.map((w) => { w.g.updateMatrixWorld(true); const k = w.m.object.getObjectByName("DEF-head").getWorldPosition(V3()), m = new s.THREE.Box3().setFromObject(w.m.muts).getCenter(V3()); return +m.distanceTo(k).toFixed(3); });   /* afstand: Bob slaapt (ligt) in de toren */
    const B = W.kerstboom, bb = B ? new s.THREE.Box3().setFromObject(B) : null, c = bb?.getCenter(V3());
    return { aantal: mensen.length, metMuts, daveP, hoog, boom: !!B, boomH: bb ? +(bb.max.y - bb.min.y).toFixed(2) : 0, hard: c ? W.botst(c.x, c.z, null) : false, slinger: W.kerstVersiering?.children.length ?? 0 }; });
  console.log(JSON.stringify(r));
  moet(r.metMuts.length === r.aantal, `iedereen een kerstmuts (${r.metMuts.join(",")})`);
  moet(r.daveP === false || r.daveP === null, "Daves pet is af");
  moet(r.hoog.every((h) => h > 0.05 && h < 0.35), `de muts zit op het hoofd (${r.hoog.join(", ")} m van het hoofdbot)`);
  moet(r.boom && r.boomH > 2 && r.boomH < 2.6, `de kerstboom staat er (${r.boomH} m)`);
  moet(r.hard, "de kerstboom is hard");
  moet(r.slinger >= 12, `kerstversiering langs de muur (${r.slinger} stukken)`);
  if (process.env.MOOI || process.env.BEELD) { for (const [naam, wie, achter] of [["dave", "dave", 0], ["dave-achter", "dave", 1], ["paul-achter", "paul", 1], ["nicole", null, 0]]) {
      await p.evaluate(([wie, achter]) => { const s = window.__spel, w = wie ? s.C[wie] : s.W.bewonersLijst[1]; w.g.updateMatrixWorld(true); const k = w.m.object.getObjectByName("DEF-head").getWorldPosition(new s.THREE.Vector3()), f = new s.THREE.Vector3(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y));
        s.spel.modus = "kijk"; s.camera.position.copy(k).addScaledVector(f, achter ? -0.9 : 0.9).add(new s.THREE.Vector3(0.25, 0.15, 0)); s.camera.lookAt(k.x, k.y + 0.08, k.z); s.spel.teken(); return s.renderer.domElement.toDataURL("image/jpeg", 0.85); }, [wie, achter]).then((d) => require("fs").writeFileSync(`${UIT}/muts-${naam}.jpg`, Buffer.from(d.split(",")[1], "base64"))); }
    await p.evaluate(() => { const s = window.__spel, B = s.W.kerstboom; s.camera.position.copy(B.position).add(new s.THREE.Vector3(4, 2, 4)); s.camera.lookAt(B.position.x, B.position.y + 1.1, B.position.z); s.spel.teken(); return s.renderer.domElement.toDataURL("image/jpeg", 0.85); }).then((d) => require("fs").writeFileSync(`${UIT}/boom.jpg`, Buffer.from(d.split(",")[1], "base64")));
    await p.evaluate(() => { const s = window.__spel, d = s.W.domein, oog = d.wereld(-6.5, d.gy(-6.5, 6) + 1.7, 7), doel = d.wereld(-6.5, d.gy(-6.5, 0.3) + 2.2, 0); s.camera.position.copy(oog); s.camera.lookAt(doel); s.spel.teken(); return s.renderer.domElement.toDataURL("image/jpeg", 0.85); }).then((d) => require("fs").writeFileSync(`${UIT}/muur.jpg`, Buffer.from(d.split(",")[1], "base64"))); }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
