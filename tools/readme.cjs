#!/usr/bin/env node
// node tools/readme.cjs [--check] — houdt README.md bij.
//   (a) zet tussen <!-- bronnen:begin --> en <!-- bronnen:eind --> de bronnenlijst, gemaakt uit assets/bronnen.json
//       (per map, één regel per asset: naam, bron/maker, licentie, link als die te maken is);
//   (b) controleert dat elk bestand in src/ en elke map en elk script in tools/ in de README genoemd wordt, dat elk genoemd pad
//       (src/, tools/, assets/, data/, lib/, server/) bestaat, en meldt assets zonder regel in bronnen.json (alleen als waarschuwing).
// --check: alleen controleren (ook of de bronnenlijst nog klopt), niets schrijven. Eindcode 0 = in orde, 1 = er mist iets.
// Geen afhankelijkheden: alleen Node.
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), README = path.join(ROOT, "README.md");
const CHECK = process.argv.includes("--check");
const BEGIN = "<!-- bronnen:begin -->", EIND = "<!-- bronnen:eind -->";

// Links die niet uit bronnen.json te halen zijn (de eerste geluiden staan er zonder Freesound-nummer in; links uit de oude README).
// Komt het nummer in bronnen.json, dan mag de regel hier weg.
const EXTRA_LINK = {
  "geluid/rivier-vogels.mp3": "https://freesound.org/people/divaldo11/sounds/184818/",
  "geluid/kabbelen.mp3": "https://freesound.org/people/hoshisato/sounds/853672/",
  "geluid/wind-bomen.mp3": "https://freesound.org/people/felix.blume/sounds/167434/",
  "geluid/haan.mp3": "https://freesound.org/people/pooky1/sounds/556913/",
  "geluid/kippen.mp3": "https://freesound.org/people/Filmscore/sounds/823065/",
  "geluid/kip-dichtbij.mp3": "https://freesound.org/people/craigsmith/sounds/479593/",
  "geluid/krekels-avond.mp3": "https://freesound.org/people/Daphne_in_Wonderland/sounds/383479/",
};

/** Splits op een scheidingsteken, maar niet binnen haakjes. */
function splits(s, teken) {
  const uit = []; let diep = 0, begin = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]; if (c === "(") diep++; else if (c === ")") diep = Math.max(0, diep - 1);
    else if (diep === 0 && s.startsWith(teken, i)) { uit.push(s.slice(begin, i)); begin = i + teken.length; i += teken.length - 1; }
  }
  uit.push(s.slice(begin)); return uit.map((x) => x.trim()).filter(Boolean);
}
const zonderHaakjes = (s) => { let uit = "", diep = 0; for (const c of s) { if (c === "(") diep++; else if (c === ")") diep = Math.max(0, diep - 1); else if (!diep) uit += c; } return uit.replace(/\s+/g, " ").trim(); };
const eigenWerk = (lic) => /^(eigen werk|eigen opname|toestemming)/i.test(lic ?? "");
// een stuk tekst met een vermelding van iemand anders (titel tussen aanhalingstekens of een bekende bron)
const VERMELDING = /“|"|Sketchfab|Freesound|Poly Haven|ambientCG|Quaternius|Wikimedia|British Library|CC BY|CC0|IGN|github\.com|itch\.io/i;

/** Korte naam: zonder wat tussen haakjes staat, tot de eerste komma of het eerste " — ". */
function korteNaam(naam) { const n = zonderHaakjes(naam ?? "").split(" — ")[0].trim(); return n.length <= 50 ? n : (splits(n, ", ")[0] ?? n); }

/** De bron kort: bij werk van anderen de stukken met een vermelding; bij eigen werk het bouwscript en wat er van anderen in zit. */
function korteBron(a) {
  const bron = (a.bron ?? "").replace(/\s+/g, " ").trim();
  const delen = splits(bron, ";").flatMap((d) => splits(d, ". ").map((x) => x.replace(/\.$/, "")));
  if (eigenWerk(a.licentie)) {
    const script = bron.match(/tools\/[\w./-]+?\.(?:py|mjs|cjs|js|sh)/)?.[0] ?? (bron.match(/tools\/[\w-]+\//)?.[0] ?? null);
    const anderen = delen.filter((d) => VERMELDING.test(d) && !/^zelf gebouwd/i.test(d));
    const basis = /^door bob/i.test(bron) || /^uit bobs/i.test(bron) ? bron : "zelf gemaakt" + (script ? ` (\`${script}\`)` : "");
    return [basis, ...anderen].join("; ");
  }
  const met = delen.filter((d) => VERMELDING.test(d));
  return (met.length ? met : delen.slice(0, 1)).join("; ");
}

/** Een link als die uit de tekst te maken is. */
function link(sleutel, a) {
  if (EXTRA_LINK[sleutel]) return EXTRA_LINK[sleutel];
  const t = `${a.bron ?? ""} ${a.naam ?? ""}`;
  const fs_ = t.match(/Freesound #(\d+)/i); if (fs_) return `https://freesound.org/s/${fs_[1]}/`;
  if (/Sketchfab/i.test(t)) { const uid = t.match(/\b[0-9a-f]{32}\b/); if (uid) return `https://sketchfab.com/3d-models/${uid[0]}`; }
  const wm = t.match(/File:(.+?\.(?:ogg|wav|mp3|flac))/); if (wm) return `https://commons.wikimedia.org/wiki/File:${encodeURI(wm[1].replace(/ /g, "_")).replace(/\(/g, "%28").replace(/\)/g, "%29")}`;
  if (eigenWerk(a.licentie)) return null;   // bij eigen werk zijn de genoemde sites referentiefoto's, geen bron
  const url = t.match(/\b((?:[a-z0-9-]+\.)+(?:com|org|io|net)\/[^\s,;)]+)/i); if (url) return `https://${url[1].replace(/[.…]+$/, "")}`;
  return null;
}

function bronnenLijst() {
  const b = JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "bronnen.json"), "utf8"));
  const groepen = new Map();
  for (const [sleutel, a] of Object.entries(b)) {
    if (sleutel.startsWith("_") || typeof a !== "object") continue;
    const map = sleutel.includes("/") ? sleutel.split("/")[0] + "/" : "(los in assets/)";
    if (!groepen.has(map)) groepen.set(map, []);
    groepen.get(map).push([sleutel, a]);
  }
  const mappen = [...groepen.keys()].sort((x, y) => (x.startsWith("(") ? 1 : 0) - (y.startsWith("(") ? 1 : 0) || x.localeCompare(y));
  const r = [`<!-- Automatisch gemaakt door node tools/readme.cjs uit assets/bronnen.json (${Object.keys(b).filter((k) => !k.startsWith("_")).length} regels). Niet met de hand aanpassen. -->`, ""];
  for (const map of mappen) {
    const lijst = groepen.get(map).sort((x, y) => x[0].localeCompare(y[0]));
    r.push(`#### ${map.startsWith("(") ? map : "`assets/" + map + "`"} (${lijst.length})`, "");
    for (const [sleutel, a] of lijst) {
      const l = link(sleutel, a), bron = korteBron(a);
      r.push(`- \`${path.posix.basename(sleutel)}\` **${korteNaam(a.naam)}**: ${bron}. *${(a.licentie ?? "licentie onbekend").trim()}*${l ? ` — <${l}>` : ""}`);
    }
    r.push("");
  }
  return r.join("\n").trimEnd();
}

