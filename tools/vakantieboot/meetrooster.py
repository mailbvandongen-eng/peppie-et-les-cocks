# Fotometing: legt een pixelrooster met originele pixelcoordinaten over een uitsnede van een foto (om maten af te lezen).
# python -I grid.py foto out.png x0 y0 x1 y1 step [outwidth]
import sys
from PIL import Image, ImageDraw
f,out,x0,y0,x1,y1,step=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:8])
ow=int(sys.argv[8]) if len(sys.argv)>8 else 1000
im=Image.open(f).convert('RGB')
if x1<=0: x1=im.width
if y1<=0: y1=im.height
c=im.crop((x0,y0,x1,y1)); s=ow/c.width
c=c.resize((ow,int(c.height*s)),Image.LANCZOS); d=ImageDraw.Draw(c)
for x in range((x0//step+1)*step,x1,step):
    X=(x-x0)*s; big=x%(step*5)==0
    d.line([(X,0),(X,c.height)],fill=(255,0,255) if big else (0,255,255),width=1)
    d.text((X+2,2),str(x),fill=(255,255,0))
for y in range((y0//step+1)*step,y1,step):
    Y=(y-y0)*s; big=y%(step*5)==0
    d.line([(0,Y),(c.width,Y)],fill=(255,0,255) if big else (0,255,255),width=1)
    d.text((2,Y+1),str(y),fill=(255,255,0))
c.save(out); print(im.width,im.height,'scale',round(s,3))
