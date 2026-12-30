# Phase 0: what is here, what stays, what to improve

30 December 2026. Branch `phase-0`. No rule, price, probability or save format was changed. The only game change on this branch is the sound timing fix.

"Measured" means it was run in a browser or in Node. "Proposed" means it is a suggestion.

## 1. What will not change

- The seven symbols, their seven evolutions, their names, IDs and powers (section 2).
- Every charm, legendary, caller, pair, blend, poison, machine part, cabinet stage and prestige rank.
- Odds, payouts, scoring order, debt curve, store prices, Burn It Down, nukes, Zen.
- Scene tunes, the instrument each Sound part picks, and the ten sound sets.
- Save keys and old saves.
- Emojis stay the default look. Any drawn art is optional and falls back to them.

`tests/rules/baseline.js` enforces this. It holds all of the above plus 600 fixed grids and what each one pays, and fails if any of it moves.

## 2. Symbol registry, read from the code

Source of truth: `SY`, `SUPER`, `SYMVAL`, `BASE_COUNTS` in `src/js/engine.js`. Saves store the ID, never the emoji.

| ID | Base | Name | Value | Per reel | What it does | Evolves to | Name | Power |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `ATOM` | ☢️ `2622 fe0f` | Atom | 5 | 2 | Half the time, mutates a neighbour into ☢️ | ☣️ `2623 fe0f` | The Nuke | Always mutates a neighbour. Fill the grid with ☣️ for a NUKE and beat the House |
| `ROBOT` | 🤖 `1f916` | Securitron | 3.5 | 3 | Eats a 🍒 next to it. Each one adds 2% to its value for the rest of the run | 💣 `1f4a3` | Bomb | Explodes. Each symbol around it can turn into another 💣 |
| `DIAMOND` | 💎 `1f48e` | Diamond | 2.5 | 4 | Worth more the fewer you have on your reels | 🔮 `1f52e` | Crystal Ball | Always as rare as if you had 2, however many you own |
| `CAPS` | 💰 `1f4b0` | Caps | 1.6 | 4 | Every 💰 shape fills the Meltdown bar an extra 6% | 🪙 `1fa99` | Gold Coin | Fills the Meltdown bar twice as fast |
| `ACE` | ♠️ `2660 fe0f` | Ace | 1.3 | 5 | 1 in 4 chance to copy the symbol on its left | ♥️ `2665 fe0f` | Heart | Copies its left neighbour half the time, not a quarter |
| `BELL` | 🔔 `1f514` | Bell | 1 | 6 | Each 🔔 shape rings: every other shape in the spin pays +50%, up to 5 rings | 💡 `1f4a1` | Bright Spark | Rings every other shape for +100% instead of +50% |
| `CHERRY` | 🍒 `1f352` | Cherry | 1 | 6 | Explodes in bunches: ×2 at 5 on the grid, then one more for every 3 after that | 🌶️ `1f336 fe0f` | Chilli | Bunches explode from 3 on the grid instead of 5 |

An evolved symbol is worth ×2. Also on the reels at times: 🍄 Shroom (grown by a charm), and three that match nothing: ⚱️ Ash, 💀 Skull, 🚫 Cracked.

## 3. Callers and the parts they build

Seven callers. Four are builders. The Reactor, The Freezer and The Banker change rules only.

