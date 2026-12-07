// Het wedstrijdje (Bob 4-12, "bouw 11"): wie vangt vandaag de grootste? Elke vangst gaat via steigertalk naar de server
// (server/steigertalk.mjs: per kamer per dag de grootste vis van elke speler); de stand komt bij iedereen terug. Met de beker
// bovenin (naast de loep) open en sluit je het bord: per speler zijn grootste vis van vandaag, de grootste bovenaan met een gouden
// beker. Pakt iemand de leiding, dan klinkt er een proost en springt de beker even op (geen melding in beeld: die vraagt eerst Bobs akkoord). Zonder verbinding (alleen spelen) houdt het
// spel je eigen vangsten van vandaag bij in de browser.
const NAAM = { paul: "Paul", dave: "Dave", bob: "Bob", wim: "Wim" };
const BEWAAR = "peppie-score";
const vandaag = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);   // wat van de server komt, nooit als html
const tekstLengte = (m) => (m >= 1 ? `${m.toFixed(2).replace(".", ",")} m` : `${Math.round(m * 100)} cm`);

/** knop = de bekerknop, bord = het paneel; geluid (speel), meld(tekst, sec), samen = () => W.samen. */
export function maakScorebord({ knop, bord, geluid, meld, samen }) {
  let stand = { dag: vandaag(), lijst: {} }, eigen = { dag: vandaag(), lijst: {} }, leider = null;
  try { const b = JSON.parse(localStorage.getItem(BEWAAR) ?? "null"); if (b?.dag === vandaag()) eigen = b; } catch {}
  /** Wat het bord toont: de stand van de server, aangevuld met je eigen vangsten als je niet verbonden bent. */
  const lijst = () => { const l = { ...(samen()?.verbonden && stand.dag === vandaag() ? stand.lijst : {}) };
    if (!samen()?.verbonden) for (const [n, v] of Object.entries(eigen.dag === vandaag() ? eigen.lijst : {})) if (!(l[n]?.m >= v.m)) l[n] = v;
    return Object.entries(l).map(([naam, v]) => ({ naam, ...v })).sort((a, b) => b.m - a.m); };
  function teken() {
    const l = lijst();
    bord.innerHTML = `<div class="kop">Grootste vis van vandaag</div>` + (l.length ? l.map((r, i) => `<div class="rij${i === 0 ? " eerste" : ""}"><span class="plek">${i === 0 ? "🏆" : i + 1}</span><span class="wie">${esc(NAAM[r.naam] ?? r.naam)}</span><span class="vis">${esc(r.vis)}</span><span class="m">${tekstLengte(+r.m || 0)}</span></div>`).join("") : `<div class="leeg">Nog niets gevangen</div>`);
    knop.classList.toggle("vol", l.length > 0); }
  /** Wie er nu bovenaan staat; is dat veranderd, dan even laten zien (niet bij het binnenkomen). */
  function kijkLeider(stil) { const l = lijst(), nieuw = l[0] ?? null;
    if (!stil && nieuw && (!leider || nieuw.naam !== leider.naam || nieuw.m > leider.m + 0.005)) { geluid?.speel?.("proost", { gain: 0.5 }); knop.classList.add("nieuw"); setTimeout(() => knop.classList.remove("nieuw"), 4000); }
    leider = nieuw ? { naam: nieuw.naam, m: nieuw.m } : null; }
  knop.addEventListener("pointerdown", (e) => { e.preventDefault(); bord.hidden = !bord.hidden; if (!bord.hidden) teken(); });
  bord.addEventListener("pointerdown", (e) => { e.preventDefault(); bord.hidden = true; });
  teken(); kijkLeider(true);
  return {
    /** De stand van de server (welkom: naam = null; anders wie er net een grotere ving). */
    vanServer(score, naam) { if (!score?.lijst) return; stand = score; if (!bord.hidden) teken(); else knop.classList.toggle("vol", lijst().length > 0); kijkLeider(naam === null); },
    /** Jouw vangst (naam = als wie je speelt, vis = { soort, lengte }); ook zonder verbinding. */
    eigen(naam, vis) { if (!vis?.soort || !(vis.lengte > 0)) return; if (eigen.dag !== vandaag()) eigen = { dag: vandaag(), lijst: {} };
      if (!(eigen.lijst[naam]?.m >= vis.lengte)) { eigen.lijst[naam] = { vis: vis.soort, m: +vis.lengte.toFixed(2) }; try { localStorage.setItem(BEWAAR, JSON.stringify(eigen)); } catch {} }
      if (!samen()?.verbonden) { if (!bord.hidden) teken(); kijkLeider(false); } },
    get lijst() { return lijst(); },
  };
}
