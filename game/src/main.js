// Boot, input and the frame loop. Keyboard (WASD/arrows, Shift to hurry,
// H for a lantern hint, P pause, R restart, M mute) and mouse (click a
// corridor to walk there; click the panels' buttons) both drive the world.
import { W, H } from './config.js';
import { createWorld, startRun, nextLevel, update, clickCell, useHint } from './world.js';
import { render, pixelToCell } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 1;
const world = createWorld(seed);
const shot = params.get('shot');
const staged = shot ? stageShot(world, shot) : false;

function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = Math.round(W * scale * devicePixelRatio);
  canvas.height = Math.round(H * scale * devicePixelRatio);
}
addEventListener('resize', resize);
resize();

const KEY_DIRS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
const held = new Set();
function refreshHeld() {
  world.heldDir = [...held].pop() || null;
  world.sprint = held.has('sprint');
}
addEventListener('keydown', (e) => {
  ensureAudio();
  if (KEY_DIRS[e.code]) {
    e.preventDefault();
    held.delete(KEY_DIRS[e.code]);
    held.add(KEY_DIRS[e.code]);
    world.autoPath = [];
    refreshHeld();
    if (world.screen === 'start') startRun(world);
    return;
  }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { held.add('sprint'); refreshHeld(); }
  if (e.code === 'KeyM') { toggleMute(); }
  if (e.code === 'KeyP' && world.screen === 'play') world.paused = !world.paused;
  if (e.code === 'KeyH') useHint(world);
  if (e.code === 'KeyR') { startRun(world); }
  if (e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault();
    advance();
  }
});
addEventListener('keyup', (e) => {
  if (KEY_DIRS[e.code]) { held.delete(KEY_DIRS[e.code]); refreshHeld(); }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { held.delete('sprint'); refreshHeld(); }
});

function advance() {
  if (world.screen === 'start' || world.screen === 'win') { startRun(world); sfx.click(); }
  else if (world.screen === 'levelclear') { nextLevel(world); sfx.click(); }
}

canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const px = ((e.clientX - rect.left) / rect.width) * W;
  const py = ((e.clientY - rect.top) / rect.height) * H;
  if (world.screen !== 'play') { advance(); return; }
  const [cx, cy] = pixelToCell(world, px, py);
  clickCell(world, cx, cy);
});

let last = performance.now();
let announced = '';
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (!staged) update(world, dt);
  else world.now += dt * 0.25; // staged scenes breathe slowly, clock frozen
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  render(ctx, world);
  const line = `${world.level.name}. ${world.message} Gems ${world.gemsTaken} of ${world.gems.length}. ${world.hasKey ? 'Key in hand.' : 'Key not found.'}`;
  if (line !== announced) { announced = line; status.textContent = line; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
