// Bundelen: minder tekenopdrachten voor hetzelfde beeld (plan-snelheid stap 4, 5 en 6; tools/basis/plan-snelheid.md).
// (lokaal 2-12) Aangezet vanuit src/main.js (blok na water.spiegelLaag, en W.bundel?.stap in de lus). Schakelaars: ?bundeloud, ?instoud, ?lodoud.
//
// Waarom: elk los meubel, elke plank en elk raamkozijn is voor de videokaart een eigen tekenopdracht, en dat tot drie keer per beeld
// (scherm, schaduw, spiegeling). Een telefoon kan er een paar honderd per beeld aan. De kosten moeten afhangen van wat rond de speler staat,
// niet van hoe groot de wereld is (Paul: de wereld wordt misschien nog 5 keer zo groot).
//
// Wat het doet (alles na het laden, niets in de bestanden zelf):
//  - stap 4, "samen":     wat stilstaat en hetzelfde materiaal heeft, wordt per vak van CEL × CEL meter tot één mesh samengevoegd. Het vak houdt
//                         het wegsnijden buiten beeld (en buiten de schaduwkaart) intact; één groot blok voor het hele terrein zou altijd getekend worden.
//                         Effen materialen (alleen een kleur) die verder gelijk zijn, gaan samen in één materiaal met de kleur per hoekpunt ("kleur").
//                         Vakken met maar één exemplaar van een materiaal gaan in een grover vak.
//  - stap 4, "stijf":     een ding dat als één geheel beweegt (aangemeerde boot, auto, hengel met molen): de onderdelen per materiaal samen, als kind
//                         van het ding zelf, dus ze bewegen mee. Beweegt een onderdeel los (wiel, slinger), dan gaat het ding even uit de bundel.
//  - stap 5, "herhaling": dezelfde geometrie met hetzelfde materiaal die vaak terugkomt wordt één InstancedMesh (per vak van herhaalCel meter).
//                         Dat kan ook voor dingen die bewegen en later bijkomen (registreer(..., { soort: "herhaling" })): elk beeld gaan dan alleen
//                         de matrices mee. Mensen, kippen en teckels hebben botten (SkinnedMesh): die kunnen hier niet in.
//  - stap 6, afstand:     vakken met kleine dingen verder dan afKlein, en alles verder dan af, worden niet getekend; in de spiegeling dezelfde
//                         grens als src/water.js (spiegelAf). "ver": een geregistreerd ding pas tekenen binnen `af` meter (interieur van de vakantieboot,
//                         de zwembadrobot), met desgewenst een lichte versie (`licht`) of pas laden (`laad`) als je in de buurt komt.
//                         geenTransmissie: glas met transmission wordt gewoon doorzichtig (anders tekent three.js de hele wereld nog een keer).
//
// Wat het NIET verandert: de originele meshes blijven in de scene staan, op hun plek, met hun naam, materiaal en geometrie. Ze worden alleen
// verborgen (visible = false; een mesh met kinderen via layers.mask = 0, anders zouden de kinderen ook verdwijnen). Daardoor blijven
// Box3.setFromObject, getObjectByName, de raycast op de picknicktafel, W.blokken, de grepen, de waakhond en de spiegelkeuze van src/water.js
// werken. De samengevoegde mesh gebruikt hetzelfde materiaal-object (behalve bij "kleur"): dag en nacht gaan vanzelf mee. Glas (/glas/ in de naam,
// dat src/nacht.js 's avonds laat gloeien) komt nooit in een "kleur"-materiaal.
//
// Wat los moet blijven: alles wat je kunt oppakken of wat beweegt. De bundel kijkt eerst WACHT seconden of iets stilstaat, en daarna houdt een
// wachter in de gaten of een gebundeld origineel toch verandert (verplaatst, ander materiaal of andere kleur, andere schaduw- of spiegelinstelling,
// een ouder onzichtbaar, uit de scene gehaald, of door het spel zelf weer zichtbaar gemaakt). Dan gaat dat ding uit de bundel en wordt het
// origineel weer getekend (rapport().redenen zegt waarom). Registreer wat je kunt oppakken als "los" (fysica-meubels, spullen).
//
// Wat niet in een bundel kan (en dus gewoon los blijft): doorzichtige materialen (de volgorde van tekenen per ding moet blijven), eigen
// shaders (ShaderMaterial, onBeforeCompile: o.a. "onder water"), botten/SkinnedMesh, morph targets, meerdere materialen op één mesh (groepen met
// één materiaal, zoals BoxGeometry, mogen wel), een renderOrder, frustumCulled = false (behalve bij "statisch"/"stijf"), en wat bij het bundelen
// al onzichtbaar is. Let op: een geometrie die het spel zelf vervormt (hengel.buig) moet "los" zijn; dat ziet de wachter niet.
//
// Gebruik: zie het blok na water.spiegelLaag(scene) in src/main.js.
import * as THREE from "three";

/** Standaardinstellingen; alles is per aanroep te veranderen. */
const BUNDEL = {
  cel: 12,              // vakmaat (m) voor het samenvoegen; kleiner = beter wegsnijden, groter = minder opdrachten
  herhaling: 12,        // vanaf zoveel gelijke stilstaande exemplaren (zelfde geometrie + materiaal) wordt het een InstancedMesh
  herhalingMaxTri: 3000,// … zolang één exemplaar niet meer driehoeken heeft dan dit (een InstancedMesh tekent altijd alle exemplaren)
  wacht: 2,             // seconden stilstand voordat er gebundeld wordt
  grof: 3,              // vakken met maar één exemplaar van een materiaal gaan samen in een vak van grof × cel (36 m)
  terug: 8,             // een stijf ding dat uit de bundel ging, na zoveel seconden opnieuw proberen
  kijk: 64,             // zoveel dingen per beeld nalopen door de wachter (rondgaand)
  geenTransmissie: false,// stap 6 (telefoon): glas met "transmission" (MeshPhysicalMaterial: Pauls bril, de ruiten van de vakantieboot, de Curver-bak,
                        // het whiskyglas) wordt gewoon doorzichtig. Eén zo'n materiaal in beeld laat three.js de hele wereld een tweede keer tekenen
                        // (de transmissie-pas), dus het verdubbelt de tekenopdrachten. Wat later bijkomt, wordt elke 2 s nagelopen.
  spiegelAf: false,     // stap 6: bundelvakken in de spiegeling dezelfde afstandsgrens geven als src/water.js (alleen waar die een grens heeft: telefoon)
  af: Infinity,         // samengevoegde vakken verder dan dit (m, rand van het vak) niet tekenen; Infinity = altijd
  kleur: true,          // stap 4: effen materialen (geen textuur, niet doorzichtig, geen gloed, geen glas) die verder gelijk zijn, samen in één materiaal
                        // met de kleur per hoekpunt: de muren, kozijnen, luiken, planken en meubeltjes van het domein hebben elk een eigen kleur-materiaal
  samen: true,          // stap 4 aan (?bundeloud zet hem uit: dan blijft alles los wat geen herhaling is)
  herhaalCel: 36,       // herhalingen per vak van zoveel meter (één InstancedMesh voor het hele terrein zou altijd helemaal getekend worden; 5× grotere wereld)
  klein: 4,             // een ding kleiner dan dit (m, grootste maat) is "klein": stoel, emmer, bootje, plank. Groter: huis, steiger, vakantieboot, toren
  afKlein: Infinity,    // stap 6: vakken met kleine dingen verder dan dit (m) niet tekenen (telefoon 60); het huis en de steigers blijven altijd
  afElke: 0.25,         // zo vaak (s) de afstanden opnieuw bekijken
  zelfdeMat: true,      // (13-12) kopieën van hetzelfde materiaal tellen als één (zie "gelijke materialen"); ?matoud zet het uit
  schaduwApart: true,   // (13-12) per vak één mesh alleen voor de schaduwkaart (zie "schaduw apart"); ?schaduwapartoud zet het uit
  vrijGeven: true,      // de GPU-kopie van originele geometrie vrijgeven als alle gebruikers gebundeld zijn (komt vanzelf terug als het nodig is)
};

