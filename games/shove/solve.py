"""Level checker for the push-puzzle game: proves every level can be solved and finds its best solution.

Levels use the standard Sokoban text format (one row per line):
  #  wall          (space) floor      .  heart spot (target)
  $  gift box      *  box on a spot   @  you          +  you on a spot
A breadth-first search over moves gives the fewest moves (the par for 3 stars) and the pushes in that solution.
Dead squares (corners that are not spots) are pruned: a box pushed there can never be moved to a spot.
Run: python games/shove/solve.py  (reads levels.txt, writes levels.json for the game)"""
import json, os, sys
from collections import deque

HERE = os.path.dirname(os.path.abspath(__file__))

def parse(rows):
    walls, spots, boxes, me = set(), set(), set(), None
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '#': walls.add((x, y))
            if ch in '.*+': spots.add((x, y))
            if ch in '$*': boxes.add((x, y))
            if ch in '@+': me = (x, y)
    return walls, spots, frozenset(boxes), me

def dead_squares(walls, spots, rows):
    """Floor squares where a box can never reach a spot: simple corners that aren't spots."""
    floor = set()
    # flood fill from the player through non-walls marks the inside of the level
    dead = set()
    h, w = len(rows), max(len(r) for r in rows)
    for y in range(h):
        for x in range(w):
            if (x, y) in walls or (x, y) in spots: continue
            up, down, left, right = (x, y - 1) in walls, (x, y + 1) in walls, (x - 1, y) in walls, (x + 1, y) in walls
            if (up or down) and (left or right): dead.add((x, y))
    return dead

DIRS = {'u': (0, -1), 'd': (0, 1), 'l': (-1, 0), 'r': (1, 0)}

def solve(rows, limit=2_000_000):
    walls, spots, boxes, me = parse(rows)
    if len(boxes) != len(spots): return None, 'boxes and spots differ'
    dead = dead_squares(walls, spots, rows)
    start = (me, boxes)
    seen = {start: None}
    q = deque([start])
    while q:
        state = q.popleft()
        pos, bx = state
        if bx == spots: break
        for k, (dx, dy) in DIRS.items():
            n = (pos[0] + dx, pos[1] + dy)
            if n in walls: continue
            nb = bx
            if n in bx:
                b2 = (n[0] + dx, n[1] + dy)
                if b2 in walls or b2 in bx or b2 in dead: continue
                nb = (bx - {n}) | {b2}
            s2 = (n, frozenset(nb))
            if s2 not in seen:
                seen[s2] = (state, k)
                q.append(s2)
                if len(seen) > limit: return None, 'search too large'
    else:
        return None, 'unsolvable'
    path = []
    while seen[state]:
        state, k = seen[state]
        path.append(k)
    path.reverse()
    # count pushes in the solution
    pos, bx, pushes = me, set(boxes), 0
    for k in path:
        dx, dy = DIRS[k]; n = (pos[0] + dx, pos[1] + dy)
        if n in bx: bx.remove(n); bx.add((n[0] + dx, n[1] + dy)); pushes += 1
        pos = n
    return ''.join(path), pushes

def solve_pushes(rows, limit=3_000_000):
    """A much faster search for big levels: it only branches on pushes (the walks in between are worked out after),
    so it finds the fewest pushes; the moves of that solution are an upper bound on the fewest moves.
    Returns (moves string, pushes) or (None, reason)."""
    walls, spots, boxes, me = parse(rows)
    if len(boxes) != len(spots): return None, 'boxes and spots differ'
    dead = dead_squares(walls, spots, rows)
    def region(pos, bx):
        seen, todo = {pos}, [pos]
        while todo:
            x, y = todo.pop()
            for dx, dy in DIRS.values():
                n = (x + dx, y + dy)
                if n not in walls and n not in bx and n not in seen: seen.add(n); todo.append(n)
        return seen
    def walk(a, b, bx):   # the shortest walk from a to b around the gifts
        prev, q = {a: None}, deque([a])
        while q:
            c = q.popleft()
            if c == b: break
            for k, (dx, dy) in DIRS.items():
                n = (c[0] + dx, c[1] + dy)
                if n not in walls and n not in bx and n not in prev: prev[n] = (c, k); q.append(n)
        path = []
        while prev.get(b): b, k = prev[b]; path.append(k)
        return ''.join(reversed(path))
    r0 = region(me, boxes)
    start = (min(r0), boxes)
    seen = {start: None}
    q = deque([(start, me)])
    while q:
        (key, bx), pos = q.popleft()
        if bx == spots: break
        reach = region(pos, bx)
        for b in bx:
            for k, (dx, dy) in DIRS.items():
                stand, to = (b[0] - dx, b[1] - dy), (b[0] + dx, b[1] + dy)
                if stand not in reach or to in walls or to in bx or to in dead: continue
                nb = frozenset((bx - {b}) | {to})
                nkey = (min(region(b, nb)), nb)
                if nkey in seen: continue
                seen[nkey] = ((key, bx), stand, k)
                q.append((nkey, b))
                if len(seen) > limit: return None, 'search too large'
    else:
        return None, 'unsolvable'
    pushes, state = [], (key, bx)
    while seen[state]:
        prev, stand, k = seen[state]
        pushes.append((stand, k)); state = prev
    pushes.reverse()
    moves, pos, cur = '', me, set(boxes)
    for stand, k in pushes:
        moves += walk(pos, stand, cur) + k
        dx, dy = DIRS[k]; b = (stand[0] + dx, stand[1] + dy)
        cur.remove(b); cur.add((b[0] + dx, b[1] + dy)); pos = b
    return moves, len(pushes)

def load(path):
    """levels.txt: blocks separated by blank lines; a block starts with ';' + its name, then the rows."""
    levels, cur = [], None
    for line in open(path, encoding='utf-8').read().split('\n'):
        if line.startswith(';'):
            cur = {'name': line[1:].strip(), 'rows': []}; levels.append(cur)
        elif line.strip() == '':
            cur = None
        elif cur is not None:
            cur['rows'].append(line.rstrip())
    return levels

if __name__ == '__main__':
    levels = load(os.path.join(HERE, 'levels.txt'))
    out, bad = [], 0
    for i, lv in enumerate(levels, 1):
        sol, pushes = solve(lv['rows'])
        w, h = max(len(r) for r in lv['rows']), len(lv['rows'])
        if sol is None:
            bad += 1; print(f'{i:>3} {lv["name"]:<24} {w}x{h}  NOT OK: {pushes}')
            continue
        print(f'{i:>3} {lv["name"]:<24} {w}x{h}  best {len(sol):>3} moves, {pushes:>2} pushes')
        out.append({'name': lv['name'], 'rows': lv['rows'], 'par': len(sol), 'pushes': pushes, 'solution': sol})
    json.dump(out, open(os.path.join(HERE, 'levels.json'), 'w'), indent=1)
    # the app's copy (no solutions): src/wrap/levels.json
    json.dump([{k: v for k, v in lv.items() if k != 'solution'} for lv in out], open(os.path.join(HERE, '..', '..', 'src', 'wrap', 'levels.json'), 'w'))
    sys.exit(1 if bad else 0)
