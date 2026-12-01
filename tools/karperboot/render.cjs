// node tools/karperboot/render.cjs <model.glb> <uitmap> [--maat 1200x700] [--iphone] [--naast paul]
// Rendert de karperboot vanuit vaste standpunten die bij de referentiefoto's van Lot Experience passen (ref/lot-experience/),
// plus een close-up van de motor en de tent. Eén headless Chrome, lage prioriteit (R22); bestanden komen van schijf (geen server nodig).
// --iphone: verbergt de pc-formaten (S3TC/BPTC), dan pakt three de KTX2-texturen uit zoals een iPhone (ETC/ASTC).
// --naast <personage>: zet assets/mensen/<naam>.glb op het achterdek als maatstok.
const path = require("path"), fs = require("fs"), os = require("os");
const PW = process.env.PW_CORE ?? path.join(os.tmpdir(), "claude/e8776558374a48e5/29bd7a28-667b-4b8c-b091-ff0391000952/scratchpad/blik/node_modules/playwright-core");
const { chromium } = require(PW), rustig = require("../greepbank/rustig.cjs");
const ROOT = path.resolve(__dirname, "../.."), BASIS = "http://k.test";
const arg = process.argv.slice(2), opt = (k, d) => { const i = arg.indexOf(k); return i < 0 ? d : arg.splice(i, 2)[1]; }, vlag = (k) => { const i = arg.indexOf(k); if (i < 0) return false; arg.splice(i, 1); return true; };
const iphone = vlag("--iphone"), [W, H] = opt("--maat", "1200x700").split("x").map(Number), naast = opt("--naast", ""), [MODEL, UIT] = arg;
// standpunten: [naam, camera (x,y,z), doel (x,y,z), beeldhoek]   (spel-assen: +z = boeg, y = omhoog, y = 0 = kiel, waterlijn 0,20)
const STANDEN = JSON.parse(opt("--standen", "null")) ?? [
  ["drone-schuin", [-4.2, 7.2, -7.8], [0, 0.6, -0.3], 40],     // ref 1: van achteren-links, hoog
  ["achter", [-3.4, 3.2, -6.9], [0, 0.9, 0.2], 45],           // ref 2: lager, achter
  ["zijkant", [7.5, 1.3, -3.2], [0, 1.0, 0.1], 40],           // ref 3: zij-achter, laag
  ["profiel", [9.5, 1.2, 0.3], [0, 0.95, 0.0], 40],           // ref 4: profiel (trailerfoto)
  ["boven", [0, 13, 0.0001], [0, 0, 0], 32],                  // drone recht van boven
  ["motor", [-1.3, 1.5, -4.4], [0, 0.55, -3.0], 40],          // close-up motor en plateaus
  ["tent", [-0.9, 2.0, -2.4], [0, 1.2, 1.0], 55],             // close-up in de tent
];
const pagina = `<!doctype html><html><body style="margin:0;background:#9cc6e6"><script type="importmap">{"imports":{"three":"${BASIS}/lib/three.module.js"}}</script>
<script type="module">
import * as THREE from "three"; import { GLTFLoader, KTX2Loader } from "${BASIS}/lib/three-addons.js"; import { MeshoptDecoder } from "${BASIS}/lib/meshopt_decoder.mjs";
const q = new URLSearchParams(location.search);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; document.body.append(r.domElement);
const s = new THREE.Scene(); s.add(new THREE.HemisphereLight("#dcefff", "#4f5a3e", 1.3)); const z = new THREE.DirectionalLight("#fff", 2.6); z.position.set(-6, 12, -4); z.castShadow = true;
z.shadow.mapSize.set(2048, 2048); Object.assign(z.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); s.add(z);
const t = await new THREE.TextureLoader().loadAsync("${BASIS}/assets/lucht.jpg"); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
s.environment = new THREE.PMREMGenerator(r).fromEquirectangular(t).texture; s.environmentIntensity = 0.7; s.background = new THREE.Color("#9cc6e6");
const k2 = new KTX2Loader().setTranscoderPath("${BASIS}/lib/basis/").detectSupport(r);
const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(k2);
const g = await L.loadAsync("/__f/model.glb"); s.add(g.scene);
g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material?.name === "onzichtbaar") o.visible = false; } });
// water (donkergroen, half doorzichtig) op de waterlijn
const wl = g.scene.getObjectByName("waterlijn"); const wy = wl ? wl.position.y : 0.2;
const w = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: "#2f4a33", roughness: 0.15, metalness: 0.0, transparent: true, opacity: 0.82 }));
w.rotation.x = -Math.PI / 2; w.position.y = wy; w.receiveShadow = true; if (q.get("water") !== "0") s.add(w);
if (q.get("naast")) { const p = await L.loadAsync("/__f/mens.glb"); p.scene.position.set(0.6, 0.40, -1.6); p.scene.rotation.y = Math.PI * 0.9; s.add(p.scene); }
const c = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 200);
window.zet = (pos, doel, fov) => { c.fov = fov; c.position.set(...pos); c.lookAt(...doel); c.updateProjectionMatrix(); r.render(s, c); return true; };
window.KLAAR = JSON.stringify({ water: wy });
</script></body></html>`;

(async () => {
  fs.mkdirSync(UIT, { recursive: true }); let server;
  const br = await rustig.lanceer({ launch: async (o) => { server = await chromium.launchServer(o); const x = await chromium.connect(server.wsEndpoint()); x.process = () => server.process(); return x; } },
    { executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--mute-audio"] });
  try {
    const p = await br.newPage({ viewport: { width: W, height: H } });
    if (iphone) await p.addInitScript(() => { const G = WebGL2RenderingContext.prototype, ge = G.getExtension, gs = G.getSupportedExtensions, V = /s3tc|bptc|rgtc/i;
      G.getExtension = function (n) { return V.test(n) ? null : ge.call(this, n); }; G.getSupportedExtensions = function () { return gs.call(this).filter((n) => !V.test(n)); }; });
    p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("console:", m.text().slice(0, 200)); });
    await p.route(BASIS + "/**", (r) => {
      const u = new URL(r.request().url()).pathname;
      if (u === "/__kijk.html") return r.fulfill({ body: pagina, contentType: "text/html" });
      if (u === "/__f/model.glb") return r.fulfill({ body: fs.readFileSync(MODEL), contentType: "model/gltf-binary" });
      if (u === "/__f/mens.glb") return r.fulfill({ body: fs.readFileSync(path.join(ROOT, "assets/mensen", naast + ".glb")), contentType: "model/gltf-binary" });
      const f = path.join(ROOT, decodeURIComponent(u)); const T = { ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".jpg": "image/jpeg" };
      r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 });
    });
    await p.goto(`${BASIS}/__kijk.html?naast=${naast}&water=${process.env.WATER ?? 1}`); await p.waitForFunction(() => window.KLAAR, null, { timeout: 300000 });
    for (const [naam, pos, doel, fov] of STANDEN) {
      await p.evaluate(([a, b, f]) => window.zet(a, b, f), [pos, doel, fov]); await p.evaluate(() => new Promise((k) => requestAnimationFrame(() => requestAnimationFrame(k))));
      const f = path.join(UIT, naam + ".png"); await p.screenshot({ path: f }); console.log(f);
    }
  } finally { await br.close().catch(() => {}); await server?.close().catch(() => {}); }
})();
