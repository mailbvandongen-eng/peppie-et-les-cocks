// GLTF_NM=<node_modules met @gltf-transform en meshoptimizer> node tools/mensen/bewegingen.mjs <UAL1.glb> <UAL2.glb> <oud bewegingen.glb> <uit.glb>
//
// Vult assets/mensen/bewegingen.glb aan met bewegingen uit de Universal Animation Library 1 en 2 van Quaternius (CC0).
// - <UAL1.glb>, <UAL2.glb>: de volledige bibliotheken, versie ZONDER root motion (niet de *_RM.glb), map "Unreal-Godot".
//   De gratis Standard-zip op quaternius.itch.io heeft maar 43 bewegingen per deel (geen Fish_*, Turn180, ClimbUp_2m ...);
//   de volledige (120 + 134) zit in de betaalde Pro/Source-versie ($9,99 / $14,99, ook CC0), die openbaar op GitHub staat:
//   github.com/tilakpatell/tilakverse-assets (commit 85064399), quaternius/universal-animation-library[-2]/Unreal-Godot/.
//   Nagemeten 1-12: de 2 x 43 bewegingen die ook in de officiële Standard-zip (juni 2026) zitten, zijn in die kopie getal voor
//   getal gelijk, dus het is dezelfde versie.
// - <oud bewegingen.glb>: het bestaande bestand (32 bewegingen, van een oudere versie van de bibliotheek, al met DEF-namen).
//   Die blijven precies zoals ze zijn, ook hun ongebruikte verschuif- en schaalsporen; er komen alleen bewegingen bij.
//
// Omzetten naar het skelet van het spel: de bibliotheek gebruikt sinds versie 2.0 (januari 2026) Unreal-namen (pelvis, spine_01,
// upperarm_l ...), het spel de oude Rigify-namen (DEF-hips, DEF-spine.001, DEF-upper_arm.L ...). De rusthouding is dezelfde
// (zelfde plek, draaiing en assen per bot; het script stopt als dat niet zo is), dus omzetten is alleen hernoemen. De
// eindbotjes (*_leaf_*) vallen weg: die bestaan in het spel niet.
// Wat erin gaat (zoals src/mensen.js het laadt): per bot alleen de draaiing (quaternion), plus de plek van DEF-hips, en de
// draaiing van "root" (zoals in de oude bewegingen). Daarna: dubbele sleutels weg (resample), gelijke reeksen één keer, draaiingen
// als 16-bit getallen en meshopt (zie stap 3 waarom zonder filters).
//
// Op de plek: zoals Walk_Loop staan alle bewegingen op de plek; verplaatsen en draaien doet het spel zelf. Hoeveel (uit de _RM-versie):
//   Turn90_L/R 90° links-/rechtsom in 2,0 s; Turn180_L/R 180° in 1,67 s (de heup draait op de plek NIET mee: de voeten stappen,
//   het spel draait het personage); ClimbUp_2m 2,0 m omhoog en 1,7 m naar voren in 1,3 s; Climb_Up_Loop 1,1 m omhoog per lus
//   (1,27 s); Swim_Fwd_Loop 2,9 m per lus (1,33 s; langzamer afspelen); StepUp 0,5 m omhoog en 2,2 m naar voren in 0,67 s;
//   LiftAir_Fall 1,76 m omlaag in 0,93 s. De rest staat stil.
import { createRequire } from "node:module"; import path from "node:path";
const req = createRequire(path.join(process.env.GLTF_NM ?? path.resolve("node_modules"), "x.js"));
const { NodeIO, Document } = req("@gltf-transform/core"); const { ALL_EXTENSIONS, EXTMeshoptCompression } = req("@gltf-transform/extensions");
const { resample, dedup } = req("@gltf-transform/functions"); const { PropertyType } = req("@gltf-transform/core");
const { MeshoptEncoder, MeshoptDecoder } = req("meshoptimizer");
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });

