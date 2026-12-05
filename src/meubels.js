// De meubels van het domein als echte modellen (assets/meubels, zie bronnen.json; gemaakt met tools/meubels/bouw.sh):
// stoelen, tafeltjes, parasols, emmers, prullenbak, krukje, potplanten, ligbedden, banden. Het domein bouwt elk meubel
// eerst uit vormen (reserve); hier komt het model erin en gaat de reserve uit. Kleur = de kleur van dat ene meubel.
import { laadGlb } from "./lader.js";

const BESTAND = { curver: "spullen/curver-handy-50l.glb", krat: "drank/heineken-krat.glb" };
const KLEURBAAR = new Set(["kunststofstoel", "klapstoel", "adirondack", "tafeltje", "emmer", "kuipfauteuil" /* de grijze op de middelste steiger (Bob 5-12); de groene bij het zwembad hebben geen kleur en blijven groen */]);

export async function plaatsMeubels(meubels) {
  const model = {};
  await Promise.all([...new Set(meubels.map((m) => m.soort))].map(async (s) => {
    try { model[s] = (await laadGlb(BESTAND[s] ?? `meubels/${s}.glb`)).scene; } catch (e) { console.warn("meubel ontbreekt", s, e); } }));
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
