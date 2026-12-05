# Houtnerf voor de stelen van het tuingereedschap (5-12): een strook uit ambientCG "Wood049" (CC0, tools/vakantieboot/dl/Wood049),
# lichter en geler gemaakt naar essenhout (de stelen van Polet zijn es), 512 x 128: u = langs de steel (1 m per herhaling), v = rondom.
# De bovenrand loopt in de onderrand over (gespiegeld), zodat er rondom de steel geen naad is.
# python tools/gereedschap/hout.py <uit.png>
import sys
from PIL import Image, ImageEnhance, ImageOps
src = Image.open('tools/vakantieboot/dl/Wood049/Wood049_1K-JPG_Color.jpg').convert('RGB').crop((0, 300, 1024, 428))
src = Image.blend(ImageEnhance.Color(src).enhance(0.8), Image.new('RGB', src.size, (205, 170, 118)), 0.42)
src = ImageEnhance.Brightness(src).enhance(1.12)
half = src.resize((512, 64), Image.LANCZOS); uit = Image.new('RGB', (512, 128)); uit.paste(half, (0, 0)); uit.paste(ImageOps.flip(half), (0, 64))
uit.save(sys.argv[1]); print('hout', uit.size)
