# KEEP IT IN THE SHADE: swept ice stays fast until the sun finds it | 85,000 ice cells remember the brush, 12 lochs, 8 skips, 36 last-stone problems

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/aree0704/keep-it-in-the-shade/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/aree0704/keep-it-in-the-shade/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Real curling with real scoring, played outdoors on a frozen loch on one clear winter day.

![The hammer stone comes in behind the brushes](screenshots/1-sweep-the-hammer-stone.jpg)

## The one rule

**Swept ice stays fast until the sun finds it.**

Every stroke of the brushes polishes matt white frost into a dark, glassy lane. The lane stays for the rest of the match and
serves both teams: any stone, yours or theirs, runs farther and straighter in it. But it lasts only in the shade. The shadow of the
pines and the old tower on the bank crawls over the sheet from end to end, and where the sun lies the lane clouds over, grain by
grain, back to slow, curly frost.

So you sweep where the shade will still be when the hammer comes. A lane into the sun is a gift for one shot. A lane in the shade is a
road for the whole end, for your rival too: put a guard on it, or draw them off it.

Physics, drawing, the small map, the odds, the computer skips and the saved match all read the same grid of 5 cm ice cells. The edge of the
shade in the rules and the edge you see on the ice come from the same sun and the same silhouettes on the bank.

## Run it

```
node serve.ts --port 8080      # then open http://localhost:8080
```

Node 22, no install, no build step, no network. `node main.ts` hands in the entry the way the kit asks.

## How to play

| | |
|---|---|
| **Call** | Point at the ice and click. `1` guard, `2` draw, `3` freeze, `4` tap, `5` hit, `6` peel. `Q` or the wheel turns the handle. The game plays your call a hundred times with your own hand's error and tells you the odds, and what the shot wins: "For **2**: 58 in 100." So a safe draw for one can be weighed against a hit for two. |
| **Look ahead** | If your call comes off, what does the rival do to the stone it leaves? The dashed line in the rival's colour is the best take-out down the ice as it will lie, with its odds: "Then Bracken hits your best stone 90 in 100." If it runs down your own lane, it says for how many metres. Put a guard in the way and see the number fall. |
| **What a lane is worth** | Before you sweep, the call says how much of the lane will still lie in the shade, and for whom: "Swept, 16 of 21 m last until your hammer, 15 m into end 3." On the small map the lanes that the sun will find by the next end are amber. |
| **What the rival is up to** | Before its stone the rival calls its shot, with the odds, and says what it does to the lanes: "to shut your lane", "to guard its own lane", "9 m of it down your lane", "swept: a lane the shade keeps for the hammer". |
| **The price of a lane** | The ice remembers whose brushes made each lane. When a rival's stone comes up yours, the tag says "RODE 8 m OF YOUR LANE", and the end of the match adds it up for both sides. |
| **Throw** | Move the broom, hold the mouse or `Space` to push out of the hack, let go at the red mark. The gauge is marked GUARD, DRAW, HACK, HIT, PEEL, and its fields shift with the ice: on a lane a draw needs less. The weight you set is the weight you play. |
| **Sweep** | Hold while the stone runs. The bright solid line is the way your brushes made; the dark dashes and the ghost stone are the way and the end without them. When the stone rests a tag says how much farther and straighter it came. `B`: one brush or two. Sweepers tire: the bar on the panel shows the strength they have left. |
| **Plan** | The signs on the bank ("SHADE ENDS HERE IN END 7") and the dotted red line show where the shade will end. `M` looks down from above. |
| **Score** | The club board: POINTS run along the middle, and at the total it has reached each club hangs a paper tag, END 4, for the end that brought it. The score itself is written big under TOTAL, and the wooden hammer hangs beside the club that throws last. Whoever wants only the bare score chooses the short board in the options. |
| **First time?** | Four small signs lie on the ice once, at the moment they are true: "YOUR LANE STAYS FAST IN THE SHADE", "THE SUN TAKES YOUR LANE BACK", "IN THE LANE: FASTER, STRAIGHTER", "THE HAMMER: NOBODY CAN ANSWER THIS STONE". |
| **Other** | `F` faster; a click goes on while the rival gets ready, while an end is counted and in the quiet minute. `P` pause, `U` take back in practice, `Esc` back. |

The curling is the real sport's: eight stones a side, one side scores in an end, the side that scored throws first next, a blank end keeps the
hammer, and until the sixth stone no rival guard may be knocked out. A draw takes 13 to 14 seconds from hog line to hog line and curls late.

## Ways to play

- **Quick end**: the last four stones of one end, about two minutes.
- **A match** of 4, 6, 8 or 10 ends against one of eight skips, or against a friend at the same keyboard. Each skip has a way of its own: Bracken
  puts guards on the lanes, Pip only knows take-outs and never looks at the sun, Morag draws down the lanes *you* swept.
