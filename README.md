# tactics-game

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/hirokazusawano3/tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/hirokazusawano3/tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# ASHEN RELAY — Turn-Based Tactics of the Beacon Wardens

A complete turn-based tactics game for the desktop browser, played with keyboard and mouse. No build step, no network, no assets: the board, the units and every sound are drawn and synthesized in code.

**The war:** the Beacon Wardens hold eight relay stations that carry fire-messages across a drowned, burning land. The Cinder Legion is climbing the ridge to snuff them out. Command every Warden by name, hold every beacon, and keep Commander Sera alive to the last station.

## What's on the field

- **8 unit classes**, each with its own silhouette, stats, weapon and ability: Relay Lancer (Pierce), Bulwark Knight (Shield Wall), Ash Scout (Shadowstep), Dune Rider (Charge), Longbow Keeper (Volley), Ember Sage (Ember Nova), Lantern Keeper (Rekindle), Siege Mortar (Bombard, range 3–5, cannot move and fire).
- **8 campaign stations**: First Light, Emberwood Crossing, the Flooded Causeway, Obsidian Gate, Lava Seam Fields, the Drowned Relay, Hill of Nine Banners, and the Last Beacon — rout goals and beacon-hold goals, with a campaign record (maps won, turns, Wardens lost, Legion felled) carried between maps.
- **7 terrain kinds that change the plan**: emberwood (+1 DEF, +20 avoid), cinder hills (+1 DEF, +10 avoid, +1 might), beacon forts (+2 DEF, heals 4 a turn), relay roads, floodwater and obsidian walls that block every step, and lava seams that burn whoever ends a turn on them for 3.
- **Forecast-first combat**: hover any enemy to see exact damage, hit %, crit %, the ×2 strike when your weapon out-ranges their reply, and the counterattack coming back — click once to confirm, click again to strike. A miss log entry tells you when terrain cover saved the target.
- **A Legion with readable orders**: its healers mend the most wounded, its mortars hunt clusters, everyone else advances on the nearest Warden, prefers a kill, hunts the commander, and camps on forts and hills.
- **Turn order on screen**: every living unit as a chip with its HP, the acting side first, spent units struck through; a phase banner and a full battle log narrate each turn.

## How to play

Serve the game locally and open it in a desktop browser:

```
node serve.ts            # http://localhost:8080
```

- **Click** a Warden → blue tiles are its move range → click a tile to move → hover a foe for the forecast → **click twice** to strike.
- **✦ Ability** button for the class ability · **Wait (W)** · **End Phase (Enter)** · **Esc** cancels · **M** mutes.
- `?shot=deployment|battle|campaign|victory&seed=N` stages the screenshot scenes; `?map=1..8` opens a station directly.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output and writes the dossier with the vendored library.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `game/` — the game itself, plain static files: `index.html`, `style.css`, and ES modules under `game/src/`, one job each — class/terrain data, the eight maps, the seeded RNG, battle state, the movement/range/forecast rules, the Legion AI, the canvas renderer, the panel UI, synthesized audio, the controller, and the screenshot scenes.
- `screenshots/` — four frames of the game itself, staged by `game/src/shots.js`: deployment with move range, a mid-battle forecast, the Drowned Relay campaign battle, and the victory results with the roster.
