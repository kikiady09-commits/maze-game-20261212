// Rendering: a dusk hedge maze on canvas. Stone-and-grass paths, leafy
// hedge walls with berries and fireflies, a lantern glow around the keeper,
// a moon gate at the far end, and a sidebar whose parchment map fills in as
// the lantern explores. Everything is drawn with shapes — no image files.
import { W, H, BOARD, SIDE, LEVELS, fmtTime } from './config.js';
import { DIRS, idx } from './maze.js';
import { cellHash } from './random.js';
import { isMuted } from './audio.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function cellSize(world) {
  return Math.min(BOARD.w / world.cols, BOARD.h / world.rows);
}
export function boardOrigin(world) {
  const cs = cellSize(world);
  return { x: BOARD.x + (BOARD.w - cs * world.cols) / 2, y: BOARD.y + (BOARD.h - cs * world.rows) / 2, cs };
}
export function pixelToCell(world, px, py) {
  const { x, y, cs } = boardOrigin(world);
  return [Math.floor((px - x) / cs), Math.floor((py - y) / cs)];
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, str, x, y, size, color, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function render(ctx, world) {
  const level = world.level;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, level.sky[0]); sky.addColorStop(1, level.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  drawStarsAndMoon(ctx, world);
  drawHeader(ctx, world);
  drawBoard(ctx, world);
  drawSidebar(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(150, 200, 255, ${world.flash * 0.35})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (world.screen === 'start') drawTitle(ctx, world);
  if (world.screen === 'levelclear') drawLevelClear(ctx, world);
  if (world.screen === 'win') drawWin(ctx, world);
  if (world.paused && world.screen === 'play') drawPaused(ctx);
}

function drawStarsAndMoon(ctx, world) {
  for (let i = 0; i < 90; i++) {
    const x = cellHash(i, 3, 9) * W, y = cellHash(i, 7, 4) * 300;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(world.now * 0.7 + i));
    ctx.fillStyle = `rgba(255,244,214,${0.5 * tw})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const mx = 1196, my = 46;
  const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 70);
  glow.addColorStop(0, 'rgba(255,240,200,0.5)'); glow.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 70, my - 70, 140, 140);
  ctx.fillStyle = '#f7ecc8';
  ctx.beginPath(); ctx.arc(mx, my, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = world.level.sky[0];
  ctx.beginPath(); ctx.arc(mx + 9, my - 5, 18, 0, Math.PI * 2); ctx.fill();
}

function drawHeader(ctx, world) {
  text(ctx, 'EMBERWICK', 30, 34, 30, '#ffd98a', 'left', 800);
  text(ctx, 'the lantern maze', 218, 38, 17, '#b9d3c0', 'left', 500);
  const label = `Maze ${world.levelIndex + 1} of ${LEVELS.length} — ${world.level.name}`;
  text(ctx, label, 640, 34, 19, '#eef3e4', 'center', 700);
  text(ctx, isMuted() ? 'M · sound off' : 'M · sound on', 1080, 36, 14, '#9fb8a8', 'right', 500);
  // Message ribbon under the header.
  if (world.now < world.messageUntil && world.screen === 'play') {
    rr(ctx, 28, 56, 856, 30, 9);
    ctx.fillStyle = 'rgba(10,24,18,0.72)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.35)'; ctx.stroke();
    text(ctx, world.message, 456, 71, 16, '#ffe9b8', 'center', 600);
  }
}

function drawBoard(ctx, world) {
  const { x: ox, y: oy, cs } = boardOrigin(world);
  const bw = cs * world.cols, bh = cs * world.rows;
  // Ground slab + frame.
  rr(ctx, ox - 12, oy - 12, bw + 24, bh + 24, 16);
  ctx.fillStyle = '#12251c'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.28)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save();
  rr(ctx, ox, oy, bw, bh, 8); ctx.clip();

  // Paths: warm packed earth with per-cell variation; visited cells glow
  // a little warmer, as if the lantern has been there.
  for (let y = 0; y < world.rows; y++) for (let x = 0; x < world.cols; x++) {
    const h1 = cellHash(x, y, world.levelIndex);
    const visited = world.visited.has(idx(world.cols, x, y));
    const base = visited ? [150, 128, 84] : [116, 100, 70];
    const v = (h1 - 0.5) * 22;
    ctx.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v * 0.7 | 0})`;
    ctx.fillRect(ox + x * cs, oy + y * cs, cs + 1, cs + 1);
    // Grass speckles + the odd tiny flower.
    for (let s = 0; s < 3; s++) {
      const gx = ox + (x + cellHash(x, y, s + 20)) * cs;
      const gy = oy + (y + cellHash(x, y, s + 40)) * cs;
      ctx.fillStyle = s === 2 && h1 > 0.86 ? 'rgba(255,183,213,0.85)' : 'rgba(70,110,66,0.55)';
      ctx.fillRect(gx, gy, 2.4, 2.4);
    }
  }
  // Trail of lantern light already walked.
  ctx.fillStyle = 'rgba(255,205,110,0.20)';
  for (const [x, y] of world.trail) {
    ctx.beginPath();
    ctx.arc(ox + (x + 0.5) * cs, oy + (y + 0.5) * cs, cs * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hint sparkle path.
  if (world.hintPath && world.now < world.hintUntil) {
    const fade = Math.min(1, (world.hintUntil - world.now) / 1.2);
    world.hintPath.forEach(([x, y], i) => {
      const pulse = 0.55 + 0.45 * Math.sin(world.now * 6 - i * 0.7);
      ctx.fillStyle = `rgba(140,230,255,${0.75 * fade * pulse})`;
      ctx.beginPath();
      ctx.arc(ox + (x + 0.5) * cs, oy + (y + 0.5) * cs, cs * 0.13, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  drawGate(ctx, world, ox, oy, cs);
  if (world.keyCell && !world.hasKey) drawKey(ctx, world, ox, oy, cs);
  for (const gem of world.gems) if (!gem.taken) drawGem(ctx, world, gem, ox, oy, cs);
  drawHedges(ctx, world, ox, oy, cs);
  for (const w of world.wisps) drawWisp(ctx, world, w, ox, oy, cs);
  drawKeeper(ctx, world, ox, oy, cs);
  drawFireflies(ctx, world, ox, oy, bw, bh);
  // Lantern darkness at the edges of sight.
  const p = world.player;
  const lx = ox + (p.px + 0.5) * cs, ly = oy + (p.py + 0.5) * cs;
  const dark = ctx.createRadialGradient(lx, ly, cs * 2.2, lx, ly, cs * 9.5);
  dark.addColorStop(0, 'rgba(6,12,20,0)');
  dark.addColorStop(1, 'rgba(6,12,20,0.42)');
  ctx.fillStyle = dark;
  ctx.fillRect(ox, oy, bw, bh);
  ctx.restore();
}

function drawHedges(ctx, world, ox, oy, cs) {
  const level = world.level;
  const t = Math.max(5, cs * 0.24); // hedge thickness
  // Two passes: dark base, then leafy top with berries.
  for (const pass of [0, 1]) {
    for (let y = 0; y < world.rows; y++) for (let x = 0; x < world.cols; x++) {
      const walls = world.cells[idx(world.cols, x, y)];
      const cx = ox + x * cs, cy = oy + y * cs;
      const segs = [];
      if (walls[0]) segs.push([cx - t / 2, cy - t / 2, cs + t, t]);
      if (walls[3]) segs.push([cx - t / 2, cy - t / 2, t, cs + t]);
      if (y === world.rows - 1 && walls[2]) segs.push([cx - t / 2, cy + cs - t / 2, cs + t, t]);
      if (x === world.cols - 1 && walls[1]) segs.push([cx + cs - t / 2, cy - t / 2, t, cs + t]);
      for (const [sx, sy, sw, sh] of segs) {
        if (pass === 0) {
          ctx.fillStyle = level.hedgeDark;
          rr(ctx, sx, sy + 2, sw, sh, t * 0.45); ctx.fill();
        } else {
          const v = cellHash(x, y, 5) * 18 - 9;
          ctx.fillStyle = level.hedge;
          rr(ctx, sx, sy, sw, sh, t * 0.45); ctx.fill();
          ctx.fillStyle = `rgba(255,255,220,${0.05 + cellHash(x, y, 6) * 0.06})`;
          rr(ctx, sx + 1, sy + 1, sw - 2, Math.max(2, sh * 0.4), t * 0.4); ctx.fill();
          if (cellHash(x, y, 8) > 0.78) { // berries
            ctx.fillStyle = 'rgba(232,90,110,0.9)';
            ctx.beginPath();
            ctx.arc(sx + sw * (0.25 + cellHash(x, y, 11) * 0.5), sy + sh * 0.5, Math.max(1.6, cs * 0.045), 0, Math.PI * 2);
            ctx.fill();
          }
          void v;
        }
      }
    }
  }
}

function drawGate(ctx, world, ox, oy, cs) {
  const [gx, gy] = world.exit;
  const cx = ox + (gx + 0.5) * cs, cy = oy + (gy + 0.5) * cs;
  const open = world.hasKey;
  const pulse = 0.7 + 0.3 * Math.sin(world.now * 2.4);
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cs * 1.5);
  glow.addColorStop(0, open ? `rgba(170,225,255,${0.55 * pulse})` : 'rgba(150,170,220,0.28)');
  glow.addColorStop(1, 'rgba(150,190,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - cs * 1.5, cy - cs * 1.5, cs * 3, cs * 3);
  // Stone arch.
  ctx.strokeStyle = '#cfd6cf'; ctx.lineWidth = Math.max(3, cs * 0.13);
  ctx.beginPath();
  ctx.arc(cx, cy + cs * 0.28, cs * 0.34, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#aeb8ae';
  ctx.fillRect(cx - cs * 0.42, cy + cs * 0.1, cs * 0.15, cs * 0.34);
  ctx.fillRect(cx + cs * 0.27, cy + cs * 0.1, cs * 0.15, cs * 0.34);
  // Moon inside the arch + lock state.
  ctx.fillStyle = open ? '#fff3c4' : '#d9e2ee';
  ctx.beginPath(); ctx.arc(cx, cy - cs * 0.02, cs * 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = open ? '#bfe3ff' : '#8fa3bd';
  ctx.beginPath(); ctx.arc(cx + cs * 0.07, cy - cs * 0.06, cs * 0.12, 0, Math.PI * 2); ctx.fill();
  if (!open) {
    ctx.fillStyle = '#e8c25a';
    rr(ctx, cx - cs * 0.11, cy + cs * 0.16, cs * 0.22, cs * 0.2, 3); ctx.fill();
    ctx.strokeStyle = '#e8c25a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx, cy + cs * 0.16, cs * 0.08, Math.PI, 0); ctx.stroke();
  }
  text(ctx, open ? 'MOON GATE · OPEN' : 'MOON GATE · LOCKED', Math.min(Math.max(cx, ox + cs * 2.2), ox + world.cols * cs - cs * 2.2), cy - cs * 0.62, Math.max(10, cs * 0.3), open ? '#cfeaff' : '#a9bdd6', 'center', 800);
}

function drawKey(ctx, world, ox, oy, cs) {
  const [kx, ky] = world.keyCell;
  const cx = ox + (kx + 0.5) * cs;
  const cy = oy + (ky + 0.5) * cs + Math.sin(world.now * 3) * cs * 0.06;
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cs * 0.85);
  glow.addColorStop(0, 'rgba(255,210,90,0.55)'); glow.addColorStop(1, 'rgba(255,210,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - cs, cy - cs, cs * 2, cs * 2);
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(-0.6);
  ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = Math.max(3, cs * 0.1);
  ctx.beginPath(); ctx.arc(-cs * 0.16, 0, cs * 0.15, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-cs * 0.02, 0); ctx.lineTo(cs * 0.3, 0); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cs * 0.2, 0); ctx.lineTo(cs * 0.2, cs * 0.14);
  ctx.moveTo(cs * 0.3, 0); ctx.lineTo(cs * 0.3, cs * 0.18);
  ctx.stroke();
  ctx.restore();
}

function drawGem(ctx, world, gem, ox, oy, cs) {
  const cx = ox + (gem.x + 0.5) * cs;
  const cy = oy + (gem.y + 0.5) * cs + Math.sin(world.now * 2.6 + gem.x) * cs * 0.05;
  const r = cs * 0.2;
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cs * 0.7);
  glow.addColorStop(0, 'rgba(255,150,80,0.5)'); glow.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - cs * 0.7, cy - cs * 0.7, cs * 1.4, cs * 1.4);
  ctx.fillStyle = '#ff9a4d';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.72, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r * 0.72, cy);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd9a8';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.72, cy); ctx.lineTo(cx, cy);
  ctx.closePath(); ctx.fill();
}

function drawWisp(ctx, world, w, ox, oy, cs) {
  const cx = ox + (w.x + 0.5) * cs;
  const cy = oy + (w.y + 0.5) * cs + Math.sin(world.now * 4 + w.pos) * cs * 0.07;
  const r = cs * 0.3;
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cs * 0.95);
  glow.addColorStop(0, 'rgba(140,220,255,0.6)'); glow.addColorStop(1, 'rgba(140,220,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - cs, cy - cs, cs * 2, cs * 2);
  ctx.fillStyle = 'rgba(190,235,255,0.92)';
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.25, r * 0.78, Math.PI, 0);
  for (let i = 0; i <= 4; i++) {
    const fx = cx + r * 0.78 - (i * r * 1.56) / 4;
    ctx.lineTo(fx, cy + r * (i % 2 ? 0.55 : 0.95));
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#173a52';
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.13, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.3, cy - r * 0.3, r * 0.13, 0, Math.PI * 2);
  ctx.fill();
}

function drawKeeper(ctx, world, ox, oy, cs) {
  const p = world.player;
  const cx = ox + (p.px + 0.5) * cs;
  const bob = p.moving ? Math.abs(Math.sin(world.now * 11)) * cs * 0.05 : Math.sin(world.now * 2) * cs * 0.02;
  const cy = oy + (p.py + 0.5) * cs - bob;
  const r = cs * 0.34;
  // Lantern glow.
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cs * 2.1);
  glow.addColorStop(0, 'rgba(255,205,110,0.5)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - cs * 2.1, cy - cs * 2.1, cs * 4.2, cs * 4.2);
  // Shadow + cloak.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.95, r * 0.8, r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
  const cloak = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  cloak.addColorStop(0, '#7a4a8c'); cloak.addColorStop(1, '#4c2c63');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.05);
  ctx.quadraticCurveTo(cx + r * 0.95, cy - r * 0.2, cx + r * 0.8, cy + r * 0.95);
  ctx.quadraticCurveTo(cx, cy + r * 0.72, cx - r * 0.8, cy + r * 0.95);
  ctx.quadraticCurveTo(cx - r * 0.95, cy - r * 0.2, cx, cy - r * 1.05);
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#5d3876';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.52, r * 0.52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.44, r * 0.36, 0, Math.PI * 2); ctx.fill();
  const look = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.dir] || [1, 0];
  ctx.fillStyle = '#2c1c34';
  ctx.beginPath();
  ctx.arc(cx + look[0] * r * 0.1 - r * 0.14, cy - r * 0.46 + look[1] * r * 0.08, r * 0.07, 0, Math.PI * 2);
  ctx.arc(cx + look[0] * r * 0.1 + r * 0.14, cy - r * 0.46 + look[1] * r * 0.08, r * 0.07, 0, Math.PI * 2);
  ctx.fill();
  // Scarf.
  ctx.fillStyle = '#e8a13a';
  rr(ctx, cx - r * 0.42, cy - r * 0.14, r * 0.84, r * 0.26, r * 0.12); ctx.fill();
  // Lantern in hand, swinging as she walks.
  const swing = p.moving ? Math.sin(world.now * 11) * 0.16 : Math.sin(world.now * 2) * 0.05;
  const lx = cx + (look[0] >= 0 ? 1 : -1) * r * 0.95;
  const ly = cy + r * 0.28 + swing * r;
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx + look[0] * r * 0.4, cy + r * 0.1); ctx.lineTo(lx, ly - r * 0.3); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  rr(ctx, lx - r * 0.24, ly - r * 0.3, r * 0.48, r * 0.58, 4); ctx.fill();
  ctx.fillStyle = '#fff6d8';
  rr(ctx, lx - r * 0.13, ly - r * 0.18, r * 0.26, r * 0.34, 3); ctx.fill();
  ctx.strokeStyle = '#6b4d22'; ctx.lineWidth = 2;
  rr(ctx, lx - r * 0.24, ly - r * 0.3, r * 0.48, r * 0.58, 4); ctx.stroke();
}

function drawFireflies(ctx, world, ox, oy, bw, bh) {
  for (let i = 0; i < 26; i++) {
    const fx = ox + ((cellHash(i, 21, 3) + world.now * 0.008 * (i % 3 + 1)) % 1) * bw;
    const fy = oy + cellHash(i, 33, 6) * bh + Math.sin(world.now * 1.4 + i * 2.1) * 12;
    const a = 0.25 + 0.55 * Math.abs(Math.sin(world.now * 1.8 + i * 1.7));
    ctx.fillStyle = `rgba(255,232,150,${a})`;
    ctx.beginPath(); ctx.arc(fx, fy, 2.1, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSidebar(ctx, world) {
  const { x, y, w, h } = SIDE;
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(12,26,20,0.82)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.3)'; ctx.lineWidth = 2; ctx.stroke();

  text(ctx, 'THE LANTERN MAP', x + w / 2, y + 30, 17, '#ffd98a', 'center', 800);
  text(ctx, 'fills in as you explore', x + w / 2, y + 54, 13, '#a9c4b2', 'center', 500);
  drawMinimap(ctx, world, x + 22, y + 72, w - 44, 192);

  let cy = y + 296;
  const row = (label, value, color = '#eef3e4') => {
    text(ctx, label, x + 26, cy, 16, '#a9c4b2', 'left', 600);
    text(ctx, value, x + w - 26, cy, 19, color, 'right', 800);
    cy += 31;
  };
  row('Time', fmtTime(world.time), world.time > world.level.par ? '#ffb08a' : '#eef3e4');
  row('Par', fmtTime(world.level.par));
  row('Steps', String(world.steps));
  row('Score', String(world.score), '#ffd98a');
  row('Ember gems', `${world.gemsTaken} / ${world.gems.length}`, '#ffb27a');
  row('Brass key', world.hasKey ? 'in hand ✓' : 'not found', world.hasKey ? '#ffe28a' : '#c8d6cc');
  row('Lantern hints', '✦'.repeat(world.hintsLeft) + '·'.repeat(3 - world.hintsLeft), '#9fe2ff');

  cy += 2;
  ctx.strokeStyle = 'rgba(255,217,138,0.22)';
  ctx.beginPath(); ctx.moveTo(x + 24, cy); ctx.lineTo(x + w - 24, cy); ctx.stroke();
  cy += 26;
  const help = [
    'WASD / arrows — walk (hold Shift to hurry)',
    'Click a corridor — walk there',
    'H — lantern hint    P — pause    R — restart',
    'Dodge the wisps: a touch costs +5s.',
  ];
  for (const line of help) { text(ctx, line, x + 26, cy, 13.5, '#b9d3c0', 'left', 500); cy += 23; }
}

function drawMinimap(ctx, world, x, y, w, h) {
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 10);
  ctx.fillStyle = '#e8dcc0'; ctx.fill();
  ctx.strokeStyle = '#b39b62'; ctx.lineWidth = 2; ctx.stroke();
  const cs = Math.min(w / world.cols, h / world.rows);
  const ox = x + (w - cs * world.cols) / 2, oy = y + (h - cs * world.rows) / 2;
  // Unexplored parchment stays blank; visited cells ink in.
  for (let cy = 0; cy < world.rows; cy++) for (let cx = 0; cx < world.cols; cx++) {
    if (!world.visited.has(idx(world.cols, cx, cy))) continue;
    ctx.fillStyle = 'rgba(122,96,58,0.35)';
    ctx.fillRect(ox + cx * cs, oy + cy * cs, cs, cs);
  }
  ctx.strokeStyle = '#5d4a2a';
  ctx.lineWidth = Math.max(1.2, cs * 0.16);
  ctx.beginPath();
  for (let cy = 0; cy < world.rows; cy++) for (let cx = 0; cx < world.cols; cx++) {
    if (!world.visited.has(idx(world.cols, cx, cy))) continue;
    const walls = world.cells[idx(world.cols, cx, cy)];
    const px = ox + cx * cs, py = oy + cy * cs;
    if (walls[0]) { ctx.moveTo(px, py); ctx.lineTo(px + cs, py); }
    if (walls[3]) { ctx.moveTo(px, py); ctx.lineTo(px, py + cs); }
    if (cy === world.rows - 1 && walls[2]) { ctx.moveTo(px, py + cs); ctx.lineTo(px + cs, py + cs); }
    if (cx === world.cols - 1 && walls[1]) { ctx.moveTo(px + cs, py); ctx.lineTo(px + cs, py + cs); }
  }
  ctx.stroke();
  const dot = (cx, cy, color, r = 0.32) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (cx + 0.5) * cs, oy + (cy + 0.5) * cs, Math.max(2.4, cs * r), 0, Math.PI * 2);
    ctx.fill();
  };
  // The gate is always marked — a way out worth finding. The key is not.
  dot(world.exit[0], world.exit[1], world.hasKey ? '#2a7fd4' : '#7d94b8', 0.42);
  text(ctx, 'gate', ox + (world.exit[0] + 0.5) * cs, oy + (world.exit[1] + 0.5) * cs - Math.max(9, cs * 0.8), 11, '#4a5d7d', 'center', 800);
  dot(world.start[0], world.start[1], '#8a6d3b', 0.3);
  for (const gem of world.gems) {
    if (!gem.taken && world.visited.has(idx(world.cols, gem.x, gem.y))) dot(gem.x, gem.y, '#e8762a', 0.3);
  }
  if (world.keyCell && !world.hasKey && world.visited.has(idx(world.cols, ...world.keyCell))) {
    dot(world.keyCell[0], world.keyCell[1], '#d9a514', 0.36);
  }
  dot(world.player.px, world.player.py, '#7a3a9c', 0.44);
  ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(ox + (world.player.px + 0.5) * cs, oy + (world.player.py + 0.5) * cs, Math.max(3.4, cs * 0.5), 0, Math.PI * 2);
  ctx.stroke();
  const pct = Math.round((world.visited.size / (world.cols * world.rows)) * 100);
  text(ctx, `${pct}% mapped`, x + w - 2, y + h + 2, 12, '#7a6238', 'right', 700);
}

