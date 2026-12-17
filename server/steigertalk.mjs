// Steigertalk-server (PLAN §14). Verbindt de spelers van Peppie et les Cocks: elke speler stuurt zijn plek en houding,
// en chatberichten; de server stuurt alles door naar de anderen in dezelfde kamer. Elke sessie (van de eerste die binnenkomt
// tot de laatste vertrekt) wordt bewaard als JSON in MAP, met wie er was, alle berichten en de vangsten.
// GET /logboek toont de sessies; GET /logboek/<bestand> één sessie. Draait op 127.0.0.1:PORT, achter talk.bobvindt.nl (tunnel).
//   node server/steigertalk.mjs            (PORT=8796, MAP=/root/data/steigertalk)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { WebSocketServer } from "ws";

const PORT = +(process.env.PORT ?? 8796), MAP = process.env.MAP ?? "/root/data/steigertalk";
fs.mkdirSync(MAP, { recursive: true });
const NAMEN = new Set(["paul", "dave", "bob", "wim", "jan", "nicole"]);   // (Bob 5-12) Jan en Nicole zijn ook speelbaar
const kamers = new Map();   // naam -> { spelers: Map(ws -> { naam }), sessie, spullen }
// (Bob 1-12) waar de spullen liggen, per kamer en blijvend (ook als iedereen weg is): wie inlogt, ziet ze waar een ander ze liet
const wereldBestand = (kamer) => path.join(MAP, `wereld-${kamer.replace(/[^\w-]/g, "_")}.json`);
const laadSpullen = (kamer) => { try { return JSON.parse(fs.readFileSync(wereldBestand(kamer), "utf8")); } catch { return {}; } };
function bewaarSpullen(k, kamer) { clearTimeout(k.spulT); k.spulT = setTimeout(() => fs.writeFileSync(wereldBestand(kamer), JSON.stringify(k.spullen)), 1500); }
// (Bob 4-12) het wedstrijdje: wie vangt vandaag de grootste? Per kamer per dag (Nederlandse tijd) de grootste vis van elke speler, blijvend.
const scoreBestand = (kamer) => path.join(MAP, `score-${kamer.replace(/[^\w-]/g, "_")}.json`);
const vandaag = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });   // 2026-12-04
function laadScore(kamer) { try { const s = JSON.parse(fs.readFileSync(scoreBestand(kamer), "utf8")); if (s.dag === vandaag()) return s; } catch {} return { dag: vandaag(), lijst: {} }; }
function scoreNu(k) { if (k.score.dag !== vandaag()) k.score = { dag: vandaag(), lijst: {} }; return k.score; }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const nu = () => new Date().toISOString();

function bewaar(k) { if (!k.sessie) return; fs.writeFileSync(path.join(MAP, k.sessie.bestand), JSON.stringify(k.sessie, null, 1)); }
function stuur(k, bericht, behalve = null) { const s = JSON.stringify(bericht); for (const ws of k.spelers.keys()) if (ws !== behalve && ws.readyState === 1) ws.send(s); }

const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/wie") {   // wie is er nu aangemeld (het menu toont die als bezet)
    const k = kamers.get((u.searchParams.get("kamer") || "lot").slice(0, 32)); res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "no-store" });
    res.end(JSON.stringify(k ? [...k.spelers.values()].map((x) => x.naam) : [])); return; }
  if (u.pathname === "/" || u.pathname === "/logboek") {
    const lijst = fs.readdirSync(MAP).filter((f) => f.endsWith(".json")).sort().reverse().map((f) => { try { const s = JSON.parse(fs.readFileSync(path.join(MAP, f))); return { f, s }; } catch { return null; } }).filter(Boolean);
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Steigertalk-logboek</title>
<style>body{font-family:system-ui,sans-serif;background:#16302c;color:#fff;margin:0;padding:16px;max-width:760px}a{color:#f2c230}li{margin:8px 0}small{opacity:.7}</style>
<h1>Steigertalk-logboek</h1><ul>${lijst.map(({ f, s }) => `<li><a href="/logboek/${esc(f)}">${esc(new Date(s.begin).toLocaleString("nl-NL", { timeZone: "Europe/Amsterdam" }))}</a> <small>${esc([...new Set(s.wie)].join(", "))} · ${s.berichten.length} berichten${s.vangsten.length ? ` · ${s.vangsten.length} gevangen` : ""}</small></li>`).join("") || "<li>Nog geen sessies.</li>"}</ul>`);
    return;
  }
  const m = u.pathname.match(/^\/logboek\/([\w.-]+\.json)$/);
  if (m && fs.existsSync(path.join(MAP, m[1]))) {
    const s = JSON.parse(fs.readFileSync(path.join(MAP, m[1]))), tijd = (t) => new Date(t).toLocaleTimeString("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" });
    const regels = [...s.berichten.map((b) => ({ t: b.t, h: `<b>${esc(b.naam)}</b>: ${esc(b.tekst)}` })), ...s.vangsten.map((v) => ({ t: v.t, h: `🎣 <b>${esc(v.naam)}</b> vangt een ${esc(v.vis)} van ${esc(v.lengte)}` }))].sort((a, b) => a.t.localeCompare(b.t));
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Steigertalk</title>
<style>body{font-family:system-ui,sans-serif;background:#16302c;color:#fff;margin:0;padding:16px;max-width:760px}a{color:#f2c230}p{margin:6px 0}small{opacity:.6;margin-right:8px}</style>
<p><a href="/logboek">← logboek</a></p><h1>${esc(new Date(s.begin).toLocaleString("nl-NL", { timeZone: "Europe/Amsterdam" }))}</h1><p>${esc([...new Set(s.wie)].join(", "))}</p>
${regels.map((r) => `<p><small>${tijd(r.t)}</small>${r.h}</p>`).join("")}`);
    return;
  }
  res.writeHead(404); res.end("niet gevonden");
});

