// Jan en Nicole (PLAN §15), de bewoners. Op dezelfde basis als de Cocks (tools/ubc, foto's van Bob: ref/gezicht/jan-*, nicole-*).
// - Jan loopt mank (zijn ene been stijf, de heup zakt, een korte pas) en blijft vaak staan: met een hand in zijn onderrug, of
//   voorovergebogen met zijn handen op zijn knieën omdat hij last heeft van zijn rug.
// - Nicole loopt de hoopjes van de Pleurisbeesten af: ze gaat erheen, hurkt, raapt het op (het hoopje verdwijnt) en zoekt
//   het volgende. Is er niets, dan scharrelt ze wat rond.
import * as THREE from "three";
import { V, tussen, kortsteHoek } from "./wiskunde.js";

const qA = new THREE.Quaternion(), X = V(1, 0, 0);

export function maakBewoners({ jan, nicole, teckels, grond, mag, plek, vlak = () => true }) {   // vlak(p): staat iemand daar met beide voeten op één hoogte? (lokaal 1-12)
  for (const w of [jan, nicole]) { const p = plek(); w.g.position.set(p.x, grond(p.x, p.z), p.z); w.g.visible = true; w.m.zet("staan"); }
  const bot = (w, n) => { let b = null; w.m.object.traverse((o) => { if (!b && o.isBone && o.name === n) b = o; }); return b; };
  const J = { w: jan, doel: plek(), rust: 0, houding: "rug", t: 0, ruggen: ["DEF-spine001", "DEF-spine002", "DEF-spine003"].map((n) => bot(jan, n)), voor: 0 };
  const N = { w: nicole, doel: null, drol: null, hurk: 0, t: 0 };
  const voorV = (w) => V(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y)), rechtsV = (w) => V(-Math.cos(w.g.rotation.y), 0, Math.sin(w.g.rotation.y));
  function loopNaar(w, doel, snel, dt) {
    const p = w.g.position, dx = doel.x - p.x, dz = doel.z - p.z, l = Math.hypot(dx, dz); if (l < 0.3) { p.y = grond(p.x, p.z); return true; }   /* stilstaan: de voeten ook opzij (lokaal 1-12) */
    const nx = p.x + (dx / l) * snel * dt, nz = p.z + (dz / l) * snel * dt; if (mag(nx, nz)) { p.x = nx; p.z = nz; } else { p.y = grond(p.x, p.z); return true; }
    let d = kortsteHoek(Math.atan2(dx, dz) - w.g.rotation.y); w.g.rotation.y += d * Math.min(1, dt * 4); p.y = grond(p.x, p.z, w.g.rotation.y); /* met de looprichting: de voeten voor en achter (lokaal 1-12) */ return false;
  }
  return {
    /** (Bob 5-12) is Nicole (als bewoner) met een hoopje bezig: dan draagt ze schep en zakje */
    get nicoleRuimt() { return !!N.drol && !N.w.bestuurd && !N.w.extern; },
    /** (voor de test) Jan in een houding zetten: "rug" of "knieen", sec lang */
    zetJan(h, sec) { J.houding = h; J.rust = sec; },
    /** Chez Jan et Nicole: Jan loopt (mank) naar doel {x, z} en roept dan klaar() aan. Geeft false als hij al onderweg is. */
    serveer(doel, klaar) { if (J.serveer) return false; J.serveer = { klaar }; J.doel = { x: doel.x, z: doel.z }; J.rust = 0; return true; },
    get jan() { return J.w; },
    /** (Bob 5-12) na de steigertalk: Jan of Nicole staat weer ergens in de tuin en gaat zijn eigen gang (zoals de Cocks na de steigertalk terug naar hun plek gaan) */
    terug(w) { const p = plek(); w.g.position.set(p.x, grond(p.x, p.z), p.z); w.g.rotation.set(0, w.g.rotation.y, 0); w.zit = false; w.m.object.position.y = 0; w.m.zet("staan");
      if (w === J.w) { J.doel = plek(); J.rust = 0; } else { N.doel = null; N.drol = null; N.hurk = 0; N.wacht = tussen(1, 3); } },
    get bezig() { return !!J.serveer; },
    /** dt; vecht(w) = de vechtstap van src/vechten.js: true als hij net geraakt is of terugvecht (dan niet zijn eigen gang) */
    stap(dt, vecht = null) {
      // ---------- Jan ----------
      jan: { const w = J.w; if (w.bestuurd || w.extern || w.opTalk /* (Bob 5-12) hij zit bij de steigertalk (src/steigertalk.js) */) { if (J.serveer) { const k = J.serveer.klaar; J.serveer = null; k?.(); } break jan; }   /* (Bob 5-12) je speelt Jan zelf (of een ander doet dat): dan loopt hij niet ook nog als bewoner rond */
        if (vecht?.(w) || w.helpt /* (Bob 4-12) hij maakt de foto bij de onthaakmat (src/onthaakmat.js) */) { w.m.mixer.update(dt); break jan; } J.t += dt;
        if (J.rust > 0) { J.rust -= dt; w.m.zet("staan"); w.m.mixer.update(dt); w.g.updateMatrixWorld(true);
          // de houding: voorover met de handen op de knieën, of rechtop met een hand in de onderrug
          const doelVoor = J.houding === "knieen" ? 1 : 0; J.voor += (doelVoor - J.voor) * Math.min(1, dt * 1.5);
          if (J.voor > 0.01) for (const r of J.ruggen) if (r) { r.parent.updateWorldMatrix(true, false); const wq = r.parent.getWorldQuaternion(new THREE.Quaternion()), as = X.clone().applyQuaternion(w.g.quaternion).applyQuaternion(wq.clone().invert()); qA.setFromAxisAngle(as.normalize(), [0.12, 0.08, 0.04][J.ruggen.indexOf(r)] * J.voor); r.quaternion.premultiply(qA); r.updateWorldMatrix(false, true); }
          const f = voorV(w), re = rechtsV(w);
          if (J.houding === "knieen" && J.voor > 0.5) { for (const k of ["L", "R"]) { const knie = w.m.plek(`DEF-shin${k}`).addScaledVector(f, 0.07).add(V(0, 0.06, 0)); w.m.arm(k, knie, V(0, 0, 0).addScaledVector(re, k === "R" ? 0.6 : -0.6).add(V(0, 0.4, 0)).addScaledVector(f, -0.4)); } }
          else if (J.houding === "rug") { const heup = w.m.plek("DEF-hips"), rug = heup.addScaledVector(f, -0.16).addScaledVector(re, 0.1).add(V(0, 0.08, 0)); w.m.arm("R", rug, V(0, -0.3, 0).addScaledVector(re, 1).addScaledVector(f, -0.6)); }
          if (J.rust <= 0) J.doel = Math.random() < 0.7 ? { x: w.g.position.x + tussen(-6, 6), z: w.g.position.z + tussen(-6, 6) } : plek(); }
        else {
          // Jans looptje (Bobs video ref/gezicht/jan-loopt.mov): mank (de pas trekt aan het stijve been, de heup zakt even weg),
          // wijdbeens en waggelend (het hele lijf wiegt van links naar rechts), iets achterover met de buik vooruit, korte stijve
          // passen, en de armen zwaaien wijd van het lijf; af en toe zwaait er één arm hoog opzij.
          J.voor = Math.max(0, J.voor - dt * 2); w.m.zet("lopen"); const fase = (J.t * 0.95) % 1, mank = fase < 0.5 ? 0.6 : 1.3, golf = Math.sin(fase * Math.PI * 2);
          if (w.m.actie) w.m.actie.timeScale = 0.62 * mank; w.m.mixer.update(dt);
          w.g.updateMatrixWorld(true);
          const draai = (n, as, hoek) => { const b = bot(w, n); if (!b) return; b.parent.updateWorldMatrix(true, false); const wq = b.parent.getWorldQuaternion(new THREE.Quaternion()), a = as.clone().applyQuaternion(w.g.quaternion).applyQuaternion(wq.invert()); b.quaternion.premultiply(qA.setFromAxisAngle(a.normalize(), hoek)); b.updateWorldMatrix(false, true); };
          const Z = V(0, 0, 1);
          draai("DEF-hips", Z, golf * 0.11); draai("DEF-spine002", Z, -golf * 0.05); draai("DEF-spine001", X, -0.09);   // waggelen, iets achterover
          for (const [k, t] of [["L", 1], ["R", -1]]) { draai(`DEF-thigh${k}`, Z, t * 0.07); draai(`DEF-upper_arm${k}`, Z, t * 0.38); }   // wijdbeens, armen wijd
          J.zwaai = Math.max(0, (J.zwaai ?? 0) - dt); if (J.zwaai <= 0 && Math.random() < dt / 9) J.zwaai = 1.6;
          if (J.zwaai > 0) draai("DEF-upper_armR", Z, -Math.sin((J.zwaai / 1.6) * Math.PI) * 1.1);   // een arm hoog opzij
          const heup = bot(w, "DEF-hips"); if (heup) heup.position.y -= Math.max(0, golf) * 0.014 / (w.m.object.scale.y || 1);
          if (loopNaar(w, J.doel, 0.5 * (fase < 0.5 ? 0.65 : 1.25), dt)) if (J.serveer) { const s_ = J.serveer; J.serveer = null; J.rust = tussen(3, 5); J.houding = "rug"; s_.klaar?.(); }   /* Chez Jan et Nicole: het bord is er (src/chezjan.js) */
            else if (!vlak(w.g.position)) J.doel = plek(); else { J.rust = tussen(6, 16); J.houding = Math.random() < 0.55 ? "knieen" : "rug"; }
        } }
      // ---------- Nicole ----------
      nicole: { const w = N.w; if (w.bestuurd || w.extern || w.opTalk) { N.drol = null; N.hurk = 0; break nicole; }   /* (Bob 5-12) je speelt Nicole zelf */
        if (vecht?.(w) || w.helpt /* (Bob 4-12) zij maakt de foto bij de onthaakmat */) { w.m.mixer.update(dt); break nicole; } N.t += dt;
        if (N.drol && !teckels.drollen.includes(N.drol)) N.drol = null;   // al weg
        if (!N.drol && teckels.drollen.length) { let best = null, bd = Infinity; for (const d of teckels.drollen) { const l = d.position.distanceTo(w.g.position); if (l < bd) { bd = l; best = d; } } N.drol = best; }
        if (N.hurk > 0) { N.hurk -= dt; w.m.zet("hurken"); w.m.mixer.update(dt); if (N.hurk <= 0) { if (N.drol) teckels.ruimOp(N.drol); N.drol = null; N.wacht = tussen(1, 3); } }
        else if (N.drol) { w.m.zet("lopen"); w.m.mixer.update(dt); if (loopNaar(w, N.drol.position.clone().addScaledVector(voorV(w), -0.35), 1.1, dt)) N.hurk = 2.2; }
        else { N.wacht = (N.wacht ?? 0) - dt; if (N.wacht > 0) { w.m.zet("staan"); w.m.mixer.update(dt); } else { N.doel ??= plek(); w.m.zet("lopen"); w.m.mixer.update(dt); if (loopNaar(w, N.doel, 0.9, dt)) { N.doel = vlak(w.g.position) ? null : plek(); N.wacht = N.doel ? 0 : tussen(4, 12); }   /* stilstaan alleen waar beide voeten op één hoogte staan (lokaal 1-12) */ } } }
    },
  };
}
