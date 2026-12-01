// (lokaal 2-12, wachtrij nr. 5, 7, 8; Paul 1-12) De hengels van de middelste steiger staan nu in twee Ultimate Sand Spikes in het gras,
// achter de steiger aan de landkant: één links en één rechts, zodat je er in het midden tussendoor naar de steiger loopt. De steun staat
// schuin naar het water met de punt 25 cm in de grond; de kolf staat in de onderste houder, de hengel rust in de bovenste.
// Op elke hengel: een Mad Cat Smart Alarm MCL vlak boven de bovenste houder (daar rust de hengel) en Black Cat Big Bells 40 cm onder de top.
// Bij een beet (beet(i)) piept de melder (geluid/beetmelder.mp3), brandt het lampje, buigt de top en slingeren en rinkelen de bellen.
// Er is nog geen vis die hier bijt: beet() wordt nog nergens aangeroepen (alleen de test). De lijnen lopen van de toppen naar het water.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tussen = (a, b) => a + Math.random() * (b - a);
const LX = 1.7, LZ = -2.0, KANTEL = 0.52, DIEP = 0.25, MELDER = 0.72;   // m naast het midden, m achter de oever, rad uit het lood, m in de grond, m van de kolf

export async function maakGrasHengels({ scene, dom, W, geluid, maakHengel, laad }) {
  const SM = dom.steigers.find((s) => s.naam === "midden"), lok = (x, z) => dom.wereld(x, 0, z);
  const naarWater = lok(0, 1).sub(lok(0, 0)).setY(0).normalize();
  const [spikeG, melderG, belG] = await Promise.all(["hengels/sand-spike.glb", "hengels/madcat-mcl.glb", "hengels/bigbells.glb"].map(laad));
  const zicht = (o) => o.traverse((m) => { if (!m.isMesh) return; if ([m.material].flat().some((x) => x?.name === "onzichtbaar")) m.visible = false; else m.castShadow = true; });
  const lijnMat = new THREE.LineBasicMaterial({ color: "#d8e8c0", transparent: true, opacity: 0.55 });
  const hengels = [-1, 1].map((k) => {
    // de steun: +y van het model schuin naar het water, de houders (model +z) aan de bovenkant
    const voet = lok(SM.x + k * LX, SM.z0 + LZ); voet.y = W.vloer(voet.x, voet.z);
    const as = naarWater.clone().multiplyScalar(Math.sin(KANTEL)).add(V(0, Math.cos(KANTEL), 0)).normalize();
    const terug = naarWater.clone().multiplyScalar(-Math.cos(KANTEL)).add(V(0, Math.sin(KANTEL), 0)).normalize(), zij = as.clone().cross(terug);
    const steun = spikeG.scene.clone(true); zicht(steun); steun.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(zij, as, terug));
    steun.position.copy(voet).addScaledVector(as, -DIEP); scene.add(steun); steun.updateMatrixWorld(true);
    const kolf = steun.getObjectByName("rust-achter").getWorldPosition(V()), rust = steun.getObjectByName("rust-voor").getWorldPosition(V());
    const h = maakHengel(); h.g.visible = true; const richting = rust.clone().sub(kolf).normalize(), top = h.leg(kolf, richting).clone();
    // de beetmelder op de hengel, het kastje boven op de stok (de hengel rust eronder in de houder)
    const melder = melderG.scene.clone(true); zicht(melder); const led = melder.getObjectByName("led"); let ledMat = null;
    led?.traverse((m) => { if (m.isMesh && m.material?.name === "led") { m.material = ledMat = m.material.clone(); m.material.emissive ??= new THREE.Color(); } });
    { const op = melder.getObjectByName("op-hengel"); melder.updateMatrixWorld(true); const opM = op.matrixWorld.clone().invert();
      const boven = V(0, 1, 0).addScaledVector(richting, -richting.y).normalize(), x = boven.clone().cross(richting);
      const doel = new THREE.Matrix4().makeBasis(x, boven, richting).setPosition(kolf.clone().addScaledVector(richting, MELDER));
      new THREE.Matrix4().multiplyMatrices(doel, opM).decompose(melder.position, melder.quaternion, melder.scale); scene.add(melder); melder.updateMatrixWorld(true); h.g.attach(melder); }
    // de bellen 40 cm onder de top, zoals op de meervalhengels van de groene boot (src/groeneboot.js)
    const b = belG.scene.clone(true); zicht(b); b.traverse((m) => { if (m.isMesh) m.frustumCulled = false; }); b.position.copy(b.getObjectByName("klem").position).negate();
    const bel = new THREE.Group(); bel.add(b); h.g.add(bel); const bellen = ["bel-1", "bel-2"].map((n) => b.getObjectByName(n));
    // de lijn: van de top naar een plek 25-35 m het water in, en daar de bodem in
    // opzij = van het midden naar déze hengel (lokaal 2-12: eerst V(-z, 0, x) * k, en die wees de andere kant op: de lijnen kruisten elkaar)
    const opzij = voet.clone().sub(lok(SM.x, SM.z0 + LZ)).setY(0).normalize();
    let punt = null; for (let d = 30; d >= 12 && !punt; d -= 2) { const p = voet.clone().addScaledVector(naarWater, d).addScaledVector(opzij, 2.5); if (W.inWater(p.x, p.z)) punt = p.setY(0); }
    punt ??= voet.clone().addScaledVector(naarWater, 20).setY(0);
    const lijn = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new Array(16).fill(0).map(() => V())), lijnMat); lijn.frustumCulled = false; scene.add(lijn);
    return { steun, h, melder, ledMat, bel, bellen, lijn, punt, kolf, richting, top, beet: 0, piepT: 0, belT: 0, vuil: true };
  });
  function zetBel(r, t) { const L = r.h.lengte, ST = 1.05 * L / 3.3, z = L - 0.4, s = (z - ST) / (L - ST), k = r.h.bocht;   // zelfde buiging als hengel.buig
    r.bel.position.set(0, -k * L * s * s, z); r.bel.rotation.x = Math.atan(2 * k * L * s / (L - ST)); r.bel.updateMatrixWorld(true);
    const neer = V(0, -1, 0).applyQuaternion(r.bellen[0].parent.getWorldQuaternion(new THREE.Quaternion()).invert());   // de bellen hangen recht naar beneden
    r.bellen.forEach((o, i) => { o.quaternion.setFromUnitVectors(V(0, -1, 0), neer); if (r.beet > 0) o.rotateZ(Math.sin(t * 17 + i * 2.1) * 0.5); }); }
  function zetLijn(r) { const p = r.lijn.geometry.attributes.position, top = r.top;
    // licht doorhangend (30 cm) en schuin het water in, tot 40 cm onder het oppervlak (lokaal 2-12: met 60 cm doorhang en het eind óp het water
    // liep de lijn de laatste meters bijna plat over het water en zag je vanaf de steiger een lusje)
    for (let i = 0; i < 16; i++) { const f = i / 15, q = top.clone().lerp(r.punt, f); q.y = top.y * (1 - f) - 0.4 * f - Math.sin(f * Math.PI) * (r.beet > 0 ? 0.05 : 0.3); p.setXYZ(i, q.x, Math.max(q.y, -0.4), q.z); } p.needsUpdate = true; r.lijn.geometry.computeBoundingSphere(); }
  let t = 0; for (const r of hengels) { zetBel(r, 0); zetLijn(r); }
  return {
    hengels, steunen: hengels.map((r) => r.steun),
    /** Wat in de bundel los moet blijven (de melder om het lampje, de bellen die slingeren). */
    los: hengels.flatMap((r) => [r.melder, r.bel]),
    /** Een beet op hengel i (0 links, 1 rechts) gedurende sec seconden. Nog door niets aangeroepen: er bijt hier nog geen vis. */
    beet(i = 0, sec = 8) { const r = hengels[i]; if (r) { r.beet = sec; r.vuil = true; } },
    stap(dt) { t += dt;
      for (const r of hengels) { if (r.beet <= 0 && !r.vuil) continue; r.vuil = false;
        if (r.beet > 0) { r.beet -= dt; r.piepT -= dt; r.belT -= dt;
          if (r.piepT <= 0) { geluid.speel("beetmelder", { gain: 0.9 }); r.piepT = tussen(0.08, 0.14); }
          if (r.belT <= 0) { geluid.speel("hengelbel", { gain: 0.8, rate: tussen(0.97, 1.03) }); r.belT = tussen(0.7, 1.2); }
          if (r.beet <= 0) r.vuil = true; }   // nog één keer: alles terug in rust
        const aan = r.beet > 0;
        r.h.buig(aan ? 0.28 + Math.sin(t * 11) * 0.07 : 0.02); r.top.copy(r.h.leg(r.kolf, r.richting)); zetBel(r, t); zetLijn(r);
        if (r.ledMat) { r.ledMat.emissive.set(aan ? "#ff2a1a" : "#000000"); r.ledMat.emissiveIntensity = aan ? 4 * (0.6 + 0.4 * Math.sin(t * 25)) : 0; } } },
  };
}
