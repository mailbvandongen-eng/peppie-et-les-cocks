// Samen spelen (PLAN §14): het spel verbindt met de steigertalk-server (talk.bobvindt.nl, op Bobs eigen server) zodra je
// speelt. Wie je kiest ben jij; de andere drie zijn bots. Logt iemand in als een van hen, dan neemt hij die figuur over
// (die doet dan wat hij echt doet) en kun je met hem chatten. Logt hij uit, dan is het weer een bot. De server bewaart elke sessie (logboek: talk.bobvindt.nl/logboek).
const URL_STANDAARD = "wss://talk.bobvindt.nl/ws";

export function maakSamen({ url = URL_STANDAARD, kamer = "lot", opChat, opWie, opBezet, opSpul, opWelkom, opScore }) {
  const S = { ws: null, naam: null, online: new Map(), wacht: 1, standT: 0, dicht: false };
  function verbind() {
    if (!S.naam || S.dicht) return;
    let ws; try { ws = new WebSocket(`${url}?naam=${S.naam}&kamer=${kamer}`); } catch { return later(); }
    S.ws = ws;
    ws.onopen = () => { S.wacht = 1; };
    ws.onmessage = (e) => { let b; try { b = JSON.parse(e.data); } catch { return; }
      if (b.soort === "welkom") { S.online.clear(); for (const n of b.wie) if (n !== S.naam) S.online.set(n, { naam: n }); for (const m of b.berichten ?? []) opChat?.(m, true); for (const [id, w] of Object.entries(b.spullen ?? {})) opSpul?.(id, w, null); opWelkom?.(b.spullen ?? {}); if (b.score) opScore?.(b.score, null); opWie?.(); }
      else if (b.soort === "binnen") { S.online.set(b.naam, { naam: b.naam }); opWie?.(); }
      else if (b.soort === "weg") { S.online.delete(b.naam); opWie?.(); }
      else if (b.soort === "stand") { const o = S.online.get(b.naam) ?? { naam: b.naam }; Object.assign(o, { p: b.p, yaw: b.yaw, houding: b.houding, talk: b.talk, meter: b.meter, t: performance.now() });   /* meter: (Bob 16-12) hoe vaak hij de meter van Wim deed */ S.online.set(b.naam, o); }
      else if (b.soort === "spul") opSpul?.(b.id, b.w, b.naam);   // een ander legde iets ergens neer (Bob 1-12)
      else if (b.soort === "chat") opChat?.(b, false);
      else if (b.soort === "score") opScore?.(b.score, b.naam);   // het scorebord van vandaag (Bob 4-12): naam = wie er net een grotere ving
      else if (b.soort === "vangst") opChat?.({ naam: b.naam, tekst: `🎣 ${b.vis} van ${b.lengte}`, t: b.t }, false); };
    ws.onclose = (e) => { if (S.ws !== ws) return; S.ws = null; S.online.clear(); opWie?.(); if (e.code === 4001) { const n = S.naam; S.naam = null; opBezet?.(n); return; } later(); };   // 4001: die naam speelt al
    ws.onerror = () => {};
  }
  function later() { if (S.dicht) return; setTimeout(verbind, S.wacht * 1000); S.wacht = Math.min(30, S.wacht * 2); }
  const zend = (b) => { if (S.ws?.readyState === 1) S.ws.send(JSON.stringify(b)); };
  return {
    online: S.online,
    get verbonden() { return S.ws?.readyState === 1; },
    /** Als wie je speelt (of null). */
    get naam() { return S.naam; },
    /** Ben jij hier de baas over wat de bots doen (bv. Nicole die een vis vangt)? Ja als je alleen bent, of als je naam vooraan staat. Zo beslist maar één speler. */
    get baas() { if (S.ws?.readyState !== 1 || !S.naam) return true; return [S.naam, ...S.online.keys()].sort()[0] === S.naam; },
    /** Speel als naam (paul, dave, bob of wim); bij wisselen opnieuw verbinden. */
    als(naam) { if (naam === S.naam) return; S.naam = naam; S.ws?.close(); S.ws = null; S.online.clear(); verbind(); },
    /** Afmelden (terug naar het menu): je figuur wordt bij de anderen weer een bot. */
    af() { S.naam = null; const ws = S.ws; S.ws = null; S.online.clear(); ws?.close(); opWie?.(); },
    /** Wie is er nu aangemeld (voor het menu). */
    async wie() { try { return await (await fetch(url.replace(/^ws/, "http").replace(/\/ws$/, "/wie") + `?kamer=${kamer}`, { cache: "no-store" })).json(); } catch { return []; } },
    chat(tekst) { zend({ soort: "chat", tekst }); },
    vangst(vis, lengte, m = null) { zend({ soort: "vangst", vis, lengte, m }); },   // m = de lengte in meters (voor het scorebord)
    /** Een ding ligt ergens anders: iedereen in de kamer ziet het daar (Bob 1-12). */
    spul(id, w) { zend({ soort: "spul", id, w: w.map((v) => +(+v).toFixed(3)) }); },
    /** Elke frame: stuur ± 6 keer per seconde je plek en houding. */
    stap(dt, { p, yaw, houding, talk, meter }) { S.standT -= dt; if (S.standT > 0) return; S.standT = 0.16; zend({ soort: "stand", p: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)], yaw: +yaw.toFixed(3), houding, talk, meter }); },
  };
}
