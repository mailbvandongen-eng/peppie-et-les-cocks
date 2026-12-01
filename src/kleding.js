// Kleding over het lijf (lokaal, 2-12): wat onder een pak zit, verbergen zolang het pak aan is, zoals games dat doen.
// Nog nergens in het spel aangeroepen; alleen door de proef van de waadpakken (tools/waadpak/proef.js).
//
//   const uit = verbergOnder(mens, pak);   // pak = de SkinnedMesh van het kledingstuk (waadpak-<naam>.glb), met userData.rand,
//                                          // al gebonden aan de botten van dit personage (pak.bind(new Skeleton(botten van mens, ...)))
//   ...
//   uit();                                 // pak uit: alles weer zichtbaar
//
// Het pak zegt zelf tot waar het lijf bedekt is (userData.rand: het laagste punt van de bovenrand in rust, uit tools/waadpak/bouw.py).
// Van elk ander stuk van dit personage (huid, shirt, korte broek, sneakers, en hun omlijning) vallen de driehoeken weg waarvan alle
// drie de punten in rust onder die rand liggen (min `marge`) en aan romp of benen hangen (niet aan armen, handen of hoofd).
// Het is een nieuwe index op dezelfde punten: geen extra geheugen voor de punten, en terugzetten = de oude geometrie terug.
// De greepbank- en waakhondmeting (tools/greepbank/lijf.js) leest dezelfde index, dus telt verborgen huid daar ook niet meer mee.
import * as THREE from "../lib/three.module.js";

const NIET = /arm|hand|thumb|f_|index|middle|ring|pinky|palm|head|neck|shoulder|jaw|eye|ear|tongue|teeth/i;   // armen, handen en hoofd blijven altijd

const PI = new THREE.Matrix4(), V = new THREE.Vector3();

export function verbergOnder(mens, pak, { marge = 0.03 } = {}) {
  const rand = pak.userData?.rand;
  if (!(rand > 0)) return () => {};
  const grens = rand - marge, terug = [], nieuw = new Map();   // oude geometrie -> nieuwe (huid en omlijning delen er een)
  mens.object.traverse((o) => {
    if (!o.isSkinnedMesh || o.geometry === pak.geometry) return;
    const g = o.geometry;
    if (nieuw.has(g)) { o.geometry = nieuw.get(g); terug.push([o, g]); return; }
    const P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
    if (!P || !SI || !SW) return;
    // De punten van het lijf staan in hun eigen ruimte (gltfpack verkleint ze: KHR_mesh_quantization, de schaal zit in de botten). Via het bot
    // waar een punt het meest aan hangt, gaat het naar de ruimte van het pak in rust: daar is de rand gemeten. In rust geeft elk bot hetzelfde.
    const naarPak = o.skeleton.bones.map((b, j) => { const k = pak.skeleton.bones.indexOf(b); if (k < 0 || NIET.test(b.name)) return null;
      return new THREE.Matrix4().copy(pak.bindMatrixInverse).multiply(PI.copy(pak.skeleton.boneInverses[k]).invert()).multiply(o.skeleton.boneInverses[j]).multiply(o.bindMatrix); });
    const onder = new Uint8Array(P.count);
    let iets = false;
    for (let i = 0; i < P.count; i++) {
      let bj = 0, bw = -1; for (let j = 0; j < 4; j++) { const w = SW.getComponent(i, j); if (w > bw) { bw = w; bj = SI.getComponent(i, j); } }
      const M = naarPak[bj]; if (!M) continue;
      if (V.fromBufferAttribute(P, i).applyMatrix4(M).y < grens) { onder[i] = 1; iets = true; }
    }
    if (!iets) return;
    const I = g.index, n = I ? I.count : P.count, idx = [];
    for (let t = 0; t + 2 < n; t += 3) { const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, c = I ? I.getX(t + 2) : t + 2; if (!(onder[a] && onder[b] && onder[c])) idx.push(a, b, c); }
    const ng = new THREE.BufferGeometry();
    for (const k in g.attributes) ng.setAttribute(k, g.attributes[k]);
    ng.setIndex(idx); ng.boundingBox = g.boundingBox; ng.boundingSphere = g.boundingSphere;
    nieuw.set(g, ng); o.geometry = ng; terug.push([o, g]);
  });
  return () => { for (const [o, g] of terug) o.geometry = g; for (const ng of nieuw.values()) ng.dispose(); };
}
