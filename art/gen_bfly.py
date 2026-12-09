"""Two-frame butterfly sprites (wings open / closed) with coloured outlines, as inline SVG."""
import os
HERE=os.path.dirname(os.path.abspath(__file__))
def hx(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def mix(a,b,t): a,b=hx(a),hx(b); return "#"+"".join("%02x"%round(a[i]+(b[i]-a[i])*t) for i in range(3))
def ramp(b): return [mix(b,"#FFFFFF",.45), b, mix(b,"#8C3D6E",.28), mix(b,"#8C3D6E",.5)]
FR={"a":["11.11","12b21",".2.2."],"b":[".1.1.",".1b1.","..b.."]}
def frame(g,r):
    cells={(x+1,y+1):{"1":r[0],"2":r[1],"b":"#5A3A57"}[c] for y,row in enumerate(g) for x,c in enumerate(row) if c!="."}
    out=dict()
    for (x,y) in cells:
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            n=(x+dx,y+dy)
            if n not in cells: out[n]=r[3]
    out.update(cells)
    by={}
    for (x,y),c in out.items(): by.setdefault(c,"");by[c]+=f"M{x} {y}h1v1h-1z"
    return "".join(f'<path fill="{c}" d="{d}"></path>' for c,d in by.items())
def svg(base,cls):
    r=ramp(base)
    return (f'<svg class="{cls}" width="28" height="20" viewBox="0 0 7 5" shape-rendering="crispEdges" aria-hidden="true">'
            f'<g class="lk-fa">{frame(FR["a"],r)}</g><g class="lk-fb">{frame(FR["b"],r)}</g></svg>')
open(os.path.join(HERE,"bfly.txt"),"w").write(svg("#F49AB8","lk-b1")+"\n"+svg("#CBB4EE","lk-b2")+"\n"+svg("#FFDA87","lk-b3"))
print("ok")
