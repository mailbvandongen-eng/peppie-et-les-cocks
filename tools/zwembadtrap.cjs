// node tools/zwembadtrap.cjs — (Bob 3-12, wachtrij nr. 2 en 3) beelden van de zwembadtrap met de RVS-leuning en van de lange picknicktafel met wie
// eraan zit, in <tmp>/lot/zwembadtrap. Daarna naast Pauls foto leggen (ref/huis-zwembad-1.jpg, voorbeeld/zwembad.JPEG).
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const UIT = uitmap("zwembadtrap");
// [naam, oog, doel]: domein-assen (x west, z naar de rivier), y boven de grond; "tafel:" = in de assen van de picknicktafel (langs, hoogte, dwars)
const STANDPUNTEN = [
  ["trap-foto", [12.5, 1.6, 13.5], [4.6, 0.4, 5.5]],
  ["trap-dicht", [8.2, 1.5, 9.6], [4.7, -0.4, 7.0]],
  ["trap-opzij", [6.5, 2.4, 3.6], [5.0, -0.6, 8.5]],
  ["tafel:schuin", [3.4, 1.8, 3.2], [0, 0.6, 0]],
  ["tafel:boven", [0.1, 6.5, 0.4], [0, 0.6, 0]],
];
(async () => {
  const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await serveer(p);
  let fout = 0; p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(() => { document.querySelector("#menu").hidden = true; window.__spel.spel.modus = "kijk"; window.__spel.spel.geenBeeld = true; });   // zoals tools/kijk.cjs: niet starten, alleen kijken (sneller op SwiftShader)
  await p.waitForTimeout(3000);
  for (const [naam, oog, doel] of STANDPUNTEN) {
    await p.evaluate(([naam, oog, doel]) => { const s = window.__spel, W = s.W, d = W.domein, T = s.THREE; let o, t;
      if (naam.startsWith("tafel:")) { W.tafel.updateMatrixWorld(true); const m = W.tafel.matrixWorld; o = new T.Vector3(...oog).applyMatrix4(m); t = new T.Vector3(...doel).applyMatrix4(m); }
      else { const V = (a) => { const w = d.wereld(a[0], 0, a[2]); w.y = Math.max(0, W.hoogte(w.x, w.z)) + a[1]; return w; }; o = V(oog); t = V(doel); }
      s.camera.position.copy(o); s.camera.lookAt(t); s.zon.target.position.copy(t); s.zon.position.copy(t).add(new T.Vector3(40, 70, 25)); }, [naam, oog, doel]);
    // zelf één beeld tekenen en het canvas uitlezen: p.screenshot wacht op de beeldlus en liep op SwiftShader na 10 minuten vast
    const png = await p.evaluate(() => { const s = window.__spel; s.spel.geenBeeld = true; s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); });
    require("fs").writeFileSync(`${UIT}/${naam.replace(":", "-")}.png`, Buffer.from(png.split(",")[1], "base64")); console.log(naam, new Date().toLocaleTimeString()); }
  // wie zit er aan de tafel, en zit iedereen op een bank (niet erin, niet ernaast)?
  console.log(await p.evaluate(() => { const s = window.__spel, W = s.W, T = s.THREE; W.tafel.updateMatrixWorld(true); const inv = W.tafel.matrixWorld.clone().invert(), uit = [];
    const zit = []; W.tafel.traverse((o) => { if (/^zit-\d$/.test(o.name)) zit.push(o.name); });
    for (const [naam, w] of Object.entries(s.C ?? {})) { if (!w?.g?.visible) continue; const l = w.g.position.clone().applyMatrix4(inv); if (Math.abs(l.x) < 2.2 && Math.abs(l.z) < 1.4) uit.push(`${naam}: langs ${l.x.toFixed(2)}, hoogte ${l.y.toFixed(2)}, dwars ${l.z.toFixed(2)}, zit ${!!w.zit}`); }
    const bb = new T.Box3().setFromObject(W.tafel), m = bb.getSize(new T.Vector3()); return `tafel ${m.x.toFixed(2)} × ${m.y.toFixed(2)} × ${m.z.toFixed(2)} m (wereld-assen); zitplekken ${zit.length}\n` + uit.join("\n"); }));
  console.log(JSON.stringify(await p.evaluate(() => window.__spel.W.domein.zwembad)));
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
