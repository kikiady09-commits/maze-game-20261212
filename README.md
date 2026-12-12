# maze-game-20261212

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/kikiady09-commits/maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/kikiady09-commits/maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Emberwick — The Lantern Maze.** Three seeded hedge mazes at dusk (19×13, 25×17, 31×21). In each one the lantern keeper must find the brass key, gather five ember gems, dodge the patrolling wisps, and reach the locked moon gate. A parchment map in the sidebar fills in wherever the lantern has been; every run is timed, every step counted, and beating par earns a bonus.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. Add `?seed=7` for a different maze.

## How to play

- **WASD / arrow keys** — walk (hold **Shift** to hurry). **Click a corridor** — walk there.
- **H** — lantern hint: a sparkle path to the key (or the gate, once you hold the key). Three per maze.
- **P** pause · **R** restart · **M** mute.
- The moon gate stays locked until you carry the brass key. Ember gems are worth 250 each, the key 150, all five gems in a maze +500, and finishing under par pays 10 per second saved.
- A wisp's touch costs +5 seconds. The gate is always marked on your map; the key and gems only appear once your lantern has been there.

## Layout

- `game/index.html` — the page, a 1280×720 canvas and nothing else.
- `game/src/config.js` — the three mazes, scoring and timing tuning.
- `game/src/maze.js` — seeded maze generation (backtracker + loops) and BFS pathfinding.
- `game/src/world.js` — game state and rules: walking, wisps, key, gems, hints, scoring.
- `game/src/render.js` — everything drawn: hedge maze, lantern glow, keeper, wisps, moon gate, parchment map.
- `game/src/audio.js` — synthesized WebAudio pad and effects (no audio files).
- `game/src/shots.js` — staged screenshot scenes (`?shot=play|start|gate|complete`).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

Screenshots are real renders of the game's own code, staged with `?shot=…&seed=1` (see `shots.json`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=wk27fxyg&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
