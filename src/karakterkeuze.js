// Het startscherm (Bob 5-12): het gekozen karakter groot (het plaatje van zijn 3D-figuur en zijn naam), met de knoppen
// "Kies karakter" en "Spelen". Kies karakter opent een paneel met alle karakters (src/karakters.js, er komen er later meer):
// tik = kiezen en het paneel gaat dicht; dicht ook met een tik ernaast of met ✕. Met een controller (src/controller.js):
// het kruis of de stick kiest, A = doen, B = dicht, ≡ = spelen.
import { KARAKTERS, karakter, plaatje } from "./karakters.js";

/** kies(naam): wie je speelt; spelen(): het spel starten. */
export function maakKarakterKeuze({ kies, spelen }) {
  const $ = (q) => document.querySelector(q);
  const paneel = $("#karakterPaneel"), lijst = $("#spelers"), kiesKnop = $("#kiesKarakter"), spelenKnop = $("#spelen");
  const S = { focus: "spelen", i: 0 };
  lijst.innerHTML = "";
  for (const k of KARAKTERS) { const b = document.createElement("button"); b.type = "button"; b.dataset.speler = k.naam; b.innerHTML = '<img alt="" draggable="false"><b></b>';
    b.querySelector("img").src = plaatje(k.naam); b.querySelector("b").textContent = k.titel;
    b.addEventListener("click", () => { if (b.disabled || b.classList.contains("bezet")) return; kies(k.naam); sluit(); }); lijst.append(b); }
  const knoppen = () => [...lijst.querySelectorAll("button")];
  const isOpen = () => !paneel.hidden;
  function open() { paneel.hidden = false; S.i = Math.max(0, knoppen().findIndex((b) => b.classList.contains("aan"))); teken(); }
  function sluit() { paneel.hidden = true; S.focus = "kies"; teken(); }
  /** de keuze van de controller laten zien (alleen met een controller: body.pad) */
  function teken() { const open_ = isOpen();
    knoppen().forEach((b, i) => b.classList.toggle("focus", open_ && i === S.i));
    kiesKnop.classList.toggle("focus", !open_ && S.focus === "kies"); spelenKnop.classList.toggle("focus", !open_ && S.focus === "spelen");
    if (open_ && document.body.classList.contains("pad")) knoppen()[S.i]?.scrollIntoView?.({ block: "nearest" }); }
  kiesKnop.addEventListener("click", open);
  $("#karakterDicht").addEventListener("click", sluit);
  paneel.addEventListener("click", (e) => { if (e.target === paneel) sluit(); });   // tik naast het paneel
  addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen()) sluit(); });
  return {
    open, sluit, get open_() { return isOpen(); },
    /** het gekozen karakter laten zien */
    toon(naam) { const img = $("#gekozenImg"); if (img && !img.src.includes(`/${naam}.png`)) img.src = plaatje(naam); $("#gekozenNaam").textContent = karakter(naam)?.titel ?? naam;
      for (const b of knoppen()) b.classList.toggle("aan", b.dataset.speler === naam); },
    /** voor de controller (src/controller.js acties.startscherm) */
    pad: {
      beweeg(dx, dy) { if (!isOpen()) { S.focus = dx > 0 || dy > 0 ? "spelen" : "kies"; return; }
        const l = knoppen(), kol = Math.max(1, l.filter((b) => b.offsetTop === l[0].offsetTop).length);   // hoeveel naast elkaar passen
        S.i = Math.max(0, Math.min(l.length - 1, S.i + dx + dy * kol)); },
      doe() { if (isOpen()) { knoppen()[S.i]?.click(); return; } if (S.focus === "kies") open(); else spelen(); },
      terug() { if (isOpen()) sluit(); },
      start() { if (isOpen()) sluit(); else spelen(); },
      teken,
    },
  };
}
