// node tools/ktx2/omzetten.mjs <bestand.glb, map of los plaatje.jpg/.png> ... [--uit <map>] [--proef] [--bewaar <map>] [--opnieuw]
// Zet de texturen in .glb's om naar KTX2 (Basis Universal), zodat ze op de videokaart gecomprimeerd blijven (plan-snelheid stap 7).
//   kleur (baseColor, emissive, sheen...)  → ETC1S, sRGB          (telefoon: ETC1 0,5 B/px; met alfa ETC2 1 B/px; pc: BC7/DXT)
//   normal maps                             → UASTC + RDO + zstd, lineair, mipmaps genormaliseerd (telefoon: ASTC 4×4, 1 B/px)
//   ruwheid/metaal/occlusie (ORM)           → ETC1S, lineair
// Altijd mipmaps (lanczos4). Maten die geen macht van twee zijn, gaan naar de eerstvolgende grotere macht van twee (blokken van 4 en oude telefoons; sinds 13-12 naar boven, nooit kleiner).
// Alfa alleen als het materiaal alfa gebruikt (BLEND/MASK) én de textuur echt doorzichtige pixels heeft; anders RGB (de helft van het geheugen).
// Een .glb die al KTX2 is, wordt overgeslagen (tenzij --opnieuw). Geometrie blijft zoals hij was (meshopt opnieuw ingepakt, verliesloos).
// --uit <map>: schrijf daarheen in plaats van over het origineel. --bewaar <map>: kopie van het origineel daar (aanbevolen; zo kan het terug).
// --proef: drukt per textuur ook PSNR af (ktx --compare-psnr). Encoders: één tegelijk, 2 threads (KTX2_THREADS), lage prioriteit.
// Nodig: KTX-Software 4.4 (ktx.exe; zet KTX op het pad ernaar) en gltf-transform + sharp (GLTF_TRANSFORM = map met node_modules).
import path from "node:path"; import fs from "node:fs"; import os from "node:os"; import { execFileSync } from "node:child_process"; import { createRequire } from "node:module";
const KLAD = path.join(os.tmpdir(), "claude/e8776558374a48e5/29bd7a28-667b-4b8c-b091-ff0391000952/scratchpad");
const NM = process.env.GLTF_TRANSFORM ?? path.join(KLAD, "blik/node_modules");
const KTX = process.env.KTX ?? path.join(KLAD, "ktx2/ktxsw/bin/ktx.exe");
const THREADS = String(process.env.KTX2_THREADS ?? 2);
const req = createRequire(path.join(NM, "x.js"));
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS, KHRTextureBasisu, EXTTextureWebP } = req("@gltf-transform/extensions"), { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer");
const sharp = req("sharp"); sharp.concurrency(1);
try { os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

// Instellingen per soort (gekozen na de proef op vakantieboot, esdoorn, dave, wilg; zie tools/basis/plan-snelheid.md stap 7)
export const INSTELLING = {
  kleur: ["--encode", "basis-lz", "--clevel", "4", "--qlevel", "128"],
  ruwheid: ["--encode", "basis-lz", "--clevel", "4", "--qlevel", "128"],
  normal: ["--encode", "basis-lz", "--clevel", "4", "--qlevel", "128", "--normalize"],
};
// Komt een kleurtextuur onder MIN_PSNR (dB, niveau 0, t.o.v. het origineel), dan nog eens met --qlevel 255 (scherper, groter bestand).
// Niet bij normal maps en ruwheid: daar is PSNR geen goede maat (het licht verandert nauwelijks) en kost het veel bytes (esdoorn: +140 kB voor +2 dB).
const MIN_PSNR = +(process.env.KTX2_MIN_PSNR ?? 30);
// Niet omzetten: de code leest of tekent deze texturen zelf op een canvas (dat kan niet met een gecomprimeerde textuur).
export const OVERSLAAN = { "dieren/kip.glb": "src/kippen.js kleurt de veren per kip via een canvas (verenMat)" };
for (const k of Object.keys(INSTELLING)) if (process.env["KTX2_" + k.toUpperCase()]) INSTELLING[k] = process.env["KTX2_" + k.toUpperCase()].split(" ");   // om te proberen
const SCHAAL = { kleur: +(process.env.KTX2_SCHAAL_KLEUR ?? 1), normal: +(process.env.KTX2_SCHAAL_NORMAL ?? 1), ruwheid: +(process.env.KTX2_SCHAAL_RUWHEID ?? 1) };
const SLOT = (n) => /normal/i.test(n) ? "normal" : /basecolor|emissive|diffuse|sheencolor|specularcolor/i.test(n) ? "kleur" : "ruwheid";

const arg = process.argv.slice(2), opt = (k) => { const i = arg.indexOf(k); return i < 0 ? null : arg.splice(i, 2)[1]; }, vlag = (k) => { const i = arg.indexOf(k); if (i < 0) return false; arg.splice(i, 1); return true; };
const UIT = opt("--uit"), BEWAAR = opt("--bewaar"), PROEF = vlag("--proef"), OPNIEUW = vlag("--opnieuw");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "../..");
// losse .jpg/.png alleen als ze zelf genoemd worden (niet uit een map)
const doelen = []; const loop = (p, zelf) => { const s = fs.statSync(p); if (s.isDirectory()) for (const f of fs.readdirSync(p)) loop(path.join(p, f), false); else if (p.endsWith(".glb") || (zelf && /\.(jpe?g|png)$/i.test(p))) doelen.push(p); };
for (const a of arg) loop(path.resolve(a), true);
fs.mkdirSync(path.join(KLAD, "ktx2"), { recursive: true }); const TMP = fs.mkdtempSync(path.join(KLAD, "ktx2/tmp-"));   // de werkmap bestaat niet overal (Linux, lokaal 2-12)
const pot = (x) => 2 ** Math.ceil(Math.log2(x) - 1e-9);   // (13-12) naar boven: nooit minder scherp dan het origineel (Bob: geen resolutie inleveren)

/** Eén plaatje naar KTX2: macht van twee, mipmaps, de instelling van zijn soort; onder MIN_PSNR nog eens met qlevel 255. */
async function encodeer(bron, meta, soort, alfa, i, keer = false, niveaus = 0) {
  // niveaus > 0: maat houden (moet dan een veelvoud van 4 zijn) en maar zoveel mipmap-niveaus dat het kleinste nog een veelvoud van 4 is
  const W = niveaus ? meta.width : Math.max(4, pot(meta.width * SCHAAL[soort])), H = niveaus ? meta.height : Math.max(4, pot(meta.height * SCHAAL[soort])), png = path.join(TMP, `${i}.png`), ktx = path.join(TMP, `${i}.ktx2`);
  let s = sharp(bron); if (W !== meta.width || H !== meta.height) s = s.resize(W, H, { fit: "fill", kernel: "lanczos3" });
  s = alfa ? s.ensureAlpha() : s.removeAlpha(); if (keer) s = s.flip();
  await s.toColourspace("srgb").png({ compressionLevel: 1 }).toFile(png);
  const fmt = soort === "kleur" ? (alfa ? "R8G8B8A8_SRGB" : "R8G8B8_SRGB") : "R8G8B8_UNORM";
  const a = ["create", "--format", fmt, "--assign-tf", soort === "kleur" ? "srgb" : "linear", "--assign-primaries", soort === "kleur" ? "bt709" : "none",
    "--generate-mipmap", ...(niveaus ? ["--levels", String(niveaus)] : []), "--mipmap-filter", "lanczos4", "--threads", THREADS, ...INSTELLING[soort], "--compare-psnr", png, ktx];
  const doe = () => +(execFileSync(KTX, a, { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }).match(/Level 0:\s+PSNR: ([\d.]+)/)?.[1] ?? 99);
  let psnr = doe(), hoger = false;
  if (psnr < MIN_PSNR && soort === "kleur" && a.includes("basis-lz")) { a[a.indexOf("--qlevel") + 1] = "255"; psnr = doe(); hoger = true; }
  return { uit: fs.readFileSync(ktx), W, H, psnr, hoger };
}

/** Een los plaatje (.jpg/.png die de code zelf laadt) naar .ktx2 ernaast. Soort uit LOS_SOORT of de naam (…normaal… = normal map). */
export const LOS_SOORT = { "gras.jpg": "ruwheid" };   // src/grond.js gebruikt gras als lichtheid (NoColorSpace)
// Losse plaatjes die hun maat houden (geen macht van twee): aantal mipmap-niveaus. lucht.jpg (3072 × 1536) wordt de achtergrond en daarvan maakt
// three een kubus van hoogte/2 = 768 px per zijde; naar 4096 × 2048 zou die kubus 1024 worden (meer geheugen), naar 2048 × 1024 waziger.
// lucht: maar één niveau. three r187 maakt van een gecomprimeerde equirect-achtergrond een kubus met dezelfde minFilter maar zonder mipmaps
// (generateMipmaps is uit bij KTX2): met mipmaps in de KTX2 werd de lucht zwart. Met één niveau kiest KTX2Loader LinearFilter en klopt het;
// de kubus (768 px per zijde) heeft net zoveel pixels per graad als de foto, dus mipmaps zijn daar niet nodig.
export const LOS_NIVEAUS = { "lucht.jpg": 1 };
async function zetLosOm(f) {
  const n = path.basename(f), soort = LOS_SOORT[n] ?? (/normaal|normal/i.test(n) ? "normal" : "kleur"), bron = fs.readFileSync(f), meta = await sharp(bron).metadata();
  const { uit, W, H, psnr, hoger } = await encodeer(bron, meta, soort, false, "los", true, LOS_NIVEAUS[n] ?? 0);   // omgekeerd: TextureLoader keert (flipY), een KTX2-textuur niet
  const doel = UIT ? path.join(UIT, path.relative(path.join(ROOT, "assets"), f)).replace(/\.\w+$/, ".ktx2") : f.replace(/\.\w+$/, ".ktx2");
  fs.mkdirSync(path.dirname(doel), { recursive: true }); fs.writeFileSync(doel, uit);
  console.log(`${path.relative(ROOT, f)} → ${path.basename(doel)}: ${meta.width}×${meta.height}${W !== meta.width || H !== meta.height ? `→${W}×${H}` : ""} ${soort}, ${(bron.length / 1024).toFixed(0)} → ${(uit.length / 1024).toFixed(0)} kB, GPU telefoon ${(meta.width * meta.height * 5.32 / 1048576).toFixed(1)} → ${(W * H * 0.665 / 1048576).toFixed(1)} MB, PSNR ${psnr.toFixed(1)}${hoger ? " (q255)" : ""}`);
}

async function zetOm(f) {
  const rel = path.relative(path.join(ROOT, "assets"), f).split(path.sep).join("/"); if (OVERSLAAN[rel]) return { f, overgeslagen: "overgeslagen: " + OVERSLAAN[rel] };
  const doc = await io.read(f), root = doc.getRoot(), graph = doc.getGraph();
  const tex = root.listTextures().filter((t) => t.getImage());
  if (!tex.length) return null;
  if (tex.every((t) => t.getMimeType() === "image/ktx2") && !OPNIEUW) return { f, overgeslagen: "al KTX2" };
  const basisu = doc.createExtension(KHRTextureBasisu).setRequired(true);
  const regels = []; let voor = 0, na = 0, gpuVoor = 0, gpuNa = 0;
  for (const [i, t] of tex.entries()) {
    if (t.getMimeType() === "image/ktx2") continue;
    const slots = new Set(), alfaMat = [];
    for (const e of graph.listParentEdges(t)) { const p = e.getParent(); if (p === root) continue; slots.add(SLOT(e.getName())); if (p.getAlphaMode && p.getAlphaMode() !== "OPAQUE") alfaMat.push(p); }
    const soort = slots.has("kleur") ? "kleur" : slots.has("normal") ? "normal" : "ruwheid";   // kleur wint (sRGB); een gedeelde textuur volgt zijn zichtbaarste gebruik
    const bron = Buffer.from(t.getImage()), meta = await sharp(bron).metadata();
    let alfa = false;
    if (soort === "kleur" && meta.hasAlpha && alfaMat.length) { const st = await sharp(bron).stats(); alfa = st.channels[3].min < 250; }
    const { uit, W, H, psnr, hoger } = await encodeer(bron, meta, soort, alfa, i);
    const px = W * H * 1.33, bpp = INSTELLING[soort].includes("uastc") || alfa ? 1 : 0.5;
    voor += bron.length; na += uit.length; gpuVoor += meta.width * meta.height * 4 * 1.33; gpuNa += px * bpp;
    regels.push(`  ${t.getName() || t.getURI() || "#" + i} ${meta.width}×${meta.height}${W !== meta.width || H !== meta.height ? `→${W}×${H}` : ""} ${soort}${alfa ? "+alfa" : ""}: ${(bron.length / 1024).toFixed(0)} → ${(uit.length / 1024).toFixed(0)} kB${PROEF ? ` PSNR ${psnr.toFixed(1)}${hoger ? " (q255)" : ""}` : ""}`);
    t.setImage(new Uint8Array(uit)).setMimeType("image/ktx2"); if (t.getURI()) t.setURI(t.getURI().replace(/\.\w+$/, ".ktx2"));
  }
  if (!root.listTextures().some((t) => t.getMimeType() === "image/webp")) for (const e of root.listExtensionsUsed()) if (e.extensionName === EXTTextureWebP.EXTENSION_NAME) e.dispose();
  void basisu;
  const doel = UIT ? path.join(UIT, path.relative(path.join(ROOT, "assets"), f)) : f;
  if (BEWAAR && !UIT) { const k = path.join(BEWAAR, path.relative(path.join(ROOT, "assets"), f)); fs.mkdirSync(path.dirname(k), { recursive: true }); if (!fs.existsSync(k)) fs.copyFileSync(f, k); }
  const groot = fs.statSync(f).size;
  fs.mkdirSync(path.dirname(doel), { recursive: true }); await io.write(doel, doc);
  return { f: path.relative(ROOT, f), bestand: [groot, fs.statSync(doel).size], tex: [voor, na], gpu: [gpuVoor, gpuNa], regels };
}

const MB = (x) => (x / 1048576).toFixed(2);
let som = { b0: 0, b1: 0, g0: 0, g1: 0 };
for (const f of doelen) {
  try {
    if (/\.(jpe?g|png)$/i.test(f)) { await zetLosOm(f); continue; }
    const r = await zetOm(f); if (!r) continue;
    if (r.overgeslagen) { console.log(`${path.relative(ROOT, f)}: ${r.overgeslagen}`); continue; }
    som.b0 += r.bestand[0]; som.b1 += r.bestand[1]; som.g0 += r.gpu[0]; som.g1 += r.gpu[1];
    console.log(`${r.f}: bestand ${MB(r.bestand[0])} → ${MB(r.bestand[1])} MB, texturen ${MB(r.tex[0])} → ${MB(r.tex[1])} MB, GPU telefoon ${MB(r.gpu[0])} → ${MB(r.gpu[1])} MB`);
    if (PROEF || process.env.KTX2_DETAIL) console.log(r.regels.join("\n"));
  } catch (e) { console.log(`${path.relative(ROOT, f)}: FOUT ${String(e.stderr ?? e.message).slice(0, 300)}`); }
}
console.log(`totaal: bestand ${MB(som.b0)} → ${MB(som.b1)} MB, GPU telefoon ${MB(som.g0)} → ${MB(som.g1)} MB`);
fs.rmSync(TMP, { recursive: true, force: true });
