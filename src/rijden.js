// Rijden (PLAN §12, sandbox stap 3): stap in Bobs zwarte RAV4 of de zilvergrijze Vito op de parkeerplaats achter het huis en rij
// over de echte wegen (IGN, data/lot.json) en het terrein. Besturing zoals in Fatbike Sniper: de stick links is sturen (opzij)
// en gas/remmen (vooruit/achteruit); de auto volgt het terrein (helt mee), botst tegen huizen en bomen en rijdt niet de Lot in.
// Geluid: echte opnames (motor stationair die hoger gaat lopen bij gas, de deur, starten).
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const klem = (x, a, b) => Math.min(b, Math.max(a, x));

/** autos: { naam: group }; W: wereld; geluid; bomen: [{ x, z }] */
export function maakRijden({ autos, W, geluid, bomen }) {
  // per auto: maat, wielen (RAV4: wiel_vl …; Vito: de ronde onderdelen onderaan)
  const lijst = Object.entries(autos).map(([naam, g]) => {
    g.updateMatrixWorld(true); const q = g.quaternion.clone(); g.quaternion.identity(); g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g), m = b.getSize(V()); g.quaternion.copy(q); g.updateMatrixWorld(true);
    let wielen = []; g.traverse((o) => { if (/^wiel_/.test(o.name)) { o.userData.voor = /_v[lr]$/.test(o.name); wielen.push(o); } });
    if (!wielen.length) {   // geen benoemde wielen: zoek de vier ronde dingen onderaan bij de hoeken
      const kand = []; g.traverse((o) => { if (!o.isMesh) return; const bb = new THREE.Box3().setFromObject(o), s = bb.getSize(V()), c = bb.getCenter(V()); const lokC = g.worldToLocal(c.clone());
        if (s.y > 0.45 && s.y < 0.85 && Math.abs(s.x - s.y) < 0.25 * s.y + 0.15 && lokC.y < 0.6) kand.push({ o, c: lokC }); });
      wielen = kand.map((k) => k.o); }
    return { naam, g, L: Math.max(m.x, m.z), B: Math.min(m.x, m.z), wielen, straal: 0.34 };
  });
  const R = { aan: false, auto: null, v: 0, stuur: 0, richting: 0, botsT: 0, start: 0 };
  const voorDeur = (a) => a.g.position;
  function vrij(x, z) { if (W.inHuis(x, z, 0.2) || W.inWater(x, z) || W.oever(x, z) > -0.6 || W.opSteiger(x, z) !== null || W.inBlok?.(x, z, 0.1) || W.inTafel?.(x, z) || W.iemandBij?.(x, z, 0.45)) return false;   /* ook meubels, de tafel, steigers en mensen (Bob 30-11) */ for (const b of bomen) if ((x - b.x) ** 2 + (z - b.z) ** 2 < 0.25) return false; return true; }
  return {
    get aan() { return R.aan; },
    get auto() { return R.auto; },
    /** De auto waar je naast staat (binnen 3,4 m). */
    autoBij(p) { let best = null, bd = 3.4; for (const a of lijst) { const d = Math.hypot(a.g.position.x - p.x, a.g.position.z - p.z); if (d < bd) { bd = d; best = a; } } return best; },
    stapIn(a) { Object.assign(R, { aan: true, auto: a, v: 0, stuur: 0, richting: a.g.rotation.y, start: 1.4 }); geluid.speel("autodeur", { gain: 0.8 }); setTimeout(() => geluid.speel("motorstart", { gain: 0.7 }), 350); },
    /** Uitstappen: links naast de auto, anders rechts of erachter. Geeft de plek, of null als je klem staat. */
    stapUit() { const a = R.auto, c = Math.cos(R.richting), s = Math.sin(R.richting);
      for (const [zij, langs] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { const x = a.g.position.x + c * zij * (a.B / 2 + 0.7) + s * langs * (a.L / 2 + 0.8), z = a.g.position.z - s * zij * (a.B / 2 + 0.7) + c * langs * (a.L / 2 + 0.8);
        if (!W.inHuis(x, z, 0.2) && !W.inWater(x, z)) { R.aan = false; R.auto = null; geluid.zet("motor", 0); geluid.speel("autodeur", { gain: 0.8 }); return V(x, 0, z); } }
      return null; },
    /** dt; invoer: { x (sturen, -1..1), y (gas/remmen, -1..1) } */
    stap(dt, { x: stuurIn, y: gas }) {
      const a = R.auto; if (!a) return; R.start = Math.max(0, R.start - dt);
      if (R.start > 0) gas = 0;   // eerst starten
      const top = a.naam === "vito" ? 13 : 16, snel0 = Math.abs(R.v);
      if (gas > 0.05) R.v += gas * (R.v < -0.3 ? 12 : 5.2 * (1 - 0.5 * Math.max(0, R.v) / top)) * dt;
      else if (gas < -0.05) R.v += gas * (R.v > 0.3 ? 12 : 3.2) * dt;
      else R.v -= Math.sign(R.v) * Math.min(snel0, 1.6 * dt);
      R.v = klem(R.v, -5, top);
      let sx = klem(stuurIn * 1.2, -1, 1); sx *= 0.4 + 0.6 * Math.abs(sx);
      const as = a.L * 0.6, maxHoek = Math.min(0.58, Math.atan((6.8 * as) / Math.max(1, R.v * R.v))), doel = sx * maxHoek, tempo = (Math.abs(doel) < Math.abs(R.stuur) ? 3.4 : 2) * dt;
      R.stuur += klem(doel - R.stuur, -tempo, tempo);
      const oud = R.richting, ox = a.g.position.x, oz = a.g.position.z;
      R.richting -= (R.v * Math.tan(R.stuur)) / as * dt;
      const fx = Math.sin(R.richting), fz = Math.cos(R.richting), nx = ox + fx * R.v * dt, nz = oz + fz * R.v * dt;
      // botsen: de hoeken en het midden van de neus (of de achterkant), en de flanken
      const hb = a.B / 2 - 0.15, hl = a.L / 2 - 0.2, kant = R.v >= 0 ? 1 : -1;
      const raakt = (x0, z0, r) => { const rx = Math.sin(r), rz = Math.cos(r); for (const [px, pz] of [[hb, hl * kant], [-hb, hl * kant], [0, hl * kant], [hb, 0], [-hb, 0]]) { const x = x0 + rz * px + rx * pz, z = z0 - rx * px + rz * pz; if (!vrij(x, z)) return true; } return false; };
      if (!raakt(nx, nz, R.richting)) a.g.position.set(nx, a.g.position.y, nz);
      else { if (snel0 > 2 && R.botsT <= 0) { geluid.speel("trap", { gain: Math.min(1, snel0 / 8), rate: 0.6 }); R.botsT = 0.5; } R.v *= -0.2; R.richting = oud; }
      R.botsT -= dt;
      // het terrein volgen: de hoogte onder de vier wielen geeft de stand (helling voor/achter en opzij)
      const rz = Math.cos(R.richting), rx = Math.sin(R.richting), h = (px, pz) => { const x = a.g.position.x + rz * px + rx * pz, z = a.g.position.z - rx * px + rz * pz; return W.hoogte(x, z); };
      const vl = h(hb, hl), vr = h(-hb, hl), al = h(hb, -hl), ar = h(-hb, -hl), y = (vl + vr + al + ar) / 4;
      const pitch = Math.atan2((al + ar) / 2 - (vl + vr) / 2, 2 * hl), roll = Math.atan2((vr + ar) / 2 - (vl + al) / 2, 2 * hb);
      a.g.position.y += (y - a.g.position.y) * Math.min(1, dt * 10);
      a.g.rotation.set(0, 0, 0); a.g.rotateY(R.richting); a.g.rotateX(pitch); a.g.rotateZ(roll);
      for (const w of a.wielen) { w.rotation.x += (R.v * dt) / a.straal; if (w.userData.voor) w.rotation.y = -R.stuur; }
      geluid.zet("motor", 0.35 + Math.min(0.35, Math.abs(gas) * 0.3), 0.8 + Math.min(1.2, Math.abs(R.v) / top * 1.1 + Math.abs(gas) * 0.15));
    },
    /** De camera: achter de auto aan, iets hoog; achteruit rijdend kijk je achterom. */
    camera(camera, dt) { const a = R.auto, r = R.richting + (R.v < -0.6 ? Math.PI : 0) - R.stuur * 0.3, d = 6.5 + Math.abs(R.v) * 0.12;
      const doel = a.g.position.clone().add(V(-Math.sin(r) * d, 2.6, -Math.cos(r) * d)); camera.position.lerp(doel, Math.min(1, dt * 3)); camera.lookAt(a.g.position.x, a.g.position.y + 1.1, a.g.position.z); },
  };
}
