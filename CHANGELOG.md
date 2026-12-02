# Release notes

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
