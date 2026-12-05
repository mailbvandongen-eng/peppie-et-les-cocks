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
  const ophalen = window.fetch.bind(window);
  window.fetch = (invoer, opties) => {
    if (typeof invoer === "string" || invoer instanceof URL) return ophalen(vv(String(invoer)), opties);
    if (invoer instanceof Request) { const n = vv(invoer.url); return ophalen(n === invoer.url ? invoer : new Request(n, invoer), opties); }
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
  if (sw) naStart(() => setTimeout(() => sw.ready.then((r) => r.active?.postMessage({ soort: "opruimen", hash: HASH })).catch(() => {}), 15000));
})();
