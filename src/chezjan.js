// Chez Jan et Nicole (Bob 1-12): rinkel het belletje op de picknicktafel, kies uit een uitgebreide kaart, en Jan komt
// mankend aanlopen met je bord. Wat je ook kiest: het is altijd kip cashew met witte rijst.
// Het bord: "Singapore Chicken Rice" van VDOFX (Sketchfab, CC BY), alleen het bord met rijst en kip (tools/chezjan/).
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const KAART = [
  ["Entrées", [["Soupe à l'oignon gratinée", 8.5], ["Escargots de Bourgogne (6)", 12], ["Foie gras maison, confiture de figues", 16], ["Salade de chèvre chaud", 11]]],
  ["Plats", [["Confit de canard, pommes sarladaises", 22], ["Magret de canard au miel", 24], ["Sandre de la Lot, beurre blanc", 21], ["Silure grillé façon Paul", 19], ["Cassoulet du Sud-Ouest", 20], ["Entrecôte frites", 23], ["Kip cashew met witte rijst", 14.5]]],
  ["Desserts", [["Pruneaux d'Agen à l'armagnac", 9], ["Crème brûlée", 8], ["Tarte aux noix", 8.5], ["Fromages de la région", 10]]],
];

export async function maakChezJan({ scene, W, geluid, laad, wim = () => null, speler = () => null }) {
  const g = await laad("spullen/kip-cashew.glb"); const model = g.scene; model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const borden = [];
  // de salade (Bob 1-12, ref/salade-tafel.jpg): een grote witte kom midden op tafel, bij Wim; na het eten lepelt Wim hem leeg (ref/wim-lepelt.jpg)
  const [slaG, lepelG] = await Promise.all([laad("spullen/slabak.glb"), laad("spullen/lepel.glb")]);
  const bak = slaG.scene; bak.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); bak.visible = false; scene.add(bak);
  let sla = null; bak.traverse((o) => { if (o.isMesh && !/bowl/i.test(o.material?.name ?? "")) sla = o; });   // de sla (de kom zelf is "Bowl")
  const slaVol = sla ? { p: sla.position.clone(), s: sla.scale.clone() } : null;
  const lepel = lepelG.scene; lepel.traverse((o) => { if (o.isMesh) o.castShadow = true; }); lepel.visible = false; scene.add(lepel);
  const E = { t: 0, fase: "geen", hap: 0, haps: 12, cyclus: 0 };   // fase: geen, eten (de borden), lepelen (Wim), leeg
  const zetSla = (f) => { if (!sla) return; sla.scale.set(slaVol.s.x * (0.55 + 0.45 * f), slaVol.s.y * Math.max(0.02, f), slaVol.s.z * (0.55 + 0.45 * f)); sla.visible = f > 0.02; };
  // de kaart: een vel papier op het scherm, de gerechten als knoppen
  const el = document.createElement("div"); el.id = "chezKaart"; el.hidden = true;
  el.innerHTML = `<div class="papier"><h2>Chez Jan et Nicole</h2><p class="sub">Le Temple-sur-Lot</p>${KAART.map(([kop, rij]) => `<h3>${kop}</h3>${rij.map(([n, p]) => `<button data-g="${n}"><span>${n}</span><i>${p.toFixed(2).replace(".", ",")} €</i></button>`).join("")}`).join("")}<button class="dicht" aria-label="Sluiten">✕</button></div>`;
  document.body.appendChild(el);
  const stijl = document.createElement("style");
  stijl.textContent = `#chezKaart{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:#0006;pointer-events:auto}
#chezKaart[hidden]{display:none}
#chezKaart .papier{position:relative;width:min(92vw,420px);max-height:86vh;overflow:auto;padding:18px 20px 14px;border-radius:6px;background:#f6efe0 linear-gradient(#0000,#e9dfc8);color:#3a2a1c;font-family:Georgia,"Times New Roman",serif;box-shadow:0 8px 30px #000a}
#chezKaart h2{margin:0;text-align:center;font-size:24px;letter-spacing:.04em}#chezKaart .sub{margin:2px 0 8px;text-align:center;font-style:italic;font-size:13px;opacity:.75}
#chezKaart h3{margin:12px 0 4px;font-size:15px;text-transform:uppercase;letter-spacing:.12em;border-bottom:1px solid #3a2a1c44;padding-bottom:2px}
#chezKaart button[data-g]{display:flex;width:100%;justify-content:space-between;gap:10px;padding:7px 2px;border:0;background:none;color:inherit;font:inherit;font-size:15px;text-align:left;cursor:pointer;border-bottom:1px dotted #3a2a1c33}
#chezKaart button[data-g]:active{background:#3a2a1c14}#chezKaart button[data-g] i{font-style:normal;white-space:nowrap}
#chezKaart .dicht{position:absolute;right:8px;top:6px;border:0;background:none;font-size:20px;color:#3a2a1c;cursor:pointer}`;
  document.head.appendChild(stijl);
  let wacht = null;   // de speler die bestelde (plek), tot Jan het bord brengt
  function bord() { const b = model.clone(true); scene.add(b); return b; }
  function serveer(plek) {
    const jan = W.bewoners?.jan, tafel = W.tafel; if (!jan || !tafel) return;
    // het bord: in Jans hand, dan voor jou op tafel
    const b = bord(); const hand = jan.m.object.getObjectByName("DEF-handR"); const volg = () => { if (!b.parent || b.userData.neer) return; const p = jan.m.plek("DEF-handR"); b.position.copy(p).add(V(0, -0.02, 0)); b.rotation.set(0, jan.g.rotation.y, 0); requestAnimationFrame(volg); }; b.userData.neer = false; volg();
    // de plek op tafel: het dichtste punt op het blad bij jou
    tafel.updateMatrixWorld(true); const l = tafel.worldToLocal(plek.clone()); l.x = Math.max(-1.5, Math.min(1.5, l.x)); l.z = Math.max(-0.3, Math.min(0.3, l.z)); l.y = 0;
    const opTafel = tafel.localToWorld(l.clone()); const ray = new THREE.Raycaster(opTafel.clone().add(V(0, 2, 0)), V(0, -1, 0), 0, 3).intersectObject(tafel, true)[0]; opTafel.y = ray ? ray.point.y + 0.005 : (W.tafelBlad ?? opTafel.y + 0.76);
    const naast = opTafel.clone().add(plek.clone().sub(opTafel).setY(0).normalize().multiplyScalar(-0.2)); const loop = tafel.localToWorld(V(l.x, 0, l.z > 0 ? -1.15 : 1.15));   // Jan staat aan de overkant van de tafel
    W.bewoners.serveer(loop, () => {
      if (!bak.visible || E.fase === "leeg") {   // de slabak (vol) midden op tafel, aan Wims kant
        const zit = tafel.getObjectByName("zit-3"), zl = zit ? tafel.worldToLocal(zit.getWorldPosition(V())) : V(0.8, 0, 0); const bl = V(Math.max(-1.3, Math.min(1.3, zl.x)), 0, 0);
        const bw = tafel.localToWorld(bl.clone()); const r2 = new THREE.Raycaster(bw.clone().add(V(0, 2, 0)), V(0, -1, 0), 0, 3).intersectObject(tafel, true)[0]; bak.position.set(bw.x, r2 ? r2.point.y + 0.003 : bw.y + 0.76, bw.z); bak.visible = true; zetSla(1); }
      E.fase = "eten"; E.t = 0; E.hap = 0;
      b.userData.neer = true; b.position.copy(opTafel); b.rotation.y = Math.random() * 6.28; geluid.speel("fles-neer", { gain: 0.5, rate: 0.8 }); if (!E.heerlijk) { E.heerlijk = true; setTimeout(() => W.stem?.("wim-heerlijk", wim()?.g.position ?? b.position), 1300); }   /* (Bob 1-12) Wims echte "Oh, heerlijk." */ borden.push(b); while (borden.length > 3) borden.shift().removeFromParent(); });
  }
  el.addEventListener("click", (e) => { const k = e.target.closest("button"); if (!k) return; el.hidden = true; if (k.dataset.g && wacht) { geluid.speel("bel", { gain: 0.5 }); W.verzamel?.(); E.wachtJan = wacht.clone(); E.verzamelT = 0; } wacht = null; });   // eerst iedereen aan tafel, dan Jan (stap)   // wat je ook kiest: kip cashew met witte rijst
  /** Elk beeld: na het eten de borden leeg, en dan lepelt Wim de slabak leeg (alleen als Wim een bot is en aan tafel zit). */
  function stap(dt) {
    E.t += dt;
    if (E.wachtJan) { E.verzamelT += dt; if (W.allenAanTafel?.() || E.verzamelT > 30) { const p = E.wachtJan; E.wachtJan = null; serveer(p); } }   // allemaal aan tafel (of na een halve minuut): daar komt Jan
    if (E.fase === "leeg" && W.aanTafel && (E.naT = (E.naT ?? 0) + dt) > 12) { E.naT = 0; W.naarHuis?.(); }   // na het eten weer ieder zijns weegs
    if (E.fase === "eten" && E.t > 25) { for (const b of borden) b.traverse((o) => { if (o.isMesh && /rice|chicken/i.test(o.material?.name ?? "")) o.visible = false; }); E.fase = "lepelen"; E.t = 0; E.cyclus = 0; }   // de borden zijn leeg
    const w = wim();
    if (E.fase !== "lepelen" || !w || w === speler() || w.extern || !w.zit || !bak.visible) { lepel.visible = false; return; }
    // één hap: de lepel de bak in (scheppen), naar de mond, en terug
    E.cyclus += dt / 2.6; const k = E.cyclus % 1, fv = V(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y)), mond = (w.m.lippen?.() ?? w.m.plek("DEF-head").addScaledVector(fv, 0.11).add(V(0, 0.005, 0))).addScaledVector(fv, 0.01).add(V(0, -0.075, 0))   /* de hand: 1 cm vóór en 7,5 cm onder de lippen (m.lippen(), op het gezicht gemeten; eerst een vaste 12 cm vóór en 7 cm onder het hoofdbot) */, inBak = bak.position.clone().add(V(0, 0.07, 0));
    const naarMond = k < 0.25 ? 0 : k < 0.5 ? (k - 0.25) / 0.25 : k < 0.8 ? 1 : 1 - (k - 0.8) / 0.2, doel = inBak.clone().lerp(mond, naarMond * naarMond * (3 - 2 * naarMond));
    w.m.arm("R", doel, V(0, -1, 0)); const hand = w.m.plek("DEF-handR"); lepel.visible = true; lepel.position.copy(hand); lepel.lookAt(doel.clone().lerp(inBak, 0.4)); lepel.rotateY(Math.PI / 2);
    if (k < 0.25 && k + dt / 2.6 >= 0.25) geluid.speel("pellets-roeren", { gain: 0.12, rate: 1.4 });   // scheppen
    if (Math.floor(E.cyclus) > E.hap) { E.hap = Math.floor(E.cyclus); zetSla(1 - E.hap / E.haps); if (E.hap >= E.haps) { E.fase = "leeg"; lepel.visible = false; E.heerlijk = false; setTimeout(() => W.stem?.("rekening-120", W.tafel?.getWorldPosition(new THREE.Vector3()) ?? null), 1800); }   /* (Bob 1-12) de rekening: "120 euro, alsjeblieft" (echte opname) */ }
  }
  return {
    stap,
    get fase() { return E.fase; },
    get wachtOpJan() { return !!E.wachtJan; },
    /** (voor de test) */ __E: E,
    /** Het belletje: de kaart open. */
    bel(plek) { geluid.speel("bel", { gain: 0.7 }); if (W.bewoners?.bezig) return; wacht = plek.clone(); el.hidden = false; },
    get open() { return !el.hidden; },
    borden,
    /** (voor de test) een gerecht kiezen */
    __kies(i = 0) { const k = el.querySelectorAll("button[data-g]")[i]; k?.click(); },
  };
}
