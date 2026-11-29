# Saltglass Duel

[![make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/aditisstillalive/mkfn-fighting_game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/aditisstillalive/mkfn-fighting_game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the desktop browser. Four wardens of the Ember Coast settle
their quarrels on the tideline, best of three rounds, on one keyboard. Plain static files, no build
step, no network requests: every fighter, stage, spark and sound is drawn or synthesised by the game's
own code.

![Orrin's Anvil Drop lands as a counter hit on Wren at Saltglass Pier](screenshots/1-cover.jpg)

## The wardens

| Fighter | Weapon | Plays like |
| --- | --- | --- |
| **Orrin Kilnward**, Warden of the Kilns | glass-forge hammer | Slow and armoured. Anvil Drop is an overhead; Kiln Charge walks through a hit. |
| **Wren Saltveil**, Needle of the Tideglass Guild | spun-glass rapier | Fastest feet, longest pokes, long recovery when they miss. Glint Step slips through attacks. |
| **Mosse Tidecaller**, Ferryman of the Drowned Steps | brass-shod oar | Owns the far range and sends Undertow waves along the ground. |
| **Sable Vant**, Lamplighter of Cinder Row | spark gauntlets | Tiny reach, frightening speed, an invulnerable anti-air uppercut. |

Each has seven moves (light, heavy, low, air, special, a meter super and a throw) with their own reach,
startup, active and recovery frames, shown on the select screen and in training.

## Stages

Saltglass Pier at dusk, the Kilnworks Foundry, and Lantern Terrace above Cinder Row at night.

## Controls

| | Player 1 | Player 2 |
| --- | --- | --- |
| Move / jump / crouch | W A S D | Arrow keys |
| Light | F | , (or K, Numpad 1) |
| Heavy | G | . (or L, Numpad 2) |
| Special | H | / (or ;, Numpad 3) |
| Throw | F + G | Light + Heavy |
| Super (full Surge meter) | G + H | Heavy + Special |

Double-tap forward to dash in, back to back-dash (briefly untouchable).
Hold away from your opponent to block: stand for overheads, crouch for lows. Lights cancel into heavy
or special on contact; heavy cancels into special. Esc pauses (with move lists), M mutes. Menus work
with the mouse too. Modes: Versus, vs CPU, and Training (hitboxes, reach rulers, frame data; Tab
toggles the boxes, 1/2/3 sets the dummy to stand, block or crouch).

## Feel

Every hit stops the action for a few frames (longer for heavies and counter hits), shakes the screen
in proportion, and throws a spark in the attacker's colour; a block flashes a blue shield. Presses are
buffered for 7 frames, so a move pressed during hitstop or just before recovery ends still comes out.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

## Source layout (game/src)

| File | Job |
| --- | --- |
| `main.js` | Boot, app state, the fixed 60 fps loop, menu input |
| `viewport.js` | Canvas sizing, letterbox and mouse mapping |
| `config.js` | Every tunable: view, floor, walls, rules, keys, feel numbers |
| `input.js` | Keyboard and mouse to pads, with the input buffer |
| `roster.js` | The four fighters and their frame data |
| `poses.js` | Joint-angle poses and how a state blends them |
| `fighter.js` | One fighter's state machine and physics |
| `combat.js` | Hitboxes vs hurtboxes: blocks, armour, counters, throws, combos |
| `match.js` | Rounds, timer, K.O., round and match results |
| `cpu.js` | The CPU opponent and the training dummy |
| `fighter-render.js` | Skeleton and costume painter |
| `stages.js` | The three stage backdrops |
| `effects.js` | Hit sparks, guard flashes, dust, pop-up words |
| `hud.js` | Health bars, clock, meters, combo counter, banners |
| `scene.js` | Composes a fight frame, camera, training overlays |
| `screens.js` | Title, how to play, select, stage select, pause, results |
| `audio.js` | Synthesised sound effects |
| `paint.js` | Shared drawing helpers and the seeded random stream |
| `shots.js` | Staged screenshot scenes (`?shot=cover` and friends) |

`take-shots.sh` regenerates `screenshots/` from those scenes. `main.ts` hands the entry in for make.fun.

## License

MIT, see [LICENSE](LICENSE).
