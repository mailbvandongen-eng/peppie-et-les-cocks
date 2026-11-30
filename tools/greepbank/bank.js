// De greepbank: personages die voorwerpen vasthouden, met de bewegingen uit het spel; grepen instellen en opslaan in
// assets/grepen.json. Draait als modus "Personages & grepen" in tools/testbank.html (zelfde scène, camera en panelen).
// Adres: testbank.html#greep/<personage>/<pad van het voorwerp>/<handeling>; de rest (selectie, camera) staat in localStorage,
// zodat de pagina na het herladen (live-server bij opslaan) precies terugkomt.
// Zuinige stand voor scripts (testbank.html?zuinig=1&wie=paul,wim, regel R22): alleen de gevraagde personages (plus de referentie),
// geen catalogus, en de toets in stap() alleen als er echt getekend wordt (stap(dt, { rood: true })).
import * as THREE from "three";
import { GLTFLoader } from "../../lib/three-addons.js";
import { MeshoptDecoder } from "../../lib/meshopt_decoder.mjs";
import { TransformControls } from "./lib/TransformControls.js";
import { laadModel, maakMens, registreerClip, zetBril, zetGoPro } from "../../src/mensen.js";
import { maakHanden, houd, kiesGrepen, spiegelGreep, spiegelVlak, palmWereld, vingerPunten, handAfdruk, handSchaal, VINGERS } from "./grepen.js";
import { botsVorm, afstand, autoGreep, maakGrepen, pasAan, soortUitleg, SOORTEN, rond, telt } from "./auto.js";
import { VOORWERPEN, ALGEMEEN, PERSONAGES, NAMEN, REFERENTIE, laadBellyboten } from "./voorwerpen.js";
import { toets, alsRegel, diepte, GRENS } from "./toets.js";
import { GEBOGEN } from "./handelingen.js";
import { lijfVorm } from "./lijf.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const VNAAM = { duim: "Duim", wijs: "Wijsvinger", middel: "Middelvinger", ring: "Ringvinger", pink: "Pink" };
const kloon = (x) => (x === undefined ? undefined : structuredClone(x));
const lees = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const schrijfLS = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export async function startGreepbank({ sc, cam, st, r, links, rechts, zetHash, zuinig = false, wie = null }) {
  // de personages die er zijn: alle, of alleen de gevraagde; de referentie altijd (de grepen zijn voor zijn hand gemaakt)
  const PERS = wie?.length ? PERSONAGES.filter((n) => n === REFERENTIE || wie.includes(n)) : PERSONAGES;
  for (const n of wie ?? []) if (!PERSONAGES.includes(n)) console.warn(`greepbank: onbekend personage "${n}" (er zijn: ${PERSONAGES.join(", ")})`);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const meld = (t) => { const e = document.querySelector("#laden"); if (e) e.textContent = t; };
  meld("personages laden…");
  // ---------- personages en bewegingen (zoals laadMensen in src/mensen.js, met paden vanaf tools/) ----------
  const bew = loader.loadAsync("../assets/mensen/bewegingen.glb").then((g) => { for (const c of g.animations) { c.tracks = c.tracks.filter((t) => t.name.endsWith(".quaternion") || /DEF-hips\.position$/.test(t.name)); registreerClip(c.name, c); } });
  await Promise.all([bew, ...PERS.map((n) => laadModel(n, `../assets/mensen/${n}.glb`))]);
  const figuren = {};
  for (const n of PERS) {
    const m = maakMens(n);
    if (n === "wim") { m.object.scale.multiplyScalar(1.07); zetBril(m, "zwart"); }   // zoals main.js: Wim lang, met bril; Paul met GoPro
    if (n === "paul") zetGoPro(m);
    m.object.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.visible = true; } });
    const g = new THREE.Group(); g.add(m.object); g.visible = false; sc.add(g);
    figuren[n] = { naam: n, m, g, H: maakHanden(m), item: null, extra: {}, res: null, clip: null };
  }
  // ---------- de data ----------
  let origineel = { versie: 1, voorwerpen: {} };
  try { origineel = await (await fetch("../assets/grepen.json?" + Date.now())).json(); } catch {}
  let data = lees("greepbank-werk", null) ?? kloon(origineel);
  data.voorwerpen ??= {};
  let catalogus = [];
  if (!zuinig) try { catalogus = (await (await fetch("../assets/catalogus.json")).json()).filter((c) => c.bestand.endsWith(".glb")); } catch {}

  // ---------- toestand ----------
  const S = Object.assign({ naam: "paul", pad: VOORWERPEN[0].pad, handeling: "vasthouden", alle: false, greep: null, tc: "translate", assen: false, snelheid: 1, t: 0, speelt: true, volg: null }, lees("greepbank-staat", {}));
  if (!PERS.includes(S.naam)) S.naam = REFERENTIE;
  const bewaarStaat = () => schrijfLS("greepbank-staat", { ...S, cam: { doel: st.doel.toArray(), hoek: st.hoek, hoogte: st.hoogte, afstand: st.afstand } });
  const bewaarWerk = () => { schrijfLS("greepbank-werk", data); toonBestand(); };
  const def = (pad) => VOORWERPEN.find((v) => v.pad === pad) ?? { pad, naam: catalogus.find((c) => c.bestand === pad)?.naam ?? pad.split("/").pop().replace(".glb", ""), handelingen: ALGEMEEN };
  const lijstVoorwerpen = () => { const l = VOORWERPEN.map((v) => v.pad); for (const p of [...Object.keys(data.voorwerpen), ...lees("greepbank-extra", [])]) if (!l.includes(p)) l.push(p); return l; };
  const vw = () => (data.voorwerpen[S.pad] ??= { soort: "power-cylinder", grepen: [], handelingen: {} });
  const beweging = () => def(S.pad).handelingen[S.handeling] ?? Object.values(def(S.pad).handelingen)[0];
  const spiegelt = (F) => !!def(S.pad).spiegel?.(F.naam);
  const zichtbaar = () => (S.alle ? PERS : [S.naam]).map((n) => figuren[n]);
  const actief = () => figuren[S.naam];

  // ---------- hulpmiddelen in de scène ----------
  const tc = new TransformControls(cam, r.domElement); tc.setSize(0.7); tc.setSpace("local");
  const tcHelper = tc.getHelper(); sc.add(tcHelper);
  const proxy = new THREE.Group(); proxy.name = "palm-proxy";
  { proxy.add(new THREE.AxesHelper(0.045)); const schijf = new THREE.Mesh(new THREE.CircleGeometry(0.035, 24), new THREE.MeshBasicMaterial({ color: "#f2c230", transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthTest: false })); schijf.renderOrder = 5; proxy.add(schijf); }
  let sleept = false;
  tc.addEventListener("dragging-changed", (e) => { sleept = e.value; if (!sleept) { bewaarWerk(); toonGreep(); } });
  tc.addEventListener("objectChange", () => { schrijfGreep({ palm: { pos: proxy.position.toArray().map(rond), quat: proxy.quaternion.toArray().map(rond) } }, true); });
  const rood = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: "#ff2020", depthTest: false, transparent: true, opacity: 0.85 }), 800);
  rood.renderOrder = 6; rood.frustumCulled = false; rood.count = 0; sc.add(rood);
  const armLijnen = {}; for (const n of PERS) for (const k of ["R", "L"]) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V()]), new THREE.LineBasicMaterial({ color: "#ff2020", depthTest: false })); l.renderOrder = 7; l.visible = false; l.frustumCulled = false; sc.add(l); armLijnen[n + k] = l; }

  // ---------- voorwerpen in de hand van elk personage ----------
  const glbs = {}; let maakBoot = null, water = null;
  /**
   * Wie in de bellyboat zit, heeft zijn boot onder zich, op het water (regel R12). Zelfde som als stapBelly in src/main.js:
   * het personage op het zitje (bb.zit + 2 cm, 5 cm naar achteren), de heup op zithoogte, 0,2 rad achterover. De boot ligt op
   * y = 0 (zijn waterlijn), het personage zakt dus tot op het zitje; het water is een vlak op y = 0 om de boot heen.
   */
  function zetBoot(F, aan) {
    if (!aan || !maakBoot) { if (F.boot) F.boot.g.visible = false; if (F.g.position.y || F.g.rotation.x) { F.g.position.y = 0; F.g.rotation.set(0, F.g.rotation.y, 0); F.g.updateMatrixWorld(true); } return; }
    const bb = (F.boot ??= (() => { const b = maakBoot(F.naam); b.g.userData.hulp = true; b.g.traverse((o) => { if (o.isMesh && [o.material].flat().some((m) => m?.name === "onzichtbaar")) o.visible = false; }); sc.add(b.g); return b; })());
    water ??= (() => { const w = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshStandardMaterial({ color: "#3d6a72", roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.93 })); w.rotation.x = -Math.PI / 2; w.position.y = 0.004; w.receiveShadow = true; w.userData.hulp = true; sc.add(w); return w; })();
    bb.g.visible = true; water.visible = true; bb.g.rotation.set(0, F.g.rotation.y, 0); bb.g.position.set(F.g.position.x, 0, F.g.position.z); bb.g.updateMatrixWorld(true);
    const zit = bb.g.localToWorld(bb.zit.clone().add(V(0, 0.02, -0.05))), weg = zit.clone().sub(bb.g.position).setY(0);
    bb.g.position.sub(weg); bb.g.updateMatrixWorld(true);   // het personage blijft op zijn plek, de boot schuift eronder
    F.g.position.y = zit.y - F.m.zithoogte(); F.g.rotation.set(-0.2, F.g.rotation.y, 0, "YXZ"); F.g.updateMatrixWorld(true);
  }
  async function zetVoorwerp() {
    const d = def(S.pad); meld("voorwerp laden…");
    if (Object.values(d.handelingen).some((h) => h.boot)) maakBoot ??= await laadBellyboten();
    for (const F of Object.values(figuren)) { F.item?.removeFromParent(); F.extra?.pellets?.removeFromParent(); F.item = null; F.vorm = null; }
    for (const F of zichtbaar()) {
      let item, extra = {};
      ({ item, extra } = await maakItem(d, F.naam));
      item.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(item);
      if (S.pad.includes("voerschep")) { const pel = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 6, 5), new THREE.MeshStandardMaterial({ color: "#7a3a1c", roughness: 0.7 }), 24); pel.visible = false; pel.frustumCulled = false; sc.add(pel); extra.pellets = pel; }
      Object.assign(F, { item, extra, hoog: box.max.y - box.min.y, half: box.getSize(V()).multiplyScalar(0.5) });
    }
    meld("");
  }
  /** Een voorwerp op ware grootte: de .glb zoals hij is (de schaal van zijn knopen en de uitgepakte punten doen three's GLTFLoader en
   *  de meshopt-decoder, net als in het spel), of via de code van het spel (d.maak). De maat komt uit de wereldbox van wat er staat. */
  async function maakItem(d, naam) {
    let item, extra = {};
    if (d.maak) ({ item, extra } = await d.maak(sc, naam));
    else { glbs[d.pad] ??= loader.loadAsync(`../assets/${d.pad}`); item = (await glbs[d.pad]).scene.clone(true); sc.add(item); }
    // hulpvormen (botsvorm, loopvlak, watermasker: regel R5) zijn er alleen voor het spel: onzichtbaar, en ze tellen niet mee als
    // voorwerp (auto.js telt() en de toets slaan over wat userData.hulp heeft of onzichtbaar is): je pakt de stoel, niet zijn botsdoos
    item.traverse((o) => { if (!o.isMesh) return; if (/^(loopvlak|romp-botsing|water-masker|botsing)/i.test(o.name) || [o.material].flat().some((m) => m?.name === "onzichtbaar")) { o.visible = false; o.userData.hulp = true; } else o.castShadow = true; });
    item.updateMatrixWorld(true); const m = new THREE.Box3().setFromObject(item).getSize(V());
    grootte = Math.max(m.x, m.y, m.z) > 2.5 && !d.maak ? `let op: dit model is ${Math.max(m.x, m.y, m.z).toFixed(2)} m groot (het spel schaalt het misschien zelf)` : "";
    return { item, extra };
  }
  let grootte = "";
  /** Het voorwerp in de hand van het referentiepersonage (voor Auto: de grepen worden op de referentiehand gemaakt). */
  async function refItem() {
    const R = figuren[REFERENTIE]; if (R.item) return R;
    R.refItem ??= {}; if (!R.refItem[S.pad]) { const { item } = await maakItem(def(S.pad), REFERENTIE); item.visible = false; R.refItem[S.pad] = item; }
    return { ...R, item: R.refItem[S.pad] };
  }
  // ---------- dezelfde greep voor elke hand ----------
  // De grepen staan in grepen.json voor de referentiehand (Paul; Bob en Dave hebben precies dezelfde hand). Een andere hand
  // (Wim is 7 % groter; of een personage met een ander skelet): de handpalm blijft
  // op dezelfde plek van het voorwerp en de vingers en duim gaan opnieuw dicht tot ze het voorwerp raken (auto.js pasAan).
  const afdruk = (F, k) => handAfdruk(F.H, k) + "|" + Math.round(handSchaal(F.H, k) * 100);
  const aangepast = new Map();
  function voorHand(F, l) {
    const ref = figuren[REFERENTIE];
    return l.map((g) => {
      if (!F.item || afdruk(F, g.hand) === afdruk(ref, g.hand)) return g;
      const sleutel = F.naam + "|" + S.pad + "|" + (F.staat ?? "") + "|" + JSON.stringify(g); let a = aangepast.get(sleutel);
      if (!a) { F.vorm ??= botsVorm(F.item); a = pasAan(F.H, F.item, g, g.soort ?? vw().soort, F.vorm); aangepast.set(sleutel, a); }
      return a;
    });
  }
  function zetPersonages() {
    const z = zichtbaar();
    for (const F of Object.values(figuren)) F.g.visible = false;
    z.forEach((F, i) => { F.g.visible = true; F.g.position.set(S.alle ? (i - (z.length - 1) / 2) * 0.95 : 0, 0, 0); F.g.rotation.set(0, 0, 0); F.clip = null; });
  }
  function zetClip(F, b) {
    if (F.clip !== b.clip) { F.m.mixer.stopAllAction(); F.m.huidig = null; F.m.actie = null; F.m.zet(b.clip, 1, 0); F.clip = b.clip; }
    const a = F.m.actie; if (!a) return; const d = a.getClip().duration, tt = S.t * (b.snelheid ?? 1) + (b.vanaf ?? 0);   // vanaf: de beweging begint zoveel seconden verderop
    a.enabled = true; a.paused = false; a.time = b.eenmalig ? Math.min(tt, d - 0.001) : tt % d; F.m.mixer.update(0);
  }

  // ---------- grepen lezen en schrijven ----------
  const grepenVan = (F) => (beweging()?.hangt ? [] : voorHand(F, kiesGrepen(vw(), S.handeling, F.naam, spiegelt(F))));   // hangt: zonder handen, het voorwerp hangt aan het lijf
  const huidigeGreep = (F = actief()) => { const l = grepenVan(F); return l.find((g) => g.id === S.greep) ?? l[0] ?? null; };
  /** Wijzig de gekozen greep (of zijn correctie voor dit personage). palm komt in de assen zoals het personage hem ziet. */
  function schrijfGreep(w, stil = false) {
    const F = actief(), v = vw(), g = huidigeGreep(F); if (!g) return;
    if (w.palm && spiegelt(F)) w = { ...w, palm: spiegelGreep({ hand: "R", palm: w.palm }, spiegelVlak(v)).palm };
    const basis = v.grepen.find((x) => x.id === g.id);
    Object.assign(basis, w);
    if (!stil) { bewaarWerk(); toonGreep(); }
  }
  function nieuweGreep(hand) {
    const F = actief(), v = vw(), item = F.item; item.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(item.matrixWorld).invert(), box = new THREE.Box3();
    item.traverse((o) => { if (telt(o)) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); } });
    const c = box.getCenter(V()), m = box.getSize(V()), ai = m.x >= m.y && m.x >= m.z ? 0 : m.y >= m.z ? 1 : 2, as = [0, 0, 0]; as[ai] = 1;
    const z = ai === 1 ? V(hand === "R" ? 1 : -1, 0, 0) : V(0, -1, 0), x = V().fromArray(as).multiplyScalar(hand === "R" ? 1 : -1), y = V().crossVectors(z, x);
    const halfDwars = (ai === 1 ? m.x : m.y) / 2, pos = c.clone().addScaledVector(z, -halfDwars);
    let id = hand === "R" ? "rechts" : "links", i = 2; while (v.grepen.some((g) => g.id === id)) id = (hand === "R" ? "rechts" : "links") + i++;
    const g = { id, hand, primair: !v.grepen.length, palm: { pos: pos.toArray().map(rond), quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).toArray().map(rond) },
      schuif: { as, min: -0.03, max: 0.03 }, vingers: Object.fromEntries(VINGERS.map((f) => [f, f === "duim" ? { krom: 0.5, spreid: 0.3, tegen: 0.8, modus: "vrij" } : { krom: 0.6, spreid: 0, modus: "vrij" }])) };
    v.grepen.push(g); const h = (v.handelingen[S.handeling] ??= { grepen: kiesGrepen(v, S.handeling).map((x) => x.id).filter((x) => x !== id) }); h.grepen.push(id);
    S.greep = id; bewaarWerk(); toonAlles();
  }

  // ---------- panelen ----------
  links.innerHTML = `<h1>Personages &amp; grepen</h1>
    <h2>Personage</h2><div id="gbPers" class="rij"></div><label><input type="checkbox" id="gbAlle"> Alle personages naast elkaar</label>
    <h2>Voorwerp</h2><div id="gbVw"></div><select id="gbToevoeg" class="vol"><option value="">+ Voorwerp toevoegen (catalogus)…</option></select>
    <h2>Handeling</h2><div id="gbHand" class="rij"></div>
    <h2>Afspelen</h2><div class="rij"><button class="knop" id="gbSpeel">❚❚</button><select id="gbSnel"><option value="0.25">¼×</option><option value="0.5">½×</option><option value="1">1×</option><option value="2">2×</option></select><span id="gbTijd" class="meta"></span></div>
    <input type="range" id="gbSchuif" min="0" max="1" step="0.01" class="vol">
    <h2>Camera</h2><div class="rij"><button class="knop" id="gbCamHand">Hand dichtbij</button><button class="knop" id="gbCamHeel">Heel personage</button></div>
    <p class="meta">Slepen = draaien · rechts slepen = schuiven · scrollen = zoomen. Sleep de pijlen/ringen om de handpalm te verplaatsen of te draaien.</p>`;
  rechts.innerHTML = `<h2>Grepen</h2><div id="gbGrepen"></div>
    <div class="rij"><button class="knop" id="gbNieuwR">+ greep rechts</button><button class="knop" id="gbNieuwL">+ greep links</button></div>
    <h2>Greep</h2><div id="gbGreep" class="meta"></div>
    <div class="rij"><button class="knop" id="gbTcT">Verplaatsen</button><button class="knop" id="gbTcR">Draaien</button><button class="knop" id="gbTcUit">Uit</button></div>
    <div class="rij"><button class="knop" id="gbAutoAlles" title="De vorm bekijken, de soort greep kiezen (1 of 2 handen) en alle grepen maken">Automatisch</button><button class="knop" id="gbAuto" title="Deze greep: handpalm op het oppervlak, vingers en duim dicht tot ze het voorwerp raken">Auto-greep</button><button class="knop" id="gbSpiegel" title="Deze greep naar de andere hand spiegelen">Spiegel L↔R</button><button class="knop" id="gbReset" title="Terug naar wat in grepen.json staat">Reset</button></div>
    <div id="gbRegel" class="meta"></div><div id="gbHandInfo" class="meta"></div><label><input type="checkbox" id="gbAssen"> handpalmassen tonen</label>
    <h2>Vingers</h2><div id="gbVingers"></div>
    <h2>Controle</h2><div id="gbControle" class="meta">—</div>
    <h2>Bestand</h2><div class="rij"><button class="knop" id="gbOpslaan">Opslaan</button><button class="knop" id="gbLaden">Laden</button><button class="knop" id="gbVergeet" title="Niet-opgeslagen wijzigingen weggooien">Herstel</button></div><div id="gbBestand" class="meta"></div>`;
  const $ = (s) => document.querySelector(s);
  const knop = (tekst, aan, doe, titel) => { const k = document.createElement("button"); k.className = "knop" + (aan ? " aan" : ""); k.textContent = tekst; if (titel) k.title = titel; k.onclick = doe; return k; };
  for (const c of catalogus) { const o = document.createElement("option"); o.value = c.bestand; o.textContent = c.bestand.replace(".glb", ""); o.title = c.naam; $("#gbToevoeg").append(o); }
  $("#gbToevoeg").onchange = async (e) => { const p = e.target.value; e.target.value = ""; if (!p) return; const x = lees("greepbank-extra", []); if (!x.includes(p)) schrijfLS("greepbank-extra", [...x, p]); kiesVoorwerp(p); };

  function toonAlles() {
    const P = $("#gbPers"); P.innerHTML = ""; for (const n of PERS) P.append(knop(NAMEN[n], n === S.naam, () => { S.naam = n; ververs(true); }));
    $("#gbAlle").checked = S.alle;
    const L = $("#gbVw"); L.innerHTML = ""; for (const p of lijstVoorwerpen()) { const k = knop(def(p).naam, p === S.pad, () => kiesVoorwerp(p), p); k.classList.add("item"); L.append(k); }
    const Hd = $("#gbHand"); Hd.innerHTML = ""; for (const h of Object.keys(def(S.pad).handelingen)) Hd.append(knop(h, h === S.handeling, () => { S.handeling = h; S.t = 0; ververs(); }));
    $("#gbSnel").value = String(S.snelheid); $("#gbSpeel").textContent = S.speelt ? "❚❚" : "▶";
    $("#gbAssen").checked = S.assen; const v0 = vw();
    $("#gbRegel").textContent = v0.regel ?? "";
    const A0 = actief(), ref = figuren[REFERENTIE], zelfde = ["R", "L"].every((k) => afdruk(A0, k) === afdruk(ref, k));
    $("#gbHandInfo").textContent = zelfde ? `Grepen gelden voor iedereen (gemaakt op de hand van ${NAMEN[REFERENTIE]}).` : `Hand van ${NAMEN[A0.naam]}: ${Math.round(handSchaal(A0.H, "R") * 100)} % van ${NAMEN[REFERENTIE]}${A0.H.R.vingers.wijs.len[0] / A0.H.R.breedte < ref.H.R.vingers.wijs.len[0] / ref.H.R.breedte - 0.02 ? ", kortere vingers" : ""}: vingers en duim gaan vanzelf opnieuw dicht tegen het voorwerp (wijzigingen gelden voor iedereen).`;
    for (const [id, m] of [["#gbTcT", "translate"], ["#gbTcR", "rotate"], ["#gbTcUit", "uit"]]) $(id).classList.toggle("aan", S.tc === m);
    toonGrepen(); toonGreep(); toonBestand();
  }
  function toonGrepen() {
    const G = $("#gbGrepen"); G.innerHTML = ""; const v = vw(), inH = kiesGrepen(v, S.handeling).map((g) => g.id), F = actief();
    if (!v.grepen.length) { G.innerHTML = '<span class="meta">nog geen grepen: maak er een (+ greep) en druk op Auto-greep</span>'; return; }
    for (const g of v.grepen) {
      const hand = spiegelt(F) ? (g.hand === "R" ? "L" : "R") : g.hand, corr = v.correcties?.[F.naam]?.[g.id];
      const rij = document.createElement("div"); rij.className = "rij";
      const k = knop(`${g.primair ? "★ " : ""}${g.id} (${hand})${corr ? " ✎" : ""}`, g.id === huidigeGreep()?.id, () => { S.greep = g.id; toonAlles(); }, corr ? `heeft een correctie voor ${NAMEN[F.naam]}` : "");
      const c = document.createElement("label"); c.className = "klein"; c.innerHTML = `<input type="checkbox" ${inH.includes(g.id) ? "checked" : ""}> in ${S.handeling}`;
      c.querySelector("input").onchange = (e) => { const h = (v.handelingen[S.handeling] ??= { grepen: inH.slice() }); h.grepen = e.target.checked ? [...new Set([...h.grepen, g.id])] : h.grepen.filter((x) => x !== g.id); bewaarWerk(); toonAlles(); };
      rij.append(k, c); G.append(rij);
    }
  }
  function toonGreep() {
    const g = huidigeGreep(), v = vw(), D = $("#gbGreep"), VG = $("#gbVingers");
    if (!g) { D.textContent = "—"; VG.innerHTML = ""; return; }
    D.innerHTML = `<label>soort <select id="gbSoort">${SOORTEN.map((s) => `<option ${s === (g.soort ?? v.soort) ? "selected" : ""}>${s}</option>`).join("")}</select></label><div class="meta">${soortUitleg(g.soort ?? v.soort)}</div>
      <label><input type="checkbox" id="gbPrim" ${g.primair ? "checked" : ""}> primair (zet het voorwerp in de hand)</label>
      <div>palm ${g.palm.pos.map((x) => (x * 100).toFixed(1)).join(" / ")} cm${g.gecorrigeerd ? " · <b>correctie</b>" : ""}</div>
      <button class="knop" id="gbWeg">Greep verwijderen</button>`;
    $("#gbSoort").onchange = (e) => { const b = v.grepen.find((x) => x.id === g.id); if (b) b.soort = e.target.value; if (b?.primair || v.grepen.length === 1) v.soort = e.target.value; bewaarWerk(); toonGreep(); };
    $("#gbPrim").onchange = (e) => { for (const x of v.grepen) x.primair = e.target.checked ? x.id === g.id : x.id === g.id ? false : x.primair; bewaarWerk(); toonAlles(); };
    $("#gbWeg").onclick = () => { if (!confirm(`Greep "${g.id}" verwijderen?`)) return; v.grepen = v.grepen.filter((x) => x.id !== g.id); for (const h of Object.values(v.handelingen ?? {})) h.grepen = h.grepen?.filter((x) => x !== g.id); for (const c of Object.values(v.correcties ?? {})) delete c[g.id]; S.greep = null; bewaarWerk(); toonAlles(); };
    VG.innerHTML = "";
    for (const f of VINGERS) {
      const w = g.vingers?.[f] ?? {}, blok = document.createElement("div"); blok.className = "vinger";
      const schuif = (naam, sleutel, min, max, waarde) => `<label class="sch">${naam}<input type="range" data-s="${sleutel}" min="${min}" max="${max}" step="0.01" value="${waarde}"><span>${(+waarde).toFixed(2)}</span></label>`;
      blok.innerHTML = `<b>${VNAAM[f]}</b> <select data-s="modus">${["vrij", "beperkt", "vast"].map((m) => `<option ${m === (w.modus ?? "vrij") ? "selected" : ""}>${m}</option>`).join("")}</select>
        ${schuif("krom", "krom", 0, 1, w.krom ?? 0.5)}${schuif("spreid", "spreid", -0.5, 1, w.spreid ?? (f === "duim" ? 0.3 : 0))}${f === "duim" ? schuif("tegen", "tegen", 0, 1, w.tegen ?? 0.8) : ""}`;
      for (const el of blok.querySelectorAll("[data-s]")) el.oninput = () => {
        const nu = kloon(huidigeGreep().vingers ?? {}), x = (nu[f] ??= {}), s = el.dataset.s;
        if (s === "modus") x.modus = el.value;
        else { const val = +el.value; if (s === "krom" && x.g) { const oud = x.krom ?? 0.5;   // de kootjes naar verhouding mee: dichter naar 1, of naar 0
          x.g = x.g.map((a) => rond(val >= oud ? a + (1 - a) * ((val - oud) / Math.max(1e-3, 1 - oud)) : a * (val / Math.max(1e-3, oud)))); } x[s] = rond(val); el.nextElementSibling.textContent = val.toFixed(2); }
        schrijfGreep({ vingers: nu }, true); bewaarWerk();
      };
      VG.append(blok);
    }
  }
  function toonBestand() {
    const n = verschil(origineel, data).length;
    $("#gbBestand").textContent = n ? `${n} niet-opgeslagen wijziging${n > 1 ? "en" : ""} (bewaard in deze browser)` : "alles opgeslagen";
  }
  async function kiesVoorwerp(p) { S.pad = p; const vh = Object.keys(data.voorwerpen[p]?.handelingen ?? {}).filter((h) => def(p).handelingen[h]); if (!def(p).handelingen[S.handeling] || (vh.length && !vh.includes(S.handeling))) S.handeling = vh[0] ?? Object.keys(def(p).handelingen)[0]; S.greep = null; S.t = 0; await ververs(true); }
  async function ververs(nieuwItem = false) {
    zetHash(`greep/${S.naam}/${S.pad}/${S.handeling}`); zetPersonages(); if (nieuwItem || zichtbaar().some((F) => !F.item)) await zetVoorwerp(); toonAlles(); bewaarStaat();
  }
  $("#gbAlle").onchange = async (e) => { S.alle = e.target.checked; st.afstand = S.alle ? 6.5 : 2.6; st.doel.set(0, 1.0, 0); S.volg = null; await ververs(true); };
  $("#gbSpeel").onclick = () => { S.speelt = !S.speelt; toonAlles(); };
  $("#gbSnel").onchange = (e) => { S.snelheid = +e.target.value; bewaarStaat(); };
  $("#gbSchuif").oninput = (e) => { S.t = +e.target.value * beweging().duur; S.speelt = false; $("#gbSpeel").textContent = "▶"; };
  $("#gbCamHand").onclick = () => { S.volg = "hand"; st.afstand = 0.45; bewaarStaat(); };
  $("#gbCamHeel").onclick = () => { S.volg = null; const F = actief(); st.doel.set(F.g.position.x, 1.0, 0); st.afstand = S.alle ? 6.5 : 2.6; bewaarStaat(); };
  $("#gbNieuwR").onclick = () => nieuweGreep("R"); $("#gbNieuwL").onclick = () => nieuweGreep("L");
  $("#gbTcT").onclick = () => { S.tc = "translate"; toonAlles(); }; $("#gbTcR").onclick = () => { S.tc = "rotate"; toonAlles(); }; $("#gbTcUit").onclick = () => { S.tc = "uit"; toonAlles(); };
  $("#gbAssen").onchange = (e) => { S.assen = e.target.checked; bewaarStaat(); };
  let autoMeld = [];
  const meldAuto = (l) => { autoMeld = l; $("#gbControle").innerHTML = l.length ? l.map((m) => `<div class="fout">${m}</div>`).join("") : "auto: alles raakt"; };
  // Auto werkt op de referentiehand met de basisgreep (niet gespiegeld): wat in grepen.json komt, is voor die hand
  $("#gbAuto").onclick = async () => {
    const v = vw(), sel = huidigeGreep(); if (!sel) return; const g = v.grepen.find((x) => x.id === sel.id), R = await refItem(), l = [];
    const n = autoGreep(R.H, R.item, g, g.soort ?? v.soort ?? "power-cylinder", (m) => l.push(m));
    Object.assign(g, { palm: n.palm, vingers: n.vingers }); meldAuto(l); bewaarWerk(); toonGreep();
  };
  $("#gbAutoAlles").onclick = async () => {
    const v = vw(); if (v.grepen.length && !confirm("Alle grepen van dit voorwerp vervangen door automatische?")) return;
    meld("vorm bekijken…"); await new Promise((r) => setTimeout(r, 30));
    const R = await refItem(), l = [], k = maakGrepen(R.H, R.item, (m) => l.push(m));
    Object.assign(v, { soort: k.soort, regel: "automatisch: " + k.regel, grepen: k.grepen, handelingen: k.handelingen }); delete v.correcties;
    S.greep = null; if (!v.handelingen[S.handeling]) S.handeling = Object.keys(v.handelingen).find((h) => def(S.pad).handelingen[h]) ?? S.handeling;
    meld(""); meldAuto(l); bewaarWerk(); await ververs();
  };
  $("#gbSpiegel").onclick = () => {
    const v = vw(), g = huidigeGreep(); if (!g) return; const b = v.grepen.find((x) => x.id === g.id), sp = spiegelGreep(b, spiegelVlak(v));
    Object.assign(b, { hand: sp.hand, palm: sp.palm, schuif: sp.schuif ?? b.schuif }); bewaarWerk(); toonAlles();
  };
  $("#gbReset").onclick = () => {
    const v = vw(), g = huidigeGreep(); if (!g) return; const F = actief();
    const o = origineel.voorwerpen?.[S.pad]?.grepen?.find((x) => x.id === g.id); if (o) Object.assign(v.grepen.find((x) => x.id === g.id), kloon(o));
    bewaarWerk(); toonAlles();
  };
  $("#gbVergeet").onclick = () => { if (!confirm("Alle niet-opgeslagen wijzigingen weggooien?")) return; data = kloon(origineel); schrijfLS("greepbank-werk", null); toonAlles(); };

  // ---------- opslaan en laden (File System Access API; anders downloaden) ----------
  const alsTekst = (d) => JSON.stringify(d, null, 2).replace(/\[\s+(-?[\d.e-]+(?:,\s+-?[\d.e-]+)*)\s+\]/g, (m, a) => `[${a.split(/,\s+/).join(", ")}]`).replace(/\[\s+("[^"\n]*"(?:,\s+"[^"\n]*")*)\s+\]/g, (m, a) => `[${a.split(/,\s+/).join(", ")}]`) + "\n";
  const db = () => new Promise((ok, fout) => { const q = indexedDB.open("greepbank", 1); q.onupgradeneeded = () => q.result.createObjectStore("h"); q.onsuccess = () => ok(q.result); q.onerror = fout; });
  const handvat = async (h) => { const d = await db(); return new Promise((ok) => { const t = d.transaction("h", h ? "readwrite" : "readonly").objectStore("h"); const q = h ? t.put(h, "grepen") : t.get("grepen"); q.onsuccess = () => ok(h ?? q.result); q.onerror = () => ok(null); }); };
  const dlg = document.createElement("dialog"); dlg.id = "gbDialoog"; document.body.append(dlg);
  $("#gbOpslaan").onclick = async () => {
    const l = verschil(origineel, data);
    dlg.innerHTML = `<h3>grepen.json opslaan</h3><p>${l.length ? "Gewijzigd:" : "Geen wijzigingen."}</p><ul>${l.slice(0, 40).map((x) => `<li>${x}</li>`).join("")}${l.length > 40 ? `<li>… en ${l.length - 40} meer</li>` : ""}</ul>
      <p class="meta">Kies assets/grepen.json in de map van het spel (de browser onthoudt het daarna).</p><div class="rij"><button class="knop aan" value="ja">Opslaan</button><button class="knop" value="nee">Annuleren</button></div>`;
    dlg.showModal(); const ja = await new Promise((ok) => { for (const b of dlg.querySelectorAll("button")) b.onclick = () => { dlg.close(); ok(b.value === "ja"); }; });
    if (!ja) return; const tekst = alsTekst(data);
    try {
      if (!window.showSaveFilePicker) throw new Error("geen File System Access");
      let h = await handvat(null);
      if (h && (await h.requestPermission?.({ mode: "readwrite" })) !== "granted") h = null;
      if (!h) { h = await showSaveFilePicker({ suggestedName: "grepen.json", types: [{ description: "JSON", accept: { "application/json": [".json"] } }] }); await handvat(h); }
      bewaarStaat(); origineel = kloon(data); schrijfLS("greepbank-werk", null);   // eerst bewaren: live-server herlaadt de pagina zodra het bestand verandert
      const w = await h.createWritable(); await w.write(tekst); await w.close(); toonBestand();
    } catch (e) {
      if (e.name === "AbortError") return;
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([tekst], { type: "application/json" })); a.download = "grepen.json"; a.click();
      $("#gbBestand").textContent = "gedownload als grepen.json — zet hem in assets/";
    }
  };
  $("#gbLaden").onclick = async () => {
    try {
      let tekst;
      if (window.showOpenFilePicker) { const [h] = await showOpenFilePicker({ types: [{ description: "JSON", accept: { "application/json": [".json"] } }] }); tekst = await (await h.getFile()).text(); }
      else tekst = await new Promise((ok) => { const i = document.createElement("input"); i.type = "file"; i.accept = ".json"; i.onchange = async () => ok(await i.files[0].text()); i.click(); });
      origineel = JSON.parse(tekst); data = kloon(origineel); schrijfLS("greepbank-werk", null); toonAlles();
    } catch (e) { if (e.name !== "AbortError") alert("Laden mislukt: " + e.message); }
  };
  /** Welke grepen/onderdelen verschillen er (voor de lijst vóór het opslaan). */
  function verschil(a, b) {
    const uit = [], A = a.voorwerpen ?? {}, B = b.voorwerpen ?? {};
    for (const p of new Set([...Object.keys(A), ...Object.keys(B)])) {
      const x = A[p], y = B[p]; if (JSON.stringify(x) === JSON.stringify(y)) continue;
      if (!x) { uit.push(`${p}: nieuw`); continue; } if (!y) { uit.push(`${p}: weg`); continue; }
      for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
        if (JSON.stringify(x[k]) === JSON.stringify(y[k])) continue;
        if (k === "grepen") { for (const id of new Set([...x.grepen.map((g) => g.id), ...y.grepen.map((g) => g.id)])) { const gx = x.grepen.find((g) => g.id === id), gy = y.grepen.find((g) => g.id === id); if (JSON.stringify(gx) === JSON.stringify(gy)) continue; uit.push(`${p} › greep ${id}: ${!gx ? "nieuw" : !gy ? "weg" : Object.keys({ ...gx, ...gy }).filter((s) => JSON.stringify(gx[s]) !== JSON.stringify(gy[s])).join(", ")}`); } }
        else if (k === "correcties") { for (const n of new Set([...Object.keys(x[k] ?? {}), ...Object.keys(y[k] ?? {})])) if (JSON.stringify(x[k]?.[n]) !== JSON.stringify(y[k]?.[n])) uit.push(`${p} › correctie ${NAMEN[n] ?? n}`); }
        else uit.push(`${p} › ${k}`);
      }
    }
    return uit;
  }

  // ---------- elke frame ----------
  let teller = 0, staatT = 0;
  const _o = new THREE.Object3D();
  function stap(dt, { rood: tekent = false } = {}) {
    const b = beweging(); if (!b) return;
    if (S.speelt && !sleept) S.t = (S.t + dt * S.snelheid) % b.duur;
    $("#gbSchuif").value = String(S.t / b.duur); $("#gbTijd").textContent = `${S.t.toFixed(2)} / ${b.duur.toFixed(1)} s`;
    const sel = huidigeGreep(), A = actief(), meldingen = [];
    for (const F of zichtbaar()) {
      if (!F.item) continue;
      zetBoot(F, !!b.boot);
      zetClip(F, b); F.m.object.updateMatrixWorld(true);
      // de stand van het voorwerp zelf voor deze handeling (bv. één flesje uit het krat getild): vóór de grepen, want een andere
      // hand past zijn vingers aan op het voorwerp zoals het dan is; een handeling zonder b.staat zet het terug
      if (b.staat) F.staat = b.staat(F.item, F.extra) ?? ""; else { F.extra?.herstel?.(); F.staat = ""; }
      const grepen = grepenVan(F);
      // een handeling die het lichaam bukt (m.buig) maakt dat elke frame opnieuw: eerst terug (de mixer zet een stilstaand bot niet terug)
      for (const n of GEBOGEN) F.m.los(n);
      F.m.object.updateMatrixWorld(true);
      // hulpstukken van een handeling (een tafel om iets op te zetten, een glas): alleen zichtbaar zolang de handeling ze vraagt
      for (const h of Object.values(F.hulp ??= {})) h.visible = false;
      const hulp = (naam, maak) => { const h = (F.hulp[naam] ??= (() => { const o = maak(); o.userData.hulp = true; o.traverse((x) => { if (x.isMesh) { x.castShadow = x.receiveShadow = true; } }); sc.add(o); return o; })()); h.visible = true; return h; };
      const c = { m: F.m, g: F.g, item: F.item, extra: F.extra, hoog: F.hoog, half: F.half, spiegel: spiegelt(F), grepen, hulp, H: F.H };
      const buig = b.stap(c, S.t) || undefined;
      // tijdens het slepen van de primaire greep blijft het voorwerp staan en gaat de hand ernaartoe
      const modus = sleept && F === A && sel?.primair && b.modus === "hand" ? "wereld" : b.modus;
      // een handeling die het voorwerp ergens op zet (b.trek = false), laat het daar staan: kan de arm er niet bij, dan staat dat in de controle
      F.res = houd(F.H, F.item, vw(), S.handeling, { modus, grepen, buig, trek: b.trek, volg: b.volg });
      if (S.assen) for (const k of ["R", "L"]) { const a = (F.assen ??= {})[k] ??= (() => { const x = new THREE.AxesHelper(0.06); x.material.depthTest = false; x.renderOrder = 8; sc.add(x); return x; })(); const { p, q } = palmWereld(F.H, k); a.position.copy(p); a.quaternion.copy(q); a.visible = true; }
      else if (F.assen) for (const a of Object.values(F.assen)) a.visible = false;
      F.m.object.updateMatrixWorld(true);
      for (const k of ["R", "L"]) { const l = armLijnen[F.naam + k], uit = F.res.buiten?.[k]; l.visible = !!uit; if (uit) { const p = l.geometry.attributes.position; p.setXYZ(0, ...F.H[k].arm.A.getWorldPosition(V()).toArray()); p.setXYZ(1, ...F.res.doel[k].toArray()); p.needsUpdate = true; } }
    }
    for (const n of PERS) if (!zichtbaar().includes(figuren[n])) { for (const h of Object.values(figuren[n].hulp ?? {})) h.visible = false; if (figuren[n].boot) figuren[n].boot.g.visible = false; }
    if (water) water.visible = !!b.boot;
    for (const n of PERS) if (!zichtbaar().includes(figuren[n])) { armLijnen[n + "R"].visible = armLijnen[n + "L"].visible = false; for (const a of Object.values(figuren[n].assen ?? {})) a.visible = false; }
    // de toets (toets.js): alles nameten; rood = huid van een vinger die te diep in het voorwerp steekt (om de paar frames, het is rekenwerk)
    // zuinige stand: niet elke stap, alleen vlak voor een beeld (tekenEen in testbank.html); de scripts meten zelf met toets()
    if (zuinig ? tekent : teller++ % 3 === 0) {
      let i = 0; const regels = [];
      for (const F of zichtbaar()) { if (!F.item || !F.res) continue; F.vorm ??= botsVorm(F.item);
        // het lijf natrekken is zwaarder rekenwerk (de hele huid): tijdens het afspelen om de 15 beelden, daartussen de vorige uitkomst
        const T = (F.toets = toets(F.H, F.vorm, F.res, { soort: vw().soort, zit: !!b.zit, hangt: !!b.hangt, lijf: zuinig || (teller - 1) % 15 === 0 || !F.toets?.lijf ? true : F.toets.lijf }));
        for (const g of F.res.grepen) { const grens = GRENS.vingerErin / 1000 * handSchaal(F.H, g.hand); for (const f of VINGERS) for (const q of vingerPunten(F.H, g.hand, f)) if (diepte(F.vorm, q) > grens && i < rood.instanceMatrix.count) { _o.position.copy(q.p); _o.scale.setScalar(q.r); _o.updateMatrix(); rood.setMatrixAt(i++, _o.matrix); } }
        for (const t of T.fouten) meldingen.push(`✗ ${NAMEN[F.naam]}: ${t}`); for (const t of T.letOp) meldingen.push(`${NAMEN[F.naam]}: ${t}`);
        for (const M of Object.values(T.handen)) regels.push(`${NAMEN[F.naam]} · ${alsRegel(M)}`); }
      rood.count = i; rood.instanceMatrix.needsUpdate = true;
      if (grootte) meldingen.push("✗ " + grootte);
      if (A.extra?.melding) meldingen.push("let op — " + A.extra.melding);
      $("#gbControle").innerHTML = (meldingen.length ? meldingen.map((m) => `<div class="${m.startsWith("✗") ? "fout" : ""}">${m}</div>`).join("") : "<div>✓ alles raakt, niets steekt erdoor, pols en arm binnen de grenzen</div>") + regels.map((m) => `<div class="meta">${m}</div>`).join("");
    }
    // de handpalm-greep om te verslepen
    if (sel && A.item && S.tc !== "uit") {
      const g = grepenVan(A).find((x) => x.id === sel.id);
      if (proxy.parent !== A.item) A.item.add(proxy);
      if (!sleept && g) { proxy.position.fromArray(g.palm.pos); proxy.quaternion.fromArray(g.palm.quat); }
      if (tc.object !== proxy) tc.attach(proxy); tc.setMode(S.tc); tc.enabled = true; tcHelper.visible = true; proxy.visible = true;
    } else { tc.detach(); tcHelper.visible = false; proxy.visible = false; }
    // camera: de hand volgen
    if (S.volg === "hand" && sel) { const k = grepenVan(A).find((x) => x.id === sel.id)?.hand ?? "R"; st.doel.lerp(palmWereld(A.H, k).p, 0.5); }
    if ((staatT += dt) > 0.5) { staatT = 0; bewaarStaat(); }
  }
  // de beginstand
  if (S.cam) { st.doel.fromArray(S.cam.doel); Object.assign(st, { hoek: S.cam.hoek, hoogte: S.cam.hoogte, afstand: S.cam.afstand }); } else { st.doel.set(0, 1.0, 0); Object.assign(st, { hoek: 0.5, hoogte: 0.15, afstand: 2.6 }); }
  addEventListener("pagehide", bewaarStaat);
  return {
    stap,
    /** Muis boven de verplaatspijlen? Dan draait de camera niet mee. */
    vangtMuis: () => sleept || (tc.enabled && tc.axis !== null && tcHelper.visible),
    /** Open vanaf een adres: [personage, ...pad, handeling]. */
    async open(delen) {
      if (delen.length >= 3) { const n = delen[0], h = delen[delen.length - 1], p = delen.slice(1, -1).join("/"); if (PERS.includes(n)) S.naam = n; if (p) S.pad = p; if (h) S.handeling = h; }
      if (!def(S.pad).handelingen[S.handeling]) S.handeling = Object.keys(def(S.pad).handelingen)[0];
      await ververs(true);
    },
    toon(aan) { if (!aan && water) water.visible = false; for (const F of Object.values(figuren)) { if (!aan && F.boot) F.boot.g.visible = false; if (!aan) for (const h of Object.values(F.hulp ?? {})) h.visible = false; F.g.visible = aan && zichtbaar().includes(F); if (F.item) F.item.visible = aan && zichtbaar().includes(F); if (F.extra?.pellets && !aan) F.extra.pellets.visible = false; } tcHelper.visible = aan && tcHelper.visible; rood.visible = aan; if (!aan) { tc.detach(); for (const l of Object.values(armLijnen)) l.visible = false; for (const F of Object.values(figuren)) for (const a of Object.values(F.assen ?? {})) a.visible = false; } },
    /** Voor tests en scripts (tools/greepbank/test.cjs): zet personage, voorwerp, handeling en tijdstip, en reken één frame door. */
    async zetStand({ naam = S.naam, pad = S.pad, handeling = S.handeling, t = 0, alle = false } = {}) {
      if (!figuren[naam]) throw new Error(`personage "${naam}" is niet geladen (geladen: ${PERS.join(", ")}; zie wie= in het adres)`);
      const nieuw = pad !== S.pad || alle !== S.alle || naam !== S.naam || !figuren[naam].item;
      Object.assign(S, { naam, pad, handeling, alle, speelt: false, t, greep: null, tc: "uit", volg: null });
      if (!def(pad).handelingen[handeling]) throw new Error(`${pad} heeft geen handeling "${handeling}"`);
      if (nieuw) await ververs(true); else zetHash(`greep/${S.naam}/${S.pad}/${S.handeling}`);
      stap(0); stap(0); return true;
    },
    /** De toets voor één personage zoals hij nu staat (zie toets.js). */
    toets(naam = S.naam, opt = {}) { const F = figuren[naam]; if (!F.item || !F.res) return null; F.vorm ??= botsVorm(F.item); return toets(F.H, F.vorm, F.res, { soort: vw().soort, zit: !!beweging().zit, hangt: !!beweging().hangt, ...opt }); },
    /** De handpalm van de eerste greep van dit personage in de wereld (voor de camera van de toets). */
    palmAs(naam = S.naam) { const F = figuren[naam], k = F.res?.grepen?.[0]?.hand ?? "R"; F.m.object.updateMatrixWorld(true); const { p, q } = palmWereld(F.H, k), as = (x, y, z) => V(x, y, z).applyQuaternion(q).toArray(); return { k, p: p.toArray(), x: as(1, 0, 0), y: as(0, 1, 0), z: as(0, 0, 1) }; },
    /** De tijdstippen van deze handeling die de toets in elk geval moet meten (de uiterste standen van een zwaai). */
    sleutels: () => beweging().sleutel ?? [],
    /**
     * Zet de camera op de hand van greep nr (0 = de eerste) van dit personage, van een kant waar je de hand ook echt ZIET:
     * uit een waaier van richtingen (rug van de hand, duimkant, pinkkant, vingertoppen, schuin) vallen de richtingen af waar
     * het lijf of de arm tussen camera en hand staat. welk = 0: het vrijste zicht; welk = 1: het vrijste zicht van een andere kant
     * (minstens 70° ervandaan). Geeft { hand, zicht } (zicht = welk deel van de hand vrij te zien is, 0…1).
     */
    kijkHand(naam = S.naam, nr = 0, welk = 0, afstand = 0.6) {
      const F = figuren[naam], g = F.res?.grepen?.[Math.min(nr, (F.res?.grepen?.length ?? 1) - 1)], k = g?.hand ?? "R"; F.m.object.updateMatrixWorld(true);
      const { p, q } = palmWereld(F.H, k), L = lijfVorm(F.m), doelen = [p.clone(), ...VINGERS.map((f) => vingerPunten(F.H, k, f).at(-1).p)], R = [];
      for (const [x, y, z] of [[0, 0, -1], [0.5, 0.3, -1], [-0.5, 0.3, -1], [1, 0.2, -0.3], [-1, 0.2, -0.3], [1, 0.3, 0.4], [-1, 0.3, 0.4], [0, 1, -0.5], [0, 1, 0.3], [0.6, 0.8, 0.6], [-0.6, 0.8, 0.6], [0, 0.3, 1], [0.7, -0.4, -0.6], [-0.7, -0.4, -0.6], [0.8, -0.5, 0.5], [-0.8, -0.5, 0.5]]) {
        const d = V(x, y, z).normalize().applyQuaternion(q); if (d.y < -0.75) continue;   // niet van onder de grond
        const cam0 = p.clone().addScaledVector(d, afstand); if (cam0.y < 0.08) continue;
        // vrij zicht: geen huid tussen camera en hand (de eerste 2,5 cm bij de hand telt niet: daar zit de hand zelf aan de pols)
        const zicht = doelen.filter((t) => !L.straal(cam0, t.clone().lerp(cam0, 0.025 / Math.max(0.05, t.distanceTo(cam0)))).length).length / doelen.length;
        R.push({ d, zicht: zicht + 0.02 * (R.length ? 0 : 1) });
      }
      R.sort((a, b) => b.zicht - a.zicht); const een = R[0], twee = R.filter((r) => r.d.angleTo(een.d) > 1.2)[0] ?? R[1], kies = welk ? twee : een;
      st.doel.copy(p); st.afstand = afstand; st.hoek = Math.atan2(kies.d.x, kies.d.z); st.hoogte = Math.max(-0.3, Math.min(1.4, Math.asin(kies.d.y))); S.volg = null;
      return { hand: k, zicht: Math.min(1, kies.zicht) };
    },
    duur: () => beweging().duur, voorwerpen: () => lijstVoorwerpen().map((p) => ({ pad: p, naam: def(p).naam, handelingen: Object.keys(def(p).handelingen) })), personages: PERS, zuinig, alsRegel,
    /** Vervang de werkdata (voor scripts die grepen maken). */
    zetData(d) { data = d; data.voorwerpen ??= {}; aangepast.clear(); },
    get data() { return data; }, S, figuren,
    palm: (naam = S.naam) => { const F = figuren[naam], g = huidigeGreep(F); F.m.object.updateMatrixWorld(true); return palmWereld(F.H, grepenVan(F).find((x) => x.id === g?.id)?.hand ?? "R").p.toArray(); }, alsTekst: () => alsTekst(data), auto: async (id) => { if (id) S.greep = id; await $("#gbAuto").onclick(); }, autoAlles: async () => { const c = window.confirm; window.confirm = () => true; try { await $("#gbAutoAlles").onclick(); } finally { window.confirm = c; } }, autoMeld: () => autoMeld, aangepast, verschil: () => verschil(origineel, data),
  };
}
/** Heeft dit voorwerp grepen of handelingen (voor de knop "Met personage" in de asset-modus)? */
export const kanGrijpen = (pad, data) => VOORWERPEN.some((v) => v.pad === pad) || !!data?.voorwerpen?.[pad];
