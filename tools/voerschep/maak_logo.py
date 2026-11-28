# maakt tools/voerschep/logo.png: wit Ultimate-logo (icoon + woordmerk) op transparant, afgeleid van het merklogo
import sys
from PIL import Image, ImageFilter, ImageChops
bron, uit, check = sys.argv[1:4]
im = Image.open(bron).convert('L')
a = ImageChops.invert(im)                       # rood/donker -> hoog
a = a.resize((im.size[0]*8, im.size[1]*8), Image.BICUBIC).filter(ImageFilter.GaussianBlur(4))
a = a.point(lambda v: 0 if v < 70 else (255 if v > 110 else (v-70)*255//40))
a = a.crop(a.getbbox())
W, H = 1024, 256
out = Image.new('RGBA', (W, H), (240, 240, 240, 0))
s = min((W-24)/a.size[0], (H-24)/a.size[1]); a2 = a.resize((int(a.size[0]*s), int(a.size[1]*s)), Image.LANCZOS)
wit = Image.new('RGBA', a2.size, (240, 240, 240, 255)); wit.putalpha(a2)
out.paste(wit, ((W-a2.size[0])//2, (H-a2.size[1])//2), wit)
out.save(uit)
bg = Image.new('RGBA', (W, H), (20, 20, 20, 255)); bg.alpha_composite(out); bg.convert('RGB').save(check)
