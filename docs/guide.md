# Player guide

**[Play](https://bibobrain.github.io/spots-table-companion/)** · **[中文入门](README.zh-CN.md)** · **[Project](../README.md)**

Use Pip & Paw beside the physical game. Match the displayed dogs, Yard and Bone pool to your table, choose an action, and record its result after rolling your dice.

## The board and operation panel

The large number to the left of the Yard is its total. Tap a buried die to take it out, or a face below the Yard to add one. Each dog card has a separate dice area beside its drawing. **Bone pool** holds the stock.

**Roll & Action** is the shared operation panel. **Roll** shows the ordinary Dice count and Bones Use. Selecting an Action shows its own required settings and results; its fixed or derived dice count comes from that Action. Beg, Chew, Gobble and Stay show their Bone result without roll controls. The short Action summary stays visible, and **规则** opens the complete steps.

Phones use one short, wide dog card per row, with the illustration on the left and dice on the right. Tablets show two cards per row. The board and operation panel sit beside each other when there is enough width. Full rules, preparation and the journal open where they are used.

## Probabilities and frequencies

The percentage on a result card describes that outcome under the **displayed board and selected placement / reroll policy**. It is not a whole-game winning chance or a claim of optimal play.

Three different counts appear in the player:

| Display | What it describes |
| --- | --- |
| A result percentage, with approximately once in N | The modeled chance of that outcome under the displayed conditions. |
| ×N on a settled result | How many matching outcomes of that Action have been recorded in the current game. Their starting boards may differ. |
| x/y beside a strategy reading | Matching observed choices out of the recorded opportunities eligible for that particular condition. |

Open **判定依据** beside a strategy count to see its condition and opportunity scope. Each reading has its own denominator. The journal can show up to three supported readings from different dimensions, with further matches available in the same panel.

The numerator counts matches for that exact caption, even when its condition is narrower than the general strategy. Inside **判定依据**, **命中记录** links to every matching Action by its journal step number and Action name. For a continuous reading, these are the steps where its condition became true; the earlier steps that led to it remain in the timeline. The separate **最近一次** link opens the most recent match. A higher fraction across two different opportunity sets does not rank which strategy is better.

The **5+** result combines all qualifying counts above four. The recorded event still keeps the actual number filled. Exact zero-probability fill and reward cards are omitted; tiny positive outcomes remain available. Scavenge provides a separate **记录其他填格结果** entry for voluntary discards that produce a fill count absent from its probability cards. A manual BUST can also record what happened outside the modeled safe paths. Results outside the selected policy receive no comparable outcome probability or rarity award. Deterministic placements do not receive an invented random probability.

The **投掷前** disclosure includes applicable captions for verified plans with exactly 0% or 100% BUST risk. A tiny positive risk still counts as a risk.

### How strategy readings are counted

| Reading | Which decisions count |
| --- | --- |
| Risk | Complete, verifiable pre-action plans. Low risk means BUST probability ≤20%; high risk means ≥50%. Plans strictly between these limits belong to neither band. An unresolved replacement-card branch does not count as a known full-plan risk. |
| Bone use | Decisions with starting stock above zero and a verifiable selected budget. Keeping, partly using or committing all stock describes that selection. Actual Bones spent are recorded separately, including an early end with unused Bones. |
| Continue or stop | The initial plan for Walk, Run, Chase, or Roll Over with Yard dice. “Continue” means an extra batch was selected; it does not claim every planned batch was eventually rolled. Bolt uses its own paw-limited stopping condition. |
| Named Action choices | The relevant Action's verifiable opportunities. Explicit Fetch targets and Guard calls exclude automatic selections. Retrieve's fixed placement and continuation count as one choice. |

Continuous readings also require adjacent, verifiable actions on a continuing board. Repeatedly selecting just one extra batch requires at least three adjacent actions of the same type; the matching actions in that run each count once. The separate reading for repeatedly holding Bones starts counting at the third consecutive qualifying choice. A correction, omitted step or unverifiable continuation can break these runs.

The repeated progress-loss reading counts BUSTs that actually lost unscored placements within the current run between scores. An earlier scoring round does not prevent a later run from qualifying, and losses from opposite sides of a score are not combined. The current BUST must also lose progress. Once earned, the Achievement remains in the journal; a later empty-board BUST adds no new occurrence and does not replace its supporting Action.

Risk-response captions compare the recorded BUST risks before adjacent actions. Fewer dice alone do not establish lower risk: if both plans still have a 100% BUST chance, the later plan is equally risky. Calculations that differ only by numerical rounding are treated as equal for this comparison.

Undo removes the reverted event from the evidence used by current readings; Redo restores it. The saved wording stays the same, while matches and counts follow the actual remaining history.

### Rarity

The five ordinary bands use these strict boundaries:

| Label in the player | Outcome probability |
| --- | --- |
| 极罕见 | 0 < p < 1% |
| 罕见 | 1% ≤ p < 10% |
| 稀有 | 10% ≤ p < 20% |
| 少见 | 20% ≤ p < 50% |
| 常见 | 50% ≤ p ≤ 100% |

Safe-result cards use **pale gold for 稀有**, **amethyst for the rarer 罕见**, and **diamond for 极罕见**. Pale gold has a quiet, static surface. Amethyst adds a broad, soft reflection over 28 seconds and a fine edge glint over 22 seconds; its corner facets stay fixed. Reduced-motion settings keep both reflections still. The diamond material and its motion retain their existing treatment.

The short rarity label and probability remain visible alongside the material. BUST keeps its red treatment across the bands. The yellow and purple Action category colors continue to identify their existing Action groups. The preview uses only these five ordinary rarity bands.

The unique **23H59M60S** Achievement appears only after a verified result with **0 < p < 0.1%** actually occurs. Exactly 0.1% does not qualify. Zero, missing or unsupported probabilities do not qualify either.

### Bones and the selected plan

**Bone pool** is your total stock. **Bones Use** in the operation panel is the amount selected for the action. An ordinary completed action deducts that selection; Bones received are added to the pool.

The settlement footer names the next missing detail: a source die, completed batch, actual Bones, filled spaces or buried faces. Once those details match the selected outcome, it shows what will be recorded. Cancelling leaves the table and selected budget unchanged.

At a scoring checkpoint within a sequence, record the batch actually completed and the Bones spent **in this segment**. The input names the relevant batch or batch range. If the first segment spent 1 Bone and the second segment spent another 1, enter 1 for the second segment. The remaining selection stays available for the continuation. Changing it for the next stage does not alter the earlier budget, spending or probability.

When a recorded result both spends and earns Bones, its receipt and journal details list **用骨** (spent), **奖励** (rewarded) and **库存** (pool balance) separately. For example, starting with 3, spending 1 and earning 2 ends at 4; the receipt shows all three facts.

The displayed plan probability describes an outcome category under the selected policy. It does not describe the chance of spending exactly a particular number of Bones. A result outside that policy's supported paths is excluded from rarity comparisons. A stage that stops to score has its own probability; later stages require the actual replacement cards before calculation can continue.

## Adjusting the Yard with Dig

Select a Yard die, then use the shared **− / ＋** controls. Reducing a 1 removes that die. **回退一步** reverses the last Dig adjustment; **重置调整** returns to the Yard at the start of this Dig preview. These adjustments are applied to the table when the Action is settled.

## Choosing which Scavenge dice to keep

Use the Yard total **before** the four-die throw as the discard threshold. You may discard any of the dice below that number; keep all the others. Place the retained dice in matching empty spaces or bury them in the Yard.

The app's placement policy fills matching spaces before burying the remaining retained dice. If your voluntary discards produce a fill count absent from the probability cards, open **记录其他填格结果** and select the actual count. Confirm the filled spaces and buried dice using that placement policy. Retention choices outside the probability policy remain in the journal without a result probability or rarity award.

For example, with Yard 6 and a dog needing only 2 and 3, a throw of four 1s permits discarding three and burying the retained 1. Record zero filled spaces and Yard 6 → 7.

## Scoring and sequence actions

A full dog stays unscored while another unscored dog still has empty spaces. The last placement that fills **every unscored dog** scores the group immediately and shows 「全部狗狗已记分」. This also applies to manual placement and Trot's moved die.

When an action continues after scoring, enter one actual replacement dog for each dog just scored, stopping at six total cards. Scoring the sixth dog finishes the sequence immediately.

| Action or step | What happens next |
| --- | --- |
| Walk, Run, Chase, Roll Over, Bolt | Continue at the remaining batch after scoring and replacement cards. Earlier segments stay recorded. |
| Roll Over with an empty Yard | Choose the optional single die to make a throw. Choosing no extra die creates no result and spends no Bones. |
| Roll Over after a scoring checkpoint | Keep the newly established Yard; do not reroll that same Yard a second time. |
| Retrieve fixed placement | Include the fixed die's actual space in the settlement selection; a missing placement names the required face. Spend no Bones for this die. If it scores the group, enter required replacement dogs before the two-die continuation. |
| Retrieve completing the sixth dog | Finish at the fixed placement. There is no replacement dog or two-die continuation. |
| Howl preparation | Enter the new dog, unless six cards are already present, then complete the required throw. |
| Trot preparation | Record the actual die and destination, or choose not to move a die, then complete the required throw. |

A sequence split by scoring still counts as **one logical action choice**. Each observed segment keeps its own outcome and stage probability. Retrieve's fixed placement and later throw likewise belong to one choice; a purely fixed placement is not counted as a throw.

After required replacement cards are entered, an optional sequence can stop at its actual completed batch. Bolt's remaining dice must still fit the current paw bonus. Stopping does not add a throw or a new probability. Undo returns to the unfinished sequence.

The current receipt names any replacement dogs still required and the next batch's dice when known. If that continuation allows stopping, the hint says so. **继续** closes the receipt and returns to the current table; it does not record another throw.

The operation panel keeps a pending **继续** entry visible in ordinary Roll and category browsing. Browsing another Action does not cancel required preparation or a continuation. When recording the next step, the player returns to the pending action. This prevents repeating Howl's draw, Trot's move or Retrieve's fixed placement.

Bolt can need a later stopping point after replacement dogs change the paw bonus. A compatible adjustment to its remaining plan is kept when browsing another Action and returning. A preview that changes the original set or another sequence's fixed plan returns to the actual checkpoint instead. The earlier batches and their spending stay recorded as they occurred.

After six dogs are scored, resource actions and preparations also stop. Undo, Redo and finishing the game remain available.

## Reading the journal

The current-game journal combines **Strategy**, **Rarest**, **Achievement** and **Action** in one panel. Strategy describes supported choices across the game; Rarest identifies its lowest-probability qualified result.

A record link opens the relevant step with its number and Action name visible below the fixed header. **Back** returns to the exact evidence link or card you came from, retaining opened details and the earlier reading position.

When every record in a game has event-order information, the journal follows that order even if the device clock moves backward. If the game includes older records without this information, the whole journal keeps its existing time-based order.

An Achievement describes its unlock condition. Its supporting Action holds the event's quantities, state changes and saved parameters. Earlier Action details use the board and source positions recorded at that time; changing today's controls does not change an old record.

Action details show the verified BUST risk before the roll, including 0%. A continuation labels this as the risk before its own segment. When a sequence uses fewer Bones than selected, the details place that segment's planned and actual use together. These facts stay separate from the probability of the result that occurred.

New Guard records also keep the actual number chosen by automatic mode. Their details show that saved call; older records without it continue to say automatic, rather than reconstructing a number from today's board.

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
