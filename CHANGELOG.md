# Release notes

## [1.0.15] — 2026-12-06

- Restored more space for the dog illustrations, headings and rewards. Phones use short, wide dog cards; tablets show two cards per row, with a separate dice area on every card.
- Gave the Yard, Bone pool and Action details more breathing room. Action cards again lead with their illustrations above the name and summary.
- Kept the prominent Yard total, shared Roll & Action controls, pending-action continuation and Dig adjustments from the compact layout.

[1.0.15]: https://github.com/bibobrain/spots-table-companion/releases/tag/v1.0.15

## [1.0.14] — 2026-12-06

- Rebuilt the board for compact phone and tablet use: a large Yard total beside the soil, shallower burial space, square dog cards with a separate dice area, and a compact Bone pool.
- Combined ordinary Roll and the 22 Actions into one operation panel. The selected mode shows its own settings and results, with complete rules available in place.
- Kept pending-action continuation available from Roll and category browsing, while preserving the action's remaining batches and selected plan.
- Made Dogpile's source dice use the full control width. Dig now selects one Yard die and adjusts it with shared controls; resetting or undoing adjustments keeps keyboard focus on an available control.

[1.0.14]: https://github.com/bibobrain/spots-table-companion/releases/tag/v1.0.14

## [1.0.13] — 2026-12-06

This public update from 1.0.11 includes the changes prepared in 1.0.12.

- Reassigned safe-result materials: pale gold for 稀有 (10% ≤ p < 20%), amethyst for the rarer 罕见 (1% ≤ p < 10%). The diamond tier and the yellow/purple Action categories retain their existing roles.
- Gave amethyst a soft 28-second surface reflection and a fine 22-second edge glint, with fixed corner facets. Reduced-motion settings keep the reflections still.
- Let legal Scavenge retention choices settle with matching spaces filled first, including fill counts reached through 「记录其他填格结果」. Records keep their actual placements and Bone balance; results outside the displayed probability policy receive no result probability or rarity award.
- Made Retrieve name the fixed die's face when its placement is missing from the settlement.
- Corrected pre-roll captions for exactly safe and certain-BUST plans affected by floating-point residue. Tiny positive risks still count as risks.
- Improved the contrast of Action details and small BUST rarity labels.

[1.0.13]: https://github.com/bibobrain/spots-table-companion/releases/tag/v1.0.13

## 1.0.12 — 2026-12-05 · Development checkpoint

- Allowed legal Scavenge retention choices to settle independently of the calculation policy. Added a separate entry for actual fill counts absent from the probability cards; results outside the policy keep their real placements and inventory without a probability or rarity award.
- Made Retrieve settlement name the fixed die's face, including the correction shown when its placement is missing.
- Restored applicable pre-roll captions for certain-safe and certain-BUST plans affected by floating-point residue. Tiny positive risks remain positive.
- Deepened Action-detail text and small BUST rarity labels for clearer reading. Preserved the shallow, slow gold surface and edge effects.

## [1.0.11] — 2026-12-05

- Kept an adjusted, compatible Bolt continuation when browsing another Action and returning to the unfinished batch.
- Corrected two strategy boundaries: a later empty-board BUST no longer repeats a progress-loss Achievement, and numerically equal risks no longer count as a risk reduction.
- Kept journals with complete event-order information in actual action order when the device clock moves backward, with matching strategy evidence numbers. Games containing legacy entries retain their existing ordering.
- Made supporting-record jumps clear the fixed journal header and added Back to return to the original reading position.
- Added compact Strategy and Rarest card headings with matching line icons. Preserved the shallow, slow gold surface and edge effects.

[1.0.11]: https://github.com/bibobrain/spots-table-companion/releases/tag/v1.0.11

## [1.0.10] — 2026-12-05

- Added every matching Action to each strategy's evidence disclosure. The links follow that exact caption's supporting records, including earlier matches, and keep the journal's visible step numbers.
- Fixed repeated progress-loss readings after an earlier scoring round. Losses now belong to the current run between scores; manual corrections and missing steps still break continuous evidence.
- Separated Bones spent, Bones rewarded and the pool balance when a result both spends and earns Bones.
- Clarified that a sequence settlement asks for Bones spent in the current segment, and added a receipt hint for required replacement dogs and the next batch.
- Kept a Dogpile settlement's selected placements when its already-selected source is clicked again.
- Gave long captions the full card width on narrow screens, strengthened small-text contrast, and clarified selected controls with a fine inset line. Retained the slow 28-second gold surface reflection and 22-second edge glint.

[1.0.10]: https://github.com/bibobrain/spots-table-companion/releases/tag/v1.0.10

## [1.0.9] — 2026-12-05

- Made strategy conditions and counting scopes discoverable through explicit evidence disclosures, with a labeled link to the latest supporting Action. Smaller screens give each reading and its controls their own rows.
- Added next-step feedback beside settlement confirmation and a current-selection summary for Trot and Howl preparation.
- Saved the actual number selected by automatic Guard so new Action records can show the original call.
- Fixed empty-Yard Roll Over without an extra die producing a fictitious result or spending Bones.
- Corrected floating-point boundary comparisons for risk-based captions, without changing their wording or the modeled probabilities.
- Retained the slow, soft gold reflection from 1.0.8.

[1.0.9]: https://github.com/bibobrain/spots-table-companion/releases/tag/v1.0.9

## [1.0.8] — 2026-12-05

- Restored a soft moving sheen to gold cards. Broad pearl and champagne reflections drift in a slow 28-second cycle, with a fine edge glint and no sharp highlight across the text.
- Small probability cards use a lighter reflection. Hover keeps the same texture, and reduced-motion settings keep both the surface and edge still.

