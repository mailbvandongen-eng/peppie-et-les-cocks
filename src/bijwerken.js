// Versie, wijzigingen en bijwerken (Bob, vaste werkwijze §6; voorbeelden: sport-op-tv/app-update.js, Detect appMaintenance.ts).
//
//  - Het versienummer rechtsonder op het startscherm (#versie, tools/versie.mjs) is een knop: tikken opent "Wat is er nieuw" (src/wijzigingen.js).
//  - Na een update verschijnt dat scherm één keer vanzelf op het startscherm, met "Niet meer tonen". Nieuwe spelers krijgen het niet.
//  - Nieuwe versie online? Het spel kijkt in versie.json bij het openen, bij terugkomen in de app en elk halfuur. Is die anders dan
//    window.VERSIE: een oranje bolletje op de menuknop (#stop), bovenaan het startscherm "Nieuwe versie · bijwerken" en (met een controller)
//    een eerste tegel in het controllermenu. Niet terwijl je in de chat typt: dan pas als de chat dicht is.
//  - Nooit vanzelf herladen. Bijwerken gebeurt alleen na een tik: een nieuwe service worker (sw.js) die nog wacht, wordt eerst actief
//    gemaakt (bericht "nuBijwerken" → skipWaiting), dan laadt de pagina opnieuw (met ?bijgewerkt=<tijd>, zodat geen oude index.html uit
//    de gewone browsercache komt). localStorage (karakter, instellingen, spullen, score) blijft staan.
import { WIJZIGINGEN } from "./wijzigingen.js";

const $ = (s) => document.querySelector(s);
const GEZIEN = "peppie-wijzigingen-gezien", NOOIT = "peppie-wijzigingen-nooit";
const lees = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const schrijf = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const HALFUUR = 30 * 60 * 1000;
/** Het kenmerk van het bovenste (nieuwste) blok: verandert het, dan is er iets nieuws om te laten zien. */
export const nieuwsteId = () => (WIJZIGINGEN[0] ? `${WIJZIGINGEN[0].wanneer} · ${WIJZIGINGEN[0].titel}` : "");
// speelde deze telefoon al eerder? (vóór dit script schrijft) — alleen dan is er "een update" om te melden
const eerderGespeeld = (() => { try { return Object.keys(localStorage).some((k) => k.startsWith("peppie-")); } catch { return false; } })();

