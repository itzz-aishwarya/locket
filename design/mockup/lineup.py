"""Render avatar combos from the built Main.dc.html. usage: python lineup.py out.png 'h,e,o,hc,ec,oc,sk;...' [scale] [breath]"""
import sys, json, re, subprocess
from PIL import Image
out, spec = sys.argv[1], sys.argv[2]; Z = int(sys.argv[3]) if len(sys.argv) > 3 else 4
combos = [list(map(int, c.split(","))) for c in spec.split(";")]
js = r"""
const fs=require('fs'); const s=fs.readFileSync('project/Main.dc.html','utf8'); const a=s.indexOf('>',s.indexOf('<script type="text/x-dc" data-dc-script'))+1; const b=s.indexOf('</script>',a);
eval('class DCLogic{constructor(p){this.props=p||{}} setState(o){Object.assign(this.state,o)}}\n'+s.slice(a,b)+';globalThis.C=Component;globalThis.ITEMS=ITEMS');
const g=new C({start:'garden'}); const L=JSON.parse(process.argv[1]);
console.log(JSON.stringify(L.map(([h,e,o,hc,ec,oc,sk])=>({n:ITEMS.hair[h]+' / '+ITEMS.outfit[o], a:g.compose(ITEMS.hair[h],ITEMS.eyes[e],ITEMS.outfit[o],{hair:hc,eyes:ec,outfit:oc,skin:sk},false,0)}))));
"""
res = json.loads(subprocess.run(["node", "-e", js, json.dumps(combos)], capture_output=True, text=True, check=True).stdout)
W, H = 34, 50
cols = min(len(res), 8); rows_ = (len(res) + cols - 1) // cols
sheet = Image.new("RGBA", (cols * (W + 4), rows_ * (H + 4)), (252, 239, 243, 255))
for n, r in enumerate(res):
    t = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for k, dd in r["a"]["d"].items():
        col = r["a"]["c"].get(k)
        if not dd or not col: continue
        rgb = tuple(int(col[i:i+2], 16) for i in (1, 3, 5))
        for x, y, w in re.findall(r"M(\d+) (\d+)h(\d+)", dd):
            for xx in range(int(x), int(x) + int(w)): t.putpixel((xx, int(y)), rgb + (255,))
    sheet.alpha_composite(t, ((n % cols) * (W + 4) + 2, (n // cols) * (H + 4) + 2))
sheet.resize((sheet.width * Z, sheet.height * Z), Image.NEAREST).save(out)
print([r["n"] for r in res])
