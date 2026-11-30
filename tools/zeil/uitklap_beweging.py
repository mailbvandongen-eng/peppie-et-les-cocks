# De beweging van het uitklapbare afdekzeil (zuiver rekenwerk, alleen numpy; gebruikt door afdekzeil-uitklap.py).
#   python tools/zeil/uitklap_beweging.py        -> rekent de hele beweging door en drukt de controles af
#
# Het zeil (3 x 4 m) is gevouwen zoals in de verpakking: 3 m in 8 banen van 37,5 cm (x), 4 m in 10 banen van 40 cm (z),
# om en om (harmonica). Uitklappen gaat zoals één mens dat doet:
#   fase 1 "strook": hij pakt het pak aan de voorkant, tilt het schuin op en loopt achteruit; het pak klapt baan voor baan
#           om (de even baan scharniert over de vouw op de grond, de rest van het pak blijft in de handen), tot er een
#           strook van 37,5 cm x 4 m ligt. De laatste baan slaat hij los om.
#   fase 2 "open":  hij pakt het uiteinde van de stapel en loopt langs de strook: de stapel klapt als een golf met hem mee
#           twee banen opzij; aan het eind keert hij om en loopt terug voor de volgende twee banen. Vier keer.
# Opvouwen is dezelfde beweging achterstevoren.
#
# Assen: spel-assen, x van -1,5 tot 1,5 (banen i = 1..8), z van -2 tot 2 (banen j = 1..10), y omhoog; baan (1, 1) blijft liggen.
# Scharnieren: z-baan j draait om de x-as door zijn vouw met baan j-1 (hoek phi, pi = dichtgevouwen), en binnen elke z-baan
# draait x-baan i om de z-as door zijn vouw met baan i-1 (hoek psi), aan beide einden van de z-baan apart (station a en b),
# zodat de golf van fase 2 het doek kan laten torderen. De scharnier-assen liggen een halve laagdikte naast het doek:
# zo komen de 80 lagen netjes op elkaar (samen 28 mm) en raakt geen laag een andere.
import numpy as np, json

BW, BD = 0.375, 0.40          # baanbreedte langs x, langs z
NI, NJ = 8, 10
PAK_H = 0.028
P = PAK_H / (NI * NJ - 1)     # afstand tussen twee lagen in het pak
FPS = 20
SUB = 8                       # vakjes per baan
ZOOM = 0.035
PI = np.pi

