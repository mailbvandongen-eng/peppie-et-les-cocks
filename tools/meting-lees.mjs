// node tools/meting-lees.mjs [meting.log] [--sessie id] [--laatste n] — de stille meting (src/meting.js) per sessie samengevat:
// toestel, laadtijdlijn (fasen in seconden sinds het openen), wat het langst duurde om binnen te komen, beelden per seconde per 10 s
// (gemiddeld / 1 % traagste), de ergste haperingen met wat er toen gebeurde, en gebeurtenissen (draaien, verborgen, lange taken).
// Standaard: /root/apps/steigertalk/meting.log (talk.bobvindt.nl/meting), de laatste 5 sessies.
import fs from "node:fs";
const arg = process.argv.slice(2), waarde = (n) => { const i = arg.indexOf(n); return i >= 0 ? arg.splice(i, 2)[1] : null; };
const SES = waarde("--sessie"), LAATSTE = +(waarde("--laatste") ?? 5), BESTAND = arg[0] ?? "/root/apps/steigertalk/meting.log";
const per = new Map();
for (const r of fs.readFileSync(BESTAND, "utf8").split("\n")) { if (!r.trim()) continue; let x; try { x = JSON.parse(r); } catch { continue; }
  const s = per.get(x.sessie) ?? { sessie: x.sessie, versie: x.versie, eerst: x.t, laatst: x.t, recs: [] }; s.laatst = x.t; s.recs.push(...(x.stuk ?? [])); per.set(x.sessie, s); }
const lijst = [...per.values()].filter((s) => !SES || s.sessie === SES).sort((a, b) => a.eerst.localeCompare(b.eerst)).slice(-LAATSTE);
const sec = (ms) => (ms / 1000).toFixed(1).replace(".", ",");
for (const s of lijst) {
  const laden = s.recs.find((r) => r.soort === "laden"), fasen = [...(laden?.fasen ?? []), ...s.recs.filter((r) => r.soort === "fasen").flatMap((r) => r.fasen)].sort((a, b) => a[1] - b[1]);
  const t = laden?.toestel ?? {}, begin = s.recs.find((r) => r.soort === "begin"), gpu = s.recs.find((r) => r.soort === "videokaart");
  console.log(`\n=== sessie ${s.sessie} · versie ${s.versie} · ${s.eerst.slice(0, 16).replace("T", " ")} → ${s.laatst.slice(11, 16)} (UTC)`);
  if (begin) console.log(`opening: ${begin.opening} · ${begin.standalone ? "beginscherm-app" : "browser"} · service worker ${begin.sw}${begin.vorige ? ` · VORIGE KEER NIET NETJES GESTOPT: sessie ${begin.vorige.sessie} (versie ${begin.vorige.versie}) bij fase "${begin.vorige.fase}" na ${begin.vorige.s} s, startscherm ${begin.vorige.startscherm}, gespeeld ${begin.vorige.spelen}, verborgen ${begin.vorige.verborgen}` : ""}`);
  if (gpu) console.log(`gpu: ${gpu.gpu} (max textuur ${gpu.max})`);
  console.log(`toestel: ${(t.ua ?? begin?.ua ?? "?").replace(/Mozilla\/5.0 /, "").slice(0, 110)}`);
  console.log(`         scherm ${t.scherm} venster ${t.venster} dpr ${t.dpr} (beeld ${t.pixelratio}) · gpu ${t.gpu} · beginscherm-app ${t.standalone} · service worker ${t.sw} · beeldstand ${laden?.beeld ?? "?"}`);
  if (laden?.html) console.log(`html: klaar ${sec(laden.html.klaar)} s, geladen ${sec(laden.html.geladen)} s, ${laden.html.kB} kB`);
  let vorig = 0; console.log("laden (s sinds openen, + duur):"); for (const [n, ms] of fasen) { console.log(`  ${sec(ms).padStart(6)}  +${sec(ms - vorig).padStart(5)}  ${n}`); vorig = ms; }
  if (laden?.shaderMs != null) console.log(`  shaders vooraf: ${sec(laden.shaderMs)} s${laden.warmMs != null ? ", alles één keer tekenen: " + sec(laden.warmMs) + " s" : ""}${laden.bundel != null ? ", nog te bundelen bij het startscherm: " + laden.bundel : ""}`);
  const br = Object.entries(laden?.bronnen ?? {}).sort((a, b) => b[1].eind - a[1].eind).slice(0, 8);
  if (br.length) console.log("binnengekomen (per map: bestanden, kB, langste, klaar op):\n" + br.map(([k, x]) => `  ${k.padEnd(18)} ${String(x.n).padStart(4)} ${String(x.kB).padStart(7)} kB  ${sec(x.max).padStart(5)} s  ${sec(x.eind).padStart(6)} s`).join("\n"));
  const tien = s.recs.filter((r) => r.soort === "10s");
  if (tien.length) { console.log("spelen (per 10 s: wat, fps gem / 1 %-laag, beelden >34 ms, opdrachten, driehoeken, heap):");
    for (const r of tien) { const h = r.hist.split(",").map(Number), traag = h.slice(3).reduce((a, b) => a + b, 0);
      console.log(`  ${sec(r.t).padStart(6)} s ${String(r.nu).padEnd(7)} ${String(r.fps).padStart(5)} / ${String(r.laag1).padStart(5)} fps  ${String(traag).padStart(3)} traag  ${r.opdrachten ?? "?"} opdr  ${r.driehoeken ? (r.driehoeken / 1e6).toFixed(2) + " M" : "?"}${r.heapMB ? "  " + r.heapMB + " MB" : ""}${r.ms ? "  cpu " + Object.entries(r.ms).map(([k, v]) => k + " " + v).join(" / ") + " ms" : ""}${r.shaders ? "  " + r.shaders + " shaders" : ""}${r.proefsom != null ? "  proefsom " + r.proefsom + " ms" : ""}${r.tel ? `  obj ${r.tel.obj} zicht ${r.tel.zicht} wakker ${r.tel.wakker} pr ${r.tel.pr} ${r.tel.beeld ?? ""}` : ""}${r.gebeurd?.length ? "  · " + r.gebeurd.map((g) => g[0]).join(", ") : ""}`); }
    const erg = tien.flatMap((r) => r.erg ?? []).sort((a, b) => b[0] - a[0]).slice(0, 8); if (erg.length) console.log("ergste haperingen:\n  " + erg.map(([ms, wat, op, plek, voor]) => `${ms} ms (${wat}, ${sec(op)} s${plek ? ", " + plek : ""}${voor ? ", na: " + voor : ""})`).join("\n  "));
    const gpu = s.recs.filter((r) => r.soort === "gpu"); if (gpu.length) console.log("gpu-proef (10 s per variant, niet bewegen):\n" + gpu.map((r) => `  ${r.stap.padEnd(20)} ${String(r.fps).padStart(5)} fps, 1 %-laag ${r.laag1}`).join("\n"));
    const alle = tien.filter((r) => r.nu === "spelen"); if (alle.length) console.log(`gemiddeld tijdens spelen: ${(alle.reduce((a, r) => a + r.fps, 0) / alle.length).toFixed(1)} fps, 1 %-laag ${(alle.reduce((a, r) => a + r.laag1, 0) / alle.length).toFixed(1)} fps`); }
}
if (!lijst.length) console.log("nog geen metingen in", BESTAND);
