# makefun-open-world-20261224
[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/makimoto/makefun-open-world-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/makimoto/makefun-open-world-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**EMBER ISLES — The Lantern Courier** — an original top-down 2D open-world
exploration game in plain JavaScript + Canvas 2D (no engine, no libraries,
no network). At dawn the three beacons of a hand-authored archipelago have
gone out. You are the lantern courier: carry the ember from the home
village and relight all three beacons before dusk.

- **One continuous world** (4800×3600) crossed three ways: **on foot**,
  **by rowboat** from the West Pier, and **by horse-cart** along the road
  network — each with its own movement rules.
- **Three real routes** to the lighthouse, shown in three colours on the
  full map: the **Bridge Road** (safe, long), the **Strait Crossing**
  (fast, needs the boat), and the **Mountain Pass** (shortest, stamina-
  gated switchbacks past the summit shrine).
- **Systems that interact**: terrain speeds, a stamina pool, a dawn-to-dusk
  day clock, three hidden ember shrines that refill stamina, and villagers
  who each name a different route.
- **Screenshot-first HUD**: the task banner, beacon counter, day clock and
  a minimap with the dotted active route are always on screen; the full
  map (M) draws the same coastlines, roads and landmarks as the world.

Controls: WASD / arrows move · Shift sprint · E interact (talk, hold to
relight a beacon) · Enter board / leave the boat or cart · M full map ·
R retry. All sound is WebAudio synth (footsteps, water, cart wheels, wind
that rises with altitude, the beacon chime).

Run it locally with `node serve.ts`, then open http://localhost:8080.
Hand it in with `node main.ts` (Node 22, `MAKEFUN_OUTPUT_DIR` stands in
for `/output` outside the grader).
