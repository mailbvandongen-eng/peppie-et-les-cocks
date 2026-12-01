// Echte mensen: gemaakt met MakeHuman (CC0), bewegingen uit de Universal Animation Library van Quaternius (CC0).
// Zie tools/mensen/. Elke mens is één SkinnedMesh met één textuur, in een gedetailleerde en een lichte versie.
import * as THREE from "three";
import { GLTFLoader, SkeletonUtils } from "../lib/three-addons.js";
import { MeshoptDecoder } from "../lib/meshopt_decoder.mjs";

const ROLLEN = { paul: ["paul"], dave: ["dave"], bob: ["bob"], wim: ["wim"], jan: ["jan"], nicole: ["nicole"] };   // de vier Cocks (tools/ubc); de oude visser en rooie uit Fatbike Sniper zijn weg
// houding in het spel -> beweging uit de bibliotheek
const CLIP = {
  staan: "Idle_Loop", praten: "Idle_Talking_Loop", bellen: "Idle_TalkingPhone_Loop", armenOver: "Idle_FoldArms_Loop",
  // duwen (winkelwagen) = gewoon lopen; de handen gaan met armsturing naar de duwstang
  lopen: "Walk_Loop", rennen: "Jog_Fwd_Loop", sprinten: "Sprint_Loop", duwen: "Walk_Loop", dragen: "Walk_Loop",
  zitten: "Sitting_Idle_Loop", zittenPraten: "Sitting_Talking_Loop", fietsen: "Driving_Loop", achterop: "Sitting_Idle_Loop",
  schrik: "Hit_Chest", vliegen: "Jump_Loop", klap: "Hit_Knockback", liggen: "Death01", opstaan: "LayToIdle", boos: "Idle_No_Loop",
  hurken: "Crouch_Idle_Loop", richten: "Pistol_Aim_Neutral",
  stomp: "Punch_Cross", jab: "Punch_Jab", klapHoofd: "Hit_Head", vechtklaar: "Punch_Enter", zwaai: "Sword_Attack", zwaaiL: "Sword_Attack_L" /* gespiegeld, voor een linkshandige (lokaal 2-12) */, knuppel: "Sword_Idle", gooien: "OverhandThrow", toverklaar: "Spell_Simple_Idle_Loop", toveren: "Spell_Simple_Shoot",
  // (lokaal, 1-12) nieuw in bewegingen.glb (tools/mensen/bewegingen.mjs); nog nergens gebruikt. Op de plek: het spel draait en verplaatst
  // het personage zelf (omdraaien 90/180°, klimmen +2,0 m omhoog en 1,7 m naar voren, trapje 1,1 m per lus, zwemmen 2,9 m per lus, vallen 1,8 m omlaag).
  inwerpen: "Fish_Cast", hengelWachten: "Fish_Cast_Idle_Loop", hengelBoven: "Fish_OH_Idle_Loop", drillen: "Fish_Reel", visKwijt: "Fish_Reel_Failed",
  strooien: "Farm_ScatteringSeeds", gieten: "Farm_Watering", gaanZitten: "Sitting_Enter", rechtOpstaan: "Sitting_Exit", knielPak: "PickUp_Kneeling",
  draaiL: "Turn90_L", draaiR: "Turn90_R", omdraaienL: "Turn180_L", omdraaienR: "Turn180_R", opstap: "StepUp",
  watertrappen: "Swim_Idle_Loop", zwemmen: "Swim_Fwd_Loop", klimRand: "ClimbUp_2m", trapOp: "Climb_Up_Loop", trapAf: "Climb_Exit", uithijgen: "Idle_Tired_Loop",
  schrikMolen: "Surprise", vallen: "LiftAir_Fall", inDeLucht: "LiftAir_Fall_Air_Loop",
};
const EENMALIG = new Set(["Hit_Chest", "Death01", "LayToIdle", "Hit_Knockback", "Punch_Cross", "Punch_Jab", "Hit_Head", "Punch_Enter", "Sword_Attack", "OverhandThrow", "Spell_Simple_Shoot",
  // (lokaal, 1-12) de nieuwe die één keer spelen (zonder _Loop); Fish_Reel begint en eindigt in dezelfde stand, dus opnieuw zet() voor nog een slag
  "Fish_Cast", "Fish_Reel", "Fish_Reel_Failed", "Farm_ScatteringSeeds", "Farm_Watering", "Sitting_Enter", "Sitting_Exit", "PickUp_Kneeling",
  "Turn90_L", "Turn90_R", "Turn180_L", "Turn180_R", "StepUp", "ClimbUp_2m", "Climb_Exit", "Surprise", "LiftAir_Fall"]);

let modellen = {}, clips = {}, zithoogte = {};
/** Een beweging van buitenaf toevoegen (karate). */
export function registreerClip(naam, clip, eenmalig) { clips[naam] = clip; if (eenmalig) EENMALIG.add(naam); }
/** Een beweging in spiegelbeeld (links ↔ rechts), voor een linkshandige (lokaal 2-12: Wim zwaait de stoelpoot links). Het skelet is symmetrisch
 *  (Rigify): het linkerbot is het spiegelbeeld van het rechter in het vlak x = 0, en een middenbot is zijn eigen spiegelbeeld. Dan is de
 *  gespiegelde draai t.o.v. de ouder: de sporen van L en R gewisseld, en elke draai (x, y, z, w) → (x, −y, −z, w); een plek (x, y, z) → (−x, y, z). */
export function spiegelClip(c, naam) {
  const sporen = c.tracks.map((t) => { const m = t.name.match(/^(.*?)(L|R)(\.\w+)$/), n = m && c.tracks.some((u) => u.name === m[1] + (m[2] === "L" ? "R" : "L") + m[3]) ? m[1] + (m[2] === "L" ? "R" : "L") + m[3] : t.name;
    const v = Float32Array.from(t.values), q = t.name.endsWith(".quaternion"); for (let i = 0; i < v.length; i += q ? 4 : 3) { if (q) { v[i + 1] = -v[i + 1]; v[i + 2] = -v[i + 2]; } else v[i] = -v[i]; }
    return new t.constructor(n, Float32Array.from(t.times), v); });
  return new THREE.AnimationClip(naam, c.duration, sporen); }
const KLEIN = matchMedia("(pointer: coarse)").matches;
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3(),
  v6 = new THREE.Vector3(), v7 = new THREE.Vector3(), v8 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
/** Draai een bot (in de wereld) zo dat richting van -> naar wijst. */
function draaiBot(bot, van, naar) {
  const delta = q1.setFromUnitVectors(van.normalize(), naar.normalize());
  bot.getWorldQuaternion(q2).premultiply(delta);
  const ouder = bot.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  bot.quaternion.copy(ouder.multiply(q2));
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/** Laadt één model (ook van buiten assets/mensen: de dieren van het kooigevecht) en maakt het klaar voor gebruik. */
export async function laadModel(n, pad = null) {
  const g = await loader.loadAsync(pad ?? `assets/mensen/${n}.glb?v=${window.VERSIE ?? ""}`), spiegel = new Map();
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    // de exporter zet het materiaal op mengen; wij knippen uit en schrijven diepte, anders vechten de vlakjes
    Object.assign(m, { transparent: false, depthWrite: true, alphaTest: 0.5, side: THREE.FrontSide, metalness: 0, roughness: 0.85 });
    // (lokaal 2-12) Gespiegelde uv: de rechterschoen is een spiegelkopie van de linker, met hetzelfde materiaal en dezelfde normal map, maar de uv
    // ligt andersom. Zonder tangenten rekende three de normal map op die schoen de verkeerde kant op: één schoen grijs-blauw, de andere wit,
    // afhankelijk van waar de zon stond. Hieronder: deelt een mesh zijn materiaal met een mesh waarvan de uv andersom ligt, dan x omdraaien.
    if (m.normalMap && !o.geometry.attributes.tangent && o.geometry.index && o.geometry.attributes.uv) { const I = o.geometry.index, U = o.geometry.attributes.uv; let s = 0;
      for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); s += Math.sign((U.getX(b) - U.getX(a)) * (U.getY(c) - U.getY(a)) - (U.getX(c) - U.getX(a)) * (U.getY(b) - U.getY(a))); }
      (spiegel.get(m) ?? spiegel.set(m, []).get(m)).push([o, Math.sign(s)]); }
    // op de telefoon de textuur verkleinen (1024 -> 512): scheelt 4x geheugen, op afstand zie je het verschil niet
    // (lokaal 1-12) een KTX2-textuur kan niet op een canvas: daar valt het bovenste mipmap-niveau af (1024 -> 512), dat is hetzelfde
    const t = m.map; if (KLEIN && t?.isCompressedTexture && !t.userData.klein && t.mipmaps.length > 1 && t.image.width > 512) { t.mipmaps.shift(); t.image = { width: t.mipmaps[0].width, height: t.mipmaps[0].height }; t.userData.klein = true; t.needsUpdate = true; }
    if (KLEIN && m.map?.image && !m.map.isCompressedTexture && !m.map.userData.klein) {
      const c = document.createElement("canvas"); c.width = c.height = 512;
      c.getContext("2d").drawImage(m.map.image, 0, 0, 512, 512);
      m.map.image = c; m.map.userData.klein = true; m.map.needsUpdate = true;
    }
    o.frustumCulled = false;
  });
  for (const [m, l] of spiegel) if (l.some(([, k]) => k > 0) && l.some(([, k]) => k < 0)) { const m2 = m.clone(); m2.normalScale.x *= -1; for (const [o, k] of l) if (k < 0) o.material = m2; }   // zie hierboven
  modellen[n] = g.scene;
}
export async function laadMensen(voortgang) {
  const namen = Object.values(ROLLEN).flat();
  let klaar = 0;
  const bew = loader.loadAsync(`assets/mensen/bewegingen.glb?v=${window.VERSIE ?? ""}`).then((g) => {
    for (const c of g.animations) {
      // alleen draaiingen (en de heup op hoogte): de botten van elke mens staan op zijn eigen gewrichten
      c.tracks = c.tracks.filter((t) => t.name.endsWith(".quaternion") || /DEF-hips\.position$/.test(t.name));
      clips[c.name] = c;
    }
    if (clips.Sword_Attack) registreerClip("Sword_Attack_L", spiegelClip(clips.Sword_Attack, "Sword_Attack_L"), true);   // de zwaai voor een linkshandige (zwaaiL, lokaal 2-12)
  });
  await Promise.all([bew, ...namen.map(async (n) => { await laadModel(n); voortgang?.(++klaar / namen.length); })]);
  // hoe hoog zit de heup bij het fietsen (om de berijder op het zadel te zetten)
  for (const n of namen) {
    const m = maakMens(n);
    m.zet("fietsen"); m.mixer.update(0.01); m.object.updateMatrixWorld(true);
    zithoogte[n] = m.heup.getWorldPosition(new THREE.Vector3()).y;
  }
}

