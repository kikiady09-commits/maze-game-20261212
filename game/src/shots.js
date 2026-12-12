// Staged screenshot scenes (?shot=start|play|gate|complete&seed=1). Each
// scene drives the real world into a representative state — walked trail,
// filled map, key in hand, final score — so the screenshots are honest
// renders of the game itself, then freezes the clock.
import { startRun, loadLevel, nextLevel } from './world.js';
import { bfs, pathTo, idx } from './maze.js';

function walkAlong(world, path) {
  for (const [x, y] of path) {
    world.visited.add(idx(world.cols, x, y));
    world.trail.push([x, y]);
  }
  const [x, y] = path[path.length - 1];
  const p = world.player;
  p.x = p.px = p.fromX = x;
  p.y = p.py = p.fromY = y;
  p.moving = false; p.t = 1; p.dir = 'right';
}

export function stageShot(world, shot) {
  if (shot === 'start') {
    world.screen = 'start';
    world.now = 3.2;
    return true;
  }
  if (shot === 'play') {
    startRun(world);
    // Walk most of the way to the key, collecting two gems on the way.
    const toKey = pathTo(bfs(world.cells, world.cols, world.rows, ...world.start).prev, world.cols, ...world.keyCell);
    walkAlong(world, toKey.slice(0, Math.floor(toKey.length * 0.72)));
    world.gems.slice(0, 2).forEach((g) => { g.taken = true; });
    world.gemsTaken = 2;
    world.score = 500;
    world.time = 41; world.steps = 63; world.totalSteps = 63;
    world.hintsLeft = 2;
    world.message = 'Ember gem 2 of 5 — +250.';
    world.now = 41; world.messageUntil = 99;
    return true;
  }
  if (shot === 'gate') {
    startRun(world);
    nextLevel(world); // Firefly Hollow, the prettier middle maze
    const toKey = pathTo(bfs(world.cells, world.cols, world.rows, ...world.start).prev, world.cols, ...world.keyCell);
    walkAlong(world, toKey);
    world.hasKey = true;
    const toGate = pathTo(bfs(world.cells, world.cols, world.rows, ...world.keyCell).prev, world.cols, ...world.exit);
    walkAlong(world, toGate.slice(0, Math.max(1, toGate.length - 3)));
    world.gems.slice(0, 4).forEach((g) => { g.taken = true; });
    world.gemsTaken = 4;
    world.score = 1730;
    world.time = 96; world.steps = 141;
    // Lantern hint lit toward the gate.
    world.hintPath = pathTo(bfs(world.cells, world.cols, world.rows, world.player.x, world.player.y).prev, world.cols, ...world.exit);
    world.now = 96; world.hintUntil = 99;
    world.message = 'The lantern shows the way to the moon gate.';
    world.messageUntil = 99;
    return true;
  }
  if (shot === 'complete') {
    startRun(world);
    world.levelResults = [
      { name: 'The Outer Hedge', time: 58, steps: 97, gems: 5, parBonus: 170, gemBonus: 500, penalties: 0 },
      { name: 'Firefly Hollow', time: 104, steps: 158, gems: 4, parBonus: 160, gemBonus: 0, penalties: 1 },
      { name: 'The Moon Gate Deep', time: 149, steps: 226, gems: 5, parBonus: 310, gemBonus: 500, penalties: 0 },
    ];
    loadLevel(world, 2);
    world.screen = 'win';
    world.score = 4960;
    world.totalTime = 311; world.totalSteps = 481;
    world.now = 8;
    return true;
  }
  return false;
}
