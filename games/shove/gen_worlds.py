"""Worlds 2-5 of Wrap It Up! (decision 72): ten levels each, harder world by world.

Made like the Daily gift pool (gen_daily.py: a random room, gifts pulled backwards off their hearts, so every level can
be solved) but graded: each world asks for more gifts, more pushes and more moves, and within a world the levels are
ordered from easiest to hardest (by pushes, then moves). solve.py screens candidates quickly by pushes, then finds the
fewest moves, which must fall in the world's range and becomes par.
Writes worlds.json and the app's copy src/wrap/worlds.json. Run: python games/shove/gen_worlds.py"""
import json, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_daily import room
from solve import solve, solve_pushes

HERE = os.path.dirname(os.path.abspath(__file__))
D4 = ((0, -1), (0, 1), (-1, 0), (1, 0))
# name, sizes (w, h), gifts, par range, fewest pushes, how far the gifts are pulled from their hearts (steps)
WORLDS = [
    ('Bakery', [(7, 7), (8, 7), (8, 8)], (2, 3), (18, 36), 6, (60, 160)),
    ('Flower shop', [(8, 8)], (3, 3), (24, 44), 8, (90, 220)),
    ('Toy room', [(8, 8), (8, 9)], (3, 4), (30, 52), 10, (120, 280)),
    ('Moon garden', [(8, 9)], (4, 4), (36, 64), 12, (150, 340)),
    # worlds 6-10 (decision 97): crates onto X marks, the difficulty climbing on from the Moon garden
    ('Cargo Bay', [(7, 7), (8, 7), (8, 8)], (2, 3), (20, 38), 6, (60, 160)),
    ('Pirate Hold', [(8, 8)], (3, 3), (26, 46), 8, (90, 220)),
    ('Jungle Camp', [(8, 8), (8, 9)], (3, 4), (32, 54), 10, (120, 280)),
    ('Robot Factory', [(8, 9)], (4, 4), (38, 66), 12, (150, 340)),
    ('Space Dock', [(8, 9)], (4, 5), (42, 72), 13, (170, 380)),
]
NAMES = {
    'Bakery': ['Warm oven', 'Sprinkle path', 'Cupcake corner', 'Two trays', 'Flour dust', 'Cake stand', 'Cookie jar', 'Icing swirl', 'Bakers dozen', 'Grand gateau'],
    'Flower shop': ['First bloom', 'Tulip row', 'Daisy chain', 'Petal path', 'Watering can', 'Rose arch', 'Greenhouse', 'Bouquet', 'Sunflower maze', 'Full bloom'],
    'Toy room': ['Toy box', 'Building blocks', 'Teddy corner', 'Dollhouse', 'Marble run', 'Puzzle mat', 'Train track', 'Jack in the box', 'Tea party', 'Tidy toys'],
    'Moon garden': ['First star', 'Moonbeam', 'Firefly path', 'Night bloom', 'Crescent', 'Owl tree', 'Stardust', 'Midnight maze', 'Shooting star', 'Full moon'],
    'Cargo Bay': ['First shift', 'Forklift lane', 'Stack two', 'Loading dock', 'Conveyor', 'Pallet puzzle', 'Night shift', 'Tight corner', 'Big order', 'Ship it'],
    'Pirate Hold': ['Below deck', 'Barrel roll', 'Gunpowder', 'Treasure map', 'Rum cellar', 'Captain\'s cabin', 'Rope locker', 'Kraken watch', 'Mutiny', 'Buried gold'],
    'Jungle Camp': ['Base camp', 'Vine trail', 'River crossing', 'Supply drop', 'Mud path', 'Ancient ruins', 'Canopy', 'Tiger tracks', 'Lost temple', 'Jungle king'],
    'Robot Factory': ['Assembly line', 'Gear room', 'Battery bay', 'Spare parts', 'Welding', 'Control room', 'Scrap heap', 'Test lab', 'Overclock', 'Final boss'],
    'Space Dock': ['Airlock', 'Cargo pod', 'Zero gravity', 'Fuel cells', 'Satellite bay', 'Launch window', 'Asteroid field', 'Dark side', 'Mission control', 'Lift off'],
}

def make(rnd, w, h, n, steps):
    walls, free = room(rnd, w, h)
    goals = rnd.sample(free, n)
    boxes = set(goals)
    me = rnd.choice([c for c in free if c not in boxes])
    target, k = rnd.randint(*steps), 0
    while k < target or (any(b in goals for b in boxes) and k < 1500):   # keep going until every gift is off its heart
        k += 1
        dx, dy = rnd.choice(D4)
        n2 = (me[0] + dx, me[1] + dy)
        if n2 in walls or n2 in boxes: continue
        behind = (me[0] - dx, me[1] - dy)
        if behind in boxes and rnd.random() < .7: boxes.remove(behind); boxes.add(me)
        me = n2
    if any(b in goals for b in boxes): return None
    return [''.join('#' if (x, y) in walls else '@' if (x, y) == me else '$' if (x, y) in boxes else '.' if (x, y) in goals else ' ' for x in range(w)).rstrip() for y in range(h)]

if __name__ == '__main__':
    out = []
    for wi, (name, sizes, gifts, (lo, hi), min_push, steps) in enumerate(WORLDS):
        rnd, found, tries = random.Random(7000 + wi), [], 0
        while len(found) < 14 and tries < 8000:   # a few spare, then keep an even spread of difficulty
            tries += 1
            w, h = rnd.choice(sizes)
            rows = make(rnd, w, h, rnd.randint(*gifts), steps)
            if not rows: continue
            sol, pushes = solve_pushes(rows, limit=200_000)   # a quick check on pushes first
            if sol is None or pushes < min_push: continue
            exact, pushes = solve(rows, limit=600_000)        # then par: the fewest moves
            if exact is None or not (lo <= len(exact) <= hi): continue
            found.append({'rows': rows, 'par': len(exact), 'pushes': pushes, 'solution': exact})
            sol = exact
            print(name, len(found), len(sol), pushes, flush=True)
        found.sort(key=lambda l: (l['pushes'], l['par']))
        pick = [found[round(i * (len(found) - 1) / 9)] for i in range(10)] if len(found) >= 10 else found
        for i, lv in enumerate(pick): lv['name'] = NAMES[name][i]
        out.append({'name': name, 'levels': pick})
        print(name, 'kept', len(pick), 'of', tries, 'tries', flush=True)
    json.dump(out, open(os.path.join(HERE, 'worlds.json'), 'w'), indent=1)
    # the app's copy (no solutions): src/wrap/worlds.json
    json.dump([{'name': w['name'], 'levels': [{k: v for k, v in lv.items() if k != 'solution'} for lv in w['levels']]} for w in out],
              open(os.path.join(HERE, '..', '..', 'src', 'wrap', 'worlds.json'), 'w'))
