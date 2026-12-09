// node tools/tentblik.cjs — (Bob 8-12) stoeltjes, kratten en blikjes rondom de karpertent; tijdens de steigertalk steeds meer lege blikjes op de steiger.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-tentblik", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, W = s.W, V3 = () => new s.THREE.Vector3(), c = W.tent.getWorldPosition(V3()); let rond = 0, ver = 0;
    s.scene.traverse((o) => { if (!o.userData?.bijTent) return; const d = Math.hypot(o.position.x - c.x, o.position.z - c.z); if (d < 6.5) rond++; else ver++; });
    s.kiesSpeler("dave"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true; s.spel.vasteDt = 0.5; await s.start("talk");
    rond += W.tentBlikjes?.count ?? 0; const delenBlik = W.tentBlikjes?.delen.length ?? 99; const n0 = W.legeBlikjes.length; for (let i = 0; i < 1200; i++) s.lus("test"); const n1 = W.legeBlikjes.length;
    const opDek = W.legeBlikjes.every((b) => W.opSteiger(b.position.x, b.position.z) != null);
    return { rond, ver, n0, n1, opDek, delenBlik, delenFles: W.legeFlesStapel?.delen.length ?? 99 }; });
  console.log(JSON.stringify(r));
  moet(r.rond >= 19 && r.ver === 0, `stoeltjes, kratten en blikjes rondom de tent (${r.rond} dichtbij, ${r.ver} ver weg)`);
  moet(r.n1 >= r.n0 + 5, `tijdens 10 minuten steigertalk ${r.n1 - r.n0} lege flesjes erbij`);
  moet(r.opDek, "de lege flesjes liggen op de steiger");
  moet(r.delenBlik <= 4 && r.delenFles <= 4, `blikjes en flesjes in één keer getekend (${r.delenBlik} + ${r.delenFles} tekenopdrachten in plaats van één per stuk)`);
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
