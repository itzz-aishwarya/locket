"""Pixel heart-locket emblem (17x17 art px) as an inline SVG string, same shading rules."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
def hx(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def mix(a,b,t): a,b=hx(a),hx(b); return "#"+"".join("%02x"%round(a[i]+(b[i]-a[i])*t) for i in range(3))
INK="#5A3A57"
heart=set()
for y in range(17):
    for x in range(17):
        cx=x+0.5
        if ((cx-5.2)**2+(y+0.5-7.2)**2<=3.9**2) or ((cx-11.8)**2+(y+0.5-7.2)**2<=3.9**2): heart.add((x,y))
        hw=7.6-(y-7)*1.0
        if 7<=y<=15 and abs(cx-8.5)<=hw: heart.add((x,y))
rim={c for c in heart if any((c[0]+dx,c[1]+dy) not in heart for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)))}
px={}
for c in heart: px[c]="#F7B9CB"
for (x,y) in heart-rim:
    if (x-1,y) in rim or (x,y-1) in rim: px[(x,y)]=mix("#F7B9CB","#FFFFFF",0.45)
    if (x+1,y) in rim or (x,y+1) in rim: px[(x,y)]=mix("#F7B9CB","#8C3D6E",0.28)
for (x,y) in rim: px[(x,y)]="#FFD68A" if (x+y)%2==0 or y<9 else mix("#FFD68A","#8C3D6E",0.28)
for c in [(8,9),(9,9),(8,10),(9,10)]: px[c]="#FFFFFF" if c==(8,9) else "#FF8FB1"
bail={(7,1),(8,1),(9,1),(6,2),(10,2),(7,3),(9,3),(8,3)}
for c in bail: px[c]="#FFD68A"
shape=set(px)
for (x,y) in list(shape):
    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
        n=(x+dx,y+dy)
        if n not in shape: px.setdefault(n,INK)
paths={}
for y in range(-1,19):
    x=-1
    while x<19:
        c=px.get((x,y))
        if not c: x+=1; continue
        e=x
        while px.get((e,y))==c: e+=1
        paths[c]=paths.get(c,"")+f"M{x+1} {y+1}h{e-x}v1h-{e-x}z"; x=e
svg='<svg width="80" height="80" viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true">'+"".join(f'<path fill="{c}" d="{d}"></path>' for c,d in paths.items())+'</svg>'
open(os.path.join(HERE,"emblem.svg.txt"),"w").write(svg); print(len(svg))
