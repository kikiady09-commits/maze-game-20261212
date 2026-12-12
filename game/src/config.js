// Emberwick tuning: three hedge mazes of growing size at dusk. The keeper
// carries a lantern; each maze hides one brass key (the moon gate stays
// locked without it), five ember gems for score, and patrolling wisps that
// cost time. A run is timed and every step is counted.
export const W = 1280, H = 720;
export const BOARD = { x: 28, y: 92, w: 856, h: 600 };
export const SIDE = { x: 908, y: 92, w: 344, h: 600 };

export const LEVELS = [
  { name: 'The Outer Hedge', cols: 19, rows: 13, wisps: 2, loops: 14, par: 75,
    sky: ['#16283a', '#1d3a34'], hedge: '#2e5d43', hedgeDark: '#1d4030', path: '#8a7a56' },
  { name: 'Firefly Hollow', cols: 25, rows: 17, wisps: 3, loops: 22, par: 120,
    sky: ['#1b2340', '#274036'], hedge: '#35684a', hedgeDark: '#21452f', path: '#93835e' },
  { name: 'The Moon Gate Deep', cols: 31, rows: 21, wisps: 4, loops: 34, par: 180,
    sky: ['#141c38', '#1f3a3a'], hedge: '#2b5c46', hedgeDark: '#1a3d2c', path: '#867550' },
];

export const GEM_SCORE = 250;
export const KEY_SCORE = 150;
export const HINTS_PER_LEVEL = 3;
export const WISP_PENALTY_SECONDS = 5;
export const WALK_CELLS_PER_SECOND = 5.2;
export const SPRINT_MULTIPLIER = 1.55;

export const fmtTime = (s) => {
  s = Math.max(0, Math.floor(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
