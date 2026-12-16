// Stille meting op het echte toestel (Bob 14-12: "meten in plaats van gissen"). Niets in beeld. Verzamelt: het toestel (browser, scherm,
// pixelverhouding, videokaart), de laadtijdlijn (fasen in src/main.js, en per map hoeveel er binnenkwam en hoe lang dat duurde), en tijdens het
// spelen elke 10 s: beelden per seconde (gemiddeld en de 1 % traagste), een verdeling van de beeldtijden, de langste haperingen met wat er
// toen gebeurde, tekenopdrachten en driehoeken, geheugen, verborgen pagina, draaien. Geen persoonsgegevens: alleen een willekeurige sessie-id.
// Verstuurd naar talk.bobvindt.nl/meting (de steigertalk-server, /root/apps/steigertalk/meting.log), in pakketjes: bij het startscherm, daarna
// elke 30 s, en bij het sluiten (sendBeacon). Een paar kB per minuut. Lezen: node tools/meting-lees.mjs.
// Niet in de tests (Playwright), tenzij ?meting; nooit met ?geenmeting. ?metingurl=<adres> stuurt ergens anders heen (tests).
const q = new URLSearchParams(location.search);
const AAN = !q.has("geenmeting") && (!navigator.webdriver || q.has("meting"));
const URL_ = q.get("metingurl") || "https://talk.bobvindt.nl/meting";
const T0 = performance.now(), sessie = (() => { const a = new Uint8Array(6); crypto.getRandomValues(a); return [...a].map((x) => x.toString(36).padStart(2, "0")).join("").slice(0, 10); })();
const wacht = [], fasen = [], gebeurd = [];   // wacht: nog te versturen records
let renderer = null, versie = window.VERSIE ?? null, nu = "laden", startT = null, eersteBeeld = null;
const r1 = (x) => Math.round(x * 10) / 10;

// (Bob 16-12) Een rit van Bob kwam nooit aan: de pagina stierf vóór het startscherm (daar werd pas verstuurd). Nu: meteen bij het openen een
// klein bericht (toestel, soort opening, en hoe de vorige keer eindigde), en elke fase meteen. De voortgang staat ook in localStorage: kwam de
// vorige keer niet netjes tot het einde (pagehide), dan meldt de volgende opening "vorige keer gestopt bij fase X na Y s".
const VOORTGANG = "peppie-meting-voortgang", ls = { lees() { try { return JSON.parse(localStorage.getItem(VOORTGANG) ?? "null"); } catch { return null; } }, zet(v) { try { localStorage.setItem(VOORTGANG, JSON.stringify(v)); } catch {} } };
let voortgang = { sessie, versie, fase: "begin", t: 0, startscherm: false, spelen: false, netjes: false };
/** Een fase in het laden of spelen (tijd sinds het openen van de pagina, ms). Gaat meteen weg (klein), en staat in localStorage. */
export function fase(naam) { if (!AAN) return; const t = Math.round(performance.now()); if (naam === "start" && startT == null) startT = t;
  voortgang.fase = naam; voortgang.t = t; if (naam === "startscherm") voortgang.startscherm = true; if (naam === "eerste beeld") voortgang.spelen = true; ls.zet(voortgang);
  if (renderer || naam === "startscherm") fasen.push([naam, t]); else { wacht.push({ soort: "fasen", fasen: [[naam, t]] }); stuur(); } }
/** Wat er nu gebeurt (komt bij een hapering in het verslag): "laden", "menu", "spelen", "bundel", … */
export function bezig(wat) { nu = wat; }
let plekFn = null; const tijd = { reken: 0, teken: 0, spiegel: 0 };
/** Wie de meting een plek kan geven (bij een hapering): () => "modus x,z". */
export function zetPlek(f) { plekFn = f; }
/** (Bob 16-12) Wie per 10 s kan tellen wat er in de wereld is (objecten, zichtbare meshes, fysica wakker): () => ({ ... }). */
let tellerFn = null; export function zetTeller(f) { tellerFn = f; }
/** Een vaste rekenklus (± 1 ms): wordt die langzamer terwijl het spel hetzelfde doet, dan remt de telefoon zichzelf af (warm). */
function proefsom() { const a = performance.now(); let x = 0; for (let i = 1; i < 300000; i++) x += Math.sqrt(i) * 1.0001; return [Math.round((performance.now() - a) * 100) / 100, x > 0]; }
/** CPU-tijd per onderdeel optellen (ms), per 10 s gemiddeld per beeld in het verslag: reken (spelregels), teken (renderer.render), spiegel. */
export function tijdVoor(wat, ms) { if (AAN) tijd[wat] += ms; }
/** Iets gebeurde (draaien, verborgen, geheugen): komt in het volgende 10-s-record. */
export function gebeurtenis(wat) { if (AAN && gebeurd.length < 30) gebeurd.push([wat, Math.round(performance.now())]); }

