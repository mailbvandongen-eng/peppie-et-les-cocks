// Service worker van Peppie et les Cocks (Bob 5-12, sneller laden). Bewaart de spelbestanden op de telefoon, zodat een volgende start
// (bijna) niets meer over 4G hoeft te halen. GitHub Pages zegt "10 minuten bewaren" en iOS gooit de gewone cache van een beginscherm-app
// snel weg; deze cache (Cache Storage) blijft.
//
//  - Een bestand met ?v=<kenmerk> (tools/versie.mjs: het kenmerk van de inhoud) verandert nooit: eerst uit de cache, anders één keer ophalen
//    en bewaren (alleen als de inhoud echt bij het kenmerk past). Vraagt het spel hetzelfde bestand twee keer tegelijk, dan gaat het maar één keer over de lijn.
//  - index.html (en wat verder geen kenmerk heeft): eerst het netwerk, zodat een update meteen binnenkomt. Geen antwoord binnen 4 s of geen
//    netwerk: de bewaarde versie (die past bij de bewaarde bestanden). Ook die wordt bijgewerkt.
//  - Geluid dat als <audio> streamt (Range-verzoeken) en andere sites (steigertalk) gaan er gewoon langs.
//  - Opruimen: na het opstarten stuurt src/opstart.js de lijst met kenmerken; wat daar niet (meer) in staat, gaat weg.
//  - Nooit zelf herladen: een nieuwe sw.js wacht (geen skipWaiting) tot het spel helemaal dicht is geweest, of tot de speler op
//    "Nieuwe versie · bijwerken" tikt (src/bijwerken.js stuurt dan { soort: "nuBijwerken" }; daarna laadt de pagina zelf opnieuw). Alleen de allereerste keer neemt
//    hij de open pagina over (clients.claim), zodat die eerste start al wordt bewaard. Gebruikersgegevens (localStorage) raakt hij niet aan.
const CACHE = "peppie-bestanden";
const BASIS = new URL("./", location.href).pathname;   // /peppie-et-les-cocks/
const onderweg = new Map();   // adres → belofte van het antwoord (één keer over de lijn)

self.addEventListener("install", () => {});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const metKenmerk = (u) => u.origin === location.origin && u.searchParams.has("v") && /\/(assets|data|lib|src)\//.test(u.pathname);

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function uitCache(req) {
  const c = await caches.open(CACHE), oud = await c.match(req); if (oud) return oud;
  const sleutel = req.url;
  if (!onderweg.has(sleutel)) onderweg.set(sleutel, fetch(req.url, { credentials: "same-origin" }).then(async (r) => {
    if (r.status !== 200) return () => r.clone();
    // alleen bewaren als de inhoud echt bij het kenmerk past (een half uitgerolde update mag nooit voor altijd in de cache blijven)
    const buf = await r.arrayBuffer(), v = new URL(sleutel).searchParams.get("v"), kop = { "Content-Type": r.headers.get("Content-Type") ?? "application/octet-stream" };
    const maak = () => new Response(buf, { status: 200, headers: kop });
    if (/^[0-9a-f]{8}$/.test(v) && hex(await crypto.subtle.digest("SHA-1", buf)).slice(0, 8) === v) await c.put(sleutel, maak()).catch(() => {});
    return maak; }).finally(() => onderweg.delete(sleutel)));
  return (await onderweg.get(sleutel))();
}

async function netwerkEerst(req, e) {
  const c = await caches.open(CACHE), sleutel = req.mode === "navigate" ? new URL("./", location.href).href : req.url;   // het spel: één adres, ook met ?snel enz.
  const net = fetch(req).then(async (r) => { if (r.status === 200) await c.put(sleutel, r.clone()).catch(() => {}); return r; });
  e.waitUntil(net.catch(() => {}));
  const oud = await c.match(sleutel, { ignoreSearch: req.mode !== "navigate" });
  if (!oud) return net;
  return Promise.race([net.catch(() => oud), new Promise((r) => setTimeout(() => r(oud), 4000))]).then((r) => (r.ok ? r : oud));
}

self.addEventListener("fetch", (e) => {
  const req = e.request; if (req.method !== "GET" || req.headers.has("range")) return;
  const u = new URL(req.url); if (u.origin !== location.origin) return;
  if (metKenmerk(u)) e.respondWith(uitCache(req).catch(() => fetch(req)));
  else if (req.mode === "navigate") { if (u.pathname === BASIS || u.pathname === BASIS + "index.html") e.respondWith(netwerkEerst(req, e)); }   // andere pagina's (assets.html, tools/) niet
  else if (/\/versie\.json$/.test(u.pathname) || /\/(assets|data|lib|src)\//.test(u.pathname)) e.respondWith(netwerkEerst(req, e));
});

// { soort: "opruimen", hash: { pad: kenmerk }, bewaar: [adres] } (src/opstart.js, na de start): bestanden met een kenmerk dat niet meer in de
// lijst staat gaan weg; de opstartbestanden die nog niet bewaard zijn (de eerste start, vóór clients.claim) worden bewaard. Die komen uit de
// gewone cache van de browser (nog geen 10 minuten oud), niet opnieuw over de lijn.
self.addEventListener("message", (e) => {
  if (e.data?.soort !== "opruimen" || !e.data.hash) return; const H = e.data.hash;
  e.waitUntil(caches.open(CACHE).then(async (c) => { for (const r of await c.keys()) { const u = new URL(r.url); if (!metKenmerk(u)) continue;
      const pad = decodeURIComponent(u.pathname.slice(BASIS.length)); if (H[pad] !== u.searchParams.get("v")) await c.delete(r); }
    for (const a of e.data.bewaar ?? []) { const u = new URL(a); if (metKenmerk(u) && !(await c.match(a))) await uitCache(new Request(a)).catch(() => {}); } }));
});
// (Bob §6) de speler tikte op "Nieuwe versie · bijwerken": deze wachtende versie nu actief maken (src/bijwerken.js herlaadt daarna)
self.addEventListener("message", (e) => { if (e.data?.soort === "nuBijwerken") self.skipWaiting(); });
