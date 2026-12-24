// Steigertalk (PLAN §14): met z'n vieren op de middelste steiger, elk met zijn eigen drank (Wim een Fristi), en slap lullen.
// Ondertussen ligt er een hengel uit met levend aas en een Deeper Pro (werpsonar, CHIRP) aan de lijn; het sonarbeeld zie je
// op een iPad die aan de steiger vastzit. Komt er een meerval op het aasvisje af, dan zie je dat op de iPad (grote boog,
// het visje wordt onrustig); pakt hij, dan gaat de beetmelder af en sla je aan: je staat op en drilt hem vanaf de steiger.
// Starten kan vanaf elke plek (de knop 🍺). Samen spelen met een chatbox volgt (PLAN §14, server nodig).
import * as THREE from "three";
import { V, bereik, tussen, afstandXZ } from "./wiskunde.js";
import { Chirp } from "./chirp.js";
import { Aasgedrag } from "./meerval.js";
import { HOUDING, legInHand, elleboogHengel, maakLijn, spanLijn, LIJN, maakMelder } from "./hengel.js";   // Wim houdt de hengel vast (lokaal 1-12, S18); de lijn en de beetmelder zijn die van elke visplek (opruimen 2-12)
import { zetOpStoel, voetenStap } from "./zitten.js";   // de billen óp de zitting van de stoel (lokaal 2-12, R30)
import { maakRookWijn } from "./rookwijn.js";   // (Bob 5-12) Jan en Nicole: sigaretten bietsen, wijn, van de stoel vallen, boeren en scheten

// Verhalen op de steiger (lokaal 30-11, Paul): af en toe vertelt iemand iets, regel voor regel in de chatbox (W.zeg, zoals een bericht van een
// andere speler). Eén verhaal per steigertalk, na een halve tot een hele minuut. Alleen tekst: er verandert niets aan het spel.
const VERHALEN = [
  { wie: "jan", regels: [   // Jan, de buurman (hij en Nicole wonen hier): hij kan levend aas regelen
    "Jongens, met dat ene visje aan die hengel vangen jullie niks. Levend aas kan ik regelen, hoor.",
    "Ik ken hier in het dorp iemand met een vijver vol voorntjes en kleine brasem.",
    "Zeg maar hoeveel. Ik haal ze in een emmer met een pompje erop, dan leven ze nog als ze hier zijn.",
    "Maar die eerste grote meerval wil ik wel even vasthouden voor de foto, hè.",
  ] },
];

/**
 * opties: dom, W, scene, fys (losse spullen), leven, geluid, vb (de vissen), maakHengel (lange hengel met molen),
 * drank: { fles, blik } (modellen), mensen() -> [paul, dave, bob, wim, jan, nicole] ({ m, g, naam }), laadModel(pad) -> scene,
 * fx (src/effecten.js: rook), bewoner: { mag(w): mag Jan of Nicole nu bij de steigertalk komen zitten, terug(w): na afloop weer zijn eigen gang }
 */