// de echte lengtes (Bob 30-11); het model is 1,81 m. Het gewicht zit in de vorm (tools/ubc/mensen.json, bouw.py).
const LENGTE = { paul: 1.80, dave: 1.80, bob: 1.75, wim: 1.90, jan: 1.78, wouter: 1.83 };   // wouter: de schipper van de karperboot (lokaal 1-12)
/** Een nieuwe mens. rol = voetganger | fatbiker | schutter, of een vaste naam. */
export function maakMens(rol = "voetganger") {
  // fatbikers: de meesten in het zwart met een capuchon, zoals op straat
  const zwart = rol === "fatbiker" && Math.random() < 0.75;
  const naam = modellen[rol] ? rol : zwart ? "f_zwart" : ROLLEN[rol][(Math.random() * ROLLEN[rol].length) | 0];
  const object = SkeletonUtils.clone(modellen[naam]);
  let hoog = null, laag = null;
  object.traverse((o) => { if (o.isMesh) { if (o.name.includes("Laag")) laag = o; else hoog = o; } });
  const schaal = LENGTE[rol] ? LENGTE[rol] / 1.81 : ["nicole"].includes(rol) ? 1 : rol === "kind" ? 0.74 : rol === "tiener" ? 0.84 : rol === "schutter" || rol === "karateka" || rol === "heks" ? 1 : 0.94 + Math.random() * 0.12;
  object.scale.setScalar(schaal);
  if (rol === "kind") object.scale.set(schaal * 1.12, schaal * 0.95, schaal * 1.12); // een kind van acht: kleiner en steviger
  const mixer = new THREE.AnimationMixer(object);
  // De mixer schrijft een bot alleen opnieuw als zijn waarde verandert (three.js PropertyMixer). Alles wat het spel ná de beweging aan een bot
  // draait (bukken, leunen, hoofd meedraaien, arm- en vingersturing) bleef daardoor staan als de beweging op dat bot stilstond, en telde dan elk
  // beeld op: Jan boog door tot tussen zijn benen, wie een krat droeg brak zijn rug. Daarom: vóór elke stap van de beweging de botten terug naar
  // de stand die de beweging zelf het laatst gaf. Zo geldt elke bijsturing precies één beeld. (lokaal 30-11)
  { const botten = []; object.traverse((o) => { if (o.isBone) botten.push(o); }); const stand = botten.map(() => new THREE.Quaternion()); let gezet = false, stap = mixer.update.bind(mixer);
    mixer.update = (dt) => { if (gezet) for (let i = 0; i < botten.length; i++) botten[i].quaternion.copy(stand[i]); const r = stap(dt); for (let i = 0; i < botten.length; i++) stand[i].copy(botten[i].quaternion); gezet = true; return r; }; }
  let heup = null;
  const bot = {};
  object.traverse((o) => { if (o.isBone) { bot[o.name] = o; if (/DEF-hips/.test(o.name)) heup = o; } });
  /** De punten van de huid (alle zichtbare huiden) waarvan het zwaarste bot bij dit patroon past: [{ mesh, i }], per huid één keer opgezocht. (lokaal 1-12) */
  const huidLijst = new Map(), huidPunten = (patroon, stap = 1) => { const uit = [];
    object.traverse((mesh) => { if (!mesh.isSkinnedMesh || !mesh.visible) return; const k = mesh.uuid + patroon + stap; let l = huidLijst.get(k);
      if (!l) { const SI = mesh.geometry.attributes.skinIndex, SW = mesh.geometry.attributes.skinWeight, namen = mesh.skeleton.bones.map((b) => b.name); l = [];
        for (let i = 0; i < SI.count; i += stap) { let bj = 0, bw = -1; for (let j = 0; j < 4; j++) { const g = SW.getComponent(i, j); if (g > bw) { bw = g; bj = SI.getComponent(i, j); } } if (patroon.test(namen[bj] ?? "")) l.push(i); } huidLijst.set(k, l); }
      for (const i of l) uit.push({ mesh, i }); });
    return uit; };
  const m = {
    naam, object, mixer, hoog, laag, heup, schaal, huidig: null, actie: null,
    /** Speel een houding; overgang van 0,25 s. snelheid = afspeelsnelheid. */
    /** direct = true: meteen helemaal in deze houding, zonder overgang. Nodig als je vlak daarna de houding opmeet (waar zit de heup?):
     *  met een overgang van een kwart seconde meet je nog bijna de vorige houding, en zakt iemand die gaat zitten daarna door de stoel. (lokaal 30-11) */
    zet(soort, snelheid = 1, vanaf = null, direct = false) {
      const cn = CLIP[soort] ?? soort;
      if (this.huidig === cn && vanaf === null) { if (this.actie) this.actie.timeScale = snelheid; return; }
      const c = clips[cn];
      if (!c) return;
      if (direct) { mixer.stopAllAction(); this.actie = null; }
      const a = mixer.clipAction(c);
      a.reset(); a.setEffectiveWeight(1); a.timeScale = snelheid;   // (Bob 30-11: armen wijd en glijden) altijd met het volle gewicht beginnen: een eerder gezet gewicht van 0 (zeil, src/spullen.js) bleef anders staan, en dan speelde er niets
      if (EENMALIG.has(cn)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      if (vanaf === "eind") a.time = c.duration - 0.01;
      else if (vanaf !== null) a.time = vanaf;
      else if (!EENMALIG.has(cn)) a.time = Math.random() * c.duration;
      a.play();
      if (this.actie && this.actie !== a) this.actie.crossFadeTo(a, vanaf === "eind" ? 0.05 : 0.25, false);
      this.actie = a; this.huidig = cn;
    },
    /** Gedetailleerd dichtbij (of in de kijker), licht ver weg. */
    detail(fijn, schaduw) {
      if (hoog) { hoog.visible = fijn; hoog.castShadow = fijn && schaduw; }
      if (laag) { laag.visible = !fijn; laag.castShadow = false; }
    },
    zithoogte: () => zithoogte[naam] ?? 0.55,
    /** Het laagste punt van billen en dijen (wereld), gemeten op de huid in de houding van nu: daarmee zet je iemand óp een zitting, hoe groot hij ook is
     *  (lokaal 1-12; eerst zat de heup op een vaste hoogte boven de bank en zakte Wim, die groter is, 6,7 cm in de bank). Na mixer.update aanroepen. */
    zitvlak() { object.updateMatrixWorld(true); const v = new THREE.Vector3(); let best = null;
      object.traverse((mesh) => { if (!mesh.isSkinnedMesh || !mesh.visible) return; const u = mesh.userData;
        u.zitPunten ??= (() => { const SI = mesh.geometry.attributes.skinIndex, SW = mesh.geometry.attributes.skinWeight, namen = mesh.skeleton.bones.map((b) => b.name), l = [];
          for (let i = 0; i < SI.count; i++) { let bj = 0, bw = -1; for (let j = 0; j < 4; j++) { const g = SW.getComponent(i, j); if (g > bw) { bw = g; bj = SI.getComponent(i, j); } } if (/hips|thigh/.test(namen[bj] ?? "")) l.push(i); } return l; })();
        for (const i of u.zitPunten) { mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld); if (!best || v.y < best.y) best = v.clone(); } });
      return best; },
    /** De onderkant van de billen (wereld): het laagste punt van billen en dijen binnen 13 cm (vlak gemeten) van het heupbot, zoals de greepbank
     *  (tools/greepbank/handelingen.js eropZitten). zitvlak() hierboven neemt álle dijpunten, en in de zithouding is dat de onderkant van de knie,
     *  35-40 cm vóór de billen: wie daarmee op een stoel gezet wordt, zit op de voorrand of ervoor (lokaal 2-12, Wim op de klapstoel). */
    billen() { object.updateMatrixWorld(true); const h = bot["DEF-hips"]?.getWorldPosition(new THREE.Vector3()), v = new THREE.Vector3(); let best = null; if (!h) return m.zitvlak();
      object.traverse((mesh) => { if (!mesh.isSkinnedMesh || !mesh.visible) return; if (!mesh.userData.zitPunten) m.zitvlak();
        for (const i of mesh.userData.zitPunten ?? []) { mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld); if (Math.hypot(v.x - h.x, v.z - h.z) < 0.13 && (!best || v.y < best.y)) best = v.clone(); } });
      return best ?? m.zitvlak(); },
    /** De lippen (wereld): de spleet tussen de lippen, op de huid, recht voor het midden. Gemeten op het gezicht van het model zelf, in de rusthouding
     *  (bind) en in de assen van het hoofdbot (+z = voor, +y = boven), dus los van hoe het hoofd nu staat: het profiel van het gezicht in het midden,
     *  de punt van de neus, de onderkant van de neus (waar het profiel 1 cm terugvalt), en de mond 2 cm daaronder (gemeten bij paul, dave, bob en wim:
     *  de spleet ligt 1,9-2,0 cm onder de neus). Eén keer gemeten, daarna rekent het mee met het hoofd. Na mixer.update aanroepen.
     *  (dave-drinken 2-12: eerst het voorste huidpunt 2,2 cm boven het hoofdbot in de wereld; met het hoofd 20° voorover was dat de neuspunt,
     *  en de fles kwam tegen de neus, bij Bob met het hoofd omlaag zelfs achter het hoofd.) */
    lippen() { const hoofd = bot["DEF-head"]; if (!hoofd) return null; object.updateMatrixWorld(true);
      if (!m.lipLokaal) { const k = hoofd.getWorldScale(new THREE.Vector3()).x, v = new THREE.Vector3(), R = new THREE.Matrix4(), bak = new Map(), pt = [];
        object.traverse((mesh) => { if (!mesh.isSkinnedMesh || !mesh.visible) return; const h = mesh.skeleton.bones.findIndex((b) => b.name === "DEF-head"); if (h < 0) return;
          R.multiplyMatrices(mesh.skeleton.boneInverses[h], mesh.bindMatrix); const SI = mesh.geometry.attributes.skinIndex, SW = mesh.geometry.attributes.skinWeight, P = mesh.geometry.attributes.position;
          for (let i = 0; i < SI.count; i++) { let bj = 0, bw = -1; for (let j = 0; j < 4; j++) { const g = SW.getComponent(i, j); if (g > bw) { bw = g; bj = SI.getComponent(i, j); } } if (bj !== h) continue;
            v.fromBufferAttribute(P, i).applyMatrix4(R).multiplyScalar(k); if (Math.abs(v.x) > 0.005 || v.y < -0.03 || v.y > 0.1) continue; pt.push(v.clone()); const b = Math.round(v.y / 0.002); if (!(bak.get(b) >= v.z)) bak.set(b, v.z); } });
        let neus = null; for (const [b, z] of bak) if (b * 0.002 >= 0.02 && (!neus || z > neus[1])) neus = [b, z];
        if (!neus) return null; let onder = null; for (let b = neus[0] - 1; b > neus[0] - 40; b--) { const z = bak.get(b); if (z === undefined || z < neus[1] - 0.04) continue; if (z < neus[1] - 0.01) { onder = b * 0.002; break; } }
        if (onder === null) return null; const y = onder - 0.02; let z = -Infinity; for (const p of pt) if (Math.abs(p.y - y) <= 0.003) z = Math.max(z, p.z);
        if (!isFinite(z)) return null; m.lipLokaal = new THREE.Vector3(0, y / k, z / k); }
      return hoofd.localToWorld(m.lipLokaal.clone()); },
    /** Hoe ver de onderkant van de schoenen (het laagste punt van de voeten op de huid) onder (−) of boven de oorsprong van het model zit, in de houding van nu. (lokaal 1-12) */
    zool(punt = false) { object.updateMatrixWorld(true); const o = object.getWorldPosition(new THREE.Vector3()).y, v = new THREE.Vector3(); let lo = null; for (const p of huidPunten(/foot|toe/)) { p.mesh.getVertexPosition(p.i, v).applyMatrix4(p.mesh.matrixWorld); if (!lo || v.y < lo.y) lo = v.clone(); }
      return punt ? lo : lo ? lo.y - o : 0; },   // punt = true: het laagste punt zelf (wereld)
    /** Hoe ver de voorkant van romp en dijen voor de voeten uitsteekt (m, langs de kijkrichting), tussen de hoogtes y0 en y1 (wereld) en binnen b opzij van het
     *  midden: daar houd je iets vóór je lijf. Gemeten op de huid in de houding van nu (elk derde punt). (lokaal 1-12) */
    voorkant(y0, y1, b) { object.updateMatrixWorld(true); const o = object.getWorldPosition(new THREE.Vector3()), f = object.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), r = new THREE.Vector3(f.z, 0, -f.x), v = new THREE.Vector3(); let max = 0;
      for (const p of huidPunten(/spine|hips|thigh|chest|pelvis|breast/, 3)) { p.mesh.getVertexPosition(p.i, v).applyMatrix4(p.mesh.matrixWorld); if (v.y < y0 || v.y > y1) continue; v.sub(o); if (Math.abs(v.dot(r)) > b) continue; max = Math.max(max, v.dot(f)); }
      return max; },
    /** Waar een bot nu in de wereld staat (na mixer.update en updateMatrixWorld). */
    plek: (n, uit = new THREE.Vector3()) => bot[n].getWorldPosition(uit),
    /** Sluit de hand (kant "L" of "R") om iets heen: de vingers zoals in de staande houding. Na mixer.update aanroepen. */
    vuist(kant) { const c = clips.Idle_Loop; if (!c) return; for (const t of c.tracks) { const m = t.name.match(/^(DEF-(?:f_\w+|thumb)\d\d)(L|R)\.quaternion$/); if (!m || m[2] !== kant) continue; const b = bot[m[1] + m[2]]; if (b) b.quaternion.fromArray(t.values, 0); } },
    /** Draai een bot (in de wereld) zo dat de richting van naar naar wijst; alles eronder draait mee. */
    buig(n, van, naar) {
      const b = bot[n]; if (!b) return;
      const u = b.userData;
      u.voor = (u.voor ?? new THREE.Quaternion()).copy(b.quaternion);
      draaiBot(b, v7.copy(van), v8.copy(naar)); b.updateWorldMatrix(false, true);
      u.na = (u.na ?? new THREE.Quaternion()).copy(b.quaternion);
    },
    /** Maak een eerdere buig ongedaan. Nodig omdat de mixer een bot dat in de beweging stilstaat niet opnieuw zet. */
    los(n) { const b = bot[n], u = b?.userData; if (u?.na && b.quaternion.equals(u.na)) { b.quaternion.copy(u.voor); b.updateWorldMatrix(false, true); } if (u) u.na = null; },
    /**
     * Armsturing (twee botten): zet de hand (kant "L" of "R") op het punt doel (wereld).
     * buig = richting (wereld) waarheen de elleboog wijst. Roep aan na mixer.update().
     */
    arm(kant, doel, buig) {
      const A = bot[`DEF-upper_arm${kant}`], B = bot[`DEF-forearm${kant}`], C = bot[`DEF-hand${kant}`]; // three haalt de punt uit de naam
      if (!A || !B || !C) return;
      A.updateWorldMatrix(true, true);
      const a = A.getWorldPosition(v1), b = B.getWorldPosition(v2), c = C.getWorldPosition(v3);
      const la = a.distanceTo(b), lb = b.distanceTo(c);
      const naar = v4.copy(doel).sub(a);
      const d = THREE.MathUtils.clamp(naar.length(), Math.abs(la - lb) + 1e-3, la + lb - 1e-3);
      const n = naar.normalize();
      // waar de elleboog moet komen: wet van de cosinus, in het vlak van de buigrichting
      const p = v5.copy(buig).addScaledVector(n, -buig.dot(n)).normalize();
      const hoek = Math.acos(THREE.MathUtils.clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1));
      const elleboog = v6.copy(a).addScaledVector(n, la * Math.cos(hoek)).addScaledVector(p, la * Math.sin(hoek));
      draaiBot(A, v7.copy(b).sub(a), v8.copy(elleboog).sub(a));
      A.updateWorldMatrix(false, true);
      B.getWorldPosition(b); C.getWorldPosition(c);
      draaiBot(B, v7.copy(c).sub(b), v8.copy(doel).sub(b));
      B.updateWorldMatrix(false, true);
    },
  };
  m.detail(false, false);
  if (rol === "handhaver" || rol === "agent") uniform(m, rol);
  if (rol === "karateka") band(m);
  if (rol === "heks") cape(m);
  if (rol === "kind") kuif(m);
  if (rol === "tiener") pijpenkrullen(m);
  if (zwart) hoodie(m, Math.random() < 0.8);
  draagIngebakken(m);   // (lokaal, 1-12) Daves pet uit het model: gemeten op zijn hoofd gezet
  return m;
}
/** Zwarte hoodie: de capuchon op het hoofd (of afgezakt in de nek), en een dikke kraag. Beweegt mee met hoofd en romp. */
const STOF = new THREE.MeshStandardMaterial({ color: "#0c0c0e", roughness: 1, side: THREE.DoubleSide });
function hoodie(m, op) {
  const o = m.object; o.updateMatrixWorld(true);
  let hoofd = null, romp = null;
  o.traverse((b) => { if (b.isBone && b.name === "DEF-head") hoofd = b; if (b.isBone && b.name === "DEF-spine003") romp = b; });
  if (!hoofd || !romp) return;
  const s = m.schaal, top = new THREE.Box3().setFromObject(m.hoog ?? o).max.y, hp = hoofd.getWorldPosition(new THREE.Vector3());
  const zet = (bot, mesh, p) => { mesh.position.copy(p); mesh.castShadow = true; o.add(mesh); mesh.updateMatrixWorld(true); bot.attach(mesh); };
  if (op) {
    // om het hoofd, open aan de voorkant (+z): een bolschil van kruin tot nek
    const kap = new THREE.Mesh(new THREE.SphereGeometry(0.128 * s, 14, 10, Math.PI / 2 + 0.85, Math.PI * 2 - 1.7, 0, 2.35), STOF);
    kap.scale.set(1, 1.12, 1.1);
    zet(hoofd, kap, new THREE.Vector3(hp.x, top - 0.125 * s, hp.z - 0.012 * s));
  } else {
    // afgezakt: een prop stof in de nek
    const prop = new THREE.Mesh(new THREE.SphereGeometry(0.1 * s, 10, 8), STOF);
    prop.scale.set(1.25, 0.6, 0.8);
    zet(romp, prop, new THREE.Vector3(hp.x, top - 0.3 * s, hp.z - 0.1 * s));
  }
  const kraag = new THREE.Mesh(new THREE.TorusGeometry(0.075 * s, 0.035 * s, 6, 12), STOF);
  kraag.rotation.x = Math.PI / 2;
  zet(romp, kraag, new THREE.Vector3(hp.x, top - 0.275 * s, hp.z + 0.005 * s));
}
/** Een kuifje: een lok die voor op het hoofd omhoog staat (maten in de wereld, daarna aan het hoofd gehangen). */
function kuif(m, kleur = "#e6c66a") {
  const o = m.object; o.updateMatrixWorld(true);
  let hoofd = null; o.traverse((b) => { if (b.isBone && b.name === "DEF-head") hoofd = b; });
  if (!hoofd || !m.hoog) return;
  const s = m.schaal, top = new THREE.Box3().setFromObject(m.hoog).max.y, hp = hoofd.getWorldPosition(new THREE.Vector3());
  const lok = new THREE.Mesh(new THREE.ConeGeometry(0.045 * s, 0.13 * s, 7), new THREE.MeshStandardMaterial({ color: kleur, roughness: 0.8 }));
  lok.position.set(hp.x, top - 0.002 * s, hp.z + 0.075 * s); lok.rotation.x = -0.6; lok.castShadow = true;
  lok.updateMatrixWorld(true); hoofd.attach(lok);
}
/** Pijpenkrullen: lange kurkentrekkers die rondom van het hoofd tot over de schouders hangen (ze zitten aan het hoofd vast). */
function pijpenkrullen(m, kleur = "#ab4419") {
  const o = m.object; o.updateMatrixWorld(true);
  let hoofd = null; o.traverse((b) => { if (b.isBone && b.name === "DEF-head") hoofd = b; });
  if (!hoofd || !m.hoog) return;
  const s = m.schaal, top = new THREE.Box3().setFromObject(m.hoog).max.y, hp = hoofd.getWorldPosition(new THREE.Vector3());
  const mat = new THREE.MeshStandardMaterial({ color: kleur, roughness: 0.6 }), groep = new THREE.Group();
  groep.position.set(hp.x, top - 0.1 * s, hp.z + 0.005 * s); // het midden van het hoofd
  const N = 15;
  for (let i = 0; i < N; i++) {
    // van de ene slaap via het achterhoofd naar de andere (0 = recht naar achteren); om en om een rij dichter op het hoofd
    const h = ((i / (N - 1)) * 2 - 1) * 2.15, binnen = i % 2, R = (binnen ? 0.085 : 0.108) * s, lang = (0.4 - Math.abs(h) * 0.035 + (binnen ? 0.03 : 0)) * s;
    const x0 = Math.sin(h) * R, z0 = -Math.cos(h) * R, y0 = (0.045 - Math.abs(h) * 0.012) * s, r = 0.024 * s, slagen = 7 + binnen, f = i * 1.7, punten = [];
    for (let k = 0; k <= slagen * 8; k++) {
      const t = k / (slagen * 8), a = f + t * slagen * 6.2832 * (i % 3 ? 1 : -1), rr = r * (0.55 + 0.45 * Math.min(1, t * 4)) * (1 - t * 0.25);
      punten.push(new THREE.Vector3(x0 + Math.cos(a) * rr + Math.sin(h) * t * 0.02 * s, y0 - t * lang, z0 + Math.sin(a) * rr - Math.cos(h) * t * 0.02 * s));
    }
    const krul = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punten), slagen * 10, 0.012 * s, 5), mat); krul.castShadow = true; groep.add(krul);
  }
  groep.updateMatrixWorld(true); hoofd.attach(groep); // de maten hierboven zijn wereldmaten: zo blijven ze kloppen, hoe het model ook geschaald is
}
/** Laat de cape hangen en waaien: recht omlaag (ook als ze bukt of leunt), naar achteren bij vaart, met een lichte deining. */
const _cq = new THREE.Quaternion(), _ce = new THREE.Euler();
export function waaiCape(m, yaw, vaart, tijd) {
  const c = m.cape; if (!c) return;
  const wind = Math.min(1, vaart / 5.5), deining = Math.sin(tijd * 2.3) * (0.02 + wind * 0.05);
  _ce.set(0.03 + wind * 0.28 + deining, yaw, Math.sin(tijd * 1.7) * 0.02, "YXZ");
  c[0].parent.getWorldQuaternion(_cq); c[0].quaternion.copy(_cq.invert()).multiply(new THREE.Quaternion().setFromEuler(_ce));
  // de onderste stukken buigen verder door: zo krult de cape in de wind in plaats van als één plaat te scharnieren
  for (let i = 1; i < c.length; i++) c[i].rotation.x = wind * 0.3 + Math.sin(tijd * 2.3 - i * 0.9) * (0.03 + wind * 0.06);
}
/** De cape van de tovenares: paars, met een zwarte opstaande kraag, een zwarte zoom en een zwarte sluiting. Hangt aan de schouders. */
function cape(m) {
  const o = m.object; o.updateMatrixWorld(true);
  let romp = null; o.traverse((b) => { if (b.isBone && b.name === "DEF-spine003") romp = b; });
  if (!romp || !m.hoog) return;
  const s = m.schaal, top = new THREE.Box3().setFromObject(m.hoog).max.y, rp = romp.getWorldPosition(new THREE.Vector3());
  const paars = new THREE.MeshStandardMaterial({ color: "#5b2a86", roughness: 0.85, side: THREE.DoubleSide }), zwart = new THREE.MeshStandardMaterial({ color: "#0f0d12", roughness: 0.9, side: THREE.DoubleSide });
  const zet = (mesh, p) => { mesh.position.copy(p); mesh.castShadow = true; o.add(mesh); mesh.updateMatrixWorld(true); romp.attach(mesh); };
  // het doek: een lap die van de schouders over de rug hangt, smal boven en breder onder, met plooien. Hij bestaat uit drie
  // stukken die aan elkaar scharnieren (m.cape), zodat hij recht omlaag hangt en bij het lopen in een boog naar achteren waait.
  const yBoven = top - 0.275 * s, lengte = 0.98 * s, N = 16, R = 9, DEEL = 3, rij = lengte / R;
  const punt = (r, i, y0) => {
    const t = r / R, u = (i / N) * 2 - 1, breed = (0.36 + 0.3 * t) * s;
    return [u * breed / 2, -(r * rij) - y0, -(0.105 + 0.03 * t) * s - (1 - u * u) * 0.035 * s - Math.sin(i * 2.1) * 0.022 * t * s];
  };
  const stukken = []; let ouder = null;
  for (let d = 0; d < R / DEEL; d++) {
    const pos = [], idx = [], r0 = d * DEEL, y0 = -(r0 * rij); // het scharnier ligt op de bovenrand van dit stuk
    for (let r = r0; r <= r0 + DEEL; r++) for (let i = 0; i <= N; i++) { const q = punt(r, i, 0); pos.push(q[0], q[1] - y0, q[2]); }
    for (let r = 0; r < DEEL; r++) for (let i = 0; i < N; i++) { const a = r * (N + 1) + i, b2 = a + N + 1; idx.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
    const maak = (van, tot, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx.slice(van * N * 6, tot * N * 6)); g.computeVertexNormals(); const me = new THREE.Mesh(g, mat); me.castShadow = true; return me; };
    const stuk = new THREE.Group(), laatste = d === R / DEEL - 1;
    stuk.add(maak(0, laatste ? DEEL - 1 : DEEL, paars)); if (laatste) stuk.add(maak(DEEL - 1, DEEL, zwart)); // de onderste baan is de zwarte zoom
    if (ouder) { stuk.position.y = -(DEEL * rij); ouder.add(stuk); }
    stukken.push(stuk); ouder = stuk;
  }
  zet(stukken[0], new THREE.Vector3(rp.x, yBoven, rp.z)); m.cape = stukken;
  // opstaande kraag en de sluiting op de borst
  const kraag = new THREE.Mesh(new THREE.CylinderGeometry(0.125 * s, 0.16 * s, 0.075 * s, 14, 1, true, Math.PI * 0.62, Math.PI * 1.76), zwart);
  zet(kraag, new THREE.Vector3(rp.x, yBoven - 0.03 * s, rp.z - 0.02 * s)); // onder de kin, open aan de voorkant
  zet(new THREE.Mesh(new THREE.SphereGeometry(0.022 * s, 8, 6), new THREE.MeshStandardMaterial({ color: "#c9a23a", metalness: 0.6, roughness: 0.3 })), new THREE.Vector3(rp.x, yBoven - 0.03 * s, rp.z + 0.15 * s));
}
/** De band om het karatepak: zwart, met een knoop en twee uiteinden aan de voorkant. */
const BAND = new THREE.MeshStandardMaterial({ color: "#111113", roughness: 0.9 });
function band(m) {
  const o = m.object; o.updateMatrixWorld(true);
  let heup = null;
  o.traverse((b) => { if (b.isBone && b.name === "DEF-hips") heup = b; });
  if (!heup || !m.hoog) return;
  const s = m.schaal, hp = heup.getWorldPosition(new THREE.Vector3()), y0 = hp.y + 0.07 * s, H = 0.048 * s;
  // de omtrek van het middel meten: per richting het verste punt van het pak op deze hoogte (armen tellen niet mee)
  const N = 28, straal = new Float32Array(N), v = new THREE.Vector3(), P = m.hoog.geometry.attributes.position;
  for (let i = 0; i < P.count; i++) {
    m.hoog.getVertexPosition(i, v).applyMatrix4(m.hoog.matrixWorld);
    if (Math.abs(v.y - y0) > 0.05 * s) continue;
    const dx = v.x - hp.x, dz = v.z - hp.z, r = Math.hypot(dx, dz);
    if (r > 0.26 * s) continue;
    const k = Math.round(((Math.atan2(dx, dz) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * N) % N;
    if (r > straal[k]) straal[k] = r;
  }
  // gaten opvullen en gladstrijken, zodat de band strak om het lijf ligt
  const gem = straal.reduce((a, b) => a + b, 0) / Math.max(1, straal.filter((r) => r > 0).length) || 0.15 * s;
  for (let i = 0; i < N; i++) if (!straal[i]) straal[i] = gem;
  const glad = Float32Array.from(straal, (r, i) => Math.max(r, (straal[(i + N - 1) % N] + r * 2 + straal[(i + 1) % N]) / 4) + 0.008 * s);
  const pos = [], idx = [];
  for (let i = 0; i <= N; i++) { const h = (i / N) * Math.PI * 2, r = glad[i % N]; for (const dy of [-H / 2, H / 2]) pos.push(Math.sin(h) * r, dy, Math.cos(h) * r); }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const stof = BAND.clone(); stof.side = THREE.DoubleSide;
  const zet = (mesh, p) => { mesh.position.copy(p); mesh.castShadow = true; o.add(mesh); mesh.updateMatrixWorld(true); heup.attach(mesh); };
  zet(new THREE.Mesh(g, stof), new THREE.Vector3(hp.x, y0, hp.z));
  // de knoop voor op de buik, met twee afhangende uiteinden
  const voor = glad[0];
  zet(new THREE.Mesh(new THREE.BoxGeometry(0.06 * s, 0.05 * s, 0.03 * s), BAND), new THREE.Vector3(hp.x, y0, hp.z + voor + 0.008 * s));
  for (const k of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.04 * s, 0.2 * s, 0.01 * s), BAND); e.rotation.z = k * 0.2; zet(e, new THREE.Vector3(hp.x + k * 0.035 * s, y0 - 0.11 * s, hp.z + voor + 0.012 * s)); }
}
/** Pet en hesje voor handhaving (geel hesje) en politie (donker vest met gele band); ze bewegen mee met hoofd en romp. */
function uniform(m, rol) {
  const o = m.object; o.updateMatrixWorld(true);
  const hoofd = [], romp = [];
  o.traverse((b) => { if (b.isBone && b.name === "DEF-head") hoofd.push(b); if (b.isBone && b.name === "DEF-spine003") romp.push(b); });
  if (!hoofd[0] || !romp[0]) return;
  const s = m.schaal, P = (b) => b.getWorldPosition(new THREE.Vector3());
  const hp = P(hoofd[0]), rp = P(romp[0]), heup = P(m.heup);
  const geel = new THREE.MeshStandardMaterial({ color: "#d9e636", roughness: 0.7, emissive: "#5a6010", emissiveIntensity: 0.5 });
  const donker = new THREE.MeshStandardMaterial({ color: rol === "agent" ? "#0d1428" : "#16324a", roughness: 0.8 });
  const wit = new THREE.MeshStandardMaterial({ color: "#f2f2ee", roughness: 0.6 });
  const zet = (bot, mesh, p) => { mesh.position.copy(p); o.add(mesh); mesh.updateMatrixWorld(true); bot.attach(mesh); };
  // hesje: een wijde koker om de romp, van de heup tot onder de nek
  const h = (hp.y - heup.y) * 0.8, vest = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.185 * s, h, 14, 1, true), rol === "agent" ? donker : geel);
  vest.scale.z = 0.78; vest.material.side = THREE.DoubleSide; vest.castShadow = true;
  zet(romp[0], vest, new THREE.Vector3(rp.x, heup.y + h * 0.56, rp.z));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.204 * s, 0.2 * s, 0.07 * s, 14, 1, true), rol === "agent" ? geel : donker);
  band.scale.z = 0.78; band.material.side = THREE.DoubleSide;
  zet(romp[0], band, new THREE.Vector3(rp.x, heup.y + h * 0.62, rp.z));
  // pet: bol kapje met een klep naar voren (+z in rust)
  // de kruin: het hoogste punt van het model in rust
  const top = new THREE.Box3().setFromObject(m.hoog ?? o).max.y - 0.025 * s;
  const kap = new THREE.Mesh(new THREE.CylinderGeometry(0.098 * s, 0.108 * s, 0.075 * s, 12), donker);
  zet(hoofd[0], kap, new THREE.Vector3(hp.x, top, hp.z + 0.01 * s));
  const rand = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.11 * s, 0.022 * s, 12), rol === "agent" ? wit : geel);
  zet(hoofd[0], rand, new THREE.Vector3(hp.x, top - 0.03 * s, hp.z + 0.01 * s));
  const klep = new THREE.Mesh(new THREE.BoxGeometry(0.15 * s, 0.012 * s, 0.09 * s), donker);
  zet(hoofd[0], klep, new THREE.Vector3(hp.x, top - 0.035 * s, hp.z + 0.125 * s));
}
export const mensenGeladen = () => Object.keys(modellen).length > 0;

