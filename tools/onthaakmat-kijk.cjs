// node tools/onthaakmat-kijk.cjs — (Bob 4-12) beelden van de onthaakmat met een meerval erop, zonder mensen, van boven en schuin;
// in <tmp>/lot/onthaakmat. Daarna naast ref/onthaakmat-1..3.jpg leggen.
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const UIT = uitmap("onthaakmat");
(async () => { const b = await lanceer(), p = await b.newPage({ viewport: { width: 960, height: 540 } }); await serveer(p);
  let fout = 0; p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-mat", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1500000 });
  await p.evaluate(async () => { const s = window.__spel, W = s.W; document.querySelector("#menu").hidden = true; s.spel.modus = "kijk"; s.spel.geenBeeld = true;
    W.mat.M.u = W.mat.__.L; W.mat.M.open = true; W.mat.vorm();     await W.mat.vanAnder([W.mat.o.localToWorld(new s.THREE.Vector3(0, 0, W.mat.__.Z0)).x, W.mat.o.localToWorld(new s.THREE.Vector3(0, 0, W.mat.__.Z0)).z, W.mat.o.rotation.y, 1, 0, 1.85]); });
  await p.waitForTimeout(4000);
  for (const [naam, hoog, opzij] of [["mat-boven", 3.2, 0.4], ["mat-schuin", 1.5, 2.0]]) {
    const png = await p.evaluate(([hoog, opzij]) => { const s = window.__spel, W = s.W, T = s.THREE, c = W.mat.o.localToWorld(new T.Vector3(0.1, 0, -0.2)), x = new T.Vector3(Math.cos(W.mat.o.rotation.y), 0, -Math.sin(W.mat.o.rotation.y));
      s.camera.position.copy(c).addScaledVector(x, opzij).add(new T.Vector3(0, hoog, 0)); s.camera.lookAt(c); s.zon.target.position.copy(c); s.zon.position.copy(c).add(new T.Vector3(40, 70, 25));
      s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); }, [hoog, opzij]);
    require("fs").writeFileSync(`${UIT}/${naam}.png`, Buffer.from(png.split(",")[1], "base64")); console.log("beeld", `${UIT}/${naam}.png`); }
  console.log(await p.evaluate(() => { const M = window.__spel.W.mat.M; return JSON.stringify({ vis: !!M.vis, zicht: M.vis?.g.visible, y: M.vis?.g.position.y }); }));
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
