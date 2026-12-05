// node tools/steigerfotos.cjs — (Bob 5-12) de drie steigers uit dezelfde hoek als Bobs foto's (ref/), om ze naast elkaar te leggen.
// Beelden in <tmp>/lot/steigerfotos/<naam>.png (of SPEL_UIT). Extra argument: alleen de standpunten waarvan de naam dit bevat.
// Standpunten in steiger-assen: x langs de oever (lokaal, vanaf het midden van de steiger), z naar de rivier (vanaf de oever, z0), y boven het
// water (w) of boven de grond (g).
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const UIT = uitmap("steigerfotos"), FILTER = process.argv[2] ?? "";
// [naam, steiger, oog [x, y, z, w|g], doel [x, y, z, w|g], foto]
const STANDPUNTEN = [
  ["links-overzicht", "links", [-6.5, 1.6, -3.2, "g"], [0.5, 0.4, 1.0, "w"], "linker-steiger-overzicht.jpg (beeld 2-3)"],
  ["links-water", "links", [0.5, 0.9, 11, "w"], [0, 1.2, -1, "w"], "middelste-steiger-vanaf-water.jpg (groene boot links, stenen trap)"],
  ["midden-wim", "midden", [2.5, 3.2, -5.5, "g"], [0.2, 0.4, 1.4, "w"], "wim-middelste-steiger.png"],
  ["midden-water", "midden", [0.5, 0.9, 11, "w"], [0, 1.2, -1, "w"], "middelste-steiger-vanaf-water.jpg"],
  ["rechts-water", "rechts", [6, 3.0, 7.5, "w"], [-0.5, 0.8, 0.5, "w"], "rechter-steiger.png (de vakantieboot ligt hier vóór de steiger: van opzij en hoger)"],
  ["rechts-midden-boot", "rechts", [10, 2.6, 26, "w"], [10, 1.5, 0, "w"], "rechter-en-middelste-steiger.jpg"],
];
(async () => {
  const b = await lanceer(); const p = await b.newPage({ viewport: { width: 1000, height: 560 } }); await serveer(p);
  let fout = 0; p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-steigerfotos", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(() => { document.querySelector("#menu").hidden = true; window.__spel.spel.modus = "kijk"; window.__spel.spel.geenBeeld = true; });
  await p.waitForTimeout(4000);
  for (const [naam, st, oog, doel, foto] of STANDPUNTEN) { if (FILTER && !naam.includes(FILTER)) continue;
    const png = await p.evaluate(([st, oog, doel]) => { const s = window.__spel, W = s.W, d = W.domein, S = d.steigers.find((x) => x.naam === st);
      const P = ([x, y, z, k]) => { const w = d.wereld(S.x + x, 0, S.z0 + z); w.y = (k === "g" ? Math.max(0, W.hoogte(w.x, w.z)) : 0) + y; return w; };
      const o = P(oog), t = P(doel); s.camera.position.copy(o); s.camera.lookAt(t); s.zon.target.position.copy(t); s.zon.position.copy(t).add(new s.THREE.Vector3(40, 70, 25));
      s.spel.geenBeeld = true; s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); }, [st, oog, doel]);
    require("fs").writeFileSync(`${UIT}/${naam}.png`, Buffer.from(png.split(",")[1], "base64")); console.log(naam, "←", foto, new Date().toLocaleTimeString()); }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
