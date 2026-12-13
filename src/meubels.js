// De meubels van het domein als echte modellen (assets/meubels, zie bronnen.json; gemaakt met tools/meubels/bouw.sh):
// stoelen, tafeltjes, parasols, emmers, prullenbak, krukje, potplanten, ligbedden, banden. Het domein bouwt elk meubel
// eerst uit vormen (reserve); hier komt het model erin en gaat de reserve uit. Kleur = de kleur van dat ene meubel.
import { laadGlb } from "./lader.js";

const BESTAND = { curver: "spullen/curver-handy-50l.glb", krat: "drank/heineken-krat.glb" };
// (13-12, snelheidsronde stap 6) Lichte versie voor op afstand (tools/lod/maak.sh: 15 % van de driehoeken, dezelfde texturen). Alleen op de telefoon;
// src/main.js meldt hem bij de bundel aan ("ver" met "licht": verder dan 8 m de lichte, dichterbij het volle model). De potplanten hadden 88.000 en 42.000 driehoeken.
const VER = new Set(["plant-groot", "plant-pot"]);
const KLEURBAAR = new Set(["kunststofstoel", "klapstoel", "adirondack", "tafeltje", "emmer", "kuipfauteuil" /* de grijze op de middelste steiger (Bob 5-12); de groene bij het zwembad hebben geen kleur en blijven groen */]);

export async function plaatsMeubels(meubels, { licht = false } = {}) {
  const model = {}, ver = {};
  await Promise.all([...new Set(meubels.map((m) => m.soort))].map(async (s) => {
    try { model[s] = (await laadGlb(BESTAND[s] ?? `meubels/${s}.glb`)).scene; } catch (e) { console.warn("meubel ontbreekt", s, e); }
    if (licht && VER.has(s)) try { ver[s] = (await laadGlb(`meubels/${s}.ver.glb`)).scene; } catch (e) { console.warn("lichte versie ontbreekt", s, e); } }));
  const kleuren = {};
  for (const { g, soort, kleur } of meubels) {
    const bron = model[soort]; if (!bron) continue;
    const m = bron.clone(true);
    m.traverse((o) => { if (!o.isMesh) return; if (o.material?.name === "onzichtbaar") { o.visible = false; return; }   /* botsvorm onzichtbaar (R5; kuipfauteuil, lokaal 1-12) */ o.castShadow = true; o.receiveShadow = true;
      if (kleur && KLEURBAAR.has(soort)) { const k = soort + kleur; o.material = (kleuren[k + o.material.uuid] ??= (() => { const c = o.material.clone(); c.color.set(kleur); return c; })()); } });
    for (const c of g.children) c.visible = false;   // de reserve uit
    g.add(m);
    if (ver[soort]) { const l = ver[soort].clone(true); l.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); l.visible = false; l.name = "lod-ver"; g.add(l); m.userData.lodVer = l; }
  }
}
