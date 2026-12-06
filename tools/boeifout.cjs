// node tools/boeifout.cjs — (Bob 6-12, fouten.log: "undefined is not an object (evaluating 'b.x')" in fysica.js bewaar) de reddingsboei van de
// badmeester komt bij de losse dingen zonder beginplek; het bewaren van verplaatste spullen (elke 3 s) brak daarop en liet het beeld bevriezen.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 640, height: 360 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-boeifout", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, W = s.W; s.kiesSpeler("dave"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true; s.spel.vasteDt = 0.1;
    const D = W.badmeester.boei ?? { ...W.fys.dingen[0], start: undefined, id: undefined, soort: "reddingsboei" }; if (!W.fys.dingen.includes(D)) W.fys.dingen.push(D);   // zoals werp() in src/badmeester.js: een ding zonder beginplek
    let gooit = null; try { for (let i = 0; i < 50; i++) W.fys.stap(0.1, { pos: s.peppie.g.position, yaw: 0 }); W.fys.verplaatst(); } catch (e) { gooit = e.message; }
    return { heeftStart: !!D?.start, gooit }; });
  console.log(JSON.stringify(r));
  moet(!r.gooit, "de geworpen reddingsboei breekt het bewaren van de spullen niet meer" + (r.gooit ? ` (${r.gooit})` : ""));
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
