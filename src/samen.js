// Samen spelen (PLAN §14): het spel verbindt met de steigertalk-server (talk.bobvindt.nl, op Bobs eigen server) zodra je
// speelt. Wie van de vier ook online is, zie je in het spel bewegen (zijn figuur volgt wat hij echt doet in plaats van de
// computer), en met de chatbox praat je met elkaar. De server bewaart elke sessie (logboek: talk.bobvindt.nl/logboek).
const URL_STANDAARD = "wss://talk.bobvindt.nl/ws";

export function maakSamen({ url = URL_STANDAARD, kamer = "lot", opChat, opWie }) {
  const S = { ws: null, naam: null, online: new Map(), wacht: 1, standT: 0, dicht: false };
  function verbind() {
    if (!S.naam || S.dicht) return;
    let ws; try { ws = new WebSocket(`${url}?naam=${S.naam}&kamer=${kamer}`); } catch { return later(); }
    S.ws = ws;
    ws.onopen = () => { S.wacht = 1; };
    ws.onmessage = (e) => { let b; try { b = JSON.parse(e.data); } catch { return; }
      if (b.soort === "welkom") { S.online.clear(); for (const n of b.wie) if (n !== S.naam) S.online.set(n, { naam: n }); for (const m of b.berichten ?? []) opChat?.(m, true); opWie?.(); }
      else if (b.soort === "binnen") { S.online.set(b.naam, { naam: b.naam }); opWie?.(); }
      else if (b.soort === "weg") { S.online.delete(b.naam); opWie?.(); }
      else if (b.soort === "stand") { const o = S.online.get(b.naam) ?? { naam: b.naam }; Object.assign(o, { p: b.p, yaw: b.yaw, houding: b.houding, talk: b.talk, t: performance.now() }); S.online.set(b.naam, o); }
      else if (b.soort === "chat") opChat?.(b, false);
      else if (b.soort === "vangst") opChat?.({ naam: b.naam, tekst: `🎣 ${b.vis} van ${b.lengte}`, t: b.t }, false); };
    ws.onclose = () => { if (S.ws === ws) { S.ws = null; S.online.clear(); opWie?.(); later(); } };
    ws.onerror = () => {};
  }
  function later() { if (S.dicht) return; setTimeout(verbind, S.wacht * 1000); S.wacht = Math.min(30, S.wacht * 2); }
  const zend = (b) => { if (S.ws?.readyState === 1) S.ws.send(JSON.stringify(b)); };
  return {
    online: S.online,
    get verbonden() { return S.ws?.readyState === 1; },
    /** Speel als naam (paul, dave, bob of wim); bij wisselen opnieuw verbinden. */
    als(naam) { if (naam === S.naam) return; S.naam = naam; S.ws?.close(); S.ws = null; S.online.clear(); verbind(); },
    chat(tekst) { zend({ soort: "chat", tekst }); },
    vangst(vis, lengte) { zend({ soort: "vangst", vis, lengte }); },
    /** Elke frame: stuur ± 6 keer per seconde je plek en houding. */
    stap(dt, { p, yaw, houding, talk }) { S.standT -= dt; if (S.standT > 0) return; S.standT = 0.16; zend({ soort: "stand", p: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)], yaw: +yaw.toFixed(3), houding, talk }); },
  };
}
