// Opstart (Bob 5-12: "Het starten van de game moet echt beter, sneller, efficiënter"). Een gewoon script (geen module): het draait vóór
// src/main.js en alle andere modules, zodat elk bestand vanaf het eerste verzoek het goede adres heeft.
//
// Eigen kenmerk per bestand: window.HASH (tools/versie.mjs) zegt per pad het kenmerk van de inhoud. window.vv(adres) zet dat als ?v=<kenmerk>
// op het adres (een oude ?v=<versie> wordt vervangen). Zo blijft een bestand in de cache tot het echt verandert. Dat gebeurt hier op één
// plek voor alles wat het spel ophaalt: fetch (modellen, ktx2, json, geluid) via de omhulling hieronder, de three.js-laders (ook plaatjes)
// via de URL-modifier in src/lader.js, en de modules via de importmap in index.html.
(() => {
  const HASH = window.HASH ?? {}, basis = new URL("./", location.href), BASIS = basis.href;
  /** Het adres met ?v=<kenmerk van dit bestand>; adressen buiten het spel of zonder kenmerk blijven zoals ze zijn. */
  const vv = (adres) => {
    try { const u = new URL(adres, location.href); if (!u.href.startsWith(BASIS)) return adres;
      const k = HASH[decodeURIComponent(u.pathname.slice(basis.pathname.length))]; if (!k || u.searchParams.get("v") === k) return adres;
      u.searchParams.set("v", k); return u.href; } catch { return adres; } };
  window.vv = vv;
  const ophalen = window.fetch.bind(window), vooraf = new Map();   // vooraf: adres → belofte van een al opgehaald bestand (zie "Vooraf ophalen")
  const gevraagd = new Set();   // wat het spel zelf al gevraagd heeft: dat hoeft niet meer vooraf
  const uitVooraf = (adres, opties) => { if (opties?.method && opties.method !== "GET") return null; const a = new URL(adres, location.href).href, x = vooraf.get(a); gevraagd.add(a); if (!x) return null;
    vooraf.delete(a); return x.then((d) => { d.af(); return new Response(d.buf, { status: d.status, headers: { "Content-Type": d.type } }); }, () => ophalen(adres, opties)); };
  window.fetch = (invoer, opties) => {
    if (typeof invoer === "string" || invoer instanceof URL) { const n = vv(String(invoer)); return uitVooraf(n, opties) ?? ophalen(n, opties); }
    if (invoer instanceof Request) { const n = vv(invoer.url); return (invoer.method === "GET" && uitVooraf(n, opties)) || ophalen(n === invoer.url ? invoer : new Request(n, invoer), opties); }
    return ophalen(invoer, opties); };
  // new Audio(adres) (de achtergrondgeluiden in src/main.js): ook met het kenmerk. Een Proxy, zodat instanceof Audio gewoon blijft werken.
  if (window.Audio) window.Audio = new Proxy(window.Audio, { construct: (A, a) => new A(...(a.length ? [vv(String(a[0])), ...a.slice(1)] : a)) });

  // Service worker (sw.js): bewaart de bestanden op de telefoon, zodat de volgende start niets meer hoeft te halen. ?geensw: zonder (meten).
  const q = new URLSearchParams(location.search), sw = "serviceWorker" in navigator && !q.has("geensw") ? navigator.serviceWorker : null;
  sw?.register("./sw.js").catch((e) => console.warn("service worker:", e.message));
  /** Als het startscherm er is (src/main.js haalt `hidden` van #menu): f() één keer. */
  const naStart = (f) => { const m = document.getElementById("menu"); if (!m) return; const kijk = () => { if (m.hidden) return false; f(); return true; };
    if (!kijk()) { const o = new MutationObserver(() => { if (kijk()) o.disconnect(); }); o.observe(m, { attributes: true, attributeFilter: ["hidden"] }); } };
  // na de start, als het rustig is: oude versies van bestanden (een ander kenmerk dan nu) uit de bewaarde cache halen
  // Ook wat bij de allereerste start al binnen was vóór de service worker de pagina overnam (dat ging buiten hem om; ook de modules) wordt dan bewaard:
  // het komt uit de gewone cache van de browser, niet opnieuw over de lijn.
  const opstart = Object.keys(HASH).slice(0, window.OPSTART | 0), telefoon = matchMedia("(pointer: coarse)").matches;
  if (sw) naStart(() => setTimeout(() => sw.ready.then((r) => r.active?.postMessage({ soort: "opruimen", hash: HASH, bewaar: [...opstart, ...Object.keys(HASH).filter((p) => /^lib\/|^src\/.*\.m?js$/.test(p))].map((p) => new URL(vv(p), location.href).href) })).catch(() => {}), 5000));

  // Vooraf ophalen (stap 3): src/main.js laadt zijn ± 40 onderdelen na elkaar (bomen, mensen, kippen, meubels, auto's, boten ...): een waterval met
  // telkens wachten op het netwerk. Daarom haalt dit script bij het openen meteen alle bestanden die tot het startscherm nodig zijn (de eerste
  // OPSTART paden van window.HASH, in volgorde van gebruik; data/opstart.json) op, zes tegelijk. Vraagt het spel er daarna om, dan is het er al.
  //  - met service worker: die bewaart het; het spel krijgt het daarna uit zijn cache (en wat nog onderweg is, gaat maar één keer over de lijn).
  //  - zonder (de allereerste seconden van de eerste start): het bestand blijft hier tot het spel het vraagt (fetch hierboven), hooguit 24 MB tegelijk
  //    (met service worker geldt die grens niet: dan blijft er hier niets liggen).
  // Na het startscherm stopt het en gaat wat niet gevraagd is weg. ?geenvooraf: zonder (meten, data/opstart.json maken).
  if (opstart.length && !q.has("geenvooraf")) {
    const lijst = opstart.filter((p) => !/\.m?js$/.test(p) && (telefoon || !/\.tel\.glb$/.test(p))), MAX = 6, MAXB = 24e6;
    let i = 0, bezig = 0, buf = 0, uit = false;
    const volgende = () => { while (!uit && bezig < MAX && i < lijst.length && (buf < MAXB || navigator.serviceWorker?.controller)) { const a = new URL(vv(lijst[i++]), location.href).href;
      if (vooraf.has(a) || gevraagd.has(a)) continue; const metSw = !!navigator.serviceWorker?.controller;
      if (!metSw && /\.(jpe?g|png|webp)$/.test(lijst[i - 1])) continue;   /* plaatjes laadt three.js met <img>, niet met fetch: zonder service worker niets aan */
      bezig++;
      if (metSw) { ophalen(a).then((r) => r.arrayBuffer()).catch(() => {}).finally(() => { bezig--; volgende(); }); continue; }
      const x = ophalen(a).then(async (r) => { const b = await r.arrayBuffer(), n = b.byteLength; buf += n; let af = false;
        return { buf: b, status: r.status, type: r.headers.get("Content-Type") ?? "", af: () => { if (!af) { af = true; buf -= n; volgende(); } } }; });
      x.catch(() => vooraf.delete(a)).finally(() => { bezig--; volgende(); }); vooraf.set(a, x); } };
    // pas na het load-event beginnen: wat vóór dat moment wordt opgevraagd, houdt in Chrome het load-event (en page.goto in de tests) tegen
    // tot alles binnen is. Het spel zelf begint toch pas met laden als de modules er zijn (± dan).
    if (document.readyState === "complete") volgende(); else addEventListener("load", volgende, { once: true });
    sw?.addEventListener("controllerchange", () => { if (document.readyState === "complete") volgende(); });   /* de service worker neemt het over: dan telt de 24 MB niet meer */
    naStart(() => { uit = true; for (const x of vooraf.values()) x.then((d) => d.af(), () => {}); vooraf.clear(); });
  }
})();
