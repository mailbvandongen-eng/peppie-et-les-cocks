// node tools/kipgeluid.cjs — (Bob 5-12) "minder gillende kippen": in de tuin hoor je vanzelf maar af en toe een kip of de haan
// (niet doorlopend); schop je een kip, dan klinkt het meteen. En het achtergrondgeluid is zachter dan eerst.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-kipgeluid", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, g = s.geluid, W = s.W, tel = {}; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    for (let i = 0; i < 40 && s.spel.modus === "menu"; i++) await new Promise((r) => setTimeout(r, 250));
    for (const n of ["tok", "kakel", "kraai", "schrik"]) { const o = g[n].bind(g); g[n] = (...a) => { tel[n] = (tel[n] ?? 0) + 1; }; }
    const zet = g.zet.bind(g), vol = {}; g.zet = (n, v, ...a) => { vol[n] = v; return zet(n, v, ...a); };
    if (W.nacht?.aan) W.nacht.zet?.(false);
    s.camera.position.set(W.tuin.x, s.camera.position.y, W.tuin.z);   // midden in de tuin
    // kippengeluid dat vanzelf komt, 10 minuten lang (nep-tijd)
    let t = 0; const echt = performance.now.bind(performance); performance.now = () => t * 1000;
    for (; t < 600; t += 0.1) s.kippen.stap(0.1, { x: W.tuin.x + 30, z: W.tuin.z + 30, v: 0 });
    const vanzelf = { ...tel };
    // een schop: meteen geluid
    const k = s.kippen.lijst.find((k) => !k.nat && !k.vlucht), pos = k.g.position, voor = tel.schrik ?? 0;
    const n = s.kippen.trap({ x: pos.x - 0.5, z: pos.z }, { x: 1, z: 0 }); const schrik = (tel.schrik ?? 0) - voor;
    performance.now = echt; s.lus("test");
    return { vanzelf, n, schrik, vol, ctx: !!g.ctx, ag: W.gedrag?.geluid?.achtergrond, nacht: !!W.nacht?.aan }; });
  console.log(JSON.stringify(r));
  const kip = (r.vanzelf.tok ?? 0) + (r.vanzelf.kakel ?? 0), haan = r.vanzelf.kraai ?? 0;
  moet(kip >= 3 && kip <= 25, `in 10 minuten af en toe een kip (${kip}×; was ~100×)`);
  moet(haan >= 1 && haan <= 5, `in 10 minuten een paar keer de haan (${haan}×; was ~15×)`);
  moet(r.n > 0 && r.schrik === 1, "een schop: meteen kippengeluid");
  moet(r.ag > 0 && r.ag < 1 && (!r.ctx || (r.vol["wind-bomen"] > 0 && r.vol["wind-bomen"] < 0.16)), `achtergrond zachter (factor ${r.ag}${r.ctx ? ", wind " + r.vol["wind-bomen"]?.toFixed(3) : ""})`);
  moet(!r.nacht, "overdag getest");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
