# 🌊 TIDELINE — the tide covers what you miss

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/zaww-rz/makefun-tideline/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/zaww-rz/makefun-tideline/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

**72 scenes · 576 differences · 12 harbors · 14 forgery types** — a spot-the-difference
game where the water is the timer. The tide rises in both panels at once, tinting and
foaming over everything it touches: forgeries low in the frame drown first, so you hunt
the bottom before the top. And every surge washes a **new** forgery in — the counter
goes **up**.

Entry for the make.fun bounty
[Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400).

![TIDELINE cover — mid-action, tide at 45%, 3 left](screenshots/1-cover.jpg)

## How to play

- Compare **ORIGINAL** vs **ALTERED** and click a forgery in either panel — a ring-and-check
  marker lands on **both** panels and the big counter drops.
- 8 forgeries per scene hide among ~60 big harbor objects (houses, boats, lamps, crates,
  buoys, gulls, shop signs…); a harbor octopus watches from the centre gutter, magnifier
  in tentacle.
- **The tide is the clock.** Deep water rises through both panels with a foam crest,
  visibly drowning quay, crates and hulls; anything it covers gets harder to see, and
  if it reaches the top the harbor is lost. Higher tide levels rise faster.
  The HUD counts the real seconds to full tide (`🌊 TIDE m:ss`, red under 30s).
- **Surges:** every ~20 seconds the tide washes in a brand-new forgery — *COUNTER WENT UP!*
- **BANK vs push:** finds build an unbanked streak and a multiplier up to ×8. BANK locks
  the points in; a false alarm burns the whole unbanked pile *and* makes the tide jump.
- **HINT −½ UNBANKED** pulses the quadrant hiding a forgery, taxed at half your unbanked.
- **FLICKER** (3 charges/scene) blink-compares the panels so changes flash.
- Clear a harbor for an **S/A/B/C grade**, then pick the next scene on the 72-scene map.

## The numbers are real

| Claim | Where it is proven |
|---|---|
| 72 scenes (12 harbors × 6 tide levels) | `game/src/themes.js`, asserted in `test.mjs` |
| 576 differences (72 × 8) | every scene generated + counted in `test.mjs` |
| 14 forgery types | missing, added, color, shifted, size, flipped, pattern, count, rotation, shadow, label, crack, lit, trail — all 14 verified to appear |
| No accidental differences | ALTERED is a clone of ORIGINAL + exactly 8 registered mutations; test diffs every object |
| Deterministic seeds | same scene index → byte-identical scene, asserted |
| Surge / bank / hint / false alarm / tide | pure rules in `game/src/logic.js`, unit-tested |

## Run it

```sh
# play (any static server)
python3 -m http.server 8000 --directory game   # then open http://localhost:8000

# verify
node test.mjs
MAKEFUN_OUTPUT_DIR=/tmp/tideline-out node main.ts
```

No dependencies, no network calls, no image assets — every harbor is drawn procedurally
on canvas and every sound (find chime, bank arpeggio, surge swell, rising tide wash) is
synthesized with WebAudio.

## Source layout

- `game/src/themes.js` — the 12 harbor palettes and the cover numbers
- `game/src/generator.js` — seeded scene generator + the 14 forgeries + surge forgeries
- `game/src/logic.js` — pure rules: tide, bank, hint tax, false alarms, grades
- `game/src/render.js` — dense layered harbor panels, foam tide line, HUD, map
- `game/src/audio.js` — procedural WebAudio
- `game/src/main.js` — input, screens, particles/floaters, `?shot=` staging, `__gameState()`
- `test.mjs` — the verification suite above
- `main.ts` — copies `game/` + `screenshots/` out and writes `dossier.json` via the kit vendor

## License

MIT © 2026 zaww-rz
