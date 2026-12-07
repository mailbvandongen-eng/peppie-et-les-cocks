// node tools/zwembadvissen.cjs — (Bob 3-12) "de vissen in het zwembad zijn voor iedereen zichtbaar. Nicole vist ze er af en toe uit als het er te veel worden."
//  1. loslaten in het bad gaat naar de anderen (steigertalk, spul "zbad-<plek>"); wat een ander loslaat of weghaalt, zie jij ook
//  2. met meer dan 6 vissen vangt Nicole er af en toe een (en meldt dat); met 6 of minder blijft het mislukken
// BEELD=1: een schermafbeelding van Nicole met de vis in het net (<tmp>/lot/zwembadvissen)
const { lanceer, serveer, uitmap } = require("./omgeving.cjs");
const UIT = uitmap("zwembadvissen"); let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 900, height: 520 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });

  // 1. samen: wat gaat er naar buiten, en wat komt er binnen
  const r1 = await p.evaluate(async () => { const s = window.__spel, W = s.W, Z = W.spullen.zwembad, uit = []; Z.leeg();
    const echt = W.samen.spul; W.samen.spul = (id, w) => uit.push([id, w]);
    await Z.neem({ soort: "Karper", lengte: 0.7 }); Z.laatLos(null); const los = uit.find(([id, w]) => /^zbad-\d+$/.test(id) && w[0] >= 0);
    Z.vanAnder(5, [1, 0.9]); await new Promise((r) => setTimeout(r, 1500)); const binnen = Z.vissen.some((v) => v.slot === 5 && v.soort === "Karper" && Math.abs(v.lengte - 0.9) < 0.01 && !!v.g);
    Z.vanAnder(5, [-1]); const weg = !Z.vissen.some((v) => v.slot === 5);
    W.samen.spul = echt; return { los: los ?? null, binnen, weg, n: Z.vissen.length, bewaard: JSON.parse(localStorage.getItem("peppie-zwembad")).length }; });
  console.log("samen", JSON.stringify(r1));
  moet(!!r1.los, "loslaten in het bad gaat naar de anderen");
  moet(r1.binnen, "een vis die een ander losliet, zwemt ook bij jou");
  moet(r1.weg && r1.n === 1 && r1.bewaard === 1, "een vis die bij een ander weg is, is ook bij jou weg (en zo bewaard)");

  // 2. Nicole: 9 vissen, vangkans 1 → ze vangt er tot er 6 zijn; daarna lukt het niet meer
  const vul = (n) => p.evaluate(async (n) => { const Z = window.__spel.W.spullen.zwembad; Z.leeg(); for (let i = 0; i < n; i++) { await Z.neem({ soort: ["Karper", "Brasem", "Snoekbaars"][i % 3], lengte: 0.5 + (i % 4) * 0.1 }); Z.laatLos(null); } await new Promise((r) => setTimeout(r, 1500)); return Z.vissen.length; }, n);
  // in stukjes van 300 stappen, zonder tussendoor te tekenen (de software-renderer deed ± 155 s over één beeld bij het bad); stopt zodra Nicole klaar is met vangen (6 over en ze is niet meer bezig met een vis)
  const loop = async (sec, kans, stopBij = null) => { const r = { hebbes: 0, weg: 0 }; let vorige = null;
    await p.evaluate((kans) => { const s = window.__spel, W = s.W, G = W.gedrag["spullen/schepnet.glb"].nicole; G.__oud = G.vangt_kans; G.vangt_kans = kans; W.__gemeld = []; W.__echt = W.samen.spul; W.samen.spul = (id, w) => W.__gemeld.push([id, w]); W.nicoleNet.nu(); }, kans);
    const T0 = Date.now(); for (let n = 0; n < sec / 0.1 / 300; n++) { const st = await p.evaluate((vorige) => { const s = window.__spel, nn = s.W.nicoleNet; let h = 0; s.spel.vasteDt = 0.1; s.spel.geenBeeld = true;
        for (let i = 0; i < 300; i++) { s.lus("test"); if (nn.N.fase === "hebbes" && vorige !== "hebbes" && !nn.N.kant && nn.N.prooi !== "pad") h++; /* (6-12) na de worp op het gras gooit ze hem vanaf de kant nog eens: geen nieuwe vangst; en de pad (die springt zelf in het bad) is geen vis */ vorige = nn.N.fase; } const q = s.W.bewonersLijst[1].g.position; return { h, vorige, nu: s.W.spullen.zwembad.vissen.length, fase: nn.N.fase, waar: q.x.toFixed(1) + "," + q.z.toFixed(1) }; }, vorige);
      console.log(`  stuk ${n}: ${((Date.now() - T0) / 1000).toFixed(0)} s, fase ${st.fase}, ${st.nu} vissen, Nicole ${st.waar}`); r.hebbes += st.h; vorige = st.vorige; r.nu = st.nu; r.fase = st.fase; if (stopBij !== null && st.nu <= stopBij && !["hebbes", "gooien", "naarVis", "oprapen", "naarKant"].includes(st.fase)) break; }
    r.weg = await p.evaluate(() => { window.__spel.spel.geenBeeld = false; window.__spel.spel.vasteDt = null; const W = window.__spel.W, G = W.gedrag["spullen/schepnet.glb"].nicole; G.vangt_kans = G.__oud; W.samen.spul = W.__echt; return W.__gemeld.filter(([id, w]) => w[0] === -1).length; }); return r; };
  console.log("gevuld", await vul(9));
  const r2 = await loop(150, 1, 6); console.log("nicole", JSON.stringify(r2));
  moet(r2.hebbes >= 1 && r2.nu === 6, "bij 9 vissen vist Nicole er een paar uit, tot er 6 over zijn");
  moet(r2.weg >= 3, "wat Nicole eruit vist, gaat naar de anderen");
  console.log("gevuld", await vul(5));
  const r3 = await loop(40, 1); console.log("nicole5", JSON.stringify(r3));
  moet(r3.hebbes === 0 && r3.nu === 5, "bij 5 vissen lukt het haar niet (zoals eerst)");
  if (process.env.BEELD) { await vul(9); await p.evaluate(() => { const s = window.__spel, W = s.W, nn = W.nicoleNet, G = W.gedrag["spullen/schepnet.glb"].nicole; G.vangt_kans = 1; nn.nu(); s.spel.vasteDt = 0.05; s.spel.geenBeeld = true;
      for (let i = 0; i < 1500 && nn.N.fase !== "hebbes"; i++) s.lus("test"); for (let i = 0; i < 16; i++) s.lus("test"); s.spel.geenBeeld = false; s.spel.vasteDt = null;
      const q = window.__spel.W.bewonersLijst[1].g.position; s.loop.pos.set(q.x - 2, 0, q.z - 2); s.cam.sleep = 99; s.cam.afstand = 4; s.cam.pitch = 0.3; s.cam.yaw = Math.atan2(-2, -2) + 0.4; });
    await p.waitForTimeout(500); await p.evaluate(() => { const s = window.__spel; s.spel.vasteDt = 0.001; s.lus("test"); s.spel.vasteDt = null; }); await p.screenshot({ path: UIT + "/hebbes.png", timeout: 600000 }); console.log("beeld", UIT + "/hebbes.png"); }
  await p.evaluate(() => window.__spel.W.spullen.zwembad.leeg());
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
