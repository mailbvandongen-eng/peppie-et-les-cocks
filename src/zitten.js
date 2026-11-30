// Zelf zitten (PLAN §12, sandbox stap 2): ga op een losse stoel zitten (op een steiger of aan de oever), met je eigen drank
// (Wim een Fristi), je hengel uit op een steun naast je, het aas op de bodem, en wachten. Neem een slok wanneer je wilt.
// Pakt er iets, dan gaat de beetmelder en buigt de top: sla aan en je staat op en drilt hem (de dril van vissen vanaf de kant).
// De stoel draait naar het water; je zit waar de stoel staat, dus zet hem eerst waar je wilt (oppakken en neerzetten).
import * as THREE from "three";
import { Aasgedrag } from "./meerval.js";
import { HOUDING, legInHand, elleboogHengel } from "./hengel.js";   // de hengel in de hand (lokaal 1-12, S12/S18)

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tussen = (a, b) => a + Math.random() * (b - a);

/** dom, W, scene, fys (losse spullen), leven, geluid, vb (de vissen), maakHengel (lange hengel met molen), drank { fles, blik } */
export function maakZitten({ dom, W, scene, fys, leven, geluid, vb, maakHengel, drank }) {
  const D = dom.groep, lok = (x, y, z) => D.localToWorld(V(x, y, z));
  const naarWater = lok(0, 0, 1).sub(lok(0, 0, 0)).setY(0).normalize(), yawWater = Math.atan2(naarWater.x, naarWater.z), rechts = V(-naarWater.z, 0, naarWater.x);
  const hengel = maakHengel(); hengel.g.visible = false;
  const zw = new THREE.MeshStandardMaterial({ color: "#1a1b1d", metalness: 0.5, roughness: 0.4 });
  const stok = new THREE.Group(); { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 8), zw); s.position.y = 0.5; stok.add(s);
    const v = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12, Math.PI), zw); v.rotation.z = Math.PI; v.position.y = 1.02; stok.add(v); } stok.visible = false; scene.add(stok);
  const lijn = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new Array(14).fill(0).map(() => V())), new THREE.LineBasicMaterial({ color: "#c9d6c4", transparent: true, opacity: 0.7 })); lijn.frustumCulled = false; lijn.visible = false; scene.add(lijn);
  const aas = new Aasgedrag();
  const Z = { aan: false, w: null, stoel: null, plek: null, stokVoet: null, aasPunt: null, beet: null, beetT: 0, piepT: 0, t: 0, bodem: 5 };

  /** Een plek in het water recht voor p, waar het diep genoeg is (12 tot 24 m ver), of null. */
  function waterVoor(p) { for (let d = 14; d <= 26; d += 2) { const q = p.clone().addScaledVector(naarWater, d); if (W.inWater(q.x, q.z) && (W.diepte(q.x, q.z) ?? 0) > 1.8) return q.setY(0); } return null; }
  const isStoel = (d) => /stoel|adirondack|fauteuil/.test(d.soort);   // fauteuil: de kuipfauteuils bij het zwembad (lokaal 1-12)
  const rechtop = (d) => 1 - 2 * (d.body.quaternion.x ** 2 + d.body.quaternion.z ** 2) > 0.7;   // niet op een omgevallen stoel (lokaal 1-12)

  return {
    get aan() { return Z.aan; },
    get beet() { return !!Z.beet; },
    testBeet() { Z.beet = { soort: "Meerval", lengte: 1.4 }; Z.beetT = 0; },
    /** De stoel waar je op kunt gaan zitten (binnen 1,3 m, met water ervoor), of null. */
    stoelBij(p) { let best = null, bd = 1.3; for (const d of fys.dingen) { if (!isStoel(d) || d === fys.vast || d.nat || !rechtop(d)) continue; const b = d.body.position, l = Math.hypot(b.x - p.x, b.z - p.z); if (l < bd && Math.abs(b.y - p.y) < 0.6 && waterVoor(V(b.x, 0, b.z))) { bd = l; best = d; } } return best; },
    /** Ga zitten op deze stoel: de stoel draait naar het water, de hengel gaat uit op een steun naast je. */
    begin(w, stoel) {
      const b = stoel.body.position, p = V(b.x, b.y, b.z);
      const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yawWater); stoel.body.quaternion.set(q.x, q.y, q.z, q.w); stoel.body.velocity.setZero(); stoel.body.angularVelocity.setZero(); stoel.body.type = 4; stoel.body.sleep();   // 4 = kinematisch: blijft staan
      Object.assign(Z, { aan: true, w, stoel, plek: p, beet: null, t: 0 });
      // zitten: de heup op de zitting (± 45 cm boven de onderkant van de stoel), naar het water
      w.g.visible = true; w.g.position.copy(p); w.g.rotation.set(0, yawWater, 0); hengel.links?.(w.m.naam === "wim"); w.m.zet("zitten", 1, 0, true); w.m.mixer.update(0.01);   /* direct: de heup wordt hierna gemeten (lokaal 30-11) */ w.zit = true; w.houding = "zitten"; w.klets = false;
      w.g.updateMatrixWorld(true); const hp = w.m.heup.getWorldPosition(V());
      // heeft de stoel een knoop 'zit' (de plek van het heupbot, zoals de kuipfauteuil), dan komt de heup daar; anders 54 cm boven de onderkant (lokaal 1-12)
      stoel.g.updateMatrixWorld(true); const zk = stoel.g.getObjectByName("zit"), doel = zk ? p.clone().add(stoel.g.worldToLocal(zk.getWorldPosition(V())).applyQuaternion(q)) : V(p.x, p.y + 0.46 + 0.08, p.z);
      w.g.position.add(doel.sub(hp));
      w.eigen ??= (() => { const d = (w.m.naam === "wim" ? drank.blik : drank.fles).clone(true); d.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(d); return d; })(); w.eigen.visible = true;
      // de steun rechts voor je, de hengel erover naar het water; het aas ligt op de bodem
      Z.stokVoet = p.clone().addScaledVector(rechts, 0.75).addScaledVector(naarWater, 0.55); Z.stokVoet.y = W.vloer(Z.stokVoet.x, Z.stokVoet.z);
      stok.position.copy(Z.stokVoet); stok.rotation.set(0, yawWater, 0); stok.visible = true; hengel.g.visible = true; lijn.visible = true;
      Z.aasPunt = waterVoor(p).addScaledVector(rechts, tussen(-3, 3)); Z.bodem = W.diepte(Z.aasPunt.x, Z.aasPunt.z) || 5;
      geluid.speel("plons-meerval", { gain: 0.2, rate: 1.8 });
    },
    stop() { if (!Z.aan) return; Z.aan = false; const w = Z.w; w.zit = false; w.houding = null; if (w.eigen) w.eigen.visible = false;
      Z.stoel.body.type = 1; Z.stoel.body.wakeUp(); stok.visible = hengel.g.visible = lijn.visible = false; geluid.zet("beetmelder", 0); Z.beet = null;
      // je staat op naast de stoel
      return Z.plek.clone().addScaledVector(rechts, -0.75); },
    slok() { if (Z.w) leven.slok(Z.w); },
    /** Je slaat aan: wat zit er en waar (voor de dril vanaf de kant). */
    dril() { const v = Z.beet; Z.beet = null; return { vis: { soort: v?.soort ?? "Meerval", lengte: v?.lengte ?? tussen(0.9, 1.8) }, doel: Z.aasPunt.clone(), steiger: Z.stokVoet.clone().addScaledVector(naarWater, -0.3) }; },
    /** De camera: schuin achter je, iets hoog, met het water en je hengel in beeld. */
    camera(camera, dt) { const p = Z.plek, k = p.clone().addScaledVector(naarWater, -1.2).addScaledVector(rechts, -2.1).add(V(0, 1.6, 0)), d = p.clone().addScaledVector(naarWater, 4).addScaledVector(rechts, 0.9).add(V(0, 0.5, 0));   /* schuin opzij: je ziet jezelf, je drank en de hengel */
      camera.position.lerp(k, Math.min(1, dt * 2)); camera.lookAt(d); },
    stap(dt) {
      if (!Z.aan) return; Z.t += dt; const w = Z.w;
      w.m.mixer.update(dt);
      // de hengel: kolf op de grond achter de steun, over de V, top naar het water; bij een beet trekt hij krom.
      // (lokaal 1-12, S18) Bij een beet pak je hem zittend op: de reelhouder in je hand boven de knie, de kolf langs de buitenkant van je dij
      // (src/hengel.js HOUDING.zitten, gemeten in de greepbank: nergens door het lijf), de hand via de greep uit de greepbank. Je drank zet je
      // zolang naast de stoel neer (regel R19: wie iets vasthoudt, doet met die hand niets anders); Wim (linkshandig) houdt hem gewoon vast.
      const links = w.m.naam === "wim", vast = !!Z.beet && !!W.houd;
      if (!vast || links) leven.stap(w, dt, null); else if (w.eigen) { leven.los?.(w); /* de drank is uit de hand: hier neergezet, niet door leven.ruimOp weggehaald (lokaal 1-12) */ const d =Z.plek.clone().addScaledVector(rechts, -0.42).addScaledVector(naarWater, 0.12); d.y = W.vloer(d.x, d.z); w.eigen.position.copy(d); w.eigen.rotation.set(0, yawWater, 0); }
      let top;
      if (vast) { top = legInHand(hengel, w.m, yawWater, { ...HOUDING.zitten, bocht: 0.3 + Math.sin(Z.t * 10) * 0.08 }, links); W.houd(w.m, hengel.g, "hengels/hengel.glb", "zitten", { modus: "wereld", trek: false, volg: false, spiegel: links, buig: elleboogHengel(yawWater, links) }); }
      else { const steun = Z.stokVoet.clone().add(V(0, 1.02, 0)), kolf = steun.clone().addScaledVector(naarWater, -1.3); kolf.y = Z.stokVoet.y + 0.04;
        hengel.buig(Z.beet ? 0.3 + Math.sin(Z.t * 10) * 0.08 : 0.05); top = hengel.leg(kolf, steun.clone().sub(kolf).normalize()); }
      const p = lijn.geometry.attributes.position, eind = Z.aasPunt.clone().setY(Z.beet ? -0.02 : 0.0);
      for (let i = 0; i < 14; i++) { const f = i / 13, q = top.clone().lerp(eind, f); q.y -= Math.sin(f * Math.PI) * (Z.beet ? 0.05 : 0.7); p.setXYZ(i, q.x, q.y, q.z); } p.needsUpdate = true;
      // het aas op de bodem: wat er langs komt (meerval, brasem, karper) kan het pakken
      const res = aas.stap(dt, vb.lijst, { x: Z.aasPunt.x, z: Z.aasPunt.z }, Z.bodem - 0.3, Z.bodem);
      if (res.pakt && !Z.beet) { Z.beet = res.pakt; Z.beetT = 0; }
      if (Z.beet) { Z.beetT += dt; Z.piepT -= dt; if (Z.piepT <= 0) { geluid.speel("beetmelder", { gain: 0.9, rate: tussen(0.98, 1.04) }); Z.piepT = Z.beet.soort === "Meerval" ? tussen(0.08, 0.14) : tussen(0.3, 0.6); } if (Z.beetT > 8) Z.beet = null; }
    },
  };
}
