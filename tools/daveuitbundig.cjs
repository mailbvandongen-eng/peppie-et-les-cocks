// node tools/daveuitbundig.cjs — (Bob 4-12, ref/video-mening.mp4) Dave beweegt uitbundig: zwaaien, juichen, dirigeren (de hand boven zijn schouder,
// het hoofd gaat mee), en af en toe een staand dansje (veren, heupen); daarna staat hij weer gewoon. De anderen doen niet zo gek.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 720, height: 450 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-dave", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, W = s.W, T = s.THREE; s.kiesSpeler("paul"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; const out = {};
    const voor = (w) => new T.Vector3(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y));
    const bij = (w) => { const q = w.g.position.clone().addScaledVector(voor(w), 1.8); s.loop.pos.set(q.x, W.vloer(q.x, q.z), q.z); };
    const meet = (w, n) => { const st = () => W.leven.staat(w), uit = { soorten: {}, boven: 0, maxY: 0 }; for (let i = 0; i < n; i++) { bij(w); s.lus("test"); const g = st()?.gebaar; if (g) uit.soorten[g.soort] = (uit.soorten[g.soort] ?? 0) + 1;
        w.m.object.updateMatrixWorld(true); const h = w.m.plek("DEF-handL"), sch = w.m.plek("DEF-upper_armL"); if (h.y > sch.y + 0.1) uit.boven++; uit.maxY = Math.max(uit.maxY, w.m.object.position.y); } return uit; };
    const D = s.C.dave; D.zit = false; out.dave = meet(D, 300);
    const P = s.C.wim; out.ander = meet(P, 200);
    // het dansje: meteen laten beginnen, staand
    const G = W.gedrag.mensen.gebaren.dave; G.dans_elke_s = [0.05, 0.05]; const st = W.leven.staat(D); st.gebaar = null; st.dansT = 0; s.loop.pos.set(D.g.position.x + 6, 0, D.g.position.z + 6);
    let veer = 0, dans = 0; for (let i = 0; i < 140; i++) { s.lus("test"); if (W.leven.staat(D)?.gebaar?.soort === "dans") dans++; veer = Math.max(veer, D.m.object.position.y); }
    G.dans_elke_s = [999, 999]; for (let i = 0; i < 160; i++) s.lus("test"); out.dans = { dans, veer: +veer.toFixed(3), naAf: +D.m.object.position.y.toFixed(3) };
    s.spel.geenBeeld = false; s.spel.vasteDt = null; return out; });
  console.log(JSON.stringify(r));
  const uitb = ["zwaai", "juich", "dirigeer"];
  moet(uitb.some((k) => r.dave.soorten[k]) && r.dave.boven > 10, "Dave: uitbundige gebaren, de hand gaat boven zijn schouder");
  moet(!uitb.some((k) => r.ander.soorten[k]) && !r.ander.soorten.dans, "Wim doet niet zo gek (geen uitbundige gebaren)");
  moet(r.dans.dans > 20 && r.dans.veer > 0.01, "Dave danst af en toe zomaar (veren)");
  moet(r.dans.naAf === 0, "na het dansje staat hij weer gewoon (niet zwevend)");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
