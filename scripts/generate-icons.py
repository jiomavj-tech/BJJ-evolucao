"""Generate the original BJJ Evolução app icon (RGB, full-bleed, no external font).
Usage: python scripts/generate-icons.py --size 512 > assets/icon-512.png
Pillow only; canonical artwork geometry also in assets/icon-source.svg.
"""
import argparse,sys,io
from PIL import Image, ImageDraw
p=argparse.ArgumentParser()
p.add_argument('--size',type=int,choices=[180,192,512,1024],required=True)
size=p.parse_args().size
S=4
im=Image.new('RGB',(512*S,512*S),'#0c1513')
d=ImageDraw.Draw(im)
def rect(box,r,fill):
    d.rounded_rectangle([round(v*S) for v in box],radius=round(r*S),fill=fill)
def polygon(segments,fill):
    points=[]
    for seg in segments:
        if len(seg)==2:
            points.append(seg)
        else:
            x0,y0=points[-1];x1,y1,x2,y2,x3,y3=seg
            for j in range(1,33):
                t=j/32;u=1-t
                points.append((u**3*x0+3*u*u*t*x1+3*u*t*t*x2+t**3*x3,u**3*y0+3*u*u*t*y1+3*u*t*t*y2+t**3*y3))
    d.polygon([(round(x*S),round(y*S)) for x,y in points],fill=fill)
rect([35,35,477,477],118,'#1b2a25')
rect([87,87,425,425],82,'#b2ec74')
polygon([(130,157),(216,157),(253,157,277,177,277,207),(277,231,264,246,246,254),(272,262,287,280,287,305),(287,337,262,357,224,357),(130,357)],'#101a12')
polygon([(169,190),(169,237),(211,237),(229,237,239,229,239,213),(239,198,229,190,211,190)],'#b2ec74')
polygon([(169,269),(169,324),(220,324),(239,324,249,314,249,296),(249,279,239,269,220,269)],'#b2ec74')
polygon([(324,144),(344,144),(344,167),(367,167),(367,187),(344,187),(344,210),(324,210),(324,187),(301,187),(301,167),(324,167)],'#101a12')
out=im.resize((size,size),Image.Resampling.LANCZOS)
out.save(sys.stdout.buffer,format='PNG',optimize=True)
