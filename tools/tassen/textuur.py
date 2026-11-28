# python tools/tassen/textuur.py <map met de productfoto's van de Trakker NXG Carryall (anglingdirect.co.uk, carryall_6.jpg = c6.jpg)>
# Maakt de texturen voor de vistassen uit de detailfoto van de Trakker NXG Carryall (anglingdirect.co.uk, 700 px):
#   stof.jpg / stof-normaal.jpg : naadloos 600D-polyesterweefsel, uit een vlak stuk stof van c6 geknipt, belichting eruit,
#                                 grijs gemaakt (de kleur komt per tas uit de materiaalkleur, glTF baseColorFactor)
#   logo.jpg                    : het rubberen trakker-logoplaatje van c6
# Nodig: numpy, opencv-python.
import sys, os
import numpy as np, cv2
BRON = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__))
c6 = cv2.imread(os.path.join(BRON, 'c6.jpg'))
c6 = cv2.warpAffine(c6, cv2.getRotationMatrix2D((370, 322), -18.5, 1.0), (700, 700))   # rechtzetten: logo en weefsel horizontaal
N = 160
c = c6[238:238 + N, 490:490 + N].astype(np.float32)
g = cv2.cvtColor(c, cv2.COLOR_BGR2GRAY)
g = g / cv2.GaussianBlur(g, (0, 0), 12)                  # belichting eruit: alleen het weefsel blijft
# naadloos: kopie half verschoven onder een vlakke rand mengen (het weefsel is fijn, de naad valt weg)
r = np.roll(g, (N // 2, N // 2), (0, 1))
t = np.minimum(np.arange(N), N - 1 - np.arange(N)) / (N / 2)
w = np.clip(np.minimum.outer(t, t) * 4.0 - 0.2, 0, 1)
g = g * w + r * (1 - w)
g = cv2.resize(g, (256, 256), interpolation=cv2.INTER_CUBIC)
g = (g - g.mean()) * 0.9 + 1.0                            # gemiddeld 1.0, contrast iets zachter
cv2.imwrite(os.path.join(HIER, 'stof.jpg'), np.clip(g * 200, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])
h = cv2.GaussianBlur(g, (0, 0), 0.7); h = h - cv2.GaussianBlur(h, (0, 0), 5)
def wg(a, ax): return (np.roll(a, -1, ax) - np.roll(a, 1, ax)) / 2
dx, dy = wg(h, 1) * 4, wg(h, 0) * 4
n = np.dstack([-dx, dy, np.ones_like(dx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
cv2.imwrite(os.path.join(HIER, 'stof-normaal.jpg'), ((n[..., ::-1] * 0.5 + 0.5) * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])
logo = c6[296:350, 276:464]
cv2.imwrite(os.path.join(HIER, 'logo.jpg'), cv2.resize(logo, (256, 72), interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 92])
print('klaar', g.mean())
