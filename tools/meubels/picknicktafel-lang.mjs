// node tools/meubels/picknicktafel-lang.mjs <bron.glb> <uit.glb>
// De lange picknicktafel van het domein (wachtrij nr. 3, 1-12): de "Wooden Picnic Table - 4096px²" van mark-peters (Sketchfab
// c7d39c0bcee04553894d0de081d3aa9c, CC BY 4.0; ophalen met `node tools/haal.mjs c7d39c0bcee04553894d0de081d3aa9c <bron.glb>`)
// verlengd tot de tafel op Pauls foto (voorbeeld/zwembad.JPEG): 3,4 m lang met doorlopende banken en drie onderstellen
// (links, midden, rechts). Het bronmodel is 1,80 m lang met twee onderstellen.
//
// Maat uit de foto (scripts in de kladmap, 1-12): de tafel staat daar dwars in beeld, 133 px lang; de hoogte van het blad
// (0,76 m, de gewone hoogte van een picknicktafel) is 30 px en de zitting van de voorste bank (0,45 m) 17,7 px boven de grond
// eronder. Beide geven ± 39,4 px per meter, dus 3,4 m (± 0,2 m). De onderstellen staan ± 0,28 m van de uiteinden en in het midden.
//
// Werkwijze: alles naar spel-assen (x = lengte, y omhoog, z = breedte, poten op y = 0), het model in losse stukken (planken,
// poten, dwarsbalken) splitsen; de planken van blad en banken worden in de lengte uitgerekt (de nerf loopt in de lengte, de
// textuur rekt mee), de onderstellen schuiven naar buiten en het rechter onderstel komt nog een keer in het midden.
// Lege knopen (regel: ware grootte, onderkant op y = 0):
//   'zit-1' … 'zit-8': zitplekken, 1-4 op de bank aan de +z-kant (van -x naar +x), 5-8 aan de -z-kant. De knoop zit waar het
//     heupbot (DEF-hips) van wie er zit komt: midden op de bank, 8,4 cm boven de zitting (zoals 'zit' van kuipfauteuil.glb);
//     +Z van de knoop = de kijkrichting (naar de tafel).
//   'blad': het midden van de bovenkant van het tafelblad (drank zet je op deze hoogte).
// Geen botsvorm in het bestand: het spel rekent de tafel als een gedraaide doos van zijn eigen omtrek (W.inTafel, src/main.js),
// en een onzichtbare vorm zou de straal raken waarmee de billen op de bank worden gezet.
// Modules: gltf-transform, meshoptimizer en sharp uit GLTF_MODULES (standaard de map node_modules van de kladmap 'blik').
import { createRequire } from "node:module";
const M = process.env.GLTF_MODULES ?? "node_modules"   /* zet GLTF_MODULES op de map node_modules met @gltf-transform */;
const req = createRequire(M.replace(/\/?$/, "/"));
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const { transformPrimitive, textureCompress, meshopt, prune, dedup } = req("@gltf-transform/functions");
const MO = req("meshoptimizer"), sharp = req("sharp");

const [BRON, UIT] = process.argv.slice(2);
if (!BRON || !UIT) { console.log("gebruik: node tools/meubels/picknicktafel-lang.mjs <bron.glb> <uit.glb>"); process.exit(1); }
const LENGTE = 3.4, IN = 0.28, ZIT_BOVEN = 0.084, PLEKKEN = 4;

await MO.MeshoptEncoder.ready; await MO.MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MO.MeshoptDecoder, "meshopt.encoder": MO.MeshoptEncoder });
const doc = await io.read(BRON), root = doc.getRoot(), scene = root.listScenes()[0];

// 1. alles naar wereldassen bakken, één primitive
const node = root.listNodes().find((n) => n.getMesh()), prim = node.getMesh().listPrimitives()[0];
transformPrimitive(prim, node.getWorldMatrix());
const pos = prim.getAttribute("POSITION"), n = pos.getCount(), e = [0, 0, 0];
let ymin = Infinity; for (let i = 0; i < n; i++) { pos.getElement(i, e); ymin = Math.min(ymin, e[1]); }
for (let i = 0; i < n; i++) { pos.getElement(i, e); e[1] -= ymin; pos.setElement(i, e); }   // poten op y = 0

