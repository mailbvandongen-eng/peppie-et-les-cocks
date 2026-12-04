// node tools/talkgeluid.cjs — (Bob 4-12) echte geluiden bij steigertalk: de opnames staan in stemmen.json en laden; bij het begin van een sessie
// klinkt binnen een paar seconden een lach, daarna af en toe gelach of een zin.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 800, height: 450 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-talkgeluid", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, g = s.geluid, out = {}; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    g.start?.(); for (let i = 0; i < 40 && !(g.stemmen ?? []).every((x) => x.buf); i++) await new Promise((r) => setTimeout(r, 500));
    out.stemmen = (g.stemmen ?? []).map((x) => `${x.wanneer}:${!!x.buf}`);
    const gespeeld = []; const echt = g.stem.bind(g); g.stem = (w) => { gespeeld.push(w); return echt(w); };
    s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; await s.start("talk"); for (let i = 0; i < 100; i++) s.lus("test"); out.begin = [...gespeeld];
    const G = s.W.gedrag.steigertalk; G.geluid_s = [1, 1]; G.zin_kans = 0.5; for (let i = 0; i < 300; i++) s.lus("test"); out.daarna = gespeeld.length; out.soorten = [...new Set(gespeeld)];
    g.stem = echt; return out; });
  console.log(JSON.stringify(r));
  moet(r.stemmen.length === 12 && r.stemmen.every((x) => x.endsWith(":true")), "de 12 opnames staan in stemmen.json en laden");
  moet(r.begin.includes("talk-lach"), "bij het begin van steigertalk klinkt binnen 5 s een lach");
  moet(r.daarna >= 10 && r.soorten.includes("talk-zin") && r.soorten.includes("talk-lach"), "daarna af en toe gelach én een zin");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
