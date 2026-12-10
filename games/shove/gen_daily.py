"""The Daily gift pool: puzzles made by playing backwards, kept apart from the solo levels (decision 72).

A room is drawn at random (8 x 8 or 8 x 9 with a few inner walls); the gifts start on their hearts and the girl walks about
pulling them (the reverse of pushing), so every puzzle made this way can be solved. solve.py then finds the fewest moves,
which becomes par, and only puzzles in a friendly range are kept (some planning needed, but a few minutes at most).
Writes daily.json; the app picks puzzle (days since 2026-01-01) mod the pool size, so the whole circle gets the same one.
Run: python games/shove/gen_daily.py"""
import json, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from solve import solve

HERE = os.path.dirname(os.path.abspath(__file__))
D4 = ((0, -1), (0, 1), (-1, 0), (1, 0))

def room(rnd, w, h):
    while True:
        walls = {(x, y) for y in range(h) for x in range(w) if x in (0, w - 1) or y in (0, h - 1)}
        for _ in range(rnd.randint(4, 8)):   # inner walls: single blocks and short bars
            x, y = rnd.randint(1, w - 2), rnd.randint(1, h - 2)
            walls.add((x, y))
            if rnd.random() < .5:
                dx, dy = rnd.choice(D4); walls.add((min(w - 2, max(1, x + dx)), min(h - 2, max(1, y + dy))))
        free = [(x, y) for y in range(h) for x in range(w) if (x, y) not in walls]
        seen, todo = {free[0]}, [free[0]]
        while todo:
            x, y = todo.pop()
            for dx, dy in D4:
                n = (x + dx, y + dy)
                if n not in walls and n not in seen: seen.add(n); todo.append(n)
        if len(seen) == len(free) and len(free) >= min(26, (w - 2) * (h - 2) - 6): return walls, free   # enough room to move

def make(rnd):
    w, h = 8, rnd.choice((8, 9))
    walls, free = room(rnd, w, h)
    n = rnd.choice((3, 3, 4))
    goals = rnd.sample(free, n)
    boxes = set(goals)
    me = rnd.choice([c for c in free if c not in boxes])
    for _ in range(rnd.randint(250, 500)):   # walk backwards: step, sometimes pulling the gift behind you
        dx, dy = rnd.choice(D4)
        n2 = (me[0] + dx, me[1] + dy)
        if n2 in walls or n2 in boxes: continue
        behind = (me[0] - dx, me[1] - dy)
        if behind in boxes and rnd.random() < .7: boxes.remove(behind); boxes.add(me)
        me = n2
    if any(b in goals for b in boxes): return None
    rows = []
    for y in range(h):
        r = ''
        for x in range(w):
            c = (x, y)
            r += '#' if c in walls else '@' if c == me else '$' if c in boxes else '.' if c in goals else ' '
        rows.append(r.rstrip())
    return rows

if __name__ == '__main__':
    rnd, out, tries = random.Random(20261210), [], 0
    while len(out) < 60 and tries < 4000:
        tries += 1
        rows = make(rnd)
        if not rows: continue
        sol, pushes = solve(rows, limit=300_000)
        if sol is None or not (18 <= len(sol) <= 60) or pushes < 6: continue
        out.append({'name': f'Daily gift {len(out) + 1}', 'rows': rows, 'par': len(sol), 'pushes': pushes, 'solution': sol})
        print(len(out), len(sol), pushes, flush=True)
    json.dump(out, open(os.path.join(HERE, 'daily.json'), 'w'), indent=1)
    # the app's copy (no solutions): src/wrap/daily.json
    json.dump([{k: v for k, v in lv.items() if k != 'solution'} for lv in out], open(os.path.join(HERE, '..', '..', 'src', 'wrap', 'daily.json'), 'w'))
    print('kept', len(out), 'of', tries)