// ---------- README lezen en de lijst erin zetten ----------
const ruw = fs.readFileSync(README, "utf8"), crlf = ruw.includes("\r\n"), tekst = ruw.replace(/\r\n/g, "\n");
const fouten = [], waarsch = [];
const bi = tekst.indexOf(BEGIN), ei = tekst.indexOf(EIND);
let nieuw = tekst;
if (bi < 0 || ei < bi) fouten.push(`de markeringen ${BEGIN} en ${EIND} staan niet (goed) in README.md`);
else {
  nieuw = tekst.slice(0, bi + BEGIN.length) + "\n" + bronnenLijst() + "\n" + tekst.slice(ei);
  if (nieuw !== tekst) { if (CHECK) fouten.push("de bronnenlijst is verouderd: draai node tools/readme.cjs"); else { fs.writeFileSync(README, crlf ? nieuw.replace(/\n/g, "\r\n") : nieuw); console.log("bronnenlijst bijgewerkt in README.md"); } }
}

// ---------- controleren (zonder het gemaakte stuk: daarin staan paden uit bronnen.json) ----------
const lees = bi >= 0 && ei > bi ? nieuw.slice(0, nieuw.indexOf(BEGIN)) + nieuw.slice(nieuw.indexOf(EIND)) : nieuw;
const genoemd = (p) => new RegExp("(^|[^\\w/.-])" + p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\w.-])").test(lees);
for (const f of fs.readdirSync(path.join(ROOT, "src")).filter((f) => f.endsWith(".js")).sort()) if (!genoemd(`src/${f}`)) fouten.push(`src/${f} staat niet in de README`);
for (const e of fs.readdirSync(path.join(ROOT, "tools"), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
  if (e.name.startsWith(".") || e.name === "__pycache__" || e.name === "node_modules") continue;
  if (e.isDirectory() ? !genoemd(`tools/${e.name}/`) && !genoemd(`tools/${e.name}`) : !genoemd(`tools/${e.name}`)) fouten.push(`tools/${e.name}${e.isDirectory() ? "/" : ""} staat niet in de README`);
}
// elk genoemd pad moet bestaan (een pad tussen backticks of in een link, met * of <...> erin telt niet)
const paden = new Set();
for (const m of lees.matchAll(/(?:`|\]\(|\s)((?:src|tools|assets|data|lib|server)\/[^\s`)'"<>*,]*)/g)) { const p = m[1].split(/[?#]/)[0].replace(/[.:;]+$/, ""); if (p && !/[<>*…]/.test(p)) paden.add(p); }
for (const p of [...paden].sort()) if (!fs.existsSync(path.join(ROOT, p))) fouten.push(`${p} wordt genoemd maar bestaat niet`);
// assets zonder bron (dat bewaakt tools/assets.cjs; hier alleen ter info)
{ const b = JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "bronnen.json"), "utf8"));
  const loop = (d, rel) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) { if (e.name !== "_voorbeeld") loop(path.join(d, e.name), r); } else if (!b[r] && !["bronnen.json", "catalogus.json"].includes(r)) waarsch.push(`assets/${r} heeft geen regel in assets/bronnen.json`); } };
  loop(path.join(ROOT, "assets"), ""); }

for (const w of waarsch) console.log("let op: " + w);
if (fouten.length) { console.log(`README niet in orde (${fouten.length}):`); for (const f of fouten) console.log("  - " + f); process.exit(1); }
console.log("README in orde: alle bestanden in src/ en tools/ genoemd, alle genoemde paden bestaan" + (CHECK ? ", bronnenlijst actueel." : "."));
