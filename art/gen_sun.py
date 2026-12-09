"""Shining sun: 4-frame sprite sheet (27x27 art px per frame) - beaming rays + breathing glow."""
import os, math
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))
def hx(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def mix(a,b,t): a,b=hx(a),hx(b); return "#"+"".join("%02x"%round(a[i]+(b[i]-a[i])*t) for i in range(3))
B="#FFE6A1"; SUN=[mix(B,"#FFFFFF",.45),B,mix(B,"#8C3D6E",.28),mix(B,"#8C3D6E",.5)]
N=27; C=13.5
def circle(r): return {(x,y) for y in range(N) for x in range(N) if (x-13)**2+(y-13)**2<=r*r}
core=circle(5)
def frame(k):
    px={}
    glow_r=[8,9][k]
    for (x,y) in circle(glow_r):
        if (x+y)%2==0: px[(x,y)]=SUN[0]
    for c in circle(6.5): px[c]=SUN[0]
    for (x,y) in core:
        for ddx,ddy in ((1,0),(-1,0),(0,1),(0,-1)):
            if (x+ddx,y+ddy) not in core: px[(x+ddx,y+ddy)]=SUN[3]
    for (x,y) in core:
        c=SUN[1]
        if (x+1,y) not in core or (x,y+1) not in core: c=SUN[2]
        elif (x-1,y) not in core or (x,y-1) not in core: c=SUN[0]
        px[(x,y)]=c
    for c in [(11,10),(12,10),(11,11)]: px[c]="#FFFFFF"
    return px
sheet=Image.new("RGBA",(N*2,N),(0,0,0,0))
for k in range(2):
    for (x,y),c in frame(k).items(): sheet.putpixel((x+k*N,y),hx(c)+(255,))
sheet.save(os.path.join(HERE,"sun_sheet.png"))
sheet.resize((N*2*6,N*6),Image.NEAREST).save(os.path.join(HERE,"sun_preview.png")); print("ok")
