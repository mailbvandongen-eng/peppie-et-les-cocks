// node tools/ktx2/vergelijk.cjs <origineel.glb> <ktx2.glb> <uit.png> [--iphone] [--zoom 0.35] [--doel 0.5,0.7,0.5] [--richting 0.7,0.4,0.8] [--maat 900x520]
// Zet hetzelfde model twee keer naast elkaar (links het origineel, rechts de KTX2-versie), met dezelfde camera en hetzelfde licht als model.html,
// zodat je van dichtbij kunt zien of de compressie iets kapotmaakt. --zoom: kijkafstand als deel van de modelmaat (1 = heel model, 0,2 = dichtbij);
// --doel: punt in de doos van het model (0..1 per as) waar de camera naar kijkt; --richting: waar de camera vandaan kijkt.
// --mat <regex>: kijk naar de meshes met dat materiaal of die textuur (naam); --verberg <regex>: meshes/materialen weglaten (bv. een dak).
// --iphone: verbergt de pc-formaten (S3TC/BPTC), dan wordt KTX2 net als op een iPhone ETC1/ETC2/ASTC. Bestanden mogen overal staan (ook in de kladmap).
// Rustig: lage prioriteit, één headless Chrome. De lokale server (127.0.0.1:8080) levert lib/ en de lucht.
const path = require("path"), fs = require("fs"), os = require("os");
const PW = process.env.PLAYWRIGHT_CORE ?? path.join(os.tmpdir(), "claude/e8776558374a48e5/29bd7a28-667b-4b8c-b091-ff0391000952/scratchpad/blik/node_modules/playwright-core");
const { chromium } = require(PW), rustig = require("../greepbank/rustig.cjs");
const arg = process.argv.slice(2), opt = (k, d) => { const i = arg.indexOf(k); return i < 0 ? d : arg.splice(i, 2)[1]; }, vlag = (k) => { const i = arg.indexOf(k); if (i < 0) return false; arg.splice(i, 1); return true; };
const iphone = vlag("--iphone"), zoom = +opt("--zoom", 1), doel = opt("--doel", "0.5,0.5,0.5"), richting = opt("--richting", "0.72,0.42,0.82"), [W, H] = opt("--maat", "900x520").split("x").map(Number);
const mat = opt("--mat", ""), verberg = opt("--verberg", ""); const [A, B, UIT] = arg; const BASIS = process.env.SPEL ?? "http://127.0.0.1:8080";

const pagina = `<!doctype html><html><body style="margin:0;background:#9cc6e6"><script type="importmap">{"imports":{"three":"${BASIS}/lib/three.module.js"}}</script>
<script type="module">
import * as THREE from "three"; import { GLTFLoader } from "${BASIS}/lib/three-addons.js"; import { MeshoptDecoder } from "${BASIS}/lib/meshopt_decoder.mjs";
const r = new THREE.WebGLRenderer({ antialias: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement); r.setScissorTest(true);
const licht = (s) => { s.add(new THREE.HemisphereLight("#dcefff", "#6f7a4e", 1.4)); const z = new THREE.DirectionalLight("#fff", 2.4); z.position.set(5, 10, 6); s.add(z); };
const t = await new THREE.TextureLoader().loadAsync("${BASIS}/assets/lucht.jpg"); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; const env = new THREE.PMREMGenerator(r).fromEquirectangular(t).texture;
const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), q = new URLSearchParams(location.search);
const [ga, gb] = await Promise.all([L.loadAsync("/__f/a.glb"), L.loadAsync("/__f/b.glb")]);
const sa = new THREE.Scene(), sb = new THREE.Scene(); for (const [s, g] of [[sa, ga], [sb, gb]]) { licht(s); s.environment = env; s.environmentIntensity = 0.6; s.add(g.scene); g.scene.updateMatrixWorld(true); }
if (q.get("verberg")) { const v = new RegExp(q.get("verberg"), "i"); for (const g of [ga, gb]) g.scene.traverse((o) => { if (o.isMesh && (v.test(o.name) || v.test(o.material?.name ?? ""))) o.visible = false; }); }
const b = new THREE.Box3(); if (q.get("mat")) { const v = new RegExp(q.get("mat"), "i"); ga.scene.traverse((o) => { if (o.isMesh && o.visible && [o.material].flat().some((mm) => v.test(mm.name) || Object.values(mm).some((x) => x?.isTexture && v.test(x.name)))) b.expandByObject(o); }); }
if (b.isEmpty()) b.setFromObject(ga.scene); const m = b.getSize(new THREE.Vector3()), d0 = q.get("doel").split(",").map(Number), ri = new THREE.Vector3(...q.get("richting").split(",").map(Number)).normalize();
const mid = new THREE.Vector3(b.min.x + m.x * d0[0], b.min.y + m.y * d0[1], b.min.z + m.z * d0[2]);
const c = new THREE.PerspectiveCamera(40, innerWidth / 2 / innerHeight, 0.01, 500), d = Math.max(m.x, m.y, m.z) * 1.65 * +q.get("zoom");
c.position.copy(mid).addScaledVector(ri, d * 1.2); c.near = d / 100; c.far = d * 20 + 50; c.updateProjectionMatrix(); c.lookAt(mid);
const w = innerWidth / 2, h = innerHeight;
r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.render(sa, c); r.setViewport(w, 0, w, h); r.setScissor(w, 0, w, h); r.render(sb, c);
const tel = (g) => { const s = new Set(); g.scene.traverse((o) => { for (const mm of [o.material].flat()) if (mm) for (const k in mm) if (mm[k]?.isTexture) s.add(mm[k]); }); return [...s].map((x) => x.isCompressedTexture ? "ktx2:" + x.format : "img").join(","); };
window.KLAAR = JSON.stringify({ maat: m.toArray().map((v) => +v.toFixed(2)), a: tel(ga).slice(0, 120), b: tel(gb).slice(0, 120) });
</script></body></html>`;

(async () => {
  let server;
  const br = await rustig.lanceer({ launch: async (o) => { server = await chromium.launchServer(o); const x = await chromium.connect(server.wsEndpoint()); x.process = () => server.process(); return x; } },
    { executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--mute-audio"] });
  try {
    const p = await br.newPage({ viewport: { width: W, height: H } });
    if (iphone) await p.addInitScript(() => { const G = WebGL2RenderingContext.prototype, ge = G.getExtension, gs = G.getSupportedExtensions, V = /s3tc|bptc|rgtc/i;
      G.getExtension = function (n) { return V.test(n) ? null : ge.call(this, n); }; G.getSupportedExtensions = function () { return gs.call(this).filter((n) => !V.test(n)); }; });
    p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("console:", m.text().slice(0, 200)); });
    await p.route(BASIS + "/__f/**", (r) => { const n = new URL(r.request().url()).pathname.endsWith("a.glb") ? A : B; r.fulfill({ body: fs.readFileSync(n), contentType: "model/gltf-binary" }); });
    await p.route(BASIS + "/__kijk.html**", (r) => r.fulfill({ body: pagina, contentType: "text/html" }));
    await p.goto(`${BASIS}/__kijk.html?zoom=${zoom}&doel=${doel}&richting=${richting}&mat=${encodeURIComponent(mat)}&verberg=${encodeURIComponent(verberg)}`); await p.waitForFunction(() => window.KLAAR, null, { timeout: 300000 });
    console.log(await p.evaluate(() => window.KLAAR)); await p.screenshot({ path: UIT });
  } finally { await br.close().catch(() => {}); await server?.close().catch(() => {}); }
})();
