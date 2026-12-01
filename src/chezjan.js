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

export async function maakChezJan({ scene, W, geluid, laad }) {
  const g = await laad("spullen/kip-cashew.glb"); const model = g.scene; model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const borden = [];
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
    W.bewoners.serveer(loop, () => { b.userData.neer = true; b.position.copy(opTafel); b.rotation.y = Math.random() * 6.28; geluid.speel("fles-neer", { gain: 0.5, rate: 0.8 }); borden.push(b); while (borden.length > 3) borden.shift().removeFromParent(); });
  }
  el.addEventListener("click", (e) => { const k = e.target.closest("button"); if (!k) return; el.hidden = true; if (k.dataset.g && wacht) { geluid.speel("bel", { gain: 0.5 }); serveer(wacht); } wacht = null; });   // wat je ook kiest: kip cashew met witte rijst
  return {
    /** Het belletje: de kaart open. */
    bel(plek) { geluid.speel("bel", { gain: 0.7 }); if (W.bewoners?.bezig) return; wacht = plek.clone(); el.hidden = false; },
    get open() { return !el.hidden; },
    borden,
    /** (voor de test) een gerecht kiezen */
    __kies(i = 0) { const k = el.querySelectorAll("button[data-g]")[i]; k?.click(); },
  };
}