let huidig = null; const wachtrij = [];

/**
 * Meld een ding aan bij de bundel, ook vóórdat bundel() gedraaid heeft of voor iets wat later bijkomt.
 * soort:
 *  - "statisch":  mag samengevoegd worden (ook als het buiten de wortels valt)
 *  - "herhaling": telkens hetzelfde model (pellets, blikjes, hoopjes): één InstancedMesh per geometrie+materiaal, ook als het beweegt
 *  - "los":       nooit bundelen (alles wat je kunt oppakken of wat beweegt)
 *  - "stijf":     beweegt als één geheel (een aangemeerde boot die dobbert, een auto): de onderdelen worden per materiaal samengevoegd in de maat
 *                 van het ding zelf en als kind eraan gehangen, dus ze bewegen mee. Gaat een onderdeel ten opzichte van het ding bewegen (een wiel,
 *                 een deur), dan gaat het hele ding uit de bundel.
 *  - "ver":       pas tekenen binnen `af` meter van de camera; opties: { af, licht: { obj, af }, laad: async () => Object3D }
 */
export function registreer(obj, opt = {}) {
  const o = typeof opt === "string" ? { soort: opt } : { ...opt }; o.soort ??= "statisch";
  obj.userData.bundel = o;
  if (huidig) huidig.registreer(obj, o); else wachtrij.push(obj);
  return obj;
}

/**
 * Bundel wat er in de scene staat. Geeft een object met stap(dt[, camera]) (elk beeld aanroepen), registreer, los(obj), ontbundel() en rapport().
 * opties: { telefoon, wortels: [Object3D] (alleen daaronder automatisch bundelen; zonder: alleen wat geregistreerd is), camera, ...BUNDEL }
 */