- **The Bonspiel**: twelve winter days on twelve lochs, each with other silhouettes and so another timetable of shade.
- **Last stone**: 36 problems with one stone left. The ice, the lanes and the shade are set.
- **Practice**: throw, look, take it back.

Matches are kept in the browser and can be carried on.

## The four pictures

They are four moments of one match on Long Wood against Bracken's badgers, run by the real game with a scripted player.

1. **End 6, the hammer stone**, 2:3 down. Swept from hog line to rings it comes round the guard to the button; the same throw without brushes
   stops 3.5 m short.
2. **End 6, the otters' sixth stone.** The skip's choice: a draw down our own lane lies one 91 times in 100, a hit on the frost lies two 62 times.
3. **End 7, a take-out.** The lane mirrors the wood while it lies in the shade; the end that lies in the sun breaks into grains.
4. **End 6 is counted.** The otters score two; for a third point their next stone lies 3 cm too far out. The card goes under the 4, the hammer goes to Bracken.

## Proofs

All of these run without drawing and print the same figures every time.

| | |
|---|---|
| `node tools/prove.mjs 400 8` | 400 matches of 8 ends, a skip against its own twin with the same hand. One looks at the shade, the other forgets the sun and plays every lane as it was swept. **The one that looks at the shade wins 238 of 400 (59.5%).** The hammer side scores in 64.5% of the ends, 17.8% are blank, 17.7% are stolen. 76% of all stones rode an older lane for five metres or more. |
| `node tools/compare-skips.mjs 12 6` | All eight skips meet each other, 336 matches; the table is below. |
| `node tools/solve-problems.mjs` | The game's own solver finds an answer to **36 of 36** last-stone problems. In 27 of them the answer works only because of an older lane. |
| `node tools/test-physics.mjs` | Eleven checks of stopping distances, late curl, sweeping, lanes, knocks and the edge of the shade. |
| `CHROME=<path> node tools/test-sounds.mjs` | Renders every sound off line: none is silent, none clips, a lane is far quieter than frost, a hard knock stands out. |
| `CHROME=<path> node tools/play-test.mjs match` | Plays a whole match with real mouse events and every kind of call; `pace` times a first end and says where the time goes, `menus` and `modes` open everything else (run `modes` alone), `rivals` meets every club and every loch once, `keeping` closes the page in the middle of a match and carries on, `anything` presses anything at any time in every mode. |
| `CHROME=<path> node tools/shoot.mjs` | Takes the four screenshots: `?shot=<name>&seed=<n>` runs the real game with a scripted player to one fixed step. |

What the eight skips really do on the ice, counted in those 336 matches (hits include peels):

| Skip | wins | guards | of them on a lane | draws | freezes and taps | hits | swept a stone | rode an old lane |
|---|---|---|---|---|---|---|---|---|
| Bracken, shuts the lanes | 29% | **31%** | **55%** | 53% | 4% | 11% | 5.7 m | 73% |
| Pip, knocks everything | 48% | 0% | 39% | 17% | 0% | **79%** | 6.9 m | 69% |
| Morag, steals your lanes | 43% | 8% | 14% | 67% | 13% | 12% | **0.7 m** | **76%** |
| Sorrel, draws all day | 45% | 4% | 30% | **74%** | 7% | 15% | 6.5 m | 76% |
| Fergus, freezes and taps | 48% | 3% | 29% | 18% | **73%** | 6% | 3.3 m | 66% |
| Hazel, reads the clock | 56% | 16% | 25% | 57% | 3% | 23% | 5.4 m | 69% |
| Tam, blanks until it hurts | 58% | 1% | 31% | 14% | 1% | 74% | 2.2 m | 58% |
| Isla, champion of the lochs | **74%** | 19% | 21% | 46% | 2% | 33% | 3.5 m | 69% |

## Where things are

`game/src/start-game.js` loads the seventeen rules first, one file each, in `game/src/rules/`. The rest is in folders by job: `ice/`, `stones/`,
`sun-and-shade/`, `match/`, `skips/`, `people/`, `bank/`, `board/`, `camera/`, `play/`, `problems/`, `bonspiel/`, `lochs/`, `audio/`, `input/`,
`saving/`, `screens/`, `shot-mode/`.

## Libraries and fonts

- [three.js](https://threejs.org) 0.185.0, MIT licence: `game/vendor/three.module.min.js` and `three.core.min.js`, unchanged.
- [Alfa Slab One](https://fontsource.org/fonts/alfa-slab-one) and [Barlow Condensed](https://fontsource.org/fonts/barlow-condensed), SIL Open Font
  License 1.1: latin subsets, with their licences in `game/vendor/fonts/`.

Everything else, all models, textures, sounds and music included, is made by the code in this repository.
