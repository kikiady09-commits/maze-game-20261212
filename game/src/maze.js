// Maze generation and pathfinding. A maze is cols x rows cells; each cell
// keeps four wall flags [north, east, south, west]. Generation is a
// recursive-backtracker (iterative) plus a few knocked-through loops so a
// wisp can be dodged instead of met head-on in the only corridor.
import { shuffle } from './random.js';

export const DIRS = [
  { dx: 0, dy: -1, wall: 0, opp: 2, name: 'up' },
  { dx: 1, dy: 0, wall: 1, opp: 3, name: 'right' },
  { dx: 0, dy: 1, wall: 2, opp: 0, name: 'down' },
  { dx: -1, dy: 0, wall: 3, opp: 1, name: 'left' },
];
export const idx = (cols, x, y) => y * cols + x;

export function generateMaze(rng, cols, rows, loops) {
  const cells = Array.from({ length: cols * rows }, () => [true, true, true, true]);
  const seen = new Uint8Array(cols * rows);
  const stack = [[0, rows - 1]];
  seen[idx(cols, 0, rows - 1)] = 1;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = x + d.dx, ny = y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[idx(cols, nx, ny)];
    });
    if (!options.length) { stack.pop(); continue; }
    const d = options[Math.floor(rng() * options.length)];
    const nx = x + d.dx, ny = y + d.dy;
    cells[idx(cols, x, y)][d.wall] = false;
    cells[idx(cols, nx, ny)][d.opp] = false;
    seen[idx(cols, nx, ny)] = 1;
    stack.push([nx, ny]);
  }
  // Knock a few extra walls through for loops (never on the outer rim).
  let knocked = 0, guard = 0;
  while (knocked < loops && guard++ < loops * 40) {
    const x = 1 + Math.floor(rng() * (cols - 2));
    const y = 1 + Math.floor(rng() * (rows - 2));
    const d = DIRS[Math.floor(rng() * 4)];
    const nx = x + d.dx, ny = y + d.dy;
    if (cells[idx(cols, x, y)][d.wall]) {
      cells[idx(cols, x, y)][d.wall] = false;
      cells[idx(cols, nx, ny)][d.opp] = false;
      knocked++;
    }
  }
  return cells;
}

// Breadth-first distances + parents from (sx, sy); -1 = unreachable.
export function bfs(cells, cols, rows, sx, sy) {
  const dist = new Int32Array(cols * rows).fill(-1);
  const prev = new Int32Array(cols * rows).fill(-1);
  const queue = [idx(cols, sx, sy)];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head], x = cur % cols, y = (cur / cols) | 0;
    for (const d of DIRS) {
      if (cells[cur][d.wall]) continue;
      const nx = x + d.dx, ny = y + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const ni = idx(cols, nx, ny);
      if (dist[ni] !== -1) continue;
      dist[ni] = dist[cur] + 1;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  return { dist, prev };
}

export function pathTo(prev, cols, tx, ty) {
  const out = [];
  let cur = idx(cols, tx, ty);
  while (cur !== -1) { out.push([cur % cols, (cur / cols) | 0]); cur = prev[cur]; }
  return out.reverse();
}

// Pick n spread-out cells far from the start (dead ends preferred): used for
// the key, the gems and wisp patrol anchors, so the good stuff is never in
// the first corridor.
export function pickFarCells(rng, cells, cols, rows, dist, n, minDist, taken) {
  const deadEnds = [], rest = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = idx(cols, x, y);
    if (dist[i] < minDist || taken.has(i)) continue;
    const walls = cells[i].filter(Boolean).length;
    (walls === 3 ? deadEnds : rest).push([x, y, dist[i]]);
  }
  shuffle(rng, deadEnds); shuffle(rng, rest);
  deadEnds.sort((a, b) => b[2] - a[2]);
  const pool = [...deadEnds, ...rest];
  const chosen = [];
  for (const [x, y] of pool) {
    if (chosen.length >= n) break;
    if (chosen.some(([cx, cy]) => Math.abs(cx - x) + Math.abs(cy - y) < 5)) continue;
    chosen.push([x, y]);
    taken.add(idx(cols, x, y));
  }
  return chosen;
}
