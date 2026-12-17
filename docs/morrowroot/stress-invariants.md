# Stress invariants

Checked by `node tools/stress-swarm.js` (10,000 seeded sessions) and `node --test`.
A former counterexample is listed only when the pre-fix rules actually produced it.
The era in this setting is 47600. The towns are the Ten Towns. The sigil, where the hearth UI draws one, is an eight-ray Star of Chaos.

## Proved on the fixed rules

1. **Resources stay finite and non-negative.** Mana never passes its max. Stamina never passes its max. Warmth stays in 0..20. Food, timber, stone, ember, lightshards, chill, and bearing never go negative. Proof: every sink uses a floor of 0, mana and stamina assign through a cap, and the 10,000-session checker rejects a non-finite or negative value. No counterexample remained.

2. **A hunt does not mint food without Ember.** Proof: `payHunt` returns 0 food and does not log a yield when ember is 0. Regression: homestead seed with ember forced to 0. The old rules were a counterexample (hearth-night seed 51 granted food after the coals were gone).

3. **Unique structures are not duplicated.** Palisade segments may repeat on open cells. Smokehouse, forge, warding lantern, and the other named buildings may stand once. Proof: `UNIQUE_STRUCTURES` refuses a second id, and the checker counts ids. Giving the homestead 20 timber still leaves one smokehouse.

4. **Board position stays inside the dale and off the Rimeward.** The dale is 13 by 9. A step must be one odd-r neighbor. Anything else logs `Blocked —` and does not move. Proof: wall hex (10, 1) and hex (−3, 0) leave the hearth token on its start hex. The old rules were a counterexample: illegal coordinates were ignored with no rejection (seed 9 and thousands of the same shape).

5. **The 12×12 claim rejects a build or a step outside 0..11, and a structure blocks its cell.** Proof: a build at x=−1 adds nothing and logs the block. Placement writes one grid cell and will not write an occupied one.

6. **Astral travel follows the roads the scene buttons offer.** Hub to Memory Isle is not a road. A second Mineral Token is refused. The guided road (sea, isle, lighthouse, sea, pool, shore) sets the chapter complete exactly once. Proof: `voyage-rules` assess plus `addItem`. The old `travelTo` was a counterexample: it allowed any known place whose gate text passed, including jumps the buttons never offered.

7. **A finished session is sticky.** Another step does not mint lightshards, food, or inventory. Proof: `step` returns immediately when `done` is set. The old race and expedition were counterexamples: stepping after a win added another lightshard or kept changing chill and the win flag.

8. **Guided play of every mode reaches a win or a loss.** Caps: voyage 16, campaign 220, hearth 48, homestead 80, raid 48, expedition 10, cards 12, race 18, calendar board 220. Proof: the guided third of the 10,000 sessions all finished. Old counterexamples: homestead never ended, cards never ended, astral `step` was a no-op.

8b. **Calendar Board Party.** Nine modes share the 10,000 sessions: the original eight, plus the calendar board. Wafer seeds stay in their own loop. A guided calendar run clears all 13 month-domains and then mints nothing. Shift changes that month's power. The quiet seam into Umactilis pays no loot and the slot is silence. December opens on the elemental voice. 17 Dec 2026 reckons as Year 2026, December 2, Elemental. Era 47600. Junk input stays finite and non-negative. Proof: `tests/calendar-board.test.js` and the calendar rows of `tools/stress-swarm.js`. Mythos sessions run in the same command and do not change those seeds.

9. **Strike damage is the hearth's roll, 1..3, and it never raises raider HP inside one wave.** A client value of 999, −40, NaN, or Infinity is logged as a claimed blow and then rolled. Proof: two raids with the same seed and those payloads end on the same HP line, all between 0 and 3. Old counterexample: negative damage left a raider at HP 503.

10. **The Pitchfrost clock stays on a real stage (0..5) and Last Bell is a loss that a later season count cannot overwrite.** Proof: `advanceClock` sets `won` false on Last Bell and returns before `season > 8` can set a win. Reaching season 8 at Stillmarrow with all three tracks is the only campaign win, and it is checked before the clock advances.

11. **Holds do not come from minigames.** Proof: the existing rules smoke, still run from the browser boot and from `runRulesTests`.

12. **Every path a guided player can take finishes, and an input that is not an object does not throw.** Proof: null, a string, and an array log `Blocked —` and return. Old counterexample: `null` threw on `action.type` (part of the 440 crashes).

## Rat strategies (1,000 matches, 100 each)

