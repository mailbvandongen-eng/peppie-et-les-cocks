// node tools/nicoleworp.cjs — (Bob 5-12) Nicole slingert een gevangen vis uit het zwembad in een echte boog weg:
//  1. waar de worp landt vanaf haar plekken langs het bad (rivier binnen worp_m: in het water, anders op het gras voorbij het bad)
//  2. in het water: de vis vliegt, landt met een plons in de rivier (niet op een steiger) en zwemt weg
//  3. op het gras (worp_m klein gezet): hij spartelt, Nicole loopt om het bad heen, schept hem op, brengt hem naar de waterkant en gooit hem erin
// BEELD=1: beelden van de boog, de plons en Nicole bij de vis op het gras (<tmp>/lot/nicoleworp)
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const UIT = uitmap("nicoleworp"); let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 900, height: 520 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-nicoleworp", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; });

  // 1. de aardrijkskunde
  const r1 = await p.evaluate(() => { const s = window.__spel, W = s.W, d = W.domein, ZB = d.zwembad, nn = W.nicoleNet, uit = [];
    for (let x = ZB.x - ZB.b / 2 + 2; x <= ZB.x + ZB.b / 2 - 0.9; x += 1.5) { const p = { x, z: ZB.z - ZB.d / 2 - 0.36 }, D = nn.doelWorp(p, 99); uit.push([+x.toFixed(1), D.soort, +D.x.toFixed(1), +D.z.toFixed(1), +D.d.toFixed(1)]); }
    return { zb: ZB, oeverZ: [6, 9.5, 13].map((x) => +d.oeverZ(x).toFixed(1)), doelen: uit }; });
  console.log("aardrijkskunde", JSON.stringify(r1));

  const vul = (n) => p.evaluate(async (n) => { const Z = window.__spel.W.spullen.zwembad; Z.leeg(); for (let i = 0; i < n; i++) { await Z.neem({ soort: ["Karper", "Brasem", "Snoekbaars"][i % 3], lengte: 0.5 + (i % 4) * 0.1 }); Z.laatLos(null); } await new Promise((r) => setTimeout(r, 1500)); return Z.vissen.length; }, n);
  // speel tot "klaar" (stuk voor stuk, 300 stappen per evaluate, zonder beeld); houdt bij wat er gebeurt
  const speel = async (worp, maxStuk, stop) => { await p.evaluate((worp) => { const s = window.__spel, W = s.W, G = W.gedrag["spullen/schepnet.glb"].nicole; G.__k = G.vangt_kans; G.__w = G.worp_m; G.vangt_kans = 1; G.worp_m = worp;
      W.__log = { fasen: [], plons: 0, vlieg: [], inBad: 0, landing: null, weg: false, gras: null }; const g = s.geluid ?? W.geluid; W.nicoleNet.nu(); }, worp);
    let st; for (let n = 0; n < maxStuk; n++) { st = await p.evaluate(() => { const s = window.__spel, W = s.W, nn = W.nicoleNet, L = W.__log, w = W.bewonersLijst[1]; s.spel.vasteDt = 0.05; s.spel.geenBeeld = true;
        for (let i = 0; i < 300; i++) { const vf = nn.N.vlieg?.fase ?? null, f0 = nn.N.fase; s.lus("test");
          if (nn.N.fase !== f0) L.fasen.push(nn.N.fase); const F = nn.N.vlieg, vf1 = F?.fase ?? null;
          if (vf1 !== vf) { L.vlieg.push(vf1); if (vf1 === "water") { const q = F.v.g.position; L.landing = { inWater: W.inWater(q.x, q.z), steiger: W.opSteiger(q.x, q.z), oever: +W.oever(q.x, q.z).toFixed(2), d: +W.domein.lokaal(q.clone()).z.toFixed(1) }; } if (vf1 === "gras") { const q = F.v.g.position; L.gras = { lok: W.domein.lokaal(q.clone()), y: +(q.y - W.vloer(q.x, q.z)).toFixed(2) }; } if (vf === "water" && vf1 === null) L.weg = true; }
          if (W.zwem?.inBad?.(w.g.position, 0.05)) L.inBad++; }
        return { fase: nn.N.fase, vlieg: nn.N.vlieg?.fase ?? null, n: W.spullen.zwembad.vissen.length }; });
      if (stop(st, await p.evaluate(() => window.__spel.W.__log))) break; }
    return p.evaluate(() => { const W = window.__spel.W, G = W.gedrag["spullen/schepnet.glb"].nicole; G.vangt_kans = G.__k; G.worp_m = G.__w; return W.__log; }); };

  // 2. in het water
  await vul(8);
  await p.evaluate(() => { const s = window.__spel; s.__plons = 0; const g = s.W.nicoleNet; });
  const r2 = await speel(99, 14, (st, L) => L.weg);
  console.log("water", JSON.stringify(r2));
  moet(r2.vlieg.includes("lucht") && r2.vlieg.includes("water"), "de vis vliegt en landt in het water");
  moet(r2.landing?.inWater && r2.landing.steiger === null, "hij landt in de rivier, niet op een steiger");
  moet(r2.weg, "daarna zwemt hij weg (en is hij uit beeld)");
  moet(r2.inBad === 0, "Nicole komt niet in het bad");

  // 3. op het gras
  await vul(8);
  const r3 = await speel(3, 24, (st, L) => L.weg || (L.fasen.includes("terug") && !st.vlieg));
  console.log("gras", JSON.stringify(r3));
  moet(r3.vlieg.includes("gras"), "te ver: de vis landt op het gras");
  moet(r3.gras && r3.gras.lok.z > r1.zb.z + r1.zb.d / 2 + 1.8, "voorbij het bad en de tegelrand");
  moet(["naarVis", "oprapen", "naarKant"].every((f) => r3.fasen.includes(f)), "Nicole haalt hem op en brengt hem naar de waterkant");
  moet(r3.landing?.inWater && r3.weg, "vandaar gaat hij met een plons de rivier in en zwemt weg");
  moet(r3.inBad === 0, "Nicole loopt om het bad heen, niet erdoorheen");

  if (process.env.BEELD) {
    const beeld = async (naam, oog, doel) => { const png = await p.evaluate(([oog, doel]) => { const s = window.__spel, W = s.W, T = s.THREE; const o = new T.Vector3(...oog), t = new T.Vector3(...doel);
        s.camera.position.copy(o); s.camera.lookAt(t); s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); }, [oog, doel]);
      require("fs").writeFileSync(`${UIT}/${naam}.png`, Buffer.from(png.split(",")[1], "base64")); console.log("beeld", `${UIT}/${naam}.png`); };
    // tot de vis in de lucht hangt (op de top), en tot hij net in het water ligt, en (gras) tot Nicole bij de vis hurkt
    const tot = (worp, voorwaarde) => p.evaluate(([worp, voorwaarde]) => { const s = window.__spel, W = s.W, nn = W.nicoleNet, G = W.gedrag["spullen/schepnet.glb"].nicole; G.vangt_kans = 1; G.worp_m = worp; const f = new Function("nn", "return " + voorwaarde);
      for (let i = 0; i < 300; i++) { if (f(nn)) break; s.lus("test"); } const w = W.bewonersLijst[1].g.position, v = (nn.N.vlieg?.v ?? nn.N.buit)?.g?.position; return { ok: f(nn), w: [w.x, w.y, w.z], v: v ? [v.x, v.y, v.z] : null }; }, [worp, voorwaarde]);
    const zij = (a, b) => { const m = a.map((x, i) => (x + b[i]) / 2), d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(...d) || 1; return [[m[0] - d[1] / l * 9, m[1] + 2.5, m[2] + d[0] / l * 9], [m[0], m[1] + 0.8, m[2]]]; };
    await vul(8); await p.evaluate(() => window.__spel.W.nicoleNet.nu());
    let r; for (let i = 0; i < 12 && !(r = await tot(99, "nn.N.vlieg?.fase === 'lucht' && nn.N.vlieg.v3.y < 0.5")).ok; i++);
    if (r.ok) { const [o, t] = zij(r.w, r.v); await beeld("boog", o, t); }
    for (let i = 0; i < 4 && !(r = await tot(99, "nn.N.vlieg?.fase === 'water' && nn.N.vlieg.t > 0.15")).ok; i++);
    if (r.ok) await beeld("plons", [r.v[0] + (r.w[0] - r.v[0]) * 0.35, 3.5, r.v[2] + (r.w[2] - r.v[2]) * 0.35], [r.v[0], 0, r.v[2]]);
    await vul(8); await p.evaluate(() => window.__spel.W.nicoleNet.nu());
    for (let i = 0; i < 16 && !(r = await tot(3, "nn.N.fase === 'oprapen' && nn.N.t > 0.6")).ok; i++);
    if (r.ok) await beeld("oprapen", [r.w[0] + 2.5, r.w[1] + 1.6, r.w[2] + 2.5], [r.v[0], r.v[1], r.v[2]]);
    for (let i = 0; i < 16 && !(r = await tot(3, "nn.N.fase === 'gooien' && nn.N.t > 0.55 && nn.N.kant")).ok; i++);
    if (r.ok) await beeld("kantworp", [r.w[0] - 3, r.w[1] + 1.5, r.w[2] - 2], [r.w[0], r.w[1] + 0.8, r.w[2] + 2]);
  }
  await p.evaluate(() => window.__spel.W.spullen.zwembad.leeg());
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