// 2. losse stukken: punten op dezelfde plek horen bij elkaar (naden in de uv), en punten in één driehoek
const par = Int32Array.from({ length: n }, (_, i) => i), f = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }, una = (a, b) => { a = f(a); b = f(b); if (a !== b) par[b] = a; };
const plek = new Map(); for (let i = 0; i < n; i++) { pos.getElement(i, e); const k = e.map((v) => v.toFixed(4)).join(); if (plek.has(k)) una(plek.get(k), i); else plek.set(k, i); }
const idx = prim.getIndices().getArray(); for (let t = 0; t < idx.length; t += 3) { una(idx[t], idx[t + 1]); una(idx[t], idx[t + 2]); }
const stuk = new Map(); for (let i = 0; i < n; i++) { const r = f(i); pos.getElement(i, e); let s = stuk.get(r); if (!s) stuk.set(r, (s = { min: [...e], max: [...e] })); for (let k = 0; k < 3; k++) { s.min[k] = Math.min(s.min[k], e[k]); s.max[k] = Math.max(s.max[k], e[k]); } }
const lang = (s) => s.max[0] - s.min[0] > 1.0;
let half = 0, frame = 0; for (const s of stuk.values()) if (lang(s)) half = Math.max(half, Math.max(-s.min[0], s.max[0])); else frame = Math.max(frame, Math.abs((s.min[0] + s.max[0]) / 2));
const S = LENGTE / 2 / half, nieuwFrame = LENGTE / 2 - IN, schuif = nieuwFrame - frame;
console.log(`bron: ${(2 * half).toFixed(3)} m lang, onderstel op ±${frame.toFixed(3)}; nieuw ${LENGTE} m (planken × ${S.toFixed(3)}), onderstel op ±${nieuwFrame.toFixed(3)} en 0`);

// 3. rekken en schuiven
const kant = new Int8Array(n);
for (let i = 0; i < n; i++) { const s = stuk.get(f(i)); pos.getElement(i, e); if (lang(s)) e[0] *= S; else { kant[i] = Math.sign(s.min[0] + s.max[0]); e[0] += kant[i] * schuif; } pos.setElement(i, e); }

// 4. het middelste onderstel: de stukken van het rechter onderstel nog een keer, op x = 0
const attrs = prim.listSemantics(), nieuw = [], kaart = new Map();
for (let i = 0; i < n; i++) if (kant[i] > 0) { kaart.set(i, n + nieuw.length); nieuw.push(i); }
for (const sem of attrs) { const a = prim.getAttribute(sem), et = a.getElementSize(), arr = a.getArray(), uit = new arr.constructor((n + nieuw.length) * et); uit.set(arr);
  nieuw.forEach((i, j) => { for (let k = 0; k < et; k++) uit[(n + j) * et + k] = arr[i * et + k]; if (sem === "POSITION") uit[(n + j) * et] -= nieuwFrame; }); a.setArray(uit); }
const extra = []; for (let t = 0; t < idx.length; t += 3) if (kaart.has(idx[t]) && kaart.has(idx[t + 1]) && kaart.has(idx[t + 2])) extra.push(kaart.get(idx[t]), kaart.get(idx[t + 1]), kaart.get(idx[t + 2]));
const idxUit = new Uint32Array(idx.length + extra.length); idxUit.set(idx); idxUit.set(extra, idx.length); prim.getIndices().setArray(idxUit);

// 5. maten meten en de knopen zetten
const P = prim.getAttribute("POSITION"), N = P.getCount(); let top = 0, bank = { y: 0, z0: Infinity, z1: -Infinity };
for (let i = 0; i < N; i++) { P.getElement(i, e); top = Math.max(top, e[1]); }
for (const s of stuk.values()) if (lang(s) && s.max[1] < top - 0.1 && s.min[2] > 0) { bank.y = Math.max(bank.y, s.max[1]); bank.z0 = Math.min(bank.z0, s.min[2]); bank.z1 = Math.max(bank.z1, s.max[2]); }
const bankZ = (bank.z0 + bank.z1) / 2;
console.log(`blad ${top.toFixed(3)} m hoog, bank ${bank.y.toFixed(3)} m hoog en ${(bank.z1 - bank.z0).toFixed(3)} m breed, midden van de bank op ±${bankZ.toFixed(3)} m van de as`);
for (const nd of root.listNodes()) nd.dispose();
const wortel = doc.createNode("picknicktafel"), tafel = doc.createNode("tafel").setMesh(root.listMeshes()[0]);
root.listMeshes()[0].setName("picknicktafel"); wortel.addChild(tafel); scene.addChild(wortel);
const stap = (LENGTE - 2 * 0.3) / (PLEKKEN - 1);
for (let k = 0; k < 2 * PLEKKEN; k++) { const z = k < PLEKKEN ? 1 : -1, x = -LENGTE / 2 + 0.3 + (k % PLEKKEN) * stap;
  const zn = doc.createNode(`zit-${k + 1}`).setTranslation([+x.toFixed(4), +(bank.y + ZIT_BOVEN).toFixed(4), +(z * bankZ).toFixed(4)]);
  if (z > 0) zn.setRotation([0, 1, 0, 0]);   // aan de +z-kant kijk je naar -z (de tafel)
  wortel.addChild(zn); }
wortel.addChild(doc.createNode("blad").setTranslation([0, +top.toFixed(4), 0]));

// 6. licht maken: texturen 1024 webp, meshopt
await doc.transform(dedup(), prune({ keepLeaves: true }), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [1024, 1024] }), meshopt({ encoder: MO.MeshoptEncoder, level: "medium" }));
await io.write(UIT, doc);
console.log("geschreven:", UIT);
