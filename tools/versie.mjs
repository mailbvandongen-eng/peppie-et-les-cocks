// Geeft het spel een versienummer en elk bestand een eigen kenmerk (hash van de inhoud).  node tools/versie.mjs
//
// Sneller laden (Bob 5-12): tot nu toe kreeg ELK bestand ?v=<versie van het hele spel>. Na elke update (een paar keer per dag) moest een
// telefoon dan alle 35 MB opnieuw halen. Nu krijgt elk bestand ?v=<kenmerk van zijn eigen inhoud>: na een update komt alleen wat echt
// veranderd is opnieuw binnen. De lijst (pad → kenmerk) staat in index.html (window.HASH); src/opstart.js zet het kenmerk op elk adres
// (fetch, three.js-laders) en sw.js bewaart wat een kenmerk heeft voor altijd.
//
// De eerste OPSTART paden in window.HASH zijn de bestanden die tot het startscherm nodig zijn, in de volgorde van gebruik
// (data/opstart.json, gemeten met `node tools/laden.cjs lijst`). src/opstart.js haalt die meteen bij het openen tegelijk op.
// window.VERSIE (het zichtbare "versie 5-12, 13:05") blijft één kenmerk voor het hele spel.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
const alle = (map) => readdirSync(map, { withFileTypes: true }).flatMap((d) => d.name.startsWith(".") ? [] : d.isDirectory() ? alle(`${map}/${d.name}`) : [`${map}/${d.name}`]);
const SLA_OVER = /^assets\/_voorbeeld\//;   // de voorbeeldplaatjes van de catalogus (assets.html): niet in het spel
const bestanden = ["src", "lib", "data", "assets"].flatMap(alle).filter((f) => !SLA_OVER.test(f)).sort();
const kenmerk = (f) => createHash("sha1").update(readFileSync(f)).digest("hex").slice(0, 8);
const hash = Object.fromEntries(bestanden.map((f) => [f, kenmerk(f)]));
// eerst de opstartbestanden (in volgorde van gebruik), dan de rest
const opstart = (existsSync("data/opstart.json") ? JSON.parse(readFileSync("data/opstart.json", "utf8")) : []).filter((f, i, l) => hash[f] && l.indexOf(f) === i);
const HASH = Object.fromEntries([...opstart, ...bestanden.filter((f) => !opstart.includes(f))].map((f) => [f, hash[f]]));
// de plaatjes in index.html zelf (de portretten in het menu) ook met hun kenmerk
const html = readFileSync("index.html", "utf8").replace(/(src|href)="((?:assets|data|lib|src)\/[^"?]+)(\?v=[^"]*)?"/g, (m, a, f, oud) => (hash[f] ? `${a}="${f}?v=${hash[f]}"` : m));
const h = createHash("sha1").update(JSON.stringify(HASH)).update(html.replace(/<!-- versie -->[\s\S]*?<!-- \/versie -->/, ""));
const v = h.digest("hex").slice(0, 10), nu = new Date().toLocaleString("nl-NL", { timeZone: "Europe/Amsterdam", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
if (html.match(/window\.VERSIE = "([^"]+)"/)?.[1] === v) { console.log(`versie ongewijzigd: ${v}`); process.exit(0); }
const metV = (f) => `./${f}?v=${hash[f]}`;
const imports = { three: metV("lib/three.module.js") };
for (const f of bestanden.filter((f) => /^(lib|src)\/[^/]+\.m?js$/.test(f))) imports[`./${f}`] = metV(f);
writeFileSync("index.html", html.replace(/<!-- versie -->[\s\S]*?<!-- \/versie -->/, `<!-- versie -->
<script>window.VERSIE = "${v}"; window.VERSIE_DATUM = "${nu}"; document.getElementById("versie").textContent = "versie ${nu}";
window.OPSTART = ${opstart.length}; window.HASH = ${JSON.stringify(HASH)};</script>
<script type="importmap">${JSON.stringify({ imports })}</script>
<script src="${metV("src/opstart.js")}"></script>
<script type="module" src="${metV("src/main.js")}"></script>
<!-- /versie -->`));
// (Bob §6) "Wat is er nieuw" (src/wijzigingen.js): staat er bovenaan nog geen blok van vandaag, dan even melden (niet verplicht: een kleine reparatie hoeft geen blok)
{ const dag = nu.split(",")[0].trim(), boven = readFileSync("src/wijzigingen.js", "utf8").match(/wanneer:\s*"([^",]+)/)?.[1];
  if (boven !== dag) console.log(`let op: het bovenste blok in src/wijzigingen.js is van ${boven ?? "?"}, niet van vandaag (${dag}). Iets nieuws voor de spelers? Zet er bovenaan een blok bij.`); }
writeFileSync("versie.json", JSON.stringify({ versie: v, datum: nu }) + "\n"); console.log(`nieuwe versie: ${v} (${nu}), ${bestanden.length} bestanden, ${opstart.length} bij de opstart`);
