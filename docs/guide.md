# Player guide

**[Play](https://bibobrain.github.io/spots-table-companion/)** · **[中文入门](README.zh-CN.md)** · **[Project](../README.md)**

Use Pip & Paw beside the physical game. Match the displayed dogs, Yard and Bone pool to your table, choose an action, and record its result after rolling your dice.

## Probabilities and frequencies

The percentage on a result card describes that outcome under the **displayed board and selected placement / reroll policy**. It is not a whole-game winning chance or a claim of optimal play.

Three different counts appear in the player:

| Display | What it describes |
| --- | --- |
| A result percentage, with approximately once in N | The modeled chance of that outcome under the displayed conditions. |
| ×N on a settled result | How many matching outcomes of that Action have been recorded in the current game. Their starting boards may differ. |
| x/y beside a strategy reading | Matching observed choices out of the recorded opportunities eligible for that particular condition. |

Hover, focus or tap a strategy count to see its condition and opportunity scope. Each reading has its own denominator. The journal can show up to three supported readings from different dimensions, with further matches available in the same panel.

The **5+** result combines all qualifying counts above four. The recorded event still keeps the actual number filled. Exact zero-probability outcomes are omitted; tiny positive outcomes remain available. Deterministic placements do not receive an invented random probability.

### Rarity

The five ordinary bands use these strict boundaries:

| Label in the player | Outcome probability |
| --- | --- |
| 极罕见 | 0 < p < 1% |
| 罕见 | 1% ≤ p < 10% |
| 稀有 | 10% ≤ p < 20% |
| 少见 | 20% ≤ p < 50% |
| 常见 | 50% ≤ p ≤ 100% |

Rarity appears through the card's material and a short label. BUST keeps its own visual treatment across the bands. The preview uses only these five ordinary bands.

The unique **23H59M60S** Achievement appears only after a verified result with **0 < p < 0.1%** actually occurs. Exactly 0.1% does not qualify. Zero, missing or unsupported probabilities do not qualify either.

### Bones and the selected plan

**Bone pool** is your total stock. **Bones** beside Dice is the amount selected for the action. An ordinary completed action deducts that selection; Bones received are added to the pool.

At a scoring checkpoint within a sequence, record the batch actually completed and the Bones already spent. The remaining selection stays available for the continuation. Changing it for the next stage does not alter the earlier budget, spending or probability.

The displayed plan probability describes an outcome category under the selected policy. It does not describe the chance of spending exactly a particular number of Bones. A result outside that policy's supported paths is excluded from rarity comparisons. A stage that stops to score has its own probability; later stages require the actual replacement cards before calculation can continue.

## Scoring and sequence actions

A full dog stays unscored while another unscored dog still has empty spaces. The last placement that fills **every unscored dog** scores the group immediately and shows 「全部狗狗已记分」. This also applies to manual placement and Trot's moved die.

When an action continues after scoring, enter one actual replacement dog for each dog just scored, stopping at six total cards. Scoring the sixth dog finishes the sequence immediately.

| Action or step | What happens next |
| --- | --- |
| Walk, Run, Chase, Roll Over, Bolt | Continue at the remaining batch after scoring and replacement cards. Earlier segments stay recorded. |
| Roll Over after a scoring checkpoint | Keep the newly established Yard; do not reroll that same Yard a second time. |
| Retrieve fixed placement | Spend no Bones for the fixed die. If it scores the group, enter required replacement dogs before the two-die continuation. |
| Retrieve completing the sixth dog | Finish at the fixed placement. There is no replacement dog or two-die continuation. |
| Howl preparation | Enter the new dog, unless six cards are already present, then complete the required throw. |
| Trot preparation | Record the actual die and destination, or choose not to move a die, then complete the required throw. |

A sequence split by scoring still counts as **one logical action choice**. Each observed segment keeps its own outcome and stage probability. Retrieve's fixed placement and later throw likewise belong to one choice; a purely fixed placement is not counted as a throw.

After required replacement cards are entered, an optional sequence can stop at its actual completed batch. Bolt's remaining dice must still fit the current paw bonus. Stopping does not add a throw or a new probability. Undo returns to the unfinished sequence.

Browsing another Action does not cancel required preparation or a continuation. When recording the next step, the player returns to the pending action. This prevents repeating Howl's draw, Trot's move or Retrieve's fixed placement.

After six dogs are scored, resource actions and preparations also stop. Undo, Redo and finishing the game remain available.

## Reading the journal

The current-game journal combines overall readings, the rarest result, **Achievement** and **Action** in one panel. An arrow opens the relevant step there.

An Achievement describes its unlock condition. Its supporting Action holds the event's quantities, state changes and saved parameters. Earlier Action details use the board and source positions recorded at that time; changing today's controls does not change an old record.

Choice readings use the starting board and the risk before the action. Success or BUST does not retroactively change the choice. Where a condition depends on a specific die, batch or source, the record needs that detail. Unknown details remain absent.

Whole-game conditions need a continuous record from the start through the relevant ending. Use 「从开局开始记录」 when starting at the actual beginning. Joining partway through, missing steps or manually correcting the board can break the evidence for those conditions. The rest of the journal remains available.

Some captions have a small source-note bubble. Hover, keyboard focus or tap opens it; Escape or a tap outside closes it. These notes restore the original scene or identify a source. Phrases that stand on their own do not need a note.

## Saving and resuming

When local storage is available, the browser saves **one current game**. Starting a new game replaces that save. There is no account sync or archive of earlier games. Different browsers, website addresses and offline copies keep separate saves; moving between them does not transfer the current game.

When every dog on a nonempty table is scored, 「结算整局」 ends the current record and opens the journal. You can later resume it. An unfinished Howl or Trot preparation remains part of the saved state and is not performed twice when resumed.

Undo and Redo cover changes made in the current page session, including the board, Bones, settings and records. Reloading keeps the current saved game but does not preserve that session's undo stack. A new change after Undo clears the previous redo branch.

Loading an older save preserves its board and original records, including completed but unscored dogs. It does not create retrospective scoring, missing die identities or proof of a complete game. New automatic scoring happens when a new last placement fills the unscored group.

## Local use and feedback

Download and extract a release, then open `index.html` with its `assets` folder beside it. The static player needs no build step. Rule and source links open external websites.

For a calculation or settlement issue, include the Action, dog faces and filled spaces, Yard dice, Bone pool, selected Bones, and the result you entered. For a sequence action, include the batch and whether scoring or replacement cards occurred. [Open an issue](https://github.com/bibobrain/spots-table-companion/issues/new/choose).
