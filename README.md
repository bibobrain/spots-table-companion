# Pip & Paw · A Spots companion

**1.0.0-rc.26**

**[Open the app](https://bibobrain.github.io/spots-table-companion/)** · **[Offline ZIP](https://github.com/bibobrain/spots-table-companion/releases/download/v1.0.0-rc.26/PipAndPaw_1.0.0-rc26.zip)**

A free, unofficial tabletop companion for CMYK’s **Spots**. Build your dog cards, compare the next roll, and save the results you choose to record. English section and dog names, bilingual Action names, Chinese explanations, and original Dalmatian illustrations. No account or installation.

## Latest refinements — rc.26

A game can contain careful moves, exposed high-risk moves and empty-board high-risk moves. All three recorded situations now remain available in the journal: the compact view shows one risk-context item, and the existing expansion reveals the others. Removing the supporting record removes only that observation.

Qualified Dogpile moves can now use **狐朋狗友**, the user-selected companion quip that was previously confined to the general fallback. The underlying protected wording and current layout are retained. As with other pool changes, a past event can receive a different variant after an upgrade; within this version its wording remains stable when reopened or reordered.

Two small-reward expressions enter with precise conditions: **Every little helps** requires 1–4 received Bones and a verified positive balance change; **Here you are** accompanies a deterministic Bone gain only when the recorded balance increases. Missing balance data, a break-even reward or a net loss cannot trigger these new gain-specific lines. **Food for thought** and **Get the band back together** were removed from contexts that did not support their meanings. Repeated actual Bone receipts now say **又开饭了**, which does not imply a net profit.

The remaining 679 automatic candidates in the priority 1,000 were individually screened: 34 retained language candidates, 75 conditional candidates and 570 rejected. Two of the retained candidates enter this release. The 10,000-entry review pool distinguishes 59 currently adopted external expressions, 264 earlier screened candidates, 32 newly retained candidates, 75 conditional candidates, 570 rejected entries and 9,000 pending entries. These counts describe phrase records and editorial decisions, not independent websites or blanket user approval. The separate 105-situation review file carries the individual reasons and review controls.

## At the table

1. **Build your dogs.** Open the single **+** beside **Dogs** for a compact palette that unfolds to the right when space permits. On narrower screens, it stays within the viewport. Choose 1–4 die faces, then confirm to create a dog. Repeated faces are separate spaces: choosing 4 twice creates two 4-point spaces. Closing the palette keeps your selection for the next opening, and the table stays in place. Keep up to six dog cards in the game, including scored cards.
2. **Match the table.** Tap a dog space to mark it filled or empty; these corrections do not record a roll. Dice share cream-and-ivory bodies, dark recessed pips, fine outlines and soft shadows; placed dice retain their depth. Use the six 1–6 faces below **Yard** to add actual dice to the garden ground. Tap a placed die to take that one back. An empty Yard is zero and leaves the ground clear. The seven upper lights follow the point sum: 1–2 green, 3–5 yellow, 6–7 red, with individual gradients and gray unfilled lights. Seven ones are safe; a sum above seven opens a BUST confirmation. Cancel keeps the board; confirm clears Yard and unscored placed dice. Manual overflow has no borrowed Roll probability. Set **Dice** and **Bones** with their illustrated quantity cards and +/− controls.
3. **Choose a plan.** **Roll** calculates an ordinary roll. In **Action**, choose **Fixed / Adjust / Filter / Chain / Bones**, then a card. Each Action uses a short rule or the ordered steps it needs, with required, optional and conditional stages marked where applicable. Set its parameters below the rule. Small return icons lead back to the card list, categories or table; your board and parameter choices are retained. Both panels use your board; changing an Action setting leaves the ordinary Roll plan unchanged. **Beg, Hunt, Dig and Bolt** automatically use the pawprint total from your current unscored dog cards.
4. **Record the result.** After rolling at the table, click the observed outcome in Roll or Action before changing the displayed board: 0, 1–4, or 5+ safe fills, or **BUST**. The app freezes that plan and its outcome probability. For a safe result, confirm the actual spaces filled, add the faces of the dice newly buried, and record the bones spent. The preserved Yard dice are shown separately. A result must match both the faces and number of dice; an equal point sum alone is insufficient. BUST uses the fixed spending amount described below. Some Actions instead record a bone change or a point where a new dog card is needed. Completing a dog leaves it marked **待计分**; this applies both to manual corrections and recorded settlements.
5. **Score when ready.** Click **计分** (**Score**) to move all currently complete, unscored dogs into the scored gallery. Filling the last space does not score a dog, and later settlements do not score it either. Until you choose Score, a complete dog is still unscored and its placed dice can be cleared by BUST.
6. **Settle a bust.** Selecting **BUST** freezes both its displayed probability and the Bones spending required by that plan. The spending control is read-only for this confirmation; changing the cost while retaining the same probability would describe a different plan. The amount can be zero: a pre-roll or adjustment-only BUST does not consume reroll Bones, and Track follows its selected reachable policy. Confirm records the result and clears Yard and unscored placed dice while retaining dog templates and scored cards. Cancel leaves the board unchanged; Undo restores the board, Bones and records together. Safe-result spending remains editable.
7. **Correct a mistake.** Use **Undo** to reverse the latest change, settlement, or scoring action. Each Yard addition, removal, repair, clearing, or confirmed BUST is one undo step. Clearing an already empty Yard has no effect. Native Enter and Space operate the die buttons.
8. **See how these moves played out.** **本局** shows the recorded-plan basis, eligible strategy details, one rarest eligible result with its percentage and rarity label, and short remarks matched to the outcome. Up to four strategy details are visible initially; expand the section to see the remaining eligible details. Expand an operation for its board changes and Action-specific quip. Recording every operation is optional; the journal only describes the entries present. **结束本局** closes the game, which you can continue later or replace with a new one.

## Dog-card Bonus

Bonus follows the **whole dog template**, not the number of spaces still empty. Each card shows its Bonus as actual pawprints: one for 1, two for 2, and no badge for 0. The Action total also shows one pawprint per point, up to twelve in this app.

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

点 Dogs 旁唯一的「+」，在向右展开的小组件里选 1–4 颗骰面，再确认生成狗牌；窄屏会贴着按钮调整位置。关掉后，已选骰面会留到下次打开，牌桌保持原位。同一点数可以重复选择，每一颗都对应一个独立空位，一局最多保留六张狗牌。十二种斑点狗姿态各有四种英文名字，共48种。名字随这张狗牌固定下来，计分、撤销和重新打开页面都不会换名；普通狗牌、已计分栏和结算里保持一致。

Yard 保留顶部七个短灯块和原后院场景，埋下的骰子直接落在庭院延伸的地面上，空庭院不留空槽。全站骰子采用同一套奶油象牙色骰身与深色点洞；描边更细、阴影更柔和，庭院和狗牌上的实骰仍有清楚的点数与厚度。点击下方 1–6 骰面，每次埋入一颗；点地上已有的某颗骰子，只取出这一颗。桌面宽屏轻微错落排开，窄屏分成四颗加三颗，便于逐颗点击。空庭院就是 0。灯块按总点数亮起：1–2 为绿、3–5 为黄、6–7 为红，每格有自己的渐变，未填为灰。七个 1 合计 7 点仍安全；六个 1 加一个 2 合计 8 点，会先出现 BUST 确认，取消或按 Escape 保留原桌面，确认后的清空和记录可以一步撤销。Dice / Bones 继续用大图标、明确数字和加减按钮设置数量。

Roll Over 自动取回庭院全部实骰并按真实颗数重掷；Dogpile 只能从已记录的庭院骰或狗牌已填骰中选择来源；Dig 逐颗加减并计算已用次数，1 减到 0 就移除，6 不能变成 7。调整过程中本人庭院超过 7 点便立即 BUST，不再掷后面的两颗。所有调整在确认实际结果前都是行动方案，取消结算不会改动桌面。

旧存档若只有非零总点数，会保留总数与全部历史记录，显示「补录骰面」；补齐到原来的总点数才保存，不擅自猜成某一种组合。普通 Roll 仍可按已知总数计算，需要实骰的行动及安全结算在补录后继续。

狗牌的 Bonus 按整张牌的格数计算：1 或 2 格为 0，3 格为 1，4 格为 2。0 不显示徽标或数字，1 和 2 直接显示一枚、两枚爪印；Action 的合计也按实际数量画出爪印，最多十二枚。当前总数只累计未计分狗牌；空牌、部分填入、已填满但还在等待手动计分的狗都保留各自的 Bonus。明确计分后才移除，撤销计分会恢复。Beg、Hunt、Dig、Bolt 自动使用这个总数：Beg 领取 1＋Bonus 根骨头；Hunt 从 2＋Bonus 颗中保留两颗；Dig 最多调整相应次数；Bolt 用它判断何时允许提前停手。增加狗牌本身不自动发骨头，Dig 也不会擅自降低 Yard。已记录操作里的历史参数、概率和桌面快照继续冻结保留。

Action 按五组查看：简单行动用一段说明，多阶段行动按顺序列出，并标明哪些必须做、哪些可选、哪些按条件发生。返回图标分别带你回到卡列表、行动分类或桌面，牌桌和参数会保留。

直接点狗身上的空位用于校正实体桌面，虚线空位与实心骰子区分未填和已填。实际掷完后，先点 Roll 或 Action 中对应的结果，再确认填入的位置和这次实际埋入的骰面。安全结果仍可调整实际花骨；BUST 会把所选方案的概率和对应花骨数一起冻结，确认时不能另拖一个花骨数却沿用原概率。固定花骨不等于必定花光：投掷前或 Dig 调整就发生的 BUST 不消耗重掷骨头，Track 按该方案实际可达的重掷策略确定；手动给 Yard 加骰造成的溢出也保留 Bones，不借用普通 Roll 的概率。取消不改桌面，确认才记录并清空 Yard 与所有未计分狗牌上的骰子，撤销会一并恢复骰面、骨头和记录。填满后仍显示「待计分」，必须点「计分」才进入已计分栏；之后的结算不会代为计分。每次添加、取出、补录或清空 Yard 骰子对应一步撤销，已空时再清空没有额外一步。键盘可聚焦骰子按钮后按 Enter 或空格操作。

点「本局」看已记录方案的事前爆掉风险和实际桌面变化。一条记录也能看，旧记录或未算完的方案只讲已知的情况。新增十二类策略细分，只显示记录足以支持的项目；默认最多四条，展开后可看其余项目与各自依据。它们分别描述花骨、领取骨头、庭院变化、分配骰子、填满狗牌、追加投掷方案等事实，不改写原有风险总评，也不把填满当成已计分。评语按实际结果与行动选用，当前56条外部来源短句用于54个情境、70处词池分配；本轮新增2条并退选2条不合情境的旧句；原有22个用户指定词池保持不变。展开操作可看点面、Yard、骨头变化及行动短评。最罕见的一次仍单独显示百分数和稀有程度；不必记满六张牌或整局操作。点「结束本局」收好这一局，之后仍可继续。浏览器只保存当前这一局，开始新局会替换它。

## Meet the dogs

Each of the twelve poses has four English names, for 48 in all. A card keeps its assigned name when scored, undone or reloaded. The first column preserves the original twelve names; the other 36 were newly written for these poses. All 48 names are unchanged from rc.24.

| Original name and pose | Additional name 1 | Additional name 2 | Additional name 3 |
|---|---|---|---|
| **Curious stand**<br>Life’s too short to bark at everybody. | A Nose for Trouble | That gate was open a moment ago. | Not every squirrel deserves a reply. |
| **Patient sit**<br>I shall regret this after lunch. | Of Good Breeding | The sofa came with the house. | One has standards. Mostly edible. |
| **Lounging**<br>I could watch you work all day. | In a Supervisory Capacity | Do carry on. Mind the tail. | The rug won’t look after itself. |
| **Play bow**<br>Shall we misbehave? | Trouble, by Arrangement | The lawn won’t mind. | A little mud never lowered the tone. |
| **Leaping**<br>I hadn’t planned the landing. | A Slight Error of Altitude | The ground can wait. | Rather more air than intended. |
| **Looking back at its tail**<br>We’ve met before, haven’t we? | A Familiar Suspect | Still following, are we? | That tail has its own opinions. |
| **Cautious raised paw**<br>After you. I insist. | A Paw Held in Reserve | You’ve tested the puddle, I take it? | Better a dry paw than a good story. |
| **Sniffing**<br>The evidence was delicious. | The Crumb Inspector | This calls for a second sniff. | No crumb is beneath notice. |
| **Asking with a paw**<br>I believe you have my biscuit. | A Modest Claim on Your Sandwich | That hand looks underemployed. | Perhaps we could discuss the crusts. |
| **Stretching**<br>Mornings are best postponed. | Not Quite Open for Business | A little less morning, if you please. | Nothing pressing but the paws. |
| **Sleeping**<br>I shall sleep on it. | Let Sleeping Dogs Deliberate | Kindly lower the afternoon. | Wake me when it’s someone else’s turn. |
| **Strolling**<br>I know a longer way home. | A Detour of Some Importance | There’s a lamppost we haven’t met. | The shortest way home rarely smells best. |

The literary source notes below refer to the original names in the first column.

The first line shortens a remark made by the dog in P. G. Wodehouse’s [The Mixer, part I](https://en.wikisource.org/wiki/The_Mixer_(I._He_Meets_a_Shy_Gentleman)). The lounging dog’s line adapts the narrator’s fondness for watching work in Jerome K. Jerome’s [Three Men in a Boat, chapter 15](https://en.wikisource.org/wiki/Three_Men_in_a_Boat_(1889)/Chapter_15). The patient sitter’s line is newly written, inspired by Algernon calmly eating muffins amid trouble in Oscar Wilde’s [The Importance of Being Earnest, act II](https://en.wikisource.org/wiki/The_Importance_of_Being_Earnest/Act_II). The remaining lines were written for these poses, using ordinary conversational turns and idioms.

## Journal details and wording

The journal supports twelve kinds of supplemental observation. Each appears only when the recorded plans or before/after boards provide the required evidence. It selects up to four details from distinct groups for the initial view; the expanded view includes the other eligible details. These observations supplement the existing risk summary and rarest-result card.

| Observation | Title or variants |
|---|---|
| Plan risk alongside already placed, unscored dice | 家底带出门 · 护食 · 轻装上阵 |
| Bones gained | Nom nom nom · 又开饭了 |
| Bones spent | Foot the bill |
| Yard points reduced | 腾个地儿 |
| A safe settlement ending at exactly seven Yard points | On the nose |
| New placements spread across dog cards | 分头行动 |
| Dog cards newly filled, still awaiting explicit Score | 满满当当 |
| A selected plan containing additional throws | 再遛一会儿 |
| A Walk plan stopping after its first two dice | 到此为止 |
| A recorded plan using dog-card Bonus | Give paw |
| Dogpile reusing an existing die | Hello again |
| Variety among the recorded Actions | 花样不少 |

Plan-based details describe what was selected; they do not invent which later stages actually occurred. A missing or invalid record does not supply that evidence. The fifteen titles comprise six existing expressions and nine titles written for this project, identified separately in the [source ledger](assets/copy-provenance.json).

The current reaction inventory uses **56 distinct external expressions across 54 contexts and 70 pool placements**. This release adds two expressions and retires two mismatched expressions. The 22 protected user-selected pools retain their exact wording, and the existing 48 dog names are unchanged. Per-entry sources, revisions, meanings and strategy-title provenance appear in the ledger; license boundaries are described in [NOTICE.md](NOTICE.md). Inclusion in the larger research collection is not adoption into the app.

## Screenshots

[Desktop, retained rc.24 capture](assets/preview-desktop.jpg) · [Mobile Action, retained rc.24 320 px frame](assets/mobile.jpg) · [Journal example, retained rc.19 capture](assets/game-report.jpg)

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

The offline package also includes `assets/copy-provenance.json` as a static source ledger. It is not an additional runtime dependency.

The browser saves **one current game** locally with `localStorage`, including its board and records. It can restore that game when local storage is available. Starting a new game replaces the saved game; there is no saved archive of previous games or account sync.

The app runs without remote scripts or tracking. Rule links open external sites. Original illustration PNGs remain in the source repository and are excluded from the offline ZIP.

## Development

Run the package and syntax checks with:

```sh
python3 tests/test_release.py
```

`node tests/test_journal_strategy.cjs` checks recorded-plan classification; `node tests/test_journal_reactions.cjs` checks contextual reaction boundaries. `node tests/test_game_model.cjs` checks the current-game model; `node tests/test_settlement_model.cjs` checks settlement feasibility against the page's probability code. `node tests/test_bust_plan.cjs` checks fixed BUST plans and their resource outcomes; `node tests/test_strategy_details.cjs` checks the twelve detail types and their evidence boundaries. The browser scripts `tests/test_two_modules.py` and `tests/test_browser_probability.py` require Chrome and Python `websockets`. See [QA_REPORT.md](QA_REPORT.md) for version-specific verification records.

## Feedback

For a bug report, include the Action name, dog faces and filled spaces, Yard total, dice, bones, parameters, and the outcome you tried to record.

## License and attribution

Original code and custom artwork are MIT-licensed. Third-party language data retains its own attribution and license terms, including Wiktionary material under CC BY-SA 4.0 / GFDL; the project MIT license does not cover that material. The game title, trademarks, original rules, and official artwork remain with their owners. See [LICENSE](LICENSE), [NOTICE](NOTICE.md), and the [per-entry source ledger](assets/copy-provenance.json).

[CMYK Spots](https://www.cmyk.games/products/spots) · [Rules](https://www.rulespal.com/spots/rulebook)
