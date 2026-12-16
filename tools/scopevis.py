#!/usr/bin/env python3
# python3 tools/scopevis.py <uitmap> [dag12] [nacht16] — legt de opgenomen livescope uit het spel (node tools/scopevis.cjs) naast Bobs echte opnames
# en meet beide op precies dezelfde manier (zie /root/wt/livescope-analyse.md):
#   - elk sonarbeeld: kleur → sterkte 0..1 (Bobs kleurenschema, het palet uit src/livescope.js), raster en knoppen eruit, de bodem per kolom;
#   - echo's: aaneengesloten vlekken boven 0,42 (lichtblauw en feller) boven de bodem: lengte, dikte, oppervlak, kleur, rafelrand;
#   - volgen van ping tot ping: snelheid, versnelling, draaien; het gemiddelde vormsjabloon van grote, zwemmende echo's (kop naar rechts);
#   - het water: kleur en korrel.
# Uitvoer in <uitmap>: vergelijk-<scène>.json, strook-<scène>.jpg (boven Bob, onder het spel), naast-<scène>.mp4 en .gif (links Bob, rechts het spel).
# Nodig: python3 met opencv (cv2), numpy en scipy; ffmpeg (de npm-versie in /root/tools/ffmpeg-npm, of op het pad); Bobs opnames in ref/.
import sys, os, json, glob, shutil, subprocess
import numpy as np, cv2
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import linear_sum_assignment

HIER = os.path.dirname(os.path.abspath(__file__)); REF = next((p for p in [os.environ.get("SCOPE_REF"), os.path.join(HIER, "..", "ref"), "/root/apps/peppie-lot/ref"] if p and os.path.isdir(p) and glob.glob(os.path.join(p, "livescope-*.mp4"))), os.path.join(HIER, "..", "ref"))
FF = next((p for p in [shutil.which("ffmpeg"), "/root/tools/ffmpeg-npm/node_modules/@ffmpeg-installer/linux-x64/ffmpeg"] if p and os.path.exists(p)), None)
# scène → Bobs opname, het stuk ervan (s), de kalibratie (pixel van 0 m en pixels per meter, gemeten aan het raster op het scherm)
SCENES = {"dag12": dict(video="livescope-echt.mp4", van=0, tot=55, kal=dict(x0=357.7, sx=76.85, y0=-1.6, sy=60.67), regio=(-1.5, 6.0, 1.0, 7.0)),
          "nacht16": dict(video="livescope-meerval-aanbeet.mp4", van=0, tot=70, kal=dict(x0=294.7, sx=61.5, y0=-2.0, sy=59.0), regio=(-1.0, 7.0, 0.5, 7.5))}
STOPS = [[0, 3, 12, 198], [0.18, 0, 40, 225], [0.34, 0, 150, 235], [0.46, 0, 210, 215], [0.56, 100, 238, 123], [0.66, 206, 234, 34], [0.78, 254, 160, 0], [0.88, 250, 70, 0], [1, 170, 0, 0]]
def palet():
    t = np.zeros((256, 3))
    for i in range(256):
        v = i / 255; k = 0
        while k < len(STOPS) - 2 and v > STOPS[k + 1][0]: k += 1
        a, b = STOPS[k], STOPS[k + 1]; f = min(1, max(0, (v - a[0]) / (b[0] - a[0])))
        t[i] = [a[c + 1] + (b[c + 1] - a[c + 1]) * f for c in range(3)]
    return t
def maak_lut():
    q = np.arange(0, 256, 4) + 2; R, G, B = np.meshgrid(q, q, q, indexing="ij"); rgb = np.stack([R, G, B], -1).reshape(-1, 3).astype(np.float32); P = palet().astype(np.float32); out = np.zeros(len(rgb), np.float32)
    for s in range(0, len(rgb), 16384):
        d = ((rgb[s:s + 16384, None, :] - P[None]) ** 2).sum(-1); out[s:s + 16384] = np.where(np.sqrt(d.min(1)) < 70, d.argmin(1) / 255.0, -1)
    return out.reshape(64, 64, 64)
