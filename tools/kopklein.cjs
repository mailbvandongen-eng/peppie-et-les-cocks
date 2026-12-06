// node tools/kopklein.cjs — (Bob 5-12) de sprekende kop klein linksboven; geen verhalen van Jan in de chat bij steigertalk
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-kop", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, out = {}; s.kiesSpeler("paul"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true; s.spel.vasteDt = 0.1;
    s.geluid.spreker({ tekst: "x", wie: "bob", buf: { duration: 2 } }); out.buitenTalk = !document.querySelector("#spreker").hidden; await s.start("talk"); s.geluid.spreker({ tekst: "Het is een metertje, denk ik.", wie: "bob", buf: { duration: 2 } }); const el = document.querySelector("#spreker"), rb = el.getBoundingClientRect(), ri = el.querySelector("img").getBoundingClientRect();
    out.raakt = [...document.querySelectorAll("#hud button, #weergave button")].filter((k) => { const q = k.getBoundingClientRect(); return q.width && !(q.right < rb.left || q.left > rb.right || q.bottom < rb.top || q.top > rb.bottom); }).map((k) => k.id || k.dataset.w); out.kop = { zicht: !el.hidden, fotoRechts: ri.left > el.querySelector("span").getBoundingClientRect().left, b: Math.round(rb.width), h: Math.round(rb.height), img: Math.round(ri.width), x: Math.round(rb.left), y: Math.round(rb.top) };
    const chat = document.querySelector("#chat"), n0 = chat ? chat.children.length : 0; for (let i = 0; i < 300; i++) s.lus("test"); out.chatErbij = (chat ? chat.children.length : 0) - n0; return out; });
  console.log(JSON.stringify(r));
  moet(r.kop.zicht && r.kop.fotoRechts && r.kop.img <= 40 && r.kop.h <= 48 && r.kop.b <= 290, "de sprekende kop: klein fotootje (≤ 40 px) rechts naast de tekst");
  moet(r.kop.x > 844 / 2 && r.kop.y < 40, "en staat rechtsboven in de hoek");
  moet(!r.buitenTalk, "buiten steigertalk: geen kop");
  moet(r.raakt.length === 0, "het raakt geen knoppen");
  moet(r.chatErbij === 0, "steigertalk: geen verhalen van Jan in de chat (30 s)");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
