// De groene boot (PLAN, Bob 28-11: "een groene boot met missies, zoals lijnen uitvaren"). De polyester roeiboot met
// elektromotor aan de linker steiger. Opdracht: lijnen uitvaren. Naast de parasol boven de steiger staan twee meervalhengels; jij
// vaart met de boot het aas uit naar de plek van de MADCAT-boei (model van Paul) en laat het daar zakken (Uitleggen). Elke
// lijn loopt dan van de hengeltop naar de boei. Terug aan de steiger stap je uit; pakt er een meerval, dan gaat de
// beetmelder en ren je naar die hengel om aan te slaan (dril vanaf de kant).
import * as THREE from "three";
import { V, tussen, afstandXZ } from "./wiskunde.js";
import { Aasgedrag } from "./meerval.js";
import { maakLijn, spanLijn, LIJN, maakMelder } from "./hengel.js";   // de lijn en de beetmelder van elke visplek (opruimen 2-12)
import { zetOpStoel } from "./zitten.js";


export async function maakGroeneBoot({ scene, dom, W, geluid, vb, maakHengel, laad }) {
  const boot = dom.boot, SL = dom.steigers.find((s) => s.naam === "links"), D = dom.groep, lok = (x, y, z) => D.localToWorld(V(x, y, z));
  scene.attach(boot); const rust = { p: boot.position.clone(), yaw: boot.rotation.y };
  const naarWater = lok(0, 0, 1).sub(lok(0, 0, 0)).setY(0).normalize(), opzij = V(-naarWater.z, 0, naarWater.x);
  // twee meervalhengels bijna rechtop in Sand Spikes (hetzelfde model als bij de middelste steiger, src/grashengels.js), boven op het gras naast de parasol
  // (Bob 3-12: "de hengels staan naast de linker steiger tussen de struiken, niet handig; zet ze rechtop naast de parasol"). Eerst (Bob 1-12) lagen ze
  // op steunen op de wal bij de grote boom aan de westkant, en daarvoor midden op de steiger.
  const spikeG = await laad("hengels/sand-spike.glb"), KANTEL = 0.2, DIEP = 0.25;
  const hengels = [-0.75, -0.15].map((lx) => {
    const voet = lok(SL.x + lx, 0, SL.z0 - 3.0); voet.y = W.vloer(voet.x, voet.z);
    const as = naarWater.clone().multiplyScalar(Math.sin(KANTEL)).add(V(0, Math.cos(KANTEL), 0)).normalize();
    const terug = naarWater.clone().multiplyScalar(-Math.cos(KANTEL)).add(V(0, Math.sin(KANTEL), 0)).normalize(), zij = as.clone().cross(terug);
    const steun = spikeG.scene.clone(true); steun.traverse((m) => { if (!m.isMesh) return; if ([m.material].flat().some((x) => x?.name === "onzichtbaar")) m.visible = false; else m.castShadow = true; });
    steun.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(zij, as, terug)); steun.position.copy(voet).addScaledVector(as, -DIEP); scene.add(steun); steun.updateMatrixWorld(true);
    const kolf = steun.getObjectByName("rust-achter").getWorldPosition(V()), richting = steun.getObjectByName("rust-voor").getWorldPosition(V()).sub(kolf).normalize();
    const h = maakHengel(); h.g.visible = true;
    // de melder laat pas na 14 s los (elders 8 s): de hengels staan op de wal en je moet er eerst met de boot of over de steiger naartoe; de bellen rinkelen mee
    // weg = je hebt hem in je handen; plek = { kolf, richting }: hij ligt ergens anders, waar je hem neerlegde (Bob 3-12, src/losehengels.js)
    return { voet, steun, kolf, richting, h, lijn: maakLijn(scene), melder: maakMelder(geluid, { los: 14, bel: true }), uit: false, punt: null, aas: new Aasgedrag(), weg: false, plek: null };
  });
  // de boei: een diepe plek 35 tot 55 m van de steiger
  const boeiG = await laad("spullen/madcat-boei.glb"), boei = boeiG.scene; boei.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(boei);
  const boeiMixer = new THREE.AnimationMixer(boei), clip = boeiG.animations.find((a) => a.name === "dobberen"); if (clip) boeiMixer.clipAction(clip).play();
  let boeiPlek = null; for (let d = 45; d >= 25 && !boeiPlek; d -= 4) for (const zij of [6, -6, 12, -12, 0]) { const q = SL.voetWereld ?? lok(SL.x, 0, SL.z0); const p = q.clone().addScaledVector(naarWater, d).addScaledVector(opzij, zij); if (W.inWater(p.x, p.z) && (W.diepte(p.x, p.z) ?? 0) > 4) { boeiPlek = p.setY(0); break; } }
  boeiPlek ??= lok(SL.x, 0, SL.z0).addScaledVector(naarWater, 30).setY(0); boei.position.copy(boeiPlek);
  // (lokaal 2-12, wachtrij nr. 7) Black Cat Big Bells op elke meervalhengel: de klem om de hengel 40 cm onder de top, de bellen hangen eronder.
  // De klem volgt de buiging van de hengel (zelfde formule als buig() in hengel.js); bij een beet slingeren de bellen en rinkelt geluid/hengelbel.mp3.
  { const vorm = (await laad("hengels/bigbells.glb")).scene, k0 = vorm.getObjectByName("klem").position.clone();
    for (const h of hengels) { const b = vorm.clone(true); b.position.copy(k0).negate();
      b.traverse((o) => { if (!o.isMesh) return; if ([o.material].flat().some((m) => m?.name === "onzichtbaar")) o.visible = false; else { o.castShadow = true; o.frustumCulled = false; } });
      h.bel = new THREE.Group(); h.bel.add(b); h.h.g.add(h.bel); h.bellen = ["bel-1", "bel-2"].map((n) => b.getObjectByName(n)); } }
  function zetBel(h, t) { const L = h.h.lengte, ST = 1.05 * L / 3.3, z = L - 0.4, s = (z - ST) / (L - ST), k = h.h.bocht;
    h.bel.position.set(0, -k * L * s * s, z); h.bel.rotation.x = Math.atan(2 * k * L * s / (L - ST));
    // de bellen hangen aan hun splitring recht naar beneden, hoe schuin de hengel ook staat; bij een beet slingeren ze
    h.bel.updateMatrixWorld(true); const neer = V(0, -1, 0).applyQuaternion(h.bellen[0].parent.getWorldQuaternion(new THREE.Quaternion()).invert());
    h.bellen.forEach((o, i) => { o.quaternion.setFromUnitVectors(V(0, -1, 0), neer); if (h.melder.aan) o.rotateZ(Math.sin(t * 17 + i * 2.1) * 0.5); }); }
  const B ={ aan: false, v: 0, yaw: rust.yaw, t: 0, motor: 0 };
  const bijBoei = () => boot.position.distanceTo(V(boeiPlek.x, boot.position.y, boeiPlek.z)) < 4;
  /** Waar jij zit (in de assen van de boot): op de achterbank bij de motor, met zetOpStoel (src/zitten.js) zoals op elke stoel: de onderkant van je billen
   *  óp de bank. Eén keer per keer instappen gemeten; daarna gaat de boot onder je mee. (opruimen 2-12; eerst de heup op een vaste 36 cm boven een punt
   *  30 cm vóór de bank: je zweefde 17 cm boven de vloer, vóór de bank.) */
  const zitPlek = (w) => { boot.updateMatrixWorld(true); const bank = boot.getObjectByName("achterbank"), K = new THREE.Object3D();
    bank.getWorldPosition(K.position); K.position.y = boot.position.y; K.quaternion.copy(boot.quaternion); K.updateMatrixWorld(true);
    w.m.zet("zitten", 1, 0, true); w.m.mixer.update(0.01);   /* direct in de zithouding: de billen worden hierna gemeten (net als src/steigertalk.js) */ zetOpStoel(w, { g: boot, kader: K, soort: "groeneboot-achterbank", bereik: new THREE.Box3(V(-0.3, -0.2, -0.2), V(0.3, 5, 0.2)) }, B.yaw);
    return boot.worldToLocal(w.g.position.clone()); };
  const bijSteiger = () => boot.position.distanceTo(V(rust.p.x, boot.position.y, rust.p.z)) < 3.5;
  return {
    boot, hengels,
    get aan() { return B.aan; },
    /** Sta je bij de boot (aan de linker steiger)? */
    bij: (p) => !B.aan && afstandXZ(boot.position, p) < 2.6,
    /** (voor de test) */ __zetYaw(y) { B.yaw = y; },
    stapIn(w) { B.aan = true; B.v = 0; B.yaw = boot.rotation.y; B.zit = null; w.g.visible = true; w.m.zet("zitten", 1, 0); w.zit = true; geluid.speel("plons-meerval", { gain: 0.1, rate: 2 }); },
    stapUit(w) { B.aan = false; B.v = 0; w.zit = false; geluid.zet("motor", 0); boot.position.copy(rust.p); boot.rotation.y = rust.yaw;   // de boot ligt weer vast
      return lok(SL.x - 0.6, 0, SL.z0 + 0.6); },
    /** Wat kan er nu: { A, B } (teksten) */
    knoppen() { if (!B.aan) return {}; const vrij = hengels.find((h) => !h.uit && !h.weg && !h.plek); return { A: bijBoei() && vrij ? "Uitleggen" : null, B: bijSteiger() ? "Uitstappen" : null }; },
    leg() { const h = hengels.find((x) => !x.uit && !x.weg && !x.plek); if (!h || !bijBoei()) return; h.uit = true; h.punt = boeiPlek.clone().addScaledVector(opzij, tussen(-1.5, 1.5)); h.lijn.visible = true; geluid.speel("plons-meerval", { gain: 0.35, rate: 1.3 }); },
    /** De hengel waar een meerval aan hangt en waar jij naast staat (binnen 3 m). */
    beetBij(p) { return hengels.find((h) => h.melder.aan && h.voet.distanceTo(V(p.x, h.voet.y, p.z)) < 3) ?? null; },
    dril(h) { const v = h.melder.stop(); h.uit = false; h.lijn.visible = false; return { vis: { soort: v?.soort ?? "Meerval", lengte: v?.lengte ?? tussen(1.2, 2.2) }, doel: h.punt.clone(), steiger: h.voet.clone().addScaledVector(naarWater, -0.4) }; },
    get beet() { return hengels.some((h) => h.melder.aan); },
    /** dt; w = de speler; stuur = { x, y } (alleen als je vaart) */
    stap(dt, w, stuur) {
      B.t += dt; boeiMixer.update(dt);
      boei.position.y = Math.sin(B.t * 1.3) * 0.02;
      if (B.aan) {
        const gas = stuur.y, draai = stuur.x;
        B.v += (gas * 2.4 - B.v) * Math.min(1, dt * 0.9); B.yaw -= draai * 0.9 * dt * Math.min(1, 0.3 + Math.abs(B.v) / 2);
        const f = V(Math.sin(B.yaw), 0, Math.cos(B.yaw)), n = boot.position.clone().addScaledVector(f, B.v * dt);
        { const raak = W.botsBoot?.(n.x, n.z, 0.75, boot); if (raak) { n.x = raak.x; n.z = raak.z; if (-(f.x * raak.nx + f.z * raak.nz) * Math.sign(B.v || 1) > 0) { if (raak.los) raak.los.duw.set(-raak.nx, 0, -raak.nz).multiplyScalar(Math.min(0.6, Math.abs(B.v) * 0.4)); B.v *= -0.45; } } }   // tegen een andere boot: afketsen (lokaal 30-11)
        const raak = W.botsBoot(n.x, n.z, 0, null, { o: boot, yaw: B.yaw }); if (raak) { n.x = raak.x; n.z = raak.z; if (-(Math.sin(B.yaw) * raak.nx + Math.cos(B.yaw) * raak.nz) > 0) B.v *= -0.3; }   // tegen een andere boot: langs schuiven en terugveren, zoals de bellyboat
        if (W.inWater(n.x, n.z) && (W.diepte(n.x, n.z) ?? 0) > 0.35 && (W.rompVrij(boot, n.x, n.z, B.yaw, 0.3) || !W.rompVrij(boot, boot.position.x, boot.position.z, B.yaw, 0.3))) { boot.position.x = n.x; boot.position.z = n.z; } else B.v *= -0.2;   // de hele romp: niet door de steiger of de kant (Bob 30-11)
        boot.position.y = 0.02 + Math.sin(B.t * 1.6) * 0.02; boot.rotation.set(Math.sin(B.t * 1.1) * 0.015, B.yaw, Math.sin(B.t * 1.4) * 0.02 - draai * 0.03 * Math.abs(B.v));
        // jij zit achterin bij de motor
        boot.updateMatrixWorld(true); w.m.mixer.update(dt); w.g.rotation.y = B.yaw; w.g.position.copy(boot.localToWorld((B.zit ??= zitPlek(w)).clone()));
        geluid.zet("motor", 0.12 + Math.abs(gas) * 0.18, 1.6 + Math.abs(B.v) * 0.4);   // het zoemen van een elektromotor (de motoropname hoog afgespeeld)
        if (Math.abs(B.v) > 0.4 && Math.random() < dt * 3) geluid.speel("kabbelen", { gain: 0.05 });
      }
      // de lijnen: van de hengeltop naar de boei; het aas ligt op de bodem; pakt er een meerval, dan gaat de beetmelder
      for (const h of hengels) {
        if (h.weg) { h.h.g.visible = false; continue; }   // in je handen (src/losehengels.js)
        h.h.g.visible = true; if (h.plek) { if (!h.plek.steun) { h.h.buig(0.02); h.h.leg(h.plek.kolf, h.plek.richting); } zetBel(h, B.t); continue; }   // ligt waar je hem neerlegde; in een Ragot-steun doet src/losehengels.js de hengel
        h.h.buig(h.melder.aan ? 0.32 + Math.sin(B.t * 11) * 0.08 : h.uit ? 0.08 : 0.02); const top = h.h.leg(h.kolf, h.richting); zetBel(h, B.t);
        if (!h.uit) continue;
        spanLijn(h.lijn, top, h.punt, h.melder.aan ? LIJN.beet : LIJN.rust, LIJN.diep);
        const bodem = W.diepte(h.punt.x, h.punt.z) || 5, res = h.aas.stap(dt, vb.lijst, { x: h.punt.x, z: h.punt.z }, bodem - 0.3, bodem);
        if (res.pakt && !h.melder.aan && res.pakt.soort === "Meerval") h.melder.start(res.pakt);
        h.melder.stap(dt);
      }
    },
    /** De camera tijdens het varen: achter de boot, iets hoog. */
    camera(camera, dt) { const f = V(Math.sin(B.yaw), 0, Math.cos(B.yaw)), k = boot.position.clone().addScaledVector(f, -5.5).add(V(0, 2.4, 0)); camera.position.lerp(k, Math.min(1, dt * 2.5)); camera.lookAt(boot.position.clone().addScaledVector(f, 3).add(V(0, 0.4, 0))); },
    /** (voor de test) */
    testBeet() { const h = hengels.find((x) => x.uit) ?? hengels[0]; h.uit = true; h.punt ??= boeiPlek.clone(); h.lijn.visible = true; h.melder.start({ soort: "Meerval", lengte: 1.9 }); },
    boeiPlek,
  };
}