// ---------- wat iemand op zijn hoofd draagt: pet, hoed, bril, GoPro (lokaal, 1-12) ----------
// Eén manier voor alles op het hoofd, gemeten op het hoofd zelf: de punten van huid en haar die aan het hoofdbot hangen, in de ruimte K van dat bot
// (oorsprong het bot, assen zoals het lijf in rust: x opzij, y omhoog, z naar voren; meters van het model). Het ding hangt in K aan het hoofdbot en
// beweegt in elke houding mee; het hoofd zelf vervormt niet (alleen de nek), dus wat in rust past, past in elke houding. Verandert een lijf, dan meet
// het zich bij het opzetten opnieuw. Eerst stond alles op vaste maten en zat het na de nieuwe lijven (MakeHuman, 30-11) mis: Daves pet stond 3 cm te
// ver naar achteren (het voorhoofd stak door de voorkant, achter een gat van 5 cm), Wims bril was 12 cm breed op een hoofd van 17 cm, 2 cm vóór zijn
// ogen en met de poten 3 cm in zijn hoofd.
const DRAAG = /^(Pet|Hoofdband|Object_11)$/;   // in het model ingebakken (tools/ubc/bouw.py): telt niet mee als hoofd
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1), KOPMAAT = new Map(), klem = THREE.MathUtils.clamp;
const uitersten = (L) => { const lo = new THREE.Vector3(Infinity, Infinity, Infinity), hi = lo.clone().negate(); for (const p of L) { lo.min(p); hi.max(p); } return { lo, hi }; };
/** De maat van het hoofd in K (één keer per model, uit de rusthouding van de huid, dus in elke houding hetzelfde): de punten van huid en haar (alle),
 *  brauwen en ogen, en de oren (bovenkant, plek, hoe ver opzij). */