export async function maakSteigertalk({ camera = null, dom, W, scene, fys, leven, geluid, vb, maakHengel, drank, mensen, laadModel, kippen = null, fx = null, bewoner = null }) {
  const SM = dom.steigers.find((s) => s.naam === "midden"), D = dom.groep, DEK = SM.dek;
  const lok = (x, y, z) => D.localToWorld(V(x, y, z));
  const waterKant = lok(0, 0, 1).sub(lok(0, 0, 0)).setY(0).normalize(), yawWater = Math.atan2(waterKant.x, waterKant.z);
  // vier plekken op een rij aan de waterkant van de middelste steiger; (Bob 5-12) met Jan of Nicole erbij vijf (Paul schuift een plek op, Jan of Nicole
  // zit tussen Paul en Dave in: die geven de sigaretten), met allebei zes; dan iets dichter op elkaar (de emmer bij de hengelsteun staat rechts)
  const RIJ = { 4: [-2.1, -0.85, 0.4, 1.65], 5: [-2.95, -1.85, -0.75, 0.35, 1.45], 6: [-3.4, -2.3, -1.2, -0.1, 1.0, 2.1] };   // (Bob 5-12) bij vijf 1,1 m uit elkaar: Paul zit dan niet onder de boom achter de camera
  const rij = (n) => RIJ[n].map((lx) => { const p = lok(SM.x + lx, DEK, SM.z0 + 1.55); p.y = W.opSteiger(p.x, p.z) ?? DEK; return p; });   // het verhoogde deel is hoger
  let plekken = rij(4);
  const midden = plekken[1].clone().lerp(plekken[2], 0.5), M0 = midden;   // de stoelen: de dichtstbijzijnde bij dit midden; de camera kijkt naar het midden van de rij (T.midden)

  // ---------- de hengel met levend aas en de Deeper ----------
  const steun = lok(SM.x + 2.9, DEK, SM.z0 + 2.15), deeperPlek = steun.clone().addScaledVector(waterKant, 22).add(lok(1, 0, 0).sub(lok(0, 0, 0)).multiplyScalar(4)).setY(0);
  const hengel = maakHengel(); hengel.g.visible = false;
  const stok = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 8), new THREE.MeshStandardMaterial({ color: "#1a1b1d", metalness: 0.5, roughness: 0.4 })); stok.position.copy(steun).add(V(0, 0.6, 0)); stok.visible = false; scene.add(stok);
  // de Deeper Pro: een bol van 6,5 cm, donker met een groene band; hij drijft
  const deeper = new THREE.Group(); { const bol = new THREE.Mesh(new THREE.SphereGeometry(0.0325, 24, 16), new THREE.MeshStandardMaterial({ color: "#16191d", roughness: 0.35 })); deeper.add(bol);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.0326, 0.004, 8, 32), new THREE.MeshStandardMaterial({ color: "#2fbf5b", roughness: 0.4 })); band.rotation.x = Math.PI / 2; deeper.add(band); }
  deeper.position.copy(deeperPlek); deeper.visible = false; scene.add(deeper);
  const lijn = maakLijn(scene), melder = maakMelder(geluid);
  // de iPad aan een stok op de steiger, schuin naar de stoelen; het scherm is de CHIRP van de Deeper
  const ipadPlek = lok(SM.x + 0.4, DEK + 0.22, SM.z0 + 2.3);   // op het verhoogde deel
  const paal = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.05, 8), stok.material); paal.position.copy(ipadPlek).add(V(0, 0.52, 0)); paal.visible = false; scene.add(paal);
  const sonar = document.createElement("canvas"); sonar.width = 660; sonar.height = 455; const chirp = new Chirp(sonar), tex = new THREE.CanvasTexture(sonar); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false;
  const ipad = (await laadModel("meubels/ipad.glb")).clone(true), ipadG = new THREE.Group(), liggend = new THREE.Group(); liggend.add(ipad); ipadG.add(liggend); ipad.rotation.x = Math.PI / 2; liggend.rotation.z = Math.PI / 2; /* rechtop en liggend, het scherm naar de stoelen */
  // het scherm: de sonar op het glas (het model heeft geen los scherm), 22,5 × 15,5 cm, net voor de voorkant
  { const b = new THREE.Box3().setFromObject(liggend); tex.flipY = true; const scherm = new THREE.Mesh(new THREE.PlaneGeometry(0.225, 0.155), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scherm.position.set((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, b.max.z + 0.0008); ipadG.add(scherm); }
  ipadG.position.copy(ipadPlek).add(V(0, 1.12, 0)); ipadG.rotation.set(0, yawWater + Math.PI, 0, "YXZ"); ipadG.rotateX(-0.25); ipadG.visible = false; scene.add(ipadG);
  const aas = new Aasgedrag();

  // ---------- meppen (Paul 2-12: "We moeten ze dan ook kunnen meppen") ----------
  // Wie zit, geeft een kip op de madentafel (src/madentafel.js, achter de rij) of vlak bij hem een mep, aan beide kanten (lokaal 2-12: eerst alleen links,
  // en het tafeltje staat tussen Paul en Dave, dus had alleen Paul hem links en mepte geen enkele bot ooit). Een kip links: met de vrije linkerhand
  // (de drank zit rechts; Wim is linkshandig en slaat ook links, de hengel ligt dan even op de steun). Een kip rechts: met de drankhand, de drank blijft
  // in de hand en rechtop (een snelle mep met de rug van de hand; eerst de drank wisselen duurt langer dan de kip blijft staan, en zittend reik je met
  // links niet 1 m naar rechts). Niet midden in een slok (de drank is dan opgeheven). Wim mept rechts met zijn Fristi en houdt de hengel links vast.
  // De kip vliegt kakelend weg (kippen.trap, zoals slaan in vrij rondlopen, src/vechten.js) en komt later vanzelf terug. Jij met de knop (de vuist),
  // de bots af en toe als er een kip op het blad staat.
  const MEP = { reik: 1.25, duur: 0.55, kracht: 0.5, bot: 0.06 };   // reik = vanaf de schouder (m); bot = kans per seconde dat een bot mept
  const links = (w) => V(Math.cos(w.g.rotation.y), 0, -Math.sin(w.g.rotation.y));
  /** Aan welke kant van w ligt punt p: "L" of "R" (gemeten vanaf het midden van zijn heup, dus ook achter of voor hem). */
  const kantVan = (w, p) => { const h = w.g.position, lw = links(w); return (p.x - h.x) * lw.x + (p.z - h.z) * lw.z >= 0 ? "L" : "R"; };
  /** Is de drankhand bezig (een slok of proost: de drank zit hoger dan in rust, voor de buik)? */
  const drinkt = (w) => !!w.eigen && w.eigen.position.y - w.m.plek("DEF-hips").y > 0.4;
  const kipBij = (w, welke = null) => { if (!kippen || !w?.zit || !w.m.plek) return null; const sch = { L: w.linksBezig ? null : w.m.plek("DEF-upper_armL"), R: drinkt(w) ? null : w.m.plek("DEF-upper_armR") };   /* linksBezig: een sigaret of het pakje (src/rookwijn.js) */ let b = null, bd = MEP.reik;
    for (const k of kippen.lijst) { if (k.vlucht || k.nat || !k.g.visible || (welke && !welke(k))) continue; const s = sch[kantVan(w, k.g.position)]; if (!s) continue;
      const d = afstandXZ(k.g.position, s); if (d < bd) { bd = d; b = k; } } return b; };   // vanaf de schouder aan de kant van de kip
  const opBlad = (k) => k.actie?.fase === "op";
  function mep(w, welke = null) { if (w.mep || !w.zit) return false; const k = kipBij(w, welke); if (!k) return false; w.mep = { t: 0, k, raak: false, hand: kantVan(w, k.g.position) }; geluid.speel("zwiep", { gain: 0.6, rate: tussen(0.95, 1.15) }); return true; }
  /** Na leven.stap: de arm aan de kant van de kip haalt uit (omhoog, dan neer op de kip, dan terug), en op het moment van raken vliegt de kip weg.
   *  Met de drankhand (rechts) gaat de drank mee, rechtop in de hand (leven.inHand, opruimen 2-12; eerst een eigen som: de stand t.o.v. het handbot en dan
   *  om de palm rechtop gedraaid; alleen het handbot volgen kantelde hem 40-45°: bier eruit). leven.stap zet hem het volgende beeld weer op zijn rustplek. */
  function stapMep(w, dt) { const M = w.mep, H = M.hand ?? "L", f = (M.t += dt) / MEP.duur; if (f >= 1) { w.mep = null; return; }
    const s = w.m.plek("DEF-upper_arm" + H), kp = M.k.g.position, naar = V(kp.x - s.x, 0, kp.z - s.z).normalize(), opzij = links(w).multiplyScalar(H === "L" ? 1 : -1);
    const rust = s.clone().add(V(0, -0.4, 0)).addScaledVector(naar, 0.15), hoog = s.clone().add(V(0, 0.3, 0)).addScaledVector(naar, 0.2), raak = V(kp.x, kp.y + 0.22, kp.z);
    const hand = f < 0.35 ? rust.lerp(hoog, f / 0.35) : f < 0.55 ? hoog.lerp(raak, (f - 0.35) / 0.2) : raak.lerp(rust, (f - 0.55) / 0.45);
    w.m.arm(H, hand, V(0, -1, 0).addScaledVector(opzij, 0.7));
    if (H === "R" && w.eigen && w.eigen.parent === scene) leven.inHand(w.m, w.eigen, { yaw: w.g.rotation.y });   // de drank gaat mee, rechtop in de hand met de greep (src/leven.js inHand)
    if (!M.raak && f >= 0.55) { M.raak = true; const n = kippen.trap(V(s.x, 0, s.z), naar, MEP.reik + 0.3, MEP.kracht); if (n) { geluid.speel("boef", { gain: 0.6, rate: tussen(0.9, 1.05) }); kippen.geluid?.("kakel"); } } }

  const T = { aan: false, wie: [], stoelen: [], dranken: [], aasD: 3, onrust: 0, t: 0 };
  const RW = await maakRookWijn({ W, scene, leven, geluid, fx, laadModel, zitWeer: (w) => { const i = T.wie.indexOf(w); if (i >= 0) zetZitten(w, plekken[T.zitIndex.get(w)], T.stoelen[T.zitIndex.get(w)]); } });

  function zetZitten(w, p, stoel) {
    w.g.visible = true; w.g.position.copy(p); w.g.rotation.set(0, yawWater, 0); w.m.zet("zitten", 1, 0, true); w.m.mixer.update(0.01);   /* direct: de heup wordt hierna gemeten (lokaal 30-11) */ w.zit = true; w.houding = null;
    // op de stoel: de billen op de zitting zoals gemeten op stoel en lijf (lokaal 2-12, R30). Eerst ging de heup naar het midden van de plek op 54 cm:
    // Wim zat dan vóór de zitting van de klapstoel, met de rugleuning door zijn lijf. Zonder stoel (te weinig stoelen) de terugval van zetOpStoel zelf (een plek zonder zitting).
    // (Bob 6-12 "ik heb alle stoelen weggehaald, ze zweven nu alle drie") zonder stoel geen zitten in de lucht: dan staat hij op zijn plek op de steiger.
    if (stoel) { zetOpStoel(w, stoel, yawWater, W.vloer); w.staat = false; } else { w.zit = false; w.staat = true; w.m.zet("staan", 1, 0, true); w.g.position.set(p.x, W.vloer(p.x, p.z), p.z); }
  }
  /** (Bob 6-12) w zit op een stoel van de steigertalk: wat src/stoelwater.js nodig heeft. Terug uit de Lot: via achter de rij naar zijn plek,
   *  met een nieuwe drank, en staan (zijn stoel drijft); zet iemand er een stoel neer, dan gaat hij zitten. */
  function zitter(w) { const i = T.zitIndex?.get(w), d = T.stoelen[i];
    return { w, d, speler: w === T.speler && !T.wie.includes(w) ? true : false,
      route: () => { const p = plekken[i], achter = (q) => { const r = q.clone().addScaledVector(waterKant, -0.75); r.y = W.vloer(r.x, r.z); return r; }; return [achter(w.g.position), achter(p), p.clone()]; },
      klaar: (x) => { if (!T.aan || !T.wie.includes(x)) { x.staat = false; if (["jan", "nicole"].includes(x.m.naam)) bewoner?.terug?.(x); else W.naTalk?.(x); return; }   /* de steigertalk is intussen afgelopen: terug naar zijn eigen plek */
        const p = plekken[i]; x.g.position.set(p.x, W.vloer(p.x, p.z), p.z); x.g.rotation.set(0, yawWater, 0); x.zit = false; x.staat = true; x.m.zet("staan");
        let dr = RW.drank(x); if (!dr) { dr = (x.m.naam === "wim" ? drank.blik : drank.fles).clone(true); dr.traverse((o) => { if (o.isMesh) o.castShadow = true; }); dr.visible = true; scene.add(dr); } T.dranken.push(dr); x.eigen = dr; x.klets = x !== T.speler; } }; }
  /** (Bob 6-12) staat zijn stoel nog onder hem? Niet als hij weg is, opgepakt, omgevallen of meer dan 35 cm verschoven (een schop). */
  const stoelGoed = (d, p) => !!d && fys.dingen.includes(d) && fys.vast !== d && Math.hypot(d.body.position.x - p.x, d.body.position.z - p.z) < 0.35 && (() => { const q = d.body.quaternion; return 1 - 2 * (q.x * q.x + q.z * q.z) > 0.8; })();
  return {
    get aan() { return T.aan; },
    get beet() { return melder.aan; },
    /** (voor de test) een meerval pakt het aasvisje */
    testBeet() { melder.start({ soort: "Meerval", lengte: 1.7 }); },
    get ipad() { return ipadG; },
    /** (Bob 5-12) Jan en Nicole: sigaretten, wijn, vallen, boeren en scheten (src/rookwijn.js), voor de tests */
    get rw() { return RW; },
    get wie() { return T.wie; },
    /** (voor de test) de stoelen van de steigertalk, in de volgorde van de plekken */
    get stoelen() { return T.stoelen; },
    /** Iedereen naar de steiger: vier stoelen op een rij, iedereen gaat zitten met zijn drank. */
    begin(speler) {
      RW.stop(); T.aan = true; T.t = 0; melder.stop(); T.geluidT = tussen(2, 4); /* (Bob 4-12) meteen een lach bij het begin */ T.verhaal = { v: VERHALEN[Math.floor(Math.random() * VERHALEN.length)], i: 0, wacht: tussen(30, 60) };
      // wie er zitten: de vier Cocks, en Jan of Nicole als je die speelt; als bewoner komt Jan of Nicole soms ook (Bob 5-12; kans in gedrag.json steigertalk.bewoner_kans)
      const G = W.gedrag?.steigertalk ?? {}, alle = mensen(), cocks = alle.filter((w) => ["paul", "dave", "bob", "wim"].includes(w.m.naam));
      const erbij = (opt) => alle.filter((w) => ["jan", "nicole"].includes(w.m.naam) && (w === speler || (!w.extern && (opt?.[w.m.naam] ?? Math.random() < (G.bewoner_kans?.[w.m.naam] ?? 0.4)) && (bewoner?.mag?.(w) ?? true))));
      const bw = erbij(this.erbijTest); this.erbijTest = null;
      T.wie = [...cocks, ...bw]; T.speler = speler; for (const w of bw) w.opTalk = true;
      const volg = bw.length ? [cocks[0], ...bw, ...cocks.slice(1)] : cocks;   // Paul, dan Jan en/of Nicole, dan Dave, Bob en Wim
      plekken = rij(volg.length); T.zitIndex = new Map(volg.map((w, i) => [w, i]));
      T.midden = plekken.reduce((m, p) => m.add(p), V(0, 0, 0)).multiplyScalar(1 / plekken.length).setY(midden.y); T.afstand = 3.6 + (plekken.length - 4) * 0.25;   // de camera kijkt naar het midden van de rij, en staat bij vijf of zes stoelen iets verder terug
      // de stoelen: de vier losse stoelen die het dichtst bij de middelste steiger staan
      const stoelen = fys.dingen.filter((d) => /stoel/.test(d.soort) && d.soort !== "adirondack" && !d.nat && fys.vast !== d)   /* (Bob 6-12) niet een stoel die in de Lot drijft */.sort((a, b) => a.body.position.distanceTo(midden) - b.body.position.distanceTo(midden)).slice(0, plekken.length);
      if (fys.vast) fys.laatLos(false, 0);
      stoelen.forEach((d, i) => { const p = plekken[i]; d.body.position.set(p.x, p.y + 0.001, p.z);   /* op het dek (eerst 2 cm erboven: de waakhond zag de stoelen zweven; lokaal 2-12) */ const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yawWater); d.body.quaternion.set(q.x, q.y, q.z, q.w); d.body.velocity.setZero(); d.body.angularVelocity.setZero(); d.body.type = 4; d.body.sleep(); /* 4 = kinematisch, zoals src/zitten.js: de stoel blijft onder je staan (lokaal 2-12) */ });
      T.stoelen = stoelen; for (const d of stoelen) fys.meld?.(d);   // (Bob 6-12) samen spelen: de anderen zien de stoelen ook in de rij (anders zat een echte speler bij hen in de lucht)
      // iedereen zit, met zijn eigen drank (Wim een Fristi)
      T.dranken.forEach((d) => d.removeFromParent()); T.dranken = [];
      T.wie.forEach((w) => { if (w.extern || W.stoelWater?.heeft(w)) return;   /* (Bob 6-12) wie nog in de Lot ligt, komt zelf terug (src/stoelwater.js) */ const i = T.zitIndex.get(w); zetZitten(w, plekken[i], stoelen[i]); /* ieder zijn vaste stoel */
        let d = RW.drank(w);   // Jan rode wijn uit de fles, Nicole een glas witte wijn (src/rookwijn.js)
        if (!d) { d = (w.m.naam === "wim" ? drank.blik : drank.fles).clone(true); d.traverse((o) => { if (o.isMesh) o.castShadow = true; }); d.visible = true; /* het voorbeeld (W.drankModel) is een kopie van de verborgen tafeldrank: zonder dit hield iedereen een onzichtbare fles vast (lokaal 30-11) */ scene.add(d); }
        T.dranken.push(d); w.eigen = d; w.klets = w !== speler; });
      RW.begin(T.wie.filter((w) => !w.extern));
      // de hengel ligt uit
      for (const o of [stok, deeper, lijn, paal, ipadG]) o.visible = true; hengel.g.visible = true;
    },
    /** (Bob 6-12) wie er nu op een stoel van de steigertalk zit, voor een schop (src/stoelwater.js): [{ w, d, route, klaar }]. */
    zitters() { if (!T.aan) return []; const l = []; for (const w of T.wie) { if (w.extern || !w.zit || w.valt) continue; const i = T.zitIndex?.get(w), d = T.stoelen[i]; if (d) l.push(zitter(w)); } return l; },
    /** De zitter van w (ook voor jezelf als een ander jouw stoel schopt). */
    zitter: (w) => zitter(w),
    /** De stoel waar w op zit (of null). */
    stoelVan(w) { const i = T.zitIndex?.get(w); return i == null ? null : T.stoelen[i] ?? null; },
    /** Na een gevecht (src/vechten.js terug): weer op zijn plek, en zitten als zijn stoel er staat. */
    zitWeer(w) { const i = T.zitIndex?.get(w); if (i == null || !T.wie.includes(w)) return false; zetZitten(w, plekken[i], stoelGoed(T.stoelen[i], plekken[i]) ? T.stoelen[i] : null); return true; },
    /** (Bob 6-12) jij staat op, maar de rest blijft zitten en kletsen. Je stoel blijft staan. Geeft de plek achter je stoel waar je nu staat. */
    laatGaan(w) { const i = T.zitIndex?.get(w); T.wie = T.wie.filter((x) => x !== w); RW.laat?.(w); w.mep = null; w.zit = false; w.staat = false; w.klets = false; w.zitVoet = null; w.houding = null;
      if (w.eigen) { T.dranken = T.dranken.filter((d) => d !== w.eigen); w.eigen.removeFromParent(); w.eigen = null; } leven.los?.(w);
      const d = i == null ? null : T.stoelen[i]; if (d && d.body.type === 4) { d.body.type = 1; d.body.sleep(); }   // je stoel is weer een gewone losse stoel
      const p = (plekken[i] ?? w.g.position).clone().addScaledVector(waterKant, -0.75); p.y = W.vloer(p.x, p.z); return p; },
    /** De richting naar het water (genormaliseerd), haaks op de rij. */
    get waterKant() { return waterKant; },
    /** Wie er (nog) mee doet. */
    doetMee: (w) => T.aan && T.wie.includes(w),
    /** Het midden van de rij (voor: loop je ver weg, dan houdt de steigertalk op). */
    get midden() { return T.midden ?? M0; },
    /** De kip die w (zittend) nu een mep kan geven, of null (voor de knop). */
    kipBij: (w) => (T.aan ? kipBij(w) : null),
    /** w geeft de dichtstbijzijnde kip een mep (als er een binnen bereik is). */
    mep: (w) => T.aan && mep(w),
    stop() { geluid.stopStem?.(); RW.stop(); T.rij = null; T.aan = false; for (const w of T.wie) w.mep = null;
      for (const w of T.wie) if (w.opTalk) { w.opTalk = false; w.eigen = null; w.zit = false; w.zitVoet = null; if (w !== T.speler) bewoner?.terug?.(w); }   /* (Bob 5-12) Jan en Nicole gaan weer hun eigen gang */ for (const d of T.stoelen) { d.body.type = 1; d.body.wakeUp(); } for (const w of T.wie) { w.eigen = null; w.klets = false; w.zit = false; w.zitVoet = null; } T.dranken.forEach((d) => d.removeFromParent()); T.dranken = [];
      for (const o of [stok, deeper, lijn, paal, ipadG]) o.visible = false; hengel.g.visible = false; melder.stop(); },
    /** Een slok of een rondje proosten (jij en de rest). */
    slok: (w) => leven.slok(w),
    proost() { for (const w of T.wie) leven.proost(w); },
    /** De camera: achter de rij, iets hoog, met het water ervoor. 360° rondkijken (lokaal 2-12, Paul): draai = hoeveel de camera om de rij
     *  heen draait (cam.yaw, zelfde draairichting als volg() in main.js), kanteld = hoeveel de blik omlaag (+) of omhoog (-) kantelt. */
    camera(camera, dt, draai = 0, kanteld = 0) { const Y = V(0, 1, 0), midden = T.midden ?? M0, k = midden.clone().addScaledVector(waterKant, -(T.afstand ?? 3.6)).add(V(0, 2.1, 0)).sub(midden).applyAxisAngle(Y, draai).add(midden),
        f = waterKant.clone().multiplyScalar(8.6).add(V(0, -1.7, 0)).applyAxisAngle(Y, draai), h = Math.hypot(f.x, f.z), e = Math.atan2(f.y, h) - kanteld;
      camera.position.lerp(k, Math.min(1, dt * 2)); camera.lookAt(camera.position.clone().add(V(f.x / h * Math.cos(e), Math.sin(e), f.z / h * Math.cos(e)))); },
    /** Hoe ver weg en waarheen is de vis als je aanslaat (voor de dril). */
    dril() { const v = melder.stop(); return { vis: { soort: "Meerval", lengte: v?.lengte ?? tussen(1.0, 2.2) }, doel: deeperPlek.clone(), steiger: lok(SM.x + 2.9, DEK, SM.z0 + 1.8) }; },
    stap(dt, speler) {
      if (!T.aan) return;
      T.t += dt;
      // een verhaal: na een tijdje de eerste regel, daarna elke 5 à 7 s de volgende
      // (Bob 4-12) echte geluiden op de steiger, continu: alle goedgekeurde opnames uit Bobs video's (assets/geluid/stemmen.json: talk-lach, talk-zin)
      // in een geschudde rij achter elkaar, met een korte pauze ertussen; pas als alles één keer klonk, opnieuw geschud. Opent iemand de chat om te
      // typen, dan stopt de stem meteen; is de chat weer dicht, dan gaat het verder.
      { const chat = document.querySelector("#chatInvoer"), typt = !!chat && !chat.hidden, G = W.gedrag?.steigertalk ?? {};
        if (typt) { if (T.speelt) { geluid.stopStem?.(); T.speelt = false; } T.geluidT = Math.max(T.geluidT ?? 0, 0.8); }
        else if ((T.geluidT -= dt) <= 0 && !W.worms?.bezig) {   // (Bob 25-12) klinkt er net een Worms-zin, dan even wachten (src/wormsstem.js)
          const alle = (geluid.stemmen ?? []).filter((x) => (x.wanneer === "talk-lach" || x.wanneer === "talk-zin") && x.buf);
          if (!T.rij?.length) { T.rij = alle.slice(); for (let i = T.rij.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [T.rij[i], T.rij[j]] = [T.rij[j], T.rij[i]]; } if (T.rij[0] === T.vorige && T.rij.length > 1) T.rij.push(T.rij.shift()); }
          const s_ = T.rij.shift(), duur = s_ ? geluid.speelStem?.(s_) ?? 0 : 0; T.vorige = s_; T.speelt = duur > 0;
          T.geluidT = duur > 0 ? duur + bereik(G.pauze_s, tussen(1, 4)) : 1; } }
      /* (Bob 5-12: "haal die tekst van Jan daar weg, dat slaat nergens op") geen verhalen meer in de chat; de echte stemmen klinken wel (geluid.speelStem) */
      for (const w of T.wie) { if (w.extern || W.stoelWater?.heeft(w)) continue;   /* (Bob 6-12) met stoel en al in de Lot: src/stoelwater.js doet alles */ w.m.mixer.update(dt);
        if (w.vecht && W.vecht?.stapMaat(w, dt)) continue;   // geslagen: hij vecht terug (src/vechten.js) en gaat daarna weer zitten (zitWeer)
        { const i = T.zitIndex?.get(w), p = plekken[i], d = T.stoelen[i];   // (Bob 6-12) stoel weggeschopt of weggehaald: hij valt eraf en blijft staan; staat er weer een stoel, dan gaat hij zitten
          if (p && w.zit && !w.valt && !stoelGoed(d, p)) RW.valVanStoel(w);
          else if (p && w.staat && !w.valt) { const vrij = stoelGoed(d, p) ? d : null; if (vrij) zetZitten(w, p, vrij); } }
        if (RW.voorLeven(w, dt)) continue;   // (Bob 5-12) Jan valt van zijn stoel: dat stuurt src/rookwijn.js helemaal zelf
        voetenStap(w); /* de voeten op de vloer (lokaal 2-12, R30) */ leven.stap(w, dt, speler?.g?.position ?? null);
        if (!w.mep && w !== speler && w.zit && Math.random() < dt * MEP.bot) mep(w, opBlad);   // een bot mept af en toe een kip van het tafeltje (lokaal 2-12: eerst moest de dichtstbijzijnde kip op het blad staan; meestal stond er een wachtende kip dichterbij, dus mepte nooit een bot)
        if (w.mep) stapMep(w, dt); }
      // (Bob 5-12) daarna pas de linkerhanden met het pakje en de sigaret: wie het pakje gooit, is dan al door zijn eigen mixer gegaan
      for (const w of T.wie) if (!w.extern && !W.stoelWater?.heeft(w) && !w.vecht) RW.naLeven(w, dt, speler);
      RW.stap(dt, !!document.querySelector("#chatInvoer") && !document.querySelector("#chatInvoer").hidden);   // boeren en scheten; stil zolang iemand typt
      // de hengel op de steun, de lijn naar de Deeper (licht doorhangend, strak bij een beet), de Deeper deint.
      // (lokaal 1-12, S18) Wim zit het dichtst bij de steun en houdt de hengel zittend vast: links (hij is linkshandig, zijn drank blijft in zijn
      // rechterhand), de reelhouder boven zijn knie, de kolf langs de buitenkant van zijn dij (src/hengel.js HOUDING.zitten, gemeten in de greepbank),
      // de hand via de greep uit de greepbank (W.houd). Zit hij er niet (of speelt iemand anders hem over het net), dan ligt de hengel op de steun.
      const bocht = melder.aan ? 0.35 + Math.sin(T.t * 9) * 0.08 : 0.04, wim = W.houd && T.wie.find((w) => w.m.naam === "wim" && w.zit && !w.extern && w.g.visible && w.mep?.hand !== "L" && !W.meter?.doet(w));   /* (Bob 16-12) de meter: de hengel even op de steun */   // mept hij links: de hengel even op de steun (rechts mept hij met zijn Fristi)
      let top; hengel.links?.(!!wim);   // Wims molen: de slinger rechts
      if (wim) { top = legInHand(hengel, wim.m, yawWater, { ...HOUDING.zitten, bocht }, true); W.houd(wim.m, hengel.g, "hengels/hengel.glb", "zitten", { modus: "wereld", trek: false, volg: false, spiegel: true, buig: elleboogHengel(yawWater, true) }); }
      else { const kolf = steun.clone().addScaledVector(waterKant, -1.25).setY(steun.y + 0.04), rest = steun.clone().add(V(0, 1.2, 0));
        hengel.buig(bocht); top = hengel.leg(kolf, rest.clone().sub(kolf).normalize()); }
      deeper.position.set(deeperPlek.x, Math.sin(T.t * 1.7) * 0.012 + 0.01, deeperPlek.z);
      spanLijn(lijn, top, deeper.position, melder.aan ? LIJN.beet : LIJN.rust);
      // onder de Deeper: het aasvisje op ± 3 m, en wat er langs komt
      const bodem = W.diepte(deeperPlek.x, deeperPlek.z) || 6; T.aasD = Math.min(bodem - 0.8, 3);
      const res = aas.stap(dt, vb.lijst, { x: deeperPlek.x, z: deeperPlek.z }, T.aasD, bodem);
      if (res.pakt && !melder.aan && res.pakt.soort === "Meerval") melder.start(res.pakt);
      melder.stap(dt);
      // het sonarbeeld van de Deeper (CHIRP): vissen in de kegel, het aasvisje, onrustig als er een grote in de buurt is
      // (Bob 17-12, meting: in de steigertalk zakte het van 50 naar 26 fps) het scherm dichtbij 15 keer per seconde vernieuwen in plaats van elk beeld
      // (een echte Garmin/Deeper-app doet dat ook ongeveer zo), en alleen als je in de buurt bent: elk beeld de 2D-tekening van 660 × 455 px naar
      // de videokaart sturen kost op de iPhone veel. Het beeld schuift even snel (18 kolommen per seconde).
      // Verder dan 3 m van de camera 6 keer per seconde, en niet als de iPad buiten beeld is (dan schuift het beeld bij terugkijken in één keer bij).
      T.sonarT = (T.sonarT ?? 0) + dt; const ip = ipadG.getWorldPosition(T.sonarP ??= new THREE.Vector3()), cp = camera ? camera.getWorldPosition(T.sonarC ??= new THREE.Vector3()) : speler?.g?.position;
      const af = cp ? cp.distanceTo(ip) : 0, inBeeld = !camera || (T.sonarF ??= new THREE.Frustum()).setFromProjectionMatrix((T.sonarM ??= new THREE.Matrix4()).multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere((T.sonarS ??= new THREE.Sphere(new THREE.Vector3(), 0.3)).set(ip, 0.3));
      if (T.sonarT >= (af < 3 ? 1 / 15 : 1 / 6) && af < 25 && inBeeld) { const sdt = Math.min(T.sonarT, 2); T.sonarT = 0;
      const vissen = []; let dichtst = Infinity;
      for (const f of vb.lijst) { const r = afstandXZ(f, deeperPlek); if (r < 9) { vissen.push({ r, d: f.d, lengte: f.lengte }); if (f.soort === "Meerval" && f.lengte > 0.9) dichtst = Math.min(dichtst, r); } }
      T.onrust += ((dichtst < 4 ? 1 : 0) - T.onrust) * Math.min(1, sdt * 2);
      const aasje = { r: Math.abs(Math.sin(T.t * (1 + T.onrust * 5))) * (0.2 + T.onrust * 0.8), d: T.aasD + Math.sin(T.t * (0.7 + T.onrust * 6)) * (0.1 + T.onrust * 0.6) };
      chirp.stap(sdt, { onder: bodem, vissen, aas: aasje, temp: 15.2, tijd: new Date().toTimeString().slice(0, 5) }); tex.needsUpdate = true; }
    },
  };
}