// ---------- welke bewegingen erbij komen (naam exact zoals in de bibliotheek) en waarvoor (tools/basis/onderzoek-*.md) ----------
export const NIEUW = {
  UAL1: [
    "Sitting_Enter", "Sitting_Exit",            // picknicktafel: gaan zitten en opstaan
    "Turn90_L", "Turn90_R",                     // picknicktafel: kwartslag indraaien (eventueel)
    "Swim_Idle_Loop", "Swim_Fwd_Loop",          // in het water gevallen: watertrappen en zwemmen
    "Climb_Up_Loop", "Climb_Exit",              // het trapje van de steiger op
    "Idle_Tired_Loop",                          // uithijgen na het zwemmen
    "PickUp_Kneeling",                          // halibut: fles pakken op één knie
  ],
  UAL2: [
    "Fish_Cast", "Fish_Cast_Idle_Loop", "Fish_OH_Idle_Loop", "Fish_Reel", "Fish_Reel_Failed",   // hengel: inwerpen, wachten, drillen
    "Farm_ScatteringSeeds",                     // voeren met het schepje (onderhands)
    "Farm_Watering",                            // halibut gieten
    "Turn180_L", "Turn180_R",                   // plassen: omdraaien en teruglopen
    "ClimbUp_2m",                               // uit het water op de steigerrand klimmen
    "Surprise", "LiftAir_Fall", "LiftAir_Fall_Air_Loop",   // uitglijden: molenwieken en vallen
    "StepUp",                                   // picknicktafel: been optillen (misschien)
  ],
};
// Niet in de bibliotheek: schrijlings zitten (geen enkele beweging met een been over een bank; zie onderzoek-picknicktafel-zitten.md).

// ---------- botnamen: bibliotheek (Unreal) -> spel (Rigify DEF), zoals MAP in tools/ubc/bouw.py, zonder de leaf-botjes ----------
const MAP = { root: "root", pelvis: "DEF-hips", spine_01: "DEF-spine.001", spine_02: "DEF-spine.002", spine_03: "DEF-spine.003", neck_01: "DEF-neck", Head: "DEF-head" };
for (const k of ["l", "r"]) {
  const K = k.toUpperCase();
  Object.assign(MAP, { [`clavicle_${k}`]: `DEF-shoulder.${K}`, [`upperarm_${k}`]: `DEF-upper_arm.${K}`, [`lowerarm_${k}`]: `DEF-forearm.${K}`, [`hand_${k}`]: `DEF-hand.${K}`,
    [`thigh_${k}`]: `DEF-thigh.${K}`, [`calf_${k}`]: `DEF-shin.${K}`, [`foot_${k}`]: `DEF-foot.${K}`, [`ball_${k}`]: `DEF-toe.${K}` });
  for (const v of ["index", "middle", "pinky", "ring"]) for (const i of [1, 2, 3]) MAP[`${v}_0${i}_${k}`] = `DEF-f_${v}.0${i}.${K}`;
  for (const i of [1, 2, 3]) MAP[`thumb_0${i}_${k}`] = `DEF-thumb.0${i}.${K}`;
}
export { MAP };

