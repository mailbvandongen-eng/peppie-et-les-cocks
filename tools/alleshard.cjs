// node tools/alleshard.cjs — (Bob 6-12 "zoveel zachte dingen, maak alles hard") je loopt niet meer door: het stalen bootje op het gras (3,6 m),
// de campingstoelen en kratten in de tuin, en boomstammen. Wel nog tussen de dingen door.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-hard2", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, W = s.W, out = {}; await new Promise((r) => setTimeout(r, 6000));   // hardUitCatalogus loopt elke 5 s
    const V3 = () => new s.THREE.Vector3(), mid = (o) => new s.THREE.Box3().setFromObject(o).getCenter(V3());
    const bo = W.stalenBootje; const c = mid(bo); out.bootMidden = W.botst(c.x, c.z, null);
    // langs de lengte van het bootje: ook de punten 1,4 m uit het midden zijn hard
    const q = new s.THREE.Quaternion(); bo.getWorldQuaternion(q); const e = new s.THREE.Euler().setFromQuaternion(q, "YXZ"); let hardLangs = 0;
    for (const k of [-1.4, 1.4]) for (const [ax, az] of [[Math.cos(e.y), -Math.sin(e.y)], [Math.sin(e.y), Math.cos(e.y)]]) if (W.botst(c.x + ax * k, c.z + az * k, null)) hardLangs++;
    out.bootLangs = hardLangs;
    const stoelen = []; s.scene.traverse((o) => { if (o.userData?.pad === "meubels/campingstoel.glb" && o.visible) stoelen.push(o); });
    out.stoelen = stoelen.length; out.stoelHard = stoelen.filter((o) => { const m = mid(o); return W.botst(m.x, m.z, null); }).length;
    const stam = W.bomenLijst.find((t) => t.soort !== "struik" && t.h > 8); out.stam = W.botst(stam.x, stam.z, null); out.naastStam = W.botst(stam.x + 2.5, stam.z, null) && W.botst(stam.x - 2.5, stam.z, null);
    return out; });
  console.log(JSON.stringify(r));
  moet(r.bootMidden && r.bootLangs >= 2, "het stalen bootje op het gras is hard, over zijn hele lengte");
  moet(r.stoelen >= 1 && r.stoelHard === r.stoelen, `campingstoelen hard (${r.stoelHard}/${r.stoelen})`);
  moet(r.stam && !r.naastStam, "een boomstam is hard; 2,5 m ernaast kun je lopen");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
