// node tools/meting.cjs [--live] — de stille meting (src/meting.js, Bob 14-12): komt er bij het startscherm en tijdens het spelen een pakketje binnen,
// zonder fouten, zonder iets in beeld, en kost hij niets per beeld? Standaard vangt de test de berichten zelf op (niets naar de server);
// --live stuurt echt naar talk.bobvindt.nl/meting (sessie begint met "test").
const { lanceer, serveer } = require("./omgeving.cjs");
const LIVE = process.argv.includes("--live");
(async () => { const b = await lanceer(); let fout = 0; const moet = (ok, t) => { console.log((ok ? "ok   " : "FOUT ") + t); if (!ok) fout++; };
  const p = await b.newPage({ viewport: { width: 430, height: 932 }, isMobile: true, hasTouch: true });
  const pak = []; if (!LIVE) await p.route("**/meting.test/**", async (r) => { try { pak.push(JSON.parse(r.request().postData())); } catch {} await r.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } }); });
  await serveer(p); p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; }); p.on("console", (m) => { if (m.type() === "error" && !/talk\.bobvindt|WebSocket|ERR_|computeBoundingBox\(\): Computed min\/max have NaN/.test(m.text())) { console.log("console:", m.text().slice(0, 200)); fout++; } });
  await p.goto("http://spel.test/?snel&meting" + (LIVE ? "" : "&metingurl=" + encodeURIComponent("https://meting.test/meting")), { timeout: 900000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 900000 });
  const info = await p.evaluate(async () => (await import("./src/meting.js")).metingInfo());
  moet(info.AAN && /^[0-9a-z]{6,12}$/.test(info.sessie), `meting staat aan met een sessie-id (${info.sessie})`);
  await p.evaluate(() => document.querySelector("[data-missie=vrij]").click());
  // spelen: 12 s (een record per 10 s); tijdens het spelen de kosten per beeld van meetBeeld meten
  await p.waitForTimeout(12000); await p.evaluate(() => dispatchEvent(new Event("pagehide")));
  await p.waitForTimeout(1500);
  const zichtbaar = await p.evaluate(() => [...document.querySelectorAll("body *")].some((e) => /meting/i.test(e.id + " " + e.className)));
  moet(!zichtbaar, "niets van de meting in beeld");
  if (LIVE) { console.log("live verstuurd, sessie", info.sessie, "— kijk in /root/apps/steigertalk/meting.log"); }
  else {
    const recs = pak.flatMap((x) => x.stuk ?? []); const laden = recs.find((r) => r.soort === "laden"), tien = recs.filter((r) => r.soort === "10s");
    moet(pak.length >= 2 && pak.every((x) => x.sessie === info.sessie), `pakketjes ontvangen: ${pak.length}, allemaal met dezelfde sessie`);
    moet(!!laden?.toestel?.ua && laden.fasen?.some((f) => f[0] === "startscherm") && Object.keys(laden.bronnen ?? {}).length > 3, `laden: toestel, fasen (${laden?.fasen?.map((f) => f[0]).join(", ")}), bronnen per map`);
    moet(tien.length >= 1 && tien.every((r) => typeof r.fps === "number" && r.hist), `10-s-records: ${tien.length} (fps ${tien.map((r) => r.fps).join(", ")})`);
    const kB = JSON.stringify(pak).length / 1024; moet(kB < 12, `grootte ${kB.toFixed(1)} kB voor ± 15 s spelen`);
    moet(!JSON.stringify(pak).match(/speler|naam|paul|bob|dave|wim/i), "geen namen of spelersgegevens in de meting");
    const begin = recs.find((r) => r.soort === "begin"), vroeg = pak.filter((x) => x.stuk?.some((r) => r.soort === "fasen" && r.fasen.some((f) => f[0] === "bomen")));
    moet(!!begin && begin.opening && pak[0]?.stuk?.[0]?.soort === "begin", `meteen bij het openen een begin-bericht (opening ${begin?.opening})`);
    moet(vroeg.length >= 1, "laadfasen gaan meteen weg (niet pas bij het startscherm)");
    const fs_ = recs.filter((r) => r.soort === "fasen").flatMap((r) => r.fasen.map((f) => f[0])); moet(fs_.includes("start") && fs_.includes("eerste beeld"), `fasen na het startscherm: ${fs_.join(", ")}`); }
  // vorige keer niet netjes gestopt (bv. iOS sloot de pagina tijdens het laden): de volgende opening meldt dat
  if (!LIVE) { pak.length = 0; await p.addInitScript(() => { if (!sessionStorage.getItem("nep")) { sessionStorage.setItem("nep", "1"); localStorage.setItem("peppie-meting-voortgang", JSON.stringify({ sessie: "oud123", versie: "x", fase: "shaders", t: 9000, startscherm: false, spelen: false, netjes: false })); } });
    await p.reload({ timeout: 900000 }); await p.waitForTimeout(3000);
    const b2 = pak.flatMap((x) => x.stuk ?? []).find((r) => r.soort === "begin");
    moet(b2?.vorige?.fase === "shaders" && b2.vorige.sessie === "oud123" && b2.opening === "reload", `na een vastloper: "vorige keer gestopt bij ${b2?.vorige?.fase} na ${b2?.vorige?.s} s" (opening ${b2?.opening})`); }
  // de kosten per beeld van de meting zelf (na het versturen, met verzonnen beeldtijden)
  { const kost = await p.evaluate(async () => { const { beeld } = await import("./src/meting.js"); let t = 1e6; const a = performance.now(); for (let i = 0; i < 20000; i++) beeld((t += 16.7)); return (performance.now() - a) / 20000; });
  moet(kost < 0.3, `kosten per beeld ${kost.toFixed(4)} ms (< 0,3 ms)`); }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
