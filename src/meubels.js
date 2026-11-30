// De meubels van het domein als echte modellen (assets/meubels, zie bronnen.json; gemaakt met tools/meubels/bouw.sh):
// stoelen, tafeltjes, parasols, emmers, prullenbak, krukje, potplanten, ligbedden, banden. Het domein bouwt elk meubel
// eerst uit vormen (reserve); hier komt het model erin en gaat de reserve uit. Kleur = de kleur van dat ene meubel.
import * as THREE from "three";

const BESTAND = { curver: "spullen/curver-handy-50l.glb", krat: "drank/heineken-krat.glb" };
const KLEURBAAR = new Set(["kunststofstoel", "klapstoel", "adirondack", "tafeltje", "emmer"]);

export async function plaatsMeubels(meubels) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import("../lib/three-addons.js"), import("../lib/meshopt_decoder.mjs")]);
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), model = {};
  await Promise.all([...new Set(meubels.map((m) => m.soort))].map(async (s) => {
    try { model[s] = (await L.loadAsync(`assets/${BESTAND[s] ?? `meubels/${s}.glb`}?v=${window.VERSIE ?? ""}`)).scene; } catch (e) { console.warn("meubel ontbreekt", s, e); } }));
  const kleuren = {};
  for (const { g, soort, kleur } of meubels) {
    const bron = model[soort]; if (!bron) continue;
    const m = bron.clone(true);
    m.traverse((o) => { if (!o.isMesh) return; if (o.material?.name === "onzichtbaar") { o.visible = false; return; }   /* botsvorm onzichtbaar (R5; kuipfauteuil, lokaal 1-12) */ o.castShadow = true; o.receiveShadow = true;
      if (kleur && KLEURBAAR.has(soort)) { const k = soort + kleur; o.material = (kleuren[k + o.material.uuid] ??= (() => { const c = o.material.clone(); c.color.set(kleur); return c; })()); } });
    for (const c of g.children) c.visible = false;   // de reserve uit
    g.add(m);
  }
}