if (process.argv[1]?.replace(/\\/g, "/").endsWith("tools/mensen/bewegingen.mjs")) {   // als script gestart (niet bij een import van NIEUW)
  const [UAL1, UAL2, OUD, UIT] = process.argv.slice(2);
  if (!UIT) { console.error("gebruik: node tools/mensen/bewegingen.mjs <UAL1.glb> <UAL2.glb> <oud bewegingen.glb> <uit.glb>"); process.exit(1); }
  const doel = await io.read(OUD); const dr = doel.getRoot();
  const doelNode = Object.fromEntries(dr.listNodes().map((n) => [n.getName(), n]));
  // opnieuw draaien op het al aangevulde bestand mag: de bewegingen uit NIEUW gaan er eerst uit (met hun eigen reeksen)
  const alleNieuw = new Set([...NIEUW.UAL1, ...NIEUW.UAL2]);
  for (const a of dr.listAnimations()) if (alleNieuw.has(a.getName())) {
    const acc = new Set(a.listSamplers().flatMap((s) => [s.getInput(), s.getOutput()])); a.listSamplers().forEach((s) => s.dispose()); a.listChannels().forEach((c) => c.dispose()); a.dispose();
    for (const x of acc) if (x.listParents().every((p) => p === dr)) x.dispose();
  }
  const al = new Set(dr.listAnimations().map((a) => a.getName()));
  console.log(`oud: ${al.size} bewegingen`);

  // 1. de nieuwe bewegingen in een los document (lege knopen met de DEF-namen), daar resample, daarna overzetten
  const los = new Document(); const lr = los.getRoot(); const buf = los.createBuffer();
  const losNode = {}; for (const d of Object.values(MAP)) losNode[d] = los.createNode(d);
  for (const [bib, pad] of [["UAL1", UAL1], ["UAL2", UAL2]]) {
    const bron = await io.read(pad); const anims = Object.fromEntries(bron.getRoot().listAnimations().map((a) => [a.getName(), a]));
    // rusthouding gelijk? (anders is hernoemen niet genoeg)
    for (const n of bron.getRoot().listNodes()) {
      const d = MAP[n.getName()]; if (!d || d === "root") continue; const o = doelNode[d];
      const dq = Math.abs(n.getRotation().reduce((s, v, i) => s + v * o.getRotation()[i], 0)), dt = Math.hypot(...n.getTranslation().map((v, i) => v - o.getTranslation()[i]));
      if (dq < 0.99999 || dt > 2e-4) throw new Error(`${bib}: rusthouding van ${n.getName()} wijkt af van ${d} (dot ${dq}, ${dt} m)`);
    }
    for (const naam of NIEUW[bib]) {
      const a = anims[naam]; if (!a) throw new Error(`${bib}: geen beweging ${naam}`);
      if (al.has(naam)) throw new Error(`${naam} zit al in het oude bestand`);
      const na = los.createAnimation(naam); let n = 0;
      for (const c of a.listChannels()) {
        const d = MAP[c.getTargetNode().getName()], p = c.getTargetPath();
        if (!d || !(p === "rotation" || (p === "translation" && d === "DEF-hips"))) continue;
        const s = c.getSampler();
        const inp = los.createAccessor().setType("SCALAR").setArray(new Float32Array(s.getInput().getArray())).setBuffer(buf);
        const out = los.createAccessor().setType(p === "rotation" ? "VEC4" : "VEC3").setArray(new Float32Array(s.getOutput().getArray())).setBuffer(buf);
        const ns = los.createAnimationSampler().setInput(inp).setOutput(out).setInterpolation(s.getInterpolation());
        na.addSampler(ns).addChannel(los.createAnimationChannel().setTargetNode(losNode[d]).setTargetPath(p).setSampler(ns)); n++;
      }
      console.log(`${bib} ${naam}: ${n} sporen, ${a.listChannels()[0].getSampler().getInput().getMax([])[0].toFixed(3)} s`);
    }
  }
  // dubbele sleutels weg, en gelijke reeksen (vaak de tijden [0, eind] van een stilstaand bot) maar één keer opslaan
  await los.transform(resample({ tolerance: 1e-4 }), dedup({ propertyTypes: [PropertyType.ACCESSOR] }));

  // 2. overzetten naar het oude document (zelfde knopen, op naam)
  const dbuf = dr.listBuffers()[0], kopie = new Map();
  // draaiingen als 16-bit genormaliseerde getallen (zoals de oude: SHORT, normalized), tijden en heupplek als float
  const q16 = (f) => Int16Array.from(f, (v) => Math.max(-32767, Math.min(32767, Math.round(v * 32767))));
  const neem = (x) => {
    if (!kopie.has(x)) kopie.set(x, x.getType() === "VEC4" ? doel.createAccessor().setType("VEC4").setArray(q16(x.getArray())).setNormalized(true).setBuffer(dbuf)
      : doel.createAccessor().setType(x.getType()).setArray(new Float32Array(x.getArray())).setBuffer(dbuf));
    return kopie.get(x);
  };
  for (const a of lr.listAnimations()) {
    const na = doel.createAnimation(a.getName());
    for (const c of a.listChannels()) {
      const s = c.getSampler();
      const ns = doel.createAnimationSampler().setInput(neem(s.getInput())).setOutput(neem(s.getOutput())).setInterpolation(s.getInterpolation());
      na.addSampler(ns).addChannel(doel.createAnimationChannel().setTargetNode(doelNode[c.getTargetNode().getName()]).setTargetPath(c.getTargetPath()).setSampler(ns));
    }
  }
  // 3. meshopt zonder filters (method QUANTIZE): de opgeslagen getallen gaan dan verliesvrij door de compressie, zodat de oude
  //    bewegingen bit voor bit blijven. Met filters (FILTER, zoals "gltf-transform meshopt" standaard) worden de oude draaiingen
  //    opnieuw gefilterd en verschuiven ze een paar duizendsten of klappen ze om naar -q (zelfde draaiing, andere getallen).
  doel.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: process.env.FILTER ? EXTMeshoptCompression.EncoderMethod.FILTER : EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(UIT, doel);
  console.log(`klaar: ${dr.listAnimations().length} bewegingen -> ${UIT}`);
}
