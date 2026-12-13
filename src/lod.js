// Lichte versies voor op afstand (snelheidsronde 13-12, plan-snelheid stap 6). Alleen op de telefoon (src/main.js); de pc houdt altijd het volle model.
// Een lichte versie (<naam>.ver.glb, tools/lod/maak.mjs) heeft minder driehoeken en GEEN texturen: hij krijgt de materialen van het volle model
// (op naam), dus kost hij geen extra download voor texturen en geen extra textuurgeheugen, en dag/nacht en kleuren gaan vanzelf mee.
// Wisselen gebeurt alleen tijdens het tekenen van het gewone beeld (voor/na om renderer.render, zoals "binnen" in src/bundel.js): het spel
// zelf, de bundel, de botsingen en de wachters zien altijd het volle model. Dichterbij dan `af` meter verandert er dus niets.
import { laadGlb } from "./lader.js";

const lijst = [], weg = [];

/** houder: wat beweegt (auto, maaier, meubel); bron: het volle model daarin (of de houder zelf); pad: assets-pad van het volle model; af: meter. */
export async function lichteVersie(houder, bron, pad, af) {
  const g = await laadGlb(pad.replace(/\.glb$/, ".ver.glb")), l = g.scene.clone(true), mats = new Map();
  bron.traverse((o) => { if (o.isMesh && !mats.has(o.material?.name)) mats.set(o.material?.name, { m: o.material, cast: o.castShadow, recv: o.receiveShadow }); });
  l.traverse((o) => { if (!o.isMesh) return; const k = mats.get(o.material?.name); if (k) { o.material = k.m; o.castShadow = k.cast; o.receiveShadow = k.recv; } else { o.castShadow = true; o.receiveShadow = true; } });
  if (bron !== houder) { l.position.copy(bron.position); l.quaternion.copy(bron.quaternion); l.scale.copy(bron.scale); }
  l.name = "lod-ver"; l.visible = false; l.userData.bundelEigen = true; l.traverse((o) => { o.userData.bundelEigen = true; }); houder.add(l);
  lijst.push({ houder, l, af2: af * af }); return l;
}

const p = { x: 0, y: 0, z: 0 };
/** Vlak voor renderer.render(scene, camera): ver weg het volle model even verbergen en de lichte versie tonen. */
export function lodVoor(camera) { const c = camera.matrixWorld.elements;
  for (const e of lijst) { if (!e.houder.parent) continue; const h = e.houder.matrixWorld.elements, dx = h[12] - c[12], dy = h[13] - c[13], dz = h[14] - c[14];
    if (dx * dx + dy * dy + dz * dz < e.af2) continue; let zichtbaar = false;
    for (const k of e.houder.children) if (k !== e.l && k.visible) { k.visible = false; weg.push(k); zichtbaar = true; }
    if (zichtbaar) { e.l.visible = true; weg.push(e); } } }
/** Vlak na renderer.render: alles terug zoals het spel het had. */
export function lodNa() { for (const k of weg) { if (k.l) k.l.visible = false; else k.visible = true; } weg.length = 0; }
export const lodRapport = () => ({ lod: lijst.length });