[1.0.8]: https://github.com/bibobrain/spots-table-companion/releases/tag/v1.0.8

## [1.0.7] — 2026-12-05

- Replaced the gold card's diagonal highlight with a soft champagne surface and a slowly changing, hairline reflection around its edge. Outcome cards and journal readings share the same treatment; reduced motion keeps the reflection still.
- Added the verified pre-roll BUST risk to Action details. Continuation records identify the risk for their own stage, and a verified zero risk is shown as 0%.
- When a verified sequence stops before using its full Bones budget, Action details now show the planned and actual use together.
- Corrected Retrieve's plan description when its fixed die completes the sixth dog: it no longer lists a later roll.
- Fixed a missing `23H59M60S` achievement when a verified result below 0.1% completes the sixth dog before the Action uses its full Bones budget. Unused Bones stay in the pool.
- Updated the journal screenshot to show the current presentation.

[1.0.7]: https://github.com/bibobrain/spots-table-companion/releases/tag/v1.0.7

## [1.0.5] — 2026-12-05

Pip & Paw 1.0 brings the current tabletop player and journal together in a public static release.

### Table and actions

- Ordinary Roll plus 22 Actions, with saved starting conditions and actual settlement details.
- Automatic group scoring when every unscored dog is full.
- Continued sequence actions across scoring and replacement cards, retaining the remaining batches and Bones.
- Undo and Redo for board, Bones, settings and records within the current page session.

### Journal

- 145 author-approved captions, matched to observed choices, results and sequences.
- One panel for overall readings, the rarest result, Achievement and Action.
- Condition-specific frequencies and source notes in compact white bubbles.

### Presentation and release

- Refined rarity materials, borders and sheen, with equal-sized possible outcome cards including 0 and 5+.
- A public README, real player screenshots, Chinese instructions and a detailed player guide.
- Historical source attribution and license notices retained with the runtime.

[1.0.5]: https://github.com/bibobrain/spots-table-companion/releases/tag/v1.0.5

## 1.0.4

- Added six project-written choice captions: “熟鸭子试飞”, “装死谋生”, “合同签了，加班没签”, “拿奖杯换入场券”, “每次只破例一次” and “天意，请按订单来”. Retained “悬崖边遛狗”.
- Restricted “拿奖杯换入场券” to a positive-risk Dogpile plan whose possible old-die sources are all completed, unscored dogs. The evidence names the one old die and two new dice; scored cards are not reopened.
- Restricted “每次只破例一次” to at least three distinct records of the same Action, with every recorded choice of that Action in the game planning exactly one extra roll. It describes repeated settings, not a broken promise or a player's state of mind.
- Removed “到家门口，又拐回去”, “最后这口，先夹走” and “上回呛着，这回小口” from choice headlines. Other ordinary observations remain as plain details; a journal can show details without a choice headline. Pre-roll overflow still receives a direct explanation.
- Kept choice wording tied to the starting board and saved settings, independent of whether the current roll succeeds or busts. Added separate source notes for the new captions and the focused `tests/test_tessera_strategy.cjs` suite.

## 1.0.3

- Rewrote choice captions with concrete, conversational scenes, including “给下顿留一口” and “再遛一圈，就一圈”; retained “悬崖边遛狗”.
- Narrower captions distinguish one planned extra roll, a Yard cleared before rolling, a fixed die filling its dog’s last gap, and taking back a high, largest Yard die. Mixed evidence falls back to the general caption.
- Added an observed sequence: after a recorded ordinary-roll BUST, the next adjacent ordinary plan uses fewer dice and has lower pre-action BUST risk. Missing, mismatched or intervening records do not qualify. The current outcome does not change this observation.
- Removed repeated explanations and generic mixed-risk headlines. Near-full and empty-board facts stay in the details; they no longer displace a more useful main caption.
- Added per-caption provenance and conditions following a 10,000-expression source collection and individual review of 2,000 candidates. Source expressions, editorial adaptations, and unchanged project signatures are distinguished.

## 1.0.2

- Strategy reviews now explain specific choices in their board context, including unscored progress, Bones used and kept, extra rolls, Action settings, Yard handling and placements.
- The main review highlights a concrete choice with an explanation and evidence, replacing the generic mixed-risk label.
- Choice analysis follows the recorded plan and starting board, so a lucky or unlucky outcome does not change the assessment of the same choice.
- Repeated observations about the same records are combined in the display; additional evidence remains available to expand.
- Removed awkward section labels and the redundant journal footnote. Existing dog names, contextual remarks and direct Bones settlement remain in place.

## 1.0.1

- Added a separate Bone pool for total stock. The Bones beside Dice now set the amount used for the current action.
- Safe results and BUST deduct that frozen amount directly, with a read-only balance summary in the confirmation dialog.
- Bones received enter the pool. Resource actions use the full stock, and a BUST before rolling spends no reroll Bones.
- The action amount resets after settlement. Cancel preserves it; Undo restores it with the pool, board and record.
- Existing saves retain their stock and historical records, with the new action amount initialized to zero.
- Journal entries distinguish pool balances, action spending and the frozen plan probability.

## 1.0.0

- Richer contextual remarks across results and Actions, selected from the complete 10,000-entry phrase collection.
- More detailed journal observations for actual Bones balances, spending, Yard clearance, concentrated placements and multiple completed dogs.
- Existing dog names, familiar remarks and the compact journal layout retained.
- Fixed BUST confirmation: settle the selected plan's Bones cost without changing the probability. Cancel and Undo keep their existing behavior.
- A simpler repository, concise usage instructions and a complete offline package.

Earlier development releases remain available in the [release archive](https://github.com/bibobrain/spots-table-companion/releases).
