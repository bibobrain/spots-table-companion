# Pip & Paw

### A little company at the table.

**[Open the app](https://bibobrain.github.io/spots-table-companion/)** · **[Download](https://github.com/bibobrain/spots-table-companion/releases/latest)** · **[中文说明](#中文使用说明)**

A free, unofficial companion for the tabletop game **Spots**. Match your dog cards and Yard, explore the odds of your next move, and keep a small journal of the results. No account or installation required.

The interface combines English headings and dog names, bilingual Action names, and Chinese instructions.

## At the table

1. **Build your pack.** Tap **+** beside Dogs and choose the faces printed on each card. Repeated faces are separate spaces. Keep up to six dogs, including scored cards.
2. **Match the board.** Mark filled spaces, add the actual dice in your Yard, and set the total stock in **Bone pool**. Set **Dice** and the **Bones** used for this action separately. These corrections do not record a roll.
3. **Explore a move.** Compare an ordinary **Roll** or one of **22 Actions**. The two calculators retain their own settings. Dog-card Bonus is read from the unscored cards.
4. **Record what happened.** After rolling your physical dice, select the outcome before changing the displayed board. Confirm the filled spaces and newly buried dice. **Safe results and BUST settle the selected Bones amount directly.** A pool of 5 with 2 used leaves 3; any Bones received are added to the pool. The action amount returns to zero after settlement.
5. **Score and look back.** A completed dog waits for **计分 / Score**. Open **本局** to see the recorded plans, resource changes, short remarks, and rarest eligible result. **Undo** restores the latest change, including its board and record.

The journal pairs short remarks with recorded choices: unscored progress at risk, Bones used or kept, extra rolls, and how you handle the Yard and dog-card spaces. The evidence sits beneath each remark. More specific wording appears only when the saved plan supports it, such as exactly one extra roll or clearing the Yard before rolling. The main card highlights one choice; up to four other details appear below, with the rest available to expand.

## 中文使用说明

**Pip & Paw 是《Spots / 狗运当头》的免费非官方桌边助手，需要配合实体游戏使用。**

- 在 **Dogs** 旁点「+」，按实体狗牌选择 1–4 个骰面；同一点数可以重复选。
- 点狗牌空位与庭院里的骰子，让页面与桌面一致。**Bone pool** 是总库存；**Dice** 旁的 **Bones** 是本次行动的用量，最多可选到库存数量。
- **Roll** 计算普通投骰，**Action** 提供 22 种行动的规则、参数和结果概率。
- 实际掷完后，先点对应结果，再确认填入与埋入的骰子。**安全结果和 BUST 都按本次用量直接扣除**，确认框只展示明细。池里 5 根、本次用 2 根，结算后剩 3 根；获得的骨头另加回池里。领取资源和掷骰前就爆掉时不扣重掷骨头。
- 结算后本次用量归零；取消保留原值。撤销会一起恢复牌面、庭院、骨头池、本次用量和记录。填满狗牌后仍是「待计分」，需要明确点「计分」。
- 「本局」会结合当时的牌面点评选择：带着进度冒险是「悬崖边遛狗」，花一部分骨头是「给下顿留一口」，恰好预选一次追加才会说「再遛一圈，就一圈」。短句下保留具体数量与风险；先看一条主点评，再看最多四条其他细节，其余可展开。结束本局后仍可继续，开始新局会替换当前存档。

## What the probabilities mean

Each percentage describes an outcome under the **displayed board and selected placement / reroll policy**. It is not a whole-game winning chance or a claim of optimal play. The **5+** category includes all qualifying counts above four.

The Bones beside Dice supply the selected reroll policy's budget and the amount to deduct when you record the action. The displayed **plan probability** describes that policy's outcome category; it is not the probability of spending exactly that many Bones. Settlement freezes both the selected amount and the plan probability. A record outside the policy's supported paths retains the plan probability as a reference and is excluded from rarity comparisons. An unknown next dog card needs its actual spaces before the calculation can continue.

The journal evaluates risk from the **pre-action BUST probability** and the board at that time. Its assessment of a pre-roll choice stays the same whether the roll succeeds or busts. Completed dogs remain unscored until you choose Score. For two adjacent ordinary-roll records, it can also observe a smaller, lower-risk plan after a BUST. Both dice-count fields must agree; it does not infer a motive or claim that fewer dice alone caused the lower risk. A filled dog is still unscored, and a preselected stopping point is still a plan.

## Online and offline

Open the app in a modern browser on a phone, tablet or computer. For offline use, download the ZIP, extract it, and open **index.html** with the **assets** folder beside it.

The browser saves **one current game locally** when local storage is available. There is no account sync or archive of earlier games. Different browsers and website addresses keep separate saves. The app has no remote runtime dependencies or analytics; the rule links open external websites.

Existing saves keep their Bones as pool stock. On their first load in this version, the new action amount starts at zero; historical records stay unchanged.

## Development

No build step is required. Serve this directory locally, or open `index.html`.

```sh
python3 tests/test_release.py
node tests/test_game_model.cjs
node tests/test_settlement_model.cjs
node tests/test_bust_plan.cjs
node tests/test_journal_strategy.cjs
node tests/test_strategy_details.cjs
node tests/test_commentary_choices.cjs
node tests/test_journal_reactions.cjs
```

[Report an issue](https://github.com/bibobrain/spots-table-companion/issues/new/choose) with the Action, dog-card faces and filled spaces, Yard dice, Bone pool, action Bones, and the result you tried to record.

## Credits

Pip & Paw is an independent fan project, unaffiliated with CMYK. Original code and interface artwork are licensed under [MIT](LICENSE); third-party language material retains its own license and attribution. See [NOTICE](NOTICE.md) and the [phrase sources](assets/copy-provenance.json).

[Spots by CMYK](https://www.cmyk.games/products/spots) · [Rulebook](https://www.rulespal.com/spots/rulebook)
