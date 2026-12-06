// node tools/lusfout.cjs — (Bob 6-12: het beeld bevroor op twee toestellen tegelijk bij de reddingsboei) een fout in één beeld mag de beeldlus
// niet stilzetten: het spel loopt door, en de fout gaat (één keer) naar de server (talk.bobvindt.nl/fout).
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 640, height: 360 } }); await serveer(p);
  const meldingen = []; await p.route("https://talk.bobvindt.nl/fout", (r) => { meldingen.push(r.request().postData()); r.fulfill({ status: 204 }); });
  await p.goto("http://spel.test/?snel&kamer=test-lusfout", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("dave"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    const W = s.W, oud = W.badmeester.stap.bind(W.badmeester); let n = 0; W.badmeester.stap = (dt) => { if (n++ < 30) throw new Error("testfout in de badmeester"); return oud(dt); }; });
  // in de testbrowser draait de beeldlus niet vanzelf: roep hem zelf aan zoals de browser dat doet (zonder "test"), en tel de aangevraagde beelden
  const r = await p.evaluate(async () => { const s = window.__spel; s.spel.geenBeeld = true; s.spel.vasteDt = 0.1; let aangevraagd = 0; const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => { aangevraagd++; return 0; };
    const t0 = s.spel.t; let gooit = null; for (let i = 0; i < 5; i++) { try { s.lus(); } catch (e) { gooit = e.message; } }
    window.requestAnimationFrame = raf; await new Promise((r) => setTimeout(r, 1500)); return { t0, t1: s.spel.t, aangevraagd, gooit }; });
  const t0 = r.t0, t1 = r.t1; console.log(JSON.stringify(r), "meldingen", meldingen.length, (meldingen[0] ?? "").slice(0, 160));
  moet(!r.gooit && r.aangevraagd === 5, "elke keer wordt het volgende beeld aangevraagd, ook als dit beeld een fout gaf");
  moet(t1 > t0, "na de fout loopt het spel door (beeldlus niet gestopt)");
  moet(meldingen.length === 1 && /testfout/.test(meldingen[0]), "de fout ging één keer naar de server");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
