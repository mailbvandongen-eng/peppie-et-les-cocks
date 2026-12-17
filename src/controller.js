// Losse controllers (Bob 30-11): een PlayStation-, Xbox- of telefooncontroller (Backbone, Razer Kishi, GameSir) via de
// Gamepad-API van de browser, ook in Safari op de iPhone. Alle merken gebruiken dezelfde "standaard"-indeling; het schema
// staat in tools/besturing.md. Zodra je de controller gebruikt, verdwijnen de joystick en de vechtknoppen van het scherm
// (de knoppen voor de actie van het moment blijven staan: die laten zien wat ✕ en ○ nu doen).
import { wijzigingenPad, updateTegel } from "./bijwerken.js";   /* (Bob §6) het wijzigingen-scherm en de tegel "Nieuwe versie" */
const DOOD = 0.18;   // speling van de sticks
const as = (v) => (Math.abs(v) < DOOD ? 0 : (v - Math.sign(v) * DOOD) / (1 - DOOD));

// (Bob 4-12) Met de controller verdwijnen ÁLLE knoppen uit beeld (index.html: body.pad). Wat anders alleen met een schermknop kan
// (dag/nacht, spullen zoeken, scorebord, weergave, naar het hoofdmenu), staat in een klein controllermenu onder ≡ (Start):
// kiezen met het kruis of de stick, A = kiezen, B of ≡ = dicht. Alleen iconen, geen tekst. Op het startscherm start A het spel.
export function maakController({ invoer, cam, klem, acties, menuItems = () => [], icoon = null }) {
  const vorig = new Map(); let actief = 0;
  const M = { open: false, i: 0, el: null, items: [] };
  function tekenMenu() {
    if (!M.el) { M.el = document.createElement("div"); M.el.id = "padMenu"; M.el.hidden = true; document.body.appendChild(M.el); }
    M.el.innerHTML = M.items.map((it, i) => `<div class="tegel${i === M.i ? " focus" : ""}${it.nieuw ? " nieuw" : ""}" aria-label="${it.naam}">${icoon ? icoon(it.icoon) : it.naam}</div>`).join(""); }
  function openMenu() { M.items = [updateTegel(), ...menuItems()].filter((it) => it && (it.kan?.() ?? true)); if (!M.items.length) return; M.open = true; M.i = 0; tekenMenu(); M.el.hidden = false;
    invoer.padX = invoer.padY = 0; invoer.A = invoer.B = invoer.op = invoer.neer = false; }
  function sluitMenu() { M.open = false; if (M.el) M.el.hidden = true; }
  addEventListener("gamepadconnected", () => { actief = 3; document.body.classList.add("pad"); });
  addEventListener("gamepaddisconnected", () => { if (![...(navigator.getGamepads?.() ?? [])].some(Boolean)) { document.body.classList.remove("pad"); invoer.padX = invoer.padY = 0; } });
  addEventListener("pointerdown", () => { if (M.open) sluitMenu(); if (actief) { actief = 0; document.body.classList.remove("pad"); } }, true);   // tik je op het scherm, dan zijn de schermknoppen er weer
  return {
    get aan() { return actief > 0; },
    get menuOpen() { return M.open; },
    /** elk beeld: de controller uitlezen */
    stap(dt) {
      const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; if (!pads.length) return;
      const g = pads[0], knop = (i) => !!g.buttons[i]?.pressed, oud = vorig.get(g.index) ?? [], nu = g.buttons.map((b) => b.pressed); vorig.set(g.index, nu);
      const druk = (i) => nu[i] && !oud[i];   // net ingedrukt
      // (Bob §6) "Wat is er nieuw": zolang het open is, gaat de controller alleen daarheen (← → kiezen, A = doen, B of ≡ = dicht, ↑ ↓ = schuiven)
      { const wz = wijzigingenPad(); if (wz) { if (druk(14)) wz.beweeg(-1); if (druk(15)) wz.beweeg(1); if (druk(12)) wz.schuif(-80); if (druk(13)) wz.schuif(80);
        const sy = as(g.axes[1] ?? 0); if (sy) wz.schuif(sy * dt * 600);
        if (druk(0)) wz.doe(); else if (druk(1) || druk(9)) wz.sluit(); invoer.padX = invoer.padY = 0; actief = 1; document.body.classList.add("pad"); return; } }
      // het controllermenu: zolang het open is, gaat de controller alleen naar het menu
      if (M.open) { const n = M.items.length, sx = as(g.axes[0] ?? 0); M.stick = (M.stick ?? 0) - dt;
        let stap = druk(15) || druk(13) ? 1 : druk(14) || druk(12) ? -1 : 0; if (!stap && Math.abs(sx) > 0.6 && M.stick <= 0) { stap = Math.sign(sx); M.stick = 0.3; }
        if (stap) { M.i = (M.i + stap + n) % n; tekenMenu(); }
        if (druk(0)) { const it = M.items[M.i]; sluitMenu(); it?.doe(); } else if (druk(1) || druk(9)) sluitMenu();
        actief = 1; document.body.classList.add("pad"); return; }
      // (Bob 4-12) het fotoboekje van de onthaakmat: → of A = volgende foto, ← = vorige, B of ≡ = dicht
      { const bk = acties.boek?.(); if (bk) { if (druk(15) || druk(0)) bk.blader(1); else if (druk(14)) bk.blader(-1); else if (druk(1) || druk(9)) bk.sluit();
        invoer.padX = invoer.padY = 0; actief = 1; document.body.classList.add("pad"); return; } }
      // (Bob 5-12) het startscherm: het kruis (of de stick) kiest tussen Kies karakter en Spelen, en in de lijst met karakters;
      // A = doen (kiezen, de lijst openen of spelen), B = de lijst dicht, ≡ = spelen (of de lijst dicht)
      { const sm = acties.startscherm?.(); if (sm) { const sx = as(g.axes[0] ?? 0), sy = as(g.axes[1] ?? 0); M.stick = (M.stick ?? 0) - dt;
        let dx = druk(15) ? 1 : druk(14) ? -1 : 0, dy = druk(13) ? 1 : druk(12) ? -1 : 0;
        if (!dx && !dy && M.stick <= 0 && Math.max(Math.abs(sx), Math.abs(sy)) > 0.6) { if (Math.abs(sx) > Math.abs(sy)) dx = Math.sign(sx); else dy = Math.sign(sy); M.stick = 0.3; }
        if (Math.max(Math.abs(sx), Math.abs(sy)) < 0.3) M.stick = 0;
        actief = 1; document.body.classList.add("pad");
        if (dx || dy) sm.beweeg(dx, dy); if (druk(0)) sm.doe(); else if (druk(9)) sm.start(); else if (druk(1)) sm.terug(); sm.teken(); return; } }
      if (acties.opStart?.() && (druk(0) || druk(9))) { acties.start?.(); actief = 1; document.body.classList.add("pad"); return; }   // op het startscherm: A of ≡ = Spelen
      // linkerstick: lopen / sturen (omhoog = vooruit)
      const lx = as(g.axes[0] ?? 0), ly = as(g.axes[1] ?? 0); invoer.padX = lx; invoer.padY = -ly;
      // rechterstick: rondkijken (of de sonar draaien in de bellyboat met de scope)
      const rx = as(g.axes[2] ?? 0), ry = as(g.axes[3] ?? 0);
      if (rx || ry) { if (acties.sonar?.()) invoer.sonarSleep += rx * dt * 1.2; else { cam.yaw -= rx * dt * 2.4; cam.pitch = klem(cam.pitch + ry * dt * 1.4, -0.2, 1.2); } cam.sleep = 1; }
      // knoppen (standaardindeling): 0 ✕/A, 1 ○/B, 2 □/X, 3 △/Y, 4 L1, 5 R1, 6 L2, 7 R2, 8 Share/Select, 9 Options/Start, 10 L3, 11 R3, 12-15 kruistoetsen
      const anders = (...i) => i.some((k) => !!nu[k] !== !!oud[k]);   // alleen bij een wijziging overschrijven, anders werken de schermknoppen niet meer
      if (anders(0, 7)) invoer.A = knop(0) || knop(7); if (druk(0) || druk(7)) invoer.Atik = true;   // ✕ = de actie (instappen, werpen, aanslaan …); R2 vasthouden = indraaien
      if (anders(1)) invoer.B = knop(1); if (druk(1)) invoer.Btik = true;                         // ○ = de tweede actie (uitstappen, proosten …)
      if (druk(2)) invoer.slaTik = true; if (druk(3)) invoer.schopTik = true;      // □ = slaan, △ = schoppen
      if (anders(5, 12)) invoer.op = knop(5) || knop(12); if (anders(4, 13)) invoer.neer = knop(4) || knop(13);          // R1 / ↑ = aas omhoog, L1 / ↓ = aas omlaag
      invoer.padRen = knop(6) || knop(10);                                         // L2 of L3 vasthouden = rennen
      if (druk(14)) acties.slip?.(-0.1); if (druk(15)) acties.slip?.(0.1);
      if (druk(4)) acties.meter?.();                                               // (Bob 16-12) L1 = de meter van Wim (alleen Wim, vrij rondlopen en steigertalk; doet anders niets)
      if (druk(5)) acties.cobra?.();                                               // (Bob 7-12) R1 = een cobra gooien (alleen Bob, vrij rondlopen; doet anders niets)          // ← → = slip losser / vaster
      if (druk(8)) acties.weergave?.(); if (druk(9)) openMenu(); if (druk(16) || druk(17)) acties.talk?.();   // Share = weergave, Options = menu, PS/touchpad = steigertalk
      if (druk(11)) cam.pitch = 0.28;                                              // R3 = camera recht
      if (lx || ly || rx || ry || nu.some(Boolean)) { actief = 1; document.body.classList.add("pad"); }
    },
  };
}
