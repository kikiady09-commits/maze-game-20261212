// Game state and rules. The keeper walks cell to cell with smooth pixel
// interpolation; holding a direction (or clicking a corridor) queues the
// next steps. Wisps patrol fixed routes between two far cells. The map in
// the sidebar fills in every cell the lantern has lit.
import { LEVELS, GEM_SCORE, KEY_SCORE, HINTS_PER_LEVEL, WISP_PENALTY_SECONDS, WALK_CELLS_PER_SECOND, SPRINT_MULTIPLIER } from './config.js';
import { generateMaze, bfs, pathTo, pickFarCells, DIRS, idx } from './maze.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

export function createWorld(seed = 1) {
  const world = {
    seed, screen: 'start', // start | play | levelclear | win
    levelIndex: 0, level: null, cells: null, cols: 0, rows: 0,
    start: [0, 0], exit: [0, 0], keyCell: null, gems: [], wisps: [],
    player: { x: 0, y: 0, px: 0, py: 0, fromX: 0, fromY: 0, t: 1, dir: 'right', moving: false },
    visited: new Set(), trail: [],
    hasKey: false, gemsTaken: 0, hintsLeft: HINTS_PER_LEVEL, hintPath: null, hintUntil: 0,
    autoPath: [], heldDir: null, sprint: false,
    time: 0, totalTime: 0, steps: 0, totalSteps: 0, score: 0, penalties: 0,
    message: '', messageUntil: 0, flash: 0, invulnUntil: 0, gateOpenAt: 0, levelResults: [],
    now: 0, paused: false, finishedAt: 0,
  };
  loadLevel(world, 0);
  return world;
}

export function loadLevel(world, levelIndex) {
  const level = LEVELS[levelIndex];
  const rng = makeRng(world.seed * 1000 + levelIndex * 77 + 13);
  world.levelIndex = levelIndex;
  world.level = level;
  world.cols = level.cols; world.rows = level.rows;
  world.cells = generateMaze(rng, level.cols, level.rows, level.loops);
  world.start = [0, level.rows - 1];
  const { dist, prev } = bfs(world.cells, level.cols, level.rows, ...world.start);
  // The moon gate sits in the farthest reachable cell from the start.
  let far = 0;
  for (let i = 0; i < dist.length; i++) if (dist[i] > dist[far]) far = i;
  world.exit = [far % level.cols, (far / level.cols) | 0];
  world.solution = pathTo(prev, level.cols, ...world.exit);
  const taken = new Set([idx(level.cols, ...world.start), far]);
  const minDist = Math.floor(dist[far] * 0.35);
  [world.keyCell] = pickFarCells(rng, world.cells, level.cols, level.rows, dist, 1, minDist, taken);
  world.gems = pickFarCells(rng, world.cells, level.cols, level.rows, dist, 5, Math.floor(dist[far] * 0.25), taken)
    .map(([x, y]) => ({ x, y, taken: false }));
  // Wisp patrols: between two far cells, along the shortest route, ping-pong.
  const anchors = pickFarCells(rng, world.cells, level.cols, level.rows, dist, level.wisps * 2, minDist, taken);
  world.wisps = [];
  for (let i = 0; i + 1 < anchors.length; i += 2) {
    const [ax, ay] = anchors[i], [bx, by] = anchors[i + 1];
    const route = pathTo(bfs(world.cells, level.cols, level.rows, ax, ay).prev, level.cols, bx, by);
    if (route.length < 6) continue;
    world.wisps.push({ route, pos: rng() * (route.length - 1), dir: 1, speed: 1.5 + rng() * 0.7, x: ax, y: ay });
  }
  const p = world.player;
  p.x = p.px = p.fromX = world.start[0];
  p.y = p.py = p.fromY = world.start[1];
  p.t = 1; p.moving = false; p.dir = 'right';
  world.visited = new Set([idx(level.cols, ...world.start)]);
  world.trail = [[...world.start]];
  world.hasKey = false; world.gemsTaken = 0;
  world.hintsLeft = HINTS_PER_LEVEL; world.hintPath = null;
  world.autoPath = []; world.heldDir = null;
  world.time = 0; world.steps = 0; world.penalties = 0;
  world.message = `Find the brass key, then reach the moon gate.`;
  world.messageUntil = world.now + 6;
}

export function startRun(world) {
  world.score = 0; world.totalTime = 0; world.totalSteps = 0; world.levelResults = [];
  loadLevel(world, 0);
  world.screen = 'play';
}

function say(world, text, seconds = 3.5) {
  world.message = text;
  world.messageUntil = world.now + seconds;
}

export function tryStep(world, dirName) {
  const p = world.player;
  if (p.moving) return false;
  const d = DIRS.find((v) => v.name === dirName);
  p.dir = dirName;
  if (world.cells[idx(world.cols, p.x, p.y)][d.wall]) { sfx.bump(); return false; }
  p.fromX = p.x; p.fromY = p.y;
  p.x += d.dx; p.y += d.dy;
  p.t = 0; p.moving = true;
  world.steps++; world.totalSteps++;
  return true;
}

export function clickCell(world, cx, cy) {
  if (world.screen !== 'play') return;
  if (cx < 0 || cy < 0 || cx >= world.cols || cy >= world.rows) return;
  const { prev, dist } = bfs(world.cells, world.cols, world.rows, world.player.x, world.player.y);
  if (dist[idx(world.cols, cx, cy)] <= 0) return;
  world.autoPath = pathTo(prev, world.cols, cx, cy).slice(1);
  world.heldDir = null;
  sfx.click();
}

