# SLOTS

Mr. House: Lucky 38. A roguelike slot machine. No real money. Live at https://www.toam.com.au

`index.html` is the whole game. It is built from `src/`, so **don't edit it by hand**: change `src/`, then build.

## Build and test

Needs Node 18+ and Google Chrome.

```
npm install          # once
npm run build        # joins src/ into index.html
npm test             # builds, then runs every test, about 5 minutes
npm run test:rules   # just the maths, no browser
npm run balance      # simulated players: run length, number sizes, jackpots per round
node tests/run.mjs layout    # just the tests with "layout" in the name
```

Full logs land in `tests/.out/`. If Chrome isn't found, set `CHROME` to its path.

## Where things are

| File in `src/js/` | What it holds |
|---|---|
| `core.js` | random numbers, number formatting |
| `slot.js` | the slot rules for new runs: debts, stakes, High Stakes odds and the reels holding their breath. The shapes are the original ones, everywhere. `run.slot` switches them on |
| `rig.js` | how a run comes apart: the break, the four ways to move symbols (Flip, Smash, Twist, Slide), hidden rows, chains, and going back to a plain slot after a burn |
| `lockdown.js`, `reels.js` | the prize board and Lockdown, and the rolling reels |
| `boom.js` | TNT in Zen: what each shape leaves behind, how symbols react to a blast, and the chain reaction show |
| `playground.js` | Zen's playground: every mode, size, symbol, charm and caller on a switch, and the way back to calm |
| `engine.js` | every rule: symbols, shapes, charms, callers, poisons, scoring, High Stakes, Lockdown, debt, store prices |
| `ui.js` | the screen: bets, reels, win reveal, round flow, shop, store |
| `scenes.js` | painted scenes and frames, animals, the machine page |
| `jackpots.js` | jackpot and nuke screens |
| `burn.js` | Burn It Down: the sacrifice screen, the fire, the prestige ranks, their frames and the picture. Worths, ranks and the climb curve are `BURN_PTS`, `FIRES`, `BURN_DEBT`, `BURN_STEEP` and `STOKE` in `engine.js` |
| `settings.js` | volume, mute, less motion |
| `how.js` | the page that shows how a pull was paid |
| `streak.js` | full grid streaks: the glow and the show every 10 |
| `panels.js` | last play, symbols page, info page |
| `fx.js` | confetti and particles |
| `sound.js` | all sound. Notes are made ahead of time, tuned to 432Hz. Sets are listed in `SOUNDS`, built in `RECIPE`, balanced in `GAIN` |
| `system.js` | messages, overlays, clock, save and load |
| `fullscreen.js`, `win.js`, `zen.js`, `boot.js` | full screen, win picture, Zen mode and auto play, button wiring |

**Keeping it fast:** restart an animation with `replay(el,'class')`, never by reading `offsetWidth`. Anything that measures the page goes through `frameWork()`, once a frame. Animate wrappers with `transform` or `opacity`, not parts inside an SVG.

`src/page.html` is the markup. `src/style.css` is the base styling and `src/skin.css` is the wood and brass look, which goes on top. Fonts (open licence, in `static/fonts`) and the wood grain are built into the page. The files join in the order listed in `build.mjs` and share one scope, so they can call each other freely.

## How a win is worked out

symbol value x shape x bet, then **x Mult** (every "+N" added up), then **x Bonus** (every "+N%" added up), then the lever, then the inferno from burning. Nothing else multiplies, which is what keeps the numbers readable. The debt curve is `quotaFor` in `engine.js`.

## What each test checks

| Test | Checks |
|---|---|
| `rules/baseline` | nothing authored has moved: symbols and evolutions, every card, caller, part and price, and what 600 fixed grids pay. After an approved rule change, run it with `--update` |
| `rules/unit` | every charm, caller, poison, super symbol and machine part against a payout worked out by hand |
| `rules/cards` | the number on each card matches what it really does, at 1 to 6 copies |
| `rules/stacking` | a second, third and fourth copy keeps adding |
| `rules/pairs` | every feature paired with every other one, looking for crashes and broken numbers |
| `rules/shapes` | every winning shape on every machine size, against a separate count |
| `browser/every-button` | presses the real buttons: High Stakes, store, gifts, poisons, hearts, save and load |
| `browser/playthrough` | a run from first pull to burn, double or nothing, old saves, reloading mid-spin |
| `browser/screen-matches-pay` | what lights up on screen is exactly what was paid |
| `browser/random-clicks` | presses things at random and watches for errors, stuck screens and negative caps |
| `browser/controls` | buttons stay put, keyboard, honest result line, volume, motion, shop steps |
| `browser/heavy` | speed of a late, busy machine on a slowed-down phone |
| `browser/streak` | full grid streaks: counting, glow, shows, reset, speed |
| `browser/layout` | nothing overflows from a small phone to 1920x1080 |
| `browser/big-jackpots`, `supers`, `win`, `zen`, `parts`, `casual`, `edge-cases` | those features, start to finish |
| `browser/burn` | Burn It Down on five screen sizes: the offer, what you save, the fire, reloading halfway, and that the next win really is multiplied |
| `browser/prestige` | fourteen burns in one run, every rank's frame and picture, that a picture only shows for a new rank, memory staying flat, and Zen staying separate |
| `browser/speed` | mashing and standing still don't make the page lay itself out or repaint more than they should |
| `browser/counter-climbs` | the total on screen only ever goes up during a pull, and ends on what was paid |
| `browser/tunes` | wins move each scene's tune on, misses leave it waiting, and the recorded audio is soft with no clicks. Saves `tests/.out/tune-*.wav` to listen to |
| `browser/sound-sets` | all ten sound sets: equally loud, soft when spammed, never clipping, only one held in memory. Saves `tests/.out/set-*.wav` |
| `browser/sound`, `no-old-sounds` | sounds start, levels stay under the limit, old victory sounds never play |