LUT = maak_lut()
def sterkte(bgr):
    v = LUT[bgr[:, :, 2] >> 2, bgr[:, :, 1] >> 2, bgr[:, :, 0] >> 2]; return v
def masker(shape=(720, 1280)):
    m = np.ones(shape, bool); m[:28, :] = False; m[:, :22] = False; m[615:, :1065] = False; m[410:, 1200:] = False; m[700:, :] = False; m[:270, :330] = False; return m
def glad(v): return cv2.medianBlur((np.where(v < 0, 0, v) * 255).astype(np.uint8), 3) / 255.0

def bodemlijn(I, K):
    sm = cv2.blur(I, (9, 9)); H, W = I.shape; b = np.full(W, H, float); run = int(0.25 * K["sy"]); y2 = int(K["y0"] + 2 * K["sy"])
    for x in range(0, W, 4):
        c = sm[:, x] > 0.5; c[:y2] = False
        for y in np.where(c)[0]:
            if c[y:y + run].all(): b[x] = y; break
    b = np.interp(np.arange(W), np.arange(0, W, 4), b[::4]); return np.array([np.median(b[max(0, x - 20):x + 21]) for x in range(W)])

def beelden(scene, uit, spel):
    """De pings (beeldpad, tijd) van Bob (alleen beelden waarin het sonarbeeld ververst) of van het spel (elk beeld is een ping)."""
    S = SCENES[scene]
    if spel:
        fs = sorted(glob.glob(os.path.join(uit, scene, "f*.jpg"))); return [(f, i / 10.0) for i, f in enumerate(fs)], 10.0
    map_ = os.path.join(uit, "ref-" + scene); os.makedirs(map_, exist_ok=True)
    if not glob.glob(os.path.join(map_, "f*.jpg")):
        subprocess.run([FF, "-loglevel", "error", "-ss", str(S["van"]), "-t", str(S["tot"] - S["van"]), "-i", os.path.join(REF, S["video"]), "-q:v", "2", os.path.join(map_, "f%04d.jpg")], check=True)
    fs = sorted(glob.glob(os.path.join(map_, "f*.jpg"))); fps = 15.0; M = masker(); uitl = []; prev = None
    for i, f in enumerate(fs):
        g = cv2.imread(f, 0)[M][::7].astype(np.float32)
        if prev is None or np.abs(g - prev).mean() > 2.0: uitl.append((f, i / fps))
        prev = g
    return uitl, fps

