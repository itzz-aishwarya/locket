"""Big pixel heart locket (closed + two open halves) and a chain, same shading/outline rules as everything else."""
import os
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))
def hx(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def mix(a,b,t): a,b=hx(a),hx(b); return "#"+"".join("%02x"%round(a[i]+(b[i]-a[i])*t) for i in range(3))
def RAMP(b): return [mix(b,"#FFFFFF",.45), b, mix(b,"#8C3D6E",.28), mix(b,"#3B1F35",.62)]
GOLD=RAMP("#FFD68A"); PINK=RAMP("#F7B9CB"); VELVET=RAMP("#E98AA8"); CREAM=RAMP("#FFF3E8")
W,H=38,36
def heart(cx0=0):
    m=set()
    for y in range(H):
        for x in range(W):
            X=x+.5; Y=y+.5
            if (X-11)**2+(Y-11)**2<=10.2**2 or (X-27)**2+(Y-11)**2<=10.2**2: m.add((x,y))
            hw=19-(Y-11)*0.98
            if 11<=Y and abs(X-19)<=hw: m.add((x,y))
    return m
HEART=heart()
def edge(m,c): return any((c[0]+dx,c[1]+dy) not in m for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)))
def ring(m,k):
    out=set(); cur=set(m)
    for _ in range(k):
        e={c for c in cur if edge(cur,c)}; out|=e; cur-=e
    return out,cur
def outline(px,m,col):
    for (x,y) in m:
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            if (x+dx,y+dy) not in m: px.setdefault((x+dx,y+dy),col)
def shade(px,m,r,hl=True):
    for (x,y) in m:
        c=r[1]
        if (x+1,y) not in m or (x,y+1) not in m: c=r[2]
        elif hl and ((x-1,y) not in m or (x,y-1) not in m): c=r[0]
        px[(x,y)]=c
def save(px,name,w,h,ox=0,oy=0):
    im=Image.new("RGBA",(w,h),(0,0,0,0))
    for (x,y),c in px.items():
        if 0<=x+ox<w and 0<=y+oy<h: im.putpixel((x+ox,y+oy),hx(c)+(255,))
    im.save(os.path.join(HERE,name)); return im
# closed locket: gold rim, pink enamel face, raised small heart + gem, highlight, hinge + bail
px={}
rim,inner=ring(HEART,3)
shade(px,HEART,GOLD); shade(px,inner,PINK)
small=heart(); small={((x-19)//2+19,(y-11)//2+15) for (x,y) in HEART}   # half-size heart in the middle
shade(px,small,mix_ramp:=RAMP("#FCDCE6"))
for c in [(18,20),(19,20),(18,21),(19,21)]: px[c]="#FF8FB1"
px[(18,20)]="#FFFFFF"
for (x,y) in [(9,7),(10,7),(8,8),(9,8),(8,9)]: px[(x,y)]="#FFFFFF"     # shine
dots=[(x,y) for (x,y) in rim if (x+y)%5==0 and (x,y) in HEART and not edge(HEART,(x,y))]
for c in dots: px[c]=GOLD[0]
outline(px,set(px),GOLD[3])
bail={(17,-4),(18,-4),(19,-4),(20,-4),(16,-3),(21,-3),(16,-2),(21,-2),(17,-1),(18,-1),(19,-1),(20,-1)}
for c in bail: px[c]=GOLD[1]
outline(px,bail,GOLD[3])
save(px,"locket_closed.png",W+2,H+8,1,6)
# open halves: inner side shows a velvet lining with a cream stitched edge
def half(left):
    hm={(x,y) for (x,y) in HEART if (x<19 if left else x>=19)}
    p={}
    r,inn=ring(hm,2)
    shade(p,hm,GOLD); shade(p,inn,VELVET,hl=False)
    st,_=ring(inn,1)
    for (x,y) in st:
        if (x+y)%2==0: p[(x,y)]=CREAM[1]
    outline(p,set(p),GOLD[3])
    return p
pl=half(True); pr=half(False)
save(pl,"locket_half_l.png",21,H+2,1,1)
save({(x-18,y):c for (x,y),c in pr.items()},"locket_half_r.png",22,H+2,1,1)
# chain link strip (3x4 art per link, tiles vertically)
ch={}
for (x,y),c in {(1,0):GOLD[3],(0,1):GOLD[3],(2,1):GOLD[3],(1,1):GOLD[0],(0,2):GOLD[3],(2,2):GOLD[3],(1,3):GOLD[3],(1,2):GOLD[1]}.items(): ch[(x,y)]=c
save(ch,"chain.png",3,4)
# preview
prev=Image.new("RGBA",(120,50),(201,228,247,255))
prev.alpha_composite(Image.open(os.path.join(HERE,"locket_closed.png")),(2,2))
prev.alpha_composite(Image.open(os.path.join(HERE,"locket_half_l.png")),(50,6))
prev.alpha_composite(Image.open(os.path.join(HERE,"locket_half_r.png")),(80,6))
prev.resize((480,200),Image.NEAREST).save(os.path.join(HERE,"locket_preview.png")); print("ok")