function panel(ctx, w, h) {
  const x = (W - w) / 2, y = (H - h) / 2;
  ctx.fillStyle = 'rgba(6,14,12,0.55)';
  ctx.fillRect(0, 0, W, H);
  rr(ctx, x, y, w, h, 22);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(24,44,36,0.96)'); g.addColorStop(1, 'rgba(14,30,28,0.96)');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, world) {
  const { x, y } = panel(ctx, 720, 520);
  const cx = W / 2;
  text(ctx, '🏮', cx, y + 66, 44, '#ffd98a', 'center');
  text(ctx, 'EMBERWICK', cx, y + 128, 58, '#ffd98a', 'center', 800);
  text(ctx, 'The Lantern Maze', cx, y + 172, 26, '#cfe6d4', 'center', 600);
  const lines = [
    'Three hedge mazes at dusk. In each one, find the brass key,',
    'gather the ember gems, dodge the wisps — and reach the moon gate.',
    'Your parchment map fills in wherever the lantern has been.',
    'Every run is timed, every step counted. Beat par for a bonus.',
  ];
  lines.forEach((line, i) => text(ctx, line, cx, y + 224 + i * 30, 18, '#e6efe2', 'center', 500));
  rr(ctx, cx - 170, y + 368, 340, 58, 14);
  ctx.fillStyle = '#e8a13a'; ctx.fill();
  text(ctx, '▶  Light the lantern', cx, y + 398, 24, '#3a2410', 'center', 800);
  text(ctx, 'WASD / arrows or click to walk · H hint · Shift hurry', cx, y + 462, 15, '#a9c4b2', 'center', 500);
  void x; void world;
}