def meet(scene, uit, spel):
    pings, fps = beelden(scene, uit, spel)
    if spel:
        k = json.load(open(os.path.join(uit, scene, "meta.json")))["kaart"]; x0, x1, y0, y1 = k["zicht"]; sx = k["W"] / (x1 - x0); sy = k["H"] / (y1 - y0); K = dict(x0=-x0 * sx, sx=sx, y0=-y0 * sy, sy=sy)
    else: K = SCENES[scene]["kal"]
    M = masker(); H, W = 720, 1280; yy = np.arange(H)[:, None]; xx = np.arange(W)[None, :]; D = (yy - K["y0"]) / K["sy"]; X = (xx - K["x0"]) / K["sx"]
    schaal = (K["sx"] * K["sy"]) / (76.85 * 60.67); amin = 25 * schaal
    R = dict(echos=[], hist=np.zeros(20), water=[], spik=[], tellers=[]); sporen = []; open_ = []; buf = []; bod = None; SJ = np.zeros((24, 64)); nsj = 0
    for n, (f, t) in enumerate(pings):
        im = cv2.imread(f); I = glad(sterkte(im)); buf.append(I)
        if bod is None or n % 20 == 0: bod = bodemlijn(np.median(np.stack(buf[-20:]), 0), K); buf = buf[-20:]
        vis = M & (D > 0.7) & (yy < bod[None, :] - 0.35 * K["sy"])
        bw = ((I > 0.42) & vis).astype(np.uint8); nl, lab, st, _ = cv2.connectedComponentsWithStats(bw, 8); E = []
        for k in range(1, nl):
            x, y, w, h, a = st[k]
            if a < amin: continue
            ys, xs = np.where(lab == k); v = I[ys, xs]; mx = (xs - K["x0"]) / K["sx"]; my = (ys - K["y0"]) / K["sy"]
            cnts = cv2.findContours((lab[y:y + h, x:x + w] == k).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]; per = sum(cv2.arcLength(c, True) for c in cnts)
            ea, eb = w / 2, h / 2; pe = np.pi * (3 * (ea + eb) - np.sqrt((3 * ea + eb) * (ea + 3 * eb)))
            e = dict(t=t, x=float((mx * v).sum() / v.sum()), d=float((my * v).sum() / v.sum()), L=float(w / K["sx"]), T=float(h / K["sy"]), m2=float(a / (K["sx"] * K["sy"])), imax=float(v.max()), kern=float((v > 0.7).mean()), rood=float((v > 0.85).mean()), rafel=float(per / max(pe, 1)), box=(x, y, w, h))
            E.append(e); R["hist"] += np.histogram(v, bins=20, range=(0, 1))[0]
        R["echos"] += E; R["tellers"].append(len([e for e in E if e["m2"] > 0.04]))
        # het water: kleur en losse spikkels (zonder echo's)
        if n % 10 == 0:
            water = M & (D > 1.5) & (yy < bod[None, :] - 0.7 * K["sy"]) & (X > 0.3) & (I < 0.25) & (sterkte(im) >= 0)
            for gx in range(-6, 20): water[:, max(0, int(K["x0"] + gx * K["sx"]) - 2):max(0, int(K["x0"] + gx * K["sx"]) + 3)] = False
            for gy in range(0, 14): water[max(0, int(K["y0"] + gy * K["sy"]) - 2):max(0, int(K["y0"] + gy * K["sy"]) + 3), :] = False
            if water.sum() > 1000:
                px = im[water].astype(float); R["water"].append(px.mean(0)[::-1].tolist() + px.std(0)[::-1].tolist())
                ws = M & (D > 1.5) & (yy < bod[None, :] - 0.7 * K["sy"]) & (X > 0.3); e2 = cv2.dilate(((I > 0.42) & ws).astype(np.uint8), np.ones((15, 15), np.uint8)); ws &= e2 == 0
                nl2, _, st2, _ = cv2.connectedComponentsWithStats(((I > 0.3) & ws).astype(np.uint8), 8); R["spik"].append((nl2 - 1) / max(1, ws.sum() / (K["sx"] * K["sy"])))
        # volgen
        Eg = [e for e in E if e["m2"] > 0.012]
        act = [s for s in open_ if t - s["t"][-1] < 0.45]; sporen += [s for s in open_ if s not in act]; open_ = act
        if act and Eg:
            C = np.array([[np.hypot(e["x"] - s["x"][-1], e["d"] - s["d"][-1]) for e in Eg] for s in act]); ri, ci = linear_sum_assignment(C); used = set()
            for i, j in zip(ri, ci):
                if C[i, j] < 0.6:
                    s = act[i]; e = Eg[j]; used.add(j)
                    for kk in ("t", "x", "d", "L", "T", "m2"): s[kk].append(e[kk])
                    s["box"].append(e["box"]); s["f"].append(f)
            Eg = [e for j, e in enumerate(Eg) if j not in used]
        for e in Eg: open_.append({**{kk: [e[kk]] for kk in ("t", "x", "d", "L", "T", "m2")}, "box": [e["box"]], "f": [f]})
    sporen += open_
    # per spoor (minstens 1,5 s, niet bij de bodem): snelheid, versnelling, draaien; en het vormsjabloon
    V = dict(snel=[], versn=[], draai=[], dz=[], snelmax=[], vlak=[])
    for s in sporen:
        t = np.array(s["t"]); x = np.array(s["x"]); d = np.array(s["d"])
        if len(t) < 15 or t[-1] - t[0] < 1.5: continue
        tt = np.arange(t[0], t[-1], 0.1); xs = gaussian_filter1d(np.interp(tt, t, x), 2); ds = gaussian_filter1d(np.interp(tt, t, d), 2)
        vx = np.gradient(xs, 0.1); vd = np.gradient(ds, 0.1); v = np.hypot(vx, vd); a = np.hypot(np.gradient(vx, 0.1), np.gradient(vd, 0.1))
        hd = np.unwrap(np.arctan2(vd, vx)); w = np.abs(np.gradient(hd, 0.1))[v > 0.08]
        V["snel"] += list(v); V["versn"] += list(a); V["draai"] += list(np.degrees(w)); V["dz"] += list(vd); V["snelmax"].append(float(np.percentile(v, 95)))
        ar = np.interp(tt, t, np.array(s["m2"])); V["vlak"].append(float((ar / gaussian_filter1d(ar, 8) - 1).std()))
        vxp = np.interp(t, tt, vx)
        for k in range(len(t)):
            if s["L"][k] < 0.55 or abs(vxp[k]) < 0.08: continue
            bx, by, bw_, bh = s["box"][k]; cx = x[k] * K["sx"] + K["x0"]; cy = d[k] * K["sy"] + K["y0"]; hw = s["L"][k] * 0.75 * K["sx"]; hh = max(s["T"][k], 0.2) * 1.2 * K["sy"]
            x0_, x1_, y0_, y1_ = int(cx - hw), int(cx + hw), int(cy - hh), int(cy + hh)
            if x0_ < 0 or y0_ < 0 or x1_ >= W or y1_ >= H: continue
            c = cv2.resize(glad(sterkte(cv2.imread(s["f"][k])))[y0_:y1_, x0_:x1_], (64, 24), interpolation=cv2.INTER_AREA)
            SJ += c if vxp[k] > 0 else c[:, ::-1]; nsj += 1
    q = lambda v, p=(10, 25, 50, 75, 90): [round(float(z), 3) for z in np.percentile(v, p)] if len(v) else None
    ech = [e for e in R["echos"] if e["m2"] > 0.02]; h = R["hist"] / max(1, R["hist"].sum())
    uitk = dict(pings=len(pings), echo_per_s=len(pings) / max(1e-3, pings[-1][1] - pings[0][1]) if len(pings) > 1 else 0, kal=K,
                echo_L=q([e["L"] for e in ech]), echo_T=q([e["T"] for e in ech]), echo_m2=q([e["m2"] for e in ech]), echo_imax=q([e["imax"] for e in ech]),
                echo_kern=q([e["kern"] for e in ech]), echo_rood=q([e["rood"] for e in ech]), rafel=q([e["rafel"] for e in ech if e["m2"] > 0.04]),
                kleur_in_echo=[round(float(z), 3) for z in h[8:]], echos_tegelijk=q(R["tellers"]),
                water_rgb=[round(float(z), 1) for z in np.median(R["water"], 0)] if R["water"] else None, spikkels_m2=q(R["spik"], (50,)),
                **{k: q(v) for k, v in V.items()}, sporen=len(V["snelmax"]), sjabloon_n=nsj)
    return uitk, (SJ / max(1, nsj)), pings, K

