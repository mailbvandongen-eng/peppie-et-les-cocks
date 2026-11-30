// node tools/ktx2/lijst.mjs [map-of-bestand ...] — welke texturen zitten er in de .glb's, hoe groot, en hoeveel GPU-geheugen kosten ze?
// Per textuur: formaat (jpeg/png/webp/ktx2), maat, soort gebruik (kleur/normal/ruwheid/...), en een schatting van het geheugen op de telefoon:
//   ongecomprimeerd RGBA8 met mipmaps = b × h × 4 × 1,33; KTX2 ETC1S op iPhone (ETC1/ETC2) = 0,5 B/px (1 B/px met alfa), UASTC (ASTC 4×4) = 1 B/px.
// Gebruikt gltf-transform; zet GLTF_TRANSFORM op de map met node_modules als die niet naast dit script staat.
import path from "node:path"; import fs from "node:fs"; import { createRequire } from "node:module";
const NM = process.env.GLTF_TRANSFORM ?? path.resolve(process.env.LOCALAPPDATA ?? "", "Temp/claude/e8776558374a48e5/29bd7a28-667b-4b8c-b091-ff0391000952/scratchpad/blik/node_modules");
const req = createRequire(path.join(NM, "x.js"));
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS } = req("@gltf-transform/extensions"), { MeshoptDecoder } = req("meshoptimizer");
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });

export function glbs(doelen) {
  const uit = [];
  const loop = (p) => { const s = fs.statSync(p); if (s.isDirectory()) for (const f of fs.readdirSync(p)) loop(path.join(p, f)); else if (p.endsWith(".glb")) uit.push(p); };
  for (const d of doelen) loop(d);
  return uit;
}
/** Maat van een plaatje uit de kop (png/jpeg/webp/ktx2). */
export function maat(buf, mime) {
  const u = buf;
  if (mime === "image/png") return [u.readUInt32BE(16), u.readUInt32BE(20)];
  if (mime === "image/ktx2") return [u.readUInt32LE(20), u.readUInt32LE(24)];
  if (mime === "image/webp") { const t = u.toString("ascii", 12, 16);
    if (t === "VP8X") return [1 + u.readUIntLE(24, 3), 1 + u.readUIntLE(27, 3)];
    if (t === "VP8L") { const b = u.readUInt32LE(21); return [1 + (b & 0x3fff), 1 + ((b >> 14) & 0x3fff)]; }
    return [u.readUInt16LE(26) & 0x3fff, u.readUInt16LE(28) & 0x3fff]; }
  if (mime === "image/jpeg") { let i = 2; while (i < u.length) { if (u[i] !== 0xff) { i++; continue; } const m = u[i + 1], l = u.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [u.readUInt16BE(i + 7), u.readUInt16BE(i + 5)]; i += 2 + l; } }
  return [0, 0];
}
const SLOTS = { baseColorTexture: "kleur", emissiveTexture: "kleur", normalTexture: "normal", metallicRoughnessTexture: "ruwheid", occlusionTexture: "ruwheid" };
/** Rol van elke textuur in een document: kleur (sRGB) of data (lineair: normal/ruwheid/ao/...). */
export function rollen(doc) {
  const rol = new Map();
  for (const t of doc.getRoot().listTextures()) {
    const r = new Set();
    for (const p of doc.getGraph().listParentEdges(t)) { if (p.getParent() === doc.getRoot()) continue; const n = p.getName(); r.add(SLOTS[n] ?? (/color|diffuse|sheenColor|specularColor/i.test(n) ? "kleur" : /normal/i.test(n) ? "normal" : "ruwheid")); }
    rol.set(t, r);
  }
  return rol;
}
export async function lees(f) { return io.read(f); }
export { io };

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("lijst.mjs")) {
  const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "../..");
  const doelen = process.argv.slice(2).length ? process.argv.slice(2) : [path.join(ROOT, "assets")];
  const rij = []; let tot = { bestand: 0, gpu: 0, ktx: 0 };
  for (const f of glbs(doelen)) {
    const doc = await io.read(f), rol = rollen(doc); let gpu = 0, ktx = 0, n = 0; const soorten = new Set(), maten = [];
    for (const t of doc.getRoot().listTextures()) {
      const img = t.getImage(); if (!img) continue; const mime = t.getMimeType(), [w, h] = maat(Buffer.from(img), mime); n++;
      soorten.add(mime.replace("image/", "")); maten.push(`${w}${[...rol.get(t)].map((x) => x[0]).join("")}`);
      gpu += w * h * 4 * 1.33; ktx += w * h * (rol.get(t).has("kleur") && !rol.get(t).has("normal") ? 0.5 : 1) * 1.33;
    }
    const s = fs.statSync(f).size; tot.bestand += s; tot.gpu += gpu; tot.ktx += ktx;
    if (n) rij.push([path.relative(ROOT, f), s, n, gpu, ktx, [...soorten].join("/"), maten.join(" ")]);
  }
  rij.sort((a, b) => b[3] - a[3]);
  const MB = (x) => (x / 1048576).toFixed(1);
  for (const r of rij) console.log(`${MB(r[3]).padStart(6)} MB gpu → ${MB(r[4]).padStart(5)} | ${MB(r[1]).padStart(5)} MB bestand | ${String(r[2]).padStart(2)} tex ${r[5].padEnd(9)} | ${r[0]}  [${r[6]}]`);
  console.log(`totaal: ${rij.length} glb's met texturen, bestand ${MB(tot.bestand)} MB (alle glb's), gpu ongecomprimeerd ${MB(tot.gpu)} MB, KTX2 telefoon ± ${MB(tot.ktx)} MB`);
}