function drawLevelClear(ctx, world) {
  const r = world.levelResults[world.levelResults.length - 1];
  const { y } = panel(ctx, 640, 440);
  const cx = W / 2;
  text(ctx, '🌙', cx, y + 62, 40, '#cfeaff', 'center');
  text(ctx, 'The moon gate opens!', cx, y + 116, 36, '#ffd98a', 'center', 800);
  text(ctx, `${r.name} — cleared in ${fmtTime(r.time)} · ${r.steps} steps`, cx, y + 158, 19, '#e6efe2', 'center', 600);
  const rows = [
    [`Ember gems ${r.gems} / 5`, r.gems * 250],
    ['Par bonus', r.parBonus],
    ['All-gems bonus', r.gemBonus],
    ['Wisp touches', r.penalties ? `${r.penalties} (+${r.penalties * 5}s)` : 'none — clean run!'],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, cx - 220, y + 206 + i * 34, 17, '#a9c4b2', 'left', 600);
    text(ctx, typeof value === 'number' ? `+${value}` : value, cx + 220, y + 206 + i * 34, 17, '#ffe9b8', 'right', 800);
  });
  text(ctx, `Score so far: ${world.score}`, cx, y + 352, 20, '#ffd98a', 'center', 800);
  rr(ctx, cx - 190, y + 376, 380, 52, 13);
  ctx.fillStyle = '#e8a13a'; ctx.fill();
  text(ctx, `▶  Into ${LEVELS[world.levelIndex + 1].name}`, cx, y + 403, 21, '#3a2410', 'center', 800);
}

