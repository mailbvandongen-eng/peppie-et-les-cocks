// node tools/ktx2/bouw-addons.mjs — bouwt lib/three-addons.js opnieuw uit three@0.187.0 (dezelfde versie als lib/three.module.js) en zet de
// Basis-transcoder in lib/basis/. Nodig: npm (haalt three@0.187.0 en esbuild in de kladmap).
//
// Wat er in de bundel zit: GLTFLoader, HDRLoader, SkeletonUtils (zoals altijd) en nu ook KTX2Loader. Elke GLTFLoader op elke pagina
// (spel, testbank, greepbank, model.html, de bekijkpagina's) kan daardoor KTX2-texturen (KHR_texture_basisu) lezen zonder dat die pagina iets
// hoeft te doen: er is één gedeelde KTX2Loader, die pas wordt gemaakt als een glTF echt KTX2 bevat. Zijn ondersteuning (welke gecomprimeerde
// formaten de videokaart kent) leest hij uit een klein WebGL2-proefcanvas: dezelfde browser en dezelfde chip als de renderer, dus dezelfde
// uitkomst als detectSupport(renderer). Een pagina die zelf setKTX2Loader(...) aanroept, houdt zijn eigen loader.
// De transcoder (lib/basis/basis_transcoder.js + .wasm) wordt gevonden naast deze bundel, waar de pagina ook staat.
import path from "node:path"; import fs from "node:fs"; import os from "node:os"; import { execSync } from "node:child_process";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "../..");
const KLAD = process.env.KTX2_KLAD ?? path.join(os.tmpdir(), "claude/e8776558374a48e5/29bd7a28-667b-4b8c-b091-ff0391000952/scratchpad/ktx2");
const THREE = path.join(KLAD, "three/package"), BOUW = path.join(KLAD, "bouw");
if (!fs.existsSync(THREE)) { fs.mkdirSync(path.join(KLAD, "three"), { recursive: true }); execSync("npm pack three@0.187.0 --silent && tar xzf three-0.187.0.tgz", { cwd: path.join(KLAD, "three"), stdio: "inherit" }); }
if (!fs.existsSync(path.join(BOUW, "node_modules/esbuild"))) { fs.mkdirSync(BOUW, { recursive: true }); execSync("npm init -y && npm i esbuild@0.25.0", { cwd: BOUW, stdio: "inherit" }); }
const J = (p) => path.join(THREE, "examples/jsm", p).replace(/\\/g, "/");

const ingang = `
import { GLTFLoader } from "${J("loaders/GLTFLoader.js")}";
import { KTX2Loader } from "${J("loaders/KTX2Loader.js")}";
export { HDRLoader } from "${J("loaders/HDRLoader.js")}";
export * as SkeletonUtils from "${J("utils/SkeletonUtils.js")}";
export { GLTFLoader, KTX2Loader };

// --- KTX2 voor elke GLTFLoader (peppie-et-les-cocks, plan-snelheid stap 7) ---
let gedeeld = null;
/** De gedeelde KTX2Loader (één per pagina). Met een renderer: ondersteuning uit die renderer; anders uit een WebGL2-proefcanvas. */
export function ktx2Loader(renderer) {
  if (gedeeld) return gedeeld;
  const k = new KTX2Loader().setTranscoderPath(new URL("./basis/", import.meta.url).href).setWorkerLimit(2);
  if (renderer) k.detectSupport(renderer);
  else {
    const gl = document.createElement("canvas").getContext("webgl2");
    k.detectSupport({ extensions: { has: (n) => !!gl?.getExtension(n), get: (n) => gl?.getExtension(n) } });
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return gedeeld = k;
}
const BASISU = /"KHR_texture_basisu"/;
const parse = GLTFLoader.prototype.parse;
GLTFLoader.prototype.parse = function (data, pad, ok, fout) {
  if (!this.ktx2Loader) {
    // alleen als dit bestand echt KTX2 gebruikt: de JSON-kop van een .glb (of de tekst van een .gltf) noemt KHR_texture_basisu
    let kop = "";
    try {
      if (typeof data === "string") kop = data;
      else if (data instanceof ArrayBuffer) { const d = new DataView(data), glb = data.byteLength > 20 && d.getUint32(0, true) === 0x46546c67;
        kop = new TextDecoder().decode(new Uint8Array(data, glb ? 20 : 0, glb ? Math.min(data.byteLength - 20, d.getUint32(12, true)) : data.byteLength)); }
      else kop = JSON.stringify(data?.extensionsUsed ?? "");
    } catch {}
    if (BASISU.test(kop)) this.ktx2Loader = ktx2Loader();
  }
  return parse.call(this, data, pad, ok, fout);
};
`;
fs.writeFileSync(path.join(BOUW, "ingang.js"), ingang);
execSync(`"${path.join(BOUW, "node_modules/.bin/esbuild")}" ingang.js --bundle --format=esm --minify --external:three --outfile=uit.js --log-level=warning`, { cwd: BOUW, stdio: "inherit" });
const kop = "// three.js r187 addons (MIT): GLTFLoader, HDRLoader, SkeletonUtils, KTX2Loader (+ één gedeelde KTX2Loader voor elke GLTFLoader), gebundeld met esbuild door tools/ktx2/bouw-addons.mjs\n";
fs.writeFileSync(path.join(ROOT, "lib/three-addons.js"), kop + fs.readFileSync(path.join(BOUW, "uit.js"), "utf8"));
fs.mkdirSync(path.join(ROOT, "lib/basis"), { recursive: true });
for (const f of ["basis_transcoder.js", "basis_transcoder.wasm"]) fs.copyFileSync(J("libs/basis/" + f), path.join(ROOT, "lib/basis", f));
console.log("lib/three-addons.js", fs.statSync(path.join(ROOT, "lib/three-addons.js")).size, "bytes; lib/basis/ bijgewerkt");
