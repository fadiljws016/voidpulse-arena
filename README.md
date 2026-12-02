# voidpulse-arena

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/fadiljws016/voidpulse-arena/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/fadiljws016/voidpulse-arena/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**VOIDPULSE ARENA** is an original neon arena arcade shooter that runs offline in a desktop browser from static files. One ship against an endless swarm: magenta Hunters chase you, cyan Weavers snake in, green Orbiters circle, amber Splitters burst into shards, and red Lancers keep their distance and shoot. Every 4th wave the Dreadnova Core arrives with radial bullet rings and a boss health bar.

The scoring system pays for risk: chain kills inside the combo window to climb from x1 to a x9 multiplier, scoop the score crystals every kill spills, and graze enemy bolts at point-blank range for bonus points. Pickups raise your weapon from a single bolt to a five-way spread, add rapid fire, shields and pulse bombs that clear the screen. The HUD keeps everything on one screen — score across the top, lives in the top-left corner, wave and hostiles remaining top-right, and a bottom strip with the chain meter, weapon level, shield, bombs and wave progress — and the game-over screen reports your final score, wave reached, kills, max chain, accuracy and survival time.

Controls: move with WASD or arrow keys, aim with the mouse, hold click or SPACE to fire, B for a pulse bomb, P to pause, ENTER to insert coin.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080 in desktop Chrome
```

Or simply open `game/index.html` in a desktop browser — no network, no build step, no dependencies. All sound is synthesized live with WebAudio; there are no audio or image assets.

Source layout: `game/src/config.js` (tuning and palette), `audio.js` (synth effects and music), `input.js` (keyboard and mouse), `entities.js` (the five enemy families and the boss), `world.js` (waves, combat, combo scoring, pickups), `render.js` (the arena and HUD), `shots.js` (deterministic screenshot scenes), `main.js` (boot and loop). `main.ts` at the root is the make.fun hand-in program: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=1qptb0tk&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