let laatsteP = 0, laatsteT = 0, vorig = 0, n = 0, som = 0, lijst = [], erg = [], vensterT = 0; const HIST = [17, 25, 34, 50, 100, 250, 1000], hist = new Array(HIST.length + 1).fill(0);
/** Elk beeld aanroepen (rAF-tijd). Goedkoop: een paar optellingen. */
export function beeld(t) { if (!AAN) return;
  if (vorig) { const d = t - vorig; n++; som += d; if (lijst.length < 1200) lijst.push(d); let i = 0; while (i < HIST.length && d >= HIST[i]) i++; hist[i]++;
    if (d > 100) { let w = ""; try { w = plekFn?.() ?? ""; } catch {} erg.push([Math.round(d), nu, Math.round(t), w, gebeurd.slice(-3).map((g) => g[0]).join("|")]); if (erg.length > 12) { erg.sort((a, b) => b[0] - a[0]); erg.length = 6; } }
    if (eersteBeeld == null && startT != null && nu === "spelen") { eersteBeeld = Math.round(t); fase("eerste beeld"); } }
  if (renderer) { const np = renderer.info.programs?.length ?? 0, nt = renderer.info.memory.textures; if (laatsteP && np > laatsteP) gebeurtenis(`shaders +${np - laatsteP}`); if (laatsteT && nt > laatsteT + 4) gebeurtenis(`texturen +${nt - laatsteT}`); if (np) laatsteP = np; if (nt && (nt > laatsteT + 4 || nt < laatsteT)) laatsteT = nt; }
  vorig = t; if (!vensterT) vensterT = t; if (t - vensterT >= 10000) { venster(t); vensterT = t; } }

function venster(t) { const s = [...lijst].sort((a, b) => a - b), laag = s.length ? s.slice(Math.floor(s.length * 0.99)) : [];
  const i = renderer?.info?.render, m = performance.memory;
  wacht.push({ soort: "10s", t: Math.round(t), nu, fps: n ? r1(1000 / (som / n)) : 0, laag1: laag.length ? r1(1000 / (laag.reduce((a, b) => a + b, 0) / laag.length)) : 0, beelden: n,
    hist: hist.join(","), erg: erg.sort((a, b) => b[0] - a[0]).slice(0, 5), opdrachten: i?.calls ?? null, driehoeken: i?.triangles ?? null,
    heapMB: m ? Math.round(m.usedJSHeapSize / 1048576) : null, ms: n ? { reken: r1(tijd.reken / n), teken: r1(tijd.teken / n), spiegel: r1(tijd.spiegel / n) } : null,
    shaders: renderer?.info?.programs?.length ?? null, texturen: renderer?.info?.memory?.textures ?? null, proefsom: proefsom()[0], tel: (() => { try { return tellerFn?.() ?? null; } catch { return null; } })(), gebeurd: gebeurd.splice(0) });
  tijd.reken = tijd.teken = tijd.spiegel = 0;
  n = 0; som = 0; lijst = []; erg = []; hist.fill(0); }

