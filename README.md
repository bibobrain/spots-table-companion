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

The journal matches short choice captions to specific recorded situations, such as risking a completed dog or setting optional extra rolls to zero. Resource amounts, placement changes and other ordinary observations stay in the details; a game can show details without a choice headline. The main card highlights one qualifying choice, with its evidence below. Up to four other details appear initially, with the rest available to expand.

## 中文使用说明

**Pip & Paw 是《Spots / 狗运当头》的免费非官方桌边助手，需要配合实体游戏使用。**

- 在 **Dogs** 旁点「+」，按实体狗牌选择 1–4 个骰面；同一点数可以重复选。
- 点狗牌空位与庭院里的骰子，让页面与桌面一致。**Bone pool** 是总库存；**Dice** 旁的 **Bones** 是本次行动的用量，最多可选到库存数量。
- **Roll** 计算普通投骰，**Action** 提供 22 种行动的规则、参数和结果概率。
- 实际掷完后，先点对应结果，再确认填入与埋入的骰子。**安全结果和 BUST 都按本次用量直接扣除**，确认框只展示明细。池里 5 根、本次用 2 根，结算后剩 3 根；获得的骨头另加回池里。领取资源和掷骰前就爆掉时不扣重掷骨头。
- 结算后本次用量归零；取消保留原值。撤销会一起恢复牌面、庭院、骨头池、本次用量和记录。填满狗牌后仍是「待计分」，需要明确点「计分」。
- 「本局」先显示一条与记录相符的主点评，下面保留具体数量与风险；默认显示最多四条其他细节，其余可展开。结束本局后仍可继续，开始新局会替换当前存档。

部分点评及其对应的选择：

| 点评 | 对应的选择 |
| --- | --- |
| 熟鸭子试飞 | 已有填满、未计分的狗牌，仍选择可能爆掉的投掷。 |
| 合同签了，加班没签 | Walk、Run、Chase 或 Roll Over 预选只做基础投掷，不追加。 |
| 拿奖杯换入场券 | Dogpile 所选旧骰的可能来源全部是未计分满牌；取回 1 颗旧骰，与 2 颗新骰同掷，方案仍有爆掉风险。 |
| 天意，请按订单来 | Fetch 预先指定优先点数，而且这个点数在未计分牌上确有空位；是否掷中另记结果。 |

没有合适短句时可以只显示事实详情。掷骰前就已超出庭院上限的方案，会直接说明投掷为何无法继续。

## What the probabilities mean

Each percentage describes an outcome under the **displayed board and selected placement / reroll policy**. It is not a whole-game winning chance or a claim of optimal play. The **5+** category includes all qualifying counts above four.

The Bones beside Dice supply the selected reroll policy's budget and the amount to deduct when you record the action. The displayed **plan probability** describes that policy's outcome category; it is not the probability of spending exactly that many Bones. Settlement freezes both the selected amount and the plan probability. A record outside the policy's supported paths retains the plan probability as a reference and is excluded from rarity comparisons. An unknown next dog card needs its actual spaces before the calculation can continue.

The journal evaluates choices using the starting board and the **pre-action BUST probability**, so the same choice keeps the same assessment after success or BUST. A full dog remains unscored until you choose Score; a preselected stopping point is still a plan. Recorded quantities and adjacent-roll comparisons appear as facts, without inferring intent or rating a move as optimal.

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
node tests/test_tessera_strategy.cjs
node tests/test_journal_reactions.cjs
```

[Report an issue](https://github.com/bibobrain/spots-table-companion/issues/new/choose) with the Action, dog-card faces and filled spaces, Yard dice, Bone pool, action Bones, and the result you tried to record.

## Credits

Pip & Paw is an independent fan project, unaffiliated with CMYK. Original code and interface artwork are licensed under [MIT](LICENSE); third-party language material retains its own license and attribution. See [NOTICE](NOTICE.md), the [phrase sources](assets/copy-provenance.json), and the [strategy caption notes](docs/PipAndPaw-Tessera-Notes.html).

[Spots by CMYK](https://www.cmyk.games/products/spots) · [Rulebook](https://www.rulespal.com/spots/rulebook)
