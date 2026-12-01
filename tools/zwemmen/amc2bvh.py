# python3 amc2bvh.py <skelet.asf> <beweging.amc> <uit.bvh> [van] [tot]
# Zet een CMU-opname (Acclaim ASF/AMC) om naar BVH. Per bot: BVH-draaiing = C · M · C⁻¹, met C = de as van het bot (ASF "axis")
# en M = de draaiing uit de AMC in de volgorde van de dof's. De rusthouding van de BVH ligt langs de wereldassen.
import sys, math
import numpy as np

def rot(as_, hoek):
    a = math.radians(hoek); c, s = math.cos(a), math.sin(a)
    if as_ == "x": return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    if as_ == "y": return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])

def lees_asf(pad):
    regels = [r.strip() for r in open(pad) if r.strip() and not r.startswith("#")]
    botten, ouders, i, schaal = {}, {}, 0, 1.0
    while i < len(regels):
        r = regels[i]
        if r.startswith("length"):
            schaal = float(r.split()[1])
        if r == "begin":
            b = {"dof": []}
            i += 1
            while regels[i] != "end":
                d = regels[i].split()
                if d[0] == "name": b["naam"] = d[1]
                elif d[0] == "direction": b["dir"] = np.array(list(map(float, d[1:4])))
                elif d[0] == "length": b["len"] = float(d[1])
                elif d[0] == "axis": b["axis"] = (list(map(float, d[1:4])), d[4].lower())
                elif d[0] == "dof": b["dof"] = [x[1] for x in d[1:]]
                i += 1
            botten[b["naam"]] = b
        if r.startswith(":hierarchy"):
            i += 2
            while regels[i] != "end":
                d = regels[i].split(); ouders.update({k: d[0] for k in d[1:]}); i += 1
        i += 1
    for b in botten.values():
        (ax, volg) = b["axis"]; C = np.eye(3)
        for k, h in zip(volg, ax): C = rot(k, h) @ C   # statisch XYZ: C = Rz Ry Rx (zoals AMCParser/transforms3d "sxyz")
        b["C"] = C
    return botten, ouders, schaal

def main():
    asf, amc, uit = sys.argv[1:4]; van = int(sys.argv[4]) if len(sys.argv) > 4 else 1; tot = int(sys.argv[5]) if len(sys.argv) > 5 else 10**9
    botten, ouders, schaal = lees_asf(asf)
    kinderen = {}; [kinderen.setdefault(p, []).append(k) for k, p in ouders.items()]
    m = 0.0254 / schaal   # CMU-lengte-eenheid: inch / length-factor -> meter
    frames, huidig = [], None
    for r in open(amc):
        r = r.strip()
        if not r or r.startswith("#") or r.startswith(":"): continue
        if r.split()[0].isdigit() and len(r.split()) == 1:
            n = int(r); huidig = {} if van <= n <= tot else None
            if huidig is not None: frames.append(huidig)
            continue
        if huidig is not None: d = r.split(); huidig[d[0]] = list(map(float, d[1:]))
    volgorde = []
    def schrijf(naam, diep, f, offset):
        kids = kinderen.get(naam, []); ins = "  " * diep
        if naam == "root": f.write(f"ROOT root\n{{\n{ins}  OFFSET 0 0 0\n{ins}  CHANNELS 6 Xposition Yposition Zposition Zrotation Yrotation Xrotation\n")
        else: f.write(f"{ins}JOINT {naam}\n{ins}{{\n{ins}  OFFSET {offset[0]:.5f} {offset[1]:.5f} {offset[2]:.5f}\n{ins}  CHANNELS 3 Zrotation Yrotation Xrotation\n")
        volgorde.append(naam)
        b = botten.get(naam); eind = b["dir"] * b["len"] * m if b else np.zeros(3)
        if kids:
            for k in kids: schrijf(k, diep + 1, f, eind if naam != "root" else np.zeros(3))
        else: f.write(f"{ins}  End Site\n{ins}  {{\n{ins}    OFFSET {eind[0]:.5f} {eind[1]:.5f} {eind[2]:.5f}\n{ins}  }}\n")
        f.write(f"{ins}}}\n")
    def zyx(R):   # matrix -> Z, Y, X Euler (R = Rz Ry Rx), graden
        y = math.asin(max(-1, min(1, -R[2, 0]))); x = math.atan2(R[2, 1], R[2, 2]); z = math.atan2(R[1, 0], R[0, 0])
        return [math.degrees(z), math.degrees(y), math.degrees(x)]
    with open(uit, "w") as f:
        f.write("HIERARCHY\n"); schrijf("root", 0, f, np.zeros(3))
        f.write(f"MOTION\nFrames: {len(frames)}\nFrame Time: {1/120:.6f}\n")
        for fr in frames:
            rij = []
            for naam in volgorde:
                w = fr.get(naam, [])
                if naam == "root":
                    tx, ty, tz, rx, ry, rz = w; R = rot("z", rz) @ rot("y", ry) @ rot("x", rx)
                    rij += [tx * m, ty * m, tz * m] + zyx(R); continue
                b = botten[naam]; M = np.eye(3)
                for d, h in zip(b["dof"], w): M = rot(d, h) @ M   # statisch in de volgorde van de dof's: rx ry rz -> M = Rz Ry Rx
                R = b["C"] @ M @ b["C"].T; rij += zyx(R)
            f.write(" ".join(f"{v:.4f}" for v in rij) + "\n")
    print("frames", len(frames), "botten", len(volgorde))

main()
