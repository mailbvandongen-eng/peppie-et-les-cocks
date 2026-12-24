// Peppie et les Cocks — vissen op de Lot bij Le Temple-sur-Lot. Eerste, grove versie.
// Het spel is een sandbox (Bob 30-11: geen minigames op de startpagina, alleen kiezen wie je bent en Spelen). De oude missies staan nog in de code: vissen vanaf de kant, met de belly boat en de livescope op meerval, met de drone een glas water
// op de slapende Cocks laten vallen, en beverratten scheppen vanaf de steiger.
import { maakBeeldstand, STANDEN } from "./beeldstand.js";
import * as THREE from "three";
import { V, tussen, kies, klem, kortsteHoek, afstandXZ } from "./wiskunde.js";
import { maakLeven } from "./leven.js";
import { laadKarate } from "./karate.js";
import { maakVechten } from "./vechten.js";
import { laadSpullen } from "./spullen.js";
import { plaatsMeubels } from "./meubels.js";
import { maakFysica } from "./fysica.js";
import { maakSteigertalk } from "./steigertalk.js";
import { maakStoelWater } from "./stoelwater.js";   // (Bob 6-12) met stoel en al het water in
import { maakSamen } from "./samen.js";
import { maakZitten, zetOpStoel } from "./zitten.js";
import { maakStoelbreuk } from "./stoelbreuk.js";   // door een kunststof stoeltje zakken (Paul 2-12, lokaal)
import { maakTeckels } from "./teckels.js";
import { maakRijden } from "./rijden.js";
import { maakBewoners } from "./bewoners.js";
import { maakNicoleNet } from "./nicolenet.js";
import { KARAKTERS, karakter, geldig, plaatje, magTalk } from "./karakters.js";   // wie je kunt spelen (Bob 5-12: Kies karakter)
import { maakKarakterKeuze } from "./karakterkeuze.js";
import { maakMaaier } from "./maaier.js";   // Jans zitmaaier (Bob 5-12)   // Nicole en het oude schepnetje bij het zwembad (lokaal 2-12)
import { maakNacht } from "./nacht.js";
import { maakGroeneBoot } from "./groeneboot.js";
import { maakBlauweBoot } from "./blauweboot.js";
import { maakZwemmen } from "./zwemmen.js";
import { maakUltralight } from "./ultralight.js";
import { icoon, BIJ } from "./iconen.js";
import { maakController } from "./controller.js";
import { maakWimKabel } from "./kabel.js";
import { maakDaveRaam } from "./daveraam.js";
import { maakWakker } from "./wakker.js";
import { balVuist } from "./vuist.js";   /* de slaper wakker maken (Bob 5-12) */
import { maakDavePlas } from "./dave.js";   /* Dave aan de rand van de steiger (S19, lokaal 1-12) */
import { maakVerte } from "./verte.js";
import { laadMensen, maakMens, zetBril, zetMuts } from "./mensen.js";
import { Effecten } from "./effecten.js";
import { Livescope } from "./livescope.js";
import { Chirp } from "./chirp.js";
import { bouwWereld } from "./wereld.js";
import { laadVisspullen, HOUDING, MOLEN_Z, mengHouding, legInHand, elleboogHengel, drilHouding, worpHouding, lijfYaw, maakLijn, spanLijn, LIJN } from "./hengel.js";   /* lokaal 1-12: de hengel in de hand (S12/S18) */
import { Kippen } from "./kippen.js";
import { maakBellyboat2 as maakBellyboat, laadBoten } from "./bellyboat.js";
import { maakWater } from "./water.js";
import { laadBomen } from "./natuur.js";
import { fase as meetFaseEcht, beeld as meetBeeld, bezig as meetBezig, startscherm as meetStartscherm, gebeurtenis as meetGebeurtenis, zetPlek as meetPlek, tijdVoor as meetTijd, zetRenderer as meetRenderer, meld as meetMeld, zetTeller as meetTeller } from "./meting.js";   // (Bob 14-12) stille meting op het echte toestel
import { lodVoor, lodNa } from "./lod.js";   // (13-12) lichte versies op afstand, alleen tijdens het tekenen
import { maakVisbestand } from "./vissen.js";
import { maakWaterplanten } from "./planten.js";
import { bouwStructuur } from "./structuur.js";
import { Aasgedrag, Dril, DodeDril /* rommel aan de haak (S15, lokaal 1-12) */, Wolken, jaagAchter, drilPlek } from "./meerval.js";
import { maakMeervalhengel } from "./meervalhengel.js";
import { laadGlb } from "./lader.js";
import { maakHanden, houd, visGreep, zetVis } from "./grepen.js";   /* visGreep, zetVis: lokaal 2-12 (R29) */

const $ = (q) => document.querySelector(q);
// (Bob 17-12, meting) De botten van elk geraamte (mensen, kippen, teckels, ...) gingen bij ELKE render-aanroep opnieuw naar de videokaart: het gewone
// beeld, de spiegeling en de schaduwkaart, dus 2 à 3 keer per beeld, ± 130 uploads per beeld. Binnen één beeld bewegen de botten niet: nu één keer
// per beeld (skelBeeld telt op in lus). Zelfde beeld, veel minder werk voor de telefoon. ?skeloud: zoals eerst.
let skelBeeld = 0; if (!new URLSearchParams(location.search).has("skeloud")) { const bijwerken = THREE.Skeleton.prototype.update; THREE.Skeleton.prototype.update = function () { if (this.__beeld === skelBeeld) return; this.__beeld = skelBeeld; bijwerken.call(this); }; }
// (Bob 16-12) de laadbalk loopt nu mee met de echte stappen van het laden (eerst stond hij na de mensen al vol, en dan nog 10 s niets)
const LAADSTAPPEN = ["modules", "verte", "bomen", "mensen", "karate", "visspullen", "kippen", "meubels", "spullen", "teckels", "weide", "maaier", "boten", "alles geladen", "bundel", "warm", "shaders"];
const laadBalk = (v) => { const e = document.getElementById("laden"); if (e && !e.hidden) e.style.setProperty("--v", Math.max(+(e.style.getPropertyValue("--v") || 0), Math.min(1, v)).toFixed(3)); };
const meetFase = (naam) => { meetFaseEcht(naam); const i = LAADSTAPPEN.indexOf(naam); if (i >= 0) laadBalk((i + 1) / LAADSTAPPEN.length); };
const telefoon = matchMedia("(pointer: coarse)").matches;
// (13-12, snelheidsronde 2) Later laden: wat je bij de start niet nodig hebt (de inrichting van de duiventil en de keuken, de kerstspullen), komt pas
// na het startscherm binnen, één ding tegelijk, zodat het startscherm eerder verschijnt en er bij de start minder te downloaden is.
// Testen (Playwright: navigator.webdriver) laden alles vooraf zoals eerst, tenzij ?later; ?nulater laadt altijd alles vooraf.
// (hotfix 13-12, Bob: "het bevriest af en toe, alsof hij laadt") Standaard UIT: het laden en bundelen na het startscherm gaf haperingen tijdens het
// spelen (gemeten met tools/haperen.cjs). Alleen nog met ?later, om verder aan te werken.
const LATER = [], laterAan = new URLSearchParams(location.search).has("later");
const later = (naam, f) => (laterAan ? (LATER.push([naam, f]), null) : f());

// ---------- beeld ----------
const renderer = new THREE.WebGLRenderer({ antialias: !telefoon, powerPreference: "high-performance" }); meetRenderer(renderer);
// ?snel: een lichte stand voor de tests op de server (geen videokaart): lage resolutie, geen schaduwen. Het spel zelf is hetzelfde.
const SNEL = new URLSearchParams(location.search).has("snel");
renderer.setPixelRatio(SNEL ? 0.5 : Math.min(devicePixelRatio, telefoon ? 1.5 : 2)); renderer.shadowMap.enabled = !SNEL; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); const beeld = maakBeeldstand({ renderer, scene, telefoon, snel: SNEL });   /* Beeld: Vanzelf/Laag/Gewoon/Hoog (src/beeldstand.js) */ scene.background = new THREE.Color("#a9cfe8"); scene.fog = new THREE.Fog("#c4d6e2", 350, 3600);   /* ver zicht: de heuvels van het Lotdal (src/verte.js) */
const camera = new THREE.PerspectiveCamera(58, 1, 0.08, 4200), pipCam = new THREE.PerspectiveCamera(40, 1.3, 0.1, 300);
const hemel = new THREE.HemisphereLight("#dcefff", "#6f7a4e", 0.9); scene.add(hemel);
const zon = new THREE.DirectionalLight("#fff2d8", 2.6); zon.castShadow = true; zon.shadow.mapSize.set(2048, 2048); Object.assign(zon.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 }); zon.shadow.bias = -0.0006; zon.shadow.camera.layers.enable(5) /* (13-12) laag 5: alleen voor de schaduwkaart (src/bundel.js, src/natuur.js) */; scene.add(zon, zon.target);
// Schaduw slim (lokaal 1-12, plan-snelheid stap 2). Eén regel voor wie schaduw werpt: een mesh die kleiner is dan SCHADUW.min (grootste maat
// in de wereld) werpt geen schaduw (blikjes, flessen, pellets, potjes, kleine onderdelen), behalve wat aan een bot van een mens of dier vastzit
// (pet, bril, haar, drank in de hand) en de bomen/struiken (InstancedMesh). Ontvangen blijft. Wat later bijkomt, wordt na het tekenen elke seconde bekeken.
const SCHADUW = { min: telefoon ? 0.35 : 0.15, aanBot: 0.05 }, schaduwKlein = new WeakMap(), schaduwDoos = new THREE.Box3(), schaduwMaat = new THREE.Vector3(); let schaduwWacht = 0;
function werptSchaduw(o) { if (o.isInstancedMesh) return true; const g = o.geometry; if (!g) return false; if (!g.boundingBox) g.computeBoundingBox();
  schaduwDoos.copy(g.boundingBox).applyMatrix4(o.matrixWorld).getSize(schaduwMaat); const z = Math.max(schaduwMaat.x, schaduwMaat.y, schaduwMaat.z);
  if (z >= SCHADUW.min) return true; for (let a = o.parent; a; a = a.parent) if (a.isBone) return z >= SCHADUW.aanBot; return false; }
function schaduwRegel() { scene.traverse((o) => { if (!o.isMesh || !o.castShadow) return; let klein = schaduwKlein.get(o); if (klein === undefined) schaduwKlein.set(o, klein = !werptSchaduw(o)); if (klein) o.castShadow = false; }); }
// De schaduwkaart volgt het camera-doel, in hele texels verschoven (dan kruipen de schaduwranden niet). Telefoon: 40 × 40 m, 10 m naar voren in de
// kijkrichting (je ziet vooral wat voor je ligt), kaart 1024 (± 4 cm per texel, net als de pc); pc: 90 × 90 m, kaart 2048, zoals het was.
// Niet elk beeld opnieuw (zon.shadow.autoUpdate uit, needsUpdate per beeld): pc elk beeld; telefoon niet in een beeld waarin het water al spiegelt,
// en als het water niet spiegelt om het andere beeld. Tussendoor blijft de oude kaart met zijn eigen matrix staan, dus stilstaande schaduw schuift niet.
// Type blijft PCFSoftShadowMap: three r187 tekent dat al als PCFShadowMap (soft is eruit gehaald); BasicShadowMap (goedkoper) gaf zichtbaar blokkerige randen, afgekeurd.
const SCHADUW_OUD = location.search.includes("schaduwoud");   // meetknop: ?schaduwoud zet alles van hierboven uit (de oude schaduw), voor voor/na-metingen
const SCH = { half: telefoon && !SCHADUW_OUD ? 20 : 45, vooruit: telefoon && !SCHADUW_OUD ? 10 : 0 };
if (!SCHADUW_OUD) { if (telefoon) zon.shadow.mapSize.set(1024, 1024); Object.assign(zon.shadow.camera, { left: -SCH.half, right: SCH.half, top: SCH.half, bottom: -SCH.half }); zon.shadow.camera.updateProjectionMatrix(); zon.shadow.autoUpdate = false; }
const zonAf = V(40, 70, 25), zonZ = zonAf.clone().normalize(), zonX = V(0, 1, 0).cross(zonZ).normalize(), zonY = zonZ.clone().cross(zonX);
const zonBasis = V(0, 0, 0), zonGezet = V(NaN, 0, 0), zonKijk = V(0, 0, 0); let beeldNr = 0, schaduwSinds = 9, spiegelLaatst = -9, renderTel = 0;
function schaduwVoorBeeld() { if (SCHADUW_OUD) return; const t = zon.target.position; if (!t.equals(zonGezet)) zonBasis.copy(t); t.copy(zonBasis);   // het spel zet elk beeld zijn eigen doel
  const menu = spel.modus === "menu", half = menu ? 45 : SCH.half, sc = zon.shadow.camera;   // het menu kijkt van ver over het hele terrein: dan het grote gebied
  if (sc.right !== half) { Object.assign(sc, { left: -half, right: half, top: half, bottom: -half }); sc.updateProjectionMatrix(); schaduwSinds = 9; }
  if (SCH.vooruit && !menu) { camera.getWorldDirection(zonKijk).setY(0); if (zonKijk.lengthSq() > 1e-4) t.addScaledVector(zonKijk.normalize(), SCH.vooruit); }
  const s = 2 * half / zon.shadow.mapSize.x, a = Math.round(t.dot(zonX) / s) * s, b = Math.round(t.dot(zonY) / s) * s, c = t.dot(zonZ);
  t.copy(zonX).multiplyScalar(a).addScaledVector(zonY, b).addScaledVector(zonZ, c); zonGezet.copy(t); zon.position.copy(t).add(zonAf);
  beeldNr++; const spiegelt = renderer.info.render.frame !== renderTel; if (spiegelt) spiegelLaatst = beeldNr;   // het water rendert vóór het gewone beeld
  const nu = !telefoon || schaduwSinds >= 3 || (!spiegelt && (beeldNr - spiegelLaatst <= 2 || schaduwSinds >= 2));
  zon.shadow.needsUpdate = nu && !W.gpuUit?.schaduw; schaduwSinds = nu ? 1 : schaduwSinds + 1; }
// (hotfix 13-12, Bob: liggend vulde het beeld maar de linkerhelft) iOS geeft bij het draaien soms een resize-gebeurtenis terwijl innerWidth nog de oude
// maat heeft, of helemaal geen (beginscherm-app). Daarom ook bij orientationchange en visualViewport, en elk beeld een goedkope controle (maatKlopt).
let maatB = 0, maatH = 0;
function pasAan() { maatB = innerWidth; maatH = innerHeight; renderer.setSize(maatB, maatH); camera.aspect = maatB / maatH; camera.updateProjectionMatrix(); }
addEventListener("resize", pasAan); addEventListener("orientationchange", () => setTimeout(() => dispatchEvent(new Event("resize")), 250)); window.visualViewport?.addEventListener("resize", pasAan); pasAan();
/** Elk beeld: is het venster anders dan het beeld? Dan alles opnieuw op maat (ook de spiegeling en wie verder naar resize luistert). */
function maatKlopt() { if (innerWidth !== maatB || innerHeight !== maatH) { pasAan(); dispatchEvent(new Event("resize")); } }

// ---------- geluid: een paar eenvoudige klanken ----------
const geluid = { ctx: null,
  start() { this.ctx ??= new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume?.(); this.laad(); },
  // alleen echte opnames (Bob, 28-11): de zelfgemaakte piepjes en ruis staan uit
  toon() {},
  toonOud({ freq, freq2 = freq, duur, type = "sine", gain = 0.1, start = 0 }) { const c = this.ctx; if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + start; o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t + duur); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + duur); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + duur + 0.02); },
  ruis() {},
  ruisOud({ duur, freq = 1200, gain = 0.3, start = 0 }) { const c = this.ctx; if (!c) return; const n = Math.ceil(c.sampleRate * duur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = "lowpass"; f.frequency.value = freq; g.gain.value = gain; s.connect(f); f.connect(g); g.connect(c.destination); s.start(c.currentTime + start); },
  plons(v = 1) { this.speel("plons-meerval", { gain: Math.min(1, v * 0.8), rate: 1.25 }); },
  piep() { for (let i = 0; i < 4; i++) this.toon({ freq: 2300, duur: 0.07, gain: 0.04, start: i * 0.11 }); },
  goed() { [523, 659, 784, 1047].forEach((f, i) => this.toon({ freq: f, duur: 0.22, type: "triangle", gain: 0.09, start: i * 0.11 })); },
  fout() { this.toon({ freq: 220, freq2: 110, duur: 0.4, type: "sawtooth", gain: 0.06 }); },
  snurk() { this.ruis({ duur: 1.1, freq: 260, gain: 0.35 }); this.ruis({ duur: 0.9, freq: 700, gain: 0.12, start: 1.3 }); },
  slip() { this.ruis({ duur: 0.25, freq: 5000, gain: 0.12 }); },
  // echte opnames (assets/geluid/*.mp3); wat er (nog) niet is, blijft stil. stemmen.json: [{ "bestand": "...", "wanneer": "beet|groot|duik|binnen" }]
  buf: {}, stemmen: [], lus: {},
  async laad() { if (this.geladen) return; this.geladen = true; const c = this.ctx;
    for (const n of ["auw", "plons-meerval", "slip", "reel", "rivier-vogels", "kabbelen", "wind-bomen", "haan", "kippen", "kip-dichtbij", "proost", "slok", "klap", "zwiep", "oef", "trap", "beetmelder", "motor", "autodeur", "motorstart", "krekels-avond", "wim-heerlijk", "rekening-120", "jan-niet-om", "jan-stabiel", "wim-niet-leuk", "haak-zit-er-nog-in", "schapen", "schaap-bang", "ezel", "knap", "poep", "zeil-stap", "boot-bots", "boef", "kip-schrik", "hengelbel", "bel", "fles-neer", "pellets-bak", "pellets-roeren", "maaier", "maaier-start", ...["boer-1", "boer-2", "boer-3", "boer-4", "boer-5", "boer-6", "scheet-1", "scheet-2", "scheet-3", "scheet-4", "scheet-5", "scheet-6", "aansteker"].map((x) => "talk/" + x) /* (Bob 5-12) boeren, scheten en de aansteker bij de steigertalk (src/rookwijn.js) */ /* de zitmaaier (Bob 5-12) */ /* restaurantbelletje op de tafel (lokaal 1-12) */]) fetch(`assets/geluid/${n}.mp3?v=${window.VERSIE ?? ""}`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((a) => a && c.decodeAudioData(a)).then((b) => { if (b) this.buf[n] = b; }).catch(() => {});
    fetch(`assets/geluid/stemmen.json?v=${window.VERSIE ?? ""}`).then((r) => (r.ok ? r.json() : [])).then((l) => { this.stemmen = l; for (const s_ of l) if (!s_.lui) fetch(`assets/geluid/${s_.bestand}`).then((r) => r.arrayBuffer()).then((a) => c.decodeAudioData(a)).then((b) => { s_.buf = b; }).catch(() => {}); }).catch(() => {}); },
  /** Muziek (de JBL): als gewone audio, pas geladen als hij aangaat, en niet uitgepakt in het geheugen (scheelt ± 100 MB op de telefoon). */
  muziek(n, sterk) { this.mz ??= {}; let a = this.mz[n];
    if (!a && sterk > 0.02) { a = this.mz[n] = new Audio(`assets/geluid/${n}.mp3?v=${window.VERSIE ?? ""}`); a.loop = true; a.preload = "auto"; }
    if (!a) return; a.volume = Math.max(0, Math.min(1, sterk)); if (sterk > 0.02 && a.paused) a.play().catch(() => {}); else if (sterk <= 0.02 && !a.paused) a.pause(); },
  /** Een stukje uit een opname (kippen, de haan): vanaf een willekeurige plek, met in- en uitfaden. */
  stuk(n, duur, gain = 1) { const c = this.ctx, b = this.buf[n]; if (!c || !b) return; const s_ = c.createBufferSource(), g = c.createGain(), van = Math.random() * Math.max(0, b.duration - duur), t = c.currentTime;
    s_.buffer = b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.08); g.gain.setValueAtTime(gain, t + duur - 0.25); g.gain.linearRampToValueAtTime(0, t + duur); s_.connect(g); g.connect(c.destination); s_.start(t, van, duur); },
  speel(n, { gain = 1, rate = 1 } = {}) { const c = this.ctx, b = this.buf[n]; if (!c || !b) return; const s_ = c.createBufferSource(), g = c.createGain(); s_.buffer = b; s_.playbackRate.value = rate; g.gain.value = gain; s_.connect(g); g.connect(c.destination); s_.start(); },
  /** (Bob 5-12) een opname bij iemand: links of rechts en zachter naarmate hij verder van de camera is (boeren en scheten bij de steigertalk).
   *  p = de plek (wereld). Geeft de bron terug (om meteen stil te zetten als iemand gaat typen), of null. */
  speelBij(n, p, { gain = 1, rate = 1 } = {}) { const c = this.ctx, b = this.buf[n]; if (!c || !b || !p) return null; const s_ = c.createBufferSource(), g = c.createGain(); s_.buffer = b; s_.playbackRate.value = rate;
    const cp = camera.position, d = V(p.x - cp.x, p.y - cp.y, p.z - cp.z), l = Math.max(0.5, d.length()), r = V(1, 0, 0).applyQuaternion(camera.quaternion); g.gain.value = gain / (1 + Math.max(0, l - 2) * 0.12);
    let uit = g; if (c.createStereoPanner) { const pan = c.createStereoPanner(); pan.pan.value = klem(d.dot(r) / l, -1, 1) * 0.75; g.connect(pan); uit = pan; } s_.connect(g); uit.connect(c.destination); s_.start(); return s_; },
  /** Een opname die doorloopt zolang hij nodig is (de slip, de reel): sterkte 0 = uit. */
  zet(n, sterk, rate = 1) { const c = this.ctx, b = this.buf[n]; if (!c || !b) return; let l = this.lus[n];
    if (!l && sterk > 0.02) { const s_ = c.createBufferSource(), g = c.createGain(); s_.buffer = b; s_.loop = true; g.gain.value = 0; s_.connect(g); g.connect(c.destination); s_.start(); l = this.lus[n] = { s: s_, g }; }
    if (l) { l.g.gain.setTargetAtTime(sterk, c.currentTime, 0.05); l.s.playbackRate.setTargetAtTime(rate, c.currentTime, 0.1); } },
  /** (Bob 4-12) één bepaalde opname uit stemmen.json afspelen (steigertalk); geeft de duur (s), of 0 als hij er (nog) niet is. */
  /** (Bob 4-12) stemmen iets sneller en dus hoger ("een beetje Donald Duck"): assets/gedrag.json steigertalk.stem_snelheid */
  get stemTempo() { return W.gedrag?.steigertalk?.stem_snelheid ?? 1.2; },
  speelStem(s_) { if (!s_?.buf || !this.ctx) return 0; this.stopStem(); const b = this.ctx.createBufferSource(); b.buffer = s_.buf; b.playbackRate.value = this.stemTempo; b.connect(this.ctx.destination); b.start(); this.stemBron = b; this.stemTot = this.ctx.currentTime + s_.buf.duration / this.stemTempo; this.spreker(s_); return s_.buf.duration / this.stemTempo; },   /* stemTot: tot wanneer er een echte stem klinkt (src/wormsstem.js wacht daarop) */
  /** (Bob 4-12) wie praat: zijn kop met de tekst er kort onder in de hoek (ook te lezen met het geluid uit). Gelach heeft geen wie of tekst: dan niets. */
  spreker(s_) { const el = document.querySelector("#spreker"); if (!el) return; clearTimeout(this.sprekerT); if (!s_?.tekst || spel.modus !== "talk") { el.hidden = true; return; }   /* (Bob 5-12) alleen bij steigertalk */
    el.querySelector("img").hidden = !s_.wie; if (s_.wie) el.querySelector("img").src = plaatje(s_.wie); el.querySelector("span").textContent = s_.tekst; el.hidden = false;
    this.sprekerT = setTimeout(() => { el.hidden = true; }, ((s_.buf?.duration ?? 2) / this.stemTempo + 0.9) * 1000); },
  /** De opname van speelStem meteen stil (iemand gaat typen in de chat). */
  stopStem() { try { this.stemBron?.stop(); } catch {} this.stemBron = null; this.spreker(null); },
  stem(wanneer) { const l = this.stemmen.filter((s_) => s_.wanneer === wanneer && s_.buf); if (!l.length || this.ctx.currentTime < (this.stilTot ?? 0)) return; const s_ = l[(Math.random() * l.length) | 0], b = this.ctx.createBufferSource(); b.buffer = s_.buf; b.playbackRate.value = this.stemTempo; b.connect(this.ctx.destination); b.start(); this.spreker(s_); this.stilTot = this.ctx.currentTime + s_.buf.duration + 4; },
  /** De portofoon (Alecto FR300OE) bij het indrukken van de spreektoets: korte ruis en de roger-piep (lokaal 2-12). Staat klaar: het spel heeft
   *  nog geen handeling met de portofoon; wie die bouwt, roept geluid.portofoon() aan. De twee opnames worden pas bij de eerste keer gehaald. */
  portofoon(gain = 0.8) { const c = this.ctx; if (!c) return;
    Promise.all(["portofoon-ruis", "portofoon-piep"].map((n) => this.buf[n] ?? fetch(`assets/geluid/${n}.mp3?v=${window.VERSIE ?? ""}`).then((r) => r.arrayBuffer()).then((a) => c.decodeAudioData(a)).then((b) => (this.buf[n] = b))))
      .then(([ruis]) => { this.speel("portofoon-ruis", { gain }); setTimeout(() => this.speel("portofoon-piep", { gain }), ruis.duration * 1000); }).catch(() => {}); },
  // kippen: getok, gekakel en de haan (zacht, en alleen als je er dichtbij bent)
  tok(v = 1) { this.stuk("kip-dichtbij", 1.4, 0.5 * v); },
  tokOud(v = 1) { for (let i = 0; i < 2 + ((Math.random() * 3) | 0); i++) this.toon({ freq: 520 + Math.random() * 80, freq2: 380, duur: 0.07, type: "square", gain: 0.018 * v, start: i * 0.16 }); },
  kakel(v = 1) { this.stuk("kippen", 2.6, 0.6 * v); },
  // een geschopte kip: "pkoooook" (een echte alarmroep), elke keer net iets hoger of lager
  schrik(v = 1) { this.speel("kip-schrik", { gain: 0.75 * v, rate: 0.92 + Math.random() * 0.2 }); },
  kakelOud(v = 1) { for (let i = 0; i < 7; i++) this.toon({ freq: 600 + Math.random() * 300, freq2: 420, duur: 0.08, type: "square", gain: 0.022 * v, start: i * 0.1 + (i > 4 ? 0.15 : 0) }); },
  kraai(v = 1) { this.speel("haan", { gain: 0.45 * v }); },
  kraaiOud(v = 1) { [[420, 560, 0.18], [560, 700, 0.16], [700, 760, 0.5], [760, 520, 0.35]].reduce((t, [a, b, d]) => { this.toon({ freq: a, freq2: b, duur: d, type: "sawtooth", gain: 0.03 * v, start: t }); this.toon({ freq: a * 2, freq2: b * 2, duur: d, type: "triangle", gain: 0.015 * v, start: t }); return t + d * 0.9; }, 0); },
};

// ---------- laden ----------
meetFase("modules"); const data = await (await fetch(`data/lot.json?v=${window.VERSIE ?? ""}`)).json();
const W = bouwWereld(data, scene);
const kipRust = { kip: 0, haan: 0 };   // wanneer een kip / de haan uit zichzelf weer geluid mag maken (Bob 5-12)
// de lucht: een echte foto-lucht (Poly Haven, CC0), ook als licht en weerkaatsing voor alles in de wereld
// (lokaal 1-12, plan-snelheid stap 7) telefoon: dezelfde foto als KTX2 (assets/lucht.ktx2, zelfde maat, gecomprimeerd: 3 in plaats van 24 MB geheugen)
{ const lucht = telefoon && !new URLSearchParams(location.search).has("ktx2oud") ? await (await import("../lib/three-addons.js")).ktx2Loader().loadAsync(`assets/lucht.ktx2?v=${window.VERSIE ?? ""}`) : await new THREE.TextureLoader().loadAsync(`assets/lucht.jpg?v=${window.VERSIE ?? ""}`); lucht.mapping = THREE.EquirectangularReflectionMapping; lucht.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer); scene.backgroundRotation.y = 1.2; scene.environmentIntensity = 0.55; scene.environmentRotation.y = 1.2;
  // (lokaal 1-12, plan-snelheid stap 7) telefoon: three maakt van de foto een achtergrondkubus van 1536 px per zijde (72 MB); 768 px heeft net zoveel
  // pixels per graad als de foto (14 MB). De belichting (PMREM) uit een kubus van 256 px in plaats van 512 (4 in plaats van 16 MB); de foto zelf kan dan weg.
  // ?ktx2oud in het adres: weer zoals three het zelf doet (kubus 1536, PMREM 512), om te vergelijken
  if (telefoon && !new URLSearchParams(location.search).has("ktx2oud")) { const kubus = (n) => new THREE.WebGLCubeRenderTarget(n).fromEquirectangularTexture(renderer, lucht), klein = kubus(256);
    scene.environment = pm.fromCubemap(klein.texture).texture; klein.dispose(); scene.background = kubus(lucht.image.height / 2).texture; lucht.dispose(); }
  else { scene.background = lucht; scene.environment = pm.fromEquirectangular(lucht).texture; }   // pc: volle kwaliteit
  pm.dispose(); }
W.water.visible = false;
await maakVerte({ scene, W }); meetFase("verte");   // de echte overkant en heuvels (IGN-luchtfoto en hoogtes)
const water = maakWater(renderer, scene, camera, W, { telefoon }); water.zonderBeeld = () => spel.geenBeeld || (window.__zonderBeeld && !spel.tekenNu);   /* geen spiegelpas als dit keer niet getekend wordt */
for (const b of W.bomenLijst) b.y = W.hoogte(b.x, b.z);
const bomen = await laadBomen(renderer, scene, W.bomenLijst, { telefoon }); meetFase("bomen");
const planten = maakWaterplanten(scene, W, { telefoon });
await laadMensen((v) => laadBalk((LAADSTAPPEN.indexOf("bomen") + 1 + v) / LAADSTAPPEN.length)); meetFase("mensen");
await laadKarate(); meetFase("karate");   // stoten en trappen (motion capture), voor het vechten
const spul = await laadVisspullen(scene); meetFase("visspullen");
const fx = new Effecten(scene);
bouwStructuur(scene, W, { start: W.steiger.eind.clone().addScaledVector(W.huis.u, 32), u: W.huis.u, t: W.huis.t });
const vb = await maakVisbestand(scene, W, { telefoon, fx: (p, n) => spetter(p, n, 0.7), geluid: (afst) => { if (afst < 60) geluid.plons(Math.max(0.1, 0.6 - afst / 100)); } });
const mens = (rol) => { const m = maakMens(rol), g = new THREE.Group(); m.object.position.set(0, 0, 0); m.object.rotation.set(0, 0, 0); m.object.visible = true; g.add(m.object); scene.add(g); m.detail(true, true); opZool(m); return { m, g }; };
/** De zolen op de vloer: in de staande houding zit de onderkant van de schoenen bij elk personage 1,2-1,9 cm onder zijn oorsprong (de bewegingen zijn
 *  van één skelet), en bij het lopen tot 2,6 cm. Het model gaat zoveel omhoog dat de zolen in de staande houding precies op de vloer staan. (lokaal 1-12) */
function opZool(m) { m.object.position.y = 0; m.zet("staan", 1, 0, true); m.mixer.update(0); m.object.updateMatrixWorld(true); m.object.position.y = Math.max(0, -m.zool()); }
const dom = W.domein;
const huis = W.huis, u = huis.u, t = huis.t; // u = naar de rivier, t = langs de oever
// de vier Cocks: Paul (koperrood haar) speel jij; Bob slaapt zijn roes uit in de toren; Dave (witte pet) en Wim (randje, Fristi) zijn in de tuin
// de vier Cocks; wie je speelt kies je in het menu. Van de anderen slaapt er één zijn roes uit in de toren (de drone-missie),
// staat er één op de middelste steiger en zit er één aan de picknicktafel.
const C = { paul: mens("paul"), dave: mens("dave"), bob: mens("bob"), wim: mens("wim") };
// Paul met GoPro, Wim groot en dik met zijn zwarte bril, Bob kaal, Dave met de witte pet (die zit in het model, tools/ubc)
// de figuren zijn stijlfiguren (Universal Base Characters, tools/ubc); Wim is lang
C.wim.m.object.scale.multiplyScalar(1.07); opZool(C.wim.m);   // de zolen opnieuw gemeten op zijn nieuwe maat (lokaal 1-12)
zetBril(C.wim.m, "zwart");   // Pauls GoPro zit nu in zijn model (tools/ubc, op een band om zijn hoofd)
let peppie = C.paul, cocks = C.bob, rest = [C.dave, C.wim];
// Waar sta je op? Eén antwoord voor iedereen en alles (spelers, bots, kippen, teckels, hoopjes, pellets): de steiger, anders een vlak dat boven het gras
// uitsteekt (tegelrand en terras, src/domein.js vlakken), anders het gras; en daar bovenop wat er los op ligt (het uitgeklapte zeil meldt zich aan via
// W.extraVloer). Eerst rekende alles met de hoogte van het gras en zakte het door tegels en zeil. (lokaal 30-11)
W.extraVloer = [];
W.vloer = (x, z, yNu = null) => { let y = W.opSteiger(x, z) ?? W.opVlak?.(x, z, yNu) ?? W.hoogte(x, z); for (const f of W.extraVloer) { const e = f(x, z); if (e != null && e > y) y = e; } return y; };
// Lopen over randen (lokaal 1-12): wie loopt (spelers, bots, Jan en Nicole, kippen, teckels) heeft voeten om zich heen, tot r van zijn midden. Een rand tot
// STAP (30 cm) hoger stap je op: zodra een voet erboven komt, sta je erop (W.vloerLoper). Hoger is een muur: zo dichtbij kom je niet (W.magLoper). Naar beneden
// stap of spring je gewoon. yNu = de hoogte waar je nu staat (null: de vloer onder je midden). Eerst telde alleen de vloer onder het midden: de voeten gingen
// tot 36-49 cm in de rand van een steiger of de tegels, en een steiger van 48 cm hoog liep je zo op.
{ const STAP = 0.3, RING = Array.from({ length: 8 }, (_, i) => [Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)]);
  W.STAP = STAP;
  // de vloer met wat het is (steiger, vlak, zeil of gras): op een helling van gras volg je het gras onder je midden, alleen een ánder stuk vloer (een rand) til je op
  const metSoort = (x, z, yNu = null) => { const s = W.opSteiger(x, z), v = s == null ? W.opVlak?.(x, z, yNu) : null; let y = s ?? v ?? W.hoogte(x, z), k = s != null ? "s" + s : v != null ? "v" + v : "g"; for (const f of W.extraVloer) { const e = f(x, z); if (e != null && e > y) { y = e; k = "z"; } } return [y, k]; };
  // waar de voeten kunnen staan: met een looprichting (yaw) tot r voor en achter en 11 cm opzij; zonder: een kring met straal r (alleen randen, niet de helling)
  const punten = (x, z, r, yaw) => { const l = []; if (yaw == null) { for (const k of [0.5, 1]) for (const [a, b] of RING) l.push([x + a * r * k, z + b * r * k]); return l; }
    const fx = Math.sin(yaw), fz = Math.cos(yaw), zij = r >= 0.13 ? 0.11 : r * 0.6; for (const f of [-1, -0.5, 0, 0.5, 1]) for (const z_ of f === 0 || Math.abs(f) === 0.5 ? [-zij, 0, zij] : [0]) if (f || z_) l.push([x + fx * f * r + fz * z_, z + fz * f * r - fx * z_]); return l; };
  W.vloerLoper = (x, z, yNu = null, r = 0.3, yaw = null) => { const [h0, k0] = metSoort(x, z, yNu), max = (yNu ?? h0) + STAP + 0.005; let y = h0;
    // een ander stuk vloer (een rand): erop; hetzelfde gras: alleen op een steile helling, en dan zo dat de voet hooguit 2 cm in het gras staat
    for (const [px, pz] of punten(x, z, r, yaw)) { const [h, kh] = metSoort(px, pz, yNu); if (h > max) continue; if (kh !== k0 && !(kh[0] === "v" && k0[0] === "v")) { if (h > y) y = h; }   /* (Bob 1-12) niet tussen twee vlakken: op een trap bleef je anders op de trede achter je staan en kwam je nooit naar beneden */ else if (yaw != null && h - 0.02 > y) y = h - 0.02; } return y; };
  W.magLoper = (x, z, yNu = null, r = 0.3, yaw = null) => { const max = (yNu ?? W.vloer(x, z)) + STAP + 0.005; if (W.vloer(x, z, yNu) > max) return false; for (const [px, pz] of punten(x, z, r, yaw)) if (W.vloer(px, pz, yNu) > max) return false; return true; };
  /** Zet iemand die op p staat een stap naar (nx, nz) als dat mag (geen hoge rand), en op de goede hoogte. Geeft false als de stap niet mag. */
  W.stapNaar = (p, nx, nz, r = 0.3) => { const yNu = Math.max(p.y, W.vloer(p.x, p.z, p.y)), yaw = Math.atan2(nx - p.x, nz - p.z), ok = W.magLoper(nx, nz, yNu, r, yaw); if (ok) { p.x = nx; p.z = nz; } p.y = W.vloerLoper(p.x, p.z, yNu, r, yaw); return ok; }; }
const plekken = (() => { const zet = (w, lx, lz, rot, houding, zit) => { const p = dom.wereld(lx, 0, lz); w.g.position.set(p.x, W.vloer(p.x, p.z), p.z); w.g.rotation.set(0, huis.yaw + rot, 0); w.m.zet(houding, 1, houding === "zitten" ? 0 : null, !!zit);   /* zitten: direct, want hieronder wordt de heup gemeten (lokaal 30-11) */ w.zit = !!zit; w.houding = houding; w.m.mixer.update(0.01); if (zit) { const tf = W.tafelVoor?.(p) ?? dom.wereld(-6.5, 0, dom.oeverZ(-6.5) - 6); /* recht tegenover je plek aan de lange tafel (lokaal 1-12) */ w.g.updateMatrixWorld(true);
      // de knieën wijzen naar de tafel: meet waar ze nu heen wijzen en draai bij
      const kn = w.m.plek("DEF-shinL").add(w.m.plek("DEF-shinR")).multiplyScalar(0.5).sub(w.m.heup.getWorldPosition(V())); w.g.rotation.y += Math.atan2(tf.x - p.x, tf.z - p.z) - Math.atan2(kn.x, kn.z); w.g.updateMatrixWorld(true);
      // de billen precies óp de bank: het laagste punt van billen en dijen van dít personage (op de huid gemeten) op de zitting van het model eronder (lokaal 1-12)
      // (lokaal 2-12, R30) Nu met dezelfde som als op een stoel (src/zitten.js zetOpStoel, de onderkant van de billen): zitvlak() was in de zithouding
      // de onderkant van de knie, onder het blad; de straal van daar raakte het blad en Dave zweefde 30 cm boven de bank (als je Wim speelde).
      { const st = W.tafelStoel?.(w.g.position); if (st) zetOpStoel(w, st, w.g.rotation.y); }
      W.zetTafelDrank?.(w, p, tf); } w.plekYaw = w.g.rotation.y;
    // terug naar je plek: lopen in plaats van verspringen (lokaal 30-11). Pas op de plek zelf ga je weer zitten of staan; direct = meteen (bij het begin van een spel).
    w.terug = (direct = false) => { const doel = dom.wereld(lx, 0, lz); if (direct || afstandXZ(doel, w.g.position) < (zit ? 1.1 : 0.4)) { w.terugLoop = null; zet(w, lx, lz, rot, houding, zit); } else { w.zit = false; w.houding = null; w.terugLoop = { p: zit && W.tafelInstap ? W.tafelInstap(doel.x, doel.z) : doel, r: zit ? 0.35 : 0.3, klaar: () => zet(w, lx, lz, rot, houding, zit) }; } }; };   /* zit: eerst naast de bank, niet erdoorheen (lokaal 1-12) */
  return [(w) => zet(w, -5.4, dom.oeverZ(-5.4) + 1.7, 0.4, "staan"), (w) => { const z = W.tafelZit?.("zit-3") ?? { x: -6.4, z: dom.oeverZ(-6.5) - 5.25 }; zet(w, z.x, z.z, 0.15, "zitten", true); },
    (w, naam) => { const z = W.tafelZit(naam); zet(w, z.x, z.z, 0.15, "zitten", true); }]; })();   // [2]: een willekeurige zitplek aan de picknicktafel (Chez Jan, Bob 1-12)   // op zitplek 3 van de lange tafel (lokaal 1-12)
{
  // Wim drinkt alleen Fristi: een blikje (250 ml, echt etiket) naast hem op de picknicktafel, logo naar hem toe
  const blik = (await laadGlb("drank/fristi.glb")).scene; blik.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const fles = (await laadGlb("drank/heineken-fles.glb")).scene; fles.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const PK = dom.picknick.position, pp = dom.wereld(PK.x + 0.5, 0, PK.z), wim = dom.wereld(PK.x + 0.1, 0, PK.z + 0.75);   // (Bob 5-12) ten opzichte van de tafel (die is verplaatst)
  for (const d of [blik, fles]) { d.position.set(pp.x, W.hoogte(pp.x, pp.z) + 0.76, pp.z); d.lookAt(wim.x, d.position.y, wim.z); d.rotateY(0.35); d.visible = false; scene.add(d); }
  blik.userData.pad = "drank/fristi.glb"; fles.userData.pad = "drank/heineken-fles.glb";   // welk voorwerp dit is, voor de grepen (assets/grepen.json; lokaal 30-11)
  W.fristi = blik;
  // de picknicktafel: een echt model ("Wooden Picnic Table" van mark-peters, Sketchfab, CC BY) op de plek van de reserve
  { const tafel = (await laadGlb("meubels/picknicktafel.glb")).scene, r = dom.picknick;
    tafel.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); r.updateMatrixWorld(true); r.matrixWorld.decompose(tafel.position, tafel.quaternion, V());
    scene.add(tafel); r.visible = false; W.tafel = tafel; }   // het bestand staat zelf op de grond (poten op y = 0, 3,4 m lang; lokaal 1-12): geen +0,055 meer
// de picknicktafel is massief voor wie rondloopt (kippen, teckels, Jan en Nicole): Nicole liep er dwars doorheen (lokaal 30-11)
// (lokaal 1-12) De tafel is nu 3,4 m lang (Pauls foto): een gedraaide doos om tafel en banken in plaats van een cirkel, en voor het botsen
// zes stukken langs de lengte (een meubel langer dan 3,2 m viel buiten W.blokken). Zitplekken uit het model: knopen zit-1 … zit-8.
{ W.tafel.updateMatrixWorld(true); const q = W.tafel.getWorldQuaternion(new THREE.Quaternion()), mid = W.tafel.getWorldPosition(V()), as = V(1, 0, 0).applyQuaternion(q).setY(0).normalize(), dw = V(-as.z, 0, as.x);
  const HL = 1.7, HB = 0.885, R = 0.15;
  W.inTafel = (x, z) => { const dx = x - mid.x, dz = z - mid.z; return Math.abs(dx * as.x + dz * as.z) < HL + R && Math.abs(dx * dw.x + dz * dw.z) < HB + R; };
  /** Lopen naar een zitplek aan de tafel zonder erdoorheen (lokaal 1-12; Wim liep na een gevecht dwars door tafel en bank naar zijn plek):
   *  instap(zit) = het punt naast de bank aan dezelfde kant, en om(p, doel) = een hoekpunt om de tafel heen als de rechte weg door de tafel gaat. */
  W.tafelInstap = (x, z) => { const dx = x - mid.x, dz = z - mid.z, k = Math.sign(dx * dw.x + dz * dw.z) || 1, l = dx * as.x + dz * as.z; return V(mid.x + as.x * l + dw.x * k * (HB + R + 0.35), 0, mid.z + as.z * l + dw.z * k * (HB + R + 0.35)); };
  W.tafelOm = (p, doel) => { let door = false; for (let i = 1; i < 12; i++) { const f = i / 12; if (W.inTafel(p.x + (doel.x - p.x) * f, p.z + (doel.z - p.z) * f)) { door = true; break; } } if (!door) return null;
    const lp = (p.x - mid.x) * as.x + (p.z - mid.z) * as.z, ld = (doel.x - mid.x) * as.x + (doel.z - mid.z) * as.z, e = Math.sign(lp + ld) || 1, kp = Math.sign((p.x - mid.x) * dw.x + (p.z - mid.z) * dw.z) || 1;
    const hoek = (k) => V(mid.x + as.x * e * (HL + R + 0.4) + dw.x * k * (HB + R + 0.35), 0, mid.z + as.z * e * (HL + R + 0.4) + dw.z * k * (HB + R + 0.35));
    const h1 = hoek(kp); return afstandXZ(h1, p) > 0.5 ? h1 : hoek(-kp); };   /* 0,5: wie bij de eerste hoek is (aankomen binnen 0,4 m), gaat naar de tweede (3-12) */
  /** Het punt op de lengteas van de tafel recht tegenover p (waar de knieën en de drank naartoe gaan). */
  W.tafelVoor = (p) => mid.clone().addScaledVector(as, (p.x - mid.x) * as.x + (p.z - mid.z) * as.z);
  /** Een zitplek (knoop zit-1 … zit-8 in het model) in domeinmaat: { x, z } voor plekken. */
  W.tafelZit = (naam) => { const k = W.tafel.getObjectByName(naam), l = dom.lokaal(k.getWorldPosition(V())); return { x: l.x, z: l.z }; };
  /** De zitplek (zit-1 … zit-8) het dichtst bij p als "stoel" voor zetOpStoel (src/zitten.js): de bank gemeten in de assen van die plek
   *  (oorsprong op de grond onder de knoop, +z naar de tafel), binnen 30 cm opzij en 45 cm naar voren/achteren (lokaal 2-12, R30). */
  W.tafelStoel = (p) => { let best = null, bd = 1.2; for (let i = 1; i <= 8; i++) { const k = W.tafel.getObjectByName("zit-" + i); if (!k) continue; const q = k.getWorldPosition(V()), d = afstandXZ(q, p); if (d < bd) { bd = d; best = k; } } if (!best) return null;
    const kader = new THREE.Object3D(); best.getWorldPosition(kader.position); kader.position.y = W.tafel.getWorldPosition(V()).y; best.getWorldQuaternion(kader.quaternion); kader.updateMatrixWorld(true);
    return { g: W.tafel, kader, soort: "picknicktafel-" + best.name, bereik: new THREE.Box3(V(-0.3, -5, -0.45), V(0.3, 5, 0.45)) }; };
  W.tafelBlad = W.tafel.getObjectByName("blad")?.getWorldPosition(V()).y;
  W.tafelBlokken = []; for (let i = 0; i < 6; i++) { const a = -HL + (i * 2 * HL) / 6, b = a + (2 * HL) / 6, h = [];
    for (const t of [a, b]) for (const s of [-HB, HB]) h.push(mid.clone().addScaledVector(as, t).addScaledVector(dw, s));
    W.tafelBlokken.push({ x0: Math.min(...h.map((p) => p.x)), x1: Math.max(...h.map((p) => p.x)), z0: Math.min(...h.map((p) => p.z)), z1: Math.max(...h.map((p) => p.z)) }); } }
  // wie er aan tafel zit, heeft zijn eigen drank voor zich: Wim zijn Fristi, de anderen een Heineken
  W.drankModel = { fles: fles.clone(true), blik: blik.clone(true) };   // voor steigertalk
  W.leven = maakLeven({ fles: fles.clone(true), fristi: blik, tafelDrank: () => (blik.visible ? blik : fles.visible ? fles : null), geluid, houd: (...a) => W.houd?.(...a),
    gedrag: () => W.gedrag?.mensen?.gebaren, water: (x, z) => W.inWater?.(x, z) && W.opSteiger?.(x, z) == null, tafelBlad: () => W.tafelBlad ?? null });   /* gebaren met de vrije hand (Bob 4-12) */
  W.zetTafelDrank = (w, zit, tafel) => { blik.visible = w === C.wim; fles.visible = w !== C.wim;
    const d = V(tafel.x - zit.x, 0, tafel.z - zit.z).normalize(), plek = V(zit.x, 0, zit.z).addScaledVector(d, 0.5).add(V(-d.z, 0, d.x).multiplyScalar(0.18));
    for (const k of [blik, fles]) { k.position.set(plek.x, W.tafelBlad ?? W.hoogte(tafel.x, tafel.z) + 0.765, plek.z);   /* óp het blad (knoop 'blad' van het model; lokaal 1-12) */ k.lookAt(zit.x, k.position.y, zit.z); } }; }
// de auto's op de parkeerplaatsen achter het huis: Bobs zwarte RAV4 (uit Fatbike Sniper) en een zilvergrijze Mercedes Vito
{ const zet = async (bestand, lx, lz, draai, lak) => { const g = (await laadGlb(`autos/${bestand}`)).scene; g.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; if (lak && lak.re.test(o.material?.name ?? "")) { o.material = o.material.clone(); o.material.color.set(lak.kleur); o.material.metalness = 0.5; o.material.roughness = 0.3; } });
    const p = dom.wereld(lx, 0, lz); g.position.set(p.x, W.hoogte(p.x, p.z), p.z); g.rotation.y = huis.yaw + draai; scene.add(g); return g; };
  W.verhard = [];   // (Bob 5-12) grind en asfalt: daar groeit geen gras (src/maaier.js)
  // de oprit: een grindpad dat achter het huis langs om het ovale gazon loopt, met de parkeerplek linksboven (luchtfoto, 29-11).
  // Punten in domeinmaat (x langs de gevel, z naar de rivier positief), gemeten op de luchtfoto (13,3 px per meter).
  // (lokaal 1-12, plan-snelheid stap 7) grind als KTX2 (assets/grind.ktx2): op de telefoon 0,7 in plaats van 5,3 MB geheugen, 140 kB minder downloaden
  { const t = await (await import("../lib/three-addons.js")).ktx2Loader().loadAsync(`assets/grind.ktx2?v=${window.VERSIE ?? ""}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    const lijn = [[-6.8, -33.8], [-4.8, -28.2], [-1.7, -22.6], [0.9, -16.5], [5.8, -13.9], [14.9, -13.9], [22.4, -15.0], [25.4, -18.0], [25.8, -23.3], [23.9, -27.1]];
    const curve = new THREE.CatmullRomCurve3(lijn.map(([x, z]) => new THREE.Vector3(x, 0, z))), N = 120, B = 1.8, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) { const f = i / N, q = curve.getPointAt(f), r = curve.getTangentAt(f), n = new THREE.Vector3(-r.z, 0, r.x);
      for (const k of [-1, 1]) { const l = q.clone().addScaledVector(n, k * B), w = dom.wereld(l.x, 0, l.z); pos.push(w.x, W.hoogte(w.x, w.z) + 0.03, w.z); uv.push(k * B / 3, (f * curve.getLength()) / 3); } }
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const pad = new THREE.Mesh(g, mat); pad.receiveShadow = true; scene.add(pad); W.verhard.push(pad);
    // dronefoto's (Bob 30-11): een geasfalteerde parkeerplaats tussen het lage gebouw en het gastenhuis, een strook achter het
    // gastenhuis langs en een asfaltweggetje naar het noorden (naar het hek); het grindpad komt daarop uit. Asfalt: "Asphalt 04", Poly Haven (CC0).
    const ta = new THREE.TextureLoader().load(`assets/asfalt.jpg?v=${window.VERSIE ?? ""}`); ta.wrapS = ta.wrapT = THREE.RepeatWrapping; ta.colorSpace = THREE.SRGBColorSpace;
    const asfalt = new THREE.MeshStandardMaterial({ map: ta, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    const vlakDom = (x0, x1, z0, z1, m, dy) => { const nx = Math.ceil((x1 - x0) / 0.8), nz = Math.ceil((z1 - z0) / 0.8), ps = [], us = [], ix = [];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const lx = x0 + (x1 - x0) * i / nx, lz = z0 + (z1 - z0) * j / nz, w = dom.wereld(lx, 0, lz); ps.push(w.x, W.hoogte(w.x, w.z) + dy, w.z); us.push(lx / 3, lz / 3); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(ps, 3)); gg.setAttribute("uv", new THREE.Float32BufferAttribute(us, 2)); gg.setIndex(ix); gg.computeVertexNormals(); const me = new THREE.Mesh(gg, m); me.receiveShadow = true; scene.add(me); W.verhard.push(me); return me; };
    const lint = (pt, b, m, dy) => { const cu = new THREE.CatmullRomCurve3(pt.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = Math.ceil(cu.getLength() / 0.6), ps = [], us = [], ix = [];
      for (let i = 0; i <= n; i++) { const f = i / n, q = cu.getPointAt(f), r = cu.getTangentAt(f), nn = new THREE.Vector3(-r.z, 0, r.x); for (const k of [-1, 1]) { const l = q.clone().addScaledVector(nn, k * b), w = dom.wereld(l.x, 0, l.z); ps.push(w.x, W.hoogte(w.x, w.z) + dy, w.z); us.push(k * b / 3, (f * cu.getLength()) / 3); } }
      for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(ps, 3)); gg.setAttribute("uv", new THREE.Float32BufferAttribute(us, 2)); gg.setIndex(ix); gg.computeVertexNormals(); const me = new THREE.Mesh(gg, m); me.receiveShadow = true; scene.add(me); W.verhard.push(me); return me; };
    vlakDom(15.6, 21.4, -9.8, -0.6, asfalt, 0.04);   // de parkeerplaats tussen het lage gebouw en het gastenhuis
    vlakDom(21.4, 28.6, -9.8, -6.5, asfalt, 0.04);   // achter het gastenhuis langs
    lint(dom.erf.oprit, 2.6, asfalt, 0.045);   /* (Bob 1-12) de oprit zoals op de kaart (IGN): langs de schapenweide tot aan de straat, door de heg */   // het weggetje naar het noorden
    lint([[23.9, -27.1], [25.6, -26.6], [27.4, -26.1], [29.2, -26]], 1.8, mat, 0.03);   // het grindpad sluit aan op het weggetje
    // de parkeerplek: een ruimer grindvlak aan het begin
    const t2 = t.clone(); t2.repeat.set(3, 3); t2.needsUpdate = true; const p = dom.wereld(-4.5, 0, -28.5), vlak = new THREE.Mesh(new THREE.PlaneGeometry(10, 8, 20, 16).rotateX(-Math.PI / 2), Object.assign(mat.clone(), { map: t2 }));
    const pa = vlak.geometry.attributes.position; vlak.position.set(p.x, 0, p.z); vlak.rotation.y = huis.yaw + 0.35; vlak.updateMatrixWorld(true); for (let i = 0; i < pa.count; i++) { const w = new THREE.Vector3(pa.getX(i), 0, pa.getZ(i)).applyMatrix4(vlak.matrixWorld); pa.setY(i, W.hoogte(w.x, w.z) + 0.035); } pa.needsUpdate = true; vlak.geometry.computeVertexNormals(); vlak.receiveShadow = true; scene.add(vlak); W.verhard.push(vlak); }
  W.autos = { rav4: await zet("rav4.glb", -6.4, -27.0, 0.35, { re: /Silver_Sky/, kleur: "#0e0f11" }), vito: await zet("vito.glb", -3.0, -29.6, 0.35 + Math.PI) }; }   // op de parkeerplek aan het begin van de oprit
// de kippen lopen over het gras tussen het huis en de oever, en soms over de steigers
await Kippen.laad(); meetFase("kippen");
await plaatsMeubels(dom.meubels, { licht: telefoon && !new URLSearchParams(location.search).has("lodoud") });   // echte stoelen, tafeltjes, parasols, potten, banden (src/meubels.js)
W.fys = maakFysica({ meubels: dom.meubels, W, dom, scene, geluid });   // losse spullen: oppakken, gooien, stapelen, drijven (src/fysica.js)
// (lokaal 2-12, Paul 1-12) de lange hengels van de middelste steiger staan nu in twee Sand Spikes in het gras achter die steiger, met beetmelder en bellen (src/grashengels.js)
{ W.grasHengels = await (await import("./grashengels.js")).maakGrasHengels({ scene, dom, W, geluid, maakHengel: () => spul.maakHengel(), laad: laadGlb });
  W.steunHengels = W.grasHengels.hengels.map((r) => r.h.g); /* staan stil: mogen in de bundel (lokaal 2-12); melder en bellen blijven los */ }
const kippen = new Kippen(scene, {
  grond: (x, z, yaw = null) => W.vloerLoper(x, z, null, 0.1, yaw),   // met de randen: een kip met een poot op de tegelrand staat erop (lokaal 1-12)
  mag: (x, z) => (W.opSteiger(x, z) !== null || W.oever(x, z) < -0.6) && !W.inHuis(x, z, 0.15) && !dom.inToren(x, z) /* niet de duiventil in (Bob 1-12) */ && !W.inTafel(x, z) && !W.inBlok?.(x, z, 0.05) /* niet door stoelen, emmers en zo (Bob 30-11) */ && (() => { const l = dom.lokaal(V(x, 0, z)); return l.x > -24 && l.x < 34 && l.z > -1; })() && !W.zwem?.inBad?.(V(x, 0, z), -0.1) /* (Bob 3-12) de trap in het bad is alleen voor wie zelf loopt: kippen en bewoners blijven eruit */ && W.magLoper(x, z, null, 0.15),
  plek: () => { for (let i = 0; i < 40; i++) { if (Math.random() < 0.12) { const s = kies(W.steigers), p = dom.wereld(s.x + tussen(-2.5, 2.5), 0, s.z0 + tussen(0, 1)); if (W.opSteiger(p.x, p.z) !== null) return { x: p.x, z: p.z }; }
    const lx = tussen(-18, 22), p = dom.wereld(lx, 0, tussen(1.5, dom.oeverZ(lx) - 1)); if (!W.inHuis(p.x, p.z, 0.3) && W.oever(p.x, p.z) < -0.8) return { x: p.x, z: p.z }; } const p = W.tuin; return { x: p.x, z: p.z }; },
  aantal: telefoon ? 13 : 18,
  geluid: (n, soort) => { if (W.nacht?.aan && n === "kraai") return; /* 's nachts kraait de haan niet */
    // (Bob 5-12) "minder gillende kippen": geluid uit zichzelf (soort "rust") alleen af en toe; schoppen, slaan en een kip in het water klinken altijd
    if (soort === "rust") { const g = W.gedrag?.geluid ?? {}, nu = performance.now() / 1000, haan = n === "kraai", r = haan ? (g.haan_rust_s ?? [120, 240]) : (g.kip_rust_s ?? [25, 60]);
      if (nu < (haan ? kipRust.haan : kipRust.kip)) return; kipRust[haan ? "haan" : "kip"] = nu + r[0] + Math.random() * (r[1] - r[0]); }
    const c = camera.position, k = afstandXZ(c, W.tuin); if (k < 45) geluid[n]?.(Math.max(0.15, 1 - k / 45)); },
});

// ---------- botsen en vechten ----------
// je loopt niet door meubels en mensen heen. Elk meubel van het domein (een losse groep, niet hoger dan 3,2 m en kleiner dan
// 3,2 m) is een blok; iets hoogs en dunnes (een parasol) alleen zijn paal. Mensen zijn een cirkel.
{ const blokken = [], b = new THREE.Box3(), maat = new THREE.Vector3(), c = new THREE.Vector3();
  // (Bob 6-12 "zoveel zachte dingen, maak alles hard") iets groters dan 3,2 m (het stalen bootje op het gras, 3,6 m) werd overgeslagen. Een los voorwerp
  // (groot: true) krijgt nu een gedraaide doos die precies om het voorwerp past, in zijn eigen draaiing; het domein zelf houdt de grens van 3,2 m (muren en vloeren regelt het domein).
  const draaiDoos = (o) => { o.updateMatrixWorld(true); const q = new THREE.Quaternion(); o.getWorldQuaternion(q); const e = new THREE.Euler().setFromQuaternion(q, "YXZ"), yaw = e.y, c = Math.cos(yaw), s_ = Math.sin(yaw);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y0 = Infinity, y1 = -Infinity; const v = new THREE.Vector3();
    o.traverse((m) => { if (!m.isMesh || !m.visible) return; m.geometry.computeBoundingBox?.(); const bb = m.geometry.boundingBox; if (!bb) return;
      for (const X of [bb.min.x, bb.max.x]) for (const Y of [bb.min.y, bb.max.y]) for (const Z of [bb.min.z, bb.max.z]) { v.set(X, Y, Z).applyMatrix4(m.matrixWorld); const lx = v.x * c - v.z * s_, lz = v.x * s_ + v.z * c; x0 = Math.min(x0, lx); x1 = Math.max(x1, lx); z0 = Math.min(z0, lz); z1 = Math.max(z1, lz); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } });
    if (!(x1 > x0) || y1 - y0 < 0.25) return null; const cl = [(x0 + x1) / 2, (z0 + z1) / 2]; return { cx: cl[0] * c + cl[1] * s_, cz: -cl[0] * s_ + cl[1] * c, c, s: s_, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 }; };
  const neem = (o, groot = false) => { b.setFromObject(o); b.getSize(maat);
    if (groot && maat.y >= 0.25 && maat.y < 6 && (maat.x > 3.2 || maat.z > 3.2) && maat.x < 14 && maat.z < 14) { const d = draaiDoos(o); if (d) { blokken.push({ x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, o, obb: d }); return; } }
    if (maat.y < 0.25 || maat.x > 3.2 || maat.z > 3.2 || maat.y > 3.2) return;
    if (maat.y > 1.9 && maat.x > 1 && maat.z > 1) { b.getCenter(c); blokken.push({ x0: c.x - 0.1, x1: c.x + 0.1, z0: c.z - 0.1, z1: c.z + 0.1, o }); } else blokken.push({ x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, o }); };
  dom.groep.updateMatrixWorld(true); for (const o of dom.groep.children) if (o.isGroup && o.visible) neem(o);
  if (W.tafel) { if (W.tafelBlokken) blokken.push(...W.tafelBlokken); else neem(W.tafel); }   // de lange tafel in zes stukken (lokaal 1-12)
  W.blokNeem = (o) => { o.userData.blok = true; neem(o, true); };
  W.blokWeg = (o) => { o.userData.blok = false; for (let i = blokken.length - 1; i >= 0; i--) if (blokken[i].o === o) blokken.splice(i, 1); };   // (Bob 5-12) iets hards dat je oppakt (het madentafeltje)
  // (issue #44, Bob 2-12: "nieuwe dingen worden vanzelf hard") alles wat geladen is met laadGlb heeft userData.pad; staat er in assets/catalogus.json
  // botsing.soort "blok" bij, dan wordt het hard, waar het ook staat. Eén keer na het laden, en daarna elke 5 s voor wat er later bij komt.
  // Niet: wat al hard is (userData.blok), wat onzichtbaar is, wat aan een mens hangt (in de hand) of op een boot staat (die varen).
  W.hardUitCatalogus = async () => { let cat; try { cat = await (await fetch(`assets/catalogus.json?v=${window.VERSIE ?? ""}`)).json(); } catch { return 0; }
    // (Bob 6-12 "maak alles hard") ook wat nog geen keuze had ("?"): stoelen, kratten, tassen, emmers. Niet: dieren, mensen, bomen en auto's (die botsen op hun eigen manier) en de dunne hengelpinnen.
    const hard = new Set(cat.filter((a) => a.botsing?.soort === "blok" || (a.botsing?.soort === "?" && !/^(dieren|mensen|weide|bomen|autos)\//.test(a.bestand) && !/sand-spike|ragot-steun/.test(a.bestand))).map((a) => a.bestand)); let n = 0;
    const loopt = () => { scene.updateMatrixWorld(true); scene.traverse((o) => { const pad = o.userData?.pad; if (!pad || !hard.has(pad) || o.userData.blok) return;
      let zicht = true, vast = true; for (let q = o; q; q = q.parent) { if (!q.visible) zicht = false; if (q.userData?.blok) vast = false; if (q.isBone || q === W.groen?.boot || q === W.stalenBootje) vast = false; }
      let binnen = false; o.traverse((c) => { if (c !== o && c.userData?.blok) binnen = true; }); if (!zicht || !vast || binnen) return;
      o.userData.blok = true; o.userData.blokUitCatalogus = true; neem(o, true); n++; }); };
    loopt(); setInterval(loopt, 5000); return n; };
  W.blokNeem.neem = neem;
  W.blokken = blokken;
  const R = 0.25, binnen = (k, x, z, r) => { if (!(x > k.x0 - r && x < k.x1 + r && z > k.z0 - r && z < k.z1 + r)) return false; const d = k.obb; if (!d) return true;
    const dx = x - d.cx, dz = z - d.cz; return Math.abs(dx * d.c - dz * d.s) < d.hx + r && Math.abs(dx * d.s + dz * d.c) < d.hz + r; };
  /** Botst (x, z) met een meubel of een mens? van = waar je nu staat: sta je al ergens in, dan mag je eruit. */
  // de auto's zijn massief (lokaal 30-11; ze zijn langer dan 3,2 m en vielen daardoor buiten de blokken, en ze staan schuin en kunnen rijden): een doos in de assen van de auto
  const autoMaat = new Map(), inAuto = (x, z, r) => { for (const g of Object.values(W.autos ?? {})) { if (!g?.visible) continue; let m = autoMaat.get(g);
      if (!m) { const rot = g.rotation.clone(); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(g); g.rotation.copy(rot); g.updateMatrixWorld(true); m = { hx: (bb.max.x - bb.min.x) / 2, hz: (bb.max.z - bb.min.z) / 2, cx: (bb.max.x + bb.min.x) / 2 - g.position.x, cz: (bb.max.z + bb.min.z) / 2 - g.position.z }; autoMaat.set(g, m); }
      const dx = x - g.position.x, dz = z - g.position.z, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), lx = dx * c - dz * s - m.cx, lz = dx * s + dz * c - m.cz; if (Math.abs(lx) < m.hx + r && Math.abs(lz) < m.hz + r) return true; } return false; };
  // (Bob 5-12) meubels op een verdieping (het bed en het nachtkastje boven in de duiventil, src/domein.js hardBinnen): een doos met hoogte. y = waar je
  // voeten zijn; je botst als je lijf (tot 1,7 m) de doos raakt en hij hoger is dan een stap. Zo loop je beneden gewoon onder het bed door.
  const hardBinnen = (dom.hardBinnen ?? []).map((k) => ({ ...k, inv: null })), pl = new THREE.Vector3();
  W.inMeubel = (x, z, y, r = R) => { for (const k of hardBinnen) { if (!k.inv) { k.groep.updateWorldMatrix(true, false); k.inv = new THREE.Matrix4().copy(k.groep.matrixWorld).invert(); }
      pl.set(x, y, z).applyMatrix4(k.inv).sub(k.c); if (Math.abs(pl.x) < k.half.x + r && Math.abs(pl.z) < k.half.z + r && pl.y < k.half.y - W.STAP && pl.y + 1.7 > -k.half.y) return k; } return null; };
  // (Bob 6-12) boomstammen zijn hard: een rooster van 4 m met de stammen (geen struiken), één keer gemaakt
  let stamRooster = null; const opStam = (x, z, r = 0.2) => { if (!stamRooster) { stamRooster = new Map(); for (const t of W.bomenLijst ?? []) { if (t.soort === "struik") continue; const k = `${Math.floor(t.x / 4)},${Math.floor(t.z / 4)}`; if (!stamRooster.has(k)) stamRooster.set(k, []); stamRooster.get(k).push({ x: t.x, z: t.z, r: Math.min(0.55, 0.22 + (t.h ?? 8) * 0.018) }); } }
    const gx = Math.floor(x / 4), gz = Math.floor(z / 4); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of stamRooster.get(`${gx + i},${gz + j}`) ?? []) if (Math.hypot(x - t.x, z - t.z) < t.r + r) return true; return false; };
  W.opStam = opStam;
  W.botst = (x, z, van, zelf = null) => { if (inAuto(x, z, 0.2) && !(van && inAuto(van.x, van.z, 0.2))) return true;
    if (van?.y != null && W.inMeubel(x, z, van.y) && !W.inMeubel(van.x, van.z, van.y)) return true;   /* het bed in de toren (Bob 5-12) */
    if (opStam(x, z) && !(van && opStam(van.x, van.z))) return true;
    for (const k of blokken) if (binnen(k, x, z, R) && !(van && binnen(k, van.x, van.z, R))) return true;
    if (W.weide?.raak(x, z, van)) return true;   /* de schapen, de bok en de ezel (Bob 1-12) */
    for (const w of [...Object.values(C), ...(W.bewonersLijst ?? [])]) { if (w === zelf || (w === peppie && !zelf) || !w.g.visible || (w === cocks && !cocks.wakker)) continue; const p = w.g.position, d = Math.hypot(x - p.x, z - p.z); if (d < 0.55 && !(van && afstandXZ(van, p) < 0.55)) return true; }
    return false; };
  // (Bob 30-11: "alle objecten hebben een harde kant") voor wie niet als speler loopt: alleen meubels, en alleen mensen
  W.inBlok = (x, z, r = 0.1) => blokken.some((k) => binnen(k, x, z, r));
  W.iemandBij = (x, z, r = 0.45, zelf = null) => [...Object.values(C), ...(W.bewonersLijst ?? [])].some((w) => w !== zelf && w.g.visible && Math.hypot(x - w.g.position.x, z - w.g.position.z) < r); }
for (const w of Object.values(C)) w.grondY = () => { const p = w.g.position; return W.vloerLoper(p.x, p.z, Math.max(p.y, W.vloer(p.x, p.z)), 0.13, w.g.rotation.y); };   // met de randen (lokaal 1-12)
W.vecht = maakVechten({ kippen, geluid, slaper: () => (spel.modus === "vrij" ? W.wakker : null) /* de slaper in de toren wakker slaan (Bob 5-12, src/wakker.js) */, duw: (p, r, k) => W.fys.duw(p, r, k), wapen: () => (W.fys?.vast?.knuppel ? W.breuk?.hand(peppie) ?? "R" : false) /* de stoelpoot (src/stoelbreuk.js), in welke hand: "L" = linkshandig (lokaal 2-12) */, speler: () => ({ w: peppie, loop }), anderen: () => [...rest, ...(W.bewonersLijst ?? [])].filter((w) => w !== peppie && !w.inDeLot) /* speel je Jan of Nicole, dan sla je jezelf niet (Bob 5-12); niet wie in de Lot ligt (Bob 6-12) */, terug: (w) => W.talk?.zitWeer(w) || w.terug?.() /* (Bob 6-12) bij de steigertalk: weer op zijn stoel */,
  schopStoel: (p, r, k) => W.stoelWater?.schop(p, r, k, zittersNu()) ?? null, stem: (...a) => W.worms?.zeg(...a),   // stem: (Bob 25-12) de Worms-stemmen (src/wormsstem.js)   // (Bob 6-12) de stoel onder iemand vandaan schoppen: bij het water met stoel en al de Lot in (src/stoelwater.js)
  // een maat die geraakt wordt of op je afkomt, gaat niet door de tafel, een auto, een muur of een ander heen (Bob 30-11)
  mag: (w, x, z) => !W.inTafel?.(x, z) && !W.inHuis(x, z) && !W.botst?.(x, z, w.g.position, w) && Math.hypot(x - loop.pos.x, z - loop.pos.z) > 0.5,
  // jij krijgt een klap: even wankelen, een stukje achteruit
  geraakt: (zwaar, w) => { loop.wankel = zwaar ? 0.9 : 0.5; peppie.m.zet(zwaar ? "schrik" : "klapHoofd", 1.2, 0); geluid.speel("oef", { gain: 0.7 });
    const n = loop.pos.clone().add(V(loop.pos.x - w.g.position.x, 0, loop.pos.z - w.g.position.z).normalize().multiplyScalar(zwaar ? 0.6 : 0.3));
    if (!W.botst(n.x, n.z, loop.pos) && (W.opSteiger(n.x, n.z) !== null || W.oever(n.x, n.z) < 0.4) && !W.inHuis(n.x, n.z)) loop.pos.copy(n); } });
// Pauls spullen (issue #12): madenbak, pellets met schep en halibut, tent met JBL, zwembadrobot
const spulMixers = [];
// De grepen uit de greepbank (assets/grepen.json, gemaakt en getoetst in tools/testbank.html → Personages & grepen): staat een voorwerp erin,
// dan ligt het in de hand zoals daar is vastgelegd en sluiten de vingers eromheen; staat het er niet in, dan blijft alles zoals het was. (lokaal 30-11)
W.gedrag = await fetch(`assets/gedrag.json?v=${window.VERSIE ?? ""}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);   // gedrag per asset (kippen, teckels): zie het bestand zelf (lokaal 30-11)
W.grepen = await fetch(`assets/grepen.json?v=${window.VERSIE ?? ""}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
/** Houd een voorwerp vast volgens de greepbank; m = het personage (src/mensen.js), item = het model in zijn eigen assen. Roep aan na mixer.update.
 *  Geeft false als er voor dit voorwerp (of deze handeling) geen greep is. Uit te zetten met ?grepen=uit in de adresbalk. */
const GREPEN_AAN = new URLSearchParams(location.search).get("grepen") !== "uit";
W.houd = (m, item, pad, handeling, opt = {}) => { const vw = GREPEN_AAN && W.grepen?.voorwerpen?.[pad]; if (!vw?.grepen?.length || !m) return false;
  try { m.H ??= maakHanden(m); return houd(m.H, item, vw, handeling, { modus: "hand", ...opt }).grepen.length > 0; } catch (e) { if (!W.houdFout) { W.houdFout = true; console.warn("greep:", pad, e.message); } return false; } };
// een vis vasthouden (lokaal 2-12, regel R29): houding per soort en lengte uit assets/grepen.json "vissen", de vis voor het lijf (zetVis),
// de handen erop met de grepen uit de greepbank. item = het model op zijn lengte (kop langs zijn z). Geeft false zonder greep.
W.houdVis = (m, item, soort, lengte, opt = {}) => { const k = visGreep(W.grepen, soort, lengte), vw = k && GREPEN_AAN && W.grepen?.voorwerpen?.[k.pad]; if (!vw?.grepen?.length || !m || !item) return false;
  try { m.H ??= maakHanden(m); const hz = W.grepen.vissen?.houdingen?.[k.handeling], gr = zetVis(m, item, vw, k.handeling, opt.zit && hz?.zittend ? { ...hz, ...hz.zittend } : hz);   /* zittend (in de bellyboat): hoger en meer opzij */ return houd(m.H, item, vw, k.handeling, { modus: "wereld", trek: false, volg: false, grepen: gr }).grepen.length > 0; }   /* geen trek: dan trok houd de vis tegen de schouder (waakhond: tot 8 cm door het lijf) */
  catch (e) { if (!W.visFout) { W.visFout = true; console.warn("visgreep:", soort, e.message); } return false; } };
meetFase("meubels"); W.spullen = await laadSpullen({ scene, dom, W, kippen, geluid, blok: W.blokNeem, mixers: spulMixers }); meetFase("spullen");
W.maten = () => rest; W.mat = await (await import("./onthaakmat.js")).maakOnthaakmat({ scene, dom, W, geluid, renderer, geenBeeld: () => !!spel.geenBeeld, fx, spetter: (...a) => spetter(...a) }).catch((e) => { console.warn("onthaakmat:", e.message); return null; });   // de onthaakmat (Bob 4-12)
W.fys.opVerplaatst = (id, w) => W.samen?.spul(id, w); if (W.spullen.voeren) W.spullen.voeren.opVerplaatst = (id, w) => W.samen?.spul(id, w);   // samen spelen: wat jij verplaatst, zien de anderen ook (Bob 1-12)
// steigertalk: met z'n vieren op de steiger, met een hengel met levend aas, een Deeper en een iPad (src/steigertalk.js)
{ W.talk = await maakSteigertalk({ camera, dom, W, scene, fys: W.fys, leven: W.leven, geluid, vb, maakHengel: () => spul.maakHengel(), drank: W.drankModel, mensen: () => [C.paul, C.dave, C.bob, C.wim, ...(W.bewonersLijst ?? [])], kippen /* meppen (Paul 2-12) */, fx /* rook van de sigaret (Bob 5-12) */,
    bewoner: { mag: (w) => w.g.visible && !w.helpt && !w.vecht && !W.nicoleNet?.heeft?.(w) && !(w === W.bewoners?.jan && W.bewoners?.bezig), terug: (w) => W.bewoners?.terug(w) },   /* (Bob 5-12) Jan en Nicole komen soms als bewoner bij de steigertalk zitten */
    laadModel: async (p) => (await laadGlb(p)).scene }); }
// (Bob 6-12) met stoel en al het water in: wie op een stoel zit en een flinke schop krijgt bij de rand, vliegt mee de Lot in, zwemt naar een trapje
// of de instapplek en klimt eruit (src/stoelwater.js). zittersNu: wie er nu op een losse stoel zit (de steigertalk, en echte spelers die bij jou zitten).
W.stoelWater = maakStoelWater({ W, dom, geluid, spetter: (...a) => spetter(...a), leven: W.leven });
function zittersNu() { const l = [...(W.talk?.zitters() ?? [])];
  for (const [naam, o] of W.samen?.online ?? []) { const w = figuur(naam); if (!w?.extern || !o.talk || !/^Sitting/.test(o.houding ?? "")) continue; const d = stoelOnder(w); if (!d) continue;
    l.push({ w, d, extern: true, opSchop: (r) => W.samen.spul("schop-" + naam, [r.x, r.z, d.body.position.x, d.body.position.z, (Date.now() / 1000) % 1e5]) }); }   // samen spelen: hij gaat er op zijn eigen scherm in (src/samen.js, een "spul"-bericht)
  return l; }
/** De losse stoel onder iemand (binnen 55 cm, rechtop), of null. */
function stoelOnder(w) { const p = w.g.position; let best = null, bd = 0.55; for (const d of W.fys.dingen) { if (!/stoel|adirondack|fauteuil/.test(d.soort) || d === W.fys.vast || d.nat) continue; const q = d.body.quaternion; if (1 - 2 * (q.x * q.x + q.z * q.z) < 0.7) continue; const l = afstandXZ(d.body.position, p); if (l < bd && Math.abs(d.body.position.y - W.vloer(p.x, p.z)) < 0.5) { bd = l; best = d; } } return best; }
/** (Bob 6-12) een ander schopte jouw stoel (samen spelen): zit je in de steigertalk of op een stoel aan de kant, dan ga je met stoel en al de Lot in. */
function geschopt(w_) { const r = V(w_[0], 0, w_[1]); if (!(r.lengthSq() > 0.01)) return; r.normalize(); let z = null;
  if (spel.modus === "talk" && W.talk.aan) { const zt = W.talk.zitter(peppie); if (!zt.d) return; W.talk.laatGaan(peppie); z = { ...zt }; }
  else if (spel.modus === "zit" && W.zit.stoel) { const d = W.zit.stoel; W.zit.stop(); z = { w: peppie, d }; }
  if (!z) return; z.speler = true; z.klaar = naRivier; $("#opstaan").hidden = true;
  if (W.stoelWater.jijErin(z, r)) start("rivier"); else { loop.pos.copy(peppie.g.position); start("vrij", { hier: true }); } }
W.geschopt = geschopt;   // (tests)
/** Jij bent uit de Lot geklommen (trapje) of staat bij de instapplek: weer lopen. */
function naRivier(w, p) { loop.pos.copy(p); loop.yaw = w.g.rotation.y; peppie.m.zet("staan"); start("vrij", { hier: true }); }
/** De steigertalk houdt op (je loopt ver weg of gaat iets anders doen): iedereen weer naar zijn eigen plek. */
function talkKlaar() { if (!W.talk?.aan) return; const wie = W.talk.wie.slice(); W.talk.stop(); for (const w of wie) naTalk(w); }
function naTalk(w) { if (w === peppie || w.extern || W.stoelWater?.heeft(w)) return; if (rest.includes(w)) w.terug?.(); else if (w === cocks) legCocks(false); }
W.naTalk = naTalk;
// de Pleurisbeesten: vijf teckels die het terrein onderschijten en kippen pakken (src/teckels.js)
{ W.teckels = await maakTeckels({ scene, kippen, grond: (x, z) => W.vloerLoper(x, z, null, 0.28), mag: (x, z) => kippen.mag(x, z) && W.magLoper(x, z, null, 0.28), vloer: W.vloer, plek: kippen.plek, fx, laad: laadGlb }); W.drollen = W.teckels.drollen; meetFase("teckels");
  for (let i = 0; i < 10; i++) { const p = kippen.plek(); W.teckels.drolOp(p.x, p.z, tussen(0.85, 1.15)); } }   // (Bob 5-12) bij het begin liggen er al hoopjes verspreid op het terrein: werk voor Nicole   // grond en mag: voeten tot 28 cm van het midden, met de randen (lokaal 1-12)
// Jan en Nicole, de bewoners: Jan loopt mank en staat met zijn hand in zijn rug of voorover; Nicole ruimt de hoopjes op (src/bewoners.js)
{ const jan = mens("jan"), nicole = mens("nicole"); zetBril(nicole.m, "zwart"); W.bewonersLijst = [jan, nicole]; for (const w of W.bewonersLijst) w.grondY = () => { const p = w.g.position; return W.vloerLoper(p.x, p.z, Math.max(p.y, W.vloer(p.x, p.z)), 0.13, w.g.rotation.y); };
// (Bob 7-12 "spoedje": kerstmuts en kerstboom) iedereen een kerstmuts op, en een kerstboom midden op het veld vóór de buitentafel.
// Modellen: "Santa's Hat" (oscarherry3d) en "Christmas Tree 2" (rhcreations), Sketchfab CC BY 4.0. Uit te zetten met assets/gedrag.json kerst.aan = false.
await later("kerst", async () => { if (W.gedrag?.kerst?.aan !== false) { try {   /* (13-12) na het startscherm (later) */
  const [muts, boom] = await Promise.all([laadGlb("kerst/kerstmuts.glb"), laadGlb("kerst/kerstboom.glb")]);
  W.kerstMuts = muts.scene; for (const w of [...Object.values(C), ...(W.bewonersLijst ?? [])]) zetMuts(w.m, W.kerstMuts);
  const PK = dom.picknick.position, p = dom.wereld(PK.x, 0, PK.z - 5.5), b = boom.scene; b.position.set(p.x, W.vloer(p.x, p.z), p.z); b.rotation.y = 0.4;
  // (Bob 8-12 "die boom moet groen met knipperende lampjes") de lichtjes (het materiaal "lichter" van de boom) knipperen in twee groepen om en om
  const lampen = []; b.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material?.transparent) { o.material.transparent = false; o.material.alphaTest = 0.45; o.material.depthWrite = true; }   /* de naalden scherp afgesneden in plaats van gemengd: anders werd de boom bleek */ if (/lichter|light/i.test(o.material?.name ?? "")) { o.material = o.material.clone(); o.material.emissive = new THREE.Color("#ffffff"); o.material.emissiveMap = o.material.map; o.material.toneMapped = false; lampen.push(o.material); } } });
  // (Bob 9-12 "daar moeten lampjes branden en knipperen") 90 lichtjes in een spiraal rond de boom, vijf kleuren, in drie groepen die om de beurt
  // fel branden; per groep één InstancedMesh (drie tekenopdrachten). De kerstverlichting van het model zelf ("lichter") knippert mee.
  { b.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(b), H = bb.max.y - bb.min.y, R0 = Math.min(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2, geo = new THREE.SphereGeometry(0.022, 8, 6);
    const KL = ["#ff3b30", "#ffd60a", "#34c759", "#0a84ff", "#fff4d6"], groepen = [0, 1, 2].map(() => []), N = 90;
    for (let i = 0; i < N; i++) { const f = i / N, y = 0.3 + f * (H - 0.55), r = R0 * 0.82 * (1 - (y / H) ** 0.95) + 0.05, a = f * Math.PI * 2 * 7.5 + Math.sin(i * 7.3) * 0.2;
      groepen[i % 3].push({ p: new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r), k: KL[(i * 2) % KL.length] }); }
    const mats = groepen.map((lijst) => { const mat = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), im = new THREE.InstancedMesh(geo, mat, lijst.length), M = new THREE.Matrix4(), c = new THREE.Color();
      lijst.forEach((l, j) => { M.makeTranslation(l.p.x, l.p.y, l.p.z); im.setMatrixAt(j, M); im.setColorAt(j, c.set(l.k)); }); im.frustumCulled = false; b.add(im); return mat; });
    W.kerstKnipper = (t) => { const fase = Math.floor(t * 1.6) % 3; mats.forEach((m, i) => { const aan = i === fase || (i + 1) % 3 === fase; m.color.setScalar(aan ? 1.6 : 0.25); }); lampen.forEach((m, i) => { m.emissiveIntensity = (i + fase) % 2 ? 1.8 : 0.35; }); }; }
  scene.add(b); W.kerstboom = b; W.blokNeem?.(b);
  // (Bob 7-12 "hang kerstversiering langs de muur") een groene slinger met lichtjes onder de dakrand, langs de lange gevel van het witte huis aan het
  // gazon (domein x -12,7…-0,5, z = 0: de kant van de buitentafel). Modellen: "A Christmas Garland L" (stefanorivera) en "Garland_light bulb" (denhard), CC BY.
  { const [sl, lj] = await Promise.all([laadGlb("kerst/slinger.glb"), laadGlb("kerst/lampjes.glb")]), g = new THREE.Group(); g.name = "kerstversiering";
    const gy0 = Math.max(dom.gy(-12.4, 0.3), dom.gy(-0.8, 0.3)), y = gy0 + 2.62, lz = 0.2, S = 0.5, stuk = 1.77 * S;
    for (let x = -12.3; x <= -0.9 - stuk + 0.01; x += stuk * 0.92) { const o = sl.scene.clone(true); o.scale.setScalar(S); const p_ = dom.wereld(x + stuk / 2, y, lz); o.position.copy(p_); o.rotation.y = dom.yaw + Math.PI / 2; g.add(o); }
    for (let x = -0.9; x > -12.3; x -= 5.4) { const o = lj.scene.clone(true); const p_ = dom.wereld(x, y - 0.12, lz + 0.12); o.position.copy(p_); o.rotation.y = dom.yaw; g.add(o); }
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; if (/red|green|yellow|blue|geel|rood/i.test(o.material?.name ?? "")) { o.material = o.material.clone(); o.material.emissive = o.material.color.clone(); o.material.emissiveIntensity = 0.8; } } });   // de lampjes geven licht
    scene.add(g); W.kerstVersiering = g; }
} catch (e) { console.warn("kerst:", e.message); } } });
  W.bewoners = maakBewoners({ jan, nicole, teckels: W.teckels, grond: (x, z, yaw = null) => W.vloerLoper(x, z, null, yaw == null ? 0.22 : 0.25, yaw), vlak: (p) => { let lo = Infinity, hi = -Infinity; for (let a = 0; a < 6.28; a += 0.785) { const h = W.vloer(p.x + Math.sin(a) * 0.3, p.z + Math.cos(a) * 0.3); lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo < 0.08; }, mag: (x, z) => kippen.mag(x, z) && W.magLoper(x, z, null, 0.3), plek: kippen.plek }); }   // met de randen, zoals jij (lokaal 1-12)
W.stront = await (await import("./strontgerei.js")).maakStrontgerei({ scene, W, laad: laadGlb }).catch((e) => { console.warn("strontgerei:", e.message); return null; });   // (Bob 5-12) Nicoles schep en zakje
{ W.stemmen = (await import("./stemmen.js")).maakStemmen({ W, geluid, camera });   // echte stemmen uit Bobs video's en het wiebelende blauwe bootje (Bob 1-12)
  W.chez = await (await import("./chezjan.js")).maakChezJan({ scene, W, geluid, wim: () => C.wim, speler: () => peppie, laad: laadGlb }); }   // Chez Jan et Nicole (Bob 1-12)
// (Bob 1-12) de duiventil van binnen: de kamer uit Bobs video's (src/binnen.js; muren, trap en vloeren in src/domein.js)
await later("binnen", async () => { W.binnen = await (await import("./binnen.js")).maakBinnen({ scene, dom, W, geluid, camera, wim: () => C.wim, speler: () => peppie, laad: laadGlb });
// (Bob 5-12) spelen in de keuken: koelkast open, biertje pakken, eieren bakken, koffie zetten, de tv aan (src/keukendoen.js)
try { W.keukenDoen = (await import("./keukendoen.js")).maakKeukenDoen({ W, scene, dom, geluid, speler: () => peppie, stil: (t) => { loop.wankel = Math.max(loop.wankel ?? 0, t); }, modus: () => spel.modus, ogen: () => !!cam.fp }); } catch (e) { console.warn("keuken:", e.message); }
  if (laterAan) await W.hardUitCatalogus?.();   // de meubels binnen hard maken (de rest gebeurde al vóór het bundelen)
  if (W.bundel) { W.bundel.registreer(dom.torenBinnen.groep, { soort: "statisch" }); for (const d of W.fys?.dingen ?? []) W.bundel.registreer(d.g, { soort: "los" }); } });   // later geladen: alsnog bundelen (wat je kunt pakken blijft los)
// (Bob 1-12) de schapenweide naast de oprit met drie schapen en een bok, de ezel met zijn deken, de kippenren en het schuurtje (src/weide.js)
{ W.weide = await (await import("./weide.js")).maakWeide({ scene, W, dom, geluid, camera, opTrap: (r) => { if (spel.modus === "vrij" && !loop.trap) loop.trap = { t: 0, r: r.clone(), y0: loop.pos.y }; }, laad: laadGlb }); } meetFase("weide");
// (Bob 17-12) Pauls spullen uit PR #130: Marlboro en asbak op de buitentafel, de tennisbal, het tuingereedschap tegen het schuurtje, eieren en jam in de keuken,
// het kledingrek in de slaapkamer, de telefoon en de bloempotjes in gîte A (src/paulspullen.js); vóór het bundelen, zodat wat stilstaat meegaat
W.paul = await (await import("./paulspullen.js")).maakPaulsSpullen({ scene, dom, W, laad: laadGlb }).catch((e) => { console.warn("paulspullen:", e.message); return null; });
W.nicoleNet = await maakNicoleNet({ scene, dom, W, nicole: W.bewonersLijst[1], kippen, geluid }).catch((e) => { console.warn("schepnet:", e.message); return null; });   // ziet ze vissen in het zwembad, dan probeert ze die te scheppen (src/nicolenet.js, lokaal 2-12)
// de nacht: maan, een groene lamp op de steiger, hoofdlampjes, verlichte ramen, krekels (src/nacht.js)
W.nacht = maakNacht({ scene, renderer, zon, hemel, dom, mensen: () => [...Object.values(C), ...(W.bewonersLijst ?? [])], speler: () => peppie, water });
W.daveRaam = maakDaveRaam({ scene, dom, W, dave: C.dave, fles: W.drankModel.fles, speler: () => peppie, nacht: W.nacht, leven: W.leven });   // 's avonds: Dave achter de tuindeur (src/daveraam.js)
// de badmeester: springt iemand in het zwembad en is Bob een bot, dan fluit hij vanuit het raam van het torentje en gooit hij de reddingsboei; de teckels blaffen naar boven (src/badmeester.js, Paul 2-12)
{ W.badmeester = await (await import("./badmeester.js")).maakBadmeester({ scene, dom, W, bob: C.bob, speler: () => peppie, mensen: () => [...Object.values(C), ...(W.bewonersLijst ?? [])], geluid, spetter: (p, n, k) => spetter(p, n, k), camera, mag: () => !["talk", "drone", "rij", "menu"].includes(spel.modus), laad: laadGlb }).catch((e) => { console.warn("badmeester:", e.message); return null; }); }
// de kuitbijter (Bob 3-12): kom je een huis uit, dan rennen de vijf teckels blaffend op je af; één bijt je in je kuit (src/kuitbijter.js)
{ W.kuit = (await import("./kuitbijter.js")).maakKuitbijter({ W, dom, geluid, camera, speler: () => peppie, pos: () => loop.pos, modus: () => spel.modus, G: W.gedrag?.["dieren/kuitbijter"] }); }
// 's avonds een pad op de rand boven de zwembadtrap; kom je dichtbij, dan springt hij het water in (src/pad.js, lokaal 1-12)
try { W.pad = await (await import("./pad.js")).maakPad({ dom, W, scene, geluid, speler: () => peppie?.g.position, spetter: (p, n, k) => spetter(p, n, k) }); } catch (e) { console.warn("pad niet geladen", e); }
try { W.thermometer = await (await import("./thermometer.js")).maakThermometer({ dom, W, speler: () => peppie?.g.position }); } catch (e) { console.warn("thermometer niet geladen", e); }   // (Bob 6-12) de drijvende thermometer met het zeehondje
W.davePlas = maakDavePlas({ scene, W, dave: C.dave, camera, fles: W.drankModel.fles, geluid, speler: () => peppie, anderen: () => rest, mensen: () => [...Object.values(C), ...(W.bewonersLijst ?? [])], boten: () => [...aangemeerd.map((a) => a.b), boot, dom.boot, W.vakantieboot], modus: () => spel.modus });   // af en toe van de steiger plassen (src/dave.js; lokaal 1-12)
// de vaste knoppen: iconen in plaats van tekst en emoji (Bob 30-11)
for (const [id, naam, draai] of [["#stop", "menu"], ["#chatKnop", "chat"], ["#nachtKnop", "maan"], ["#zoekKnop", "zoek"], ["#scoreKnop", "beker"], ["#fotoKnop", "boek"], ["#sla", "vuist"], ["#schop", "trap"], ["#ren", "ren"], ["#talk", "bank"], ["#cobraKnop", "cobra"], ["#opstaan", "uit"], ["#knopWeg", "uit"], ["#knopOp", "pijl", 180], ["#knopNeer", "pijl", 0], ["#slipPlus", "pijl", 180], ["#slipMin", "pijl", 0]]) $(id).innerHTML = icoon(naam, draai);
$("#stop").setAttribute("aria-label", "Menu"); $("#opstaan").setAttribute("aria-label", "Opstaan");
{ // (Bob 5-12) instellingen op het startscherm: Beeld Vanzelf/Laag/Gewoon/Hoog (src/beeldstand.js), zoals in Homo game
  const knop = $("#instelKnop"), paneel = $("#instellingen"), keus = $("#beeldKeus"), uitleg = $("#beeldUitleg"); knop.innerHTML = icoon("tandwiel");
  const toon = () => { for (const b of keus.children) b.classList.toggle("aan", b.dataset.k === beeld.keuze);
    uitleg.textContent = beeld.keuze === "auto" ? `Het spel kiest zelf. Nu: ${STANDEN[beeld.nu].naam.toLowerCase()}.` : "Hapert het spel? Kies dan een lagere stand."; };
  for (const [k, n] of [["auto", "Vanzelf"], ...Object.entries(STANDEN).map(([k, v]) => [k, v.naam])]) { const b = document.createElement("button"); b.dataset.k = k; b.textContent = n;
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); beeld.zet(k); }); keus.append(b); }
  beeld.opVerandering(toon); toon();
  knop.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); paneel.hidden = false; toon(); });
  paneel.addEventListener("pointerdown", (e) => { if (e.target === paneel) { e.preventDefault(); paneel.hidden = true; } }); }
for (const [w, naam, label] of [["hoog", "camera", "Hoog"], ["zelf", "oog", "Zelf"], ["vol", "sonar", "Scope"]]) { const k = document.querySelector(`#weergave [data-w="${w}"]`); k.innerHTML = icoon(naam); k.setAttribute("aria-label", label); }
// (Bob 1-12) spullen terugvinden: een tik op het vergrootglas, en 8 s lang hangt er een wit pijltje boven alles wat niet op zijn eigen plek ligt (ook door muren en bomen heen)
{ const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); x.beginPath(); x.moveTo(32, 60); x.lineTo(8, 30); x.lineTo(22, 30); x.lineTo(22, 4); x.lineTo(42, 4); x.lineTo(42, 30); x.lineTo(56, 30); x.closePath(); x.fillStyle = "#fff"; x.fill(); x.lineWidth = 4; x.strokeStyle = "#1c2a24"; x.stroke();
  const tex = new THREE.CanvasTexture(c), mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, sizeAttenuation: false }), pijlen = [];
  W.zoek = { t: 0, plekken: () => [...W.fys.verplaatst().map((d) => d.pos), ...[W.spullen?.voeren?.schepWeg?.()].filter(Boolean)],
    toon(sec = 8) { this.t = sec; }, get aantal() { return pijlen.filter((sp) => sp.visible).length; },
    stap(dt) { const aan = this.t > 0; if (aan) this.t -= dt; const pl = aan ? this.plekken() : [];
      while (pijlen.length < pl.length) { const sp = new THREE.Sprite(mat); sp.scale.set(0.045, 0.045, 1); sp.renderOrder = 999; scene.add(sp); pijlen.push(sp); }
      pijlen.forEach((sp, i) => { sp.visible = i < pl.length; if (sp.visible) { sp.position.copy(pl[i]).add(V(0, 1.3 + Math.sin(performance.now() / 260 + i) * 0.15, 0)); mat.opacity = Math.min(1, this.t); } }); } };
  $("#zoekKnop").addEventListener("pointerdown", (e) => { e.preventDefault(); geluid.start(); W.zoek.toon(8); }); }
$("#nachtKnop").addEventListener("pointerdown", (e) => { e.preventDefault(); geluid.start(); $("#nachtKnop").innerHTML = icoon(W.nacht.wissel() ? "zon" : "maan"); });
// de groene boot: lijnen uitvaren naar de boei, met twee hengels op de linker steiger (src/groeneboot.js)
{ W.groen = await maakGroeneBoot({ scene, dom, W, geluid, vb, maakHengel: () => spul.maakHengel(), laad: laadGlb }); W.hengelsLos = await (await import("./losehengels.js")).maakLoseHengels({ groen: W.groen, gras: W.grasHengels, W, vb, scene, laad: laadGlb, meld: (id, w) => W.samen?.spul("hengel-" + id, w) });   /* (Bob 3-12) een hengel pakken en ergens anders neerleggen */ W.kabel = await maakWimKabel({ scene, dom, W, laad: laadGlb }); W.ul = await maakUltralight({ scene, W, geluid, spetter: (...a) => spetter(...a), planten, laad: laadGlb }); }
W.blauw = maakBlauweBoot({ scene, W, geluid, spetter: (...a) => spetter(...a) });   // het blauwe stalen bootje: omdraaien, het water in en varen (Bob 2-12, src/blauweboot.js)
{ W.zwem = await maakZwemmen({ scene, dom, W, geluid, spetter: (...a) => spetter(...a), laad: laadGlb }); }   // zwemmen in het zwembad (Bob 30-11, src/zwemmen.js)
// de karperboot van Lot Experience vaart af en toe langs, midden over de rivier (src/langsvaart.js, Paul 1-12); het model komt pas bij de eerste rit
W.langs = (await import("./langsvaart.js")).maakLangsvaart({ scene, W, geluid, fx, camera, mens, spelerBoot: () => (spel.modus === "belly" ? belly.pos : null) });
// (Bob 17-12) de redding: fluit de badmeester, dan komt soms de reddingsheli boven het zwembad hangen; ligt er iemand in de Lot, dan komt soms de reddingsboot
// van de sapeurs-pompiers (src/redding.js); de modellen pas bij de eerste keer
W.redding = (await import("./redding.js")).maakRedding({ scene, W, dom, geluid, fx, camera, renderer, telefoon, mensen: () => [...Object.values(C), ...(W.bewonersLijst ?? [])], rivierSpeler: () => (spel.modus === "rivier" ? peppie?.g.position ?? null : null) });
// de madentafel: een tafeltje op de middelste steiger (de steigertalk) met het open madenbakje; tijdens de steigertalk springen kippen erop en pikken maden; ook krabbelen en stofbaden (src/madentafel.js, Paul 2-12)
{ const { maakMadentafel } = await import("./madentafel.js"), SM = dom.steigers.find((s_) => s_.naam === "midden");
  // altijd eerst op de middelste steiger, achter de rij stoelen van de steigertalk tussen Paul en Dave (src/steigertalk.js plekken): in beeld van de camera,
  // vrij van stoelen, krat, krukje en emmers (Paul 2-12: "moet op de steiger hè"). (Bob 5-12) Je kunt het oppakken en ergens anders neerzetten; die plek blijft bewaard.
  const BEWAAR = "peppie-madentafel", thuis = { lx: SM.x - 1.45, lz: SM.z0 + 0.55, r: 0 };
  const zet = async ({ lx, lz, r }) => { const w = dom.wereld(lx, 0, lz), opDek = W.opSteiger(w.x, w.z) != null;
    W.madentafel = await maakMadentafel({ scene, dom, W, kippen, fx, lx, lz, r, via: opDek ? { lx, lz: Math.min(lz, SM.z0) - 2.2 } : null, laad: laadGlb }); };
  let plek = thuis; try { const b = JSON.parse(localStorage.getItem(BEWAAR) ?? "null"); if (b && [b.lx, b.lz, b.r].every(Number.isFinite)) plek = b; } catch {}
  await zet(plek).catch(async (e) => { console.warn("madentafel:", e.message); await zet(thuis); });
  W.tafelDragen = {
    /** het tafeltje oppakken: het verdwijnt van zijn plek en jij draagt het (t en bakje) voor je uit */
    pak() { const M = W.madentafel; if (!M) return null; M.weg(); W.madentafel = null; const g = new THREE.Group(), t = M.tafeltje, b = M.bakje, y0 = t.position.y;
      t.position.set(0, 0, 0); t.rotation.set(0, 0, 0); b.position.set(0, M.top - y0, 0); b.rotation.set(0, 0.7, 0); g.add(t, b); scene.add(g); return g; },
    /** neerzetten op (x, z) met draaiing yaw: een nieuw tafeltje daar, en de plek bewaren */
    async zet(g, x, z, yaw) { scene.remove(g); const l = dom.lokaal(V(x, 0, z)), p = { lx: l.x, lz: l.z, r: yaw - dom.yaw }; await zet(p); try { localStorage.setItem(BEWAAR, JSON.stringify(p)); } catch {} },
    /** mag het daar? niet in het water, niet in een huis, niet in een muur of meubel */
    mag: (x, z) => (W.opSteiger(x, z) != null || W.oever(x, z) < -0.4) && !W.inHuis(x, z, 0.3) && !dom.inToren(x, z),
  }; }
// rijden: de RAV4 en de Vito op de parkeerplaats (src/rijden.js)
W.rij = maakRijden({ autos: W.autos, W, geluid, bomen: W.bomenLijst });
// Jans zitmaaier (Bob 5-12): geparkeerd op het gras naast het grindpad; Jan rijdt ermee en maait het gazon (src/maaier.js)
W.maaier = await maakMaaier({ scene, W, dom, geluid, fx, laad: laadGlb, plek: { x: 10.2, z: -11.2, r: Math.PI / 2 } }).catch((e) => { console.warn("maaier:", e.message); return null; }); meetFase("maaier");
// zelf zitten: op een losse stoel, je hengel uit en wachten (src/zitten.js)
W.zit = maakZitten({ dom, W, scene, fys: W.fys, leven: W.leven, geluid, vb, maakHengel: () => spul.maakHengel(), drank: W.drankModel });
W.breuk = maakStoelbreuk({ W, scene, geluid, fys: W.fys, zit: W.zit, speler: () => peppie, loop: () => loop /* loop bestaat hier nog niet */ });   // Wim zakt soms door een kunststof stoeltje (src/stoelbreuk.js, Paul 2-12)
// samen spelen: verbinden met de steigertalk-server (talk.bobvindt.nl, op Bobs server); de chatbox (src/samen.js)
{ const lijst = $("#chat"), toon = (m) => { const r = document.createElement("div"); r.innerHTML = `<b></b> <span></span>`; r.firstChild.textContent = m.naam[0].toUpperCase() + m.naam.slice(1) + ":"; r.lastChild.textContent = m.tekst; lijst.append(r);
    while (lijst.children.length > 6) lijst.firstChild.remove(); setTimeout(() => r.classList.add("oud"), 15000); };
  W.zeg = (naam, tekst) => toon({ naam, tekst });   // iemand in het spel vertelt iets (alleen bij jou, niet over het net): de verhalen van de steigertalk (lokaal 30-11)
  W.score = (await import("./scorebord.js")).maakScorebord({ knop: $("#scoreKnop"), bord: $("#scorebord"), geluid, meld: (t, s) => meld(t, s), samen: () => W.samen });   /* (Bob 4-12) wie vangt vandaag de grootste? */
  W.samen = maakSamen({ opScore: (sc, n) => W.score?.vanServer(sc, n), opWelkom: (sp) => { if (!Object.keys(sp).some((k) => k.startsWith("zbad-"))) W.spullen?.zwembad?.meldAlles?.(); }   /* (Bob 3-12) weet de server nog niets van het bad: stuur het onze */, opSpul: (id, w, naam) => { if (id.startsWith("schop-")) { if (naam && id.slice(6) === spelerNaam) geschopt(w); return; }   /* (Bob 6-12) een ander schopt jouw stoel (alleen live, niet bij binnenkomen) */ if (id === "onthaakmat") { W.mat?.vanAnder(w); return; }   /* (Bob 4-12) */ if (id.startsWith("zbad-")) { W.spullen?.zwembad?.vanAnder?.(+id.slice(5), w); return; }   /* de vissen in het zwembad (Bob 3-12) */ if (id === "schep") W.spullen?.voeren?.zetSchepVanAnder(w); else if (id.startsWith("hengel-")) W.hengelsLos?.vanAnder(id.slice(7), w, !!naam); else W.fys?.zetVanAnder(id, w); }   /* (Bob 3-12) ook de hengels */   /* samen spelen: wat een ander neerlegde (Bob 1-12) */, kamer: new URLSearchParams(location.search).get("kamer") ?? (location.hostname === "spel.test" ? "test-" + Math.random().toString(36).slice(2, 8) : "lot") /* de testmachine speelt in een eigen kamer: nooit Paul of Dave bezet houden in het echte spel */, opChat: (m) => toon(m), opBezet: () => { naarMenu(); kijkWieSpeelt(); }, opWie: () => { const n = W.samen.online.size; $("#chatKnop").hidden = !W.samen.verbonden; $("#chatKnop").dataset.n = n ? `${n + 1}` : "";
      for (const w of W.bewonersLijst ?? []) if (w.extern && !W.samen.online.has(w.m.naam)) w.extern = false;   /* Jan of Nicole van een ander: weer zijn eigen gang (Bob 5-12) */
      for (const w of Object.values(C)) if (w.extern && !W.samen.online.has(w.m.naam)) { w.extern = false; externBoot(w, false); if (spel.modus === "vrij") kiesSpeler(spelerNaam); else if (rest.includes(w)) plekken[rest.indexOf(w)]?.(w); else if (w === cocks) legCocks(false); } } });   /* ook buiten "vrij" terug naar zijn plek: eerst bleef hij staan of zitten waar hij uitlogde, bv. op het water (lokaal 1-12) */
  $("#chatKnop").addEventListener("pointerdown", (e) => { e.preventDefault(); const f = $("#chatInvoer"); f.hidden = !f.hidden; if (!f.hidden) f.querySelector("input").focus(); });
  $("#chatInvoer").addEventListener("submit", (e) => { e.preventDefault(); const i = e.target.querySelector("input"); if (i.value.trim()) W.samen.chat(i.value.trim()); i.value = ""; e.target.hidden = true; i.blur(); }); }

// Cocks ligt in bed (boven, bij het open raam) en snurkt
function legCocks(wakker = false) {
  cocks.g.position.copy(huis.bed).addScaledVector(u, wakker ? -0.3 : 0.75); cocks.g.rotation.set(0, huis.yaw, 0);
  if (wakker) cocks.m.zet("schrik", 1, 0); else cocks.m.zet("liggen", 1, "eind");
  cocks.m.mixer.update(wakker ? 0.02 : 5); cocks.wakker = wakker;
}
legCocks();
// (Bob 5-12) de slaper wakker slaan of schoppen: schrikken, wild om zich heen slaan, uit bed vallen, opstaan, mopperen, terug in bed (src/wakker.js)
W.wakker = maakWakker({ huis, bed: huis.bedDoos, slaper: () => (cocks !== peppie && !cocks.extern && !W.talk?.doetMee(cocks) && !cocks.inDeLot ? cocks : null), terugInBed: () => legCocks(false), speler: () => ({ w: peppie, loop }), geluid,
  vrij: (x, z, y) => !W.inMeubel(x, z, y, 0.15) && !W.inHuis(x, z, 0.12) && Math.abs(W.vloer(x, z, y + 0.1) - y) < 0.15 });
// (Bob 9-12 "doe blikjes en flesjes in één opdracht") veel gelijke losse dingen (blikjes bij de tent, lege flesjes op de steiger) als instanties:
// per onderdeel van het model één InstancedMesh, zodat 14 blikjes of 40 flesjes samen maar een paar tekenopdrachten kosten in plaats van tientallen.
function maakStapel(model, max, materiaal = null) { const delen = [], o3 = new THREE.Object3D(), M = new THREE.Matrix4(); let n = 0;
  const m0 = model.clone(true); m0.position.set(0, 0, 0); m0.rotation.set(0, 0, 0); m0.scale.setScalar(1); m0.updateMatrixWorld(true);
  m0.traverse((o) => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry, materiaal ?? o.material, max); im.count = 0; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); delen.push({ im, M: o.matrixWorld.clone() }); });
  return { get count() { return n; }, delen,
    /** een nieuw exemplaar op p (wereld), draaiing (x, y, z in radialen, volgorde XYZ) */
    voegToe(p, rx = 0, ry = 0, rz = 0) { if (n >= max) return false; o3.position.copy(p); o3.rotation.set(rx, ry, rz); o3.updateMatrix(); for (const d of delen) { M.multiplyMatrices(o3.matrix, d.M); d.im.setMatrixAt(n, M); d.im.count = n + 1; d.im.instanceMatrix.needsUpdate = true; } n++; return true; } }; }
// spullen in de tuin: twee campingstoeltjes, kratten en blikjes (Bob 8-12: "die moeten allemaal rondom deze tent staan", de karpertent bij de linker steiger)
{ const T = W.tent; T.updateMatrixWorld(true); const c = T.getWorldPosition(V()), F = T.localToWorld(V(0, 0, 1)).sub(c).setY(0).normalize(), R = V(F.z, 0, -F.x), m = new THREE.Box3().setFromObject(T).getSize(V()), r = Math.max(m.x, m.z) / 2;
  const zet = (o, f, s_, draai = 0) => { const p = c.clone().addScaledVector(F, f).addScaledVector(R, s_); o.position.set(p.x, W.hoogte(p.x, p.z), p.z); o.rotation.y = Math.atan2(F.x, F.z) + draai; o.userData.bijTent = true; scene.add(o); };
  // stoel, krat en blikje hebben hun maat in het bestand zelf (meubels/campingstoel.glb, drank/krat.glb, drank/blik.glb; issue #16, lokaal 1-12)
  zet(spul.vorm("stoel"), r + 1.4, -1.1, 0.35); zet(spul.vorm("stoel"), r + 1.6, 0.9, -0.3);   // twee stoeltjes voor de opening, met de rug naar de tent
  const groen = new THREE.MeshStandardMaterial({ color: "#1b7a37", roughness: 0.55 });
  for (let i = 0; i < 3; i++) { const k = spul.vorm("krat"); k.traverse((o) => { if (o.isMesh) o.material = groen; }); zet(k, r * 0.2 + (i > 1 ? 0.6 : 0), r + 0.55, 0.1); if (i === 1) k.position.y += 0.29; }   // de kratten opgestapeld naast de tent
  const blikGroen = new THREE.MeshStandardMaterial({ color: "#16803a", roughness: 0.3, metalness: 0.55 }); W.blikGroen = blikGroen;
  const blikken = maakStapel(spul.vorm("blik"), 14, blikGroen); W.tentBlikjes = blikken;   // de 14 blikjes in één keer getekend
  for (let i = 0; i < 14; i++) { const p = c.clone().addScaledVector(F, r + tussen(0.3, 2.8)).addScaledVector(R, tussen(-2.2, 2.2)); p.y = W.hoogte(p.x, p.z) + (i % 2 ? 0.035 : 0); blikken.voegToe(p, 0, Math.random() * 6.3, i % 2 ? Math.PI / 2 : 0); } }
// (Bob 8-12 "naarmate de steigertalk vordert moeten er steeds meer lege blikjes bier verschijnen, net als bij de tent") tijdens de steigertalk valt er
// om de zoveel tijd een leeg flesje bier (Bob 8-12: "op de steiger een flesje, geen blikje") bij de rij op de steiger neer (gedrag.json steigertalk.leeg_blik_s); ze blijven liggen tot je het spel opnieuw start.
const legeBlikjes = []; let legeBlikT = 20;
function stapLegeBlikjes(dt) { if (!W.talk?.aan || !W.talk.midden) return; if ((legeBlikT -= dt) > 0) return; const G = W.gedrag?.steigertalk ?? {}; { const r_ = G.leeg_blik_s ?? [35, 80]; legeBlikT = tussen(r_[0], r_[1]); } if (legeBlikjes.length >= (G.leeg_blik_max ?? 40)) return;
  const M = W.talk.midden; for (let k = 0; k < 8; k++) { const x = M.x + tussen(-2.6, 2.6), z = M.z + tussen(-2.6, 2.6); if (W.opSteiger(x, z) == null) continue;
    W.legeFlesStapel ??= (() => { const f = W.drankModel.fles.clone(true); f.visible = true; f.traverse((o) => { o.visible = true; }); return maakStapel(f, W.gedrag?.steigertalk?.leeg_blik_max ?? 40); })();   // alle lege flesjes samen in één keer getekend
    const p = V(x, W.vloer(x, z) + 0.032, z); if (W.legeFlesStapel.voegToe(p, 0, Math.random() * 6.3, Math.PI / 2)) legeBlikjes.push({ position: p }); return; } }   /* (Bob 8-12) op de steiger lege flesjes, geen blikjes */
W.legeBlikjes = legeBlikjes;


// ---------- bediening ----------
const invoer = { sonarSleep: 0, links: false, rechts: false, x: 0, y: 0, A: false, Atik: false, B: false, Btik: false, op: false, neer: false, toets: {} };
const cam = { yaw: huis.yaw + Math.PI, pitch: 0.28, afstand: 5, sleep: 0, zYaw: 0, zPitch: -0.32 };
// De stuurknop staat vast linksonder (altijd op dezelfde plek, ook boven de livescope); slepen over het beeld = rondkijken;
// in de livescope-stand is slepen over het scherm de transducer draaien.
{ const stick = $("#stick"), dop = $("#stick i"); let sid = null, kid = null, lx = 0, ly = 0, scid = null, scx = 0;
  const beweeg = (e) => { const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width * 0.36; let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } invoer.x = Math.abs(dx) < 0.12 ? 0 : dx; invoer.y = Math.abs(dy) < 0.12 ? 0 : -dy; dop.style.transform = `translate(${dx * R}px,${dy * R}px)`; };
  stick.addEventListener("pointerdown", (e) => { e.preventDefault(); geluid.start(); sid = e.pointerId; stick.setPointerCapture(sid); beweeg(e); });
  stick.addEventListener("pointermove", (e) => { if (e.pointerId === sid) beweeg(e); });
  for (const ev of ["pointerup", "pointercancel"]) stick.addEventListener(ev, (e) => { if (e.pointerId === sid) { sid = null; invoer.x = invoer.y = 0; dop.style.transform = ""; } });
  const vlak = renderer.domElement;
  vlak.addEventListener("pointerdown", (e) => { geluid.start(); if (kid === null) { kid = e.pointerId; lx = e.clientX; ly = e.clientY; cam.sleep = 1; vlak.setPointerCapture(e.pointerId); } });
  vlak.addEventListener("pointermove", (e) => { if (e.pointerId === kid && spel.modus === "belly" && belly.weergave === "zelf") { cam.zYaw = klem(cam.zYaw - (e.clientX - lx) * 0.005, -1.6, 1.6); cam.zPitch = klem(cam.zPitch - (e.clientY - ly) * 0.004, -1.0, 0.5); lx = e.clientX; ly = e.clientY; return; }
    if (e.pointerId === kid && spel.modus === "belly" && !strepen()) { invoer.sonarSleep += (e.clientX - lx) / innerWidth * 1.4; lx = e.clientX; ly = e.clientY; return; } if (e.pointerId === kid) { cam.yaw -= (e.clientX - lx) * 0.0055; cam.pitch = klem(cam.pitch + (e.clientY - ly) * 0.004, -0.3, 1.2); lx = e.clientX; ly = e.clientY; cam.sleep = 1; } });
  const los = (e) => { if (e.pointerId === kid) kid = null; };
  vlak.addEventListener("pointerup", los); vlak.addEventListener("pointercancel", los);
  const sc = $("#scope");
  let sc0 = 0, sct = 0;
  // slepen in het menu van het toestel schuift de lijst; anders draait slepen de transducer
  const inCanvas = (e) => { const r = sc.getBoundingClientRect(); return [((e.clientX - r.left) * sc.width) / r.width, ((e.clientY - r.top) * sc.height) / r.height]; };
  let scVast = false, scy = 0;
  // twee vingers: knijpen of spreiden = in- en uitzoomen (handleiding: Inzoomen), dan draait de transducer niet en telt het niet als tik
  const vingers = new Map(); let knijpD = 0;
  const knijpStap = () => { const [p, q] = [...vingers.values()], dd = Math.hypot(p.x - q.x, p.y - q.y), r = sc.getBoundingClientRect(); if (knijpD > 0 && !strepen()) scope.knijp(dd / knijpD, (((p.x + q.x) / 2 - r.left) * sc.width) / r.width, (((p.y + q.y) / 2 - r.top) * sc.height) / r.height); knijpD = dd; };
  sc.addEventListener("pointerdown", (e) => { vingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (vingers.size === 2) { knijpD = 0; knijpStap(); scid = null; belly.scopeT = 0; return; } });
  sc.addEventListener("pointermove", (e) => { if (!vingers.has(e.pointerId)) return; vingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (vingers.size === 2) { knijpStap(); belly.scopeT = 0; } });
  for (const ev of ["pointerup", "pointercancel"]) sc.addEventListener(ev, (e) => { vingers.delete(e.pointerId); knijpD = 0; });
  sc.addEventListener("pointerdown", (e) => { e.preventDefault(); geluid.start(); if (vingers.size > 1) return; scid = e.pointerId; scx = sc0 = e.clientX; scy = sct = e.clientY; sc.setPointerCapture(scid); scVast = !strepen() && !!scope.vast?.(...inCanvas(e)); });
  sc.addEventListener("pointermove", (e) => { if (e.pointerId !== scid || vingers.size > 1) return; if (scVast) { scope.sleep((e.clientX - scx) * sc.width / sc.clientWidth, (e.clientY - scy) * sc.height / sc.clientHeight); scx = e.clientX; scy = e.clientY; return; } invoer.sonarSleep += (e.clientX - scx) / sc.clientWidth; scx = e.clientX; });
  // een korte tik (zonder vegen) bedient de knoppen van het toestel: bereik, gevoeligheid, pauze
  sc.addEventListener("pointerup", (e) => { if (e.pointerId !== scid) return; scid = null; if (Math.abs(e.clientX - sc0) < 8 && Math.abs(e.clientY - sct) < 8) { const r = sc.getBoundingClientRect(); if ((strepen() ? chirp : scope).tik(((e.clientX - r.left) * sc.width) / r.width, ((e.clientY - r.top) * sc.height) / r.height)) { geluid.toon({ freq: 1400, duur: 0.04, gain: 0.03 }); belly.scopeT = 0; } }
    sc.style.zIndex = !strepen() && (scope.menu || scope.balk) ? "4" : ""; });   // het menu van het toestel open: het scherm ligt boven de spelknoppen (anders tik je op de A-knop in plaats van op Menu)
  sc.addEventListener("pointercancel", (e) => { if (e.pointerId === scid) scid = null; });
  for (const [id, naam] of [["#knopA", "A"], ["#knopB", "B"], ["#knopOp", "op"], ["#knopNeer", "neer"], ["#knopLinks", "links"], ["#knopRechts", "rechts"]]) { const k = $(id);
    k.addEventListener("pointerdown", (e) => { e.preventDefault(); geluid.start(); const n = knopNaar(naam); invoer[n] = true; if (n === "A") invoer.Atik = true; if (n === "B") invoer.Btik = true; k.dataset.n = n; k.classList.add("in"); });
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) k.addEventListener(ev, () => { invoer[k.dataset.n ?? naam] = false; k.classList.remove("in"); }); }
  { const k = $("#knopWeg"); k.addEventListener("pointerdown", (e) => { e.preventDefault(); geluid.start(); const n = knoppen.weg ?? "B"; invoer[n] = true; invoer[n + "tik"] = true; k.classList.add("in"); });
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) k.addEventListener(ev, () => { invoer.A = invoer.B = false; k.classList.remove("in"); }); }
  // vechten: J = slaan, K = schoppen; Shift (vasthouden) of de knop = rennen
  for (const [id, naam] of [["#sla", "slaTik"], ["#schop", "schopTik"]]) $(id).addEventListener("pointerdown", (e) => { e.preventDefault(); geluid.start(); invoer[naam] = true; });
  $("#talk").addEventListener("pointerdown", (e) => { e.preventDefault(); geluid.start(); if (spel.modus === "vrij" && magTalk(spelerNaam)) start("talk"); });
  $("#opstaan").addEventListener("pointerdown", (e) => { e.preventDefault(); invoer.opstaanTik = true; });
  $("#ren").addEventListener("pointerdown", (e) => { e.preventDefault(); invoer.ren = !invoer.ren; $("#ren").classList.toggle("aan", invoer.ren); });
  addEventListener("keydown", (e) => { if (e.target?.tagName === "INPUT") return; if (e.repeat) return; if (e.code === "KeyJ") invoer.slaTik = true; if (e.code === "KeyK") invoer.schopTik = true; });
  const T = { Space: "A", KeyE: "B", KeyR: "op", KeyF: "neer" };
  addEventListener("keydown", (e) => { if (e.target?.tagName === "INPUT") return; invoer.toets[e.code] = true; const n = T[e.code]; if (n && !e.repeat) { const m = knopNaar(n); invoer[m] = true; if (m === "A") invoer.Atik = true; if (m === "B") invoer.Btik = true; e.preventDefault(); } });
  addEventListener("keyup", (e) => { if (e.target?.tagName === "INPUT") return; invoer.toets[e.code] = false; const n = T[e.code]; if (n) invoer[n] = false; }); }
// Chez Jan et Nicole (Bob 1-12): rinkelt iemand het belletje, dan komen alle vier aan tafel zitten (wie een bot is, loopt erheen); daarna komt Jan.
// Na het eten (de slabak leeg) gaat iedereen weer terug naar zijn eigen plek.
W.verzamel = () => { const vrij = ["zit-1", "zit-5", "zit-7", "zit-3", "zit-2", "zit-6"], bezet = new Set(); const wie = [];
  if (!cocks.extern && cocks !== peppie && !rest.includes(cocks)) { rest.push(cocks); W.uitBed = cocks; }   /* alle vier (Bob 1-12): ook de slaper in de toren komt uit bed */
  for (const w of rest) { if (w === peppie || w.extern || w.weg || !w.g.visible) continue; if (w.helpt) continue;
    w.volgt = false; w.vecht = null; const oud = w.terug, van = w.g.position.clone(), naam = w === C.wim ? "zit-3" : vrij.find((n) => !bezet.has(n) && n !== "zit-3"); bezet.add(naam);
    plekken[2](w, naam); const zitP = w.g.position.clone(); w.g.position.copy(van); w.zit = false; w.m.zet("lopen");   // de nieuwe plek is gezet: nu erheen lopen
    if (van.distanceTo(zitP) > 30) w.g.position.copy(zitP.clone().add(V(1.5, 0, 0)));   // ver weg (op het water, in de toren): hij is er al bijna
    w.terug(); wie.push({ w, oud }); }
  W.aanTafel = wie; return wie.length; };
W.allenAanTafel = () => (W.aanTafel ?? []).every(({ w }) => w.zit && !w.terugLoop);
W.naarHuis = () => { for (const { w, oud } of W.aanTafel ?? []) { if (w === W.uitBed) { if (rest.includes(w)) rest.splice(rest.indexOf(w), 1); W.uitBed = null; w.terugLoop = null; w.zit = false; if (!w.extern) legCocks(false); continue; } if (w.extern || w === peppie) continue; w.terug = oud; w.terug(); } W.aanTafel = null; };
// losse controller (PlayStation, Xbox, Backbone, Kishi …): schema in tools/besturing.md
W.controller = maakController({ invoer, cam, klem, icoon,
  /* (Bob 4-12) het controllermenu onder ≡: wat anders alleen met een schermknop kan */
  menuItems: () => { const tik = (sel) => () => document.querySelector(sel)?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
    return [{ naam: "Dag of nacht", icoon: W.nacht?.aan ? "zon" : "maan", doe: tik("#nachtKnop") },
      { naam: "Spullen zoeken", icoon: "zoek", doe: tik("#zoekKnop"), kan: () => !!document.querySelector("#zoekKnop") },
      { naam: "Scorebord", icoon: "beker", doe: tik("#scoreKnop"), kan: () => !!document.querySelector("#scoreKnop") },
      { naam: "Fotoboekje", icoon: "boek", doe: () => W.mat?.boek.open(), kan: () => !!W.mat?.fotos.length },   /* (Bob 4-12) de foto's van de onthaakmat */
      { naam: "Weergave", icoon: spel.modus === "vrij" ? (cam.fp ? "camera" : "oog") : belly.weergave === "hoog" ? "oog" : belly.weergave === "zelf" ? "sonar" : "camera", doe: () => wisselWeergave(), kan: () => spel.modus === "belly" || spel.modus === "vrij" },   /* (Bob 5-12) ook lopend */
      { naam: "Cobra", icoon: "cobra", doe: () => W.cobra?.gooi(), kan: () => !!W.cobra?.kan },   /* (Bob 7-12) ook met R1 */
      { naam: "Meter", icoon: "meter", doe: () => W.meter?.knop(), kan: () => !!W.meter?.kan },   /* (Bob 16-12) de meter van Wim, ook met L1 */
      { naam: "Hoofdmenu", icoon: "menu", doe: () => { if (spel.modus !== "menu") naarMenu(); } }]; },
  acties: {
  opStart: () => spel.modus === "menu" && !$("#menu").hidden, start: () => $("#spelen")?.click(),
  startscherm: () => (spel.modus === "menu" && !$("#menu").hidden ? W.keuze?.pad ?? null : null),   /* (Bob 5-12) Kies karakter: kruis = kiezen, A = doen, B = dicht */
  boek: () => (W.mat?.boek.isOpen ? W.mat.boek : null),   /* (Bob 4-12) het fotoboekje: bladeren met het kruis en A, B = dicht */
  sonar: () => spel.modus === "belly" && !strepen() && belly.weergave !== "zelf",
  slip: (d) => { if (spel.modus !== "belly") return; belly.slip = klem(belly.slip + d, 0.2, 1); $("#slip").style.setProperty("--slip", belly.slip.toFixed(2)); },
  weergave: () => wisselWeergave(),
  menu: () => { if (spel.modus !== "menu") naarMenu(); },
  talk: () => { if (spel.modus === "vrij" && magTalk(spelerNaam)) start("talk"); },
  cobra: () => W.cobra?.gooi() /* (Bob 7-12) R1: een cobra gooien (alleen Bob) */,
  meter: () => W.meter?.knop() /* (Bob 16-12) L1: de meter van Wim (alleen Wim) */ } });
/* (Bob 7-12) de cobra: alleen Bob gooit ze (src/cobra.js) */ W.cobra = await (await import("./cobra.js")).maakCobra({ scene, W, geluid, fx, camera, laad: laadGlb, kippen, spetter: (...a) => spetter(...a), invoer,
  speler: () => ({ w: peppie, loop, naam: spelerNaam }), modus: () => spel.modus, mensen: () => [...Object.values(C), ...(W.bewonersLijst ?? [])].filter((w) => w !== peppie),
  omverSpeler: (r) => { if (spel.modus === "vrij" && !loop.trap) loop.trap = { t: 0, r: r.clone(), y0: loop.pos.y }; } }).catch((e) => { console.warn("cobra:", e.message); return null; });
/* (Bob 16-12) de meter van Wim: alleen Wim heeft de knop, de rest doet het soms na (src/meter.js) */ W.meter = (await import("./meter.js")).maakMeter({ W, invoer, speler: () => ({ w: peppie, loop, naam: spelerNaam }), modus: () => spel.modus, mensen: () => [...Object.values(C), ...(W.bewonersLijst ?? [])] });
/* (Bob 25-12) de Worms-stemmen: Bobs eigen opnames, af en toe op een passend moment (src/wormsstem.js) */ W.worms = (await import("./wormsstem.js")).maakWormsStem({ W, geluid, camera, speler: () => ({ w: peppie, loop }), modus: () => spel.modus, mensen: () => [...Object.values(C), ...(W.bewonersLijst ?? [])] });
/** De stick (of WASD) als richting. */
function stuur() { const k = invoer.toets, x = invoer.x + (invoer.padX ?? 0) + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = invoer.y + (invoer.padY ?? 0) + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); return { x: klem(x, -1, 1), y: klem(y, -1, 1) }; }

// ---------- het spel ----------
const spel = { modus: "menu", t: 0, klaar: false, vangsten: [], /** (tests zonder beeld) teken precies één beeld */ teken() { spel.tekenNu = true; lus("test"); } };
const hud = { weg: $("#knopWeg"), links: $("#knopLinks"), rechts: $("#knopRechts"), missie: $("#missie"), tel: $("#tel"), A: $("#knopA"), B: $("#knopB"), op: $("#knopOp"), neer: $("#knopNeer"), span: $("#span"), spanI: $("#span i"), meter: $("#meter"), melding: $("#melding"), scope: $("#scope") };
/** Een knop een icoon geven in plaats van tekst (de tekst blijft als label voor schermlezers en de tests). */
function zetIcoon(el, tekst, naam = null) { if (el.dataset.t === tekst) return; el.dataset.t = tekst; el.setAttribute("aria-label", tekst.trim() || "Indraaien"); el.innerHTML = icoon(naam ?? BIJ[tekst] ?? (/instap/i.test(tekst) ? "vlot" : "pak")); }
// Eén knop (Bob 2-12: "steeds weer nieuwe iconen, onbegrijpelijk en onleesbaar"). De grote knop heeft geen plaatje: hij doet wat er nu kan, en wat dat is,
// zie je in het spel (een lichte ring op de grond om de boot, de stoel, het ding of de maat: doel). Weggaan (stoppen, uitstappen, eruit) zit altijd op dezelfde
// plek met hetzelfde teken (#knopWeg). Een tweede knop (met plaatje) alleen als er naast de grote knop echt iets te kiezen is. Is er alleen een B-actie, dan
// doet de grote knop die (knopNaar zet de druk om). De missies zelf blijven A en B lezen (invoer.Atik/Btik).
const WEG = new Set(["Stoppen", "Uitstappen", "Eruit"]);
function knopNaar(n) { return n === "A" && knoppen.AisB ? "B" : n; }
function knoppen({ A = null, B = null, hoogte = false, doel = null }) { hud.links.hidden = hud.rechts.hidden = true; hud.A.classList.remove("rood");
  let weg = null; if (B && WEG.has(B)) { weg = "B"; hud.weg.setAttribute("aria-label", B); B = null; } else if (A && WEG.has(A)) { weg = "A"; hud.weg.setAttribute("aria-label", A); A = null; }
  knoppen.weg = weg; knoppen.AisB = !A && !!B; if (knoppen.AisB) { A = B; B = null; }
  hud.weg.hidden = !weg; hud.A.hidden = !A; hud.B.hidden = !B;
  if (A && hud.A.dataset.t !== A) { hud.A.dataset.t = A; hud.A.setAttribute("aria-label", A.trim() || "Indraaien"); hud.A.innerHTML = '<span class="punt"></span>'; }
  if (B) zetIcoon(hud.B, B); hud.op.hidden = hud.neer.hidden = !hoogte; markeer(A ? doel : null); }
// de lichte ring om wat de grote knop doet (Bob 2-12)
const ring = (() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ color: "#eafff2", transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 3; scene.add(m); return { m, doel: null, r: 1, t: 0 }; })();
function markeer(doel) { if (doel !== ring.doel) { ring.doel = doel; ring.t = 0; if (doel) { const b = new THREE.Box3().setFromObject(doel), z = b.getSize(V()); ring.r = klem(Math.max(z.x, z.z) / 2 + 0.15, 0.35, 3.2); ring.mid = b.getCenter(V()).sub(doel.getWorldPosition(V())); } }   // de doos één keer meten, daarna alleen meeschuiven
  ring.m.visible = !!doel; if (!doel) return; const c = doel.getWorldPosition(V()).add(ring.mid), y = W.vloer(c.x, c.z, c.y + 0.3); ring.t += 1 / 60;
  ring.m.position.set(c.x, Math.max(y, 0.02) + 0.03, c.z); ring.m.scale.setScalar(ring.r * (1 + 0.04 * Math.sin(ring.t * 5))); ring.m.material.opacity = 0.32 + 0.22 * Math.sin(ring.t * 5) ** 2; }
let meldT = 0;
function meld(tekst, sec = 3) { hud.melding.textContent = tekst; hud.melding.hidden = false; meldT = sec; }
function einde(gelukt, tekst) { if (spel.klaar) return; spel.klaar = true; (gelukt ? geluid.goed : geluid.fout).call(geluid); $("#uitslagKop").textContent = gelukt ? "Gelukt!" : "Mislukt"; $("#uitslagTekst").textContent = tekst; setTimeout(() => { $("#uitslag").hidden = false; }, gelukt ? 1800 : 900); }

// de speler te voet
const loop = { pos: W.tuin.clone(), yaw: huis.yaw, v: 0 };
function stapLopen(dt, snelheid = 3.4) {
  const s = stuur(), kracht = Math.hypot(s.x, s.y), x0 = loop.pos.x, z0 = loop.pos.z;
  if (W.waad?.(loop.pos.x, loop.pos.z) && W.oever(loop.pos.x, loop.pos.z) > 0) snelheid = Math.min(snelheid, 1.2);   /* door het water waden gaat langzaam (Bob 4-12) */
  if (kracht > 0.12) {
    // vooruit = van de camera af; rechts = rechts in beeld
    const dx = -Math.sin(cam.yaw) * s.y + Math.cos(cam.yaw) * s.x, dz = -Math.cos(cam.yaw) * s.y - Math.sin(cam.yaw) * s.x;
    const l = Math.hypot(dx, dz) || 1, vx = (dx / l) * snelheid * Math.min(1, kracht), vz = (dz / l) * snelheid * Math.min(1, kracht);
    const nx = loop.pos.x + vx * dt, nz = loop.pos.z + vz * dt;
    const yNu = Math.max(loop.pos.y, W.vloer(loop.pos.x, loop.pos.z, loop.pos.y)), mag = (x, z) => (W.opSteiger(x, z) !== null || W.oever(x, z) < 0.4 || W.waad?.(x, z)) /* (Bob 4-12) bij de instapplek mag je het water in */ && !W.inHuis(x, z) && !W.botst?.(x, z, loop.pos) && W.magLoper(x, z, yNu, 0.3, Math.atan2(vx, vz));   // geen hoge rand in (lokaal 1-12)
    if (mag(nx, nz)) { loop.pos.x = nx; loop.pos.z = nz; } else if (mag(nx, loop.pos.z)) loop.pos.x = nx; else if (mag(loop.pos.x, nz)) loop.pos.z = nz;
    let d = kortsteHoek(Math.atan2(vx, vz) - loop.yaw); loop.yaw += d * Math.min(1, dt * 10); loop.v = snelheid * Math.min(1, kracht);
  } else loop.v = 0;
  loop.pos.y = Math.max(W.vloerLoper(loop.pos.x, loop.pos.z, Math.max(loop.pos.y, W.vloer(loop.pos.x, loop.pos.z, loop.pos.y)), Math.min(0.5, 0.13 + Math.hypot(loop.pos.x - x0, loop.pos.z - z0) / Math.max(dt, 1e-3) * 0.08), loop.yaw), W.waad?.(loop.pos.x, loop.pos.z) ? -1.0 : -0.2);   /* bij de instapplek sta je op de bodem, tot je heup in het water (Bob 4-12) */   // stilstaand staan de voeten dicht bij elkaar, rennend reikt een pas verder (de echte vaart: wie vastloopt, staat)   // op de rand gestapt zodra een voet erboven is (lokaal 1-12)
  peppie.g.position.copy(loop.pos); peppie.g.rotation.set(0, loop.yaw, 0);
}
const voor = (yaw) => V(Math.sin(yaw), 0, Math.cos(yaw));

// ---------- de dril: spanning op de lijn ----------
const VISSEN = [["Brasem", 0.35, 0.62, 4], ["Karper", 0.5, 0.95, 3], ["Snoekbaars", 0.4, 0.85, 2], ["Barbeel", 0.4, 0.7, 2], ["Meerval", 0.8, 1.6, 1.2]];
function nieuweVis() { let r = Math.random() * VISSEN.reduce((s, v) => s + v[3], 0); for (const [soort, a, b] of VISSEN) { r -= VISSEN.find((v) => v[0] === soort)[3]; if (r <= 0) return { soort, lengte: tussen(a, b) }; } return { soort: "Brasem", lengte: 0.4 }; }
const dril = { aan: false, vis: null, afstand: 0, span: 0.4, slap: 0, breek: 0, ren: 0, rust: 2, tijd: 0 };
function beginDril(vis, afstand) { Object.assign(dril, { aan: true, vis, afstand, span: 0.45, slap: 0, breek: 0, ren: 0, rust: 1.5, tijd: 0 }); hud.span.hidden = hud.meter.hidden = false; geluid.slip(); }
/** Eén stap: draai je in (haalt)? Geeft "bezig", "binnen", "los" of "breuk". */
function stapDril(dt, haalt) {
  if (dril.vis.rommel) { const d = dril; d.tijd += dt;   // rommel aan de haak (S15, lokaal 1-12): dood gewicht, geen gevecht; de lijn staat strak van het gewicht, er loopt niets af en niets breekt
    d.span += ((haalt ? 0.42 + Math.min(0.3, d.vis.kg * 0.12) : 0.16) - d.span) * Math.min(1, dt * 4); if (haalt) d.afstand -= Math.max(0.5, 1.2 - d.vis.kg * 0.25) * dt;
    hud.spanI.style.width = `${Math.min(100, d.span * 100)}%`; hud.spanI.style.background = "#57c26a"; hud.meter.textContent = `${Math.max(0, d.afstand).toFixed(1)} m`;
    return d.afstand <= 1.4 ? stopDril("binnen") : "bezig"; }
  const d = dril, moe = Math.min(0.55, d.tijd * 0.012), kracht = (0.3 + d.vis.lengte * 0.3) * (1 - moe) * (d.hulp ? 0.6 : 1);   /* met twee maten erbij gaat het lichter */
  d.tijd += dt; if (d.ren > 0) d.ren -= dt; else if ((d.rust -= dt) <= 0) { d.ren = tussen(0.9, 2.2); d.rust = tussen(1.5, 3.8); geluid.slip(); }
  const rent = d.ren > 0;
  if (haalt) { d.span += (0.3 + (rent ? 0.75 * kracht + 0.25 : 0.05)) * dt; d.afstand -= (rent ? 0.2 : Math.max(0.5, 1.9 - kracht)) * dt; }
  else { d.span -= 0.65 * dt; d.afstand += (rent ? 1.5 * kracht + 0.3 : 0.1) * dt; }
  d.span = klem(d.span, 0, 1.12);
  d.breek = d.span > 1 ? d.breek + dt : 0; d.slap = d.span < 0.12 ? d.slap + dt : 0;
  hud.spanI.style.width = `${Math.min(100, d.span * 100)}%`; hud.spanI.style.background = d.span > 0.85 ? "#e0432f" : d.span < 0.2 ? "#7aa0c8" : "#57c26a"; hud.meter.textContent = `${Math.max(0, d.afstand).toFixed(1)} m`;
  if (d.breek > 0.9) return stopDril("breuk"); if (d.slap > 3.2) return stopDril("los"); if (d.afstand <= 1.4) return stopDril("binnen");
  return "bezig";
}
function stopDril(uit) { dril.aan = false; hud.span.hidden = hud.meter.hidden = true;
  if (uit === "los" || uit === "breuk") { setTimeout(() => geluid.speel("haak-zit-er-nog-in", { gain: 1 }), 900); W.worms?.zeg("kwijt", { na: 1.2 + (geluid.buf["haak-zit-er-nog-in"]?.duration ?? 1.5) }); }   // (Bob 25-12) en soms daarna BUMMER, MISSED … (src/wormsstem.js)   // (Bob 1-12) een echte opname uit Bobs video: de vis is weg, de haak zit er nog in
  return uit; }
function vangst(vis) { W.meter?.vangst?.(vis.rommel ? 0 : vis.lengte); if (!vis.rommel) W.worms?.zeg("vangst", { groot: vis.lengte >= (W.gedrag?.wormsstem?.groot_m ?? 1.2), na: 0.7 });   /* (Bob 25-12) soms AMAZING, PERFECT … (src/wormsstem.js) */   /* (Bob 16-12) een grote vis: iemand dichtbij laat soms zien hoe groot */   /* (Bob 4-12) niet meer ook in de oude 'emmer' (src/zwemmen.js): de vis in je handen (src/spullen.js zwembad) is de enige; anders hield je hem vast nadat je hem losliet */
 if (vis.rommel) { const g = vis.rommel.grappen ?? [], tekst = g.length ? kies(g) : `${vis.soort}…`; meld(tekst, 4.5); geluid.speel("plons-meerval", { gain: 0.25, rate: 1.5 }); return tekst; }   // rommel telt niet als vangst (S15, lokaal 1-12)
  const cm = Math.round(vis.lengte * 100), tekst = vis.lengte >= 1 ? `${vis.soort} · ${vis.lengte.toFixed(2).replace(".", ",")} m` : `${vis.soort} · ${cm} cm`; W.samen?.vangst(vis.soort, tekst.split(" · ")[1], vis.rommel ? null : vis.lengte); if (!vis.rommel) W.score?.eigen(spelerNaam, vis);   /* het scorebord (Bob 4-12) */ spel.vangsten.push(vis); meld(tekst, 4); geluid.goed(); geluid.speel("plons-meerval", { gain: 0.6 });
  if (spel.vrij) W.spullen.zwembad?.neem(vis);   // vrij spelen: je neemt hem mee, om in het zwembad los te laten (S16, lokaal 1-12)
  return tekst; }
// ---------- rommel aan de haak (S15, lokaal 1-12) ----------
// Af en toe zit er geen vis maar rommel aan de haak (blikje, oude molen, ...): de lijst, hoe vaak en hoe zwaar staat in assets/gedrag.json ("vangbare_rommel").
// Wat (nog) geen asset heeft, slaat het spel over. Je drilt een dood gewicht binnen; daarna hangt het ding even aan je lijn, met een grap als melding.
const RMODEL = { "drank/blik.glb": "blik", "hengels/molen.glb": "molen" };   // asset → model dat src/hengel.js al laadt
/** waar = "kant" of "belly". Geeft een ding om aan de haak te hebben, of null (dan is het gewoon een vis). */
function rommel(waar) { const R = W.gedrag?.vangbare_rommel; if (!R || !(Math.random() < (R.kans?.[waar] ?? 0))) return null; const l = (R.lijst ?? []).filter((r) => r.asset && RMODEL[r.asset]); if (!l.length) return null;
  let x = Math.random() * l.reduce((s_, r) => s_ + (r.gewicht ?? 1), 0); const r = l.find((q) => (x -= q.gewicht ?? 1) <= 0) ?? l[0];
  return { soort: r.naam, lengte: 0.3, kg: r.kg ?? 0.5, rommel: r, h: Math.random() * 6, x: 0, z: 0, d: 0 }; }
const aanLijn = { g: null, t: 0, laatst: 0 };   // het ding dat aan de lijn hangt
/** Het model van het ding, in de wereld. */
function toonRommel(r) { aanLijn.g?.removeFromParent(); const g = spul.vorm(RMODEL[r.rommel.asset]); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(g); aanLijn.g = g; aanLijn.t = 0; aanLijn.binnen = false; aanLijn.h = new THREE.Box3().setFromObject(g).max.y; return g; }
/** Elk beeld: punt = waar het aan de lijn zit (tijdens de dril), of null: dan hangt het een paar seconden onder de top (binnen). */
function stapRommel(dt, top, punt, hang = 0.5) { const R = aanLijn; if (!R.g) return; R.t += dt; R.laatst = performance.now();
  if (punt) { R.g.position.copy(punt).add(V(0, -R.h * 0.5, 0)); R.g.rotation.set(Math.sin(R.t * 2) * 0.3, R.t * 0.6, 0); return; }
  const p = top.clone().add(V(Math.sin(R.t * 1.7) * 0.04, -hang - R.h, Math.cos(R.t * 1.3) * 0.04)); R.g.position.copy(p); R.g.rotation.set(0, R.t * 0.8, 0); zetLijn(top, p.clone().add(V(0, R.h, 0)), 0);
  if (R.t > 4.5) { R.g.removeFromParent(); R.g = null; } }
setInterval(() => { if (aanLijn.g && performance.now() - aanLijn.laatst > 600) { aanLijn.g.removeFromParent(); aanLijn.g = null; } }, 500);   // je bent ergens anders heen: weg ermee

// de hengel en de lijn
const hengel = spul.maakHengel(); hengel.g.visible = false;
// de meervalhengel: 1,80 m, kort en zwaar, de reel (multiplier) bovenop; Wim draait links
const mhR = maakMeervalhengel(scene, { blank: "groen" }), mhL = maakMeervalhengel(scene, { links: true, blank: "groen" }); let hengelKort = mhR;
// Wim heeft drie hengels aan boord (Bob 30-11): de zware en de lichte meervalhengel en een ultralight spinhengel met een klein
// molentje. Wat hij niet vasthoudt staat rechtop in de steunen achter zijn stoel. Wisselt hij voor het eerst van hengel, dan tikt
// hij de ultralight overboord: hij zwiept weg, plons, weg. (Een opname "oh shit!" komt later: geluid.stem("oeps").)
const wimHengels = [mhL, maakMeervalhengel(scene, { links: true, lengte: 1.7, blank: "zwart", reelMaat: 0.85 }), maakMeervalhengel(scene, { links: true, lengte: 1.55, blank: "wit", reelMaat: 0.55 })];
for (const h of wimHengels) h.g.visible = false;
const wimH = { actief: 0, ultralight: true, val: null };
const STEUNEN = [V(-0.36, 0.42, -0.58), V(0.36, 0.42, -0.58)];   // de hengelsteunen achter de stoel (in de boot)
function wisselHengel() {
  const kan = [0, 1, 2].filter((i) => i !== 2 || wimH.ultralight), oud = wimH.actief; wimH.actief = kan[(kan.indexOf(oud) + 1) % kan.length];
  if (oud === 2) W.ul?.stop();   // de ultralight weggelegd
  if (wimH.ultralight && !wimH.val && oud !== 2 && wimH.actief !== 2 && Math.random() < 0.35) {   // en daar gaat de ultralight (niet altijd: Bob wil er ook mee vissen)
    const h = wimHengels[2], p = h.g.position.clone(); const zij = V(Math.cos(belly.yaw), 0, -Math.sin(belly.yaw)).multiplyScalar(Math.random() < 0.5 ? -1 : 1);
    wimH.val = { h, p, v: zij.multiplyScalar(2.2).add(V(0, 2.4, 0)), t: 0, draai: V(Math.random() * 6, Math.random() * 6, Math.random() * 6) }; wimH.ultralight = false; if (wimH.actief === 2) wimH.actief = 0;
    geluid.speel("zwiep", { gain: 0.5, rate: 1.2 }); } }
/** Elke stap in de bellyboat (alleen Wim): de reservehengels in de steunen, en de vallende ultralight. */
function stapWimHengels(dt) {
  if (!strepen() || spel.modus !== "belly") { for (const h of wimHengels) if (h !== mhL) h.g.visible = false; return; }
  bb.g.updateMatrixWorld(true); let s = 0;
  for (let i = 0; i < 3; i++) { const h = wimHengels[i]; if (i === wimH.actief) continue; if (i === 2 && !wimH.ultralight) continue; if (s > 1) { h.g.visible = false; continue; }
    const voet = bb.g.localToWorld(STEUNEN[s++].clone()), op = bb.g.localToWorld(V(0, 1, -0.25)).sub(bb.g.localToWorld(V(0, 0, 0))).normalize(); h.g.visible = true; h.buig(0.02); h.leg(voet, op); }
  const v = wimH.val; if (v) { v.t += dt; v.v.y -= 9.8 * dt; v.p.addScaledVector(v.v, dt); v.h.g.visible = true; v.h.g.position.copy(v.p); v.h.g.rotation.x += v.draai.x * dt; v.h.g.rotation.z += v.draai.z * dt;
    if (v.p.y < 0) { spetter(v.p.clone().setY(0), 26, 0.8); geluid.speel("plons-meerval", { gain: 0.55, rate: 1.7 }); geluid.stem("oeps"); v.h.g.visible = false; wimH.val = null; } } }
// (Bob 3-12: "ik zie geen aas in de bellyboat als ik iets laat zakken") het meervalaas aan het eind van de lijn: een jigkop (lood, rood gelakt)
// met een grote haak en een bos dauwwormen, zoals bij verticaal vissen op meerval. Door het troebele water zie je het alleen de eerste meters.
const bbAas = (() => { const g = new THREE.Group(), lood = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), new THREE.MeshStandardMaterial({ color: "#a3262a", roughness: 0.45, metalness: 0.2 }));
  const staal = new THREE.MeshStandardMaterial({ color: "#c8ccd0", metalness: 0.9, roughness: 0.3 }), steel = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.05, 6), staal); steel.position.y = -0.03; g.add(lood, steel);
  const bocht = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0018, 6, 14, Math.PI * 1.3), staal); bocht.position.set(0.011, -0.055, 0); bocht.rotation.z = Math.PI; g.add(bocht);
  const wm = new THREE.MeshStandardMaterial({ color: "#8c4f48", roughness: 0.55 }), wormen = [];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, r = 0.012, pts = []; for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push(V(Math.cos(a) * (r + t * 0.02) + Math.sin(t * 5 + i) * 0.008, -0.05 - t * (0.07 + (i % 3) * 0.015), Math.sin(a) * (r + t * 0.02) + Math.cos(t * 4 + i) * 0.008)); }
    const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.0028, 5), wm); g.add(w); wormen.push(w); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; }); g.visible = false; g.name = "bellyAas"; g.userData.wormen = wormen; scene.add(g); return g; })();
const lijn = maakLijn(scene);   // dezelfde lijn als op elke visplek (src/hengel.js, opruimen 2-12)
function zetLijn(a, b, slap = 0) { spanLijn(lijn, a, b, slap); lijn.visible = true; }
/** Peppie houdt de hengel vast: steil = hoe ver omhoog, bocht = hoe krom. Geeft de top terug. */
/** Op de kant: de kolf van de hengel tegen de rechterheup, de hengel schuin omhoog naar het water, de molen eronder;
 *  de rechterhand om de hengel bij de molen, de linker aan de slinger van de molen (zoals in Bobs video ref/dril-kant.mp4).
 *  steil = hoek omhoog, bocht = hoe krom. Geeft de top terug. */
// (lokaal 1-12, S12/S18) Niet meer de vaste plekken van hiervoor (de kolf in de heup, m.arm naar een punt bij de molen: de hand lag er met
// gestrekte vingers over en de hengel stak bij lopen door het lijf). Nu: legInHand zet de hengel in een houding uit src/hengel.js HOUDING
// (dezelfde tabel die de greepbank meet: nergens door romp, been, arm of hoofd, bij lopen, rennen en sprinten), en dan leggen de grepen
// uit de greepbank (assets/grepen.json) de hand(en) erop, zoals bij de schep. handeling = welke grepen: vasthouden (één hand), wachten en
// drillen (ook de slinger), inwerpen (de kolf). Wim is linkshandig: alles gespiegeld. Zonder grepen (?grepen=uit) de oude armsturing.
function houdHengel(yaw, s, handeling = "vasthouden", hoog = 0) { const m = peppie.m, links = m.naam === "wim";
  if (s.draai) { yaw = lijfYaw(yaw, s, links); peppie.g.rotation.y = yaw; peppie.g.updateMatrixWorld(true); }   // wachten, drillen: het lijf schuin, de hengel naar het water
  hengel.g.visible = true; const top = legInHand(hengel, m, yaw, s, links);
  if (!W.houd(m, hengel.g, "hengels/hengel.glb", handeling, { modus: "wereld", trek: false, volg: false, spiegel: links, buig: elleboogHengel(yaw, links, hoog) })) {
    const k = links ? "L" : "R", molen = V(0, -0.04, MOLEN_Z).applyMatrix4(hengel.g.matrixWorld), zij = V(-Math.cos(yaw), 0, Math.sin(yaw)).multiplyScalar(links ? -1 : 1); m.arm(k, molen, V(0, -1, 0).addScaledVector(zij, 0.5)); }
  return top; }
/** (lokaal 1-12) Hoe "actief" de hengel bij het lopen is: 0 = van de kant af (punt recht omhoog), 1 = naar de kant toe (punt naar het water). */
function kantS(dt) { const p = loop.pos, e = 0.6, a = W.oever(p.x, p.z), gx = W.oever(p.x + e, p.z) - W.oever(p.x - e, p.z), gz = W.oever(p.x, p.z + e) - W.oever(p.x, p.z - e), gl = Math.hypot(gx, gz) || 1, afstand = Math.max(0, -a);
  const doel = loop.v > 0.3 ? 0.5 + 0.5 * (Math.sin(loop.yaw) * gx + Math.cos(loop.yaw) * gz) / gl : afstand < 4 ? 1 : 0;   // stilstaan: aan de kant actief, verder weg rechtop
  kant.s += (Math.min(1, Math.max(0, doel)) - kant.s) * Math.min(1, dt / 0.6); return kant.s; }
const dobber = new THREE.Group(); { const a = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: "#f24a2a" })); a.scale.y = 1.5; a.position.y = 0.08; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 5), new THREE.MeshStandardMaterial({ color: "#fafafa" })); b.position.y = 0.26; dobber.add(a, b); dobber.visible = false; scene.add(dobber); }
const spetter = (p, n = 24, k = 1) => { for (let i = 0; i < n; i++) fx.deeltje(p.clone().add(V(tussen(-0.3, 0.3), 0.1, tussen(-0.3, 0.3))), { leven: tussen(0.4, 1), kleur: i % 3 ? "#eef7fa" : "#c5e2ea", r0: 0.1, r1: 0.45 * k, v: V(tussen(-2.5, 2.5) * k, tussen(2.5, 6.5) * k, tussen(-2.5, 2.5) * k), g: 9, a: 0.9 }); }; W.spetter = spetter;   // ook voor de onthaakmat (src/onthaakmat.js)

// ---------- missie 1: vissen vanaf de kant ----------
const kant = { fase: "loop", t: 0, wacht: 0, doel: V(0, 0, 0), vis: null, n: 0, s: 0 };   /* s: zie kantS (lokaal 1-12) */
function beginKant() { Object.assign(kant, { fase: "loop", n: 0, buiten: null });
  const d = spel.opties?.dril; if (d) { loop.pos.copy(d.steiger); loop.yaw = Math.atan2(d.doel.x - loop.pos.x, d.doel.z - loop.pos.z); cam.yaw = loop.yaw + Math.PI; cam.afstand = 5; kant.vis = d.vis; kant.doel.copy(d.doel).setY(0); kant.fase = "dril"; beginDril(d.vis, loop.pos.distanceTo(kant.doel)); return; } /* vanaf steigertalk: je hebt aangeslagen */ if (!spel.opties?.hier) loop.pos.copy(W.steiger.midden); loop.yaw = huis.yaw; cam.yaw = huis.yaw + Math.PI; cam.afstand = 5; hud.missie.textContent = "" /* geen uitlegtekst (Bob, 29-11) */; }
function stapKant(dt) {
  const k = kant; k.t += dt; let top;
  if (k.fase === "loop") {
    { const ren = invoer.ren || invoer.padRen || invoer.toets.ShiftLeft || invoer.toets.ShiftRight; stapLopen(dt, ren ? 6 : 3.4); peppie.m.zet(loop.v > 4.5 ? "sprinten" : loop.v > 2.5 ? "rennen" : loop.v > 0.3 ? "lopen" : "staan"); }
    /* (Bob 5-12) met een hengel naar binnen: hij blijft buiten liggen (waar je het laatst buiten stond) en je loopt gewoon verder, zonder hengel en zonder uitknop */
    if (spel.vrij && dom.binnen?.(loop.pos)) { if (W.hengelsLos?.inHand && k.buiten) { const weg = loop.yaw + Math.PI, q = k.buiten.clone().addScaledVector(voor(weg), 1.0); q.y = W.vloer(q.x, q.z); W.hengelsLos.legNeer(q, weg); }   /* de kolf bij de deur, de top van het huis af */ start("vrij", { hier: true }); return; } (k.buiten ??= V()).copy(loop.pos);   /* lopen, rennen, sprinten zoals vrij rondlopen (lokaal 1-12) */
    peppie.m.mixer.update(dt); top = houdHengel(loop.yaw, mengHouding(HOUDING.weg, HOUDING.naar, kantS(dt))); k.top = top;   /* (Bob 5-12) jouw hengel door de draaiende ventilator: hij knapt, zoals die van Wim */ if (!k.gebroken) { hengel.g.updateMatrixWorld(true); const r = W.binnen?.raakFan?.(hengel.g.position.clone(), top.clone()); if (r) { hengel.g.scale.z = Math.max(0.15, r.t); k.gebroken = true; if (spelerNaam === "wim") geluid.speel("wim-niet-leuk", { gain: 0.9 }); } }   /* van de kant af de punt omhoog, naar de kant toe naar het water, vloeiend (lokaal 1-12, S12) */ lijn.visible = false; dobber.visible = false;
    const doel = loop.pos.clone().addScaledVector(voor(loop.yaw), 17), kan = W.inWater(doel.x, doel.z) && W.diepte(doel.x, doel.z) > 0.8 && !k.gebroken;   /* met een geknapte hengel kun je niet werpen: stop en pak een nieuwe */
    knoppen({ A: kan ? "Werp" : null, B: spel.vrij ? "Stoppen" : null }); hud.tel.textContent = spel.vrij ? "" : `${k.n} / 3`; if (spel.vrij && invoer.Btik) { start("vrij", { hier: true }); return; }
    if (kan && invoer.Atik) { k.fase = "worp"; k.t = 0; k.doel.copy(doel).setY(0); geluid.ruis({ duur: 0.3, freq: 3000, gain: 0.15 }); }
  } else if (k.fase === "worp") {
    // inwerpen over de kop (src/hengel.js WORP, de standen van de greepbank): 1,15 s uithalen tot het loslaten, dan vliegt de dobber 0,9 s (lokaal 1-12)
    peppie.m.zet("staan"); peppie.m.mixer.update(dt); const f = Math.min(1, Math.max(0, (k.t - 1.15) / 0.9)); top = houdHengel(loop.yaw, worpHouding(Math.min(k.t, 1.4)), "inwerpen", Math.min(1, Math.max(0, (worpHouding(k.t).steil - 0.9) / 1.0)));
    if (k.t < 1.15) { dobber.visible = false; lijn.visible = false; knoppen({}); return volg(loop.pos.clone().add(V(0, 1.4, 0))); }
    dobber.visible = true; dobber.position.lerpVectors(top, k.doel, f); dobber.position.y += Math.sin(f * Math.PI) * 4; zetLijn(top, dobber.position, 0.2);
    if (f >= 1) { k.fase = "wacht"; k.t = 0; k.wacht = tussen(4, 11); geluid.plons(0.4); spetter(k.doel, 10, 0.5); }
    knoppen({});
  } else if (k.fase === "wacht" || k.fase === "beet") {
    peppie.m.zet("staan"); peppie.m.mixer.update(dt); top = houdHengel(loop.yaw, HOUDING.wachten, "wachten");   /* lokaal 1-12: twee handen, de linker aan de slinger */
    const onder = k.fase === "beet"; dobber.position.copy(k.doel); dobber.position.y = onder ? -0.22 + Math.sin(k.t * 20) * 0.03 : Math.sin(k.t * 2.2) * 0.02; zetLijn(top, dobber.position, onder ? LIJN.beet : LIJN.rust);
    knoppen({ A: onder ? "Sla aan!" : "Haal in" });
    if (!onder && k.t > k.wacht) { k.fase = "beet"; k.t = 0; geluid.piep(); spetter(k.doel, 6, 0.4); }
    else if (onder && invoer.Atik) { k.vis = rommel("kant") ?? nieuweVis(); /* soms rommel (S15, lokaal 1-12) */ k.fase = "dril"; beginDril(k.vis, loop.pos.distanceTo(k.doel)); }
    else if (onder && k.t > 1.6) { meld("Te laat… weg is hij"); W.worms?.zeg("kwijt", { na: 0.3 }); k.fase = "loop"; }
    else if (!onder && invoer.Atik) k.fase = "loop";
  } else if (k.fase === "dril") {
    peppie.m.zet("staan"); peppie.m.mixer.update(dt); const uit = stapDril(dt, invoer.A);
    if (k.vis.lengte > 2.0) helpBijReus(dt); /* een reus: de maten komen helpen */
    const ri = k.doel.clone().sub(loop.pos).setY(0).normalize(); k.doel.copy(loop.pos).addScaledVector(ri, dril.afstand).addScaledVector(V(ri.z, 0, -ri.x), Math.sin(k.t * 1.3) * 0.02 * dril.afstand).setY(0);
    { const w = Math.max(-1, Math.min(1, Math.sin(k.t * 1.4) + (invoer.A ? -0.55 : 0))); top = houdHengel(Math.atan2(ri.x, ri.z), drilHouding(w, 0.22 + dril.span * 0.22), "drillen", 0.15 * (1 + w)); } /* pompen: omhoog trekken, zakken en indraaien (lokaal 1-12: src/hengel.js drilHouding) */ dobber.visible = false; zetLijn(top, k.doel.clone().setY(-0.1));
    if (k.vis.rommel) { if (dril.afstand < 4 && !aanLijn.g) toonRommel(k.vis); if (aanLijn.g) stapRommel(dt, top, k.doel); }   // rommel: geen gespetter, het ding komt boven als het dichtbij is (S15, lokaal 1-12)
    else if (Math.random() < dt * 4) spetter(k.doel, 4, 0.4);
    knoppen({ A: "Draai" });
    if (uit !== "bezig") for (const w of rest) if (w.helpt) { w.helpt = false; w.terug?.(); }
    if (uit === "binnen" && k.vis.rommel) { vangst(k.vis); if (!aanLijn.g) toonRommel(k.vis); aanLijn.t = 0; k.fase = "loop"; }   // telt niet mee (S15, lokaal 1-12)
    else if (uit === "binnen") { const tekst = vangst(k.vis); k.n++; k.fase = "loop"; if (k.n >= 3 && !spel.vrij) einde(true, `Drie vissen: ${spel.vangsten.slice(-3).map((v) => v.soort).join(", ")}.`);
      else if (spel.vrij) { start("vrij", { hier: true }); meld(`${tekst} · mee naar het zwembad?`, 4); return; } }   // vrij spelen: je legt de hengel weg en hebt de vis in je handen (S16, lokaal 1-12)
    else if (uit === "breuk") { meld("Lijnbreuk! Te veel spanning."); geluid.speel("knap", { gain: 0.9, rate: 1.9 }); k.fase = "loop"; k.snap = 1.2; k.snapTop = top.clone();
      if (k.vis.lengte > 1.8 && Math.random() < 0.4) { geluid.speel("knap", { gain: 1, rate: 1 }); hengel.g.scale.z = 0.62; k.gebroken = true;   // de hengel breekt: de top valt in het water
        const stuk = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.007, 1.2, 6), new THREE.MeshStandardMaterial({ color: "#1e2a24", roughness: 0.4 })); stuk.position.copy(top); scene.add(stuk); k.stuk = { m: stuk, v: V(ri.x * 1.5, 2.5, ri.z * 1.5), t: 0 }; } } else if (uit === "los") { meld("Los… de lijn hing slap."); k.fase = "loop"; }
  }
  if (aanLijn.g && k.fase === "loop" && top) stapRommel(dt, top, null);   // de binnengehaalde rommel hangt even aan de lijn (S15, lokaal 1-12)
  // de geknapte lijn zwiept terug en zakt op het water; de afgebroken top drijft weg
  if (k.snap > 0) { k.snap -= dt; const f = 1 - k.snap / 1.2, eind = k.snapTop.clone().add(V(Math.sin(f * 7) * 1.5 * (1 - f), -1.2 * f - 0.3, Math.cos(f * 5) * 1.5 * (1 - f))); zetLijn(top ?? k.snapTop, eind, 0.4 * f); if (k.snap <= 0) lijn.visible = false; }
  if (k.stuk) { const s_ = k.stuk; s_.t += dt; if (s_.m.position.y > 0.01) { s_.v.y -= 9.8 * dt; s_.m.position.addScaledVector(s_.v, dt); s_.m.rotation.x += dt * 6; } else { s_.m.position.y = 0.01; s_.m.rotation.set(Math.PI / 2, s_.t * 0.2, 0); s_.m.position.x += dt * 0.15; } if (s_.t > 20) { s_.m.removeFromParent(); k.stuk = null; } }
  volg(loop.pos.clone().add(V(0, 1.4, 0)));
}
/** Een reuzenmeerval aan de lijn: de maten (de bots) rennen erheen en gaan naast je staan; staan er twee naast je, dan drillen
 *  jullie met z'n drieën (gaat lichter) en tillen hem samen uit het water (Bob: "een vis van meer dan 100 kilo, met drie man"). */
function helpBijReus(dt) {
  const naast = [-1, 1].map((k) => loop.pos.clone().add(V(-Math.cos(loop.yaw) * 0.9 * k, 0, Math.sin(loop.yaw) * 0.9 * k)).addScaledVector(voor(loop.yaw), -0.4));
  let er = 0; rest.filter((w) => !w.extern && w.g.visible).slice(0, 2).forEach((w, i) => { const p = w.g.position, d = naast[i], l = afstandXZ(d, p); w.helpt = true; w.zit = false;
    if (l > 0.4) { const v = Math.min(l, 5.5 * dt); W.stapNaar(p, p.x + ((d.x - p.x) / l) * v, p.z + ((d.z - p.z) / l) * v); w.g.rotation.y = Math.atan2(d.x - p.x, d.z - p.z); w.m.zet(l > 3 ? "sprinten" : "rennen"); }
    else { er++; w.g.rotation.y = loop.yaw; w.m.zet("richten"); } });
  dril.hulp = er >= 2; }

// ---------- missie 2: de bellyboat met livescope ----------
// Verticaal vissen: de hengel steekt recht vooruit, de lijn hangt recht omlaag. Eerst zoek je de vis op: met de stang draai je
// de transducer rond en op het scherm zie je wat er voor de bundel zwemt — scholen witvis, meervalletjes (kikkervisjes: dikke
// kop, pens, dunne staart), bolle karpers en in de diepe kolken de reuzen. Dan vaar je erheen tot de vis onder je hengeltop
// hangt, laat je het aas zakken tot zijn diepte en tik je tot hij pakt.
await laadBoten(); meetFase("boten");
const scopeTex = new THREE.CanvasTexture(hud.scope); scopeTex.colorSpace = THREE.SRGBColorSpace;
// ieder zijn eigen bellyboat: Paul en Bob zwart met de Garmin, Wim kaki, Dave gifgroen; wie niet vaart ligt aangemeerd bij de linker steiger
const BB = Object.fromEntries(["paul", "bob", "wim", "dave"].map((n) => { const b = maakBellyboat(n, { scherm: scopeTex }); b.g.visible = false; scene.add(b.g); return [n, b]; }));
let bb = BB.paul, boot = bb.g;
// (lokaal 30-11: ze lagen langs de oever door elkaar en door de groene boot heen; nu haaks op de steiger naast elkaar, de punt naar het water,
//  twee links en twee rechts van de groene boot, 1,75 m uit elkaar bij een boot van 1,47 m breed)
// (lokaal 1-12: de binnenste twee lagen 13-27 cm in de groene boot, waarvan de romp met de motor 3,9 m lang is; nu 30-35 cm verder ervandaan, zodat er ook
//  bij het dobberen ruimte blijft, en het dobberen duwt een boot vrij als hij toch iets raakt)
const aangemeerd = [["wim", 18.7, 2.7, 0.05], ["dave", 20.45, 2.7, -0.05], ["bob", 11.4, 1.35, 0.06] /* (Bob 4-12) Bobs bellyboat ligt in de instapplek naast de steiger (ref/instapplek.mp4) */, ["paul", 12.9, 2.7, -0.04]].map(([soort, lx, lz, r]) => { const bb_ = maakBellyboat(soort), b = bb_.g, p = dom.wereld(lx, 0, dom.oeverZ(lx) + lz); bb_.motor.rotation.x = -1.25; bb_.motor.position.y += 0.32; bb_.motor.position.z -= 0.12; /* aangemeerd: de motor omhoog geklapt */ b.position.set(p.x, 0.02, p.z); b.rotation.y = huis.yaw + r; scene.add(b); return { soort, b, f: Math.random() * 6, thuis: b.position.clone(), duw: V(0, 0, 0) }; });
// Boten botsen tegen elkaar en ketsen af, zoals rubber tegen rubber (lokaal 30-11; eerst voer je er dwars doorheen).
// Elke boot is zijn romp van boven gezien: de bolle omtrek van de punten van het model zelf (met motor), ook je eigen boot; twee rompen die elkaar overlappen
// worden uit elkaar gezet langs de kortste weg (lokaal 1-12; eerst waren de maten met de hand gezet en korter dan de romp, en was je eigen boot één cirkel van 0,7 m:
// je voer tot 63 cm in een andere boot).
{ const vormen = new Map(), _q = V(), _wq = new THREE.Quaternion(), _e = new THREE.Euler();
  /** De omtrek van een boot in zijn eigen assen (één keer per boot): de bolle omhullende van de punten tussen 0,6 m onder en 0,3 m boven de waterlijn. */
  const vormVan = (o) => { let v = vormen.get(o) ?? o.userData.omtrek /* een vaste omtrek uit de catalogus (botsing.omtrek): de karperboot, src/langsvaart.js */; if (v) return v; o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(), pts = [];
    o.traverse((m) => { if (!m.isMesh || !m.visible) return; const P = m.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 3000)); for (let i = 0; i < P.count; i += st) { _q.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (_q.y > -0.6 && _q.y < 0.3) pts.push([_q.x, _q.z]); } });
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const kr = (o_, a, b) => (a[0] - o_[0]) * (b[1] - o_[1]) - (a[1] - o_[1]) * (b[0] - o_[0]), lo = [], hi = [];
    for (const p of pts) { while (lo.length >= 2 && kr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (hi.length >= 2 && kr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    v = lo.slice(0, -1).concat(hi.slice(0, -1)); vormen.set(o, v); return v; };
  const wereldYaw = (o) => _e.setFromQuaternion(o.getWorldQuaternion(_wq), "YXZ").y;
  /** De omtrek van boot o als hij op (x, z) met draai yaw zou liggen (wereld). */
  const romp = (o, x, z, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return vormVan(o).map(([lx, lz]) => [x + lx * c + lz * s, z - lx * s + lz * c]); };
  const hier = (o) => { o.updateMatrixWorld(true); const p = o.getWorldPosition(_q); return romp(o, p.x, p.z, wereldYaw(o)); };
  const cirkel = (x, z, r) => Array.from({ length: 12 }, (_, i) => [x + Math.sin(i * 0.5236) * r, z + Math.cos(i * 0.5236) * r]);
  /** Hoe ver liggen twee bolle omtrekken in elkaar, en langs welke as (van B naar A)? null als ze elkaar niet raken. */
  const inElkaar = (A, B) => { let min = Infinity, as = null; for (const P of [A, B]) for (let i = 0; i < P.length; i++) { const [x1, z1] = P[i], [x2, z2] = P[(i + 1) % P.length]; let nx = z2 - z1, nz = x1 - x2; const l = Math.hypot(nx, nz); if (l < 1e-6) continue; nx /= l; nz /= l;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const [x, z] of A) { const d = x * nx + z * nz; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const [x, z] of B) { const d = x * nx + z * nz; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
      const o1 = b1 - a0, o2 = a1 - b0; if (o1 <= 0 || o2 <= 0) return null; if (o1 < min) { min = o1; as = [nx, nz]; } if (o2 < min) { min = o2; as = [-nx, -nz]; } } return { d: min, nx: as[0], nz: as[1] }; };
  const alle = () => [...aangemeerd.map((a) => ({ o: a.b, los: a })), { o: dom.boot }, W.vakantieboot ? { o: W.vakantieboot } : null, W.langsboot ? { o: W.langsboot } /* de karperboot die langsvaart */ : null, W.reddingsboot ? { o: W.reddingsboot } /* (17-12) src/redding.js */ : null].filter((k) => k && k.o.visible);
  /** Raakt een boot op (x, z) een andere boot? eigen = de boot waar je zelf in zit (die telt niet mee, en zijn eigen romp is de vorm); vorm = { o, yaw }: de romp
   *  van o met deze draai op (x, z) (de bellyboat waarin je vaart). Zonder eigen en vorm: een cirkel met straal r. Geeft { x, z (teruggezet tot net ernaast), nx, nz (van de andere boot af), los }. */
  W.botsBoot = (x, z, r, eigen = null, vorm = null) => {
    const zelf = vorm ? romp(vorm.o, x, z, vorm.yaw) : eigen ? romp(eigen, x, z, wereldYaw(eigen)) : cirkel(x, z, r);
    for (const k of alle()) { if (k.o === eigen || k.o === vorm?.o) continue; const raak = inElkaar(zelf, hier(k.o));
      if (raak) { const uit = { x: x + raak.nx * (raak.d + 0.005), z: z + raak.nz * (raak.d + 0.005), nx: raak.nx, nz: raak.nz, los: k.los ?? null }; bonk(eigen, x, z, uit, k.o); return uit; } }
    bonk(eigen, x, z, null, null); return null; };
  /** Ligt de hele romp van boot o op (x, z, yaw) vrij van de steigers en de kant? (Bob 30-11: de groene boot voer door de steiger) */
  W.rompVrij = (o, x, z, yaw, diep = 0.25) => { const P = romp(o, x, z, yaw); for (let i = 0; i < P.length; i++) { const [x1, z1] = P[i], [x2, z2] = P[(i + 1) % P.length];
      for (const t of [0, 0.5]) { const px = x1 + (x2 - x1) * t, pz = z1 + (z2 - z1) * t; if (W.opSteiger(px, pz) !== null || (W.diepte(px, pz) ?? 0) < diep) return false; } } return true; };
  /** Een vrije plek voor boot o vlak bij (x, z): waar hij niemand raakt (3 cm ruimte) en in het water ligt (na het uitstappen). */
  W.vrijeBootPlek = (o, x, z, yaw) => { const ruim = (P) => { let cx = 0, cz = 0; for (const [a, b] of P) { cx += a; cz += b; } cx /= P.length; cz /= P.length; return P.map(([a, b]) => { const dx = a - cx, dz = b - cz, l = Math.hypot(dx, dz) || 1; return [a + (dx / l) * 0.03, b + (dz / l) * 0.03]; }); };
    for (let r = 0; r < 4; r += 0.1) for (let a = 0; a < 6.28; a += r ? 0.12 / r + 0.1 : 7) { const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
      if ((W.diepte(px, pz) ?? 0) < 0.35 || W.opSteiger(px, pz) !== null) continue; const zelf = ruim(romp(o, px, pz, yaw)); if (!alle().some((k) => k.o !== o && inElkaar(zelf, hier(k.o)))) return { x: px, z: pz }; }
    return { x, z }; };
  // botsgeluid (lokaal 1-12): alleen bij het begin van een aanraking, harder naarmate je er sneller op af voer (snelheid uit de vorige oproep voor dezelfde boot)
  const vorig = new Map(), bonk = (eigen, x, z, uit, met) => { const t = performance.now() / 1000, v = vorig.get(eigen ?? "los"); if (uit && v && v.met !== met && t - v.t < 0.25 && t - (v.klonk ?? -9) > 0.3) {
      const dt = Math.max(1e-3, t - v.t), naar = -((x - v.x) * uit.nx + (z - v.z) * uit.nz) / dt;   // m/s naar de andere boot toe
      if (naar > 0.12) { geluid.speel("boot-bots", { gain: Math.min(1, 0.12 + naar * 0.55), rate: 0.92 + Math.random() * 0.16 }); v.klonk = t; } }
    vorig.set(eigen ?? "los", { x: uit ? uit.x : x, z: uit ? uit.z : z, t, met, klonk: v?.klonk }); }; }
/** Een echte speler (samen spelen) die in zijn bellyboat zit: de server stuurt alleen plek en houding, dus zijn boot zetten we hier zelf onder hem
 *  (zittend op het water = in zijn bellyboat; zijn aangemeerde boot is dan weg, zoals bij hemzelf). Stapt hij uit of logt hij uit, dan blijft zijn boot
 *  liggen waar hij uitstapte. (lokaal 1-12: Paul zat bij de anderen in zithouding op het water zonder boot) */
function externBoot(w, inBoot) { const b = BB[w.m.naam], a = aangemeerd.find((x) => x.soort === w.m.naam); if (!b || b === bb) return;
  if (inBoot) { const y = w.g.rotation.y, z = b.zit.clone().add(V(0, 0.02, -0.05)).applyAxisAngle(V(0, 1, 0), y); b.g.visible = true; b.g.position.set(w.g.position.x - z.x, 0, w.g.position.z - z.z); b.g.rotation.set(0, y, 0); if (a) a.b.visible = false; w.inBoot = true; return; }
  if (!w.inBoot) return; w.inBoot = false; b.g.visible = false;
  if (a) { const v = W.vrijeBootPlek(a.b, b.g.position.x, b.g.position.z, b.g.rotation.y); a.b.position.set(v.x, 0.02, v.z); a.b.rotation.y = b.g.rotation.y; a.thuis.copy(a.b.position); a.yaw0 = b.g.rotation.y; a.duw.set(0, 0, 0); a.b.visible = true; } }
/** De figuur van een karakter: een van de vier Cocks, of Jan of Nicole (de bewoners, src/bewoners.js). */
function figuur(naam) { return C[naam] ?? (naam === "jan" ? W.bewonersLijst?.[0] : naam === "nicole" ? W.bewonersLijst?.[1] : null) ?? null; }
/** Kies wie je speelt: een van de vier Cocks, of Jan of Nicole (Bob 5-12; src/karakters.js). Een onbekende of oude naam wordt Paul. */
function kiesSpeler(naam) { if (cam.fp) { eigenHoofd(false); cam.fp = false; }   /* (Bob 5-12) door je ogen: het hoofd van wie je wás, terug */ naam = geldig(naam); hengel.links?.(naam === "wim");   /* Wim is linkshandig: de slinger van de molen aan de andere kant (lokaal 30-11) */
  spelerNaam = naam;
  for (const w of W.bewonersLijst ?? []) w.bestuurd = false;   // speel je Jan of Nicole, dan loopt die niet ook nog als bewoner rond (src/bewoners.js)
  peppie = figuur(naam) ?? C.paul; if (!C[naam]) peppie.bestuurd = true;
  cocks = C[["bob", "dave", "wim", "paul"].find((n) => n !== naam)]; rest = Object.values(C).filter((w) => w !== peppie && w !== cocks);
  W.leven?.verberg(); const blijft = (w) => W.talk?.doetMee(w) || W.stoelWater?.heeft(w); rest.forEach((w, i) => { if (!blijft(w)) plekken[i](w, "zit-1"); }); if (!blijft(cocks)) legCocks(false);   /* (Bob 6-12) wie bij de steigertalk zit of in de Lot ligt, blijft daar */ for (const w of Object.values(C)) w.g.visible = true;   /* [2]: speel je Jan of Nicole, dan zitten er drie Cocks buiten (plekken[2] = een zitplek aan tafel) */
  for (const b of Object.values(BB)) b.g.visible = false; bb = BB[naam] ?? BB.paul; boot = bb.g; for (const a of aangemeerd) a.b.visible = a.soort !== naam || spel.vrij;   /* Jan en Nicole hebben geen bellyboat */
  W.keuze?.toon(naam); try { localStorage.setItem("peppie-speler", naam); } catch {}
}
const belly = { wolk: null, pos: V(0, 0, 0), yaw: 0, sonar: 0, aas: 1, vis: null, klok: 0, scopeT: 0, top: V(0, 0, 0), slip: 0.75, vastTak: 0 };
const scope = new Livescope(hud.scope), chirp = new Chirp(hud.scope);   // het bereik (standaard 20 m) en de andere instellingen bewaart de livescope zelf (src/livescope.js)
let spelerNaam = "paul"; const strepen = () => spelerNaam === "wim"; // Wim heeft geen livescope, alleen zijn strepenkijker
const aasgedrag = new Aasgedrag(), wolken = new Wolken(), jacht = {}; let drilB = null; // de dril vanuit de bellyboat (src/meerval.js)
function beginBelly() {
  const vb_ = spel.opties?.boot; belly.pos.copy(W.steiger.eind).addScaledVector(u, 32); belly.yaw = huis.yaw; if (vb_) { belly.pos.set(vb_.b.position.x, 0, vb_.b.position.z); belly.yaw = vb_.b.rotation.y; vb_.b.visible = false; } belly.sonar = 0; belly.aas = 1; belly.vis = null; belly.v = 0; belly.w = 0; drilB = null; cam.yaw = huis.yaw + Math.PI; cam.afstand = 6.5; cam.pitch = 0.3; zetWeergave("hoog");
  hud.missie.textContent = "" /* geen uitlegtekst (Bob, 29-11) */; hud.tel.textContent = "";
}
/** De hengel in de bellyboat: de kolf tegen je buik onder je onderarm, de hengel vooruit over de punt; op = opgeheven (0..1),
 *  duik = de top het water in. De reelhand op de reel (Wim links), de andere hand ervoor op de voorgreep. Geeft de top. */
function bellyHengel(b, f, op, bocht, duik = 0) { const m = peppie.m, buik = m.plek("DEF-spine001").clone().addScaledVector(f, 0.02).add(V(0, 0.1, 0)), links = V(f.z, 0, -f.x);
  const hoek = Math.max(0.08, 0.1 + op * 0.75 - duik * 0.3), d = f.clone().multiplyScalar(Math.cos(hoek)).setY(Math.sin(hoek));
  mhR.g.visible = !strepen(); for (const h of wimHengels) if (h === wimHengels[wimH.actief]) h.g.visible = strepen(); hengelKort = strepen() ? wimHengels[wimH.actief] : mhR; hengelKort.buig(bocht); const top = hengelKort.leg(buik, d);
  const k = strepen() ? "L" : "R", ander = k === "R" ? "L" : "R", zijk = k === "R" ? -1 : 1;
  m.arm(k, hengelKort.reelHand(), V(0, -1, 0).addScaledVector(links, zijk * 0.7)); m.arm(ander, hengelKort.voorHand(), V(0, -1, 0).addScaledVector(links, -zijk * 0.7)); return top; }
const bodycam = { aan: false, schok: 0 };
/** Je eigen hoofd weg als je door je eigen ogen kijkt (anders zit het in beeld). */
function eigenHoofd(weg) { const hoofd = peppie.m.object.getObjectByName("DEF-head"); if (hoofd) hoofd.scale.setScalar(weg ? 0.001 : 1); for (const a of [peppie.m.pet, peppie.m.bril, peppie.m.hoed, peppie.m.gopro]) if (a) a.visible = !weg; }
function zetBodycam(aan) { bodycam.aan = aan; bodycam.oog = bodycam.kijk = null; eigenHoofd(aan || belly.weergave === "zelf"); hud.scope.hidden = aan; $("#slip").hidden = !aan; scopeVol(); }
/** (16-12) Alleen de livescope (Vol): de stuurknop en de spelknoppen weg, zodat de knoppen van het toestel zelf vrij zijn (zoals op het echte scherm). De controller werkt gewoon. */
function scopeVol() { document.body.classList.toggle("scopeVol", spel.modus === "belly" && belly.weergave === "vol" && !bodycam.aan && !hud.scope.hidden); }
function stapBelly(dt) { bbAas.visible = false;   /* alleen als je het aas laat zakken (hieronder) */
  stapWimHengels(dt);
  const b = belly, s = stuur(), f = voor(b.yaw), rechts = V(-f.z, 0, f.x); b.klok += dt;
  // varen met de motor: gas geven en sturen, met wat traagheid zoals een bellyboat op een elektromotor
  if (!drilB && !W.ul?.bezig) { b.v += (s.y * 1.5 - b.v) * Math.min(1, dt * 1.2); b.w += (-s.x * 0.85 - b.w) * Math.min(1, dt * 3); b.yaw += b.w * dt;
    let nx = b.pos.x + f.x * b.v * dt, nz = b.pos.z + f.z * b.v * dt;
    const raak = W.botsBoot(nx, nz, 0.7, eigenBoot()?.b, { o: boot, yaw: b.yaw });   // tegen een andere boot: terugveren, en de aangemeerde boot krijgt een zetje (lokaal 30-11); met de hele romp van je boot (lokaal 1-12)
    if (raak) { nx = raak.x; nz = raak.z; const naar = -(f.x * raak.nx + f.z * raak.nz) * Math.sign(b.v || 1); if (naar > 0) { if (raak.los) raak.los.duw.set(-raak.nx, 0, -raak.nz).multiplyScalar(Math.min(0.5, Math.abs(b.v) * 0.35)); b.v *= -0.45; } b.w += (f.x * raak.nz - f.z * raak.nx) * 0.6; }
    if (W.diepte(nx, nz) > 0.7 && (W.rompVrij(boot, nx, nz, b.yaw) || !W.rompVrij(boot, b.pos.x, b.pos.z, b.yaw))) b.pos.set(nx, 0, nz); else b.v *= -0.2; }   /* niet door de steiger of de kant (Bob 30-11) */
  const vaart = b.v;
  // de transducerstang heb je altijd vast: vegen over het beeld (of over de livescope) draait hem, ook tijdens het varen
  const kn = invoer.toets; if (strepen()) invoer.sonarSleep = 0; b.sonar -= invoer.sonarSleep * 2.2; invoer.sonarSleep = 0; if (kn.KeyQ || kn.KeyZ) b.sonar += 1.4 * dt; if (kn.KeyC) b.sonar -= 1.4 * dt; b.sonar = klem(b.sonar, -2.6, 2.6);
  boot.visible = true; boot.position.set(b.pos.x, 0.0 + Math.sin(b.klok * 1.7) * 0.02, b.pos.z); boot.rotation.set(Math.sin(b.klok * 1.3) * 0.025 + (drilB ? drilB.trek * 0.015 : 0), b.yaw, Math.sin(b.klok * 1.1) * 0.025); bb.stang.rotation.y = b.sonar; bb.schroef.rotation.z += dt * (Math.abs(vaart) * 30); bb.motor.rotation.y = -s.x * 0.5;
  boot.updateMatrixWorld(true);
  peppie.m.zet("zitten"); peppie.m.mixer.update(dt); peppie.g.position.copy(boot.localToWorld(bb.zit.clone().add(V(0, 0.02, -0.05)))).add(V(0, -peppie.m.zithoogte(), 0)); peppie.g.rotation.set(-0.2 + (drilB ? -drilB.op * 0.25 : 0), b.yaw, 0, "YXZ"); // achterover in de hoge stoel; bij het pompen nog verder
  const bodem = W.diepte(b.pos.x, b.pos.z);
  // de bundel: vanaf de transducer rechts voorin, in de richting van de stang; ± 20 graden breed
  const bron = boot.localToWorld(V(0.74, 0, 0.78)), sy = b.yaw + b.sonar, fb = voor(sy), rb = V(-fb.z, 0, fb.x);
  const zie = (x, z, d = 0) => { const rx = x - bron.x, rz = z - bron.z, v = rx * fb.x + rz * fb.z, lat = rx * rb.x + rz * rb.z; return Math.abs(lat) < 0.3 + Math.hypot(v, d) * 0.17 ? v : null; };   /* (Bob 3-12) de bundel waaiert uit met de echte (schuine) afstand: dieper weg is hij breder, dus het aas onder je hengeltop zie je als de stang ongeveer vooruit wijst */
  let top;
  const ulAan = strepen() && wimH.actief === 2 && !drilB;
  if (ulAan) {   // Wim met de ultralight: uitgooien, de worm laten zakken, blackbass (src/ultralight.js)
    const bijKant = spel.vrij && W.oever(b.pos.x, b.pos.z) < 7;
    const u = W.ul.stap(dt, { invoer, boot, yaw: b.yaw, stuur: s, top: (op, bocht) => bellyHengel(b, f, op, bocht), hand: (doel) => peppie.m.arm("R", doel, V(0, -1, 0)), hand2: (doel) => peppie.m.arm("L", doel, V(0, -1, 0)), houdVis: (vis, L) => W.houdVis(peppie.m, vis, "Blackbass", L, { zit: true }) /* lokaal 2-12 (R29) */, borst: peppie.m.plek("DEF-spine003").clone(), kop: peppie.m.plek("DEF-head").clone(), vangst: (v) => vangst(v) });
    top = u.top; b.top.copy(top); lijn.visible = !!u.lijn; if (u.lijn) zetLijn(u.lijn[0], u.lijn[1], u.lijn[2]);
    knoppen({ A: u.A, B: bijKant && !W.ul.bezig ? "Uitstappen" : u.B, hoogte: W.ul.fase === "zakt" || W.ul.fase === "ligt" }); if (u.A === " ") hud.A.classList.add("rood");
    if (invoer.Btik) { if (bijKant && !W.ul.bezig) { W.ul.stop(); uitstappen(); return; } if (u.B) wisselHengel(); }
  } else if (!drilB) {
    // het aas: ▼ laten zakken, ▲ optillen; loslaten = stil houden
    const bodemTop = W.diepte(b.top.x, b.top.z);
    if (b.vastTak > 0) { b.vastTak -= dt; if (invoer.op && Math.random() < dt * 1.2) { b.vastTak = 0; meld("Los van de tak!", 1.5); } if (b.vastTak <= 0 && !(invoer.op)) {} }
    else { if (invoer.neer) b.aas += 1.6 * dt; if (invoer.op) b.aas -= 1.2 * dt; b.aas = klem(b.aas, 0.3, Math.max(0.4, bodemTop - 0.05));
      if (invoer.neer && W.bijTak?.(b.top.x, b.aas, b.top.z) && Math.random() < dt * 2) { b.vastTak = tussen(3, 8); meld("Vast aan een tak! Til op (▲) om los te komen", 2.5); } }
    aasgedrag.nacht = W.nacht.mate; aasgedrag.nachtG = W.gedrag?.["vis/meerval.glb"]?.nacht;   // 's nachts bijten de meervallen beter (Bob 4-12, src/meerval.js)
    const r = aasgedrag.stap(dt, vb.alle(), b.top, b.aas, bodemTop);
    // de top trilt als er aan geplukt wordt, en buigt als hij pakt
    const pakt = r.pakt, tril = pakt ? 0.06 + Math.sin(b.klok * 30) * 0.03 : r.pluk * (0.02 + Math.sin(b.klok * 22) * 0.015);
    top = bellyHengel(b, f, 0.02, 0.05 + tril * 2); b.top.copy(top);
    if (invoer.Atik) { // aanslaan
      if (pakt) { const v = pakt; wolken.aanbeet(v, b.top.x, b.top.z, b.aas); /* (16-12) de aanbeet: hij slaat om zich heen, dan een wolk (src/meerval.js Wolken) */ aasgedrag.pakt = null; v.nieuws = false; v.lok = null; v.vast = true; b.vis = v; drilB = new Dril(v, b.aas); geluid.stem(v.lengte >= 1.5 ? "groot" : "beet"); spetter(top.clone().setY(0), 12, 0.5); zetBodycam(true); hud.missie.style.opacity = 0; meld(v.soort === "Meerval" ? "Vast! Draai in (rode knop), pomp met ▲ ▼" : "Vast!", 2.5); }
      else if (bodemTop - b.aas < 0.4 && (b.vis = rommel("belly"))) { drilB = new DodeDril(b.vis, b.aas); meld("Vast… maar er zit geen leven in.", 2.5); }   // aanslaan met het aas op de bodem: soms rommel (S15, lokaal 1-12)
      else { aasgedrag.mis(vb.alle(), b.top); b.aas = Math.max(0.3, b.aas - 0.7); if (r.pluk > 0.05) W.worms?.zeg("kwijt", { na: 0.3 }); } }   /* (Bob 25-12) mis terwijl er geplukt werd: soms MISSED (src/wormsstem.js) */
    const bijKant = spel.vrij && W.oever(b.pos.x, b.pos.z) < 7; knoppen({ A: " ", B: bijKant ? "Uitstappen" : strepen() ? "Hengel" : null, hoogte: true }); hud.A.classList.add("rood"); if (bijKant && invoer.Btik) { uitstappen(); return; } if (!bijKant && strepen() && invoer.Btik) wisselHengel();
    zetLijn(top, V(top.x, -b.aas + 0.016, top.z), 0); bbAas.visible = true; bbAas.position.set(top.x, -b.aas, top.z); bbAas.rotation.y = b.klok * 0.3; for (const [i, w] of bbAas.userData.wormen.entries()) w.rotation.y = Math.sin(b.klok * 2 + i) * 0.15;   /* (Bob 3-12) het aas hangt aan het eind van de lijn, tot op elke diepte (eerst stopte de lijn op 2,5 m, zonder aas) */
    hud.tel.textContent = `${bodem.toFixed(1)} m diep · aas ${b.aas.toFixed(1)} m${r.aan ? " · ze zijn aan!" : ""}`;
  } else {
    // de dril: rode knop = indraaien, ▲ ▼ = pompen; de slip met + en − (rechts)
    const v = b.vis, d = drilB, uit = d.stap(dt, { draait: invoer.A, op: invoer.op, neer: invoer.neer, slip: b.slip });
    const duik = d.fase === "duik" ? Math.min(1, d.trek * 1.2) : 0;
    top = bellyHengel(b, f, 0.45 + d.op * 0.55, 0.32 + d.trek * 0.5 + duik * 0.15, duik * (b.slip > 0.6 ? 1 : 0.4)); b.top.copy(top); if (invoer.A && d.af === 0) hengelKort.draai(dt, 1.2);
    // de vis: onder de top, op de lengte van de lijn; hij zwerft heen en weer en sleept de boot mee als hij duikt
    drilPlek(v, d, top, dt, W.diepte);   /* (16-12) vloeiend, schuin omhoog zoals op Bobs opname; rommel hangt recht onder de top (S15, lokaal 1-12) */
    if (d.fase === "duik" && b.slip > 0.5) { const nx = b.pos.x + Math.sin(v.h) * 0.25 * d.trek * dt, nz = b.pos.z + Math.cos(v.h) * 0.25 * d.trek * dt; if (W.diepte(nx, nz) > 1) b.pos.set(nx, 0, nz); }
    let dy = kortsteHoek(v.h - b.yaw); if (!v.rommel) b.yaw += dy * Math.min(1, dt * 0.4);
    zetLijn(top, V(v.x, -v.d, v.z), 0); if (v.rommel) { if (v.d < 2.5 && !aanLijn.g) toonRommel(v); if (aanLijn.g) stapRommel(dt, top, V(v.x, -v.d, v.z)); } else if (v.d < 0.8 && Math.random() < dt * 3) spetter(V(v.x, 0, v.z), 6, 0.6);
    // geluid: de slip gilt als de lijn eraf loopt, de reel ratelt als je indraait; soms een kreet van de maten
    geluid.zet("slip", Math.min(1, d.af * 0.8), 0.8 + Math.min(1, d.af) * 0.5); geluid.zet("reel", invoer.A && d.af === 0 ? 0.6 : 0, 1);
    if (d.fase === "duik" && Math.random() < dt * 0.3) geluid.stem("duik");
    bodycam.schok = Math.max(bodycam.schok * 0.9, duik * 0.04 + d.af * 0.01);
    hud.spanI.style.width = `${Math.min(100, d.trek * 80)}%`; hud.spanI.style.background = d.af > 0 ? "#e0432f" : d.trek < 0.15 ? "#7aa0c8" : "#57c26a"; hud.meter.textContent = `${d.lijn.toFixed(1)} m`; hud.span.hidden = hud.meter.hidden = false;
    $("#slip").style.setProperty("--slip", b.slip.toFixed(2));
    knoppen({ A: " ", hoogte: true }); hud.A.classList.add("rood");
    if (uit !== "bezig") { b.vis = null; drilB = null; v.vast = false; zetBodycam(false); geluid.zet("slip", 0); geluid.zet("reel", 0); hud.span.hidden = hud.meter.hidden = true;
      if (uit === "binnen" && v.rommel) { vangst(v); if (!aanLijn.g) toonRommel(v); aanLijn.t = 0; }   // rommel: een grap, en het ding hangt even aan de lijn (S15, lokaal 1-12)
      else if (uit === "binnen") { geluid.speel("plons-meerval"); geluid.stem("binnen"); const tekst = vangst(v); vb.weg(v); spetter(b.pos.clone().addScaledVector(f, 0.9), 40, 1.2); if (v.soort === "Meerval" && v.lengte >= 2) einde(true, `${tekst}. Een echte reus!`); else meld(v.soort === "Meerval" ? `${tekst}. Nog geen twee meter…` : tekst, 4); }
      else { meld(uit === "breuk" ? "Lijnbreuk! De slip zat op slot." : "Los… de lijn hing slap toen hij omhoog kwam.", 4); geluid.fout(); W.worms?.zeg("kwijt", { na: 0.6 }); v.x0 += tussen(-6, 6); } }
    hud.tel.textContent = `${bodem.toFixed(1)} m diep`;
  }
  if (aanLijn.g && !drilB) stapRommel(dt, top, null, 0.25);   // binnengehaalde rommel aan de lijn (S15, lokaal 1-12)
  wolken.stap(dt, drilB && !b.vis?.rommel ? b.vis : null, drilB?.fase); jaagAchter(dt, vb.alle(), drilB && !b.vis?.rommel ? b.vis : null, jacht);   // (16-12) wolken en een jager achter de gehaakte vis
  // het scherm: tien keer per seconde een nieuw beeld, ook op het toestel op de arm
  { const z = !strepen() && (scope.menu || scope.balk) ? "4" : ""; if (hud.scope.style.zIndex !== z) hud.scope.style.zIndex = z; }   // het menu van het toestel open: boven de spelknoppen
  bb.stand?.(scope.stand());   // (16-12) de transducer aan de stang staat zoals de livescope: Vooruit, Omlaag of Perspectief
  if ((b.scopeT -= dt) <= 0) { b.scopeT = 0.1; const nu = new Date(), av = zie(top.x, top.z, b.aas), tijd = `${String(nu.getHours()).padStart(2, "0")}:${String(nu.getMinutes()).padStart(2, "0")}`;
    const inBeeld = []; for (const v of vb.alle()) { const a = zie(v.x, v.z, v.d); if (a === null) continue; inBeeld.push({ v: a, d: v.d, lengte: v.lengte, hoek: v.h - sy, soort: v.soort, zij: (v.x - bron.x) * rb.x + (v.z - bron.z) * rb.z, buig: Math.max(-1, Math.min(1, (v.draai ?? 0) * 2)), helling: v.helling ?? 0, schud: v.schud ?? 0, staand: v === b.vis && v.lengte >= 1.8 && drilB?.fase !== "omhoog", vis: v }); }
    if (strepen() && W.kabel?.kwijt) { const c = hud.scope.getContext("2d"); c.fillStyle = "#040506"; c.fillRect(0, 0, hud.scope.width, hud.scope.height); }   // Wims kabeltje ligt nog ergens: het scherm blijft zwart (src/kabel.js)
    else if (strepen()) { const r = (x, z) => Math.hypot(x - bron.x, z - bron.z);
      chirp.stap(0.1, { onder: W.diepte(bron.x, bron.z), vissen: vb.alle().map((v) => ({ r: r(v.x, v.z), d: v.d, lengte: v.lengte })).filter((q) => q.r < 8),
        school: vb.scholen.flatMap((q) => { if (r(q.x, q.z) > 8) return []; const out = []; for (let i = 0; i < q.n; i++) { const o = vb.schoolPunt(q, i); out.push({ r: r(o.x, o.z), d: o.d }); } return out; }),
        aas: drilB ? null : { r: r(top.x, top.z), d: b.aas }, temp: 14.8 + Math.sin(b.klok * 0.4) * 0.05, snelheid: Math.abs(b.v) * 1.944, tijd,
        kabel: W.kabel ? W.gedrag?.["elektronica/lowrance-eagle-5.glb"]?.losse_kabel : null });   // het gevonden kabeltje zit los: het scherm hapert af en toe (src/chirp.js losseKabel, Paul 1-12)
    } else scope.teken({ bodem: (v) => W.diepte(bron.x + fb.x * v, bron.z + fb.z * v), vissen: inBeeld, aas: drilB || av === null ? null : { v: av, d: b.aas }, wolken: wolken.inBeeld(zie), nacht: W.nacht?.mate ?? 0 /* 's nachts donkerder water, zoals op Bobs nachtopname */,
      school: vb.scholen.flatMap((q) => { const out = []; for (let i = 0; i < q.n; i++) { const o = vb.schoolPunt(q, i), v = zie(o.x, o.z); if (v !== null) out.push({ v, d: o.d }); } return out; }), planten: planten.inBundel(zie),
      takken: (W.takLijnen?.() ?? []).map((t_) => { const va = zie(t_.a[0], t_.a[2]), vb_ = zie(t_.b[0], t_.b[2]); return va === null && vb_ === null ? null : { v0: va ?? vb_, d0: t_.a[1], v1: vb_ ?? va, d1: t_.b[1] }; }).filter(Boolean),
      ...(scope.stand() === "perspectief" ? { bodemXY: (l, f_) => W.diepte(bron.x + fb.x * f_ + rb.x * l, bron.z + fb.z * f_ + rb.z * l),   // Perspectief: de bodem en de vissen om de boot, van boven
        rond: vb.alle().map((v) => { const rx = v.x - bron.x, rz = v.z - bron.z; return { f: rx * fb.x + rz * fb.z, l: rx * rb.x + rz * rb.z, d: v.d, lengte: v.lengte, hoek: v.h - sy, soort: v.soort }; }).filter((q) => q.f > 0 && q.f < 70) } : {}),
      richting: kortsteHoek(sy - huis.yaw), boot: kortsteHoek(b.yaw - huis.yaw) /* (Bob 3-12) als een kaartje met de overkant boven: draai je de boot, dan draaien de boot en de bundel mee */, onder: W.diepte(bron.x, bron.z), snelheid: Math.abs(b.v) * 1.944, volt: 12.5, temp: 14.78 + Math.sin(b.klok * 0.4) * 0.02, tijd });
    scopeTex.needsUpdate = true; }
  // de camera: tijdens de dril door je eigen ogen (bodycam); anders volgt hij de boot (tenzij je net zelf rondkeek)
  if (bodycam.aan) { const oog = peppie.m.plek("DEF-head").clone().addScaledVector(f, 0.1).add(V(0, 0.1, 0)), sch = bodycam.schok; // een camera op het hoofd (bij de hoofdlamp)
   
    // Bob 30-11: de blik bleef niet op de hengel (het beeld ging op en neer en zakte naar je arm). Nu: het oog glijdt rustig mee
    // (geen schok), en je kijkt langs de hengel naar de top en net daarvoorbij, nooit ver omlaag. Zo houd je je focus op de hengel.
    bodycam.oog = bodycam.oog ? bodycam.oog.lerp(oog, Math.min(1, dt * 4)) : oog.clone();
    const langs = top.clone().sub(bodycam.oog).normalize(), doel = top.clone().addScaledVector(langs, 1.2); doel.y = Math.max(doel.y, bodycam.oog.y - 0.45);
    bodycam.kijk = bodycam.kijk ? bodycam.kijk.lerp(doel, Math.min(1, dt * 3)) : doel.clone();
    const tril = drilB?.fase === "duik" ? sch * 0.12 : 0; camera.position.copy(bodycam.oog).add(V((Math.random() - 0.5) * tril, (Math.random() - 0.5) * tril, 0)); camera.lookAt(bodycam.kijk);
    zon.target.position.copy(b.pos); zon.position.copy(b.pos).add(V(40, 70, 25)); return; }
  if (belly.weergave === "zelf") { // door je eigen ogen: de hengel op de stang, het scherm, de bekerhouder en de tassen
    const oog = peppie.m.plek("DEF-head").clone().addScaledVector(f, 0.06).add(V(0, 0.08, 0)), ky = b.yaw + cam.zYaw, kp = cam.zPitch;
    camera.position.copy(oog); camera.lookAt(oog.clone().add(V(Math.sin(ky) * Math.cos(kp), Math.sin(kp), Math.cos(ky) * Math.cos(kp))));
    zon.target.position.copy(b.pos); zon.position.copy(b.pos).add(V(40, 70, 25)); return; }
  // Wim drilt een blackbass met de ultralight: de camera komt dichterbij, zodat je de sprong en de vis in zijn hand ziet
  // de vangstfoto: bij het landen staat de camera voor Wim, zodat je hem met de bass in zijn hand ziet
  if (strepen() && wimH.actief === 2 && W.ul?.fase === "landen") { const vp = W.ul.plek(), oog = b.pos.clone().addScaledVector(f, 2.3).addScaledVector(rechts, -0.5).add(V(0, 1.25, 0));
    camera.position.lerp(oog, Math.min(1, dt * 2.5)); camera.lookAt(vp.clone().lerp(peppie.m.plek("DEF-head"), 0.35)); zon.target.position.copy(b.pos); zon.position.copy(b.pos).add(V(40, 70, 25)); return; }
  if (strepen() && wimH.actief === 2 && W.ul?.bezig) { const vp = W.ul.plek(), af = afstandXZ(vp, b.pos); cam.afstand += (klem(af * 0.8 + 2.6, 3.0, 9) - cam.afstand) * Math.min(1, dt * 2); cam.pitch += (0.3 - cam.pitch) * Math.min(1, dt * 2);
    volg(b.pos.clone().lerp(V(vp.x, 0, vp.z), W.ul.fase === "landen" ? 0.15 : 0.5).add(V(0, 0.9, 0))); return; }
  // hoog achter de boot, met zicht over de rivier (en op de boot zelf)
  cam.sleep = Math.max(0, cam.sleep - dt * 0.4); if (cam.sleep <= 0) { let d = kortsteHoek(b.yaw + Math.PI - cam.yaw); cam.yaw += d * Math.min(1, dt * 1.6); cam.pitch += (0.42 - cam.pitch) * Math.min(1, dt * 2); }
  cam.afstand += (8.5 - cam.afstand) * Math.min(1, dt * 2);
  volg(b.pos.clone().add(V(0, 1.0, 0)).addScaledVector(f, 2.2));
}
/** (Bob 4-12) 's nachts in de bellyboat: waar je hoofdlamp heen schijnt (src/nacht.js). Door je eigen ogen (Zelf, en de bodycam tijdens de dril) waar je
 *  kijkt; van buitenaf naar het water voor je boot, waar je hengeltop hangt. Wit als je vaart of drilt, anders rood. Ook het scherm geeft licht. */
function hoofdlampBelly() { const eigen = bodycam.aan || belly.weergave === "zelf", f = voor(belly.yaw); W.nacht.scherm = bb.scherm ?? null;
  const oog = eigen ? camera.position.clone() : peppie.m.plek("DEF-head").clone().add(V(0, 0.08, 0)).addScaledVector(f, 0.1);
  const richting = eigen ? camera.getWorldDirection(V()) : belly.pos.clone().addScaledVector(f, 3.5).sub(oog).normalize();
  return { oog, richting, wit: !!drilB || Math.abs(belly.v) > 0.25 || !!W.ul?.bezig, eigen }; }
/** Hoog (achter de boot, klein scherm linksboven), Zelf (door je eigen ogen, groter scherm) of Vol (alleen de livescope). */
/** De weergave wisselen (controller: Share, of het controllermenu): in de bellyboat hoog → zelf → scope, lopend van achter ⇄ door je ogen (Bob 5-12). */
function wisselWeergave() { if (spel.modus === "vrij") { zetOgen(cam.fp ? "achter" : "ogen"); return; } if (spel.modus !== "belly") return; const r = ["hoog", "zelf", "vol"]; zetWeergave(r[(r.indexOf(belly.weergave) + 1) % 3]); }
function zetWeergave(w) { belly.weergave = w; for (const k of document.querySelectorAll("#weergave button")) k.classList.toggle("aan", k.dataset.w === w); hud.scope.hidden = false; eigenHoofd(w === "zelf" || bodycam.aan); cam.zYaw = 0; cam.zPitch = -0.32; plaatsScope(); scopeVol(); }
function plaatsScope() { const sc = hud.scope, W_ = innerWidth, H_ = innerHeight, staand = H_ > W_, w = belly.weergave; let b, h, l = 8, tp = 52;
  if (w === "vol") { b = W_; h = H_; l = 0; tp = 0; }
  else if (staand) { b = (w === "zelf" ? 0.96 : 0.62) * W_; h = (b * 9) / 16; l = 6; tp = 52; }
  else { b = Math.min((w === "zelf" ? 0.5 : 0.3) * W_, (w === "zelf" ? 0.62 : 0.42) * H_ * 16 / 9); h = (b * 9) / 16; }
  sc.style.left = `${l}px`; sc.style.top = `${tp}px`; sc.style.width = `${b}px`; sc.style.height = `${h}px`; sc.classList.toggle("vol", w === "vol");
  // het canvas zelf in de juiste verhouding (scherp, ook als het klein is)
  const k = Math.min(devicePixelRatio, 2), cw = Math.max(480, Math.round(b * k)), ch = Math.max(270, Math.round(h * k)); if (sc.width !== cw || sc.height !== ch) { sc.width = cw; sc.height = ch; } }
addEventListener("resize", () => { if (spel.modus === "belly") plaatsScope(); });

// ---------- missie 3: de drone en het glas water ----------
const drone = new THREE.Group(); const rotors = []; { const zwart = new THREE.MeshStandardMaterial({ color: "#1c1e22", roughness: 0.5 }), grijs = new THREE.MeshStandardMaterial({ color: "#c9ccd0", roughness: 0.4 });
  const romp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.3), grijs); drone.add(romp); const cam_ = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), zwart); cam_.position.set(0, -0.03, 0.16); drone.add(cam_);
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.26), zwart); a.position.set(x * 0.13, 0, z * 0.13); a.rotation.y = Math.atan2(x, z); drone.add(a);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.006, 14), new THREE.MeshStandardMaterial({ color: "#2a2d33", transparent: true, opacity: 0.45 })); r.position.set(x * 0.22, 0.035, z * 0.22); drone.add(r); rotors.push(r); }
  drone.traverse((o) => { if (o.isMesh) o.castShadow = true; }); drone.visible = false; scene.add(drone); }
// de echte drone: een DJI Mini (model van Sketchfab, CC BY, zie README); 25 cm breed, neus naar voren; de oude doos-drone weg
{ const g = (await laadGlb("drone/drone.glb")).scene;   // maat en midden staan in het bestand zelf (17,5 × 5,3 × 18,5 cm, midden in de oorsprong; issue #16, lokaal 1-12)
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material.metalness = 0.1; } });
  for (const o of [...drone.children]) if (!rotors.includes(o)) drone.remove(o); drone.add(g); for (const r of rotors) { r.scale.setScalar(0.62); r.position.multiplyScalar(0.55); r.position.y = 0.03; r.material.opacity = 0.07; } }
const glas = new THREE.Group(); { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.11, 12, 1, true), new THREE.MeshStandardMaterial({ color: "#dff1f6", transparent: true, opacity: 0.45, side: THREE.DoubleSide, roughness: 0.05 })); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.085, 12), new THREE.MeshStandardMaterial({ color: "#58b8e0", transparent: true, opacity: 0.8 })); w.position.y = -0.008; glas.add(g, w); glas.visible = false; scene.add(glas); }
const dr = { pos: V(0, 0, 0), yaw: 0, v: V(0, 0, 0), glas: "hangt", gp: V(0, 0, 0), gv: 0, accu: 100, snurk: 0, over: 3 };
// Paul en Bob vliegen samen, stomdronken, vanaf het gras. Eén van de twee heeft de afstandsbediening; de ander drinkt.
// Ze wankelen, nemen een slok, en soms valt er een om: dan gaat de drone alle kanten op en pakt de ander de bediening.
// Dave ligt boven in de toren zijn roes uit te slapen; Wim zit nuchter aan de picknicktafel met zijn Fristi.
const piloot = { lijst: [], t: 0 };
const ab = new THREE.Group(); { const zw = new THREE.MeshStandardMaterial({ color: "#2a2c30", roughness: 0.5 }); const k = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.09), zw); ab.add(k);
  for (const x of [-0.05, 0.05]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.025, 6), zw); st.position.set(x, 0.025, 0); ab.add(st); }
  const tel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.008, 0.075), new THREE.MeshStandardMaterial({ color: "#10141a", emissive: "#3a6aa0", emissiveIntensity: 0.6 })); tel.position.set(0, 0.06, -0.03); tel.rotation.x = -0.9; ab.add(tel); ab.visible = false; scene.add(ab); }
const blikMat = new THREE.MeshStandardMaterial({ color: "#16803a", roughness: 0.3, metalness: 0.55 });
const maakBlik = () => { const b = spul.vorm("blik"); b.userData.pad = "drank/blik.glb";   /* voor de greep (assets/grepen.json) */   /* maat in het bestand (lokaal 1-12) */ b.traverse((o) => { if (o.isMesh) o.material = blikMat; }); b.visible = false; scene.add(b); return b; };
function beginDrone() {
  // rollen: Paul en Bob vliegen, Dave slaapt, Wim aan tafel
  cocks = C.dave; rest = [C.wim]; plekken[1](C.wim); for (const w of Object.values(C)) w.g.visible = true;
  const basis = W.tuin.clone(); piloot.lijst = [C.paul, C.bob].map((w, i) => { const p = basis.clone().addScaledVector(t, i ? 0.9 : -0.9).addScaledVector(u, -1.5); p.y = W.hoogte(p.x, p.z);
    w.g.position.copy(p); w.g.rotation.set(0, huis.yaw + Math.PI + (i ? 0.25 : -0.25), 0); w.m.zet("staan", 1, null); return { w, basis: p.clone(), fase: Math.random() * 6, val: 0, drink: 3 + Math.random() * 6, slok: 0, blik: w.blik ??= maakBlik(), wandel: V(0, 0, 0) }; });
  piloot.heeft = piloot.lijst[Math.random() < 0.5 ? 0 : 1]; piloot.valT = tussen(18, 35); piloot.hikT = tussen(4, 9); ab.visible = true;
  dr.pos.copy(W.tuin).setY(W.hoogte(W.tuin.x, W.tuin.z) + 1.3); dr.yaw = huis.yaw + Math.PI; dr.v.set(0, 0, 0); Object.assign(dr, { glas: "hangt", accu: 110, over: 3, schok: 0 }); cam.pitch = 0.18; legCocks(false);
  hud.missie.textContent = "" /* geen uitlegtekst (Bob, 29-11) */; }
/** Botst een bol (in de wereld) tegen het huis, de grond of een ander huis? */
function droneBotst(p, r = 0.28) { if (p.y < Math.max(0, W.hoogte(p.x, p.z)) + r) return true; const l = huis.naarBinnen(p); for (const [x0, y0, z0, x1, y1, z1] of W.dozen) if (l.x > x0 - r && l.x < x1 + r && l.y > y0 - r && l.y < y1 + r && l.z > z0 - r && l.z < z1 + r) return true;
  if (Math.abs(l.x) > huis.BX / 2 + 1 || Math.abs(l.z) > huis.BZ / 2 + 1) { if (p.y < 9 && W.inHuis(p.x, p.z, r)) return true; } return false; }
function stapPiloten(dt) {
  piloot.t += dt; const uit = { wiebel: { x: 0, y: 0, h: 0 }, dood: false };
  for (const p of piloot.lijst) { const m = p.w.m, heeft = p === piloot.heeft;
    if (p.val > 0) { // ligt in het gras, en krabbelt dan op
      p.val -= dt; if (p.val < 2.6 && m.huidig !== "LayToIdle") m.zet("opstaan", 1, 0); if (p.val <= 0) m.zet("staan");
      m.mixer.update(dt); p.blik.visible = !heeft; if (!heeft) { p.blik.position.copy(p.w.g.position).addScaledVector(t, 0.4).setY(p.w.g.position.y + 0.04); p.blik.rotation.set(0, 0, Math.PI / 2); } if (heeft) uit.dood = true; continue; }
    // wankelen: om de voeten heen, en af en toe een stapje opzij
    p.fase += dt; const zw = Math.sin(p.fase * 0.9) * 0.07 + Math.sin(p.fase * 2.3 + 1) * 0.03, vw = Math.sin(p.fase * 0.7 + 2) * 0.05;
    p.wandel.lerp(V(Math.sin(p.fase * 0.31) * 0.5, 0, Math.cos(p.fase * 0.23) * 0.35), dt * 0.5); p.w.g.position.copy(p.basis).addScaledVector(t, p.wandel.x).addScaledVector(u, p.wandel.z);
    p.w.g.rotation.x = vw; p.w.g.rotation.z = zw; m.zet("staan", 0.7); m.mixer.update(dt);
    const g = p.w.g, fv = voor(g.rotation.y), borst = m.plek("DEF-spine003").clone(), links = V(fv.z, 0, -fv.x);
    // een slok: de ander vaak, de piloot soms (dan één hand van de bediening!)
    if ((p.drink -= dt) <= 0 && p.slok <= 0) { p.slok = 2.4; p.drink = heeft ? tussen(14, 24) : tussen(5, 10); }
    const drinkt = p.slok > 0; if (drinkt) p.slok -= dt; const op = drinkt ? Math.sin(Math.min(1, (2.4 - p.slok) / 2.4) * Math.PI) : 0;
    if (heeft) { const voorBorst = borst.clone().addScaledVector(fv, 0.32).add(V(0, -0.12, 0)); ab.position.copy(voorBorst); ab.rotation.set(0.5, g.rotation.y, 0, "YXZ");
      m.arm("L", voorBorst.clone().addScaledVector(links, 0.08), V(0, -1, 0)); if (!drinkt) m.arm("R", voorBorst.clone().addScaledVector(links, -0.08), V(0, -1, 0));
      uit.wiebel.x = zw * 3.5; uit.wiebel.y = vw * 3; uit.wiebel.h = Math.sin(p.fase * 1.7) * 0.5; if (drinkt) { uit.wiebel.x += Math.sin(piloot.t * 3) * 0.6; uit.wiebel.h -= 0.5; } }
    // de lippen (m.lippen(), op het gezicht gemeten) alleen tijdens een slok; de hand gaat naar 1 cm vóór en 5,5 cm onder de lippen (eerst een vaste 12 cm vóór en 5 cm onder het hoofdbot)
    const lip = drinkt ? m.lippen?.() ?? m.plek("DEF-head").addScaledVector(fv, 0.11).add(V(0, 0.005, 0)) : null, mond = lip?.clone().addScaledVector(fv, 0.01).add(V(0, -0.055, 0));
    const hand = drinkt ? borst.clone().lerp(mond, op).addScaledVector(fv, 0.05 * (1 - op)) : borst.clone().addScaledVector(links, -0.28).add(V(0, -0.35, 0)).addScaledVector(fv, 0.08);
    if (!heeft || drinkt) { p.blik.visible = true; m.arm("R", hand, V(0, -1, 0));
      // het blikje in de hand met de greep uit de greepbank (src/leven.js inHand, dave-drinken/opruimen 2-12); aan de mond de opening op de lippen (m.lippen(), op het gezicht gemeten).
      // Eerst hing het blikje 6 cm onder de pols, met een eigen som voor de bovenkant
      W.leven.inHand(m, p.blik, { yaw: g.rotation.y, kantel: drinkt ? op * 1.9 : 0, lip, aan: op * 1.6 }); } else p.blik.visible = false; }
  // af en toe valt er een om; heeft hij de bediening, dan pakt de ander hem op zodra hij kan
  if ((piloot.valT -= dt) <= 0) { piloot.valT = tussen(22, 45); const p = piloot.lijst[Math.random() < 0.6 ? piloot.lijst.indexOf(piloot.heeft) : 1 - piloot.lijst.indexOf(piloot.heeft)];
    if (p.val <= 0) { p.val = 6; p.w.m.zet("liggen", 1, 0); geluid.ruis({ duur: 0.4, freq: 300, gain: 0.4 }); meld(`${p.w === C.paul ? "Paul" : "Bob"} gaat onderuit!`, 2.5);
      if (p === piloot.heeft) setTimeout(() => { const ander = piloot.lijst.find((q) => q !== p); if (ander.val <= 0 && spel.modus === "drone") { piloot.heeft = ander; meld(`${ander.w === C.paul ? "Paul" : "Bob"} pakt de bediening`, 2); } }, 1500); } }
  if (piloot.heeft.val > 0) { ab.position.copy(piloot.heeft.w.g.position).addScaledVector(u, 0.5).setY(piloot.heeft.w.g.position.y + 0.03); ab.rotation.set(0, 0.5, 0); }
  if ((piloot.hikT -= dt) <= 0) { piloot.hikT = tussen(5, 11); geluid.toon({ freq: 320, freq2: 520, duur: 0.12, type: "triangle", gain: 0.05 }); }
  if (piloot.nuchter) { uit.wiebel = { x: 0, y: 0, h: 0 }; uit.dood = false; } // alleen voor de test
  return uit;
}
function stapDrone(dt) {
  const s0 = stuur(), pl = stapPiloten(dt), s = { x: pl.dood ? 0 : s0.x + pl.wiebel.x, y: pl.dood ? 0 : s0.y + pl.wiebel.y }; dr.yaw = cam.yaw + Math.PI; const f = voor(dr.yaw), rechts = V(-f.z, 0, f.x);
  if (pl.dood) dr.v.add(V(Math.sin(spel.t * 7) * 3, -1.2, Math.cos(spel.t * 5) * 3).multiplyScalar(dt)); // de bediening ligt in het gras: de drone zwalkt en zakt
  const doel = f.clone().multiplyScalar(s.y * 3.6).addScaledVector(rechts, s.x * 2.6); doel.y = pl.dood ? -0.6 : (invoer.op ? 2.2 : 0) - (invoer.neer ? 2.2 : 0) + pl.wiebel.h; dr.v.lerp(doel, Math.min(1, dt * (pl.dood ? 0.6 : 3.5)));
  for (const as of ["x", "y", "z"]) { const p = dr.pos.clone(); p[as] += dr.v[as] * dt; if (droneBotst(p)) dr.v[as] *= -0.25; else dr.pos.copy(p); }
  dr.accu -= dt; drone.visible = true; drone.position.copy(dr.pos); drone.rotation.set(dr.v.dot(f) * 0.07, dr.yaw, -dr.v.dot(rechts) * 0.08, "YXZ"); for (const r of rotors) r.rotation.y += dt * 60;
  cocks.m.mixer.update(cocks.wakker ? dt : 0);
  if (!cocks.wakker && (dr.snurk -= dt) <= 0) { dr.snurk = 3.2; if (dr.pos.distanceTo(huis.bed) < 14) geluid.snurk(); }
  glas.visible = dr.glas !== "weg";
  if (dr.glas === "hangt") { glas.position.copy(dr.pos).add(V(0, -0.16, 0)); glas.rotation.set(0, 0, 0); if (invoer.Atik) { dr.glas = "valt"; dr.gp.copy(glas.position); dr.gv = 0; dr.over--; } }
  else if (dr.glas === "valt") { dr.gv -= 9.8 * dt; dr.gp.y += dr.gv * dt; glas.position.copy(dr.gp); glas.rotation.x += dt * 5;
    const l = huis.naarBinnen(dr.gp), binnen = Math.abs(l.x) < huis.BX / 2 && Math.abs(l.z) < huis.BZ / 2 && dr.gp.y > huis.vloerY - 0.2, grond = binnen ? huis.vloerY + 0.15 : Math.max(0, W.hoogte(dr.gp.x, dr.gp.z)) + 0.05, opBed = binnen && afstandXZ(dr.gp, huis.bed) < 1.05;
    if (dr.gp.y <= (opBed ? huis.bed.y + 0.25 : grond)) { dr.glas = "weg"; spetter(dr.gp.clone(), opBed ? 40 : 14, opBed ? 0.9 : 0.5); geluid.plons(opBed ? 0.8 : 0.3); geluid.toon({ freq: 3200, freq2: 900, duur: 0.18, type: "triangle", gain: 0.05 });
      if (opBed) { legCocks(true); geluid.toon({ freq: 300, freq2: 520, duur: 0.5, type: "sawtooth", gain: 0.07, start: 0.2 }); einde(true, "Raak! Cocks zit rechtop in bed, drijfnat."); }
      else if (dr.over > 0) { meld(`Mis! Nog ${dr.over} ${dr.over === 1 ? "glas" : "glazen"}.`); setTimeout(() => { if (spel.modus === "drone" && !spel.klaar) dr.glas = "hangt"; }, 1500); } else einde(false, "Alle glazen zijn op. Cocks slaapt rustig verder."); } }
  knoppen({ A: dr.glas === "hangt" ? "Laat los" : null, hoogte: true }); hud.tel.textContent = `accu ${Math.max(0, Math.ceil(dr.accu))} s · glazen ${dr.over + (dr.glas === "hangt" ? 1 : 0)}`;
  if (dr.accu <= 0) einde(false, "De accu is leeg; de drone ligt in de tuin.");
  // de camera vlak achter de drone, zodat je door het raam kunt mikken
  const cp = dr.pos.clone().addScaledVector(f, -1.25 * Math.cos(cam.pitch)).add(V(0, 0.28 + Math.sin(cam.pitch) * 1.1, 0)); camera.position.lerp(cp, Math.min(1, dt * 12)); camera.lookAt(dr.pos.clone().addScaledVector(f, 2).add(V(0, -0.3 - cam.pitch * 1.2, 0)));
  zon.target.position.copy(dr.pos); zon.position.copy(dr.pos).add(V(40, 70, 25));
}

// ---------- missie 4: beverratten scheppen vanaf de steiger ----------
function maakRat() { const g = new THREE.Group(), bruin = new THREE.MeshStandardMaterial({ color: "#5b4230", roughness: 0.95 });
  const lijf = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), bruin); lijf.scale.set(0.85, 0.7, 1.6); lijf.position.y = 0.02; const kop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bruin); kop.scale.z = 1.25; kop.position.set(0, 0.08, 0.36);
  const neus = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), new THREE.MeshStandardMaterial({ color: "#1a1412" })); neus.position.set(0, 0.07, 0.5); const tand = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.04, 0.01), new THREE.MeshStandardMaterial({ color: "#f08a1c" })); tand.position.set(0, 0.02, 0.48);
  const staart = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.008, 0.5, 6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#3a2a22" })); staart.position.set(0, 0, -0.55); g.add(lijf, kop, neus, tand, staart);
  for (const k of [-1, 1]) { const oor = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), bruin); oor.position.set(k * 0.08, 0.16, 0.3); g.add(oor); const snor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.003, 0.003), new THREE.MeshStandardMaterial({ color: "#ddd" })); snor.position.set(k * 0.1, 0.06, 0.47); g.add(snor); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(g); return g; }
const net = new THREE.Group(); { const steel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 2.4, 6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#2a2d30", metalness: 0.6, roughness: 0.4 })); steel.position.z = 1.2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.014, 6, 18).rotateX(Math.PI / 2), steel.material); ring.position.z = 2.7; const zak = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.45, 12, 1, true), new THREE.MeshStandardMaterial({ color: "#3d5a3a", transparent: true, opacity: 0.7, side: THREE.DoubleSide })); zak.rotation.x = Math.PI; zak.position.set(0, -0.23, 2.7); net.add(steel, ring, zak); net.visible = false; scene.add(net); }
const kooi = new THREE.Group(); { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.45, 0.55), new THREE.MeshStandardMaterial({ color: "#8a8f94", wireframe: true })); m.position.y = 0.23; kooi.add(m); kooi.visible = false; scene.add(kooi); }
const rat = { lijst: [], n: 0, tijd: 0, zwaai: 0, gevangen: [] };
function nieuweRat(r = {}) { const kant_ = Math.random() < 0.5 ? 1 : -1; Object.assign(r, { langs: -kant_ * tussen(22, 40), uit: tussen(0.6, 6), v: kant_ * tussen(0.7, 1.5), duik: 0, f: Math.random() * 6 }); r.m ??= maakRat(); r.m.visible = true; return r; }
function beginRat() { for (const r of rat.lijst) r.m.visible = false; for (const g of rat.gevangen) scene.remove(g); rat.gevangen = []; rat.lijst = [0, 1, 2, 3, 4].map((i) => nieuweRat(rat.lijst[i] ?? {})); Object.assign(rat, { n: 0, tijd: 120, zwaai: 0 });
  loop.pos.copy(W.steiger.midden); loop.yaw = huis.yaw; cam.yaw = huis.yaw + Math.PI; cam.afstand = 5.5; cam.pitch = 0.4; kooi.visible = true; kooi.position.copy(W.steiger.begin).addScaledVector(u, 1.2).setY(W.steiger.dek); kooi.rotation.y = huis.yaw;
  hud.missie.textContent = "" /* geen uitlegtekst (Bob, 29-11) */; }
function stapRat(dt) {
  stapLopen(dt, 3); peppie.m.zet(loop.v > 0.3 ? "lopen" : "staan"); peppie.m.mixer.update(dt); rat.tijd -= dt; rat.zwaai = Math.max(0, rat.zwaai - dt * 2.4);
  const f = voor(loop.yaw), hand = peppie.m.plek("DEF-handR"), zw = Math.sin(rat.zwaai * Math.PI); net.visible = true; net.position.copy(hand); net.rotation.set(0.25 + zw * 0.55, loop.yaw, 0, "YXZ");
  peppie.m.arm("R", peppie.m.plek("DEF-spine002").clone().addScaledVector(f, 0.4).add(V(0, -0.1 - zw * 0.2, 0)), V(0, -1, 0));
  const opSteiger = W.opSteiger(loop.pos.x, loop.pos.z) !== null, netPunt = loop.pos.clone().addScaledVector(f, 2.5).setY(0);
  for (const r of rat.lijst) { r.langs += r.v * dt; r.f += dt; const p = W.steiger.begin.clone().addScaledVector(u, 1.5 + r.uit).addScaledVector(t, r.langs);
    const dichtbij = afstandXZ(p, loop.pos); if (dichtbij < 6.5 && loop.v > 2.4 && r.duik <= 0) { r.duik = 3; spetter(p.clone().setY(0.05), 8, 0.4); geluid.plons(0.25); } r.duik -= dt;
    r.m.position.set(p.x, (r.duik > 0 ? -0.6 : -0.07) + Math.sin(r.f * 3) * 0.012, p.z); r.m.rotation.y = huis.yaw + (r.v > 0 ? Math.PI / 2 : -Math.PI / 2) * (t.x * Math.cos(huis.yaw) - t.z * Math.sin(huis.yaw) > 0 ? 1 : -1);
    if (r.duik <= 0 && Math.random() < dt * 3) fx.deeltje(p.clone().setY(0.03).addScaledVector(t, -Math.sign(r.v) * 0.5), { leven: 0.9, kleur: "#e6f2f4", r0: 0.05, r1: 0.35, v: V(0, 0.05, 0), a: 0.5 });
    if (Math.abs(r.langs) > 44) nieuweRat(r);
    if (rat.zwaai > 0.45 && rat.zwaai < 0.6 && r.duik <= 0 && opSteiger && afstandXZ(p, netPunt) < 1.15 && !spel.klaar) {
      rat.n++; geluid.goed(); spetter(p.clone().setY(0.05), 20, 0.8); const g = maakRat(); g.scale.setScalar(0.75); g.position.copy(kooi.position).add(V(tussen(-0.2, 0.2), 0.12 + rat.gevangen.length * 0.02, tussen(-0.12, 0.12))); g.rotation.y = Math.random() * 6; rat.gevangen.push(g); nieuweRat(r);
      meld(kies(["Hebbes!", "Die zit!", "Mooi geschept!"]), 1.5); if (rat.n >= 5) einde(true, `Vijf beverratten in de kooi, met nog ${Math.ceil(rat.tijd)} seconden over.`); } }
  if (invoer.Atik && rat.zwaai <= 0) { rat.zwaai = 1; geluid.ruis({ duur: 0.25, freq: 2500, gain: 0.12 }); setTimeout(() => { if (spel.modus === "rat") { geluid.plons(0.3); spetter(netPunt, 8, 0.5); } }, 200); }
  knoppen({ A: "Schep" }); hud.tel.textContent = `${rat.n} / 5 · ${Math.max(0, Math.ceil(rat.tijd))} s`;
  if (rat.tijd <= 0) einde(false, `De tijd is om: ${rat.n} van de 5.`);
  volg(loop.pos.clone().add(V(0, 1.3, 0)));
}
// Een kip in het water (S8, lokaal 1-12): hij drijft, en een grote meerval (src/vissen.js) of een beverrat kan hem pakken (src/kippen.js).
// De beverrat komt uit de oever; tijdens de missie zelf doet hij niet mee. Sinds lokaal 2-12 het echte model (assets/dieren/beverrat.glb, src/beverrat.js),
// pas geladen als er voor het eerst een kip in het water ligt; de missie houdt zijn eigen maakRat.
{ const br = (await import("./beverrat.js")).maakBeverrat({ scene, telefoon }); W.beverrat = br;
  kippen.water = { nat: (x, z) => W.inWater(x, z) && W.opSteiger(x, z) === null, oever: (x, z) => W.oever(x, z), stroom: dom.wereld(1, 0, 0).sub(dom.wereld(0, 0, 0)).setY(0).normalize(), gedrag: W.gedrag,
    meerval: (p, gezien) => vb.kipJager(p, gezien, W.gedrag?.["vis/meerval.glb"]?.kip), hap: (v, p, klaar) => vb.hap(v, p, klaar),
    rat: () => (spel.modus === "rat" ? null : br.rat()), ratLaad: () => br.laad(), ratKlaar: br.klaar, ratStap: br.stap, spetter: (p, n) => spetter(V(p.x, 0.03, p.z), n, 0.45) }; }


// ---------- de sandbox: vrij rondlopen en zelf kiezen wat je doet ----------
// Loop over het terrein; waar iets te doen is verschijnt een knop: bij je bellyboat instappen, op een steiger de hengel
// uitgooien. In de boot kun je bij de kant weer uitstappen (de boot blijft liggen waar je hem achterlaat).
function beginVrij() { spel.vrij = true; if (!spel.opties?.hier && !spel.uitgestapt) { loop.pos.copy(W.tuin); loop.yaw = huis.yaw; } spel.uitgestapt = false; cam.yaw = huis.yaw + Math.PI; cam.afstand = 5; cam.pitch = 0.32; kiesSpeler(spelerNaam);
  hud.missie.textContent = ""; hud.tel.textContent = ""; /* geen uitlegtekst (Bob, 28-11) */ }
const eigenBoot = () => aangemeerd.find((a) => a.soort === spelerNaam);
/** Proosten met een maat: hij heft zijn fles, en jij ook (je eigen fles komt even in je hand). */
function proostMet(maat) { W.leven.proost(maat); const p = peppie;
  p.eigen ??= (() => { const d = (p.m.naam === "wim" ? W.drankModel.blik : W.drankModel.fles).clone(true); d.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(d); return d; })();
  p.eigen.visible = true; p.geenTik = true; p.proostMaat = maat; p.proostT = 4.2; loop.yaw = Math.atan2(maat.g.position.x - loop.pos.x, maat.g.position.z - loop.pos.z); loop.wankel = 4.2; W.leven.proost(p); }
/** Een maat die meegaat: hij loopt een paar meter achter je aan (rent als jij rent), zit naast je in de auto en wacht aan de kant
 *  als je gaat varen of zitten. */
function volgMaat(w, dt) {
  const meeInAuto = spel.modus === "rij"; w.g.visible = !meeInAuto; if (meeInAuto) { w.g.position.copy(peppie.g.position); return; }
  if (spel.modus !== "vrij") { if (w.m.huidig !== CLIP_STAAN) w.m.zet("staan"); return; }   // varen, zitten, vissen: hij wacht en kijkt
  const p = w.g.position, doel = loop.pos.clone().addScaledVector(voor(loop.yaw), -1.6), d = afstandXZ(doel, p);
  if (d > 25) { p.copy(doel); return; }   // te ver achter: hij is er al
  const mag = (x, z) => (W.opSteiger(x, z) !== null || W.oever(x, z) < 0.4) && !W.inHuis(x, z) && !W.botst(x, z, p, w);   /* ook niet door meubels, auto's of mensen (Bob 30-11) */
  if (d > 0.6) { const v = d > 4 || loop.v > 4.5 ? 5 : d > 1.5 ? 3.2 : 1.4, nx = p.x + ((doel.x - p.x) / d) * Math.min(d, v * dt), nz = p.z + ((doel.z - p.z) / d) * Math.min(d, v * dt);
    if (mag(nx, nz)) W.stapNaar(p, nx, nz); w.plekYaw = Math.atan2(doel.x - p.x, doel.z - p.z); w.g.rotation.y = w.plekYaw; w.m.zet(v > 4 ? "sprinten" : v > 2 ? "rennen" : "lopen"); }
  else { if (w.m.huidig !== CLIP_STAAN) w.m.zet("staan"); w.plekYaw = Math.atan2(loop.pos.x - p.x, loop.pos.z - p.z); }
  p.y = W.vloerLoper(p.x, p.z, Math.max(p.y, W.vloer(p.x, p.z)), w.m.huidig === CLIP_STAAN ? 0.13 : 0.3, w.g.rotation.y); }   // met de randen: zie W.vloerLoper (lokaal 1-12)
const CLIP_STAAN = "Idle_Loop";
/** Door de ezel getrapt (Bob 1-12, src/weide.js): je vliegt achterover over de kop, ligt even op je rug en krabbelt dan weer op. */
function stapTrap(dt) {
  const T = loop.trap, VLUCHT = 0.85, LIG = 1.4, OP = 2.1; T.t += dt; loop.v = 0; const g = peppie.g;
  if (T.t < VLUCHT) { const f = T.t / VLUCHT;
    if (!T.weg) { T.weg = true; loop.yaw = Math.atan2(-T.r.x, -T.r.z); peppie.m.zet("klap", 1.3, 0); geluid.speel("oef", { gain: 0.9, rate: 0.85 }); }
    const nx = loop.pos.x + T.r.x * 3.6 * dt, nz = loop.pos.z + T.r.z * 3.6 * dt; if (W.oever(nx, nz) < 0.4 && !W.inHuis(nx, nz) && !W.botst?.(nx, nz, loop.pos)) { loop.pos.x = nx; loop.pos.z = nz; }
    const grond = W.vloer(loop.pos.x, loop.pos.z), p = -f * Math.PI * 1.55;   // ruim één keer achterover, op je rug neer
    g.rotation.order = "YXZ"; g.rotation.set(p, loop.yaw, 0); g.position.set(loop.pos.x, grond + Math.sin(f * Math.PI) * 1.2 + 0.85 * (1 - Math.cos(p)) * (1 - f), loop.pos.z); loop.pos.y = grond; return; }
  if (!T.lig) { T.lig = true; g.rotation.set(0, loop.yaw, 0); g.rotation.order = "XYZ"; peppie.m.zet("liggen", 1, "eind"); geluid.speel("boef", { gain: 0.6, rate: 0.55 }); }
  g.position.copy(loop.pos); g.rotation.set(0, loop.yaw, 0);
  if (T.t > VLUCHT + LIG && !T.op) { T.op = true; peppie.m.zet("opstaan", 1, 0); }
  if (T.t > VLUCHT + LIG + OP) { loop.trap = null; peppie.m.zet("staan"); } }
/** (Bob 5-12) Sta je in een meubel met hoogte (het bed in de toren: Bob stond dwars door het bed bovenop de slaper), dan naar de dichtste vrije plek
 *  op dezelfde vloer ernaast. */
function uitMeubel() { if (!W.inMeubel?.(loop.pos.x, loop.pos.z, loop.pos.y, 0.2)) return; const y = loop.pos.y;
  for (let r = 0.2; r < 2.5; r += 0.1) for (let a = 0; a < 6.28; a += 0.26) { const x = loop.pos.x + Math.sin(a) * r, z = loop.pos.z + Math.cos(a) * r;
    if (!W.inMeubel(x, z, y, 0.27) && !W.inHuis(x, z, 0.25) && Math.abs(W.vloer(x, z, y + 0.1) - y) < 0.2 && !W.botst?.(x, z, null)) { loop.pos.x = x; loop.pos.z = z; peppie.g.position.copy(loop.pos); return; } } }
function stapVrij(dt) {
  uitMeubel();   // (Bob 5-12) nooit in een bed of kast staan
  if (W.zwem?.inBad(loop.pos, 0.05) && !W.zwem.opTrap?.(loop.pos) /* op de trap loop je gewoon (Bob 3-12) */) { W.spullen?.zwembad?.inHand && W.spullen.zwembad.laatLos(loop.pos); /* (Bob 4-12) val je met een vis in het bad, dan zwemt hij weg */ W.zwem.val(peppie, loop.pos.clone()); start("zwem"); return; }   // ergens in het bad terechtgekomen: dan zwem je (Bob 1-12: alles zat vast)
  if (strepen() && W.kabel?.kwijt) W.kabel.stap(dt, loop.pos);   // Wim zoekt zijn kabeltje: loopt hij erover, dan pakt hij het op
  // vechten: slaan en schoppen; na een klap wankel je even
  if (invoer.slaTik) W.vecht.sla(); if (invoer.schopTik) W.vecht.schop();
  const ren = invoer.ren || invoer.padRen || invoer.toets.ShiftLeft || invoer.toets.ShiftRight;
  if (loop.trap) { stapTrap(dt); peppie.m.mixer.update(dt); knoppen({}); volg(loop.pos.clone().add(V(0, 1.4, 0))); return; }   // door de ezel getrapt: ondersteboven, liggen, opkrabbelen (Bob 1-12)
  if (W.cobra?.stapSpeler(dt)) { knoppen({}); volg(loop.pos.clone().add(V(0, 1.4, 0))); return; }   // (Bob 7-12) een cobra aansteken, gooien en bukken met je handen voor je oren (src/cobra.js)
  if (W.meter?.stapSpeler(dt, Math.hypot(stuur().x, stuur().y) > 0.3)) { knoppen({}); volg(loop.pos.clone().add(V(0, 1.4, 0))); return; }   // (Bob 16-12) de meter van Wim: stilstaan (src/meter.js)
  const kar = karakter(spelerNaam) ?? {}, visser = !!kar.visser;   // (Bob 5-12) Jan en Nicole vissen niet: geen hengels, boten, stoelen met hengel of steigertalk
  // Nicole ruimt een hoopje op: hurken, oprapen, en weer verder (zoals de bewoner Nicole doet, src/bewoners.js)
  if (loop.tafel?.g) { const f = V(Math.sin(loop.yaw), 0, Math.cos(loop.yaw)), g = loop.tafel.g; g.position.copy(loop.pos).addScaledVector(f, 0.55); g.position.y = loop.pos.y + 0.32; g.rotation.set(0, loop.yaw, 0); }   // (Bob 5-12) het madentafeltje gedragen, voor je uit
  if (loop.ruim) { loop.ruim.t -= dt; loop.v = 0; peppie.m.zet("hurken"); peppie.m.mixer.update(dt); peppie.g.position.copy(loop.pos); peppie.g.rotation.set(0, loop.yaw, 0); knoppen({});
    if (loop.ruim.t <= 0) { W.teckels?.ruimOp(loop.ruim.d); loop.ruim = null; peppie.m.zet("staan"); } volg(loop.pos.clone().add(V(0, 1.4, 0))); return; }
  if (loop.wankel > 0) { loop.wankel -= dt; loop.v = 0; peppie.g.position.copy(loop.pos); peppie.g.rotation.set(0, loop.yaw, 0); }
  else if (W.vecht.stapSpeler(dt)) { const v = W.vecht.vaart;   // een trap uit loop of ren: je loopt door, uitlopend tot stilstand (lokaal 30-11)
    if (v > 0) { const nx = loop.pos.x + Math.sin(loop.yaw) * v * dt, nz = loop.pos.z + Math.cos(loop.yaw) * v * dt; if ((W.opSteiger(nx, nz) !== null || W.oever(nx, nz) < 0.4) && !W.inHuis(nx, nz) && !W.botst?.(nx, nz, loop.pos)) { W.stapNaar(loop.pos, nx, nz); loop.pos.y = Math.max(loop.pos.y, -0.2); } }
    loop.v = 0; peppie.g.position.copy(loop.pos); peppie.g.rotation.set(0, loop.yaw, 0); }
  else { const draagt = !!W.fys.vast; stapLopen(dt, (draagt ? (ren ? 4.2 : 3.0) : ren ? 6 : 3.4) * (W.breuk?.tempo(peppie) ?? 1) /* mank na een stoelbreuk */);peppie.m.zet(loop.v > 4.5 && !draagt ? "sprinten" : loop.v > 2.5 ? "rennen" : loop.v > 0.3 ? "lopen" : "staan"); }   // wie iets draagt, sprint niet (lokaal 30-11)
  peppie.m.mixer.update(dt); hengel.g.visible = false; $("#vecht").hidden = false; $("#talk").hidden = !magTalk(spelerNaam);   /* (Bob 5-12) Jan en Nicole doen mee aan de steigertalk, zonder te vissen */
  if (W.vecht.soort === "sla" && !W.fys.vast) { balVuist(peppie.m, "L"); balVuist(peppie.m, "R"); }   // (Bob 5-12) slaan met gebalde vuisten (door je ogen zag je een open hand; src/vuist.js)
  if (cam.fp && !loop.trap) { const bezig = W.vecht.bezig;   // (Bob 5-12) door je ogen: stilstaand draait je lijf mee met waar je kijkt; slaan of schoppen: je kijkt mee naar wie je raakt
    if (bezig) cam.yaw += kortsteHoek(loop.yaw + Math.PI - cam.yaw) * Math.min(1, dt * 10); else if (loop.v < 0.05 && !(loop.wankel > 0)) loop.yaw += kortsteHoek(cam.yaw + Math.PI - loop.yaw) * Math.min(1, dt * 8);
    peppie.g.rotation.y = loop.yaw; }
  if (peppie.proostT > 0 && !peppie.eigen?.visible) { peppie.proostT = 0; peppie.proostMaat = null; }   // de proost is onderbroken (W.leven.ruimOp nam je fles weg): niet met een lege hand verder (lokaal 1-12)
  if (peppie.proostT > 0) { peppie.proostT -= dt; W.leven.stap(peppie, dt, peppie.proostMaat?.g.position ?? null); if (peppie.proostT <= 0 && peppie.eigen) { if (!W.keukenDoen?.houdt(peppie.eigen)) peppie.eigen.visible = false; peppie.proostMaat = null; } }   /* (Bob 5-12) een biertje of mok uit de keuken houd je na de slok vast */
  W.keukenDoen?.stapSpeler(dt);
  // gooien met twee handen (lokaal 30-11): uithalen (het ding naar de borst), wegduwen en loslaten, en de armen strekken na
  if (loop.gooiT != null) { loop.gooiT += dt; const t = loop.gooiT;
    if (W.fys.vast) { W.fys.haal = Math.min(1, t / 0.3); if (t >= 0.38) { W.fys.laatLos(true, loop.yaw); W.fys.haal = 0; loop.gooiT = 0.38; } }
    else if (t > 0.38 + 0.4) loop.gooiT = null;
    else { const f = voor(loop.yaw), r = V(-Math.cos(loop.yaw), 0, Math.sin(loop.yaw)), u = Math.min(1, (t - 0.38) / 0.12), borst = peppie.m.plek("DEF-spine003").add(V(0, 0.08, 0));
      for (const k of ["L", "R"]) peppie.m.arm(k, borst.clone().addScaledVector(f, 0.3 + 0.32 * u).addScaledVector(r, k === "R" ? 0.2 : -0.2).add(V(0, 0.1 * u, 0)), V(0, -1, 0).addScaledVector(r, k === "R" ? 0.5 : -0.5)); } }
  if (W.fys.vast && !W.fys.vast.knuppel /* een stoelpoot houd je in één hand (src/stoelbreuk.js) */) { const d = W.fys.vast, r = V(-Math.cos(loop.yaw), 0, Math.sin(loop.yaw)), f = voor(loop.yaw), w = d.half.x + 0.015;   // je draagt iets: de handen om de zijkanten, net onder de bovenrand
    // hoe ver het vóór je hangt: zo ver als je buik en dijen op die hoogte naar voren steken (op de huid gemeten, ook de dij die bij een pas naar voren komt),
    // plus 1 cm. Snel verder weg als het lijf naar voren komt, langzaam terug; hooguit 26 cm, verder reiken de armen niet om de zijkanten. (lokaal 1-12; eerst
    // een vaste 20 cm. De waakhond zag het krat 8-9 cm in buik en dij, maar dat was grotendeels zijn eigen meetfout: de flesjes in het krat zijn één
    // InstancedMesh en hij legde die op de verkeerde plek; zie tools/waakhond/pagina.js opp)
    if (d.soort !== "reddingsboei") { const q = W.fys.draagPlek(peppie.g.position, loop.yaw), nodig = Math.min(0.26, peppie.m.voorkant(q.y - 0.02, q.y + d.half.y * 2 + 0.02, d.half.x + 0.03) + 0.01); W.fys.voor = Math.max(nodig, (W.fys.voor ?? nodig) - dt * 0.15); }
    const ruggen = ["DEF-spine001", "DEF-spine002"].map((n) => peppie.m.object.getObjectByName(n)); for (const b of ruggen) if (b) { b.rotateX(-0.08); b.updateMatrixWorld(true); }   // iets achterover leunen tegen het gewicht
    const c = (W.fys.draagPlek(peppie.g.position, loop.yaw, true) ?? d.g.position.clone()).add(V(0, d.half.y * 1.6, 0));   /* true: het midden van het ding (lokaal 1-12) */   // de plek van dit beeld, niet die van het vorige: anders lopen de handen bij het rennen achter en lijken de armen mee te zwaaien (lokaal 30-11)
    // de reddingsboei (src/badmeester.js): beide handen op de ring met de greep "dragen" uit de greepbank (R29), niet om een doos van 60 cm (de rechterhand zat 7 cm
    // van de ring; lokaal 2-12). Zoals de greepbank hem draagt: de ring vóór de dijen (op de huid gemeten, 6 cm vrij, ook de dij die bij een pas naar voren komt),
    // en zo hoog dat de handpalmen met licht gebogen armen bij de grepen komen (W.fys.voor en d.draagY, src/fysica.js draagPlek).
    const vwB = d.soort === "reddingsboei" && W.grepen?.voorwerpen?.["zwembad/reddingsboei.glb"], boei = !!vwB && (() => {
      const zet = () => { const q = W.fys.draagPlek(peppie.g.position, loop.yaw); d.g.position.copy(q); d.g.rotation.set(0, loop.yaw, 0); d.g.updateMatrixWorld(true); };
      const hoogte = () => { let dy = -Infinity; for (const g of vwB.grepen) { const k = g.hand, sch = peppie.m.plek("DEF-upper_arm" + k), el = peppie.m.plek("DEF-forearm" + k), arm = (sch.distanceTo(el) + el.distanceTo(peppie.m.plek("DEF-hand" + k)) + 0.06) * 0.95;
        const p = d.g.localToWorld(V().fromArray(g.palm.pos)), vlak = afstandXZ(p, sch); dy = Math.max(dy, sch.y - Math.sqrt(Math.max(0.01, arm * arm - vlak * vlak)) - p.y); }   /* de hand die het minst ver reikt, bepaalt de hoogte */
        if (dy > -Infinity) { d.draagY = (d.draagY ?? 0.9) + dy; zet(); } };
      zet(); for (let i = 0; i < 2; i++) { const y0 = d.g.localToWorld(d.lok.clone()).y, nodig = Math.max(0.1, peppie.m.voorkant(y0 - d.half.y - 0.02, y0 + d.half.y + 0.02, d.half.x + 0.03) + 0.06);
        W.fys.voor = i ? Math.max(nodig, W.fys.voor) : Math.max(nodig, (W.fys.voor ?? nodig) - dt * 0.15); zet(); hoogte(); }   /* snel verder weg als het lijf naar voren komt, langzaam terug */
      return W.houd(peppie.m, d.g, "zwembad/reddingsboei.glb", "dragen", { modus: "wereld", trek: false, volg: false }); })();
    if (!boei) { peppie.m.arm("L", c.clone().addScaledVector(r, -w).addScaledVector(f, -0.02), V(0, -1, 0).addScaledVector(r, -0.5).addScaledVector(f, -0.3)); peppie.m.arm("R", c.clone().addScaledVector(r, w).addScaledVector(f, -0.02), V(0, -1, 0).addScaledVector(r, 0.5).addScaledVector(f, -0.3));
      peppie.m.vuist("L"); peppie.m.vuist("R"); } }
  // wat is er in de buurt?
  // instappen (Bob 1-12): altijd in wat het dichtst bij is (je bellyboat, de groene boot, een auto); dat gaat voor oppakken, de schep en andere spullen.
  // Eerst won je bellyboat altijd (binnen 3,2 m), verloor de groene boot van elk ding in de buurt, en pakte je soms de schep op in plaats van in te stappen.
  const eb = eigenBoot(), af = (q) => afstandXZ(q, loop.pos), instap = W.fys.vast ? null : (() => { const k = [];
    if (eb && af(eb.b.position) < 3.2) k.push({ d: af(eb.b.position), soort: "belly", obj: eb.b, doe: () => start("belly", { boot: eb }) });
    if (visser && W.groen.bij(loop.pos)) k.push({ d: af(W.groen.boot.position), soort: "groen", obj: W.groen.boot, doe: () => start("groen") });
    if (visser && W.blauw?.bij(loop.pos)) k.push({ d: af(W.blauw.boot.position), soort: "blauw", obj: W.blauw.boot, doe: () => start("blauw") });
    if (kar.maait && W.maaier?.bij(loop.pos)) k.push({ d: af(W.maaier.g.position) - 0.6, soort: "maaier", obj: W.maaier.g, doe: () => start("maai") });   // (Bob 5-12) Jan op zijn zitmaaier
    const au = visser ? W.rij.autoBij(loop.pos) : null; if (au) k.push({ d: af(au.g.position) - 1.2 /* een auto is groot: tel vanaf zijn rand */, soort: "auto", obj: au.g, doe: () => start("rij", { auto: au }) });
    return k.sort((x, y) => x.d - y.d)[0] ?? null; })();
  const bijBoot = !!instap, opSteiger = W.opSteiger(loop.pos.x, loop.pos.z) !== null;
  const maat = bijBoot || !visser ? null : W.leven.dichtste(rest.filter((w) => !w.volgt && !W.talk?.doetMee(w) && !w.inDeLot), loop.pos), volger = rest.find((w) => w.volgt);   /* wie meeloopt telt niet als maat bij wie je staat */   // naast een van de anderen: proosten
  const sp = bijBoot || !visser ? { A: null, B: null } : W.spullen.acties(loop.pos, () => peppie.m.object.getObjectByName("DEF-handR"));   // Pauls spullen: schep, halibut, muziek
  // losse spullen: oppakken, neerzetten (A) en gooien (B)
  const inHand = W.fys.vast, ding = !inHand && !bijBoot && !sp.voeren ? W.fys.dichtste(loop.pos, loop.yaw) : null;
  const steunBeet = !visser || W.groen.beetBij(loop.pos) ? null : W.hengelsLos?.beetBij(loop.pos) ?? null, lijnBeet = visser ? W.groen.beetBij(loop.pos) ?? steunBeet : null;   /* (Bob 3-12) ook een hengel die je zelf in een Ragot-steun zette */
  const rand = !inHand && !bijBoot && !lijnBeet ? W.zwem?.bijRand(loop.pos) : null;   // bij het zwembad: bommetje, kopsprong of vissen loslaten; geen slaan en schoppen (Bob 30-11)
  // (Bob 5-12) Nicole: een hoopje van de Pleurisbeesten binnen 1,3 m opruimen
  const tafelBij = !loop.tafel && !inHand && !bijBoot && W.madentafel && W.tafelDragen && afstandXZ(W.madentafel.midden, loop.pos) < 1.0;   // (Bob 5-12) het madentafeltje oppakken
  const drol = kar.ruimt && !inHand && !bijBoot ? (() => { let best = null, bd = 1.3; for (const d of W.drollen ?? []) { const l = afstandXZ(d.position, loop.pos); if (l < bd) { bd = l; best = d; } } return best; })() : null;
  const kd = !bijBoot && !inHand && !loop.tafel ? W.keukenDoen?.acties(loop.pos, loop.yaw, { maat, proost: maat ? () => proostMet(maat) : null }) ?? null : null;   /* (Bob 5-12) de keuken: src/keukendoen.js */
  const pootA = W.breuk?.knop(peppie) /* een stoelpoot in je kont: eruit trekken (src/stoelbreuk.js) */, A_ = pootA ? pootA : kd ? kd.A : loop.tafel ? { tekst: "Neerzetten", doe: () => { const T = loop.tafel; if (!T.g) return; const f = V(Math.sin(loop.yaw), 0, Math.cos(loop.yaw)), q = loop.pos.clone().addScaledVector(f, 0.75);
        if (!W.tafelDragen.mag(q.x, q.z)) return; const g = T.g; T.g = null; W.tafelDragen.zet(g, q.x, q.z, loop.yaw).finally(() => { loop.tafel = null; }); } }   /* (Bob 5-12) het madentafeltje neerzetten */
    : lijnBeet ? { tekst: "Sla aan!", doe: () => { const d = steunBeet ? W.hengelsLos.dril(steunBeet) : W.groen.dril(lijnBeet); start("kant", { hier: true, dril: d }); } } : instap ? { tekst: "Instappen", doe: instap.doe }
    : tafelBij ? { tekst: "Pak op", doe: () => { const g = W.tafelDragen.pak(); if (g) loop.tafel = { g }; } }
    : drol ? { tekst: "Opruimen", doe: () => { loop.yaw = Math.atan2(drol.position.x - loop.pos.x, drol.position.z - loop.pos.z); loop.ruim = { d: drol, t: 2.2 }; } } : inHand ? { tekst: "Neerzetten", doe: () => W.fys.laatLos(false, loop.yaw) } : sp.A ?? (maat ? { tekst: "Proost", doe: () => proostMet(maat) } : ding ? { tekst: "Pak op", doe: () => W.fys.pak(ding) } : null);
  const stoel = visser && !inHand && !bijBoot && !sp.voeren && !sp.B ? W.zit.stoelBij(loop.pos) : null;
  const binnenNu = !!dom.binnen?.(loop.pos);   /* (Bob 5-12) binnen geen Vissen: in de slaapkamer verscheen de knop, en dan stond je met een hengel en de uitknop naast de slaper */
  const losH = visser && !inHand && !bijBoot && !sp.voeren && !sp.B && !stoel && !binnenNu ? W.hengelsLos?.bij(loop.pos) ?? null : null;   // een hengel op een steun of op de grond naast je
  const vraag = stoel || inHand || sp.B || losH ? null : maat && !maat.extern ? { tekst: "Ga je mee?", doe: () => { maat.volgt = true; maat.zit = false; maat.eigen = null; W.leven.proost(maat); } }   /* een maat meevragen */
    : volger && !opSteiger && afstandXZ(volger.g.position, loop.pos) < 2.5 ? { tekst: "Blijf hier", doe: () => { volger.volgt = false; volger.m.zet("staan"); volger.terug?.(); } } : null;
  const B_ = kd ? kd.B : vraag ?? (stoel ? { tekst: "Zitten", doe: () => start("zit", { stoel }) } : inHand ? (W.mat?.natActie?.(loop.pos, inHand) /* (Bob 4-12) met een emmer bij de open onthaakmat: hem natgooien (src/onthaakmat.js) */ ?? { tekst: "Gooien", doe: () => { loop.gooiT ??= 0; } })   /* wat je met twee handen draagt, gooi je met twee handen: zie stapVrij (lokaal 30-11; eerst een bovenhandse worp met één arm) */ : sp.B ?? (losH ? { tekst: "Vissen", doe: () => { W.hengelsLos.pak(losH); start("kant", { hier: true }); } }   /* (Bob 3-12) déze hengel pak je van zijn steun of van de grond */ : opSteiger && !binnenNu && !bijBoot && !sp.voeren && visser ? { tekst: "Vissen" } : null));
  // (Bob 4-12) met een vis in je handen aan de rand: geen bommetje of kopsprong (je sprong per ongeluk met de vis het water in), alleen loslaten (Pauls spullen: "Loslaten")
  const visInHand = !!W.spullen?.zwembad?.inHand;
  const A = rand && !visInHand ? { tekst: "Bommetje", doe: () => { W.zwem.spring("bommetje", peppie, loop.pos); start("zwem"); } } : A_;
  const B = rand && !visInHand ? { tekst: "Kopsprong", doe: () => { W.zwem.spring("kopsprong", peppie, loop.pos); start("zwem"); } } : B_;
  if (rand) $("#vecht").hidden = true;
  knoppen.instap = instap?.soort ?? null; knoppen({ A: lijnBeet ? "Sla aan!" : pootA ? pootA.tekst : instap ? "Instappen" : A?.tekst ?? null, B: B?.tekst ?? null,
    doel: lijnBeet || pootA || rand || inHand ? null : kd ? kd.doel ?? null : instap ? instap.obj : A && sp.A ? null : A ? (drol ?? maat?.g ?? ding?.g ?? null) : stoel ? stoel.g : losH ? losH.r.h.g : null });   /* een beet gaat voor alles; (Bob 3-12) de hengel die je pakt licht op */
  if (instap && !lijnBeet && !pootA && invoer.Atik) { instap.doe(); return; }
  hud.A.classList.toggle("rood", !!lijnBeet);
  if (A && invoer.Atik) { A.doe(); if (A.tekst === "Voeren") loop.wankel = 0.2; }   /* (lokaal 1-12, S11) geen bovenhandse worp meer: de onderhandse zwaai staat in src/voeren.js */
  if (B?.doe && invoer.Btik) B.doe();
  else if (B && invoer.Btik) { start("kant", { hier: true }); return; }
  // de camera draait langzaam mee achter je aan (tenzij je net zelf rondkeek)
  cam.sleep = Math.max(0, cam.sleep - dt * 0.5); if (cam.sleep <= 0 && loop.v > 0.3) { let d = kortsteHoek(loop.yaw + Math.PI - cam.yaw); cam.yaw += d * Math.min(1, dt * 1.2); }
  volg(loop.pos.clone().add(V(0, 1.4, 0)));
}
/** Uitstappen uit de bellyboat: naar de dichtstbijzijnde plek op de kant of een steiger; de boot blijft liggen. */
function uitstappen() { const b = belly, eb = eigenBoot(); if (eb) { const vrij = W.vrijeBootPlek(eb.b, b.pos.x, b.pos.z, b.yaw);   /* ligt daar al een boot, dan een vrije plek vlak ernaast (lokaal 1-12; eerst lag hij er soms 56-59 cm in) */ eb.b.position.set(vrij.x, 0.02, vrij.z); eb.b.rotation.y = b.yaw; eb.thuis.copy(eb.b.position); eb.yaw0 = b.yaw; eb.duw.set(0, 0, 0);   /* waar je uitstapt, blijft hij liggen (zijn nieuwe ligplaats voor het dobberen; lokaal 30-11) */ }
  let p = b.pos.clone(), beste = null; for (let a = 0; a < 6.28; a += 0.2) for (let r = 0.5; r < 9; r += 0.25) { const q = b.pos.clone().add(V(Math.sin(a) * r, 0, Math.cos(a) * r)); if (W.opSteiger(q.x, q.z) !== null || W.oever(q.x, q.z) < -0.6) { if (!beste || r < beste.r) beste = { q, r }; break; } }
  { const wp = W.waadPlek?.(); if (wp && afstandXZ(wp, b.pos) < 3.5) { let q = null; for (let r = 0.7; r < 3 && !q; r += 0.2) for (let a = 0; a < 6.28; a += 0.3) { const t = b.pos.clone().add(V(Math.sin(a) * r, 0, Math.cos(a) * r)); if (W.waad(t.x, t.z) && W.oever(t.x, t.z) > 0 && !W.botst?.(t.x, t.z, null)) { q = t; break; } } if (q) beste = { q, r: 0 }; } }   /* (Bob 4-12) bij de instapplek stap je uit in het water, naast je boot */
  if (beste) p = beste.q; loop.pos.copy(p); loop.yaw = Math.atan2(p.x - b.pos.x, p.z - b.pos.z); spel.uitgestapt = true; start("vrij"); }

// ---------- camera ----------
// binnen (in de duiventil, in gîte B) kijk je door je eigen ogen (Bob 2-12: "om het zicht en lopen in kleine ruimtes beter te maken"). Je eigen lijf is dan
// onzichtbaar; rondkijken en lopen gaan zoals buiten (cam.yaw: vooruit = waar je kijkt; cam.pitch - 0,32 = omhoog of omlaag kijken).
// (Bob 5-12) "first person wil ik overal": met de knoppen rechtsboven (#weergave: camera = van achter, oog = door je ogen) kies je het zelf, lopend,
// binnen en buiten; de keuze blijft bewaard (localStorage "peppie-ogen"). Nooit gekozen: binnen door je ogen, buiten van achter (zoals sinds 2-12).
// Door je ogen zie je je eigen lijf (alleen je hoofd, pet, bril en GoPro zijn weg), dus ook je vuisten als je slaat en je been als je schopt: bij een
// klap of trap kijkt de camera even mee omlaag, zodat je ze ziet. Sta je stil, dan draait je lijf mee met waar je kijkt.
cam.keuze = (() => { try { const k = localStorage.getItem("peppie-ogen"); return k === "ogen" || k === "achter" ? k : null; } catch { return null; } })();
cam.duik = 0;
function wilOgen() { return spel.modus === "vrij" && (cam.keuze ? cam.keuze === "ogen" : !!dom.binnen?.(loop.pos)); }
function zetOgen(k) { cam.keuze = k; try { localStorage.setItem("peppie-ogen", k); } catch {} toonWeergave(); }
function toonWeergave() { const el = $("#weergave"); if (!el) return; const lopen = spel.modus === "vrij"; el.classList.toggle("lopen", lopen);
  if (lopen) { const ogen = wilOgen(); for (const k of el.querySelectorAll("button")) { k.hidden = k.dataset.w === "vol"; k.classList.toggle("aan", (k.dataset.w === "zelf") === ogen); } }
  else for (const k of el.querySelectorAll("button")) k.hidden = false; }
function doorOgen() { const fp = wilOgen(); if (fp !== !!cam.fp) { cam.fp = fp; eigenHoofd(fp); peppie.g.visible = true; toonWeergave(); } if (!fp) return false;
  const actie = W.vecht?.soort, doel = actie === "schop" ? 0.55 : actie === "sla" ? 0.22 : 0; cam.duik += (doel - cam.duik) * Math.min(1, (spel.vasteDt ?? 1 / 60) * (doel > cam.duik ? 9 : 3));   // even omlaag kijken naar je vuist of je voet
  peppie.g.updateMatrixWorld(true); const f = V(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)), k = Math.min(1.2, cam.pitch - 0.32 + cam.duik), oog = peppie.m.plek("DEF-head").add(V(0, 0.07, 0)).addScaledVector(f, 0.12);
  camera.position.copy(oog); camera.lookAt(oog.clone().add(V(f.x * Math.cos(k), -Math.sin(k), f.z * Math.cos(k)))); zon.target.position.copy(oog); zon.position.copy(oog).add(V(40, 70, 25)); return true; }
function volg(doel) { if (doorOgen()) return; let p = doel.clone().add(V(Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.afstand, Math.sin(cam.pitch) * cam.afstand + 0.3, Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.afstand)); p.y = Math.max(p.y, Math.max(0, W.hoogte(p.x, p.z)) + 0.35); p = dom.klemBinnen?.(p, doel) ?? p;   /* binnen in de duiventil: binnen de muren en onder het plafond (Bob 1-12) */ camera.position.copy(p); camera.lookAt(doel); zon.target.position.copy(doel); zon.position.copy(doel).add(V(40, 70, 25)); }

// ---------- menu en lus ----------
function beginRij() { W.rij.stapIn(spel.opties.auto); peppie.g.visible = false; hud.missie.textContent = ""; hud.tel.textContent = ""; $("#vecht").hidden = true; }
function stapRij(dt) {
  W.rij.stap(dt, stuur()); W.rij.camera(camera, dt); const a = W.rij.auto.g.position; loop.pos.set(a.x, a.y, a.z); peppie.g.position.copy(a);   // jij zit in de auto
  knoppen({ B: "Uitstappen" });
  if (invoer.Btik) { const p = W.rij.stapUit(); if (p) { loop.pos.copy(p); peppie.g.visible = true; start("vrij", { hier: true }); } } }
// Jan op de zitmaaier (Bob 5-12, src/maaier.js): sturen en gas met de stick (of WASD), uitstappen met de weg-knop (○ / B)
function beginMaai() { W.maaier.stapIn(peppie); hud.missie.textContent = ""; hud.tel.textContent = ""; $("#vecht").hidden = true; }
function stapMaai(dt) {
  W.maaier.stap(dt, stuur()); W.maaier.zet(peppie); W.maaier.camera(camera, dt); const a = W.maaier.g.position; loop.pos.set(a.x, a.y, a.z); loop.yaw = W.maaier.g.rotation.y;
  knoppen({ B: "Uitstappen" });
  if (invoer.Btik) { const p = W.maaier.stapUit(); if (p) { loop.pos.copy(p); peppie.m.zet("staan"); peppie.g.rotation.set(0, loop.yaw, 0); peppie.g.position.copy(p); start("vrij", { hier: true }); } } }
function beginBlauw() { if (!W.blauw.stapIn(peppie)) { start("vrij", { hier: true }); return; } W.blauw.camera(camera, 10);   /* meteen achter de boot, niet vanaf waar je stond */ hud.missie.textContent = ""; hud.tel.textContent = ""; $("#vecht").hidden = true; }
function stapBlauw(dt) {
  W.blauw.stap(dt, peppie, stuur()); W.blauw.camera(camera, dt); loop.pos.copy(peppie.g.position);
  const k = W.blauw.knoppen(); knoppen({ A: k.A, B: k.B });
  if (k.B && invoer.Btik) { const p = W.blauw.stapUit(peppie); loop.pos.set(p.x, W.vloer(p.x, p.z), p.z); start("vrij", { hier: true }); } }
function beginGroen() { W.groen.stapIn(peppie); hud.missie.textContent = ""; hud.tel.textContent = ""; $("#vecht").hidden = true; }
function stapGroen(dt) {
  W.groen.stap(dt, peppie, stuur()); W.groen.camera(camera, dt); loop.pos.copy(peppie.g.position);
  const k = W.groen.knoppen(); knoppen({ A: k.A, B: k.B });
  if (k.A && invoer.Atik) W.groen.leg();
  if (k.B && invoer.Btik) { const p = W.groen.stapUit(peppie); loop.pos.set(p.x, 0, p.z); start("vrij", { hier: true }); } }
function beginZit() { W.zit.begin(peppie, spel.opties.stoel); W.breuk?.zit(peppie, spel.opties.stoel); /* zakt Wim er deze keer doorheen? (src/stoelbreuk.js) */ hud.missie.textContent = ""; hud.tel.textContent = ""; $("#stick").hidden = true; $("#vecht").hidden = true; $("#opstaan").hidden = false; }
function stapZit(dt) {
  const br = W.breuk?.zitStap(dt); if (br) { W.zit.camera(camera, dt); knoppen({}); $("#opstaan").hidden = true; if (br.klaar) { loop.pos.set(br.p.x, br.p.y, br.p.z); loop.yaw = br.yaw; start("vrij", { hier: true }); } return; }   // de stoel bezwijkt (src/stoelbreuk.js)
  W.zit.stap(dt); W.zit.camera(camera, dt);
  const beet = W.zit.beet; knoppen({ A: beet ? "Sla aan!" : "Slok" }); hud.A.classList.toggle("rood", beet);
  if (invoer.Atik) { if (beet) { const d = W.zit.dril(); W.zit.stop(); $("#opstaan").hidden = true; start("kant", { hier: true, dril: d }); return; } W.zit.slok(); }
  if (invoer.opstaanTik) { const p = W.zit.stop(); $("#opstaan").hidden = true; loop.pos.set(p.x, 0, p.z); start("vrij", { hier: true }); } }
function beginTalk() { W.talk.begin(peppie); cam.yaw = 0; cam.pitch = 0.28; /* 360° rondkijken: cam.yaw = hoe ver om de rij, cam.pitch - 0.28 = blik omlaag (lokaal 2-12) */ hud.missie.textContent = ""; hud.tel.textContent = ""; $("#stick").hidden = true; $("#opstaan").hidden = false; }
function stapTalk(dt) {
  { const a = performance.now(); W.talk.stap(dt, peppie); meetTijd("talk", performance.now() - a); }   // (Bob 17-12) voor de meting: wat de steigertalk zelf kost
  { const s = stuur(); cam.yaw -= s.x * dt * 2.4; cam.pitch = klem(cam.pitch - s.y * dt * 1.4, -0.22, 0.73); }   // rondkijken: slepen over het beeld en de rechterstick (bediening hierboven) draaien cam.yaw/cam.pitch; WASD, pijltjes en de linkerstick ook. Loslaten = blijft staan (lokaal 2-12, Paul)
  W.talk.camera(camera, dt, cam.yaw, cam.pitch - 0.28);
  const beet = W.talk.beet; knoppen({ A: beet ? "Sla aan!" : "Slok", B: "Proost" }); hud.A.classList.toggle("rood", beet);
  if (invoer.Atik) { if (beet) { const d = W.talk.dril(); W.talk.stop(); $("#opstaan").hidden = true; start("kant", { hier: true, dril: d }); return; } W.talk.slok(peppie); }
  if (invoer.Btik) W.talk.proost();
  { const kip = W.talk.kipBij(peppie); $("#vecht").hidden = !kip; $("#schop").hidden = true; $("#sla").setAttribute("aria-label", "Mep"); if (invoer.slaTik) W.talk.mep(peppie); }   // een kip binnen bereik: de knop Mep (de vuist, of J) (Paul 2-12)
  if (invoer.opstaanTik) { const p = W.talk.laatGaan(peppie); $("#opstaan").hidden = true; loop.pos.copy(p); loop.yaw = peppie.g.rotation.y; start("vrij", { hier: true }); } }   // (Bob 6-12) jij staat op, de rest blijft zitten (tot je ver weg loopt)
// (Bob 6-12) in de Lot: je bent met stoel en al het water in geschopt; zwem naar een trapje (knop Eruit) of de instapplek (src/stoelwater.js)
function beginRivier() { hud.missie.textContent = ""; hud.tel.textContent = ""; $("#vecht").hidden = true; $("#stick").hidden = false; $("#opstaan").hidden = true; $("#talk").hidden = true; cam.afstand = 4.2; }
function stapRivier(dt) { const j = W.stoelWater.jij(peppie); if (!j) return;
  knoppen({ A: null, B: j.bijTrap ? "Eruit" : null }); W.rivierInvoer = { stuur: stuur(), camYaw: cam.yaw, eruit: invoer.Btik && j.bijTrap };
  loop.pos.copy(peppie.g.position); cam.sleep = Math.max(0, (cam.sleep ?? 0) - dt * 0.5); cam.afstand += (4.2 - cam.afstand) * Math.min(1, dt * 2); volg((j.hoofd ?? peppie.g.position).clone().add(V(0, 0.2, 0))); }
function beginZwem() { hud.missie.textContent = ""; hud.tel.textContent = ""; $("#vecht").hidden = true; }
function stapZwem(dt) {
  const r = W.zwem.stap(dt, { w: peppie, stuur: stuur(), invoer, camYaw: cam.yaw });
  if (r.klaar) { loop.pos.copy(r.klaar);   /* op de hoogte van de tegelrand: met y = 0 stond je onder de rand en kon je niet meer lopen (2-12) */ peppie.m.zet("staan"); { const ow = $("#onderwater"); if (ow) ow.hidden = true; } start("vrij", { hier: true }); return; }
  knoppen({ A: r.A ?? null, B: r.B ?? null }); loop.pos.copy(peppie.g.position);
  // de camera: achter je aan, iets lager; onder water een blauwe waas
  cam.sleep = Math.max(0, cam.sleep - dt * 0.5); cam.afstand += (4.2 - cam.afstand) * Math.min(1, dt * 2); volg((r.hoofd ?? peppie.g.position).clone().add(V(0, 0.2, 0)));
  const ow = $("#onderwater"); if (ow) ow.hidden = !(camera.position.y < W.domein.zwembad.y - 0.12 && W.zwem.inBad(camera.position)); }
const MISSIES = { rivier: [beginRivier, stapRivier], blauw: [beginBlauw, stapBlauw], zwem: [beginZwem, stapZwem], vrij: [beginVrij, stapVrij], kant: [beginKant, stapKant], belly: [beginBelly, stapBelly], drone: [beginDrone, stapDrone], rat: [beginRat, stapRat], talk: [beginTalk, stapTalk], zit: [beginZit, stapZit], rij: [beginRij, stapRij], maai: [beginMaai, stapMaai], groen: [beginGroen, stapGroen] };
function start(modus, opties = {}) { if (modus !== "menu") { if (!spel.gestart) { spel.gestart = true; meetFase("start"); } meetBezig("spelen"); } else meetBezig("menu"); if (modus !== "menu") W.intro?.stop();   /* (Bob 7-12) de intro zachtjes weg zodra je gaat spelen */ if (W.talk?.aan && !["vrij", "talk", "rivier"].includes(modus)) talkKlaar();   /* (Bob 6-12) de steigertalk liep nog door zonder jou */ if (W.hengelsLos?.inHand && modus !== "kant") W.hengelsLos.legNeer(loop.pos, loop.yaw);   /* (Bob 3-12) stoppen met vissen: de hengel ligt waar jij staat */ markeer(null); if (cam.fp) { cam.fp = false; peppie.g.visible = true; eigenHoofd(false); }   /* de camera door je ogen hoort bij lopen binnen */ geluid.start(); hengel.g.scale.z = 1; kant.gebroken = false; W.samen?.als(spelerNaam);   /* aanmelden: vanaf nu speel jij deze figuur, ook bij de anderen */ $("#vecht").hidden = true; $("#schop").hidden = false; $("#sla").setAttribute("aria-label", "Slaan"); /* na de steigertalk (Mep) */ const vanVrij = spel.vrij && (opties.boot || opties.hier || modus === "vrij" || modus === "talk" || modus === "zit" || modus === "rij" || modus === "maai" || modus === "groen" || modus === "blauw"); spel.vrij = vanVrij || modus === "vrij"; spel.opties = opties; Object.assign(spel, { modus, klaar: false, t: 0 }); $("#menu").hidden = $("#uitslag").hidden = true; $("#hud").hidden = false;
  boot.visible = bbAas.visible = drone.visible = glas.visible = net.visible = kooi.visible = dobber.visible = lijn.visible = hengel.g.visible = mhR.g.visible = mhL.g.visible = false; for (const h of wimHengels) h.g.visible = false; if (bodycam.aan) zetBodycam(false); drilB = null; geluid.zet("slip", 0); geluid.zet("reel", 0); hud.scope.hidden = true; document.body.classList.remove("scopeVol"); hud.span.hidden = hud.meter.hidden = true; dril.aan = false; ab.visible = false; $("#pip").hidden = modus !== "drone"; for (const w of Object.values(C)) { w.g.rotation.x = w.g.rotation.z = 0; if (w.blik) w.blik.visible = false; } if (modus !== "drone" && !opties.boot && !opties.hier) { kiesSpeler(spelerNaam); legCocks(false); } for (const r of rat.lijst) r.m.visible = false;
  hud.melding.hidden = true; meldT = 0; hud.missie.style.opacity = 1; clearTimeout(start.vervaag); start.vervaag = setTimeout(() => { hud.missie.style.opacity = 0; }, 6000);
  // met de livescope in beeld schuift het beeld naar rechtsonder, zodat de belly boat naast het scherm te zien is
  camera.clearViewOffset(); $("#stick").hidden = false; $("#weergave").hidden = modus !== "belly" && modus !== "vrij"; toonWeergave();   /* (Bob 5-12) lopend: van achter of door je ogen */
  MISSIES[modus][0](); if (spel.vrij && modus !== "vrij") hud.missie.style.opacity = 0; }
function naarMenu() { if (W.intro) { W.intro.gespeeld = false; if (geluid.ctx) setTimeout(() => W.intro.speel(), 300); }   /* (Bob 7-12) terug naar het startscherm: de intro speelt opnieuw */ talkKlaar(); if (loop.tafel?.g) { const g = loop.tafel.g; loop.tafel.g = null; W.tafelDragen.zet(g, loop.pos.x, loop.pos.z, loop.yaw).finally(() => { loop.tafel = null; }); }   /* (Bob 5-12) het gedragen tafeltje: neer waar je staat */ if (W.hengelsLos?.inHand) W.hengelsLos.legNeer(loop.pos, loop.yaw); if (W.maaier?.aan) { W.maaier.stop(); peppie.m.zet("staan"); peppie.g.rotation.set(0, peppie.g.rotation.y, 0); }   /* (Bob 5-12) van de zitmaaier naar het menu */ spel.vrij = false; W.samen?.af(); $("#vecht").hidden = true; camera.clearViewOffset(); if (bodycam.aan) zetBodycam(false); drilB = null; geluid.zet("slip", 0); geluid.zet("reel", 0); mhR.g.visible = mhL.g.visible = false; for (const h of wimHengels) h.g.visible = false; ab.visible = false; $("#pip").hidden = true; for (const w of Object.values(C)) { w.g.rotation.x = w.g.rotation.z = 0; if (w.blik) w.blik.visible = false; } kiesSpeler(spelerNaam); spel.modus = "menu"; document.body.classList.remove("scopeVol"); meetBezig("menu"); $("#menu").hidden = false; $("#uitslag").hidden = true; $("#hud").hidden = true; }
for (const k of document.querySelectorAll("#menu [data-missie]")) k.addEventListener("click", () => start(k.dataset.missie));
$("#opnieuw").addEventListener("click", () => start(spel.modus)); for (const k of document.querySelectorAll("#weergave button")) k.addEventListener("click", () => { if (spel.modus === "vrij") zetOgen(k.dataset.w === "zelf" ? "ogen" : "achter"); else zetWeergave(k.dataset.w); });
for (const [id, d] of [["#slipMin", -0.1], ["#slipPlus", 0.1]]) $(id).addEventListener("pointerdown", (e) => { e.preventDefault(); belly.slip = klem(belly.slip + d, 0.2, 1); $("#slip").style.setProperty("--slip", belly.slip.toFixed(2)); }); $("#terug").addEventListener("click", naarMenu); $("#stop").addEventListener("click", naarMenu);
const klok = new THREE.Clock(); let menuT = 0;
// (Bob 6-12 "Bob gooit een reddingsboei maar dan bevriest het beeld, ook op de pc") een fout in één beeld stopte de hele beeldlus: requestAnimationFrame
// stond onderaan, dus na een fout kwam er nooit een volgend beeld. Nu eerst het volgende beeld aanvragen (zoals in Homo game), de fout opvangen en naar de
// server sturen (talk.bobvindt.nl/fout, /root/apps/steigertalk/fouten.log), hooguit één keer per soort fout per sessie.
const gemeld = new Set();
function meldFout(e, waar = "lus") { console.error(e); const sleutel = waar + ":" + (e?.message ?? e); if (gemeld.has(sleutel) || gemeld.size > 20) return; gemeld.add(sleutel);
  try { fetch("https://talk.bobvindt.nl/fout", { method: "POST", headers: { "content-type": "application/json" }, keepalive: true, body: JSON.stringify({ waar, fout: String(e?.message ?? e).slice(0, 300), stack: String(e?.stack ?? "").slice(0, 1500), versie: window.VERSIE, modus: spel.modus, speler: spelerNaam, apparaat: navigator.userAgent.slice(0, 160) }) }).catch(() => {}); } catch {} }
W.meldFout = meldFout;
addEventListener("error", (e) => meldFout(e.error ?? e.message, "window")); addEventListener("unhandledrejection", (e) => meldFout(e.reason, "belofte"));
function lus(t) {   /* t === "test": één stap vanuit een test, zonder een nieuwe beeldlus te starten */
  if (t !== "test") { requestAnimationFrame(lus); meetBeeld(t); gpuProef?.stap(t, spel.modus !== "menu"); }   // eerst: een fout in dit beeld mag het spel niet stilzetten
  const meetA = performance.now(); meetTeken = meetSpiegel = 0;
  maatKlopt(); skelBeeld++;
  try { lusBeeld(t); } catch (e) { meldFout(e); if (t === "test") throw e; }
  if (t !== "test") { meetTijd("teken", meetTeken); meetTijd("spiegel", meetSpiegel); meetTijd("reken", performance.now() - meetA - meetTeken - meetSpiegel); } }
let meetTeken = 0, meetSpiegel = 0, gpuProef = null;   // (Bob 15-12) CPU-tijd per beeld voor de meting (src/meting.js)
meetTeller(() => { let obj = 0, zicht = 0; scene.traverse((o) => { obj++; if (o.isMesh && o.visible && o.layers.mask) zicht++; }); return { obj, zicht, wakker: (W.fys?.dingen ?? []).filter((d) => d.body.sleepState !== 2).length, pr: renderer.getPixelRatio(), beeld: beeld.nu ?? null }; });
meetPlek(() => { const l = W.domein?.lokaal?.(loop.pos.clone()); return `${spel.modus} ${l ? Math.round(l.x) + "," + Math.round(l.z) : ""}${W.bundel?.tel?.laatste ? " · " + W.bundel.tel.laatste : ""}`; });
function lusBeeld(t) {
  const echt = spel.vasteDt == null ? klok.getDelta() : 0, dt = spel.vasteDt ?? Math.min(echt, 0.05); beeld.stap(echt, spel.modus !== "menu"); spel.t += dt;   /* vasteDt: tests draaien de echte lus zelf (SwiftShader tekent te traag) */ W.controller.stap(dt);
  if (spel.modus === "menu") { // een rustig rondje boven de rivier
    menuT += dt * 0.06; const c = W.oeverPunt.clone().addScaledVector(u, 25); camera.position.set(c.x + Math.sin(menuT) * 70, 26, c.z + Math.cos(menuT) * 70); camera.lookAt(c.x, 2, c.z); zon.target.position.copy(c); zon.position.copy(c).add(V(40, 70, 25));
    peppie.g.position.copy(W.steiger.eind).addScaledVector(u, -1).setY(W.steiger.dek); peppie.g.rotation.set(0, huis.yaw, 0); peppie.m.zet("staan"); peppie.m.mixer.update(dt);
  } else if (spel.modus === "kijk") { /* camera van buitenaf (tools/kijk.cjs) */ } else if (!spel.klaar || spel.modus === "drone") MISSIES[spel.modus][1](dt);
  if (meldT > 0 && (meldT -= dt) <= 0) hud.melding.hidden = true;
  if (W.stront) { const nic = W.bewonersLijst?.[1]; W.stront.stap(peppie?.m, !!karakter(spelerNaam)?.ruimt && spel.modus === "vrij");   // (Bob 5-12) jij als Nicole: altijd schep en zakje
    if (nic && nic !== peppie) W.stront.stap(nic.m, !!W.bewoners?.nicoleRuimt); }
  // achtergrondgeluid: de rivier met vogels, wind in de bomen, en het kabbelen van het water als je bij de oever bent
  if (geluid.ctx) { const cp = camera.position, oever = Math.abs(W.oever(cp.x, cp.z)); const nm = W.nacht.mate; const ag = W.gedrag?.geluid?.achtergrond ?? 0.65; /* (Bob 5-12) achtergrond iets stiller */ geluid.zet("rivier-vogels", 0.32 * ag * (1 - nm)); geluid.zet("krekels-avond", 0.3 * ag * nm); geluid.zet("wind-bomen", 0.16 * ag); geluid.zet("kabbelen", ag * Math.max(0, 0.4 - oever / 30)); }
  for (const a of aangemeerd) { a.f += dt; a.b.position.y = 0.02 + Math.sin(a.f * 1.5) * 0.015;
    // de stroming: ze trekken samen aan hun lijn heen en weer langs de oever en draaien een beetje mee (allemaal ongeveer tegelijk, dus niet door elkaar),
    // en wie door een botsing is weggeduwd, dobbert terug (lokaal 30-11)
    a.stroom ??= dom.wereld(1, 0, 0).sub(dom.wereld(0, 0, 0)).setY(0).normalize(); a.yaw0 ??= a.b.rotation.y; a.fase ??= Math.random() * 0.5;
    const klok = performance.now() / 1000, zw = 0.13 * Math.sin(klok * 0.45) + 0.04 * Math.sin(klok * 0.8 + a.fase), tx = a.thuis.x + a.stroom.x * zw, tz = a.thuis.z + a.stroom.z * zw;
    a.b.position.x += a.duw.x * dt; a.b.position.z += a.duw.z * dt; a.duw.multiplyScalar(Math.max(0, 1 - dt * 2.5)); a.b.position.x += (tx - a.b.position.x) * Math.min(1, dt * 0.8); a.b.position.z += (tz - a.b.position.z) * Math.min(1, dt * 0.8);
    a.b.rotation.y = a.yaw0 + 0.07 * Math.sin(klok * 0.4 + 0.6) + 0.02 * Math.sin(klok * 0.9 + a.fase * 4);
    if (a.b.visible) { const raak = W.botsBoot(a.b.position.x, a.b.position.z, 0, a.b); if (raak) { a.b.position.x = raak.x; a.b.position.z = raak.z; } } }   // dobbert hij tegen een andere boot, dan duwt die hem vrij (lokaal 1-12)
  W.fys.stap(dt, { pos: peppie.g.position, yaw: loop.yaw, geen: !!peppie.inDeLot /* (Bob 6-12) in de Lot duw je geen stoelen (je vliegt op je eigen stoel) */ });
  W.stoelWater?.stap(dt, spel.modus === "rivier" ? W.rivierInvoer : null);   // (Bob 6-12) wie met stoel en al in de Lot ligt
  if (spel.modus !== "talk" && spel.modus !== "kijk" && W.talk?.aan) { if ((spel.modus === "vrij" || spel.modus === "rivier") && afstandXZ(peppie.g.position, W.talk.midden) < (W.gedrag?.stoel_water?.talk_door_m ?? 25)) W.talk.stap(dt, peppie); else talkKlaar(); }   // (Bob 6-12) de steigertalk gaat door als jij opstaat, tot je ver weg loopt
  W.samen.stap(dt, { p: peppie.g.position, yaw: peppie.g.rotation.y, houding: peppie.m.huidig, meter: W.meter?.teller /* (Bob 16-12) */, talk: spel.modus === "talk" || spel.modus === "zit" || !!W.stoelWater?.jij(peppie)?.vliegt /* (Bob 6-12) zo krijgt hij bij de anderen geen bellyboat onder zich als hij met zijn stoel boven het water vliegt */ });
  for (const [naam, o] of W.samen.online) { const w = figuur(naam); if (!w || w === peppie || !o.p) continue;   // een echte speler: zijn figuur doet wat hij doet
    w.extern = true; w.g.visible = true; w.eigen = null; w.klets = false; const doel = V(o.p[0], o.p[1], o.p[2]); if (w.g.position.distanceTo(doel) > 6) w.g.position.copy(doel); else w.g.position.lerp(doel, Math.min(1, dt * 8));
    let dy = kortsteHoek(o.yaw - w.g.rotation.y); w.g.rotation.y += dy * Math.min(1, dt * 8); if (o.houding) w.m.zet(o.houding); w.m.mixer.update(dt);
    externBoot(w, /^Sitting/.test(o.houding ?? "") && !o.talk && W.inWater(w.g.position.x, w.g.position.z) && W.opSteiger(w.g.position.x, w.g.position.z) === null);
    // (Bob 6-12) hij zit bij hem op een stoel (steigertalk of aan de kant), maar hier staat er geen stoel onder hem: dan staat hij, niet zitten in de lucht
    { const gp = w.g.position; if (o.talk && /^Sitting/.test(o.houding ?? "") && !(W.inWater(gp.x, gp.z) && W.opSteiger(gp.x, gp.z) === null) && !stoelOnder(w) && !W.tafelStoel?.(gp)) { w.m.zet("staan"); gp.y = W.vloer(gp.x, gp.z); w.zweeftNiet = true; } else w.zweeftNiet = false; } } for (const m of spulMixers) m.update(dt); W.spullen.stap(dt, { pos: peppie.g.position, yaw: loop.yaw, m: spel.modus === "vrij" ? peppie.m : null, g: peppie.g, loop });   // m, g, loop: voor het afdekzeil (Paul, lokaal 30-11)
  for (const w of Object.values(C)) { if (w === peppie) continue; const o = W.samen.online.get(w.m.naam), drinkt = w.extern && o?.talk;   // een echte speler op de steiger: zijn drank in de hand
    if (drinkt) { w.netDrank ??= (() => { const d = (w.m.naam === "wim" ? W.drankModel.blik : W.drankModel.fles).clone(true); scene.add(d); return d; })(); w.netDrank.visible = true; W.leven.inHand(w.m, w.netDrank, { yaw: w.g.rotation.y }); }   /* met de greep uit de greepbank (src/leven.js inHand; eerst hing hij 8 cm onder de pols, met een open hand) */
    else if (w.netDrank) w.netDrank.visible = false; }
  for (const w of rest) if (w.volgt && !w.extern && !w.vecht /* (Bob 7-12) ligt hij na een knal, dan loopt hij niet mee */) volgMaat(w, dt);
  for (const w of spel.modus === "talk" ? [] : rest) { if (w.extern || W.talk?.doetMee(w) || W.stoelWater?.heeft(w)) continue;   /* (Bob 6-12) die stapt de steigertalk of src/stoelwater.js */ if (w.helpt) { w.m.mixer.update(dt); continue; } if (w.weg) continue;
    if (w.vecht || w.volgt) w.terugLoop = null;
    if (w.terugLoop && W.tafelOm) { const t = w.terugLoop, via = W.tafelOm(w.g.position, t.eind ?? t.p); if (via && !t.eind) { t.eind = t.p; t.p = via; t.r0 = t.r; t.r = 0.4; } else if (!via && t.eind && afstandXZ(t.p, w.g.position) < 0.5) { t.p = t.eind; t.eind = null; t.r = t.r0; } }   // om de tafel heen (lokaal 1-12)
    if (w.terugLoop) { const t = w.terugLoop, p = w.g.position, dx = t.p.x - p.x, dz = t.p.z - p.z, l = Math.hypot(dx, dz);   // terug naar zijn plek lopen (lokaal 30-11)
      if (l < t.r && t.eind) { t.p = t.eind; t.eind = null; t.r = t.r0; }   /* bij de hoek van de tafel: nu verder naar zijn plek, niet al klaar (3-12: hij sprong vanaf de hoek op zijn plek) */
      else if (l < t.r || (t.vast ?? 0) > 4 || (t.tijd = (t.tijd ?? 0) + dt) > 40) { w.terugLoop = null; t.klaar(); } else { const v = Math.min(l, 1.5 * dt);
        // een rand hoger dan een stap: er langs lopen (een kwart of een halve slag opzij); lukt dat 4 s niet, dan staat hij er (lokaal 1-12)
        let gelukt = false; for (const a of [0, 0.8, -0.8, 1.6, -1.6]) { const c = Math.cos(a), s = Math.sin(a), ux = (dx * c + dz * s) / l, uz = (-dx * s + dz * c) / l, nx = p.x + ux * v, nz = p.z + uz * v;
          if ((W.inTafel(nx, nz) && !W.inTafel(p.x, p.z)) || (W.inBlok?.(nx, nz, 0.2) && !W.inBlok(p.x, p.z, 0.2))) continue;   /* niet door de tafel of een meubel (Bob 3-12: Wim liep dwars door de lange tafel); wie er al in staat, mag eruit */
          if (W.stapNaar(p, nx, nz)) { gelukt = true; break; } }
        t.vast = gelukt ? 0 : (t.vast ?? 0) + dt; let d = kortsteHoek(Math.atan2(dx, dz) - w.g.rotation.y); w.g.rotation.y += d * Math.min(1, dt * 6); w.m.zet("lopen"); }
      w.m.mixer.update(dt); continue; }
    w.m.mixer.update(dt); if (!W.vecht.stapMaat(w, dt) && w.g.visible) W.leven.stap(w, dt, peppie.g.visible ? peppie.g.position : null); } for (const w of Object.values(C)) for (const a of [w.m.pet, w.m.bril, w.m.hoed, w.m.gopro]) a?.userData.pas?.();
  W.breuk?.stap(dt);   // stoelbreuk: een bot die doorzakt, de poot eruit trekken, de poot als knuppel in de hand (src/stoelbreuk.js)
  W.leven.ruimOp();   // wie dit beeld niet meer drinkt (vecht, loopt terug, is weg, jij doet iets anders): zijn drank terug op tafel of weg, nooit in de lucht (lokaal 1-12)
  W.langs?.stap(dt);   // de karperboot van Lot Experience (src/langsvaart.js)
  W.worms?.stap(dt);   // (Bob 25-12) de Worms-stemmen: af en toe een zin (src/wormsstem.js)
  W.redding?.stap(dt); W.paul?.stap(dt);   // (Bob 17-12) de reddingsheli en -boot (src/redding.js), de teckel achter de tennisbal (src/paulspullen.js)
  W.keukenDoen?.stap(dt);   // de koelkastdeur, de pan, de koffie, de tv (src/keukendoen.js)
  W.badmeester?.stap(dt); stapLegeBlikjes(dt); W.kerstKnipper?.(spel.t);   // (Bob 8-12) de lampjes van de kerstboom knipperen   // de badmeester bij het raam en de blaffende teckels (src/badmeester.js, lokaal 2-12)
  W.maaier?.altijd(dt, peppie.g.position);   // het gras groeit aan, de sprieten rond jou (src/maaier.js, Bob 5-12)
  const sp_ = spel.modus === "kant" || spel.modus === "rat" || spel.modus === "vrij" ? { x: loop.pos.x, z: loop.pos.z, v: loop.v } : null; kippen.stap(dt, sp_); W.stemmen?.stap(dt, sp_); if (spel.modus !== "blauw") W.blauw?.stap(dt, peppie, { x: 0, y: 0 });   /* na het uitstappen schommelt hij nog na */ W.zoek?.stap(dt); W.binnen?.stap(dt); W.weide?.stap(dt, sp_); W.madentafel?.stap(dt, sp_); /* madentafel, krabbelen, stofbad (lokaal 2-12) */ W.teckels.stap(dt, sp_); W.chez?.stap(dt); W.bewoners.stap(dt, (w) => W.vecht.stapMaat(w, dt) || !!W.nicoleNet?.heeft(w)); W.nicoleNet?.stap(dt); /* Nicole met het netje (lokaal 2-12) */ if (spel.modus === "belly" && boot.visible) W.nacht.richt(hoofdlampBelly()); W.nacht.stap(dt); W.pad?.stap(dt); /* de pad (lokaal 1-12) */ W.thermometer?.stap(dt); /* (Bob 6-12) */ W.grasHengels?.stap(dt); W.hengelsLos?.stap(dt); /* beetmelder en bellen in het gras (lokaal 2-12) */ W.daveRaam.stap(dt); W.davePlas.stap(dt); W.cobra?.stap(dt); /* (Bob 7-12) de cobra */ W.wakker.stap(dt); /* (Bob 5-12) */ /* S19 (lokaal 1-12) */ if (spel.modus !== "groen") W.groen.stap(dt, peppie, { x: 0, y: 0 });
  invoer.Atik = invoer.Btik = invoer.slaTik = invoer.schopTik = invoer.opstaanTik = false; fx.stap(dt); bomen.stap(dt, camera, () => { const t = zon.target.position, h = Math.max(0.2, zon.position.y - t.y); return { x: t.x, z: t.z, r: zon.shadow.camera.right * 1.42, sx: (t.x - zon.position.x) / h, sz: (t.z - zon.position.z) / h }; }); bomen.zicht?.(peppie.g.visible && (spel.modus === "vrij" || spel.modus === "kant" || spel.modus === "talk") ? peppie.g.position : null); if (!spel.geenBeeld && (!window.__zonderBeeld || spel.tekenNu)) if (!W.gpuUit?.spiegel) { const a = performance.now(); water.stap(dt); meetSpiegel = performance.now() - a; }   /* (6-12) tests zonder beeld: ook de spiegeling niet (die render kostte in SwiftShader soms 10 minuten voor één beeld) */ vb.stap(dt, spel.modus === "belly" ? belly.pos : spel.modus === "kant" || spel.modus === "rat" || spel.modus === "vrij" ? loop.pos.clone().addScaledVector(u, 20) : W.steiger.eind.clone().addScaledVector(u, 25), camera);
  W.meter?.stap(dt);   // (Bob 16-12) de meter van Wim (en wie hem nadoet): over alle bewegingen heen, vlak voor het tekenen (src/meter.js)
  { const n0 = W.bundel?.tel.bouwTel; W.bundel?.stap(dt, camera); if (W.bundel && W.bundel.tel.bouwTel !== n0) meetGebeurtenis(`bundel ${W.bundel.tel.bouwTel - (n0 ?? 0)}`); }   /* bundel: wachter, afstand (src/bundel.js, lokaal 2-12) */ if (!spel.geenBeeld && (!window.__zonderBeeld || spel.tekenNu)) { spel.tekenNu = false; schaduwVoorBeeld(); W.bundel?.voor?.(); lodVoor(camera); { const a = performance.now(); renderer.render(scene, camera); meetTeken = performance.now() - a; } lodNa(); W.bundel?.na?.(); }   /* tests zonder beeld (tools/omgeving.cjs, Bob 4-12): niet tekenen, tenzij spel.teken() */ if (!SCHADUW_OUD && (schaduwWacht -= dt) <= 0) { schaduwWacht = 1; schaduwRegel(); }   // wie werpt schaduw (lokaal 1-12)
  // in de drone-missie rechtsboven een tweede beeld: Paul en Bob op het gras, zodat je ze altijd ziet
  if (spel.modus === "drone" && piloot.lijst.length) { const el = $("#pip"), r = el.getBoundingClientRect(), H = renderer.domElement.clientHeight;
    const a = piloot.lijst[0].basis, b = piloot.lijst[1].basis, mid = a.clone().lerp(b, 0.5); pipCam.position.copy(mid).addScaledVector(u, -3.3).add(V(0, 2.1, 0)); pipCam.lookAt(mid.x, mid.y + 0.95, mid.z); pipCam.aspect = r.width / r.height; pipCam.updateProjectionMatrix();
    renderer.setScissorTest(true); renderer.setScissor(r.left, H - r.bottom, r.width, r.height); renderer.setViewport(r.left, H - r.bottom, r.width, r.height); renderer.render(scene, pipCam);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, renderer.domElement.clientWidth, H); }
  renderTel = renderer.info.render.frame;   // schaduw: zo ziet het volgende beeld of het water ertussen gespiegeld heeft (lokaal 1-12)
}
// (Bob 7-12) "Speel deze intro als de app start": assets/geluid/intro.mp3 (Bobs eigen "Peppi en Kokki", 59 s). Een iPhone laat een webapp pas geluid
// maken na de eerste aanraking: de intro begint bij de eerste tik op het startscherm, en opnieuw elke keer dat je terug naar het startscherm gaat (Bob 7-12); in 2 s zachtjes weg
// zodra je gaat spelen. Via Web Audio (zoals al het geluid), zodat het volume ook op de iPhone werkt.
const intro = { gespeeld: false, bron: null, gain: null,
  async speel() { if (this.gespeeld || !geluid.ctx) return; this.gespeeld = true;
    try { const buf = await fetch(`assets/geluid/intro.mp3?v=${window.VERSIE ?? ""}`).then((r) => r.arrayBuffer()).then((a) => geluid.ctx.decodeAudioData(a)); if (spel.modus !== "menu") return;
      const g = geluid.ctx.createGain(), b = geluid.ctx.createBufferSource(); g.gain.value = W.gedrag?.geluid?.intro ?? 0.8; g.connect(geluid.ctx.destination); b.buffer = buf; b.connect(g); b.start(); this.bron = b; this.gain = g; b.onended = () => { if (this.bron === b) this.bron = this.gain = null; }; } catch (e) { console.warn("intro:", e?.message); } },
  stop() { if (!this.gain || !geluid.ctx) return; const t = geluid.ctx.currentTime, gg = this.gain.gain; gg.cancelScheduledValues(t); gg.setValueAtTime(gg.value, t); gg.linearRampToValueAtTime(0, t + 2); try { this.bron.stop(t + 2.1); } catch {} this.bron = this.gain = null; } };
W.intro = intro; W.naarMenu = () => naarMenu();   // (tests)
// (Bob 8-12: "het liedje speelde af [in een andere app], toen ik de app sloot stopte het") staat Peppie niet meer op het scherm, dan gaat al het
// geluid uit (de intro stopt, de geluidsmotor pauzeert); kom je terug, dan gaat de geluidsmotor weer aan (de intro niet opnieuw).
document.addEventListener("visibilitychange", () => { if (!geluid.ctx) return;
  if (document.visibilityState === "hidden") { if (intro.bron) { try { intro.bron.stop(); } catch {} intro.bron = intro.gain = null; } geluid.stopStem?.(); geluid.ctx.suspend?.(); }
  else geluid.ctx.resume?.(); });
addEventListener("pagehide", () => { try { intro.bron?.stop(); geluid.ctx?.suspend?.(); } catch {} });
document.addEventListener("pointerdown", () => { if (spel.modus === "menu" && !$("#menu").hidden) { geluid.start(); intro.speel(); } }, { capture: true });
W.keuze = maakKarakterKeuze({ kies: (naam) => kiesSpeler(naam), spelen: () => $("#spelen")?.click() });   // het startscherm: het gekozen karakter groot, Kies karakter opent de lijst (Bob 5-12)
// in het menu: wie speelt er al? Die figuur is bezet (iemand anders speelt hem); staat jouw keuze op bezet, dan schuif je door
async function kijkWieSpeelt() { if ($("#menu").hidden) return; const wie = await W.samen.wie();
  for (const k of document.querySelectorAll("#spelers button")) { const b = wie.includes(k.dataset.speler); k.classList.toggle("bezet", b); k.disabled = b; }
  if (wie.includes(spelerNaam)) { const vrij = KARAKTERS.map((k) => k.naam).find((n) => !wie.includes(n)); if (vrij) kiesSpeler(vrij); } }
setInterval(kijkWieSpeelt, 4000); kijkWieSpeelt();
kiesSpeler((() => { try { return localStorage.getItem("peppie-speler"); } catch { return null; } })() || "paul");
meetFase("alles geladen"); await W.hardUitCatalogus?.();   // (issue #44) wat in de catalogus "blok" is, wordt hard; vóór het bundelen, dan staat alles nog los
water.spiegelLaag(scene); { const zetSpiegel = () => { water.dunner = beeld.keuze === "laag" ? STANDEN.laag.spiegelElke : 0; };   /* alleen als je zelf Laag kiest, niet bij Vanzelf */ beeld.opVerandering(zetSpiegel); zetSpiegel(beeld.nu); }   // (Bob 6-12) Beeld "Laag": de spiegeling maar af en toe   // de spiegeling tekent alleen wat je in het water ziet (src/water.js, lokaal 1-12)
// (lokaal 2-12, plan-snelheid stap 4-6) Bundelen: wat stilstaat in het domein (huis, steigers, terras, meubels die je niet kunt oppakken, de vakantieboot,
// de hengels op de steunen) wordt per vak van 12 m en per materiaal één mesh (src/bundel.js); herhalingen worden een InstancedMesh; op de telefoon
// worden vakken met kleine dingen verder dan 60 m niet getekend en het interieur van de vakantieboot pas binnen 15 m. Wat je kunt oppakken of wat
// beweegt blijft los. Schakelaars om te vergelijken: ?bundeloud (niet samenvoegen), ?instoud (geen instancing), ?lodoud (geen afstandsgrens).
{ const q = new URLSearchParams(location.search), samen = !q.has("bundeloud"), inst = !q.has("instoud"), lod = !q.has("lodoud");
  if (samen || inst || lod) { const { bundel, registreer } = await import("./bundel.js");
    for (const d of W.fys.dingen) registreer(d.g, { soort: "los" });   // oppakken, gooien, zitten, drijven
    // stijf: bewegen als één geheel, de onderdelen per materiaal samen en als kind eraan (rijden: draaien de wielen, dan gaat de auto uit de bundel)
    if (samen) { for (const a of Object.values(W.autos ?? {})) if (a) registreer(a, { soort: "stijf" }); for (const a of aangemeerd) { const m = a.b.getObjectByName("motor"); if (m) registreer(m, { soort: "stijf" }); registreer(a.b, { soort: "stijf" }); }   /* (Bob 15-12) de motor apart: die beweegt soms los van de boot ("beugel: verplaatst" in de meting) */
      // de andere hengels (in de handen, in de boten): de molen (± 16 onderdelen) beweegt met de hengel mee; de stok zelf kan buigen (hengel.buig), die blijft los
      const steun = new Set(W.steunHengels ?? []), hengels = new Set(); scene.traverse((o) => { if (o.name === "molen" && o.parent && !steun.has(o.parent)) hengels.add(o.parent); });
      for (const h of hengels) { registreer(h, { soort: "stijf" }); for (const o of h.children) if (o.isMesh) registreer(o, { soort: "los" }); } }
    else for (const a of Object.values(W.autos ?? {})) if (a) registreer(a, { soort: "los" });
    { const zie = new Set(), zoek = (o, diep) => { if (!o || typeof o !== "object" || zie.has(o) || diep > 3) return; zie.add(o);   // Pauls spullen (zak, schep, fles, zeil, jbl, zwembad, voeren): los
        if (o.isObject3D) { if (o !== dom.groep && o !== scene) registreer(o, { soort: "los" }); return; } if (o.isMaterial || o.isTexture || o.isBufferGeometry || ArrayBuffer.isView(o) || typeof o === "function") return;
        for (const k of Object.keys(o)) { try { zoek(o[k], diep + 1); } catch {} } }; zoek(W.spullen, 0); }
    for (const h of W.steunHengels ?? []) { registreer(h, { soort: "statisch" }); for (const o of h.children) if (o.isMesh) registreer(o, { soort: "los" }); } for (const o of W.grasHengels?.steunen ?? []) registreer(o, { soort: "statisch" }); for (const o of W.grasHengels?.los ?? []) registreer(o, { soort: "los" });   /* (lokaal 2-12) de Sand Spikes mee, melder en bellen los */   // de stok zelf kan buigen (hengel.buig): los
    // (13-12, ronde 2) telefoon: de Vito verder dan 20 m en de zitmaaier verder dan 12 m als lichte versie (src/lod.js; de potplanten: src/meubels.js)
    if (telefoon && lod) { const { lichteVersie } = await import("./lod.js"); if (W.autos?.vito) await lichteVersie(W.autos.vito, W.autos.vito, "autos/vito.glb", 20).catch((e) => console.warn("lod vito", e.message));
      const mg = scene.getObjectByName("zitmaaier"); if (mg?.children[0]) await lichteVersie(mg, mg.children[0], "autos/zitmaaier.glb", 12).catch((e) => console.warn("lod maaier", e.message)); }
    const binnen = telefoon && lod ? W.vakantieboot?.getObjectByName("binnen") : null; if (binnen) registreer(binnen, { soort: "ver", af: 15 });
    // de zwembadrobot (56 losse onderdelen die bewegen): op de telefoon pas binnen 30 m, en niet in de spiegeling van de rivier (hij ligt onder water in het zwembad)
    // (13-12) en de ± 50 onderdelen die niet zelf bewegen (huis, lamellen) samen als één stijf ding; wat de animatie draait (borstels, wielen, rupsen) elk apart stijf
    const robot = dom.groep.children.find((c) => c.getObjectByName?.("bodemplaat")); if (robot) { const ver = telefoon && lod;
      if (samen) { const anim = new Set((robot.userData.clips ?? []).flatMap((c) => c.tracks.map((t) => t.name.split(".")[0]))); robot.traverse((o) => { if (o !== robot && anim.has(o.name)) registreer(o, { soort: "stijf" }); }); }
      if (samen) registreer(robot, ver ? { soort: "stijf", af: 30 } : { soort: "stijf" }); else if (ver) registreer(robot, { soort: "ver", af: 30 }); if (ver) robot.traverse((o) => o.layers.disable(3 /* SPIEGEL, src/water.js */)); }
    W.bundel = bundel(scene, { telefoon, wortels: [dom.groep, W.tafel].filter(Boolean), camera, samen, herhaling: inst ? 12 : Infinity, afKlein: telefoon && lod ? 60 : Infinity, af: telefoon && lod ? 200 : Infinity /* grote dingen (huizen) in een 5× grotere wereld */, zelfdeMat: !q.has("matoud") /* (13-12) kopieën van hetzelfde materiaal samen */, schaduwApart: !q.has("schaduwapartoud") /* (13-12) per vak één mesh alleen voor de schaduw */, binnen: telefoon && lod && !q.has("binnenoud") ? { test: (p) => dom.binnen(p), af: 16, maat: 3 } : null /* (13-12) inrichting pas binnen 16 m */, spiegelAf: lod, geenTransmissie: telefoon && lod }); } }
// (hotfix 13-12, Bob: "na Start een minuut niets") Alle shaders vooraf maken, nog achter het laadscherm. Wat op het startscherm niet in beeld was
// (de inrichting binnen, lichte versies, schaduwmeshes, wat de bundel verbergt) werd anders pas bij Start gemaakt, allemaal tegelijk.
// compileAsync wacht op KHR_parallel_shader_compile als de browser dat kan; anders gebeurt het hier in één keer. ?geenvooraf_shaders: zonder (meten).
// (Bob 17-12, meting: steigertalk 50 -> 26 fps) Elk kledingstuk, haar en oog van een mens had een eigen geraamte (zo maakt de glTF-lader het),
// terwijl ze dezelfde botten gebruiken: ± 85 geraamtes waarvan elk beeld de botmatrices berekend en naar de videokaart gestuurd werden. Nu delen
// meshes met dezelfde botten en dezelfde rusthouding één geraamte. Zelfde beweging, ± 6 in plaats van 85. ?skeldeeloud: zoals eerst.
if (!new URLSearchParams(location.search).has("skeldeeloud")) { const per = new Map(); let gedeeld = 0;
  // Verschillen de rusthoudingen (boneInverses) alleen door één vaste verschuiving C (de mesh stond bij het maken ergens anders), dan kan het ook:
  // de mesh krijgt bindMatrix' = C · bindMatrix, en de botten van het gedeelde geraamte (boneInverse_A · C = boneInverse_B voor elk bot).
  const Mi = new THREE.Matrix4(), C = new THREE.Matrix4(), Ci = new THREE.Matrix4(), gelijk = (a, b, e = 1e-4) => a.elements.every((v, j) => Math.abs(v - b.elements[j]) < e * Math.max(1, Math.abs(v)));
  const verschil = (A, B) => { C.copy(A.boneInverses[0]).invert().multiply(B.boneInverses[0]); for (let i = 1; i < A.bones.length; i++) { Ci.copy(A.boneInverses[i]).invert().multiply(B.boneInverses[i]); if (!gelijk(Ci, C)) return null; } return C.clone(); };
  scene.traverse((o) => { if (!o.isSkinnedMesh || !o.skeleton?.bones.length) return; const k = o.skeleton.bones[0].uuid + ":" + o.skeleton.bones.length, l = per.get(k) ?? []; per.set(k, l);
    let gevonden = null, D = null; for (const s of l) { if (!s.bones.every((b, i) => b === o.skeleton.bones[i])) continue; D = verschil(s, o.skeleton); if (D) { gevonden = s; break; } }
    if (gevonden) { if (gevonden !== o.skeleton) { o.bind(gevonden, D.multiply(o.bindMatrix)); gedeeld++; } } else l.push(o.skeleton); });
  W.gedeeldeGeraamtes = gedeeld; }
// (Bob 15-12, meting op zijn iPhone: "bundel 548" gaf in het spel een hapering van 5 s) Eerst 2,8 s spel-tijd stil vooruitrekenen, zonder beeld:
// dan staat alles wat stil staat stil (de bundel wacht 2 s op stilstand) en wordt er nog achter het laadscherm in één keer gebundeld.
{ const oud = [spel.vasteDt, spel.geenBeeld]; spel.vasteDt = 0.05; spel.geenBeeld = true; for (let i = 0; i < 56; i++) { try { lusBeeld("test"); } catch (e) { console.warn("vooruit:", e.message); break; } } spel.vasteDt = oud[0]; spel.geenBeeld = oud[1]; }
meetFase("bundel"); if (!new URLSearchParams(location.search).has("geenvooraf_shaders") && !window.__zonderBeeld) { const t0 = performance.now(); try { scene.updateMatrixWorld(true); await renderer.compileAsync(scene, camera); } catch (e) { console.warn("shaders vooraf:", e.message); } W.shaderMs = Math.round(performance.now() - t0); }
meetFase("shaders");
// (Bob 15-12) Op de iPhone (Metal) maakt de browser per shader ook nog een "pipeline" bij de eerste keer TEKENEN, en gaan texturen pas bij de eerste
// keer tekenen naar de videokaart: in het startscherm bevroor het 25 s, en Start duurde 6 s. Daarom hier één keer alles tekenen (ook wat verborgen,
// ver weg of buiten beeld is), met de schaduwkaart en de spiegeling erbij, maar in een vak van 1 pixel (dus bijna geen werk voor de pixels).
if (!new URLSearchParams(location.search).has("geenwarm") && !window.__zonderBeeld) { meetFase("warm"); const t0 = performance.now(); const terug = [];
  try { scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) { terug.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; } });
    renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); zon.shadow.needsUpdate = true; renderer.render(scene, camera);
    for (let i = 0; i < 3; i++) water.stap(0); renderer.setRenderTarget(null); scope.opwarmen(); }   // ook de shaders van de livescope (src/livescope-gl.js)
  catch (e) { console.warn("warm tekenen:", e.message); }
  finally { for (const [o, v, f] of terug) { o.visible = v; o.frustumCulled = f; } renderer.setScissorTest(false); renderer.setScissor(0, 0, innerWidth, innerHeight); }
  W.warmMs = Math.round(performance.now() - t0); }
$("#laden").hidden = true; $("#menu").hidden = false; meetStartscherm(renderer, { shaderMs: W.shaderMs ?? null, warmMs: W.warmMs ?? null, bundel: W.bundel?.rapport?.().wachtend ?? null, beeld: beeld.keuze ?? null, telefoon });
// (13-12) nu pas wat later mocht: één tegelijk, met even rust ertussen, zodat het startscherm soepel blijft (W.laterKlaar = true als alles er is)
(async () => { for (const [naam, f] of LATER) { await new Promise((ok) => setTimeout(ok, 400)); try { await f(); } catch (e) { console.warn("later:", naam, e.message); } } W.laterKlaar = true; })();
window.__spel = { hoofdlampBelly, beeld, hengelTop: () => { hengel.g.updateMatrixWorld(true); return hengel.g.visible && kant.top ? [hengel.g.position.clone(), kant.top.clone()] : null; }, scene, geluid, knoppen, ring, lus, wimH, wimHengels, C, renderer, uitstappen, eigenBoot, mhR, mhL, aasgedrag, get drilB() { return drilB; }, bodycam, piloot, chirp, kiesSpeler, get dave() { return C.dave; }, get wim() { return C.wim; }, vb, kippen, zon, THREE, spel, W, start, belly, dr, rat, kant, loop, cam, invoer, dril, get peppie() { return peppie; }, get cocks() { return cocks; }, get rest() { return rest; }, get spelerNaam() { return spelerNaam; }, scope, camera, stapDril, MISSIES };
if (new URLSearchParams(location.search).has("gpu-proef")) gpuProef = (await import("./gpuproef.js")).maakGpuProef({ renderer, water, bomen, W, meld: meetMeld, fase: meetFase });   // (Bob 16-12) waar zit de videokaart vol?
// (Bob 16-12) ook zonder adres: 5 keer snel op het versienummer tikken zet de gpu-proef aan voor deze keer spelen (na Start). Geen tekst in beeld.
addEventListener("versie5tik", async () => { if (gpuProef) return; gpuProef = (await import("./gpuproef.js")).maakGpuProef({ renderer, water, bomen, W, meld: meetMeld, fase: meetFase }); meetFase("gpu-proef aan (5 tikken)"); if (navigator.vibrate) navigator.vibrate(30); });   // de tikken telt src/bijwerken.js
requestAnimationFrame(lus);
