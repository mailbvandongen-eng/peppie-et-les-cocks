// Beeld: Vanzelf / Laag / Gewoon / Hoog (Bob 5-12, overgenomen uit Homo game: v4/src/engine/settings.js). Standaard "Vanzelf".
// Vanzelf kiest zelf: een telefoon krijgt "gewoon" (zoals het spel altijd was), een computer "hoog". Loopt het spel vijf tellen te traag
// (minder dan 24 beelden per seconde), dan gaat het een trap lager. Wordt bewaard in de browser (peppie-beeld); bijwerken wist het niet.
export const STANDEN = {
  // pixels: hoeveel schermpixels er hooguit getekend worden; schaduw: schaduwen aan of uit
  laag: { naam: "Laag", pixels: 0.75, schaduw: false, spiegelElke: 20 },   // (Bob 6-12 "op laag nog steeds traag") ook onder de schermresolutie, en de waterspiegeling maar af en toe
  gewoon: { naam: "Gewoon", pixels: 1.5, schaduw: true },
  hoog: { naam: "Hoog", pixels: 2, schaduw: true },
};
const SLEUTEL = "peppie-beeld";

/** renderer, scene; telefoon = aanraakscherm; snel = lichte teststand (?snel) die altijd voorgaat. */
export function maakBeeldstand({ renderer, scene, telefoon, snel = false }) {
  let keuze = "auto";
  try { const k = localStorage.getItem(SLEUTEL); if (k === "auto" || STANDEN[k]) keuze = k; } catch {}
  let vanzelf = telefoon ? "gewoon" : "hoog", traagT = 0, traagN = 0;
  const subs = [];
  const nu = () => (keuze === "auto" ? vanzelf : keuze);
  function pas() {
    if (snel) { renderer.setPixelRatio(0.5); renderer.shadowMap.enabled = false; for (const f of subs) f(nu()); return; }
    const s = STANDEN[nu()];
    renderer.setPixelRatio(Math.min(devicePixelRatio, keuze === "auto" ? Math.max(1, s.pixels) : s.pixels));   // Vanzelf gaat nooit onder de schermresolutie; alleen wie zelf Laag kiest
    // (Bob 5-12 "loopt vast na enkele minuten") Vanzelf zet de schaduw nooit uit: dat bouwt alle shaders tegelijk opnieuw en
    // laat een iPhone lang hangen, juist midden in het spel. Vanzelf zakt alleen in pixels; schaduw uit alleen als je zelf Laag kiest.
    const schaduw = keuze === "auto" ? true : s.schaduw;
    if (renderer.shadowMap.enabled !== schaduw) { renderer.shadowMap.enabled = schaduw; renderer.shadowMap.needsUpdate = true;
      scene.traverse((o) => { const m = o.material; if (m) for (const x of Array.isArray(m) ? m : [m]) x.needsUpdate = true; }); }   // schaduw aan/uit: shaders opnieuw
    for (const f of subs) f(nu());
  }
  pas();
  return {
    get keuze() { return keuze; }, get nu() { return nu(); },
    /** k = "auto", "laag", "gewoon" of "hoog" */
    zet(k) { if (k !== "auto" && !STANDEN[k]) return; keuze = k; traagT = traagN = 0; try { localStorage.setItem(SLEUTEL, k); } catch {} pas(); },
    /** Elk beeld de echte tijd sinds het vorige (s). Alleen tijdens het spelen, en niet in de testbrowser (die is altijd traag). */
    stap(echt, spelen) {
      if (keuze !== "auto" || vanzelf === "laag" || !spelen || navigator.webdriver) { traagT = traagN = 0; return; }
      if (echt > 0.5) { traagT = traagN = 0; return; }   // even weg geweest (ander tabblad): telt niet
      traagT += echt; traagN++;
      if (traagT > 5) { if (traagN / traagT < 24) { vanzelf = vanzelf === "hoog" ? "gewoon" : "laag"; pas(); } traagT = traagN = 0; } },
    /** (tests) doe alsof het spel te traag liep */
    teTraag() { if (keuze === "auto" && vanzelf !== "laag") { vanzelf = vanzelf === "hoog" ? "gewoon" : "laag"; pas(); } },
    opVerandering(f) { subs.push(f); },
  };
}