export function bundel(scene, opties = {}) {
  const K = { ...BUNDEL, ...opties }, wortels = new Set(K.wortels ?? []);
  const SPIEGEL = 3, spiegelKeus = (() => { let r = null; scene.traverse((o) => { if (!r && o.userData?.spiegel?.KEUS) r = o.userData.spiegel.KEUS; }); return r; })();   // src/water.js
  const spiegelReden = (() => { let r = null; scene.traverse((o) => { if (!r && o.userData?.spiegel?.reden) r = o.userData.spiegel.reden; }); return r; })();   // src/water.js
  const leden = new Map();        // origineel mesh → lid { o, ding, geo, mat, cast, recv, mask, m, groep }
  const dingen = new Map();       // ding (Object3D) → { root, leden: Set }
  const groepen = new Map();      // sleutel → { sleutel, soort, leden: Set, mesh, vuil, oorsprong }
  const dynamisch = new Map();    // sleutel → { leden: Set(Object3D mesh), mesh }  (registreer "herhaling": elk beeld de matrices)
  const verLijst = [];            // { obj, af, licht, laad, bezig }
  const kandidaat = [], terug = [];           // { o, ding, sinds } — wachten op stilstand
  const tel = { gebundeld: 0, samen: 0, herhaling: 0, losGelaten: 0, wachter: 0, redenen: {}, laatste: null };
  let tijd = 0, rondAfNa = K.wacht, afT = 0, kijkI = 0, camera = K.camera ?? null;
  const v = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), M2 = new THREE.Matrix4(), NUL = new THREE.Vector3();
  /** De matrix van o in de maat van het stijve ding (voor "stijf"). */
  const relatief = (o, root, uit = M2) => uit.copy(root.matrixWorld).invert().multiply(o.matrixWorld);
  const zelfde = (e, m) => { for (let i = 0; i < 16; i++) if (Math.abs(e[i] - m[i]) > 1e-4) return false; return true; };

  // ---------- wie mag erin ----------
  const isAangepast = (m) => m.isShaderMaterial || m.isRawShaderMaterial || (m.onBeforeCompile && m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) || m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey;
  /** De opgegeven soort van het dichtstbijzijnde geregistreerde ding erboven (of null), en of het onder een wortel staat. */
  function herkomst(o) { let soort = null, reg = null, wortel = null, kind = o;
    for (let a = o; a; kind = a, a = a.parent) { if (!soort && a.userData.bundel?.soort) { soort = a.userData.bundel.soort; reg = a; } if (wortels.has(a)) { wortel = a; break; } }
    return { soort, reg, wortel, ding: reg ?? (wortel ? (kind === o ? o : kind) : o) }; }   // het ding: het geregistreerde object, anders het kind van de wortel
  // Een origineel verbergen: normaal met visible = false. Heeft de mesh zelf kinderen (een luik met latjes, een deur met een klink), dan zou
  // visible = false ook de kinderen verbergen, ook als die niet in de bundel zitten. Dan via de lagen (layers.mask = 0; lagen erven niet over).
  function verberg(l) { if (l.o.children.length) { l.viaLaag = true; l.o.layers.mask = 0; } else l.o.visible = false; }
  function toon(l) { if (l.viaLaag) { l.o.layers.mask = l.mask; l.viaLaag = false; } else l.o.visible = true; }
  // (13-12) stijf: de samengevoegde mesh hangt aan het ding zelf, dus als het hele ding onzichtbaar wordt (de robot verder dan 30 m, een hengel
  // die niemand vasthoudt) gaat hij vanzelf mee; alleen een onderdeel dat apart verdwijnt, moet uit de bundel
  function zichtbaarTot(o, root) { if (!root.parent) return false; for (let a = o.parent; a && a !== root; a = a.parent) if (!a.visible) return false; return true; }
  function zichtbaarBoven(o) { let a = o.parent; for (; a; a = a.parent) { if (!a.visible) return false; if (a === scene) return true; } return false; }   // false = uit de scene of een ouder onzichtbaar
  function geschikt(o, statisch = false) {   // statisch: met de hand aangemeld (registreer "statisch"): dan mag frustumCulled uit staan (de hengels op de steunen)
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.userData.bundelEigen) return false;
    if (!o.visible || !zichtbaarBoven(o)) return false;
    const m = o.material, g = o.geometry; if (!m || Array.isArray(m) || !g?.attributes?.position) return false;
    if (m.transparent || isAangepast(m) || o.renderOrder !== 0 || (!o.frustumCulled && !statisch) || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return false;
    if (Object.keys(g.morphAttributes).length || g.drawRange.start !== 0 || (g.drawRange.count !== Infinity && g.drawRange.count < (g.index ?? g.attributes.position).count)) return false;
    for (let a = o.parent; a; a = a.parent) if (a.isBone || a.isSkinnedMesh) return false;
    return true; }

  // ---------- sleutels ----------
  const attrSleutel = (g) => Object.keys(g.attributes).sort().map((n) => n + g.attributes[n].itemSize).join(",");
  const lagen = (o) => o.layers.mask;
  function sleutelVan(l) {
    const o = l.o, g = o.geometry, basis = `${l.cm.id}|${+l.cast}${+l.recv}|${l.mask}|${attrSleutel(g)}`, kbasis = l.kk ? `k${l.kk}|${+l.cast}${+l.recv}|${l.mask}` : basis;   // effen: alleen positie, normaal en kleur, dus de uv's tellen niet mee
    const herh = herhaalTel.get(`${g.id}|${basis}`) ?? 0, tri = (g.index ?? g.attributes.position).count / 3;
    // het vak: op het midden van het hele ding, zodat een ding altijd in één vak valt
    const d = l.ding, c = dingMidden(d), klein = dingMaat(d) < K.klein;
    if (herh >= K.herhaling && tri <= K.herhalingMaxTri && o.matrixWorld.determinant() > 0) { const hx = Math.floor(c.x / K.herhaalCel), hz = Math.floor(c.z / K.herhaalCel);
      return { sleutel: `H|${hx},${hz}|${+klein}|${g.id}|${basis}`, soort: "herhaling", klein }; }
    if (!K.samen) return null;
    const cx = Math.floor(c.x / K.cel), cz = Math.floor(c.z / K.cel);
    return { sleutel: `S|${cx},${cz}|${+klein}|${kbasis}`, soort: "samen", klein, oorsprong: new THREE.Vector3((cx + 0.5) * K.cel, 0, (cz + 0.5) * K.cel) }; }
  const maat = new WeakMap();
  function dingMaat(d) { let m = maat.get(d); if (m === undefined) { const b = new THREE.Box3().setFromObject(d), s = b.getSize(new THREE.Vector3()); m = b.isEmpty() ? 0 : Math.max(s.x, s.y, s.z); maat.set(d, m); } return m; }
  const midden = new WeakMap();
  function dingMidden(d) { let c = midden.get(d); if (!c) { const b = new THREE.Box3().setFromObject(d); c = b.isEmpty() ? d.getWorldPosition(new THREE.Vector3()) : b.getCenter(new THREE.Vector3()); midden.set(d, c); } return c; }
  const herhaalTel = new Map();

  // ---------- gelijke materialen (zelfdeMat) ----------
  // (13-12, snelheidsronde) Veel modellen krijgen bij het laden per onderdeel een eigen kopie van hetzelfde materiaal (zelfde naam, kleur en
  // textuur; de keuken in de duiventil: 40 onderdelen, 40 materialen). Dan kon er niets samen. Nu telt een materiaal dat in alles gelijk is
  // (soort, naam, elke instelling, dezelfde textuur-bron met dezelfde verschuiving) als hetzelfde: de samengevoegde mesh gebruikt het eerste.
  // Verandert het spel later één van die kopieën (of het eerste), dan ziet de wachter dat en gaat dat ding uit de bundel.
  const SLA_OVER = new Set(["uuid", "id", "version", "_listeners", "isMaterial", "type"]), sigVan = new WeakMap(), canonVan = new WeakMap(), canonen = new Map(), uniek = new WeakMap();
  const texSig = (t) => { if (t.isCanvasTexture || t.isVideoTexture || t.isRenderTargetTexture || t.isDataTexture || t.isFramebufferTexture || !t.source) { let u = uniek.get(t); if (!u) uniek.set(t, u = t.uuid); return "T" + u; }
    return `t${t.source.uuid}|${t.offset.x},${t.offset.y},${t.repeat.x},${t.repeat.y},${t.rotation},${t.center.x},${t.center.y}|${t.wrapS},${t.wrapT},${t.magFilter},${t.minFilter},${t.anisotropy}|${t.colorSpace}|${+t.flipY}|${t.channel}|${t.mapping}|${+t.premultiplyAlpha}|${+t.generateMipmaps}|${t.format},${t.type}|${t.matrixAutoUpdate ? "" : t.matrix.elements.join(",")}`; };
  function matSig(m) { let u = m.type + "|" + m.name;
    for (const k in m) { if (SLA_OVER.has(k)) continue; const w = m[k]; if (w === undefined || typeof w === "function" && k.startsWith("on") && w === THREE.Material.prototype[k]) continue;
      if (w === null || typeof w !== "object" && typeof w !== "function") u += "|" + k + "=" + w;
      else if (typeof w === "function") { let x = uniek.get(w); if (!x) uniek.set(w, x = Math.random().toString(36).slice(2)); u += "|" + k + "=f" + x; }
      else if (w.isColor) u += "|" + k + "=" + w.r + "," + w.g + "," + w.b;
      else if (w.isTexture) u += "|" + k + "=" + texSig(w);
      else if (w.isVector2 || w.isVector3 || w.isVector4 || w.isEuler || w.isMatrix3 || w.isMatrix4) u += "|" + k + "=" + w.toArray().join(",");
      else { try { u += "|" + k + "=" + JSON.stringify(w); } catch { let x = uniek.get(w); if (!x) uniek.set(w, x = Math.random().toString(36).slice(2)); u += "|" + k + "=o" + x; } } }
    return u; }
  /** Het materiaal waarmee m samen mag (het eerste gelijke), en zijn handtekening. */
  function canon(m) { if (!K.zelfdeMat || /glas/i.test(m.name)) return m;   /* glas: src/nacht.js laat elke kopie 's avonds los gloeien */ let c = canonVan.get(m); if (c) return c; const sg = matSig(m); sigVan.set(m, sg); c = canonen.get(sg); if (!c) canonen.set(sg, c = m); canonVan.set(m, c); return c; }

  // ---------- effen kleuren samen (kleur) ----------
  const KAART = ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap", "alphaMap", "bumpMap", "displacementMap", "lightMap", "envMap"];
  /** De klasse van een effen materiaal (alles behalve de kleur), of null als het niet mag. */
  function kleurKlasse(m) { if (!m || m.type !== "MeshStandardMaterial" || m.vertexColors || m.transparent || m.alphaTest || m.opacity !== 1 || /glas/i.test(m.name) || m.emissive.getHex() !== 0) return null;
    for (const k of KAART) if (m[k]) return null;
    return [m.side, m.roughness, m.metalness, m.flatShading, m.wireframe, m.fog, m.depthWrite, m.depthTest, m.colorWrite, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.envMapIntensity, m.toneMapped, m.shadowSide, m.dithering].join(","); }
  const klasMat = new Map();
  function kleurMat(kk, m0) { let m = klasMat.get(kk); if (!m) { m = m0.clone(); m.color.setRGB(1, 1, 1); m.vertexColors = true; m.name = "bundel-kleur"; klasMat.set(kk, m); } return m; }

  // ---------- samenvoegen ----------
  /** Voeg de meshes samen tot één geometrie in wereldmaat, verschoven naar `oorsprong` (dan blijft float32 nauwkeurig). */
  function voegSamen(lijst, oorsprong, root = null, kleur = false, alleenPos = false) {
    const g0 = lijst[0].o.geometry, namen = alleenPos ? ["position"] : kleur ? ["position", "normal"] : Object.keys(g0.attributes); let nv = 0, ni = 0;
    for (const l of lijst) { const g = l.o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const uit = new THREE.BufferGeometry(), arr = {};
    for (const n of namen) arr[n] = new Float32Array(nv * g0.attributes[n].itemSize);
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), kl = kleur ? new Float32Array(nv * 3) : null; let ov = 0, oi = 0;
    for (const l of lijst) { const o = l.o, g = o.geometry, pc = g.attributes.position.count;
      if (kl && !alleenPos) { const c = l.mat.color; for (let i = 0; i < pc; i++) { const j = (ov + i) * 3; kl[j] = c.r; kl[j + 1] = c.g; kl[j + 2] = c.b; } }   // de kleur van het eigen materiaal (lineair, zoals three hem ook gebruikt)
      if (root) relatief(o, root, M); else M.copy(o.matrixWorld); M.elements[12] -= oorsprong.x; M.elements[13] -= oorsprong.y; M.elements[14] -= oorsprong.z; N.getNormalMatrix(M); const spiegel = M.determinant() < 0;
      for (const n of namen) { const a = g.attributes[n], s = a.itemSize, d = arr[n];
        for (let i = 0; i < pc; i++) { const j = (ov + i) * s;
          if (n === "position") { v.fromBufferAttribute(a, i).applyMatrix4(M); d[j] = v.x; d[j + 1] = v.y; d[j + 2] = v.z; }
          else if (n === "normal") { v.fromBufferAttribute(a, i).applyMatrix3(N).normalize(); d[j] = v.x; d[j + 1] = v.y; d[j + 2] = v.z; }
          else if (n === "tangent") { v.set(a.getX(i), a.getY(i), a.getZ(i)).transformDirection(M); d[j] = v.x; d[j + 1] = v.y; d[j + 2] = v.z; d[j + 3] = a.getW(i) * (spiegel ? -1 : 1); }
          else for (let k = 0; k < s; k++) d[j + k] = k === 0 ? a.getX(i) : k === 1 ? a.getY(i) : k === 2 ? a.getZ(i) : a.getW(i); } }   // getX/Y/Z/W: ook voor verweven en genormaliseerde (gecomprimeerde) attributen
      if (g.index) { const ix = g.index; for (let t = 0; t < ix.count; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2); idx[oi++] = ov + a; idx[oi++] = ov + (spiegel ? c : b); idx[oi++] = ov + (spiegel ? b : c); } }
      else for (let t = 0; t < pc; t += 3) { idx[oi++] = ov + t; idx[oi++] = ov + t + (spiegel ? 2 : 1); idx[oi++] = ov + t + (spiegel ? 1 : 2); }
      ov += pc; }
    for (const n of namen) uit.setAttribute(n, new THREE.BufferAttribute(arr[n], g0.attributes[n].itemSize));
    if (kl && !alleenPos) uit.setAttribute("color", new THREE.BufferAttribute(kl, 3));
    uit.setIndex(new THREE.BufferAttribute(idx, 1)); uit.computeBoundingBox(); uit.computeBoundingSphere(); return uit; }

  function zetEigen(mesh, l, naam, ouder = scene) { mesh.name = naam; mesh.userData.bundelEigen = true; mesh.castShadow = l.cast; mesh.receiveShadow = l.recv; mesh.layers.mask = l.mask;
    if (spiegelReden) spiegelReden.set(mesh, (l.mask & (1 << SPIEGEL)) ? null : "bundel");   // src/water.js: de spiegelkeuze van de originelen houden, niet opnieuw laten kiezen
    ouder.add(mesh); }

  function bouw(gr) { tel.bouwTel = (tel.bouwTel ?? 0) + 1;   // (14-12) voor de meting: hoe vaak er (opnieuw) samengevoegd wordt
    if (gr.mesh) { gr.mesh.removeFromParent(); if (gr.soort === "herhaling") gr.mesh.dispose(); else gr.mesh.geometry.dispose(); gr.mesh = null; }
    const lijst = [...gr.leden]; for (const l of lijst) toon(l);
    if (lijst.length < 2) { gr.vuil = false; schaduwKoppel(gr); return; }   // één ding: het origineel is net zo goed
    const l0 = lijst[0]; gr.spiegel = !!(l0.mask & (1 << SPIEGEL));
    if (gr.soort === "samen") { const m = new THREE.Mesh(voegSamen(lijst, gr.oorsprong, null, !!gr.kk), gr.kk ? kleurMat(gr.kk, l0.mat) : l0.cm); m.position.copy(gr.oorsprong); m.updateMatrix(); m.matrixAutoUpdate = false; m.updateMatrixWorld(true); zetEigen(m, l0, "bundel:samen"); gr.mesh = m; }
    else if (gr.soort === "stijf") { if (!gr.root.parent) { gr.vuil = false; schaduwKoppel(gr); return; } gr.root.updateMatrixWorld(true); const m = new THREE.Mesh(voegSamen(lijst, NUL, gr.root, !!gr.kk), gr.kk ? kleurMat(gr.kk, l0.mat) : l0.cm); zetEigen(m, l0, "bundel:stijf", gr.root); gr.mesh = m; }
    else { const m = new THREE.InstancedMesh(l0.o.geometry, l0.cm, lijst.length); lijst.forEach((l, i) => m.setMatrixAt(i, l.o.matrixWorld)); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.computeBoundingBox(); m.matrixAutoUpdate = false; zetEigen(m, l0, "bundel:herhaling"); gr.mesh = m; }
    for (const l of lijst) verberg(l);
    gr.vuil = false; schaduwKoppel(gr); }

  // ---------- schaduw apart (schaduwApart) ----------
  // (13-12, snelheidsronde stap 1) Voor de schaduwkaart telt alleen de vorm, niet het materiaal. Per vak gaan alle samengevoegde meshes die schaduw
  // werpen (zelfde kant: voor-, achter- of dubbelzijdig) in één extra mesh die alleen in de schaduwkaart getekend wordt: een eigen laag (SCHADUWLAAG)
  // die alleen de schaduwcamera's zien. De samengevoegde meshes zelf werpen dan geen schaduw meer. Zelfde driehoeken, dus precies dezelfde schaduw,
  // maar per vak één opdracht in plaats van één per materiaal. Niet voor uitgesneden blad (alphaTest) of vervormde materialen: die blijven zelf werpen.
  const SCHADUWLAAG = 5, schaduwen = new Map(), schaduwMats = new Map();
  const schaduwMat = (kant) => { let m = schaduwMats.get(kant); if (!m) { m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: kant }); m.shadowSide = kant; m.name = "bundel-schaduw"; schaduwMats.set(kant, m); } return m; };
  // Een vak-materiaal met maar één ding (een muur, een vloer): dat origineel blijft zelf getekend, maar zijn schaduw gaat ook in de schaduwmesh
  // (het origineel werpt dan zelf geen schaduw meer; gaat het uit de bundel, dan krijgt het zijn schaduw terug).
  function schaduwKoppel(gr) {
    if (gr.schaduw) { gr.schaduw.groepen.delete(gr); gr.schaduw.vuil = true; gr.schaduw = null; }
    for (const l of gr.leden) if (l.eenSchaduw && (gr.mesh || gr.leden.size !== 1)) { l.o.castShadow = l.cast; l.eenSchaduw = false; }
    const een = !gr.mesh && gr.leden.size === 1 ? [...gr.leden][0] : null;
    if (!K.schaduwApart || gr.soort !== "samen" || !(gr.mesh || een)) return; const l0 = een ?? [...gr.leden][0], m = een ? een.mat : gr.mesh.material; if (!l0?.cast) return;
    if (een && (een.o.material !== een.mat || !een.o.visible || een.o.layers.mask !== een.mask)) return;
    if (m.alphaTest > 0 || m.alphaToCoverage || (m.displacementMap && m.displacementScale !== 0) || m.clippingPlanes?.length) return;
    const kant = m.shadowSide ?? ({ [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide })[m.side];
    const sl = `${gr.oorsprong.x},${gr.oorsprong.z}|${+gr.klein}|${kant}|${een ? een.mask : gr.mesh.layers.mask}`;
    let sc = schaduwen.get(sl); if (!sc) schaduwen.set(sl, sc = { sleutel: sl, kant, klein: gr.klein, oorsprong: gr.oorsprong, groepen: new Set(), mesh: null, vuil: true });
    sc.groepen.add(gr); sc.vuil = true; gr.schaduw = sc; if (een) { een.o.castShadow = false; een.eenSchaduw = true; } else gr.mesh.castShadow = false; }
  function bouwSchaduw(sc) { if (sc.mesh) { sc.mesh.removeFromParent(); sc.mesh.geometry.dispose(); sc.mesh = null; } sc.vuil = false;
    const lijst = []; for (const gr of sc.groepen) if (gr.mesh || gr.leden.size === 1) for (const l of gr.leden) lijst.push(l); if (!lijst.length) { schaduwen.delete(sc.sleutel); return; }
    const m = new THREE.Mesh(voegSamen(lijst, sc.oorsprong, null, false, true), schaduwMat(sc.kant)); m.position.copy(sc.oorsprong); m.updateMatrix(); m.matrixAutoUpdate = false; m.updateMatrixWorld(true);
    m.name = "bundel:schaduw"; m.userData.bundelEigen = true; m.castShadow = true; m.receiveShadow = false; m.layers.set(SCHADUWLAAG); if (spiegelReden) spiegelReden.set(m, "bundel"); scene.add(m); sc.mesh = m; }
  function schaduwBouw() { for (const sc of [...schaduwen.values()]) if (sc.vuil) bouwSchaduw(sc); }
  /** De schaduwcamera's moeten de laag zien (ook van lampen die later bijkomen, zoals de hoofdlamp 's avonds). */
  function schaduwLagen() { if (K.schaduwApart) scene.traverse((o) => { if (o.isLight && o.shadow?.camera && !o.shadow.camera.layers.isEnabled(SCHADUWLAAG)) o.shadow.camera.layers.enable(SCHADUWLAAG); }); }

  // ---------- opnemen en loslaten ----------
  function neemOp(o, ding, stijf = null) {
    const kk = K.kleur && !o.geometry.attributes.color && o.geometry.attributes.normal ? kleurKlasse(o.material) : null;
    const l = { o, ding, stijf, kk, kleur: o.material.color?.getHex(), geo: o.geometry, mat: o.material, cm: canon(o.material), cast: o.castShadow, recv: o.receiveShadow, mask: lagen(o), m: Float32Array.from((stijf ? relatief(o, stijf) : o.matrixWorld).elements), groep: null };
    const s = stijf ? { sleutel: `T|${stijf.id}|${l.kk ? "k" + l.kk : l.cm.id}|${+l.cast}${+l.recv}|${l.mask}|${l.kk ? "" : attrSleutel(o.geometry)}`, soort: "stijf" } : sleutelVan(l); if (!s) return;   // ?bundeloud: geen samenvoegen, dit ding blijft los
    let gr = groepen.get(s.sleutel); if (!gr) groepen.set(s.sleutel, gr = { sleutel: s.sleutel, soort: s.soort, root: stijf, kk: s.soort === "herhaling" ? null : kk, klein: s.klein, oorsprong: s.oorsprong, leden: new Set(), mesh: null, vuil: true });
    gr.leden.add(l); gr.vuil = true; l.groep = gr; leden.set(o, l);
    let di = dingen.get(ding); if (!di) dingen.set(ding, di = { root: ding, leden: new Set() }); di.leden.add(l); tel.gebundeld++; }
  function laatGaan(l) { if (l.eenSchaduw) { l.o.castShadow = l.cast; l.eenSchaduw = false; } const gr = l.groep; gr.leden.delete(l); gr.vuil = true; leden.delete(l.o); dingen.get(l.ding)?.leden.delete(l); toon(l); tel.losGelaten++; }

  /** Is dit gebundelde origineel nog hetzelfde als toen? Geeft de reden (voor rapport().redenen), of null. */
  function veranderd(l) { const o = l.o;
    if (l.viaLaag ? !o.visible : o.visible === !!l.groep.mesh) return "zichtbaar"; if (l.viaLaag && o.layers.mask !== 0) return "lagen"; if (o.material !== l.mat) return "materiaal"; if (l.cm !== l.mat && (matSig(l.mat) !== sigVan.get(l.mat) || matSig(l.cm) !== sigVan.get(l.mat))) return "materiaal"; if (l.kk && (l.mat.color.getHex() !== l.kleur || kleurKlasse(l.mat) !== l.kk)) return "kleur"; if (o.geometry !== l.geo) return "geometrie"; if (o.castShadow !== (l.eenSchaduw ? false : l.cast) || o.receiveShadow !== l.recv) return "schaduw"; if (!l.viaLaag && lagen(o) !== l.mask) return "lagen"; if (l.stijf ? !zichtbaarTot(o, l.stijf) : !zichtbaarBoven(o)) return "ouder";
    return zelfde((l.stijf ? relatief(o, l.stijf) : o.matrixWorld).elements, l.m) ? null : "verplaatst"; }

  // ---------- de eerste ronde: wat staat er ----------
  function verzamel(wortel, verplicht = false) { wortel.updateMatrixWorld(true);
    wortel.traverse((o) => { if (!o.isMesh || leden.has(o)) return; const h = herkomst(o);
      if (h.soort === "los" || h.soort === "ver" && !verplicht) return; if (h.soort === "herhaling") { dynNeem(o); return; }
      if (h.soort === "stijf") { if (geschikt(o, true)) kandidaat.push({ o, ding: h.reg, stijf: h.reg, m: Float32Array.from(relatief(o, h.reg).elements) }); return; }
      const st = h.soort === "statisch" || verplicht; if (!(h.wortel || st) || !geschikt(o, st)) return;
      kandidaat.push({ o, ding: h.ding, st, m: Float32Array.from(o.matrixWorld.elements) }); }); }
  function rondAf() {   // na WACHT seconden: wat al die tijd stilstond, gaat de bundel in
    const t0 = performance.now(); scene.updateMatrixWorld();
    const stil = kandidaat.filter((k) => geschikt(k.o, k.st) && zelfde((k.stijf ? relatief(k.o, k.stijf) : k.o.matrixWorld).elements, k.m));   // stijf: stil ten opzichte van het ding
    kandidaat.length = 0; herhaalTel.clear();
    for (const k of stil) { if (k.stijf) continue; const o = k.o, mk = `${o.geometry.id}|${canon(o.material).id}|${+o.castShadow}${+o.receiveShadow}|${o.layers.mask}|${attrSleutel(o.geometry)}`; herhaalTel.set(mk, (herhaalTel.get(mk) ?? 0) + 1); }
    for (const k of stil) neemOp(k.o, k.ding, k.stijf ?? null);
    // een vak met maar één exemplaar van een materiaal levert niets op: die gaan samen in een grover vak (grof × cel), ook per materiaal
    for (const [sl, gr] of [...groepen]) { if (gr.soort !== "samen" || gr.grof || gr.mesh || gr.leden.size !== 1) continue; const l = [...gr.leden][0]; groepen.delete(sl);
      const c = dingMidden(l.ding), G = K.cel * K.grof, gx = Math.floor(c.x / G), gz = Math.floor(c.z / G), sleutel = "G|" + gx + "," + gz + sl.slice(sl.indexOf("|", 2));
      let g2 = groepen.get(sleutel); if (!g2) groepen.set(sleutel, g2 = { sleutel, soort: "samen", grof: true, kk: gr.kk, klein: gr.klein, oorsprong: new THREE.Vector3((gx + 0.5) * G, 0, (gz + 0.5) * G), leden: new Set(), mesh: null, vuil: true });
      g2.leden.add(l); g2.vuil = true; l.groep = g2; }
    for (const gr of groepen.values()) if (gr.vuil) bouw(gr);
    schaduwBouw(); schaduwLagen();
    if (K.vrijGeven) geefVrij(); tel.bouwMs = Math.round(performance.now() - t0); tel.samen = [...groepen.values()].filter((g) => g.mesh && g.soort === "samen").length; tel.herhaling = [...groepen.values()].filter((g) => g.mesh && g.soort === "herhaling").length; tel.stijf = [...groepen.values()].filter((g) => g.mesh && g.soort === "stijf").length; }
  /** Originele geometrie die alleen nog door onzichtbare gebundelde meshes gebruikt wordt: de GPU-kopie mag weg (de CPU-kopie blijft voor raycast en botsen). */
  function geefVrij() { const gebruikt = new Set(); scene.traverse((o) => { if (!o.isMesh || !o.geometry) return; const l = leden.get(o); if (!l || !l.groep.mesh || l.groep.soort === "herhaling" || l.groep.soort === "stijf") gebruikt.add(o.geometry); });   // (16-12) stijf: kan later uit de bundel (een bellyboot in de steigertalk, "naad: verplaatst"); dan zou de geometrie opnieuw naar de videokaart moeten (hapering)
    for (const l of leden.values()) if (!gebruikt.has(l.geo)) l.geo.dispose(); }

  // ---------- herhaling van dingen die bewegen of later bijkomen ----------
  function dynNeem(o) { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.material.transparent || isAangepast(o.material)) return;
    const s = `${o.geometry.id}|${o.material.id}|${+o.castShadow}${+o.receiveShadow}|${o.layers.mask}`; let d = dynamisch.get(s);
    if (!d) dynamisch.set(s, d = { leden: new Set(), mesh: null, max: 0, l0: { cast: o.castShadow, recv: o.receiveShadow, mask: o.layers.mask, mat: o.material, geo: o.geometry } });
    d.leden.add(o); o.userData.bundelLagen = o.layers.mask; o.layers.mask = 0; }   // verborgen via de lagen: zichtbaar of niet blijft van het spel
  function dynStap() { for (const d of dynamisch.values()) { let n = 0;
      for (const o of d.leden) { if (!o.parent) { d.leden.delete(o); continue; } }
      if (d.leden.size > d.max) { d.max = Math.max(16, d.leden.size * 2); d.mesh?.removeFromParent(); d.mesh?.dispose(); const m = new THREE.InstancedMesh(d.l0.geo, d.l0.mat, d.max); m.frustumCulled = false; m.matrixAutoUpdate = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); zetEigen(m, d.l0, "bundel:dynamisch"); d.mesh = m; }
      for (const o of d.leden) { if (o.layers.mask) { o.userData.bundelLagen = o.layers.mask; o.layers.mask = 0; }   // src/water.js zet later zijn spiegellaag: overnemen en weer verbergen
        if (!o.visible || !zichtbaarBoven(o)) continue; o.updateWorldMatrix(true, false); d.mesh.setMatrixAt(n++, o.matrixWorld); }
      d.mesh.count = n; d.mesh.instanceMatrix.needsUpdate = true; } }

  // ---------- ver: pas tekenen (of laden) in de buurt ----------
  const vVer = new THREE.Vector3(), vVer2 = new THREE.Vector3();
  function verNeem(obj, o) { obj.updateWorldMatrix(true, false); verLijst.push({ obj, af: o.af ?? 40, licht: o.licht ?? null, laad: o.laad ?? null, bezig: false, geladen: !o.laad, p0: new THREE.Vector3().setFromMatrixPosition(obj.matrixWorld) }); }
  function verStap() { if (!camera) return; const c = camera.getWorldPosition(v.set(0, 0, 0)).clone();
    for (const e of verLijst) { const q = e.obj.matrixWorld.elements, p = vVer.copy(dingMidden(e.obj)).add(vVer2.set(q[12] - e.p0.x, q[13] - e.p0.y, q[14] - e.p0.z)), d = c.distanceTo(p);   // (13-12) ook als het ding verplaatst is (een potplant die je oppakt)
      if (e.laad && !e.geladen && !e.bezig && d < e.af * 1.25) { e.bezig = true; Promise.resolve(e.laad()).then((g) => { if (g && !g.parent) e.obj.add(g); e.geladen = true; e.bezig = false; }).catch(() => { e.bezig = false; }); }
      const dichtbij = d < (e.licht?.af ?? e.af); e.obj.visible = d < e.af && (!e.licht || dichtbij); if (e.licht) e.licht.obj.visible = !dichtbij && d < e.af; }
    // stap 6: vakken verder dan af (kleine dingen: afKlein) niet tekenen, ook niet in de schaduw en de spiegeling
    // en (telefoon) in de spiegeling dezelfde grens als src/water.js voor losse dingen: klein 35 m, groot 90 m (KEUS.dicht / verDicht)
    const sp = K.spiegelAf && spiegelKeus && spiegelKeus.dicht < Infinity ? spiegelKeus : null;
    if (K.af < Infinity || K.afKlein < Infinity || sp) for (const gr of groepen.values()) { const m = gr.mesh; if (!m || gr.soort === "stijf") continue; const grens = gr.klein ? Math.min(K.af, K.afKlein) : K.af;
      let d; if (gr.soort === "samen") { const s = m.geometry.boundingSphere; d = c.distanceTo(v.copy(s.center).add(m.position)) - s.radius; } else { if (!m.boundingSphere) m.computeBoundingSphere(); const s = m.boundingSphere; d = c.distanceTo(s.center) - s.radius; }
      m.visible = d < grens;
      if (sp && gr.spiegel) { if (d < (gr.klein ? sp.dicht : sp.verDicht)) m.layers.enable(SPIEGEL); else m.layers.disable(SPIEGEL); } }
    if (K.af < Infinity || K.afKlein < Infinity) for (const sc of schaduwen.values()) { const m = sc.mesh; if (!m) continue; const s = m.geometry.boundingSphere; m.visible = c.distanceTo(v.copy(s.center).add(m.position)) - s.radius < (sc.klein ? Math.min(K.af, K.afKlein) : K.af); }
    if (K.binnen) binnenStap(c); }

  // ---------- binnen: inrichting pas tekenen als je in de buurt bent (binnen, telefoon) ----------
  // (13-12, snelheidsronde stap 5) De keuken in de duiventil en de kamers van de gîtes staan vol losse spullen die niet samen kunnen (doorzichtig,
  // elk een eigen textuur): ± 100 tekenopdrachten, ook als je ze van buiten door de muren heen niet ziet. Wat binnen staat (K.binnen.test: in een
  // kamer of de toren) en klein is, wordt alleen tijdens het tekenen even verborgen als de camera verder dan K.binnen.af weg is; het spel zelf
  // merkt er niets van (voor/na om renderer.render, zichtbaar blijft van het spel). Elke 3 s wordt opnieuw gekeken wat er binnen staat.
  const binnenLijst = [], binnenWeg = []; let binnenT = 0; const bDoos = new THREE.Box3(), bMaat = new THREE.Vector3(), bMid = new THREE.Vector3();
  function binnenZoek() { if (!K.binnen) return; binnenLijst.length = 0; const memo = new Set();
    scene.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.userData.bundelEigen || leden.get(o)?.groep.mesh || memo.has(o)) return;
      for (let a = o.parent; a; a = a.parent) if (a.isBone || a.isSkinnedMesh) return;   // aan iemand vast (in de hand)
      const g = o.geometry; if (!g?.attributes?.position) return; if (!g.boundingBox) g.computeBoundingBox(); bDoos.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
      if (bDoos.isEmpty()) return; bDoos.getSize(bMaat); if (Math.max(bMaat.x, bMaat.y, bMaat.z) > K.binnen.maat) return; bDoos.getCenter(bMid);
      if (K.binnen.test(bMid)) binnenLijst.push({ o, c: bMid.clone(), p: new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), weg: false }); }); }
  function binnenStap(c) { for (const e of binnenLijst) { const q = v.setFromMatrixPosition(e.o.matrixWorld), x = e.c.x + q.x - e.p.x, y = e.c.y + q.y - e.p.y, z = e.c.z + q.z - e.p.z;
      e.weg = Math.hypot(x - c.x, y - c.y, z - c.z) > K.binnen.af && K.binnen.test(v.set(x, y, z)); } }

  // ---------- glas zonder transmissie-pas (geenTransmissie) ----------
  let glasT = 0; const glasGezien = new WeakSet();
  function glasWeg() { scene.traverse((o) => { if (!o.material) return; for (const m of [o.material].flat()) { if (!m || glasGezien.has(m)) continue; glasGezien.add(m);
    if (!(m.transmission > 0)) continue; const t = m.transmission; m.transmission = 0; m.transparent = true; m.opacity = Math.min(m.opacity, 1 - 0.7 * t); m.depthWrite = false; m.needsUpdate = true; tel.glas = (tel.glas ?? 0) + 1; } }); }

  // ---------- de wachter: elk beeld een stukje nalopen ----------
  let dingLijst = null;
  function wachter() { if (!dingLijst || kijkI >= dingLijst.length) { dingLijst = [...dingen.values()]; kijkI = 0; }
    for (let n = 0; n < K.kijk && kijkI < dingLijst.length; n++, kijkI++) { const di = dingLijst[kijkI]; let weg = false;
      for (const l of di.leden) { const r = veranderd(l); if (r) { weg = true; tel.redenen[r] = (tel.redenen[r] ?? 0) + 1; tel.laatste = (l.o.name || l.ding.name || l.o.type) + ": " + r + (r === "ouder" ? " (" + (() => { for (let x = l.o.parent; x; x = x.parent) if (!x.visible) return x.name || x.type; return l.o.parent ? "niet in de scene" : "geen ouder"; })() + ")" : ""); break; } }
      if (weg) { const st = [...di.leden][0]?.stijf; for (const l of [...di.leden]) laatGaan(l); dingen.delete(di.root); tel.wachter++;
        } }   // (Bob 15-12) wat eenmaal bewoog, blijft voortaan los: niet opnieuw samenvoegen (dat gaf telkens een hapering, "bundel 23" in de meting)   // een stijf ding (de molen in een hand die even draait): later opnieuw proberen
    for (let i = terug.length - 1; i >= 0; i--) if (tijd >= terug[i].t) { const { root } = terug.splice(i, 1)[0]; if (root.parent && root.userData.bundel?.soort === "stijf") { if (!root.visible || !zichtbaarBoven(root)) terug.push({ root, t: tijd + K.terug }); else { verzamel(root, true); rondAfNa = tijd + 1; } } }
    for (const gr of groepen.values()) if (gr.vuil) bouw(gr); schaduwBouw(); }

  const B = {
    K, tel, groepen, leden,
    /** Elk beeld aanroepen (vóór renderer.render). camera: de camera waarvoor "ver" gemeten wordt. */
    stap(dt, cam) { if (cam) camera = cam; tijd += dt;
      if (kandidaat.length && tijd >= rondAfNa) rondAf(); else if (!kandidaat.length) wachter();
      if (dynamisch.size) dynStap();
      if ((afT -= dt) <= 0) { afT = K.afElke; verStap(); }
      if (K.geenTransmissie && (glasT -= dt) <= 0) { glasT = 2; glasWeg(); }
      if (!kandidaat.length && (binnenT -= dt) <= 0) { binnenT = 3; schaduwLagen(); if (K.binnen) binnenZoek(); } },
    /** (13-12) Vlak voor en na renderer.render(scene, camera) van het gewone beeld: de inrichting ver weg even verbergen (zie "binnen"). */
    voor() { for (const e of binnenLijst) if (e.weg && e.o.visible) { e.o.visible = false; binnenWeg.push(e.o); } },
    na() { for (const o of binnenWeg) o.visible = true; binnenWeg.length = 0; },
    registreer(obj, o) {
      if (o.soort === "los") { for (const l of [...leden.values()]) { for (let a = l.o; a; a = a.parent) if (a === obj) { laatGaan(l); break; } } return; }
      if (o.soort === "ver") { verNeem(obj, o); return; }
      if (o.soort === "stijf" && o.af) verNeem(obj, o);   // (13-12) stijf én pas tekenen in de buurt (de zwembadrobot op de telefoon)
      if (o.soort === "herhaling") { obj.traverse((x) => { if (x.isMesh) dynNeem(x); }); return; }
      if (o.soort === "stijf" && (!obj.visible || !zichtbaarBoven(obj))) { terug.push({ root: obj, t: tijd + K.terug }); return; }   // nu verborgen (een molen die niemand vasthoudt): later
      verzamel(obj, true); rondAfNa = Math.max(K.wacht, tijd + 1); },   // statisch: na een seconde stilstand mee
    /** Haal één ding (en alles eronder) uit de bundel, bv. vlak voordat het spel het oppakt. */
    los(obj) { B.registreer(obj, { soort: "los" }); obj.userData.bundel = { soort: "los" }; },
    /** Alles terug zoals het was (voor een vergelijking of als er iets misgaat). */
    ontbundel() { for (const l of [...leden.values()]) laatGaan(l); for (const gr of groepen.values()) bouw(gr); groepen.clear(); dingen.clear(); for (const sc of schaduwen.values()) { sc.mesh?.removeFromParent(); sc.mesh?.geometry.dispose(); } schaduwen.clear();
      for (const d of dynamisch.values()) { for (const o of d.leden) o.layers.mask = o.userData.bundelLagen ?? 1; d.mesh?.removeFromParent(); d.mesh?.dispose(); } dynamisch.clear();
      for (const e of verLijst) { e.obj.visible = true; if (e.licht) e.licht.obj.visible = false; } verLijst.length = 0; huidig = null; },
    /** Wat er gebundeld is: aantallen voor de meetscripts. */
    rapport() { let samen = 0, herh = 0, stijf = 0, orig = 0, zicht = 0; for (const gr of groepen.values()) { if (!gr.mesh) continue; orig += gr.leden.size; if (gr.mesh.visible) zicht++; if (gr.soort === "samen") samen++; else if (gr.soort === "stijf") stijf++; else herh++; }
      return { ...tel, binnen: binnenLijst.length, binnenWeg: binnenLijst.filter((e) => e.weg).length, samen, herhaling: herh, stijf, schaduw: [...schaduwen.values()].filter((x) => x.mesh).length, bundelZichtbaar: zicht, origineelInBundel: orig, dynamisch: dynamisch.size, ver: verLijst.length, wachtend: kandidaat.length, terug: terug.filter((t) => t.root.visible && zichtbaarBoven(t.root)).length }; },   // terug: stijve dingen die zichtbaar zijn en straks (opnieuw) gebundeld worden
  };
  huidig = B;
  for (const w of wortels) verzamel(w);
  for (const obj of wachtrij.splice(0)) B.registreer(obj, obj.userData.bundel);
  scene.traverse((o) => { const b = o.userData.bundel; if (b?.soort === "ver" && !verLijst.some((e) => e.obj === o)) verNeem(o, b); });   // met de hand gezet (userData.bundel) in plaats van registreer()
  if (K.wacht <= 0) rondAf();
  return B;
}
