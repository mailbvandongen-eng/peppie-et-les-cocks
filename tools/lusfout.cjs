// node tools/lusfout.cjs — (Bob 6-12: het beeld bevroor op twee toestellen tegelijk bij de reddingsboei) een fout in één beeld mag de beeldlus
// niet stilzetten: het spel loopt door, en de fout gaat (één keer) naar de server (talk.bobvindt.nl/fout).
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 640, height: 360 } }); await serveer(p);
  const meldingen = []; await p.route("https://talk.bobvindt.nl/fout", (r) => { meldingen.push(r.request().postData()); r.fulfill({ status: 204 }); });
  await p.goto("http://spel.test/?snel&kamer=test-lusfout", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("dave"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    const W = s.W, oud = W.badmeester.stap.bind(W.badmeester); let n = 0; W.badmeester.stap = (dt) => { if (n++ < 30) throw new Error("testfout in de badmeester"); return oud(dt); }; });
  const t0 = await p.evaluate(() => window.__spel.spel.t); await p.waitForTimeout(20000); const t1 = await p.evaluate(() => window.__spel.spel.t);
  console.log("spel.t", t0, "→", t1, "meldingen", meldingen.length, (meldingen[0] ?? "").slice(0, 160));
  moet(t1 > t0, "na de fout loopt het spel door (beeldlus niet gestopt)");
  moet(meldingen.length === 1 && /testfout/.test(meldingen[0]), "de fout ging één keer naar de server");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