function kopMaat(m) {
  const kop = m.object.getObjectByName("DEF-head"); if (!kop) return null;
  let K = KOPMAAT.get(m.naam);
  if (!K) {
    let sk = null; m.object.traverse((o) => { if (o.isSkinnedMesh && !sk && o.skeleton.bones.includes(kop)) sk = o.skeleton; }); if (!sk) return null;
    const Q = new THREE.Quaternion(); sk.boneInverses[sk.bones.indexOf(kop)].clone().invert().decompose(new THREE.Vector3(), Q, new THREE.Vector3());   // de draaiing van het hoofdbot in rust
    K = { Q, huid: [], haar: [], brauw: [], oog: [] }; m.object.updateMatrixWorld(true); const naarK = new THREE.Matrix4().makeRotationFromQuaternion(Q).multiply(kop.matrixWorld.clone().invert()); K.naarK = naarK;
    m.object.traverse((o) => { if (!o.isSkinnedMesh || DRAAG.test(o.name) || DRAAG.test(o.parent?.name ?? "")) return;
      const soort = /brow/i.test(o.name) ? "brauw" : /^Eyes?$/.test(o.name) ? "oog" : /Hair|Beard/.test(o.name) ? "haar" : "huid", k = o.skeleton.bones.indexOf(kop);
      const P = o.geometry.attributes.position, SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight;
      for (let i = 0; i < P.count; i++) { let bj = -1, bw = -1; for (let j = 0; j < 4; j++) { const w = SW.getComponent(i, j); if (w > bw) { bw = w; bj = SI.getComponent(i, j); } }
        if (bj === k) K[soort].push(o.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(o.matrixWorld).applyMatrix4(naarK)); } });   // aan het hoofd: in elke houding dezelfde plek in K
    const gem = (L, f) => L.reduce((a, p) => a + f(p), 0) / Math.max(1, L.length);
    K.alle = [...K.huid, ...K.haar]; K.midX = K.oog.length ? gem(K.oog, (p) => p.x) : 0; K.oogY = gem(K.oog, (p) => p.y); K.oogZ = uitersten(K.oog).hi.z;
    K.brauwY = K.brauw.length ? uitersten(K.brauw).hi.y : K.oogY + 0.025;
    // de oren: het buitenste stuk huid opzij, achter de ogen, tussen oog- en brauwhoogte
    for (const k of [1, -1]) { const L = K.huid.filter((p) => (p.x - K.midX) * k > 0 && p.y > K.oogY - 0.045 && p.y < K.brauwY + 0.02 && p.z < K.oogZ - 0.05);
      const xb = L.reduce((a, p) => Math.max(a, Math.abs(p.x - K.midX)), 0), rand = L.filter((p) => Math.abs(p.x - K.midX) > xb - 0.012);
      K[k > 0 ? "oorL" : "oorR"] = { x: xb, y: uitersten(rand).hi.y, z: gem(rand, (p) => p.z) }; }
    KOPMAAT.set(m.naam, K);
  }
  return { ...K, kop };
}
/** Een houder aan het hoofdbot waarin K geldt; g (in meters, voorkant +z) hangt erin. */
function drager(K, g) { const h = new THREE.Group(); h.quaternion.copy(K.Q).invert(); h.add(g); K.kop.add(h); h.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return h; }
/** De punten van een ding in zijn eigen assen: [{ p, o (mesh), i, M (mesh -> ding) }]. */
function dingPunten(g) { g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), uit = [];
  g.traverse((o) => { if (!o.isMesh) return; const M = inv.clone().multiply(o.matrixWorld), P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) uit.push({ p: new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(M), o, i, M }); });
  return uit; }
