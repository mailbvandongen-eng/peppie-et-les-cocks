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
    const gespeeld = [], gestopt = []; const echt = g.speelStem.bind(g), echtStop = g.stopStem.bind(g); g.speelStem = (x) => { gespeeld.push(x.bestand); return echt(x); }; g.stopStem = () => { gestopt.push(gespeeld.length); return echtStop(); };
    s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; await s.start("talk"); for (let i = 0; i < 100; i++) s.lus("test"); out.begin = gespeeld.length;
    for (let i = 0; i < 1600; i++) s.lus("test"); out.na85s = gespeeld.length; out.verschillend = new Set(gespeeld).size;   // 85 s: zo'n 12 opnames met pauzes
    // de chat open: de stem stopt meteen, er begint niets nieuws
    const chat = document.querySelector("#chatInvoer"), voor = gespeeld.length, stopVoor = gestopt.length; chat.hidden = false; for (let i = 0; i < 200; i++) s.lus("test");
    out.stopt = gestopt.length > stopVoor; out.stilBijTypen = gespeeld.length === voor;
    chat.hidden = true; for (let i = 0; i < 200; i++) s.lus("test"); out.verder = gespeeld.length > voor;
    g.speelStem = echt; g.stopStem = echtStop; return out; });
  console.log(JSON.stringify(r));
  moet(r.stemmen.length === 12 && r.stemmen.every((x) => x.endsWith(":true")), "de 12 opnames staan in stemmen.json en laden");
  moet(r.begin >= 1, "bij het begin van steigertalk klinkt binnen 5 s iets");
  moet(r.na85s >= 8 && r.verschillend >= 8, "daarna continu, steeds een andere opname (geen herhaling voor alles één keer klonk)");
  moet(r.stopt && r.stilBijTypen, "de chat open om te typen: de stem stopt meteen en er begint niets nieuws");
  moet(r.verder, "de chat weer dicht: de stemmen gaan verder");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