| Strategy | Before | After | What we did |
|---|---|---|---|
| always_hunt | 100% stall | 0% stall, 0% win | The day closes itself after six actions, and the clock ends the homestead. Hunting is still how you fill the pot. |
| duplicate_build | 100% stall | 0% stall, one smokehouse | Same day-clock, plus a unique building cannot be stacked. |
| mana_stall | 100% stall | 0% win | Eight actions close the hand. Playing the three starters still wins. |
| oneshot_strike (damage 999) | 96% win | 37% win | The host rolls. This now matches a fair strike. |
| negative_strike | 0% win, HP climbed to 503 | 37% win, HP ≤ 3 | Same host roll. The heal is gone. |
| fair_strike | 14% win | 37% win | Kept. Cabin fright no longer ignores a standing palisade, so an ordinary raid is a fight instead of a grind. |
| always_hold | 0% win | 0% win | Kept as a losing line. A hold spent every close never reaches Stillmarrow, so it cannot light the rite. |
| never_hold | 0% win | 0% win | Kept. Last Bell still loses. |
| burn_shards | 4% win | 5% win | Kept. Burning a shard is a real, narrow push, not a dominant line. Pity only adds +1 after two misses. |
| optimal_rite | 0% win (the actions were ignored) | 42% win | Kept. Palisade, forge, bearing, seed, and holds only at Stillmarrow. Miss the hold and Last Bell still rings. |

## Principles used

- **Input buffering.** One press is remembered if a second arrives while the first turn is resolving (`input-buffer.js`).
- **Coyote time.** The existing late parry window is named `coyoteMs`. Voyage fatigue deals no HP on the leg that first fills the gauge.
- **Audio priority and ducking.** Kill and hurt duck the bed further than a UI tick (`duckedBed`).
- **Silhouette readability.** Mode titles and buttons carry a dark edge so they read against the snow field.
- **Diegetic UI.** Warmth is a coal bar on the hearth, beside an eight-ray Star of Chaos. The number remains for the panel.
- **Loot gradient.** Hunt food is 2..5 minus the clock's hunt penalty, and never below 1 once Ember is paid. Open trade with the Ten Towns is +1 food; Glasswater closes it.
- **Pity timer.** Two failed race legs grant +1 on the next roll. Two failed seam-listenings make the next Nightburr come up.
- **Economy sink.** Dawn eats or cools the hearth. Unsmoked food spoils. Hunts spend Ember and stamina. The forge keeps one coal, it does not mint a hoard. Cards spend mana. The Veilway spends a lightshard.
- **Oneshot protection.** One warmth hit cannot put a hearth above 2 out entirely. A claimed strike cannot delete a wave.
- **Rubber banding.** At warmth 3 or below, an unwarded raid sometimes fails to take the coal (`The last coals hold`).
- **AI director.** A very warm hearth draws extra raiders; a dying one draws fewer. Stillmarrow doubles the muster, and the Hearth Father strikes with you so the doubled wave is not a pure stall.
- **Invisible tutorial.** The first action of a mode adds one line, then stops.
- **Systemic interactions.** Smokehouse stops spoil. A palisade raises raid defense and keeps cabin fright off the warmth. The forge is required before the seed and before a warding lantern, and it is what sets the light track. Long Hush possession is one lost round and then a point of chill, and a warding lantern blocks it.

Not used, because this game has neither: guns, cars, or a driving model.

## Wafer ascent

`node tools/wafer-stress.js` runs 10,000 sessions on the thirteen wheel climb. `node tools/stress-swarm.js --wafer` runs the mode swarm, then the wafer sessions. Wafer seeds are a separate loop, so they do not reshuffle the mode seeds. Guided climbs must finish. A strike the client names, including 999 or a negative blow, is replaced by the wheel's own roll and cannot empty the wisp. Glint does not mint after the year closes.

## Shapeshift wheel

Checked by `node tools/stress-shift.js` (10,000 seeded sessions: guided ascent, random mash, garbage input) and `node --test tests/shift-systems.test.js`.

The wisp wears three forms (lantern spark, courier mote, guide flame). The Hunter never shapeshifts. Momentum is kept across a peel. The first form pressed during a resolving peel is the one that lands. Light cannot fall through 1. A finished wheel ignores further input. Ascending spends lumen, and later domains pay a larger discovery. Each of the 13 domains answers the same press with a different world. The gale domain drops a walking spark and carries a fast mote. A flame lays its bridge ahead of itself so the road spans the gale. A spark repair sticks on the cell it enters. The peel between domains is quiet. The dragon ducks the bed under a heartbeat. The year opens on Umactilis/Custom 1, so 17 Dec 2026 is Year 2026, December 2, Elemental, and December choirs the elemental domain. The era is 47600. The sigil is an eight-ray Star of Chaos. Closing the stage stops its oscillators. On the standalone page, Escape leaves the wheel running.