/** Zet een hoofddeksel (pet, hoed: g hangt in een drager, gebouwd in meters met de voorkant naar +z) passend op het hoofd. De onderrand van de kroon
 *  (zonder klep of rand) gaat om het hoofd: vóór `boven` m boven de wenkbrauwen, opzij net boven de oren (de rand loopt naar achteren omlaag), even
 *  breed en diep als het hoofd met het haar op die hoogte plus `speling`; de bol zo hoog als de kruin plus speling. Wat dan nog door de stof steekt
 *  (elk hoofd heeft een andere vorm), duwt de stof daar naar buiten, langs de straal uit het midden van het hoofd. Geeft de maten (ook in g.userData.pasMaat). */
function pasDeksel(K, g, boven, speling = 0.004) {
  const D = dingPunten(g); let lo = Infinity, hi = -Infinity; for (const d of D) { lo = Math.min(lo, d.p.y); hi = Math.max(hi, d.p.y); } const h = hi - lo;
  // de kroon: wat binnen de omtrek van de bol valt (gemeten op 30-45 % van de hoogte, waar geen klep of rand zit); de onderrand: per richting het laagste punt
  const ex = uitersten(D.filter((d) => d.p.y > lo + 0.3 * h && d.p.y < lo + 0.45 * h).map((d) => d.p)), cx = (ex.lo.x + ex.hi.x) / 2, cz = (ex.lo.z + ex.hi.z) / 2, rx = (ex.hi.x - ex.lo.x) / 2, rz = (ex.hi.z - ex.lo.z) / 2;
  const kroon = D.filter((d) => d.p.y > lo + 0.45 * h || ((d.p.x - cx) / rx) ** 2 + ((d.p.z - cz) / rz) ** 2 < 1.21), N = 24, ring = [];
  for (const d of kroon) { const a = Math.round((Math.atan2(d.p.x - cx, d.p.z - cz) / (2 * Math.PI)) * N + N) % N; if (!ring[a] || d.p.y < ring[a].y) ring[a] = d.p; }
  const re = uitersten(ring.filter(Boolean)), voor = ring[0] ?? re.hi, achter = ring[N / 2] ?? re.lo, beta = Math.atan2(voor.y - achter.y, voor.z - achter.z);
  const c = new THREE.Vector3((re.lo.x + re.hi.x) / 2, (voor.y + achter.y) / 2, (voor.z + achter.z) / 2), bx = (re.hi.x - re.lo.x) / 2, bz = (voor.z - achter.z) / 2;
  // het hoofd: de lijn van de rand, vóór op het voorhoofd, opzij net boven de oren; de doorsnede van huid en haar langs die lijn
  const yv = K.brauwY + boven; let zv = -Infinity; for (const p of K.alle) if (Math.abs(p.y - yv) < 0.004 && Math.abs(p.x - K.midX) < 0.02) zv = Math.max(zv, p.z);
  const oorY = Math.max(K.oorL.y, K.oorR.y) + 0.006, oorZ = (K.oorL.z + K.oorR.z) / 2, alfa = klem(Math.atan2(yv - oorY, zv - oorZ), 0.1, 0.32), t = Math.tan(alfa);
  const se = uitersten(K.alle.filter((p) => Math.abs(p.y - yv - (p.z - zv) * t) < 0.004)), hx = (se.hi.x - se.lo.x) / 2, hz = (se.hi.z - se.lo.z) / 2;
  const doel = new THREE.Vector3((se.lo.x + se.hi.x) / 2, 0, (se.lo.z + se.hi.z) / 2); doel.y = yv + (doel.z - zv) * t;
  // even groot als het hoofd breed is (de vorm van het ding blijft; de diepte meten zou de klep meetellen), het midden van de bol boven het midden van het hoofd
  const q = new THREE.Quaternion().setFromAxisAngle(AX, beta - alfa), op = AY.clone().applyQuaternion(q), sx = (hx + speling) / bx, sz = sx; c.z = cz;
  let kruin = 0, ktop = 0; for (const p of K.alle) kruin = Math.max(kruin, p.clone().sub(doel).dot(op)); for (const d of kroon) ktop = Math.max(ktop, d.p.y - c.y);
  const sy = klem((kruin + speling) / ktop, 0.9 * sx, 1.25 * sx);   // de bol niet platter dan 90 %: een pet staat iets boven de kruin
  g.scale.set(sx, sy, sz); g.quaternion.copy(q); g.position.copy(doel).sub(c.clone().multiply(g.scale).applyQuaternion(q)); g.updateMatrix();
  // wat nog door de stof steekt: de straal van het hoofd (boven de rand) per richting uit het midden, en de kroon daar tot speling erbuiten
  const O = doel.clone().addScaledVector(op, kruin * 0.35), NA = 48, NE = 24, kopR = new Float32Array(NA * NE), v = new THREE.Vector3();
  const vak = (r) => Math.round((Math.atan2(v.x, v.z) / (2 * Math.PI) + 1) * NA) % NA + NA * klem(Math.round((Math.asin(klem(v.y / r, -1, 1)) / Math.PI + 0.5) * (NE - 1)), 0, NE - 1);
  for (const p of K.alle) { if (p.clone().sub(doel).dot(op) < -0.005) continue; v.copy(p).sub(O); const r = v.length(), b = vak(r); kopR[b] = Math.max(kopR[b], r); }
  const inv = g.matrix.clone().invert(), invM = new Map(), geos = new Set(); let geduwd = 0, duw = 0;
  for (const d of kroon) { const pK = d.p.clone().applyMatrix4(g.matrix); if (pK.clone().sub(doel).dot(op) < -0.01) continue; v.copy(pK).sub(O); const r = v.length(), b = vak(r), a = b % NA, e = (b - a) / NA;
    let nodig = 0; for (let de = -1; de <= 1; de++) for (let da = -1; da <= 1; da++) if (e + de >= 0 && e + de < NE) nodig = Math.max(nodig, kopR[(e + de) * NA + ((a + da + NA) % NA)]);
    nodig += speling; if (r >= nodig) continue; geduwd++; duw = Math.max(duw, nodig - r);
    if (!invM.has(d.M)) invM.set(d.M, d.M.clone().invert());
    pK.copy(O).addScaledVector(v, nodig / r).applyMatrix4(inv).applyMatrix4(invM.get(d.M)); d.o.geometry.attributes.position.setXYZ(d.i, pK.x, pK.y, pK.z); geos.add(d.o.geometry); }
  // de klep (wat vóór de kroon uitsteekt): recht naar voren en 8° omlaag, wat de kanteling van de rand ook is; draait om zijn wortel
  const kr = new Set(kroon), klep = D.filter((d) => !kr.has(d) && d.p.z > cz).map((d) => ({ d, pK: d.p.clone().applyMatrix4(g.matrix) }));
  const mid = klep.filter((k) => Math.abs(k.pK.x - K.midX) < 0.025);   // langs het midden gemeten: een klep is opzij omlaag gebogen
  if (mid.length > 8) { const kz = uitersten(mid.map((k) => k.pK)), gemY = (L) => L.reduce((a, k) => a + k.pK.y, 0) / L.length, wortel = mid.filter((k) => k.pK.z < kz.lo.z + 0.015), tip = mid.filter((k) => k.pK.z > kz.hi.z - 0.012);
    const nu = Math.atan2(gemY(wortel) - gemY(tip), kz.hi.z - kz.lo.z), w = new THREE.Vector3(0, gemY(wortel), kz.lo.z), dq = new THREE.Quaternion().setFromAxisAngle(AX, 0.14 - nu);
    for (const { d, pK } of klep) { if (!invM.has(d.M)) invM.set(d.M, d.M.clone().invert()); pK.sub(w).applyQuaternion(dq).add(w).applyMatrix4(inv).applyMatrix4(invM.get(d.M)); d.o.geometry.attributes.position.setXYZ(d.i, pK.x, pK.y, pK.z); geos.add(d.o.geometry); } }
  for (const geo of geos) { geo.attributes.position.needsUpdate = true; geo.computeBoundingSphere(); }
  return (g.userData.pasMaat = { kantelGraden: +((alfa * 180) / Math.PI).toFixed(1), schaal: [sx, sy, sz].map((x) => +x.toFixed(3)), geduwd, duwCm: +(duw * 100).toFixed(1) });
}
/** Een witte pet (Dave), als die niet al in zijn model zit: bol met klep naar voren, gepast op zijn hoofd. */
export function zetPet(m, kleur = "#f2f2ee") {
  const K = kopMaat(m); if (!K) return null;
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: kleur, roughness: 0.8 });
  const bol = new THREE.Mesh(new THREE.SphereGeometry(0.088, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat); bol.scale.set(1.0, 0.75, 1.08); g.add(bol);
  const klep = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.006, 20, 1, false, -Math.PI / 2, Math.PI), mat); klep.scale.set(0.95, 1, 1.15); klep.position.set(0, 0.006, 0.085); klep.rotation.x = 0.18; g.add(klep);
  const knoop = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), mat); knoop.position.y = 0.066; g.add(knoop);
  // drie zwarte strepen (Adidas) aan de zijkant
  const zw = new THREE.MeshStandardMaterial({ color: "#111" }); for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.008), zw); st.position.set(0.086, 0.025, -0.02 + i * 0.014); st.rotation.z = -0.5; g.add(st); }
  m.pet = drager(K, g); pasDeksel(K, g, 0.025); return m.pet;
}
/** Wat al in het model zit (Daves pet uit tools/ubc/bouw.py, op vaste maten gezet): losmaken van de huid en op dezelfde manier passen. In maakMens. */
function draagIngebakken(m) {
  const pet = m.object.getObjectByName("Pet"); if (!pet?.isSkinnedMesh) return; const K = kopMaat(m); if (!K) return;
  m.object.updateMatrixWorld(true); const P = pet.geometry.attributes.position, N = pet.geometry.attributes.normal, naarK = new THREE.Matrix4().makeRotationFromQuaternion(K.Q).multiply(K.kop.matrixWorld.clone().invert()).multiply(pet.matrixWorld), pos = new Float32Array(P.count * 3);
  const nm = new THREE.Matrix3().getNormalMatrix(naarK), nor = new Float32Array(P.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { pet.getVertexPosition(i, v).applyMatrix4(naarK).toArray(pos, i * 3); if (N) v.fromBufferAttribute(N, i).applyNormalMatrix(nm).toArray(nor, i * 3); }   // het hoofdbot staat nog in rust: de normalen draaien alleen mee
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); if (N) geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); else geo.computeVertexNormals();
  if (pet.geometry.attributes.uv) geo.setAttribute("uv", pet.geometry.attributes.uv); geo.setIndex(pet.geometry.index); for (const gr of pet.geometry.groups) geo.addGroup(gr.start, gr.count, gr.materialIndex);
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, pet.material)); pet.removeFromParent();
  m.pet = drager(K, g); pasDeksel(K, g, 0.025);
}