def sm(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def ramp(t, a, b): return sm((t - a) / (b - a))
def lin(t, a, b): return np.clip((t - a) / (b - a), 0, 1)
def overdracht(th): return sm((th / PI - 0.55) / 0.45)      # 1 = nog dicht, 0 = ver genoeg open: de kanteling gaat naar de volgende stapel
def glad(a, sigma, dt):                                     # gaussisch afvlakken langs de tijd (as 0)
    n = int(3 * sigma / dt); k = np.exp(-0.5 * (np.arange(-n, n + 1) * dt / sigma) ** 2); k /= k.sum()
    b = np.concatenate([np.repeat(a[:1], n, 0), a, np.repeat(a[-1:], n, 0)], 0)
    return np.stack([np.convolve(b[:, c], k, 'valid') for c in range(a.shape[1])], 1) if a.ndim == 2 else np.convolve(b, k, 'valid')

# ---------- tijdschema (seconden) ----------
KANTEL1, KANTEL2 = 0.45, 0.50                 # zo schuin houdt hij het pak / het stapel-eind (rad)
T_REIK = 0.5; T_KANTEL = 1.0; TF = 1.15       # reiken, optillen, tijd per omklap
F1 = [T_KANTEL + k * TF for k in range(4)]    # begin van omklap 1..4
T_LEG = F1[3] + TF; T_GREEP = T_LEG + 0.5; T_F5 = T_GREEP + 0.4; T_F5E = T_F5 + 1.1; T_LOS = T_F5E + 0.3
T_LOOP = T_LOS + 1.2; T_REIK2 = T_LOOP + 0.5
TP, RUST = 3.4, 0.25                          # tijd per gang langs de strook, adempauze bij het keren
G1 = T_REIK2; G2 = G1 + TP + RUST; G3 = G2 + TP + RUST
T_LEG2 = G3 + TP; T_GREEP2 = T_LEG2 + 0.4; G4 = T_GREEP2 + 0.4; T_G4E = G4 + TP; T_LOS2 = T_G4E + 0.3; DUUR = T_LOS2 + 0.7
GANG = [(G1, -1), (G2, 1), (G3, -1), (G4, 1)]               # (begintijd, looprichting langs z)
LA, LB = 2.2, 0.8                             # golf: zoveel meter vóór hem komt het doek al omhoog, zoveel erachter zakt het nog

def golf(u):                                  # u = afstand vóór de handen (m) -> deel van 180° dat nog dicht is
    return 0.5 * (1 - np.cos(PI * np.clip((u + LB) / (LA + LB), 0, 1)))

def beweging(fps=FPS):
    N = int(round(DUUR * fps)) + 1; t = np.arange(N) / fps; dt = 1 / fps
    # ----- fase 1: phi[n, j] -----
    def omklap(t0, duur):
        u = lin(t, t0, t0 + duur); return PI * (1 - (u - 0.5 * np.sin(2 * PI * u) / (2 * PI)))
    th1 = [None] + [omklap(F1[k], TF) for k in range(4)] + [omklap(T_F5, T_F5E - T_F5)]      # th1[k], k = 1..5
    g1 = -KANTEL1 * ramp(t, T_REIK, T_KANTEL) * (1 - ramp(t, T_LEG, T_GREEP))
    phi = np.zeros((N, NJ + 1))
    for k in range(1, 6):
        phi[:, 2 * k] = th1[k]
        if k < 5:
            a = 1.0 if k == 1 else 1 - overdracht(th1[k])
            phi[:, 2 * k + 1] = th1[k] + g1 * a * overdracht(th1[k + 1])
    # ----- fase 2: psi[n, i, j, s] -----
    zs = np.array([[-2 + (j - 1) * BD, -2 + j * BD] for j in range(1, NJ + 1)])          # z van station a en b per z-baan
    q = []; zh = np.full(N, 1.8); gang_nu = np.zeros(N, int)
    for g, (t0, d) in enumerate(GANG):
        fijn = np.arange(-0.5, TP + 0.5, 0.01); qq = np.interp(fijn, [0.15, 0.75, TP - 0.6, TP - 0.15], [-LA - 0.05, 0.2, 3.8, 4 + LB + 0.05])
        qq = glad(qq, 0.10, 0.01); qg = np.interp(t - t0, fijn, qq); q.append(qg)
        nu = t >= t0; zh[nu] = (2 * -d) + d * np.clip(qg[nu], 0.2, 3.8); gang_nu[nu] = g
    th2 = [None]
    for g, (t0, d) in enumerate(GANG):
        u = (zs[None] - (-2 * d)) * d - q[g][:, None, None]; th2.append(PI * golf(u))     # (N, 10, 2)
    env = ramp(t, T_REIK2, T_REIK2 + 0.4) * (1 - ramp(t, T_LEG2, T_GREEP2))
    g2 = -KANTEL2 * env[:, None, None] * np.exp(-((zs[None] - zh[:, None, None]) / 0.75) ** 2)
    psi = np.full((N, NI + 1, NJ, 2), PI)
    for k in range(1, 5):
        psi[:, 2 * k] = th2[k]
        if k < 4:
            a = 1.0 if k == 1 else 1 - overdracht(th2[k])
            psi[:, 2 * k + 1] = th2[k] + g2 * a * overdracht(th2[k + 1])
    psi[:, :2] = 0
    return dict(N=N, t=t, dt=dt, phi=phi, psi=psi, zh=zh, gang=gang_nu, zs=zs)

# ---------- voorwaartse kinematica: per bot de 4x4 die het platte zeil naar de houding brengt ----------
def rotX(a, y0, z0):
    c, s = np.cos(a), np.sin(a); M = np.zeros(a.shape + (4, 4)); M[..., 0, 0] = 1; M[..., 3, 3] = 1
    M[..., 1, 1] = c; M[..., 1, 2] = -s; M[..., 2, 1] = s; M[..., 2, 2] = c
    M[..., 1, 3] = y0 - c * y0 + s * z0; M[..., 2, 3] = z0 - s * y0 - c * z0; return M
def rotZ(a, x0, y0):
    c, s = np.cos(a), np.sin(a); M = np.zeros(a.shape + (4, 4)); M[..., 2, 2] = 1; M[..., 3, 3] = 1
    M[..., 0, 0] = c; M[..., 0, 1] = -s; M[..., 1, 0] = s; M[..., 1, 1] = c
    M[..., 0, 3] = x0 - c * x0 + s * y0; M[..., 1, 3] = y0 - s * x0 - c * y0; return M
def as_z(j): return (7.5 * P if j % 2 == 0 else -0.5 * P), -2 + (j - 1) * BD        # (y, z) van de scharnieras van z-baan j
def as_x(i): return -1.5 + (i - 1) * BW, (0.5 * P if i % 2 == 0 else -0.5 * P)      # (x, y) van de scharnieras van x-baan i
def hoek_z(j, phi): return -phi if j % 2 == 0 else phi                              # draaiing om +x
def hoek_x(i, psi): return psi if i % 2 == 0 else -psi                              # draaiing om +z

def kinematica(B):
    """Geeft TZ[n, j] (j = 1..10 op index j) en TX[n, i, j-1, s] (i = 1..8 op index i)."""
    N = B['N']; TZ = np.zeros((N, NJ + 1, 4, 4)); TZ[:, 1] = np.eye(4)
    for j in range(2, NJ + 1):
        y0, z0 = as_z(j); TZ[:, j] = TZ[:, j - 1] @ rotX(hoek_z(j, B['phi'][:, j]), y0, z0)
    TX = np.zeros((N, NI + 1, NJ, 2, 4, 4)); TX[:, 1] = TZ[:, 1:, None]
    for i in range(2, NI + 1):
        x0, y0 = as_x(i); TX[:, i] = TX[:, i - 1] @ rotZ(hoek_x(i, B['psi'][:, i]), x0, y0)
    return TZ, TX

# ---------- het raster van het doek en de gewichten ----------
def lijnen(n_baan, breed):
    L = np.linspace(0, n_baan * breed, n_baan * SUB + 1); L[1] = ZOOM; L[-2] = n_baan * breed - ZOOM; return L
XS, ZS = lijnen(NI, BW) - 1.5, lijnen(NJ, BD) - 2.0
def raster():
    """Het doek als 80 losse vakken van 9 x 9 punten (de punten op een vouw bestaan dubbel: elk vak draait met zijn eigen bot,
    anders krijgt een omgeklapte baan langs de vouw de normaal van zijn buurman en wordt hij daar donker).
    Geeft co (V, 3), per punt x-baan i, z-baan j en gewicht f van station b, en de vierhoeken (per vak 8 x 8)."""
    co, I, J, f, vier = [], [], [], [], []; n = SUB + 1
    for j in range(1, NJ + 1):
        for i in range(1, NI + 1):
            b0 = len(co); xs = XS[(i - 1) * SUB:i * SUB + 1]; zs = ZS[(j - 1) * SUB:j * SUB + 1]
            for b in range(n):
                for a in range(n): co.append((xs[a], 0.0, zs[b])); I.append(i); J.append(j); f.append(min(1.0, max(0.0, (zs[b] - (-2 + (j - 1) * BD)) / BD)))
            for b in range(SUB):
                for a in range(SUB): vier.append((b0 + b * n + a, b0 + (b + 1) * n + a, b0 + (b + 1) * n + a + 1, b0 + b * n + a + 1))
    return np.array(co), np.array(I), np.array(J), np.array(f), np.array(vier)

def punt(TX, i, x, y, z):
    """Waar ligt het punt (x, y, z) van het platte zeil, als het aan x-baan i vastzit? TX van kinematica(); z mag per beeld verschillen."""
    N = TX.shape[0]; z = np.broadcast_to(np.asarray(z, float), (N,)); j = np.clip(np.floor((z + 2) / BD).astype(int), 0, NJ - 1); f = (z + 2) / BD - j
    p = np.stack([np.full(N, x), np.full(N, y), z, np.ones(N)], 1); n = np.arange(N)
    a = np.einsum('nab,nb->na', TX[n, i, j, 0], p); b = np.einsum('nab,nb->na', TX[n, i, j, 1], p)
    return (a * (1 - f[:, None]) + b * f[:, None])[:, :3]

def speler(B, TX):
    """De polsen (greepL, greepR), de voeten (speler) en waar hij heen kijkt (kijk), per beeld, en de greepsterkte."""
    N, t, dt = B['N'], B['t'], B['dt']
    # fase 1: de zijkanten van het pak, 10 cm achter de voorrand (vouw 9|10); daarna de losse rand van baan 10
    def z_punt(j, x, y, z): return punt(TX, 1, x, y, z)       # x-baan 1 = de z-baan zelf (het hele pak is één baan breed)
    a = {k: z_punt(9, x, 0.012, 1.6 - 0.10) for k, x in (('L', -1.5 - 0.03), ('R', -1.125 + 0.03))}
    b = {k: z_punt(10, x, 0.0, 2.0 - 0.05) for k, x in (('L', -1.5 + 0.06), ('R', -1.125 - 0.06))}
    w1 = ramp(t, T_GREEP, T_F5)[:, None]
    f1 = {k: a[k] * (1 - w1) + b[k] * w1 + np.array([0, 0.035, 0.05]) for k in 'LR'}
    # fase 2: het eind van de stapel aan zijn kant (vouw 7|8), handen 30 cm uit elkaar; in de laatste gang de losse rand van baan 8
    zh = B['zh']; w2 = ramp(t, T_GREEP2, G4)[:, None]
    f2 = {}
    for k, dz in (('L', 0.15), ('R', -0.15)):                 # hij kijkt naar -x: links is +z
        c = punt(TX, 7, 1.125 - 0.03, 0.012, zh + dz); d = punt(TX, 8, 1.5 - 0.03, 0.0, zh + dz)
        f2[k] = c * (1 - w2) + d * w2 + np.array([0.05, 0.035, 0])
    in2 = t >= T_LOOP - 0.6
    gr = {k: np.where(in2[:, None], f2[k], f1[k]) for k in 'LR'}
    sterk = np.interp(t, [0, T_REIK, T_F5E, T_LOS, T_LOOP, T_REIK2, T_G4E, T_LOS2], [0, 1, 1, 0, 0, 1, 1, 0])
    # voeten: fase 1 een halve meter vóór de handen (hij loopt achteruit, +z); fase 2 een halve meter naast de handen (+x)
    m1 = (f1['L'] + f1['R']) / 2; m2 = (f2['L'] + f2['R']) / 2
    v1 = np.stack([np.full(N, -1.3125), m1[:, 2] + 0.5], 1); v2 = np.stack([m2[:, 0] + 0.5, m2[:, 2]], 1)
    n_los = int(round(T_LOS / dt)); v1[n_los:] = v1[n_los]
    n_r2 = int(round(T_LOOP / dt)); n_e = int(round(T_LOS2 / dt)); v2[:n_r2] = v2[n_r2]
    w = ramp(t, T_LOS, T_LOOP)[:, None]; voet = v1 * (1 - w) + v2 * w
    voet[n_e:, 0] += 0.45 * ramp(t[n_e:], T_LOS2, DUUR - 0.1)
    voet = glad(voet, 0.12, dt)
    vz = np.gradient(voet[:, 1], dt)
    r1 = np.stack([np.zeros(N), -np.ones(N)], 1); r2 = np.stack([-np.ones(N), 0.45 * np.clip(vz / 1.5, -1, 1)], 1)
    r = glad(r1 * (1 - w) + r2 * w, 0.15, dt); r /= np.linalg.norm(r, axis=1, keepdims=True)
    V3 = lambda a: np.stack([a[:, 0], np.zeros(N), a[:, 1]], 1)
    return dict(greepL=gr['L'], greepR=gr['R'], speler=V3(voet), kijk=V3(voet + r), sterk=sterk)

def extra():
    """Wat het spel verder moet weten: wanneer hij vasthoudt, wanneer het reliëf (kreukels) per banenpaar komt, de klappen."""
    r3 = lambda a: [round(float(x), 2) for x in a]
    return dict(duur=round(DUUR, 2), fps=FPS,
        greep=[r3(p) for p in zip([0, T_REIK, T_F5E, T_LOS, T_LOOP, T_REIK2, T_G4E, T_LOS2], [0, 1, 1, 0, 0, 1, 1, 0])],
        relief=[r3((e, e + 0.9)) for e in (G1 + TP, G2 + TP, G3 + TP, T_G4E)],
        klap=r3([f + TF * 0.75 for f in F1] + [T_F5E - 0.15] + [g + TP - 0.3 for g, _ in GANG]),
        fase2=round(T_LOOP, 2))

def skin(B, TZ, TX, co, I, J, f, n):
    """De punten van het doek op beeld n (lineaire menging tussen de twee stations, zoals de skin in het spel)."""
    p = np.concatenate([co, np.ones((len(co), 1))], 1)
    a = np.einsum('vab,vb->va', TX[n, I, J - 1, 0], p); b = np.einsum('vab,vb->va', TX[n, I, J - 1, 1], p)
    return (a * (1 - f[:, None]) + b * f[:, None])[:, :3]

if __name__ == '__main__':
    B = beweging(); TZ, TX = kinematica(B); S = speler(B, TX); co, I, J, f, vier = raster()
    print('beelden', B['N'], 'duur %.2f s' % DUUR, 'laagafstand %.3f mm' % (P * 1000))
    laag = (9, None); rek = 0; rand = [(0, 1), (1, 2), (2, 3), (3, 0)]; l0 = [np.linalg.norm(co[vier[:, a]] - co[vier[:, b]], axis=1) for a, b in rand]
    for n in range(B['N']):
        q = skin(B, TZ, TX, co, I, J, f, n); y = q[:, 1].min()
        if y < laag[0]: laag = (y, n)
        for k, (a, b) in enumerate(rand): rek = max(rek, np.abs(np.linalg.norm(q[vier[:, a]] - q[vier[:, b]], axis=1) / l0[k] - 1).max())
        if n in (0, B['N'] - 1): print('beeld', n, 'maat', np.round(np.ptp(q, 0), 4), 'min', np.round(q.min(0), 4), 'max', np.round(q.max(0), 4))
    print('laagste punt %.2f mm op t = %.2f s; grootste rek van een vakje %.1f %%' % (laag[0] * 1000, laag[1] / FPS, rek * 100))
    for k in ('greepL', 'greepR'): print(k, 'hoogte min %.3f max %.3f' % (S[k][:, 1].min(), S[k][:, 1].max()))
    d = np.linalg.norm((S['greepL'] + S['greepR']) / 2 - S['speler'], axis=1); print('handen-voeten (horizontaal+hoogte) max %.2f m' % d.max())
    v = np.linalg.norm(np.gradient(S['speler'], B['dt'], axis=0), axis=1); print('loopsnelheid max %.2f m/s' % v.max())
    print(json.dumps(extra()))