def regio_px(K, r):
    x0, x1, d0, d1 = r; return int(K["x0"] + x0 * K["sx"]), int(K["x0"] + x1 * K["sx"]), int(K["y0"] + d0 * K["sy"]), int(K["y0"] + d1 * K["sy"])

def stroken(scene, uit, pr, ps, Kr, Ks):
    """Een strook van 6 momenten: boven Bob, onder het spel, hetzelfde stuk water in meters (even groot geschaald)."""
    r = SCENES[scene]["regio"]; rij = []
    for pings, K in ((pr, Kr), (ps, Ks)):
        a, b, c, d = regio_px(K, r); idx = np.linspace(len(pings) * 0.08, len(pings) * 0.92, 6).astype(int); tegels = []
        for i in idx:
            im = cv2.imread(pings[i][0])[max(0, c):d, max(0, a):b]; im = cv2.resize(im, (300, int(300 * (r[3] - r[2]) / (r[1] - r[0]) * 0.8)))
            cv2.putText(im, f"{pings[i][1]:.1f}s", (4, 16), 0, 0.5, (255, 255, 255), 1); tegels.append(im)
        rij.append(np.hstack(tegels))
    pad = os.path.join(uit, f"strook-{scene}.jpg"); cv2.imwrite(pad, np.vstack([rij[0], np.zeros((6, rij[0].shape[1], 3), np.uint8), rij[1]])); return pad