// ---------- cartoonstijl (Bob, 28-11): getekende personages ----------
// Toon-shading (een paar vlakke lichttinten), een donkere omlijning (de omgekeerde schil), en een iets groter hoofd.
const TOON = (() => { const d = new Uint8Array([120, 150, 185, 215, 240, 255]), t = new THREE.DataTexture(d, 6, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const LIJN = new THREE.MeshBasicMaterial({ color: "#1b1612", side: THREE.BackSide });
LIJN.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed += normalize(objectNormal) * 0.006;"); };
LIJN.customProgramCacheKey = () => "lijn";
/** Maak van een mens een cartoonpersonage. hoofd = hoe veel groter het hoofd (1 = gewoon). */
export function cartoon(m, { hoofd = 1.12, lengte = 1, buik = 1 } = {}) {
  m.object.traverse((o) => { if (!o.isSkinnedMesh) return; const oud = o.material; o.material = new THREE.MeshToonMaterial({ map: oud.map, gradientMap: TOON, alphaTest: 0.5, side: THREE.DoubleSide });
    if (!o.name.includes("Laag")) { const l = new THREE.SkinnedMesh(o.geometry, LIJN); l.bind(o.skeleton, o.bindMatrix); l.frustumCulled = false; l.castShadow = false; o.parent.add(l); l.position.copy(o.position); l.quaternion.copy(o.quaternion); l.scale.copy(o.scale); o.userData.lijn = l; } });
  let kop = null; m.object.traverse((b) => { if (b.isBone && b.name === "DEF-head") kop = b; }); if (kop) kop.scale.setScalar(hoofd); m.hoofdMaat = hoofd;
  // een dikke buik (Wim): de onderste ruggenwervels breder en dieper
  if (buik !== 1) m.object.traverse((b) => { if (b.isBone && b.name === "DEF-spine001") b.scale.set(buik, 1, buik * 1.2); if (b.isBone && b.name === "DEF-spine002") b.scale.set(1 / Math.sqrt(buik), 1, 1 / buik); });
  if (lengte !== 1) m.object.scale.multiplyScalar(lengte);
  const oudDetail = m.detail.bind(m); m.detail = (fijn, schaduw) => { oudDetail(fijn, schaduw); m.object.traverse((o) => { if (o.userData.lijn) o.userData.lijn.visible = o.visible; }); };
  return m;
}
/** Iets op het hoofdbot zetten (in wereldmaat): bril, hoed, GoPro. */
function opHoofd(m, g, y, z) { let kop = null; m.object.traverse((b) => { if (b.isBone && b.name === "DEF-head") kop = b; }); if (!kop) return; kop.add(g); g.position.set(0, y, z); const k0 = g.scale.x;
  g.userData.pas = () => { m.object.updateMatrixWorld(true); const s = new THREE.Vector3(); kop.getWorldScale(s); g.scale.setScalar((k0 / s.x) * kop.scale.x); }; g.userData.pas(); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g; }
/** Een bril: zwart rechthoekig montuur (Wim), of een pilotenzonnebril (Bob). */
export function zetBril(m, soort = "zwart") { const g = new THREE.Group(), mont = new THREE.MeshToonMaterial({ color: soort === "zwart" ? "#141414" : "#b8a780", gradientMap: TOON }), glas = new THREE.MeshBasicMaterial({ color: soort === "zwart" ? "#9fb8c8" : "#3a2a1c", transparent: true, opacity: soort === "zwart" ? 0.25 : 0.85 });
  for (const k of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(soort === "zwart" ? 0.022 : 0.025, 0.0035, 4, soort === "zwart" ? 4 : 18), mont); r.geometry.rotateZ(Math.PI / 4); r.scale.set(1.25, soort === "zwart" ? 0.8 : 0.9, 1); r.position.set(k * 0.033, 0, 0); g.add(r);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(0.022, soort === "zwart" ? 4 : 16), glas); gl.geometry.rotateZ(Math.PI / 4); gl.scale.set(1.25, 0.8, 1); gl.position.set(k * 0.033, 0, -0.001); g.add(gl);
  }
  const brug = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.004, 0.004), mont); brug.position.y = 0.006; g.add(brug);   // (lokaal, 1-12) de glazen rechthoekig: eerst draaien, dan uitrekken (stond scheef als ruit)
  const K = kopMaat(m); if (!K) return null; return (m.bril = drager(K, pasBril(K, g, mont))); }   // (lokaal, 1-12) gemeten op het hoofd; de poten maakt pasBril