function toestel() { let gpu = null; try { const gl = renderer.getContext(), e = gl.getExtension("WEBGL_debug_renderer_info"); gpu = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch {}
  return { ua: navigator.userAgent.slice(0, 200), scherm: `${screen.width}x${screen.height}`, venster: `${innerWidth}x${innerHeight}`, dpr: devicePixelRatio, pixelratio: renderer?.getPixelRatio?.() ?? null, gpu,
    kernen: navigator.hardwareConcurrency ?? null, geheugenGB: navigator.deviceMemory ?? null, standalone: !!(navigator.standalone || matchMedia("(display-mode: standalone)").matches), sw: !!navigator.serviceWorker?.controller }; }
/** Per map onder assets/ (en lib/src/data): hoeveel bestanden, kB over de lijn, langste en laatste einde (ms sinds openen). */
function bronnen() { const per = {}; for (const e of performance.getEntriesByType("resource")) { let p; try { p = new URL(e.name).pathname; } catch { continue; }
    const m = p.match(/\/(assets\/[^/]+)\//) ?? p.match(/\/(assets|lib|src|data)\//); const k = m ? m[1] : "anders"; const x = (per[k] ??= { n: 0, kB: 0, max: 0, eind: 0 });
    x.n++; x.kB += (e.transferSize || e.encodedBodySize || 0) / 1024; x.max = Math.max(x.max, e.duration); x.eind = Math.max(x.eind, e.responseEnd); }
  for (const x of Object.values(per)) { x.kB = Math.round(x.kB); x.max = Math.round(x.max); x.eind = Math.round(x.eind); } return per; }

function stuur(beacon = false) { if (!AAN || !wacht.length) return; const body = JSON.stringify({ sessie, versie, stuk: wacht.splice(0, 20) });
  try { if (beacon && navigator.sendBeacon) navigator.sendBeacon(URL_, body); else fetch(URL_, { method: "POST", headers: { "content-type": "text/plain" }, body, keepalive: true }).catch(() => {}); } catch {} }

/** Bij het startscherm: het toestel, de laadtijdlijn en wat er binnenkwam; daarna elke 30 s versturen. */
export function startscherm(r, extra = {}) { if (!AAN) return; renderer = r; fase("startscherm"); bezig("menu");
  const nav = performance.getEntriesByType("navigation")[0];
  wacht.push({ soort: "laden", toestel: toestel(), html: nav ? { klaar: Math.round(nav.domContentLoadedEventEnd), geladen: Math.round(nav.loadEventEnd), kB: Math.round((nav.transferSize || 0) / 1024) } : null,
    fasen: fasen.splice(0), bronnen: bronnen(), ...extra });
  stuur(); setInterval(() => { if (fasen.length) wacht.push({ soort: "fasen", fasen: fasen.splice(0) }); stuur(); }, 30000); }

/** Zo vroeg mogelijk (src/main.js direct na het maken van de renderer): de videokaart erbij, en melden als de WebGL-context wegvalt. */
export function zetRenderer(r) { if (!AAN || !r) return; r.domElement.addEventListener("webglcontextlost", () => { gebeurtenis("context kwijt"); voortgang.fase += " · context kwijt"; ls.zet(voortgang); wacht.push({ soort: "fasen", fasen: [["context kwijt", Math.round(performance.now())]] }); stuur(true); });
  let gpu = null; try { const gl = r.getContext(), e = gl.getExtension("WEBGL_debug_renderer_info"); gpu = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch {}
  wacht.push({ soort: "videokaart", gpu, max: (() => { try { const gl = r.getContext(); return gl.getParameter(gl.MAX_TEXTURE_SIZE); } catch { return null; } })() }); stuur(); }

if (AAN) {
  { const vorige = ls.lees(), nav = performance.getEntriesByType("navigation")[0];
    wacht.push({ soort: "begin", opening: nav?.type ?? null, ua: navigator.userAgent.slice(0, 200), scherm: `${screen.width}x${screen.height}`, dpr: devicePixelRatio,
      standalone: !!(navigator.standalone || matchMedia("(display-mode: standalone)").matches), sw: !!navigator.serviceWorker?.controller,
      vorige: vorige && !vorige.netjes ? { sessie: vorige.sessie, versie: vorige.versie, fase: vorige.fase, s: Math.round(vorige.t / 100) / 10, startscherm: vorige.startscherm, spelen: vorige.spelen, verborgen: !!vorige.verborgen } : null });
    ls.zet(voortgang); stuur(); }
  addEventListener("pagehide", () => { voortgang.netjes = true; ls.zet(voortgang); venster(performance.now()); if (fasen.length) wacht.push({ soort: "fasen", fasen: fasen.splice(0) }); stuur(true); });
  document.addEventListener("visibilitychange", () => { gebeurtenis(document.hidden ? "verborgen" : "zichtbaar"); voortgang.verborgen = document.hidden; ls.zet(voortgang); if (document.hidden) { if (fasen.length) wacht.push({ soort: "fasen", fasen: fasen.splice(0) }); stuur(true); } });
  addEventListener("orientationchange", () => gebeurtenis(`draai ${innerWidth}x${innerHeight}`)); addEventListener("resize", () => gebeurtenis(`maat ${innerWidth}x${innerHeight}`));
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 200) gebeurtenis(`lang ${Math.round(e.duration)} ${nu}`); }).observe({ type: "longtask" }); } catch {}
  addEventListener("error", () => gebeurtenis("fout"));
}
/** Een eigen record meteen versturen (bv. src/gpuproef.js). */
export function meld(r) { if (!AAN) return; wacht.push(r); stuur(); }
export const metingInfo = () => ({ AAN, sessie, wacht: wacht.length });