function drawWin(ctx, world) {
  const { y } = panel(ctx, 700, 540);
  const cx = W / 2;
  text(ctx, '🏆', cx, y + 58, 42, '#ffd98a', 'center');
  text(ctx, 'Keeper of the Lantern!', cx, y + 112, 38, '#ffd98a', 'center', 800);
  text(ctx, 'All three mazes cleared — the moon gate closes softly behind you.', cx, y + 150, 17, '#e6efe2', 'center', 500);
  world.levelResults.forEach((r, i) => {
    const ry = y + 198 + i * 40;
    text(ctx, r.name, cx - 260, ry, 17, '#a9c4b2', 'left', 600);
    text(ctx, `${fmtTime(r.time)} · ${r.steps} steps · ◆ ${r.gems}/5`, cx + 260, ry, 17, '#eef3e4', 'right', 700);
  });
  text(ctx, `Total time ${fmtTime(world.totalTime)} · ${world.totalSteps} steps`, cx, y + 336, 19, '#cfe6d4', 'center', 600);
  text(ctx, `FINAL SCORE  ${world.score}`, cx, y + 382, 34, '#ffd98a', 'center', 800);
  rr(ctx, cx - 170, y + 418, 340, 56, 14);
  ctx.fillStyle = '#e8a13a'; ctx.fill();
  text(ctx, '↻  Walk it again', cx, y + 447, 23, '#3a2410', 'center', 800);
  text(ctx, 'A new seed grows a new maze — add ?seed=7 to the address.', cx, y + 502, 14, '#a9c4b2', 'center', 500);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,14,12,0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'Paused', W / 2, H / 2 - 20, 44, '#ffd98a', 'center', 800);
  text(ctx, 'Press P to keep walking', W / 2, H / 2 + 28, 18, '#e6efe2', 'center', 500);
}