/** Zet het montuur (g: glazen en brug, midden van de brug in de oorsprong, glazen in z = 0) op de neus, 1 cm vóór de ogen, zo breed als het hoofd bij de
 *  slapen; de poten lopen van de hoeken over de slapen (niet erdoorheen) naar de bovenkant van de oren, waar ze op rusten, en haken achter het oor omlaag. (lokaal, 1-12) */
function pasBril(K, voor, mont) {
  const xm = K.midX, y = K.oogY + 0.002; let zn = -Infinity, xt = 0, w0 = 0;
  for (const p of K.huid) if (Math.abs(p.x - xm) < 0.006 && Math.abs(p.y - y - 0.004) < 0.006) zn = Math.max(zn, p.z);   // de neusrug op de hoogte van de brug
  const z = Math.max(K.oogZ + 0.011, zn + 0.004);
  for (const p of K.huid) if (Math.abs(p.y - y) < 0.008 && p.z < z - 0.015 && p.z > z - 0.05) xt = Math.max(xt, Math.abs(p.x - xm));   // op de huid: de poten gaan onder het haar door
  xt += 0.003; for (const d of dingPunten(voor)) w0 = Math.max(w0, Math.abs(d.p.x));
  const k = klem(xt / w0, 0.8, 1.8); voor.scale.setScalar(k); voor.position.set(xm, y, z);
  const g = new THREE.Group(), S = new THREE.Vector3(); g.add(voor);
  const breedte = (yy, zz) => { let b = 0; for (const p of K.huid) if (Math.abs(p.y - yy) < 0.006 && Math.abs(p.z - zz) < 0.006) b = Math.max(b, Math.abs(p.x - xm)); return b; };
  const staaf = (a, b) => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.0045, a.distanceTo(b) + 0.003), mont); s.position.copy(a).lerp(b, 0.5); s.quaternion.setFromUnitVectors(AZ, b.clone().sub(a).normalize()); return s; };
  for (const kant of [1, -1]) { const oor = kant > 0 ? K.oorL : K.oorR;
    const A = new THREE.Vector3(xm + kant * xt, y + 0.004 * k, z - 0.004), E = new THREE.Vector3(xm + kant * (breedte(oor.y + 0.008, oor.z) + 0.002), oor.y + 0.002, oor.z);
    let M = A.clone().lerp(E, 0.5), tekort = 0;
    for (let i = 1; i < 10; i++) { S.copy(A).lerp(E, i / 10); const nodig = breedte(S.y, S.z) + 0.002 - Math.abs(S.x - xm); if (nodig > tekort) { tekort = nodig; M = S.clone(); M.x += kant * nodig; } }
    for (const [a, b] of [[A, M], [M, E], [E, E.clone().add(new THREE.Vector3(0, -0.02, -0.012))]]) g.add(staaf(a, b)); }
  return g;
}
/** Wims bruine leren cowboyhoed met gevlochten band. */
export function zetHoed(m) { const g = new THREE.Group(), leer = new THREE.MeshToonMaterial({ color: "#7a5636", gradientMap: TOON }), band = new THREE.MeshToonMaterial({ color: "#4a3020", gradientMap: TOON });
  const rand = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.008, 28), leer); rand.scale.set(1, 1, 1.15); g.add(rand); const kroon = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.11, 22), leer); kroon.position.y = 0.055; kroon.scale.set(1, 1, 1.15); g.add(kroon);
  const b = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.009, 6, 24), band); b.rotation.x = Math.PI / 2; b.scale.set(1, 1.15, 1); b.position.y = 0.015; g.add(b);
  const deuk = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.15), band); deuk.position.y = 0.11; g.add(deuk); return (m.hoed = opHoofd(m, g, 0.13, 0.0)); }
/** Pauls GoPro op een hoofdband. */
export function zetGoPro(m) { if (m.object.getObjectByName("Hoofdband")) return null;   // (lokaal, 1-12) zit al in zijn model, op zijn hoofd gemeten (tools/ubc/bouw.py); de testbank zette er een tweede overheen
  const g = new THREE.Group(), zw = new THREE.MeshToonMaterial({ color: "#1a1b1d", gradientMap: TOON });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.009, 4, 28), zw); band.rotation.x = Math.PI / 2 - 0.3; band.scale.set(1, 1.15, 1); g.add(band);
  const cam = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.032, 0.022), zw); cam.position.set(0, 0.01, 0.1); g.add(cam); const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 12), new THREE.MeshBasicMaterial({ color: "#2a6ab0" })); lens.rotation.x = Math.PI / 2; lens.position.set(0.01, 0.01, 0.112); lens.scale.setScalar(0.75); g.add(lens);
  return (m.gopro = opHoofd(m, g, 0.17, 0.0)); }