| Part | 🐠 The Diver | 🐒 The Jungle Guide | 🔥 The Arsonist | 🔧 The Mechanic |
| --- | --- | --- | --- | --- |
| Scene | **Flooding Reef.** The water rises a row every pull, then drains once the reels are full. Shapes touching it pay +20% per row flooded | **Growing Jungle.** Each win overgrows a spot, up to 6 a round. Shapes pay +20% per overgrown spot they use | **City on Fire.** Winning keeps half your Heat and adds 1, instead of using it all up | **Clockwork Factory.** A conveyor lights one row and moves every pull. Shapes touching it pay +35% |
| Frame | **Coral Frame.** Your most valuable symbol clings on for the next pull, every pull | **Vine Frame.** One pull in four, a vine swings in a symbol you were one short of | **Molten Frame.** Shapes touching a corner pay +60% | **Magnet Frame.** Two pulls in three, the middle spot turns into the most common symbol on the grid |
| Reels | **Bubble Reels.** Winners pop, new symbols float up, and any new shapes pay too. Up to 3 times | **Climbing Reels.** One pull in four, your most common symbol climbs to the top of every reel | **Burning Reels.** Winners set their neighbours alight. Next pull, shapes using a burning spot pay +50% | **Geared Reels.** Two pulls in five, a reel nudges one step if that lines up more shapes |
| Lever | **The Anchor.** 3 fewer spins a round. Everything pays ×1.6 | **The Rope.** 4 more spins a round. Everything pays ×0.8 | **The Match.** Every pull is a gamble: it pays ×1.8 or ×0.5 | **The Crank.** Everything pays +6% for each pull you have made this round |
| Sound | **Marimba.** Shapes of exactly 3 pay +30% | **Jungle Drums.** Each extra shape in a pull adds a drum, and +8% to the lot. Up to +40% | **Low Brass.** Shapes of 5 or more pay +30% | **Music Box.** The Meltdown bar fills 50% faster |

## 4. Architecture

Plain JavaScript, no framework. `build.mjs` joins `src/` into one `index.html`, served by GitHub Pages. All files share one scope.

| System | Where | Risk if touched | Where new work should plug in |
| --- | --- | --- | --- |
| Rules, scoring | `engine.js`: `score`, `react`, `doSpin`, `symVal`, `multG`, `foreverMult` | High | Do not edit for looks. Read `res.wins` and `res.stages` |
| Random numbers | `core.js`: `RNG`, from the browser's secure generator | High | Leave. Decoration uses `Math.random`, and no rule in `engine.js` does |
| Win reveal | `ui.js`: `presentWins`, `fireStages` | Medium | A receipt can be built from the same `res` that pays |
| Round flow | `ui.js`: `pull`, `settle`, `roundClear`, `nextRound` | High | The result is saved before the reels move. Keep that order |
| Shop and store | `ui.js`: `renderShop`, `charmCard`, `renderStore` | Medium | Markup only |
| Machine parts | `engine.js`: `WORK`, `run.paint`. `scenes.js`: `SCENES`, `FRAMES`, `LIFE` | Medium | Parts are already separate and mix freely. Better art replaces one painter at a time |
| Burn and prestige | `engine.js`: `pyre`, `burnDown`. `burn.js` | Medium | Presentation is in `burn.js` |
| Sound | `sound.js`: `SND`, `RECIPE`, `SONGS`, `SOUNDS` | Medium | A volume control has one place to go: the master gain |
| Saving | `system.js`: `save`, `load`. `shrinkSave` converts old runs | High | Add preferences under new keys |
| Layout | `style.css`, `fit()` in `ui.js` | Low | This is where the overhaul mostly happens |

**Save keys:** `mrhouse_lucky38_v1` (the run), `mrhouse_zen_v1`, `mrhouse_best`, `mrhouse_wins`, `mrhouse_fire`, `mrhouse_mode`, `mrhouse_sound`, `mrhouse_layers`. The game already saves itself after every step.

## 5. Audio, as it is now

- All made in code with Web Audio. Every note is prepared once and then only played back. The two recordings in use are the lever and the round chime. `HIT.wav` and `JACKPOT.wav` are no longer played by anything.
- Ten sound sets. Each scene has an original tune that wins play a phrase at a time. The Sound part picks the lead instrument. Nothing loops.
- **Missing:** no volume control and no mute.

### Fixed on this branch: new sounds felt late

The trigger was never late. Several new sounds were built as small run-ups, so they peaked well after they started. Measured, start to loudest moment:

| Sound | Before | After | Bowls and kalimba |
| --- | --- | --- | --- |
| Arcade win note | 76 ms | 1 ms | 6 to 12 ms |
| Modern, symbol change | 85 ms | 2 ms | instant beep |
| Casino lounge, symbol change | 75 ms | 2 ms | instant beep |
| Old fruit machine, symbol change | 55 ms | 2 ms | instant beep |
| Harp, symbol change | 41 ms | 3 ms | instant beep |
| Harp lever | 64 ms | 3 ms | recording |

A newly tapped set is also ready about 20% sooner. `sound-sets` now fails if any sound peaks late.

## 6. Findings

### Measured problems

