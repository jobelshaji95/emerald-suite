# Vivum — A Living Pet. A Modern Creature.

Steam-demo build of the Vivum GDD v1.0 single-player core: a persistent
desktop companion that lives in an always-on-top sidebar. Every pet hatches
from a seeded 32-gene genome, is driven by a real online-RL neural network
(7→16→16→6 MLP, pure TypeScript), and speaks through a trait/mood/age-aware
dialogue engine — optionally upgraded to live Claude dialogue with a
player-supplied API key.

## What's in the demo

- **First-session arc** — interactive egg hatch → genome/DNA reveal →
  trait-flavored naming → first word → milestone journal ("Moments")
- **Tactile care** — stroke to pet (hearts + synthesized purr; fearful pets
  flinch and learn to trust you), drag food into the world (a full pet sniffs
  and walks away), toss a real physics ball it chases and bats around
- **Genuine autonomy** — the brain picks actions (sleep/play/eat/approach/
  flee/vocalize) by softmax sampling; rewards from your care reshape it
  online, scaled by genome (stubbornness slows learning, hatchlings learn 5×)
- **A living world** — procedural creature + terrarium, parallax day/night
  synced to your real clock, ambient butterfly, ZZZ/crumb/heart particles
- **Needs & moods** per GDD §4.1–4.2, with offline decay catch-up, the 12-hour
  neglect latch, welcome-back greetings, and a guilt-free low-maintenance mode
- **All sound synthesized** — each pet's chirp timbre is seeded by its genome

## Develop

```sh
npm install
npm run dev        # electron-vite dev with HMR
npm test           # 41 vitest unit tests (brain, genome, needs/mood, dialogue…)
npm run typecheck  # strict TS, node + web projects
npm run lint
```

Debug brain overlay in a running app: `Ctrl+Shift+D`.

QA autopilot (drives hatch→name→feed→ball→profile and captures screenshots):

```sh
npm run build
VIVUM_AUTOPILOT=/tmp/shots npx electron out/main/index.js \
  # in containers also: --no-sandbox --enable-unsafe-swiftshader
```

## Package

```sh
npm run dist:win    # dist/win-unpacked + zip (no wine needed — resedit hook)
npm run dist:linux  # dist/linux-unpacked + tar.gz
```

Steam upload scripts and the full submission checklist live in
[`steam/`](steam/STEAM_UPLOAD_GUIDE.md).

## Architecture

- `src/core/` — pure-TS simulation (genome, brain, needs, mood, lifecycle,
  rewards, milestones, dialogue corpus). No platform deps; fully unit-tested.
- `src/main/` — Electron main: 1 Hz authoritative sim tick, atomic JSON
  persistence, tray, dialogue queue (local engine + optional Claude Haiku
  with a 3-min rate limit per GDD §5.2), IPC.
- `src/renderer/` — React UI + PixiJS world. The scene reads the brain's
  intent and renders it as behavior: chasing, napping, sulking, imprinting
  on your cursor.

Out of scope for this demo (per the agreed plan): multiplayer/visiting
(GDD Phases 5–6), auto-updater, pet death/Memory artifact, macOS packaging
from this container.
