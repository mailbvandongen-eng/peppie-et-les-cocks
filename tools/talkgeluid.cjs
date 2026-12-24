// node tools/talkgeluid.cjs — (Bob 4-12) echte geluiden bij steigertalk: de opnames staan in stemmen.json en laden; bij het begin van een sessie
// klinkt binnen een paar seconden een lach, daarna af en toe gelach of een zin.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 800, height: 450 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; }); p.on("console", (m) => { if (m.text().startsWith("[stap]")) console.log(m.text()); });
  await p.goto("http://spel.test/?snel&kamer=test-talkgeluid", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, g = s.geluid, out = {}; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    console.log("[stap] vrij gestart"); g.start?.(); for (let i = 0; i < 360 && !((g.stemmen ?? []).length && (g.stemmen ?? []).every((x) => x.buf)); i++) await new Promise((r) => setTimeout(r, 500));   /* op deze server laden ± 50 geluiden eerst: tot 3 minuten */
    console.log("[stap] stemmen geladen", (g.stemmen ?? []).filter((x) => x.buf).length); out.stemmen = (g.stemmen ?? []).map((x) => `${x.wanneer}:${!!x.buf}`);
    const gespeeld = [], gestopt = []; const echt = g.speelStem.bind(g), echtStop = g.stopStem.bind(g); g.speelStem = (x) => { gespeeld.push(x.bestand); return echt(x); }; g.stopStem = () => { gestopt.push(gespeeld.length); return echtStop(); };
    s.spel.geenBeeld = true; s.spel.vasteDt = 0.1; s.W.gedrag.steigertalk.pauze_s = [0.2, 0.3]; console.log("[stap] talk start"); await s.start("talk"); console.log("[stap] talk gestart"); for (let i = 0; i < 50; i++) s.lus("test"); console.log("[stap] 50 stappen"); out.begin = gespeeld.length;
    for (let i = 0; i < 350; i++) { s.lus("test"); if (i % 50 === 0) console.log("[stap] continu", i); } out.na85s = gespeeld.length; out.verschillend = new Set(gespeeld).size;   // 35 s met korte pauzes: alle opnames één keer
    // de chat open: de stem stopt meteen, er begint niets nieuws
    const chat = document.querySelector("#chatInvoer"), voor = gespeeld.length, stopVoor = gestopt.length; chat.hidden = false; for (let i = 0; i < 60; i++) s.lus("test");
    out.stopt = gestopt.length > stopVoor; out.stilBijTypen = gespeeld.length === voor;
    chat.hidden = true; for (let i = 0; i < 60; i++) s.lus("test"); out.verder = gespeeld.length > voor;
    g.speelStem = echt; g.stopStem = echtStop;
    // de sprekende kop: bij een zin de kop van wie het zegt met de tekst; bij gelach niets
    const el = document.querySelector("#spreker"), zin = g.stemmen.find((x) => x.wanneer === "talk-zin" && x.wie && x.buf), lach = g.stemmen.find((x) => x.wanneer === "talk-lach" && x.buf);
    g.speelStem(zin); out.kop = { zicht: !el.hidden, img: el.querySelector("img").getAttribute("src"), tekst: el.querySelector("span").textContent, wie: zin.wie, verwacht: zin.tekst };
    g.speelStem(lach); out.lachKop = !el.hidden; g.stopStem();
    return out; });
  console.log(JSON.stringify(r));
  { const talk = r.stemmen.filter((x) => x.startsWith("talk-")); moet(talk.length === 12 && r.stemmen.every((x) => x.endsWith(":true")), `de 12 opnames staan in stemmen.json en laden (${talk.length}; plus ${r.stemmen.length - talk.length} Worms-stemmen, die pas na het startscherm laden)`); }
  moet(r.begin >= 1, "bij het begin van steigertalk klinkt binnen 5 s iets");
  moet(r.na85s >= 8 && r.verschillend >= 8, "daarna continu, steeds een andere opname (geen herhaling voor alles één keer klonk)");
  moet(r.stopt && r.stilBijTypen, "de chat open om te typen: de stem stopt meteen en er begint niets nieuws");
  moet(r.verder, "de chat weer dicht: de stemmen gaan verder");
  moet(r.kop.zicht && /assets\/(portret|karakter)\/[a-z]+\.png/.test(r.kop.img) && r.kop.img.includes(`/${r.kop.wie}.png`) && r.kop.tekst === r.kop.verwacht, "bij een zin: de kop van wie het zegt, met de tekst");
  moet(!r.lachKop, "bij gelach: geen kop en geen tekst");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