def filmpjes(scene, uit, pr, ps, Kr, Ks, van, duur=8):
    """Links Bob, rechts het spel: hetzelfde stuk water, 8 s, op 15 beelden per seconde (de pings van het spel herhaald zoals op het toestel)."""
    r = SCENES[scene]["regio"]; tmp = os.path.join(uit, f"naast-{scene}"); shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    def bij(pings, K, t):
        f = pings[min(range(len(pings)), key=lambda i: abs(pings[i][1] - t) if pings[i][1] <= t + 1e-6 else 1e9)][0]; a, b, c, d = regio_px(K, r)
        return cv2.resize(cv2.imread(f)[max(0, c):d, max(0, a):b], (480, int(480 * (r[3] - r[2]) / (r[1] - r[0]) * 0.8)))
    for k in range(int(duur * 15)):
        t = van + k / 15; L_ = bij(pr, Kr, t + pr[0][1]); R_ = bij(ps, Ks, t + ps[0][1]); im = np.hstack([L_, np.zeros((L_.shape[0], 4, 3), np.uint8), R_])
        cv2.imwrite(os.path.join(tmp, f"f{k:04d}.png"), im)
    mp4 = os.path.join(uit, f"naast-{scene}.mp4"); gif = os.path.join(uit, f"naast-{scene}.gif")
    subprocess.run([FF, "-loglevel", "error", "-y", "-framerate", "15", "-i", os.path.join(tmp, "f%04d.png"), "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", mp4], check=True)
    subprocess.run([FF, "-loglevel", "error", "-y", "-framerate", "15", "-i", os.path.join(tmp, "f%04d.png"), "-vf", "fps=10,scale=640:-1:flags=lanczos", gif], check=True)
    shutil.rmtree(tmp); return mp4, gif

if __name__ == "__main__":
    uit = sys.argv[1]; fout = 0
    for scene in sys.argv[2:] or ["dag12", "nacht16"]:
        mr, sjr, pr, Kr = meet(scene, uit, False); ms, sjs, ps, Ks = meet(scene, uit, True)
        sj = np.vstack([sjr, np.zeros((2, 64)), sjs]); pal = palet()[np.clip((cv2.resize(sj, (640, 500), interpolation=cv2.INTER_NEAREST) * 255).astype(int), 0, 255)][:, :, ::-1].astype(np.uint8)
        cv2.imwrite(os.path.join(uit, f"sjabloon-{scene}.png"), pal)
        st = stroken(scene, uit, pr, ps, Kr, Ks); mp4, gif = filmpjes(scene, uit, pr, ps, Kr, Ks, van=float(os.environ.get(f"VAN_{scene.upper()}", 20 if scene == "dag12" else 24)))
        json.dump(dict(bob=mr, spel=ms), open(os.path.join(uit, f"vergelijk-{scene}.json"), "w"), indent=1)
        print(f"\n== {scene}: Bob ({SCENES[scene]['video']}) tegenover het spel")
        for k in mr:
            if k in ("kal",): continue
            print(f"  {k:15s} Bob {mr[k]}\n  {'':15s} spel {ms[k]}")
        print("  strook:", st, "\n  naast elkaar:", mp4, gif, "\n  vormsjabloon:", os.path.join(uit, f"sjabloon-{scene}.png"))
        # regressie: de snelheden van het spel binnen het gemeten bereik (mediaan en p90 hooguit 1,6 × die van Bob)
        if ms["snel"] and mr["snel"] and (ms["snel"][2] > mr["snel"][2] * 1.6 or ms["snel"][4] > mr["snel"][4] * 1.6): print("  FOUT: het spel zwemt sneller dan op Bobs opname"); fout += 1
    sys.exit(1 if fout else 0)
