// node tools/binnenogen.cjs — binnen kijk je door je eigen ogen (Bob 2-12): in de duiventil (de kamer, de entree, het gangetje) de camera in je hoofd; je hoofd is weg, je lijf
// zie je (Bob 5-12: je vuisten en voeten bij slaan en schoppen; de keuze zelf: tools/davewakker.cjs);
// buiten weer van achter. Beelden (BEELD=1): <tmp>/lot/ogen-*.png
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap();
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  // zet je ergens neer (assen van het domein, of van de toren), een paar beelden lopen, en kijk waar de camera is
  const zet = (x, z, toren = false) => p.evaluate(([x, z, toren]) => { const s = window.__spel, W = s.W, d = W.domein, q = toren ? d.torenBinnen.groep.localToWorld(new s.THREE.Vector3(x, 0, z)) : d.wereld(x, d.duiventil.y + 0.3, z);
    s.loop.pos.set(q.x, W.vloer(q.x, q.z, toren ? d.torenBinnen.groep.position.y + d.torenBinnen.y0 + 0.3 : q.y), q.z); for (let i = 0; i < 4; i++) { s.MISSIES.vrij[1](0.05); s.invoer.Atik = s.invoer.Btik = false; }
    const kop = s.peppie.m.plek("DEF-head"); return { fp: !!s.cam.fp, zicht: s.peppie.g.visible, kop: +s.peppie.m.object.getObjectByName("DEF-head").scale.x.toFixed(3), afstand: +s.camera.position.distanceTo(kop).toFixed(2) }; }, [x, z, toren]);
  const beeld = async (n) => { if (process.env.BEELD) { await p.waitForTimeout(600); await p.screenshot({ path: `${UIT}/ogen-${n}.png`, timeout: 300000 }); } };
  let r = await zet(5.5, -5.2); console.log("gangetje", JSON.stringify(r)); moet(r.fp && r.zicht && r.kop < 0.01 && r.afstand < 0.3, "in het gangetje: door je eigen ogen, je hoofd weg, je lijf zichtbaar"); await beeld("gang");
  r = await zet(9.0, -6.2); console.log("keuken", JSON.stringify(r)); moet(r.fp && r.afstand < 0.3, "in de keuken ook (Bob 6-12)"); await beeld("keuken");
  r = await zet(12.6, -6.0); console.log("slaapkamer", JSON.stringify(r)); moet(r.fp && r.afstand < 0.3, "in de slaapkamer achter de keuken ook"); await beeld("slaapkamer");
  r = await zet(5.0, -2.8); console.log("entree", JSON.stringify(r)); moet(r.fp && r.afstand < 0.3, "in de entree ook"); await beeld("entree");
  r = await zet(-0.6, -0.6, true); console.log("duiventil", JSON.stringify(r)); moet(r.fp && r.afstand < 0.3, "in de duiventil ook"); await beeld("duif");
  r = await zet(-6, 4); console.log("buiten", JSON.stringify(r)); moet(!r.fp && r.zicht && r.kop > 0.99 && r.afstand > 1.5, "buiten: weer van achter, je hoofd terug"); await beeld("buiten");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
