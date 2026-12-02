// De verte (de overkant en de heuvels van het Lotdal): de echte hoogtes (IGN RGE ALTI) en de echte luchtfoto (IGN BD ORTHO),
// licentie ouverte Etalab 2.0, opgehaald met tools/overkant/haal.py. Een gebied van 6 bij 6 km rond het huis; het middenstuk
// (waar het speelterrein ligt, ± 540 m) blijft open, en aan de rand loopt de echte grond zacht over in het speelterrein.
import * as THREE from "three";
import { glad } from "./wiskunde.js";

export async function maakVerte({ scene, W }) {
  // (lokaal 1-12, plan-snelheid stap 7) de luchtfoto als KTX2 (assets/overkant.ktx2, van overkant.jpg met tools/ktx2/omzetten.mjs, al omgekeerd
  // opgeslagen omdat een KTX2-textuur niet wordt gekeerd): op de telefoon 2,7 in plaats van 21 MB geheugen, en 130 kB minder te downloaden
  const [d, foto] = await Promise.all([fetch(`data/overkant.json?v=${window.VERSIE ?? ""}`).then((r) => r.json()), import("../lib/three-addons.js").then(({ ktx2Loader }) => ktx2Loader().loadAsync(`assets/overkant.ktx2?v=${window.VERSIE ?? ""}`))]);
  foto.colorSpace = THREE.SRGBColorSpace; foto.anisotropy = 4;
  const { half: HALF, stap: S, n: N, h } = d, BIN = 540, RAND = 260;   // BIN: het speelterrein (wereld.js), RAND: de overgang
  const pos = new Float32Array(N * N * 3), uv = new Float32Array(N * N * 2), binnen = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, x = -HALF + i * S, z = -HALF + j * S, rand = Math.max(Math.abs(x), Math.abs(z));   // hoe ver buiten het vierkant
    let y = h[k];
    if (rand < BIN + RAND) { const kx = Math.max(-BIN + 1, Math.min(BIN - 1, x)), kz = Math.max(-BIN + 1, Math.min(BIN - 1, z)), eigen = W.hoogte(kx, kz), f = glad((rand - BIN) / RAND); y = eigen + (y - eigen) * f; }   // zacht overlopen
    if (W.inWater(Math.max(-BIN, Math.min(BIN, x)), Math.max(-BIN, Math.min(BIN, z))) && rand < BIN + RAND) y = Math.min(y, -0.4);   // de rivier loopt door
    pos.set([x, y - 0.15, z], k * 3); uv.set([i / (N - 1), 1 - j / (N - 1)], k * 2); binnen[k] = rand < BIN - S ? 1 : 0;
  }
  const idx = []; for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i, b = a + 1, c = a + N, e = c + 1; if (binnen[a] && binnen[b] && binnen[c] && binnen[e]) continue; idx.push(a, c, b, b, c, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: foto, roughness: 1, metalness: 0 })); m.receiveShadow = false; m.renderOrder = -1;
  scene.add(m); return m;
}
