# Turkey Run

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/dukun22/turkey-run-game-dukun22/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/dukun22/turkey-run-game-dukun22/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Turkey Run** is my entry for the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01): a 2D canvas side-scrolling escape game. Thanksgiving is coming, and one turkey is not going to be dinner.

## The game

You are the turkey. The farmer is chasing you from behind, and the road to
freedom runs 1500&nbsp;m through the farmyard, straight through the kitchen,
and out to the forest.

- **Run** — the turkey sprints on its own; steer with **← →** or **A / D**.
- **Jump** the fences, hay bales and the glowing oven with **Space**, **W** or **↑**.
- **Duck** under the flying carving knife — and **hide** in a haystack with
  **↓** or **S** when the farmer gets close. Lose him in the straw and he
  falls back, confused.
- **Collect** corn (+10) and pumpkins (+25); clearing an obstacle cleanly is
  worth +15. Distance itself scores 2 points a metre.
- **Three lives.** A hit costs one life and a stumble — and a stumble lets the
  farmer gain on you. If he catches you, the run is over.
- **Reach 1500&nbsp;m** and the turkey escapes to the forest. Win!
- **P** pauses. Every button also works with the mouse.
- All sound is synthesized Web Audio: gobbles, footsteps, oven hisses and an
  escape fanfare. No audio files, no network — the game runs fully offline.

The farmyard, the kitchen and the forest each look and play differently, and
the farmer gets faster the further you run, so every escape is a little harder
than the last.

## How to play it

Open `game/index.html` in a desktop browser — no server, no install, no
network. Click **PLAY** (or press Enter) and run.

Screenshot scenes (used for the entry's own screenshots, and handy for a
quick look): open `game/index.html?scene=menu`, `?scene=cover`,
`?scene=kitchen` or `?scene=hide`. `?auto=1` lets the game play itself;
`?fast=1` triples the speed for automated runs.

## Files

- `game/index.html` — the page: canvas, HUD, title / pause / end screens.
- `game/src/audio.js` — synthesized Web Audio sounds.
- `game/src/controls.js` — keyboard and mouse input.
- `game/src/turkey.js` — the player: run, jump, crouch, hide, lives.
- `game/src/farmer.js` — the chaser: gap, catch, confusion.
- `game/src/obstacles.js` — fences, bales, ovens, knives, haystacks.
- `game/src/farm.js` — the world: farmyard → kitchen → forest, pickups.
- `game/src/hud.js` — the DOM overlay: score, distance, lives, alerts.
- `game/src/game.js` — the loop, states, spawning, scenes, autopilot.
- `main.ts` — copies `game/` + `screenshots/` to the output and writes the
  dossier with `buildDossier` from `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game (title, mid-run, kitchen,
  hiding).

## Bounty

Built for [turkey-run-game-01 on make.fun](https://make.fun/bounty/turkey-run-game-01)
— $250, 20 places. If make.fun is new to you, this is my referral link:
https://make.fun/r/0y8y43sq

## License

MIT. All art and code in this repository is original, drawn and written for
this entry.