| # | Finding | Evidence |
| --- | --- | --- |
| 1 | **Text is far too small on phones.** The cabinet is shrunk to fit, and the text shrinks with it | At 320 wide the labels are about 5 px and charm rules 6 px. At 390 wide, 7 to 9 px. Even on 1366 wide, charm rules are under 9 px |
| 2 | **Buttons are too small to tap** | Bet buttons are 37×25 px on a 390 phone and 24×18 on a 320. The usual minimum is 44 |
| 3 | **The lever moves.** It doubles in width when CASH OUT is hidden | 182 px wide with the debt covered, 346 px without, on a 390 phone |
| 4 | **Charm cards can't be reached by keyboard or screen reader** | They are plain boxes. Tab finds only the confirm button, so the game can't be started without a mouse or touch |
| 5 | **Escape doesn't close panels** | Tested on the store |
| 6 | **A win smaller than the bet is still shown as a win** | The banner shows what was paid, never what the pull cost |
| 7 | **No volume or mute** | Not in the code |
| 8 | **The shop is a long scroll** | 2,067 px of content in a 768 px window on a phone at round 9, with 12 charms, then callers, then poison |
| 9 | **Three visual styles at once** | Painted scenes, a yellow and purple neon panel style, and monospace text everywhere |

### From the handover, checked and not a problem

- Symbols from the last pull staying on screen between rounds is intended. It is the last board until you pull again.
- Reported odds come from the same numbers the reels use.
- One result per tap. Mashing speeds up the animation and cannot double a result.
- Compliance text is labelled as flavour in the game.

### Not verified

A real phone, how anything sounds to a person, and screen readers beyond checking the markup.

## 7. Recommended plan

### Stage 1: fixes (no change to the look)

| Order | Fix | Risk |
| --- | --- | --- |
| 1 | Keep the lever and CASH OUT in fixed places. When you can't cash out, the button says how much you are short | Low |
| 2 | Charm cards become real buttons, with Tab, Enter, a visible focus ring and Escape to close | Low |
| 3 | Honest result line: `Paid 8, cost 2, up 6`. A pull that pays less than it cost is shown as a loss, with no win colours | Low |
| 4 | Volume slider and mute | Low |
| 5 | A setting for less motion and flashing. Today it only follows the phone's own setting, and only in places | Low |
| 6 | Tap the result to see how it was worked out, from the real scoring data | Medium |

### Stage 2: UI overhaul

| Order | Change | Why |
| --- | --- | --- |
| 1 | **New phone layout instead of shrinking.** Reels get the full width, text never goes below 12 px, buttons are at least 44 px. Save, Load, New Run, Zen and Last Play move into one menu | Biggest single improvement. Fixes findings 1 and 2 |
| 2 | **One look for every panel.** Warm wood, brass and painted parchment in place of yellow neon on purple, tinted by the scene you are in | Ties the panels to the painted worlds. Fixes finding 9 |
| 3 | **Two typefaces.** A chunky adventure face for titles, a plain readable one for rules, and monospace kept for the number readouts | Monospace at small sizes is the hardest thing to read right now |
| 4 | **Shop in steps:** charm, then caller, then part, then poison, with your earlier picks shown as small chips you can tap to change | Same choices, one screen each |
| 5 | **Store in tabs:** Charms, Machine, Symbols, Extras, with your spare caps always visible | 1,795 px of scrolling today |
| 6 | **Physical cabinet.** Bevelled frame, a lever that looks pulled, depth around the reels | The Zuma-era feel comes from depth and lighting more than detail |

### Stage 3: art proof, for approval before going further

- The Diver scene repainted with more depth, side by side with the current one.
- 🍒 and 🌶️ drawn as chunky 2.5D objects, side by side with the emojis at real size. If the emojis read better, they stay.

### Later

Repaint the other scenes, a searchable rules book generated from the code, caller portraits, optional quiet ambience.

## 8. Not recommended

- **More mechanics.** There are 31 charms, 7 callers and 20 parts. People can't see what is already there.
- **A new framework or engine.** Nothing measured needs one.
- **Drawing all 14 symbols up front.** Prove two first.

## 9. Rollback

Live is commit `171d710` on `main`, untouched. To drop this work: `git branch -D phase-0`.
