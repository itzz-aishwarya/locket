"""Regenerates only world 10 (Space Dock) of Push It!, keeping worlds 2-9 as they are in worlds.json.
The first run's Space Dock settings (4-5 crates, 13+ pushes, par 42-72 on 8x9) found 1 level in 8000 tries; this asks
for 4 crates on 8x9 or 9x9, 12+ pushes, par 40-76 (still the hardest world). Run: python games/shove/gen_space.py"""
import json, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_worlds import make, NAMES, HERE
from solve import solve, solve_pushes

name, sizes, gifts, (lo, hi), min_push, steps = 'Space Dock', [(8, 9), (9, 9)], (4, 4), (40, 76), 12, (160, 360)
worlds = json.load(open(os.path.join(HERE, 'worlds.json')))
assert [w['name'] for w in worlds][-1] == name
rnd, found, tries = random.Random(7009), [], 0
while len(found) < 14 and tries < 20000:
    tries += 1
    w, h = rnd.choice(sizes)
    rows = make(rnd, w, h, rnd.randint(*gifts), steps)
    if not rows: continue
    sol, pushes = solve_pushes(rows, limit=200_000)
    if sol is None or pushes < min_push: continue
    exact, pushes = solve(rows, limit=600_000)
    if exact is None or not (lo <= len(exact) <= hi): continue
    found.append({'rows': rows, 'par': len(exact), 'pushes': pushes, 'solution': exact})
    print(name, len(found), len(exact), pushes, flush=True)
found.sort(key=lambda l: (l['pushes'], l['par']))
pick = [found[round(i * (len(found) - 1) / 9)] for i in range(10)] if len(found) >= 10 else found
for i, lv in enumerate(pick): lv['name'] = NAMES[name][i]
print(name, 'kept', len(pick), 'of', tries, 'tries', flush=True)
if len(pick) == 10:
    worlds[-1] = {'name': name, 'levels': pick}
    json.dump(worlds, open(os.path.join(HERE, 'worlds.json'), 'w'), indent=1)
    json.dump([{'name': w['name'], 'levels': [{k: v for k, v in lv.items() if k != 'solution'} for lv in w['levels']]} for w in worlds],
              open(os.path.join(HERE, '..', '..', 'src', 'wrap', 'worlds.json'), 'w'))
    print('WROTE', flush=True)
else:
    print('NOT ENOUGH, files left as they were', flush=True)