const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 8 * 1024 });
wss.on("connection", (ws, req) => {
  const u = new URL(req.url, "http://x"), naam = u.searchParams.get("naam"), kamerNaam = (u.searchParams.get("kamer") || "lot").slice(0, 32);
  if (!NAMEN.has(naam)) { ws.close(4000, "onbekende naam"); return; }
  let k = kamers.get(kamerNaam); if (!k) kamers.set(kamerNaam, (k = { spelers: new Map(), sessie: null, spullen: laadSpullen(kamerNaam), score: laadScore(kamerNaam) }));
  if ([...k.spelers.values()].some((x) => x.naam === naam)) { ws.close(4001, "bezet"); return; }   // die speler is al aangemeld
  if (!k.sessie) { const t = nu(); k.sessie = { kamer: kamerNaam, begin: t, eind: t, wie: [], berichten: [], vangsten: [], bestand: `${t.replace(/[:.]/g, "-")}-${kamerNaam}.json` }; }
  ws.leeft = true; ws.on("pong", () => { ws.leeft = true; });
  k.spelers.set(ws, { naam }); k.sessie.wie.push(naam); bewaar(k);
  ws.send(JSON.stringify({ soort: "welkom", wie: [...k.spelers.values()].map((s) => s.naam), berichten: k.sessie.berichten.slice(-30), spullen: Object.fromEntries(Object.entries(k.spullen).map(([id, x]) => [id, x.w])), score: scoreNu(k) }));
  stuur(k, { soort: "binnen", naam }, ws);
  ws.on("message", (data) => {
    let b; try { b = JSON.parse(data); } catch { return; }
    if (b.soort === "stand") stuur(k, { soort: "stand", naam, p: b.p, yaw: b.yaw, houding: b.houding, talk: !!b.talk, meter: Number.isFinite(b.meter) ? b.meter : undefined }, ws);   // plek en houding: niet bewaren; meter: (Bob 16-12) de meter van Wim
    else if (b.soort === "chat" && typeof b.tekst === "string" && b.tekst.trim()) { const bericht = { t: nu(), naam, tekst: b.tekst.trim().slice(0, 300) }; k.sessie.berichten.push(bericht); k.sessie.eind = bericht.t; bewaar(k); stuur(k, { soort: "chat", ...bericht }); }
    else if (b.soort === "spul" && typeof b.id === "string" && /^[\w-]{1,40}$/.test(b.id) && Array.isArray(b.w) && b.w.length <= 8 && b.w.every((v) => typeof v === "number" && isFinite(v))) {   // een ding ligt ergens anders (Bob 1-12)
      if (!(b.id in k.spullen) && Object.keys(k.spullen).length >= 400) return; k.spullen[b.id] = { w: b.w, naam, t: nu() }; bewaarSpullen(k, kamerNaam); stuur(k, { soort: "spul", naam, id: b.id, w: b.w }, ws); }
    else if (b.soort === "vangst") { const v = { t: nu(), naam, vis: String(b.vis ?? "vis").slice(0, 30), lengte: String(b.lengte ?? "").slice(0, 12) }; k.sessie.vangsten.push(v); bewaar(k); stuur(k, { soort: "vangst", ...v });
      const m = Number(b.m), sc = scoreNu(k);   // het scorebord: is dit zijn grootste van vandaag?
      if (isFinite(m) && m > 0.02 && m < 5 && !(sc.lijst[naam]?.m >= m)) { sc.lijst[naam] = { vis: v.vis, m: +m.toFixed(2), lengte: v.lengte, t: v.t }; fs.writeFileSync(scoreBestand(kamerNaam), JSON.stringify(sc)); stuur(k, { soort: "score", score: sc, naam }); } }
  });
  ws.on("close", () => { k.spelers.delete(ws); stuur(k, { soort: "weg", naam }); k.sessie.eind = nu(); bewaar(k);
    if (!k.spelers.size) { if (!k.sessie.berichten.length && !k.sessie.vangsten.length) fs.rmSync(path.join(MAP, k.sessie.bestand), { force: true }); k.sessie = null; } });   // lege sessies niet bewaren
});
// hartslag: een verbinding die twee keer niet antwoordt (telefoon weg, netwerk weg) wordt gesloten, zodat de speler niet "bezet" blijft
setInterval(() => { for (const ws of wss.clients) { if (!ws.leeft) { ws.terminate(); continue; } ws.leeft = false; try { ws.ping(); } catch {} } }, 15000);
server.listen(PORT, "127.0.0.1", () => console.log(`steigertalk op 127.0.0.1:${PORT}, sessies in ${MAP}`));