export function useHint(world) {
  if (world.screen !== 'play' || world.hintsLeft <= 0) { if (world.hintsLeft <= 0) say(world, 'No lantern hints left in this maze.'); return; }
  const target = world.hasKey ? world.exit : world.keyCell;
  const { prev } = bfs(world.cells, world.cols, world.rows, world.player.x, world.player.y);
  world.hintPath = pathTo(prev, world.cols, ...target);
  world.hintUntil = world.now + 4;
  world.hintsLeft--;
  sfx.hint();
  say(world, world.hasKey ? 'The lantern shows the way to the moon gate.' : 'The lantern shows the way to the brass key.');
}

function onArrive(world) {
  const p = world.player;
  const i = idx(world.cols, p.x, p.y);
  if (!world.visited.has(i)) { world.visited.add(i); world.trail.push([p.x, p.y]); }
  sfx.step();
  if (world.keyCell && !world.hasKey && p.x === world.keyCell[0] && p.y === world.keyCell[1]) {
    world.hasKey = true;
    world.score += KEY_SCORE;
    sfx.key();
    say(world, 'Brass key found! The moon gate will open now.', 4);
  }
  for (const gem of world.gems) {
    if (!gem.taken && gem.x === p.x && gem.y === p.y) {
      gem.taken = true; world.gemsTaken++;
      world.score += GEM_SCORE;
      sfx.gem(world.gemsTaken);
      say(world, `Ember gem ${world.gemsTaken} of ${world.gems.length} — +${GEM_SCORE}.`);
    }
  }
  if (p.x === world.exit[0] && p.y === world.exit[1]) {
    if (!world.hasKey) {
      sfx.locked();
      say(world, 'The moon gate is locked. It needs the brass key.', 4);
      world.autoPath = [];
    } else {
      finishLevel(world);
    }
  }
}

function finishLevel(world) {
  const parBonus = Math.max(0, Math.round((world.level.par - world.time) * 10));
  const gemBonus = world.gemsTaken === world.gems.length ? 500 : 0;
  world.score += parBonus + gemBonus;
  world.totalTime += world.time;
  world.levelResults.push({
    name: world.level.name, time: world.time, steps: world.steps,
    gems: world.gemsTaken, parBonus, gemBonus, penalties: world.penalties,
  });
  world.gateOpenAt = world.now;
  if (world.levelIndex + 1 >= LEVELS.length) {
    world.screen = 'win';
    world.finishedAt = world.now;
    sfx.win();
  } else {
    world.screen = 'levelclear';
    sfx.gate();
  }
}

export function nextLevel(world) {
  loadLevel(world, world.levelIndex + 1);
  world.screen = 'play';
}

export function update(world, dt) {
  world.now += dt;
  world.flash = Math.max(0, world.flash - dt * 2.2);
  // Wisps always drift, even behind the title, so the maze feels alive.
  for (const w of world.wisps) {
    w.pos += w.dir * w.speed * dt;
    if (w.pos >= w.route.length - 1) { w.pos = w.route.length - 1; w.dir = -1; }
    if (w.pos <= 0) { w.pos = 0; w.dir = 1; }
    const a = w.route[Math.floor(w.pos)], b = w.route[Math.min(w.route.length - 1, Math.floor(w.pos) + 1)];
    const f = w.pos - Math.floor(w.pos);
    w.x = a[0] + (b[0] - a[0]) * f;
    w.y = a[1] + (b[1] - a[1]) * f;
  }
  if (world.screen !== 'play' || world.paused) return;
  world.time += dt;
  const p = world.player;
  if (p.moving) {
    const speed = WALK_CELLS_PER_SECOND * (world.sprint ? SPRINT_MULTIPLIER : 1);
    p.t += dt * speed;
    if (p.t >= 1) {
      p.t = 1; p.moving = false; p.px = p.x; p.py = p.y;
      onArrive(world);
    } else {
      p.px = p.fromX + (p.x - p.fromX) * p.t;
      p.py = p.fromY + (p.y - p.fromY) * p.t;
    }
  }
  if (!p.moving && world.screen === 'play') {
    if (world.autoPath.length) {
      const [nx, ny] = world.autoPath[0];
      const d = DIRS.find((v) => p.x + v.dx === nx && p.y + v.dy === ny);
      if (d && tryStep(world, d.name)) world.autoPath.shift();
      else world.autoPath = [];
    } else if (world.heldDir) {
      tryStep(world, world.heldDir);
    }
  }
  // A wisp's touch: +5 seconds and a cold flash; the lantern shields the
  // keeper for a breath afterwards (flash doubles as the invulnerable timer).
  for (const w of world.wisps) {
    if (Math.abs(w.x - p.px) < 0.45 && Math.abs(w.y - p.py) < 0.45 && world.now >= world.invulnUntil) {
      world.time += WISP_PENALTY_SECONDS;
      world.penalties++;
      world.flash = 1;
      world.invulnUntil = world.now + 2.5;
      sfx.wisp();
      say(world, `A wisp brushes the lantern! +${WISP_PENALTY_SECONDS}s — keep moving.`, 4);
      break;
    }
  }
}
