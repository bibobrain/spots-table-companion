# Pip & Paw · A Spots companion

**1.0.0-rc.22**

**[Open the app](https://bibobrain.github.io/spots-table-companion/)** · **[Offline ZIP](https://github.com/bibobrain/spots-table-companion/releases/download/v1.0.0-rc.22/PipAndPaw_1.0.0-rc22.zip)**

A free, unofficial tabletop companion for CMYK’s **Spots**. Build your dog cards, compare the next roll, and save the results you choose to record. English section and dog names, bilingual Action names, Chinese explanations, and original Dalmatian illustrations. No account or installation.

## At the table

1. **Build your dogs.** Open the single **+** beside **Dogs** for a compact palette that unfolds to the right when space permits. On narrower screens, it stays within the viewport. Choose 1–4 die faces, then confirm to create a dog. Repeated faces are separate spaces: choosing 4 twice creates two 4-point spaces. Closing the palette keeps your selection for the next opening, and the table stays in place. Keep up to six dog cards in the game, including scored cards.
2. **Match the table.** Tap a space on a dog to mark it filled or empty. Dashed empty spaces and solid placed dice show different states. These corrections do not record a roll. Use the six die faces below **Yard** to bury actual dice, one click per die. Tap a buried die to take that one back; an empty Yard is zero. The original backyard and seven short upper lights show the point sum: 1–2 green, 3–5 yellow, and 6–7 red, with a separate gradient for each filled light and gray for unfilled lights. Seven ones are safe; six ones and a two total eight and open a BUST confirmation. Cancel leaves the board unchanged; confirm clears the Yard and unscored placed dice. Manual Yard overflow does not borrow the current Roll probability. Set **Dice** and **Bones** using their illustrated quantity cards; the number and +/− controls remain visible beside each object.
3. **Choose a plan.** **Roll** calculates an ordinary roll. In **Action**, choose **Fixed / Adjust / Filter / Chain / Bones**, then a card. Adjust its parameters beside the short calculation note. Both panels use your board; changing an Action setting leaves the ordinary Roll plan unchanged. **Beg, Hunt, Dig and Bolt** automatically use the Bonus total from your current unscored dog cards.
4. **Record the result.** After rolling at the table, click the observed outcome in Roll or Action before changing the displayed board: 0, 1–4, or 5+ safe fills, or **BUST**. The app freezes that plan and its outcome probability. Confirm the actual spaces filled, add the faces of the dice newly buried, and record any bones spent. The preserved Yard dice are shown separately. A result must match both the faces and number of dice; an equal point sum alone is insufficient. Some Actions instead record a bone change or a point where a new dog card is needed. Completing a dog leaves it marked **待计分**; this applies both to manual corrections and recorded settlements.
5. **Score when ready.** Click **计分** (**Score**) to move all currently complete, unscored dogs into the scored gallery. Filling the last space does not score a dog, and later settlements do not score it either. Until you choose Score, a complete dog is still unscored and its placed dice can be cleared by BUST.
6. **Settle a bust.** Click **BUST**, then confirm. The result is recorded and the Yard and unscored dogs' placed dice are cleared. Your dog templates and scored cards remain ready for the next play.
7. **Correct a mistake.** Use **Undo** to reverse the latest change, settlement, or scoring action. Each Yard addition, removal, repair, clearing, or confirmed BUST is one undo step. Clearing an already empty Yard has no effect. Native Enter and Space operate the die buttons.
8. **See how these moves played out.** **本局** opens the factual basis for the recorded plans, one rarest eligible result with its percentage and rarity label, and short remarks matched to the recorded outcome. Expand an operation for its board changes and Action-specific quip. Recording every operation is optional; the journal only describes the entries present. **结束本局** closes the game, which you can continue later or replace with a new one.

## Dog-card Bonus

Bonus follows the **whole dog template**, not the number of spaces still empty:

| Spaces on the card | Bonus |
|---:|---:|
| 1 or 2 | 0 |
| 3 | 1 |
| 4 | 2 |

The current total **P** adds these values for all **unscored** cards. Filling some or all of a card does not consume its Bonus. A full dog waiting for manual Score still contributes; scoring removes that contribution, and Undo restores it with the board. Adding a dog does not itself award Bones.

| Action | How the current Bonus is used |
|---|---|
| **Beg** | Take `1 + P` Bones. |
| **Hunt** | Roll `2 + P` dice, then keep exactly two to place or bury. Six four-space templates can give P = 12, so this app supports a 14-die choice pool. |
| **Dig** | Allow up to P optional one-pip changes to actual Yard dice. Decreasing one removes that die; six cannot increase. Exceeding seven points immediately busts and stops the Action. |
| **Bolt** | Allow early stopping when the number of set-aside dice remaining is no more than P. Its existing sequential-roll behavior remains in place. |

These four Actions read the current total automatically. **Sprint** still uses the number of cards with an empty space, so a completely filled but unscored dog contributes to Bonus but not to Sprint's count. **Chew** still uses the current Bones total.

Loading an existing game derives its current Bonus from the restored board. Recorded operations retain their original frozen Action parameters, board snapshots and outcome probabilities; a later change to the current Bonus does not rewrite them.

The mapping above applies to this app's current 1–4-space templates and follows the observed base-game cards. The tabletop rule counts the pawprints printed on face-up dog cards. References: [CMYK product photographs](https://www.cmyk.games/products/spots), the [publisher-authored Spots rulebook](https://desktopgames.com.ua/games/8094/spots_rules_eng.pdf), a [physical-card photograph including the four-space DOOG](https://geekdad.com/wp-content/uploads/2022/11/Spots-dogcards.jpg), and the [BGA Action summary](https://en.boardgamearena.com/gamepanel?game=spots).

## 中文使用说明

点 Dogs 旁唯一的「+」，在向右展开的小组件里选 1–4 颗骰面，再确认生成狗牌；窄屏会贴着按钮调整位置。关掉后，已选骰面会留到下次打开，牌桌保持原位。同一点数可以重复选择，每一颗都对应一个独立空位，一局最多保留六张狗牌。十二种斑点狗姿态各有一句英文名字；普通狗牌、已计分栏和结算里都能认出同一只狗。

Yard 保留「顶部七个短灯块 → 原后院场景」，下面改为已埋骰子与 1–6 六个骰面。每点一次埋入一颗，同一点数可反复添加；点已经埋下的某颗骰子，只取出这一颗。空庭院就是 0，无需单独选择零。灯块按总点数亮起：1–2 为绿、3–5 为黄、6–7 为红，每格有自己的渐变，未填为灰。七个 1 合计 7 点仍安全；六个 1 加一个 2 合计 8 点，会先出现 BUST 确认，取消则保留原桌面。确认后的清空和记录可以一步撤销。场景与动作沿用原画面；Dice / Bones 继续用大图标、明确数字和加减按钮设置数量。

Roll Over 自动取回庭院全部实骰并按真实颗数重掷；Dogpile 只能从已记录的庭院骰或狗牌已填骰中选择来源；Dig 逐颗加减并计算已用次数，1 减到 0 就移除，6 不能变成 7。调整过程中本人庭院超过 7 点便立即 BUST，不再掷后面的两颗。所有调整在确认实际结果前都是行动方案，取消结算不会改动桌面。

旧存档若只有非零总点数，会保留总数与全部历史记录，显示「补录骰面」；补齐到原来的总点数才保存，不擅自猜成某一种组合。普通 Roll 仍可按已知总数计算，需要实骰的行动及安全结算在补录后继续。

狗牌的 Bonus 按整张牌的格数计算：1 或 2 格为 0，3 格为 1，4 格为 2。当前总数只累计未计分狗牌；空牌、部分填入、已填满但还在等待手动计分的狗都保留各自的 Bonus。明确计分后才移除，撤销计分会恢复。Beg、Hunt、Dig、Bolt 自动使用这个总数：Beg 领取 1＋Bonus 根骨头；Hunt 从 2＋Bonus 颗中保留两颗；Dig 最多调整相应次数；Bolt 用它判断何时允许提前停手。增加狗牌本身不自动发骨头，Dig 也不会擅自降低 Yard。已记录操作里的历史参数、概率和桌面快照继续冻结保留。

直接点狗身上的空位用于校正实体桌面，虚线空位与实心骰子区分未填和已填。实际掷完后，先点 Roll 或 Action 中对应的结果，再确认填入的位置、这次实际埋入的骰面和消耗的骨头。填满后会显示「待计分」，必须点「计分」才进入已计分栏；之后的其他结算也不会代为计分。确认 BUST 会记录本次结果，并清空后院与所有未计分狗牌上的骰子，包括已填满但尚未计分的狗；狗牌和已计分的狗会保留。误操作可撤销，计分也可撤销；每次添加、取出、补录或清空 Yard 骰子都对应一步撤销；已经为空时再清空不会多记一步。键盘可聚焦骰子按钮后按 Enter 或空格操作。

点「本局」看已记录方案的事前爆掉风险和实际桌面变化。一条记录也能看，旧记录或未算完的方案只讲已知的情况。评语按实际结果与行动显示：“大狗嚼嚼嚼”对应一次填入很多骰子，“闻闻也行”对应本次没有得到骨头。展开操作可看点面、Yard、骨头变化，以及适用的行动短评。最罕见的一次显示百分数和稀有程度，并在有适用短句时显示称号；不必记满六张牌或整局操作。点「结束本局」收好这一局，之后仍可继续。浏览器只保存当前这一局，开始新局会替换它。

## Meet the dogs

| Pose | English |
|---|---|
| Curious stand | Life’s too short to bark at everybody. |
| Patient sit | I shall regret this after lunch. |
| Lounging | I could watch you work all day. |
| Play bow | Shall we misbehave? |
| Leaping | I hadn’t planned the landing. |
| Looking back at its tail | We’ve met before, haven’t we? |
| Cautious raised paw | After you. I insist. |
| Sniffing | The evidence was delicious. |
| Asking with a paw | I believe you have my biscuit. |
| Stretching | Mornings are best postponed. |
| Sleeping | I shall sleep on it. |
| Strolling | I know a longer way home. |

The first line shortens a remark made by the dog in P. G. Wodehouse’s [The Mixer, part I](https://en.wikisource.org/wiki/The_Mixer_(I._He_Meets_a_Shy_Gentleman)). The lounging dog’s line adapts the narrator’s fondness for watching work in Jerome K. Jerome’s [Three Men in a Boat, chapter 15](https://en.wikisource.org/wiki/Three_Men_in_a_Boat_(1889)/Chapter_15). The patient sitter’s line is newly written, inspired by Algernon calmly eating muffins amid trouble in Oscar Wilde’s [The Importance of Being Earnest, act II](https://en.wikisource.org/wiki/The_Importance_of_Being_Earnest/Act_II). The remaining lines were written for these poses, using ordinary conversational turns and idioms.

## Screenshots

[Desktop](assets/preview-desktop.jpg) · [Mobile table](assets/mobile.jpg) · [Journal example from rc.19](assets/game-report.jpg)

## Probability scope

Each percentage describes an outcome under the board, Action parameters, placement choices, and reroll policy shown before settlement. The ordinary policy rerolls a batch after failing to safely fill a space; Track permits selected dice to be rerolled. The **5+** probability covers the whole category, even when you confirm a particular number of filled spaces.

The rare-moment title uses the **smallest positive probability among eligible recorded outcomes**, including busts. That percentage belongs to the selected event, even when other operations were not recorded. Event probabilities are not multiplied into a whole-game probability or a winning percentage. Records without an applicable probability, resource changes, and new-card checkpoints remain in the journal without determining its title; a game with no eligible result has no rarity title. Each recorded operation can be expanded to inspect its frozen result and board changes. A **5+** entry identifies the whole probability category alongside the actual count.

The style card reads the **pre-action BUST risk** of matched, complete recorded plans. Low risk is at most 20%; high risk is at least 50%. With multiple comparable plans, at least two thirds in one band is classified as steady or bold; otherwise plans in both bands are classified as mixed. The journal retains the factual basis for that classification and shows a short title that matches the available evidence. A single comparable plan is described as one move. Plans with unknown new-card branches, invalid distributions, or unmatched outcomes are left out of risk classification. The card states how many recorded plans it could compare. Resource-only records keep a factual resource-focused basis. A rare outcome or a bust does not by itself classify a player as aggressive, and spending bones is not treated as an intentional insurance budget.

An unknown next dog card needs its actual spaces. Yard stores the faces of its actual dice. Roll Over uses their count, Dogpile removes a selected existing die, and Dig replays the chosen one-pip adjustments. The settlement validator checks the exact newly buried multiset while preserving the displayed outcome category probability. Historical aggregate-only Yard snapshots remain unchanged.

## Online and offline

Open the live page, or unzip a release and open `index.html` in a browser. Keep the accompanying `assets` directory beside it. The offline runtime uses:

- `index.html`
- `assets/game-model.js`
- `assets/settlement-model.js`
- `assets/journal-strategy.js`
- `assets/journal-reactions.js`
- `assets/dalmatian-poses.webp`
- `assets/puppy-actions.webp`

The browser saves **one current game** locally with `localStorage`, including its board and records. It can restore that game when local storage is available. Starting a new game replaces the saved game; there is no saved archive of previous games or account sync.

The app runs without remote scripts or tracking. Rule links open external sites. Original illustration PNGs remain in the source repository and are excluded from the offline ZIP.

## Development

Run the package and syntax checks with:

```sh
python3 tests/test_release.py
```

`node tests/test_journal_strategy.cjs` checks recorded-plan classification; `node tests/test_journal_reactions.cjs` checks contextual reaction boundaries. `node tests/test_game_model.cjs` checks the current-game model; `node tests/test_settlement_model.cjs` checks settlement feasibility against the page's probability code. The browser scripts `tests/test_two_modules.py` and `tests/test_browser_probability.py` require Chrome and Python `websockets`. See [QA_REPORT.md](QA_REPORT.md) for version-specific verification records.

## Feedback

For a bug report, include the Action name, dog faces and filled spaces, Yard total, dice, bones, parameters, and the outcome you tried to record.

## License and attribution

Original code and custom artwork are MIT-licensed. The game title, trademarks, original rules, and official artwork remain with their owners. See [LICENSE](LICENSE) and [NOTICE](NOTICE.md).

[CMYK Spots](https://www.cmyk.games/products/spots) · [Rules](https://www.rulespal.com/spots/rulebook)