// de adresregel netjes: ?bijgewerkt weg na het bijwerken
{ const u = new URL(location.href); if (u.searchParams.has("bijgewerkt")) { u.searchParams.delete("bijgewerkt"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } }

const st = document.createElement("style");
st.textContent = `
#versie{pointer-events:none}
#menu:not([hidden])~#versie{pointer-events:auto;cursor:pointer;right:0;bottom:0;padding:16px max(10px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) 16px;font-size:12px;opacity:.7;color:var(--menuTekst,#fff);-webkit-tap-highlight-color:transparent;text-decoration:underline;text-decoration-color:#fff5;text-underline-offset:3px}
#stop.nieuw{overflow:visible}#stop.nieuw::after,#padMenu .tegel.nieuw::after{content:"";position:absolute;top:-3px;right:-3px;width:12px;height:12px;border-radius:50%;background:#f97316;box-shadow:0 0 0 2px #14201e}
#padMenu .tegel{position:relative}
#bijwerkKnop{font:inherit;font-size:15px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:8px 20px;border:0;border-radius:999px;background:#f97316;color:#14201e;cursor:pointer;box-shadow:0 3px 14px #0007;-webkit-tap-highlight-color:transparent;flex:none}
#bijwerkKnop::before{content:"";width:9px;height:9px;border-radius:50%;background:currentColor}#bijwerkKnop:active{transform:scale(.97)}#bijwerkKnop:disabled{opacity:.7}
#wijzigingen{position:fixed;inset:0;z-index:45;background:#0008;display:flex;align-items:flex-end;justify-content:center;animation:paneelIn .18s ease-out}
#wijzigingen .vel{width:min(100%,640px);max-height:min(88vh,600px);display:flex;flex-direction:column;background:var(--paneel,#14201ef5);color:var(--paneelTekst,#fff);border-radius:20px 20px 0 0;box-shadow:0 -6px 30px #0008;padding:10px max(16px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}
#wijzigingen .kop{display:flex;align-items:center;justify-content:space-between;padding:2px 2px 6px 4px}#wijzigingen .kop b{font-size:18px}
#wijzigingen .kop button{font:inherit;font-size:20px;width:44px;height:44px;border-radius:50%;border:0;background:var(--tegel,#ffffff12);color:inherit;cursor:pointer}
#wijzigingen .lijst{overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:0 4px 6px;touch-action:pan-y}
#wijzigingen section{padding:8px 0 6px;border-top:1px solid var(--tegelRand,#ffffff2e)}#wijzigingen section:first-child{border-top:0}
#wijzigingen h3{margin:0;font-size:16px;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px}#wijzigingen h3 small{font-weight:400;font-size:13px;opacity:.65}
#wijzigingen section:first-child h3 span{color:var(--geel,#f2c230)}
@media (prefers-color-scheme:light){#wijzigingen section:first-child h3 span{color:#8a6200}}
#wijzigingen ul{margin:4px 0 0;padding-left:20px;line-height:1.4;font-size:15px}#wijzigingen li{margin:3px 0}
#wijzigingen .voet{display:flex;align-items:center;gap:10px;padding-top:8px;border-top:1px solid var(--tegelRand,#ffffff2e)}
#wijzigingen .voet small{flex:1;opacity:.6;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media (max-width:440px){#wijzigingen .voet small{visibility:hidden}}
#wijzigingen .voet button{font:inherit;font-size:15px;font-weight:700;min-height:44px;padding:8px 18px;border-radius:999px;cursor:pointer;-webkit-tap-highlight-color:transparent}
#wzNooit{background:transparent;color:inherit;border:1.5px solid var(--knop2Rand,#ffffff66)}
#wzOk{background:var(--geel,#f2c230);color:#14201e;border:0}
body.pad #wijzigingen .voet button.focus{outline:3px solid #bff5d2;outline-offset:3px}
@media (orientation:landscape) and (max-height:520px){#wijzigingen .vel{max-height:94vh;width:min(100%,720px)}#wijzigingen ul{font-size:14px}}
`;
document.head.appendChild(st);

// ---------- het wijzigingen-scherm ----------
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
let wz = null, wzFocus = 0;
function bouwScherm() {
  if (wz) return wz;
  wz = document.createElement("div"); wz.id = "wijzigingen"; wz.hidden = true;
  wz.innerHTML = `<div class="vel" role="dialog" aria-modal="true" aria-labelledby="wzKop"><div class="kop"><b id="wzKop">Wat is er nieuw</b><button type="button" id="wzDicht" aria-label="Sluiten">✕</button></div>
<div class="lijst">${WIJZIGINGEN.map((w) => `<section><h3><span>${esc(w.titel)}</span><small>${esc(w.wanneer)}</small></h3><ul>${w.punten.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></section>`).join("")}</div>
<div class="voet"><small>versie ${esc(window.VERSIE_DATUM ?? "")}</small><button type="button" id="wzNooit">Niet meer tonen</button><button type="button" id="wzOk">Sluiten</button></div></div>`;
  document.body.appendChild(wz);
  wz.querySelector("#wzDicht").addEventListener("click", sluitWijzigingen);
  wz.querySelector("#wzOk").addEventListener("click", sluitWijzigingen);
  wz.querySelector("#wzNooit").addEventListener("click", () => { schrijf(NOOIT, "1"); sluitWijzigingen(); });
  wz.addEventListener("click", (e) => { if (e.target === wz) sluitWijzigingen(); });   // naast het paneel tikken = dicht
  wz.addEventListener("pointerdown", (e) => e.stopPropagation());   // niet doorgeven aan het spel (lopen, camera)
  return wz;
}
/** Open "Wat is er nieuw". vanzelf = na een update (dan met "Niet meer tonen"). */
export function openWijzigingen({ vanzelf = false } = {}) {
  bouwScherm(); wz.querySelector("#wzNooit").hidden = !vanzelf; wzFocus = 99; tekenFocus();   /* de focus (controller) op Sluiten */
  wz.hidden = false; wz.querySelector(".lijst").scrollTop = 0; schrijf(GEZIEN, nieuwsteId());
}
export function sluitWijzigingen() { if (wz) wz.hidden = true; }
const knoppen = () => [...wz.querySelectorAll(".voet button")].filter((b) => !b.hidden);
function tekenFocus() { const k = knoppen(); wzFocus = Math.max(0, Math.min(wzFocus, k.length - 1)); k.forEach((b, i) => b.classList.toggle("focus", i === wzFocus)); }
/** Voor src/controller.js: is het scherm open, dan bedient de controller alleen dit (← → kiezen, A = doen, B of ≡ = dicht). */
export function wijzigingenPad() {
  if (!wz || wz.hidden) return null;
  return { beweeg: (dx) => { wzFocus += Math.sign(dx); tekenFocus(); }, doe: () => knoppen()[wzFocus]?.click(), sluit: sluitWijzigingen,
    schuif: (dy) => { wz.querySelector(".lijst").scrollTop += dy; } };
}
addEventListener("keydown", (e) => { if (e.key === "Escape" && wz && !wz.hidden) sluitWijzigingen(); });

// het versienummer is een knop (alleen op het startscherm; in het spel tikt je er dwars doorheen)
{ const v = $("#versie"); if (v) { v.setAttribute("role", "button"); v.setAttribute("aria-label", "Wat is er nieuw"); // (Bob 16-12) eerst 600 ms wachten: tikt iemand meteen nog eens, dan telt dat; bij 5 snelle tikken opent het scherm niet en krijgt het spel
  // "versie5tik" (de gpu-proef, src/main.js). Eén tik opent gewoon "Wat is er nieuw", alleen 600 ms later.
  let n = 0, wacht = null; v.addEventListener("click", () => { n++; clearTimeout(wacht);
    if (n >= 5) { n = 0; dispatchEvent(new Event("versie5tik")); return; }
    wacht = setTimeout(() => { n = 0; openWijzigingen(); }, 600); }); } }

/** Op het startscherm, na het laden: na een update het scherm één keer vanzelf (niet voor nieuwe spelers, niet na "Niet meer tonen"). */
export function naUpdate() {
  const id = nieuwsteId(), gezien = lees(GEZIEN); if (!id || gezien === id) return false;
  if (!gezien && !eerderGespeeld) { schrijf(GEZIEN, id); return false; }   // nieuwe speler: er is niets bijgewerkt
  if (lees(NOOIT) === "1") { schrijf(GEZIEN, id); return false; }
  if ($("#karakterPaneel") && !$("#karakterPaneel").hidden) return false;   // later (volgende keer het startscherm)
  openWijzigingen({ vanzelf: true }); return true;
}

// ---------- nieuwe versie online ----------
let nieuweVersie = null, getoond = false;
/** Typt iemand (de chat open of een invoerveld actief)? Dan geen bolletje of menuregel: pas als de chat dicht is. */
const bezig = () => { const c = $("#chatInvoer"); return (!!c && !c.hidden) || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? "") || document.activeElement?.isContentEditable; };
function toon() {
  if (getoond || !nieuweVersie) return; if (bezig()) return;   // de wachter hieronder probeert het zo opnieuw
  getoond = true;
  $("#stop")?.classList.add("nieuw");
  const m = $("#menu"); if (m && !$("#bijwerkKnop")) { const k = document.createElement("button"); k.type = "button"; k.id = "bijwerkKnop"; k.textContent = "Nieuwe versie · bijwerken";
    k.setAttribute("aria-label", `Nieuwe versie ${nieuweVersie.datum ?? ""} laden`); k.addEventListener("click", () => bijwerken()); m.prepend(k); }
}
setInterval(() => { if (nieuweVersie && !getoond) toon(); }, 2000);   // wachten tot de chat dicht is
/** Kijk of er online een andere versie staat (versie.json). Ververst nooit zelf. */
export async function kijk() {
  if (document.visibilityState === "hidden" || navigator.onLine === false || !window.VERSIE) return nieuweVersie;
  try { const r = await fetch(new URL("versie.json", location.href).href, { cache: "no-store" }); if (!r.ok) return nieuweVersie;
    const j = await r.json(); if (j?.versie && j.versie !== window.VERSIE) { nieuweVersie = j; toon();
      // (16-12) de nieuwe sw.js meteen al laten ophalen en installeren (hij wacht dan), zodat hij bij de tik op "bijwerken" klaarstaat;
      // eerst gebeurde dat pas bij de tik, en op een trage telefoon was de tijd daarvoor (2 + 5 s) soms te kort
      navigator.serviceWorker?.getRegistration().then((reg) => reg?.update()).catch(() => {}); } } catch {}
  return nieuweVersie;
}
/** Bijwerken (alleen na een tik): de wachtende service worker actief maken, dan opnieuw laden. Raakt localStorage niet aan. */
export async function bijwerken() {
  const k = $("#bijwerkKnop"); if (k) { k.disabled = true; k.textContent = "Bijwerken…"; }
  const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    const sw = navigator.serviceWorker, reg = sw && (await Promise.race([sw.getRegistration(), wacht(6000)]));
    if (reg) {
      await Promise.race([reg.update().catch(() => {}), wacht(10000)]);
      // een nieuwe sw.js die nog installeert: even op hem wachten
      if (reg.installing) await Promise.race([new Promise((r) => reg.installing.addEventListener("statechange", function f() { if (this.state !== "installing") { this.removeEventListener("statechange", f); r(); } })), wacht(8000)]);
      if (reg.waiting && sw.controller) {
        const over = new Promise((r) => sw.addEventListener("controllerchange", r, { once: true }));
        reg.waiting.postMessage({ soort: "nuBijwerken" });
        await Promise.race([over, wacht(4000)]);
      }
    }
  } catch {}
  const u = new URL(location.href); u.searchParams.set("bijgewerkt", String(Date.now())); location.replace(u.href);
}

// bij openen (als het startscherm er is), bij terugkomen in de app en elk halfuur
{ const m = $("#menu"); let gestart = false;
  const start = () => { if (gestart) return; gestart = true; setTimeout(() => { naUpdate(); kijk(); }, 800); };
  if (m && !m.hidden) start(); else if (m) { const o = new MutationObserver(() => { if (!m.hidden) { o.disconnect(); start(); } }); o.observe(m, { attributes: true, attributeFilter: ["hidden"] }); }
  else setTimeout(kijk, 10000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") kijk(); });
  setInterval(kijk, HALFUUR); }

/** Voor het controllermenu (src/controller.js): de tegel "Nieuwe versie" als er een is. */
export const updateTegel = () => (getoond ? { naam: "Nieuwe versie · bijwerken", icoon: "draai", nieuw: true, doe: () => bijwerken() } : null);
window.__bijwerken = { kijk, naUpdate, openWijzigingen, sluitWijzigingen, bijwerken, nieuwsteId, staat: () => ({ nieuweVersie, getoond }) };
