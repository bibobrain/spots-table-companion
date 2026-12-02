# Validation — 1.0.0-rc.26 (2026-12-02)

## Scope and evidence

This revision preserves distinct risk observations in the expanded journal, restores the approved Dogpile companion quip to its qualified old-dice branch, and limits resource-gain comments to actual inventory gains. The baseline is rc.25, commit 7038380f56b46cb7a9654c2bfba53f247fddcd03.

The original page, visual layout, game model, settlement model, artwork, 48 dog names and protected user-selected pools are retained. Fixed BUST spending remains bound to the selected plan. This revision changes the two journal modules, their source ledger, two relevant test files and four release documents.

The following interactions were executed in Chrome against the final runtime files on an isolated loopback origin. They are current-executor observations using synthetic test games. The public site's saved game was not changed.

## Actual BUST interactions

| Case | Observed result |
|---|---|
| Initial ordinary Roll | Two dice, two Bones, Yard six and two placed unscored dice; displayed BUST probability 91.9%. |
| Open confirmation | The dialog retained 91.9% and fixed spending at two Bones, leaving zero; it contained no Bones spending adjustment. |
| Cancel | Two Bones, the original board and zero records remained. |
| Confirm | Bones became zero, Yard and unscored placements cleared, and exactly one record was added. |
| Open journal | The BUST record retained the original 91.9% probability. |
| Undo | Both Bones, Yard six, both placed dice, zero records and the original plan were restored. |

The special pre-roll Retrieve, Dig and Track branches remain covered by the existing BUST tests and the rc.25 observations retained below; those interactions were not replayed in this round.

## Strategy and narrow-layout interactions

A nine-record fixture initially showed four details: **家底带出门**, **腾个地儿**, **Give paw**, and **Foot the bill**. Expanding revealed eight additional items, including all three distinct risk observations: **家底带出门**, **护食**, and **轻装上阵**. Their bases respectively reported four exposed dice at risk >=50%, four exposed dice at risk <=20%, and zero exposed dice at risk >=50%.

The other expanded items were **分头行动**, **满满当当**, **On the nose**, **到此为止**, **又开饭了**, and **花样不少**. The repeated-receipt text stated two receipts totaling six Bones; it did not claim net inventory profit. The fixture displayed twelve eligible items across ten groups. The complete implementation supports twelve groups and fifteen trigger texts.

The first low-risk fixture contained only three exposed dice, so it correctly did not meet the four-dice threshold. The isolated seed was corrected to four, and the final interface then displayed all three risk situations without a production-code change.

| Nominal Chrome width | Document scroll width | Dialog client / scroll width | Observed horizontal overflow |
|---|---:|---:|---|
| 390 px | 375 px | 344 / 344 px | None |
| 320 px | 305 px | 273 / 273 px | None |

These are desktop Chrome viewport and DOM observations. Screenshot capture timed out twice; no new image is distributed or claimed as visually reviewed for rc.26. The existing desktop/mobile images remain rc.24 examples and the journal image remains an rc.19 example. No page-origin console error was observed; unrelated extension connection messages were excluded.

## Executed source checks

All six logic suites passed on the complete host candidate:

| Suite | Passed checks |
|---|---:|
| game model | 29 |
| settlement model | 35 |
| journal strategy | 17 |
| journal reactions | 27 |
| fixed BUST plan | 32 |
| strategy details | 27 |
| **Logic total** | **167** |

The Python release suite separately passed all **8** checks. Final preparation runs the same seven commands against both final source and the extracted offline ZIP and binds their actual results to the frozen candidate. This report does not predeclare publication.

## Language review and adoption

The review pool retains **10,000 unique phrases**, evenly split between English and Chinese. This round screened the remaining **679** priority candidates: **34 retained, 75 conditional and 570 rejected**. Two of the retained entries were adopted. Combined with the preceding 321 reviewed entries, the complete priority pool of 1,000 has now been screened; the other 9,000 are still pending.

Current states partition the 10,000 entries into **59 adopted, 32 retained but not adopted, 75 conditional, 570 rejected, 264 previously screened and 9,000 pending**. The integrated comments use 56 sourced short phrases in 70 pool placements. The strategy details use six sourced titles and nine project-authored titles; three sourced titles overlap the comments, giving 59 unique adopted source IDs overall.

The ledger records sources, selected wording, meaning constraints and withdrawals. Every little helps is restricted to a 1–4 Bone reward with a positive inventory change; Here you are likewise requires an actual gain. Repeated receipts use 又开饭了. The removed phrases and their review reasons remain traceable in the separate review package.

## Release boundary

The reviewed runtime retains seven files. The source ledger remains static attribution data. The release scope is exactly nine modified existing files, no added repository paths, and an offline package with 29 members. Preparation protects every unowned baseline file, then freezes final source, browser evidence, source ledger, complete staged diff and ZIP. Publication and canonical adoption require their own readback receipts.

## Prior validation history

# Validation — 1.0.0-rc.25 (2026-12-02)

## Scope and evidence

This revision fixes the relationship between a BUST plan, its displayed probability and its Bones spending; adds twelve evidence-based strategy detail types; and expands contextual reaction pools with a separate source ledger. The baseline is [rc.24, commit 2025ea5](https://github.com/bibobrain/spots-table-companion/commit/2025ea570054e2abab350e61c3fc95e9021cae63).

The settlement model and journal modules intentionally change. `assets/game-model.js`, both inline probability regions, original artwork and pose metadata remain protected against changes. All 48 existing dog names and the 22 protected user-selected reaction pools are retained. The new details supplement the existing risk classification and rarest-result card; filling a dog still requires a separate Score action.

The observations below were made in Chrome against the rc.25 candidate using isolated fixtures. The public site's saved current game was not changed. These are executed checks, browser observations and delegated editorial selections; they are not independent human acceptance or a claim that the user individually approved every new phrase.

## Actual BUST interactions

| Case | Observed result |
|---|---|
| Ordinary Roll, 91.9% BUST with two Bones | Cancel preserved the original board and two Bones. Confirm fixed spending at two, left zero Bones, cleared Yard and all unscored placed dice, and added exactly one record retaining the same 91.9% probability. |
| Undo after that confirmation | Yard, dog placements, Bones and the record list all returned to their previous state. Reopening a safe-result settlement restored an enabled spending slider. |
| Retrieve before the roll | The 100% BUST branch retained all three Bones; no reroll spending was invented. |
| Track with no reachable reroll | The 100% BUST case fixed spending at zero and retained two Bones. |
| Track with a reachable reroll policy | The 77.2% BUST case fixed spending at two and reduced Bones from two to zero. |
| Manual Yard overflow | Adding one point to a seven-point Yard and confirming BUST retained all three Bones. This manual event did not borrow an ordinary Roll probability. |
| Dig adjustment overflow | Starting from actual Yard dice 3 and 4, the UI's +1 control raised the total to eight. The resulting 100% BUST retained three Bones, before the later roll could occur. |

These cases establish the listed candidate interactions. They do not claim that every possible whole-game history was exercised in the browser.

## Strategy details and screenshot

A seven-record fixture produced ten eligible detail items. The initial view showed four—**家底带出门**, **腾个地儿**, **Give paw**, and **Foot the bill**. Expanding the section revealed six more: **分头行动**, **满满当当**, **On the nose**, **到此为止**, **积少成多**, and **花样不少**. The separate rarest-result card showed **概率刺客** at **0.077%**.

The implementation supports twelve detail types with fifteen titles; this browser fixture demonstrated ten eligible types, not all twelve. Details keep their recorded-plan or before/after-board basis. Planned extra throws are not counted as proof that every later stage occurred, and newly completed cards are not counted as manually scored cards.

The Chrome interactions above were completed, and a screenshot showing all ten expanded details was displayed in the ongoing review session. After an interrupted export and a runtime reset, the new image bytes were not preserved for the repository; subsequent browser access was unavailable. No new screenshot is distributed for rc.25. `assets/game-report.jpg` remains the [rc.19 journal example](assets/game-report.jpg), while `assets/preview-desktop.jpg` and `assets/mobile.jpg` remain the rc.24 captures. These retained images are historical illustrations, not screenshots of the new rc.25 details. The interaction and frame-width observations above remain bounded observations from the review session.

## Responsive observations

| Nominal Chrome frame width | Document client width | Document scroll width | Result |
|---|---:|---:|---|
| 390 px | 375 px | 375 px | No horizontal page overflow |
| 320 px | 305 px | 305 px | No horizontal page overflow |

These were actual desktop Chrome frames, not physical phones. Their scrollbar-adjusted content widths are reported separately from the nominal frame widths. The observations do not establish physical-device or performance testing.

## Source checks

The six logic suites completed successfully, totaling **163 checks**:

| Suite | Passed checks |
|---|---:|
| `node tests/test_game_model.cjs` | 29 |
| `node tests/test_settlement_model.cjs` | 35 |
| `node tests/test_journal_strategy.cjs` | 17 |
| `node tests/test_journal_reactions.cjs` | 25 |
| `node tests/test_bust_plan.cjs` | 32 |
| `node tests/test_strategy_details.cjs` | 25 |
| **Logic total** | **163** |

The Python release suite has **8 separate checks**; those are not included in the 163 logic checks. Final release preparation repeats the six logic suites and the release checks against the final source and extracted ZIP, and binds the results to the frozen files. This report does not predeclare that later packaging run or the publication outcome.

## Language collection, screening and adoption

The source inventory contains **62,668 unique phrases**. A new review pool contains **10,000 items**, split into **5,000 English and 5,000 Chinese**. Of the **1,000 priority candidates**, **321 received line-by-line language screening** and **679 were only automatically ranked**. Collection, ranking, screening and adoption are separate stages; the full inventory, full review pool and full priority pool are not claimed to have been individually read or approved.

The integrated reaction additions comprise **56 distinct phrases**, covering **55 contexts** and **70 pool placements**. The twelve strategy detail types use **15 titles: 7 existing expressions and 8 project-authored titles**. Three sourced titles overlap the reaction additions—**Foot the bill**, **Give paw**, and **轻装上阵**—so the adopted external material totals **60 unique source IDs**, with the eight original titles counted separately. The source ledger includes revision and meaning records for **44 English entries**.

The [source ledger](assets/copy-provenance.json) records per-entry sources, revision identities, meanings and strategy-title origins. Wiktionary-derived material retains attribution to Wiktionary contributors and its CC BY-SA 4.0 / GFDL terms. Chinese adoption is restricted to traditional headwords and complete traditional 歇后语; modern dictionary definitions and examples are not copied. [NOTICE.md](NOTICE.md) separates those language-data terms from the original code and artwork's MIT license.

## Release boundary

The source ledger is static package and repository data, not an eighth runtime dependency. The seven-file runtime remains in use. Preparation must include both new test files and the ledger, preserve the true 35-file baseline, and distinguish newly added files from modified files instead of inventing baseline preimages.

The final workflow binds actual browser evidence, protected bytes, all owned files, the complete staged diff and the ZIP to one candidate. Publication, online readback and canonical adoption are recorded by their own receipts. No public-site deployment result or independent human acceptance is asserted here.

## Previous release evidence

The rc.24 report and all earlier history below are retained in full. Their checks and captures describe those earlier versions and do not certify rc.25.

---

# Validation — 1.0.0-rc.24 (2026-12-01)

## Scope and review

This revision shows Bonus as actual pawprints, adds compact return controls, expands the twelve dog poses to 48 English identities, refines the shared ivory dice, and rewrites all 22 Action instructions. Fourteen Actions use one paragraph; eight use ordered steps without repeating a lead paragraph. The Roll calculation-method disclosure has been removed.

The baseline is [rc.23, commit 189443c](https://github.com/bibobrain/spots-table-companion/commit/189443c28757859a59138ca32f2e716d1700a5d2). Six files are owned by this release: the page, README, CHANGELOG, this report and the two current screenshots. All four runtime modules, every tracked test, both inline probability regions, the original illustration atlases, pose metadata and accepted journal vocabulary remain byte-identical to that baseline.

The exact reviewed page SHA-256 is `ad47ea587ab88e3c6d640aa2aed8bd502756d2a5bb6d8979eff35da6c313c734`.

The current executor inspected the actual Chrome interface and read every rendered Action. A separate collaborator reviewed the implementation and screenshots. That collaborator helped draft the additional dog names, so the name selection is not independent editorial acceptance. These are bounded implementation and usability reviews, not a claim of external human acceptance.

## Actual browser observations

Review used the complete candidate and actual runtime assets on an isolated loopback origin. Model-valid fixtures had separate saved-game keys and seeded only missing keys. The public site's current game was not used for these tests.

| Area | Observed result |
|---|---|
| Dog-card pawprints | The same three-card board displayed zero, one and two actual SVG paws. A zero-Bonus card had no paw badge or numeric replacement. Positive badges had no visible numeric text and retained readable accessible labels. |
| Zero Action Bonus | A zero-Bonus board rendered no paws or visible zero. The screen-reader description remained available. Beg correctly showed a resulting total of three Bones from two held Bones. |
| Derived Bonus and manual Score | On a board with three total paws, completing the three-space dog still left it waiting for explicit Score. Scoring it reduced the Action total from three paws to two; Undo restored three paws and the waiting-to-score state. A second Undo and reload restored the original board and names. |
| Maximum Bonus | Six four-space dogs rendered twelve paws in Beg. In the 320 px frame, the paws wrapped into two rows of six, with every icon inside the content width. No visible numeral replaced the icons. With zero held Bones, Beg showed thirteen after the Action. |
| Return controls | The detail/result return led to the current category's card list and focused the last card. The Action return led to the category overview; from there it returned to the table. Focus moved to the relevant section and the existing board, quantities and record count were retained. |
| Stable dog names | The three visible identities remained consistent across normal cards, the scored gallery, Undo and reload. The deterministic identity review also covered historical valid card identifiers. Names depend on card identity, not current list order or filled spaces. |
| All 22 Actions | Every group and card was opened through its real controls. The final rendered DOM contained fourteen single-paragraph rules and eight step-based rules, totaling nineteen steps. Required, optional and conditional stages remained distinct. |
| Rule-copy corrections | Howl allows placing or actively burying its die. Trot refers to another empty space on the player's own cards. Hunt's summary and derived note describe the rolled and retained counts directly. Dig's local board control is labeled as the player's Yard. |
| Dice and illustration | The shared cream-and-ivory dice retain dark pips and placed-die depth, with finer edges and softer shadows. The original twelve-pose artwork and backyard remain. |
| Removed disclosure | The calculation-method disclosure and its unused styling are absent. Relevant Action parameters and outcome controls remain available. |

The rule-copy review used the [publisher-authored rulebook](https://desktopgames.com.ua/games/8094/spots_rules_eng.pdf) and physical Action-card photographs. The copy changes do not introduce a new probability policy or change saved-game structure.

## Responsive and screenshot evidence

The desktop was inspected at its native browser viewport. Phone-sized layouts used same-origin frames: the nominal 390 px frame had a 375 px document client width, and the nominal 320 px frame had a 305 px client width because of the browser's vertical scrollbar. Document scroll widths matched client widths. Long dog names wrapped without touching the remove control; the twelve-paw total fit into two rows at the narrowest size.

The final screenshots are unmodified Chrome captures. `assets/preview-desktop.jpg` is 2272 × 1191 pixels and shows the final Yard and dog cards. `assets/mobile.jpg` is 2287 × 1143 pixels and contains the centered 320 px frame with the final twelve-paw Action display. These image dimensions describe the capture canvas, not the app's content width. The existing `game-report.jpg` remains the labeled rc.19 journal example.

Earlier 320/390 px captures preceded three text-only corrections to Hunt's summary, Hunt's derived note and Dig's control label. An exact reverse-patch comparison confirmed that no layout or behavior changed between those captures and the final source. All 22 Action DOM reads and the retained desktop/twelve-paw captures used the final page identity above.

The temporary preview connection was interrupted during review and was re-established before the successful final observations. Clipped screenshot requests timed out, so the retained captures use the browser's normal full viewport. These are desktop Chrome inspections at defined frame widths, not physical-phone or performance tests.

## Automated checks

The following existing suites completed with exit code 0 against the exact final page above in the complete 35-file checkout on 2026-12-01.

| Check | Checks | rc.24 status |
|---|---:|---|
| `node tests/test_game_model.cjs` | 29 | Passed |
| `node tests/test_settlement_model.cjs` | 35 | Passed |
| `node tests/test_journal_strategy.cjs` | 17 | Passed |
| `node tests/test_journal_reactions.cjs` | 25 | Passed |
| `python3 tests/test_release.py` | 8 | Passed |

The four module suites total 106 checks. These are current rc.24 runs, separately from the historical reports below. Both inline probability regions and all four runtime modules remain byte-identical to rc.23. This release does not claim a new run of the older browser probability suites or exhaustive whole-game strategy verification.

## Release boundary

Final preparation binds the reviewed page, protected runtime and artwork, current screenshots, documentation and complete staged diff to one candidate. The offline ZIP is checked against those exact bytes. Package, publication, public-page readback and canonical adoption results are recorded by the release workflow; this report does not predeclare those external outcomes.

## Previous release evidence

The following rc.23 report and its earlier history are retained in full. Their checks and captures do not certify rc.24.

# Validation — 1.0.0-rc.23 (2026-12-01)

## Scope and review

This revision unifies the dice artwork and places the actual Yard dice on extended ground inside the original backyard. Cream-and-ivory bodies, larger dark recessed pips and stronger placed-die edges and shadows replace the separate green placed-die treatment. Grass and soil details and a short landing motion accompany the Yard dice; an empty Yard has no empty-slot placeholders. Desktop uses a lightly scattered row, while widths up to 650 px use a staggered four-plus-three arrangement.

The baseline is [rc.22](https://github.com/bibobrain/spots-table-companion/tree/v1.0.0-rc.22). The change scope is the page, README, CHANGELOG, this report and the two current screenshots. The four runtime modules and their tests, both inline probability regions, the original illustration atlases and pose metadata are protected byte for byte. This visual revision does not replace reaction phrases, Action mappings or the state and settlement rules.

The current executor reviewed the actual Chrome interface; a separate collaborative read-only code review checked the integration. That review identified the ended-game Yard dice lacking image semantics. Static dice now use `role="img"` with readable face labels, and that state was checked again. These are implementation and usability reviews, not independent human acceptance.

The observed page SHA-256 is `fe4fcfc7b4934c51f89cbd2179739ec2aa5219f1533205e05efc914ce000d535`.

## Actual browser observations

Chrome loaded the current candidate and runtime assets. The retained desktop and phone-sized captures use fixed-size, same-origin frames; the narrowest layout was also inspected at 320 × 850 px. The observations below belong to this revision, separately from the retained earlier reports.

| Area | Observed result |
|---|---|
| Dice appearance | Cream-and-ivory bodies and dark, larger pips form one visual family. Placed Yard and dog-card dice have stronger edges and shadows. Yard dice sit on the garden ground; an empty list leaves no empty slots. |
| Adding and taking back dice | The six 1–6 controls add actual faces. Clicking an existing Yard die removes that indexed die. The scene and seven upper lights update with the remaining point sum. |
| Seven safe dice | Seven ones remain a stable seven-point board. Adding the eighth creates only a pending BUST draft; it does not commit an unsafe Yard. |
| BUST cancellation and confirmation | Cancel and Escape keep the previous board. Confirming the overflow clears the relevant Yard and unscored placements; Undo restores the prior state. |
| Legacy unknown faces | An old six-point Yard with unknown faces remains unknown until supplemented. Entering [6] and saving makes the actual die visible; Undo restores the unknown six-point state. |
| Explicit scoring | Filling the last dog space leaves the dog pending manual Score. Explicit Score moves it to the scored state. Two successive Undos restored the preceding table states. |
| End and resume | Ended-game Yard dice are static, labeled images. Continuing the game restores the usable dice controls. |

## Responsive and capture evidence

| Inspected content size | Observed result |
|---|---|
| 1440 × 1280 px | Desktop capture shows the original backyard, its extended ground, the scattered dice row and the matching dog-card dice. |
| 390 × 950 px | Phone-sized capture shows Yard faces [1,3] on the garden ground, the six face controls below the scene and matching dice on the first dog card. |
| 320 × 850 px | All seven Yard dice remain visible and individually clickable. Each placed-die target measures 52 × 56 px. Document client and scroll widths both measure 305 px, with no horizontal page overflow. |

Viewport overrides and clipped screenshot attempts timed out. The browser was restored to its default viewport, and the successful captures used fixed-size same-origin frames. These are actual Chrome browser inspections at defined content sizes, not physical-phone tests. The retained JPEGs are `assets/preview-desktop.jpg` (2030 × 1143 pixels) and `assets/mobile.jpg` (390 × 951 pixels); these output-image sizes differ from the inspected frame sizes. Their final digests belong to the release freeze. The existing `game-report.jpg` remains the labeled rc.19 journal example.

## Automated checks

The final source checks completed with exit code 0 on 2026-12-01. They used the exact page identity above and the complete 35-file candidate checkout.

| Check | Checks | rc.23 status |
|---|---:|---|
| `node tests/test_game_model.cjs` | 29 | Passed |
| `node tests/test_settlement_model.cjs` | 35 | Passed |
| `node tests/test_journal_strategy.cjs` | 17 | Passed |
| `node tests/test_journal_reactions.cjs` | 25 | Passed |
| `python3 tests/test_release.py` | 8 | Passed |

The four module suites contain 106 checks in total. These are current rc.23 runs, separately from rc.22's retained results. Both inline probability regions and all four runtime modules remain byte-identical to rc.22; this revision does not claim a new run of the older browser probability suites. A bounded render-function review also checked exact pip patterns, empty and repeated dice, addition-only animation, same-total composition changes, legacy repair, ended-game labels and reduced-motion styling.

## Release boundary

Final preparation must bind the reviewed page, protected runtime and illustration bytes, current screenshots and complete diff to the candidate being packaged. Package, publication, public-page readback and canonical adoption results are recorded by the release workflow; this report does not predeclare those external outcomes.

## Previous release evidence

The following report belongs to rc.22 and is retained in full as history. Its checks, screenshots and publication boundary do not certify rc.23.

# Validation — 1.0.0-rc.22 (2026-12-01)

## Scope and review

Yard now stores individual die faces. Six 1–6 add buttons replace the seven total selectors, while the original backyard, seven upper gradient lights, dog-card Bonus and manual Score behavior remain. Settlements validate the newly buried multiset and retain actual faces in current saves and new event snapshots. Roll Over, Dogpile and Dig use the recorded dice. Public bone-stock limits are removed; the player's own Bones still limit rerolls.

The baseline is [rc.21 commit ab3679e](https://github.com/bibobrain/spots-table-companion/commit/ab3679ec727befc552b3cefd40a5b4c45eb0798f). Twelve owned files change: the page; game and settlement models and their tests; the journal reaction numeric bounds and their tests; README, CHANGELOG, this report; and two screenshots. All other tracked files are protected byte for byte, including both original illustration atlases, pose metadata and the journal strategy module. The reaction vocabulary and Action mappings are also unchanged; exactly five validation lines accept safe integer bone counts instead of the former 99 limit.

A current-executor usability review inspected the actual desktop and narrow-screen app. A separate read-only collaborative review checked the Yard/settlement/save seams, legacy data, public bone controls and preserved copy/scoring. It found a legacy Retrieve immediate-BUST null-array error, fixed and exercised below. This is implementation review, not a claim of external human acceptance.

The current [publisher-authored rulebook](https://desktopgames.com.ua/games/8094/spots_rules_eng.pdf), page 11, states the own-Yard bust boundary as a sum above seven. Therefore seven ones are safe, six ones plus two bust, and the eighth one is only a pending BUST draft. A safe current board never stores more than seven dice or a sum above seven. The independent rule check also compared the photographed Roll Over, Dogpile and Dig cards with their implemented inputs. A Dig step that busts the player's own Yard ends the Action immediately; it cannot be reversed within that same plan or followed by its two-die roll.

## Actual browser observations

Chrome used the full candidate and its actual runtime assets on an isolated loopback origin. Model-valid fixtures had separate saved-game keys and seeded only absent keys, so reloads tested persistence. Test records were not added to the public site's current game. The release evidence binds the final runtime and pose metadata hashes. The final page SHA-256 is `a9d2e926690c3b3243d35f9050a94f8b43cd7a5e6ad22da6ec7830ac78eb2df4`.

| Area | Observed result |
|---|---|
| Individual dice | Adding 1, 1 and 3 showed three dice and five filled lights. Removing the second one left 1 and 3, with four lights. Undo restored all three; reload retained their faces. |
| Keyboard | Space added a one and Enter added a three. The resulting Yard showed two separate dice, sum four, with focus retained on the corresponding add button. |
| Overflow cancellation | Six ones plus a two produced a seven-die BUST draft from six to eight points. Cancel kept the original six ones, Bones and record count. Adding an eighth one to seven ones likewise remained a draft; Escape kept the seven safe ones. |
| Confirmed manual BUST | The final runtime accepted the eight-one draft, cleared Yard and unscored placed dice, retained the scored dog and both held Bones, and created one record. Undo restored seven ones, the previously filled unscored slot and zero records. Manual Yard BUST had no borrowed Roll probability. |
| Exact settlement composition | From Yard [1], a two-die Roll filling one dog slot rejected two newly buried dice [1,4], even though their sum matched the valid single [5]. The invalid combination disabled confirmation. Selecting the one five allowed confirmation; the board became [1,5]. |
| Cancel and recorded probability | Canceling that valid draft retained Yard [1], no filled slots and no record. Confirmation recorded the one filled slot, new five and the displayed 47.2% fill-category probability. The probability was not relabeled as the chance of that exact face combination. |
| Dig | From [1,5] with Bonus 3, decreasing the one removed that die and used one step; stepping back restored it. Increasing five to six and one to two gave [2,6], used two steps, and immediately displayed BUST 100%. Further adjustments were disabled. Confirming cleared Yard without spending the held Bone; Undo restored the board. |
| Roll Over | From [1,5], the Action derived two dice and removed both old Yard dice from its settlement base. One safe fill with a new one showed zero original plus one new die, and confirmation left [1]. Undo restored [1,5]. |
| Dogpile | Yard source choices contained only the existing one and five. Selecting five removed that source from the base; two filled slots and a newly buried one produced [1,1]. No nonexistent face or manual verification switch was offered. |
| Legacy repair | An old total-only Yard of four remained unknown until the player supplied its faces. A partial two-of-four repair could not save. Cancel kept the unknown total; two twos saved and survived reload. The old journal entry still showed its original Bones 0 → 9 and Yard 4 → 4. |
| Legacy Retrieve BUST | An old total-only Yard of six, a dog missing one, and Retrieve face two produced immediate BUST. Confirmation now succeeded with Yard empty, Bones still two and one record. Undo restored the unknown six-point Yard and zero records. No old dice were invented. |
| Bone amounts | A legacy supply value of zero did not cap current resource Actions. From 50 held Bones, Chew previewed and settled 101, recorded +51 and retained the existing “Basic math.” remark. Undo restored 50. |

Two concrete issues found during review were corrected: a floated fieldset legend pushed the old-dice row outside a 320 px settlement dialog, and legacy Retrieve BUST tried to copy a null dice array. The final narrow-screen observation and legacy BUST/Undo observation above were repeated after those fixes. Earlier interrupted preview attempts were not counted as passes. A stopped local preview was restored with an exact task-owned PID and a durable launch receipt.

## Responsive and visual inspection

| Browser viewport | Document scroll width | Observation |
|---|---:|---|
| 1440 × 1280 px | 1425 px | Original scene, seven short lights, actual buried dice, six pale face buttons and dog cards visually inspected. |
| 390 × 950 px | 375 px | Six face buttons fit on one row at approximately 51.1 × 54 px. Actual Yard dice and the first dog card remain visible. |
| 320 × 850 px | 305 px | No page overflow. Main face buttons measure approximately 43.0 × 49.2 px. The settlement face palette wraps to three columns. After the fix, dialog client and scroll widths both measure 288 px. |

These are Chrome viewport-emulation checks, not tests on physical phones. The viewport override was reset after inspection. Current screenshots use the final page and show Yard [1,3]:

| File | SHA-256 |
|---|---|
| `assets/preview-desktop.jpg` | `e01eb75a0e4c3cd7130ffa6d9fb804d128a1555f40b142e6ba4b8f7a7ec96316` |
| `assets/mobile.jpg` | `bb9937ac5fc2236869a48659ca1d33f8eec1031042b537adc65058451c8697ab` |

The existing `game-report.jpg` remains the labeled rc.19 journal example.

## Source and independent calculation checks

All final source suites passed after the two last fixes:

| Command | Passed |
|---|---:|
| `node tests/test_game_model.cjs` | 29 |
| `node tests/test_settlement_model.cjs` | 35 |
| `node tests/test_journal_strategy.cjs` | 17 |
| `node tests/test_journal_reactions.cjs` | 25 |
| `python3 tests/test_release.py` | 8 |

The four JavaScript suites total 106 checks. They cover dense legal die arrays, total derivation, legacy unknown state and history preservation, exact burial compatibility, Dig step bounds and immediate bust, actual Roll Over / Dogpile sources, explicit scoring and bone counts beyond 99. Invalid, fractional and unsafe integer resources remain rejected.

A separate 91-case calculation comparison also passed against the final page hash: 73 unchanged-baseline or independent-formula cases and 18 real-dice/public-supply boundaries. The comparison includes ordinary rolls, filtering, sequential Actions, Track, legacy aggregate-only ordinary calculations, seven ones versus six ones and two, duplicate Dogpile sources, Dig stopping at first bust, Roll Over's actual count, and Chew 50 → 101. It does not claim exhaustive whole-game strategy verification or a physical-device performance benchmark.

## Exact release boundary

Release preparation checks all 35 tracked files against rc.21, allows exactly the 12 owned files, repeats the source checks and makes the established 26-member offline ZIP. The extracted ZIP receives the eight release checks, and every archive member is compared with frozen source bytes. The complete staged patch, both probability regions, both state/settlement models, current screenshots and browser evidence are bound by hashes and reviewed before commit. Hash identity records which bytes were reviewed; it does not replace the review.

The publication workflow downloads the draft release asset and verifies its size, digest and all 26 members before publishing that same release identity. It then reads back main, tag, Pages commit, public runtime/art/screenshots and the downloadable ZIP before adopting the canonical files. Actual package, publication and adoption outcomes are stored in the corresponding release receipts; this source report does not predeclare those external steps.

## Previous release evidence

The following report belongs to rc.21 and is retained as history; its checks do not certify the current candidate.

# Validation — 1.0.0-rc.21 (2026-12-01)

## Scope and review

This revision implements the requested deselect-to-zero Yard controls, individual point gradients and automatic dog-card Bonus. The baseline is [rc.20 commit 38d1955](https://github.com/bibobrain/spots-table-companion/commit/38d19550acf2ff53fc5e23fa6e13370f82009335). The ten owned files are the page, game and settlement models, their two regression suites, README, CHANGELOG, this report, and two current screenshots. Journal modules, their tests, the original atlases, pose metadata and all other tracked files are protected by the release comparison.

A bounded current-executor Human Review inspected the integrated behavior and actual desktop/mobile screens. A separate read-only collaborative review checked state synchronization, frozen settlement parameters, Hunt tie ordering and release boundaries. This records implementation and usability review, rather than independent human acceptance.

The base-card mapping is 1–2 spaces → 0 Bonus, three → 1 and four → 2, based on the whole template. Its basis is the [publisher photographs](https://www.cmyk.games/products/spots), [publisher-authored rulebook](https://desktopgames.com.ua/games/8094/spots_rules_eng.pdf) and [physical-card photograph containing four-space DOOG](https://geekdad.com/wp-content/uploads/2022/11/Spots-dogcards.jpg). The tabletop rule counts printed pawprints on face-up cards. The implementation covers this app's current base-card templates; the evidence is not an inventory of every promotional or later card.

## Actual browser observations

Chrome ran the current page and its actual runtime assets from the complete checkout on an isolated loopback origin. Model-valid fixtures used separate saved-game keys. Each fixture seeds only when its own key is absent, so reloads tested persistence rather than replacing the board. The runtime and pose-metadata hashes are bound in the release's browser evidence. Public saved-game data received no test records.

| Area | Observed result |
|---|---|
| Yard colors | At 6, the first two filled points were green, the next three yellow and the sixth red; the seventh remained gray. Every filled number block and corresponding upper light had its own computed linear gradient. Selecting 7 also filled its separate red gradient. |
| Yard zero and Undo | Clicking the selected 6 cleared all pressed states and all seven lights to zero. One Undo restored 6. Space on selected 3 cleared it; Enter selected 3 again, and reload retained it. There is no separate zero button in the main Yard group. |
| Empty and new cards | The empty board showed zero with no selected point. Keyboard selection created a one-space dog with Bonus 0. Creating a four-space dog added Bonus 2, and Beg immediately displayed a derived total of 2. |
| Full but unscored dogs | A three-space, four-space and two-space board contributed 1 + 2 + 0 = 3. Filling all three spaces of the first dog left Bonus 3 and showed 待计分. Reload retained the full, unscored card. |
| Explicit Score and Undo | Score removed the three-space dog's contribution, changing Bonus to 2, and focused the next dog's first usable space. Undo restored the full pending card and Bonus 3. Removing the four-space card reduced the total to 1; Undo restored 3. |
| BUST | Confirming BUST cleared Yard and unscored placed dice while retaining Bonus 3. Undo restored Yard, bones and the filled pending dog. |
| Beg | With two Bones and Bonus 3, the result preview and confirmation showed 2 → 6. Bones changed only after Record and Receive; Undo restored two. |
| Hunt | Bonus 3 displayed five dice, keep two. At the software maximum of six four-space dogs, Bonus 12 displayed fourteen dice, keep two. A board of only one-point spaces showed 70.4% for two safe fills, agreeing with the independently checked binomial result. |
| Dig | Bonus 3 displayed three optional one-pip adjustments. The separate actual-Yard choice remained unchanged until selected; no automatic Yard reduction occurred. |
| Bolt | Setting aside six dice and planning three was valid at Bonus 3. Scoring the three-space dog changed Bonus to 2 and immediately showed the unmet stopping condition. Undo restored the valid plan at Bonus 3. |
| Current versus historical parameters | A legacy save with manually stored paws = 8 loaded the current three-point Bonus from its board. Its earlier Beg entry still displayed the original 0 → 9 Bones. New Beg used the current total and showed 9 → 13. Model regressions also verify the original frozen parameter snapshot remains 8. |
| End and resume | Ending the fixture disabled all seven Yard buttons and the clear control. Continuing re-enabled all seven and retained Yard 2. |

The first synthetic legacy fixture incorrectly supplied an object where the journal's source label is a string. Its generator was corrected, and a new isolated fixture key was used for the recorded-history observation above. This was a fixture correction; no runtime or user journal repair was needed.

## Responsive and visual inspection

| Browser viewport | Document scroll width | Observation |
|---|---:|---|
| 1440 × 1280 px | 1425 px | Seven short lights, original scene, seven pale number blocks, and dog-card Bonus badges were visually inspected. |
| 390 × 950 px | 375 px | Seven number blocks remain on one row. The filled dog, Bonus badge and pending-score label fit within the card. |
| 320 × 850 px | 305 px | No horizontal overflow. Number controls measure about 36.6 × 48 px; the seven-light indicator is 98 px wide. |

At 390 px the automatic Bonus parameter row measured approximately 295.3 px and remained inside the viewport. All inspected dog-card badges fit. These are Chrome viewport-emulation checks, not physical-phone tests. Some screenshot transport calls timed out after changing the viewport; reloading at the explicit target size produced the retained desktop and mobile captures. The viewport override was reset afterward. The inspected error-log sample contained only Zotero extension connection errors, with no application-script error observed.

Current captures:

| File | SHA-256 |
|---|---|
| `assets/preview-desktop.jpg` | `bfc40192ebc29c92301417c47d550fc6db1d667021f56a69b8a4884bc1089c20` |
| `assets/mobile.jpg` | `f8ee858e74b656984ed2d2099dff139a54e080fa98791d8de54f61f03bd1abae` |

The existing `game-report.jpg` remains the labeled rc.19 journal example.

## Source checks

The complete host checkout passed all 88 module checks and the eight release checks:

| Command | Passed |
|---|---:|
| `node tests/test_game_model.cjs` | 23 |
| `node tests/test_settlement_model.cjs` | 26 |
| `node tests/test_journal_strategy.cjs` | 17 |
| `node tests/test_journal_reactions.cjs` | 22 |
| `python3 tests/test_release.py` | 8 |

Hunt's pair-enumeration regression makes 13,935 comparisons against the previous exhaustive-subset selection: all histograms from zero through six dice plus five concentrated/balanced fourteen-die vectors, combined with five need patterns and Yard 0, 4 and 7. It compares complete placement outcomes, including ties. The supported fourteen-die probability is also compared with an independent binomial formula, and the settlement model is checked for the actual fourteen-die stage. Oversized Hunt inputs and unrelated oversized batches remain rejected.

An implementation-stage local measurement of the maximum Hunt fixture was approximately 205 ms for probability and 182 ms for settlement with the final pair branch, compared with roughly 960 ms and 937 ms using the previous subset branch. These are individual development measurements, not a browser performance benchmark or latency guarantee.

## Exact change and release boundary

The probability core changes in exactly three places: factorials extend through 14; Hunt uses `2 + P` without a twelve-die clamp; and the Hunt branch enumerates only two-die choices in the previous tie order. Reversing those exact reviewed changes must reproduce both rc.20 probability regions byte for byte. The separate settlement model permits Hunt's pool through 14 while retaining the former range for other batches. The frozen release diff is reviewed in full.

Release preparation repeats the source gates, checks all 35 tracked files against the baseline, and permits only the ten owned changes. It creates the established 26-member offline ZIP, runs the eight release checks on the extracted archive, and compares every member with the frozen source. The draft release asset is downloaded and checked before publishing that same release identity. Public main, tag, Pages deployment, runtime assets and downloadable ZIP are then read back before canonical adoption. Those final archive and publication observations are retained in the release receipts; source checks and screenshots do not substitute for them.


---

## Earlier validation — 1.0.0-rc.20 (2026-11-30)

## Scope and editorial review

This revision applies the user's latest Yard correction: seven short, separately filled lights above the original backyard, and eight pale 0–7 point buttons below it. Zero leaves all seven lights gray. The number buttons replace the slider; selecting the current number or clearing an already empty Yard adds no Undo step. The original game model, settlement model, probability core, saved-game schema and illustration atlases retain their rc.19 bytes.

The 105-scenario editorial review retains all 11 user-selected primary phrases and the frozen 1,000-item source pool. Five primary selections improve their fit: B05 becomes “滚一身泥”, B13 “Something Smells”, B21 “Catch!”, A29 “越危险越美味”, and C13 “每样来一点”. Six weak alternatives and two alternatives promoted to primary were removed from the alternative lists. The review distinguishes the user's own selections from choices finalized through delegated editorial review. It does not claim a new thousand-source search or an external human verdict.

The runtime applies 34 outcome mappings and 57 Action mappings, plus qualified strategy titles. Context boundaries and result probabilities remain distinct. Repeated identical outcome/Action remarks are shown once within a record. Explicit scoring says “收狗回家” for one dog and “成群结队” for multiple dogs; scoring still adds no result-probability record. Inactive D scenarios remain inactive.

## Observed browser verification

The actual candidate entrypoint ran in Chrome on an isolated loopback origin. Selecting Yard 0, 4 and 7 displayed respectively 0, 4 and 7 filled lights, matching the selected pale number button and original scene. Seven remained a valid Yard total. The desktop meter was about 268 px wide against an approximately 803 px former available line, consistent with the requested one-third length.

Selecting 7 twice and using Undo restored 4, confirming the second click added no change. Selecting 0, then pressing the clear control, then Undo restored 7, confirming the already-empty clear added no change. Enter selected 3; Space selected 4; reloading retained 4 and its four lights. Ending the game disabled all eight Yard buttons and the clear control. Continuing the game re-enabled them.

| Browser viewport | Document scroll width | Point buttons | Seven-light indicator |
|---|---:|---|---|
| 320 × 900 px | 305 px | One row, approximately 30.0 × 44 px, consistent 7 px corners | 70 px total; seven visible segments |
| 390 × 740 px | 375 px | One row, approximately 37.3 × 44 px | 70 px total; four filled and three gray at Yard 4 |

Neither narrow page overflowed horizontally. These measurements describe Chrome viewport emulation, not physical phones. Fresh desktop and mobile full-page screenshots show this revision. Several screenshot attempts on inactive temporary tabs timed out; after closing those tabs, the active desktop and mobile captures succeeded. The viewport override was reset after verification. The older `game-report.jpg` remains an explicitly labeled rc.19 journal example.

The actual app entrypoint also retained two filled, unscored one-space dogs after reload. Explicit Score produced “成群结队”, moved both dogs to the scored gallery, and left the journal count at zero. Undo restored the two pending dogs. A model-valid one-dog fixture produced “收狗回家” without adding a journal record. Filling and scoring remain separate operations.

Model-valid isolated fixtures exercised the reviewed copy: five actual fills displayed “大狗嚼嚼嚼”; zero bone reward displayed “闻闻也行”; Track BUST displayed “Something Smells”; Fetch displayed “Catch!”; Roll Over displayed “滚一身泥”; Howl displayed “呼朋唤友”; a high-risk bone reward displayed “越危险越美味”. The mixed comparable-plan title was “每样来一点”. The journal was also checked at 320 px and 390 px without horizontal overflow. After the final Yard edit, the seven-record journal was reloaded and its result headings and strategy title checked again against the current runtime. Public saved-game data received no test records.

## Source and package gates

The final release workflow requires all 81 module checks and the eight existing release checks before staging the candidate:

| Suite | Checks | Scope |
|---|---:|---|
| `tests/test_game_model.cjs` | 19 | Current-game state and explicit scoring |
| `tests/test_settlement_model.cjs` | 23 | Settlement feasibility against the page probability code |
| `tests/test_journal_strategy.cjs` | 17 | Recorded-plan qualification and reviewed titles |
| `tests/test_journal_reactions.cjs` | 22 | Context, rarity, zero reward, 5+ and Action boundaries |
| `tests/test_release.py` | 8 | Package structure and JavaScript syntax |

Preparation repeats the eight release checks on the extracted offline ZIP and compares all 26 archive members byte for byte. The frozen manifest covers all 35 tracked files, with only 10 intended files permitted to differ from rc.19. Browser evidence is bound to the exact seven runtime files and slot metadata. Game and settlement modules, the two inline probability regions, and both illustration atlases must equal the baseline.

The publication workflow downloads and verifies the draft release asset before publishing that same release ID. It then reads back main, the tag, the original Pages deployment, public runtime assets and the downloadable ZIP before adopting the release in the canonical project. These publication receipts are separate from browser and source checks.

---

## Earlier validation — 1.0.0-rc.19 (2026-11-29)

## Scope of this candidate

This revision separates the thin Yard indicator, existing scene and 0–7 slider; replaces duplicate dog-builder entry points with one right-opening +; enlarges Dice and Bones quantity controls; and distinguishes empty dog-card spaces from placed dice. Complete dogs remain unscored until the explicit 计分 (Score) action. A Yard drag is grouped by its actual gesture instead of a pause timeout, and scoring at the six-card limit selects an available focus target.

The game model intentionally changes to remove automatic scoring from filling and settlement. The settlement feasibility model, saved-game schema, illustration atlases and previously scored cards remain in use. Runtime journal copy contains only approved phrases; unapproved alternatives remain outside the public release. The positive matched-BUST threshold for “万中无一的黑” remains 0.0001.

## Observed source checks

The current candidate passed all 78 module checks:

| Suite | Passed | Scope |
|---|---:|---|
| `tests/test_game_model.cjs` | 19 | Current-game state, explicit scoring and settlement behavior |
| `tests/test_settlement_model.cjs` | 23 | Settlement feasibility against the page's probability code |
| `tests/test_journal_strategy.cjs` | 16 | Recorded-plan classification and approved-title behavior |
| `tests/test_journal_reactions.cjs` | 20 | Context qualification, rarity boundaries and approved-only reactions |

These source checks do not establish browser interaction, responsive layout, physical-device behavior, public deployment, or user acceptance.

## Browser verification

The current candidate was exercised in Chrome through the original HTML entrypoint on an isolated loopback origin. At the normal 1525 px desktop viewport, the single Dogs + opened a 420 px palette to its right without inserting another builder button. The thin Yard indicator, existing illustration, and full-width slider appeared in that order. An empty space and a placed die were visually distinct.

At 390 px and 320 px viewport widths, the dog palette stayed inside the page. The corresponding document widths were 375 px and 305 px, including the browser's scrollbar allowance; neither page overflowed horizontally. All four Dice/Bones stepper controls measured 44 × 44 px at 320 px. The viewport override was reset after the checks. These are browser viewport checks, not physical-device measurements.

The actual entrypoint retained a fully filled, unscored dog after adding a bone and reloading. The page still showed 待计分 and an explicit Score action. Scoring with another empty dog present moved focus to that dog's first empty space. At the six-card limit, scoring the remaining five complete dogs produced 6 / 6 in the scored gallery and focused the enabled End game button.

Confirming BUST cleared Yard and all unscored placed dice while retaining five templates and the previously scored dog. One Undo restored the pre-BUST board. A pointer drag from Yard 7 to 4 was reversed by one Undo back to 7; keyboard End and Undo also updated the value correctly. The pause-spanning pointer lifetime was inspected in source; the physical paused-pointer sequence was not separately replayed in this pass.

The mixed-record journal showed the approved rare-result headline and omitted unapproved strategy/action remarks while preserving the factual entries. Fresh desktop, mobile picker, and journal screenshots accompany this revision. The rc.18 observations retained below describe that earlier version.

## Package and publication checks

The release workflow runs the existing eight release checks on the final source and extracted offline ZIP, compares all 26 archive members byte for byte, and freezes the 35 tracked files. Only the intended 13 tracked files may differ from the rc.18 baseline. The settlement model and all other protected files must match that baseline. Browser evidence is bound to the exact seven runtime files and slot metadata. Published assets and the original Pages deployment are read back separately before the release is adopted.

---

## Earlier validation — 1.0.0-rc.18 (2026-11-29)

## Layout and interaction

Chrome displayed the candidate at a 1240 px desktop viewport and in 390 px and 320 px frames. The desktop was also inspected at the browser's normal 2287 px width. The full-width Yard row stays on one line at every tested width. Direct clicks covered 0–7 and their four scene pairs; Enter on the selected 7 preserved 7. The existing finite scene animation rules are unchanged.

| Frame width | Client / scroll width | Yard segments | Dice spaces and steppers |
|---|---|---|---|
| 390 px | 375 / 375 px | 8, all on one row; at least 38.1 × 44 px | 44 × 44 px; no overlapping spaces |
| 320 px | 305 / 305 px | 8, all on one row; at least 30.9 × 44 px | 44 × 44 px; no overlapping spaces |

The low-sniff dog was inspected with its three spaces empty and filled. The dice sit inside the flank, arranged along a shallow arc. Dog cards, settlement names and scored-card rendering use the same English-only helpers. The original atlas pixels and all other slot coordinates are unchanged.

The model-valid screenshot fixture uses faces 6, 5 and 3, Yard 7, Dice 2 and Bones 0. Roll showed 16.7% for two safe fills and 83.3% BUST. Increasing Dice to 3 gave 2.8% for three fills and 97.2% BUST. Returning to two dice and adding one bone gave 30.6% / 69.4%; these controls also updated correctly in the 320 px frame. Selecting two spaces in the settlement dialog created one record and two filled spaces while keeping Yard 7.

Howl showed its separate 50% / 50% result while ordinary Roll remained 16.7% / 83.3%. Beg hid its fill and BUST controls, displayed the resource result, and left a zero-height probability wrapper. Empty and fully filled dog states also rendered without a vacant result grid.

A fresh game was created through the actual app entrypoint on an isolated localhost origin. After adding a three-space dog, selecting Yard 3, Dice 3 and Bones 1, a reload restored all four values and the English dog name. These were Chrome responsive checks. The published site's saved game was not used for test records.

## Short reactions

The mixed journal showed “牵绳时松时紧” and one rarest-event card, “冷门留了座”, beside 0.077%, 极罕见 and BUST · Roll. A single settled move showed “这一手，悬崖边遛狗” and its recorded-plan basis without an explanatory tail. No full-game data was required.

The reaction checks cover “万中无一的黑” at and below the matched positive BUST threshold of 0.0001, just above that threshold, zero probability, non-BUST outcomes, malformed distributions, unmatched events and unknown branches. Probability qualification and stable event-based selection retain their rc.17 implementations.

## Checks and screenshots

The final source passed 16 strategy checks, 20 reaction checks and 8 release checks. Release preparation repeats the release checks against the extracted ZIP and compares all 26 members to the frozen source. Game and settlement model files are byte-identical to rc.17; the index diff changes presentation, English dog naming and direct Yard selection, with no probability formula changes.

The screenshots show this candidate in Chrome: [desktop](assets/preview-desktop.jpg), [390 px filled dog card](assets/mobile.jpg), and [recorded-result journal](assets/game-report.jpg). The desktop export joins two static captures of the same page at their matching overlap; the other exports crop the relevant browser regions. Viewport-override and full-page capture calls timed out, so image inspection used the normal browser viewport and actual narrow frames. Console errors observed during the checks came from the Zotero extension, not the app URL.

---

## Earlier validation — 1.0.0-rc.17 (2026-11-29)

## One short remark per card

Chrome displayed the final candidate on desktop and in 390 px and 320 px frames. “悬崖边遛狗” stood alone above the recorded-plan basis. The mixed journal showed “反向欧皇” as its rarest-result title beside 0.077%, 极罕见 and BUST · Roll; the former second paragraph was absent. The narrow documents measured 375/375 and 305/305 px for client width/scroll width, and the 320 px journal body measured 273/273 px.

Keyboard Enter expanded Beg to “眼神获批” and the actual 0→3 bone change. A separate rare-success fixture showed “这一手，半坡遛狗” for a 41.7% pre-action BUST risk, independently of its 2.8% successful result, “借了点东风”. A single recorded move retained its one-move scope. Older records retained the necessary missing-risk explanation. Empty journals hid both cards.

These checks used model-valid isolated fixtures. The published site's saved game received no test records. The two updated screenshots show the final candidate in Chrome. A scroll transport timeout was resolved by inspecting a fresh screenshot; an unsuccessful clipped capture was excluded. The observed console errors came from Zotero extension URLs.

## Copy selection

A real Gemini 3.1 Pro response was compared with the candidate and the requested tone. Adopted suggestions include “半坡遛狗”, “常在河边走” and “借了点东风”. Phrases implying an unsupported probability, deliberate greed or optimal play were discarded. The familiar gaming expressions “全是技术” and “反向欧皇” were also checked in public community usage:

- [Bilibili: 没有运气，全是技术](https://www.bilibili.com/list/158653621?bvid=BV1UMhBzJEkM&oid=115119065400797)
- [Bilibili: 反向欧皇](https://www.bilibili.com/video/BV1fD4y1v7VM/)

The final copy received a separate fresh-context collaborative review. The outcome and Action pools keep their original factual conditions and stable event-based selection. Rare-result odds, complete-plan risk, resource changes and new-card checkpoints remain distinct.

## Verification scope

The 16 strategy checks and 17 reaction checks passed against the current modules. Existing checks now recognize the revised wording while retaining their original invalid-data, risk, zero-reward, 5+, optional-step and per-Action cases. Release preparation checks the final source and extracted offline ZIP with the existing eight-check release suite and compares all 26 archive members with source.

Only the short copy, its journal presentation, corresponding wording assertions, documentation and two screenshots changed. The probability and settlement models, current-game storage, backyard scenes and original illustration atlases retain their rc.16 bytes.

---

# Validation — 1.0.0-rc.16 (2026-11-28)

## Copy and scope

All 214 journal reaction and Action-specific lines were edited as a single set. The voice follows the original dog identities: brief observations, small excuses and quiet reversals. “悬崖边遛狗” and “胆子够大，动静也够大。” remain. Strategy descriptions no longer explain the image in their title.

Only Chinese string literals changed in the two production journal modules. Masked-source comparison confirms that their control flow, risk bands, contextual selection and stable event-based variation are unchanged. The page, probability and settlement models, storage code, illustrations and bilingual dog identities are byte-identical to rc.15.

## Actual browser checks

Chrome displayed the final copy on desktop and in 390 px and 320 px frames. The document width/scroll width pairs were 375/375 and 305/305 px; browser scrollbars account for the difference from the frame sizes. The mixed-strategy title was shortened to “牵绳时松时紧” after the earlier title left an isolated last character on the narrowest screen. The final title fits on one line in both frames.

The five-entry fixture showed four comparable plans, two low risk and two high risk, separately from a rare 0.077% BUST. The strategy aside reads “狗暂且不问目的地。” The rarest-result card keeps its title, percentage and rarity label. Enter expanded Beg to “碗边多了骨头，眼神可以收了。” and the actual 0→3 bone change.

A one-entry fixture with two dog cards said “这一手，走平路”. An older entry without a plan-risk snapshot said “这一手，路数待辨” and explained the missing basis. The empty journal showed no invented strategy or result. These are model-valid synthetic fixtures with separate local storage keys; they reseed on reload and do not establish persistence.

The retained screenshots show the final narrow layouts and desktop journal. No application-script error appeared in the inspected browser error logs. One scroll transport call timed out; a fresh screenshot confirmed the resulting position. These checks used Chrome responsive frames, not physical phones. The public site's saved game received no test records.

## Automated checks

The final strategy module passed all 16 existing checks, and the reaction module passed all 17 contextual checks. Reaction-test edits only update wording expectations; case coverage is retained. The checks cover recorded-plan scope, rare-outcome versus plan-risk distinctions, all 22 Actions, gross rewards versus net bone changes, and optional-action wording.

Release preparation runs the eight package checks on final source and the extracted offline ZIP, verifies all 26 archived members against source, and freezes the 35 tracked source-file identities. The release workflow downloads the draft's exact asset and verifies its archive hash and member bytes before publishing that same release.

The rc.15 engine, settlement, animation and persistence evidence below remains applicable to the protected files: those files are unchanged in this copy-only release. Those broader checks were not rerun or claimed as new rc.16 evidence.

## Review

A fresh-context editorial pass reviewed the complete copy against the original dog names and Action meanings. Its finding about explanatory strategy descriptions was repaired and reread. The current executor then reviewed the integrated screens, including the final shorter mixed-strategy title. A separate read-only script review found and verified the repair of draft-release discovery. These are scoped editorial, implementation and browser reviews, not user acceptance of the new voice.

---

# Validation — 1.0.0-rc.15 (2026-11-28)

## Paired scenes and journal

Chrome rendered the candidate on desktop and inside 390 px and 320 px frames. All eight Yard totals were reviewed together at narrow size; 0, 3, 6 and 7 were also checked individually at desktop size. Dirt mounds follow 0, 0, 1, 1, 3, 3, 5, 5; six and seven have four and five scattered bones. The zero-point dog has no animation. The butterfly uses separate wings and turning transforms. Finite durations and delays end by 1.8 seconds; the last digging soil ends at 1.65 seconds. Settled frames preserve the intended poses.

The phone frames had document width/scroll width 375/375 and 305/305 px, and journal body width/scroll width 343/343 and 273/273 px. Browser scrollbars account for the difference from frame widths. Titles, percentages, reactions and disclosures remained inside their columns.

Model-valid synthetic fixtures covered five moves with mixed risks, one move with only two dog cards, no records, an older record without its risk snapshot, and an unknown new-card node. The mixed report showed four comparable plans, two in each risk band, independently of a rare 1/1296 BUST. The one-move title said “这一手”; empty, legacy and new-card reports used their corresponding states.

A real UI confirmation added a second safe-fill event and its immediate reaction; the journal changed to a two-plan steady description. Undo restored the single-move description. Keyboard Enter expanded Beg to its Action-specific quip and actual 0→3 bone change. Ending the test game focused the visible return button.

An unseeded candidate page recorded BUST without applicable odds. Its reaction “好，这下后院清静了！” and recorded-only fallback remained identical after full reload. Synthetic fixtures deliberately reseed their starting data and were not used to prove persistence. The public site's saved game received no test records.

## Automated checks

The 17 current-game scenarios, 23 settlement checks, 16 strategy checks and 17 reaction checks passed. New tests use actual calculator distributions and cover outcome-invariant strategy, zero risk, incomplete/invalid/mismatched distributions, 5+ aggregation, partial journals, restore/undo, deterministic reactions, all 22 Actions, zero rewards, net bones and interrupted optional steps.

The eight release checks cover script order and syntax, the seven local runtime files and the unchanged storage scope. Release preparation runs them on final source and on the extracted offline ZIP, then checks every archived byte against source. The offline package includes the two new modules and their tests.

## Review scope

A bounded current-executor self review with collaborative code checks compared the actual screens and code with the four requested pairs and partial-record semantics. A found coupling was repaired: an exact observed outcome can be rare even when another branch needs a new unknown dog card. It receives a rare-result reaction while remaining excluded from complete-plan risk classification. The final browser and module checks used this repair.

These are Chrome responsive checks, not physical-device tests. Some screenshot/scroll transport calls timed out; the retained screenshots and fresh DOM observations establish the reported results. A post-reload error named a Zotero extension URL; no application-script error was observed.

The existing page, native disclosures and original atlases were the design baseline. [MDN animation-fill-mode](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/animation-fill-mode) informed finite final frames; [Primer Details](https://primer.style/product/components/details/) and [progressive disclosure](https://primer.github.io/design/ui-patterns/progressive-disclosure/) informed visible summaries with secondary details. No runtime framework was added.

---

# Pip & Paw QA · 1.0.0-rc.14

Date: **2026-11-27**.

This release reorders the eight Yard scenes, restores a horizontal green–yellow–red bar, and displays one rarest eligible recorded result with expandable operation details.

## Candidate identity

| File | Bytes | SHA-256 |
|---|---:|---|
| [index.html](index.html) | 178,376 | `780b37933f41886ddf1ce314b0a7439a13e9284f9667f3b54cf8889adb84633a` |
| [game-model.js](assets/game-model.js) | 17,777 | `597387d516c118ff0198c82a1933b066d2edd2789ed8ffa1bc2d4eebc8fb7617` |
| [settlement-model.js](assets/settlement-model.js) | 11,050 | `2a5a5c2b33812ae89d38de849cab0464b7b7bf12a10720177bc22a79dcd28d8e` |

Both model files and both runtime illustration atlases are byte-for-byte unchanged from rc.13. The probability calculations, Action controls, bilingual dog identities, storage key and saved-game schema are unchanged.

## Yard scenes

Every total from 0 through 7 was selected in the actual Chrome candidate and inspected in screenshots.

| Total | Scene | Observation |
|---:|---|---|
| 0 | Former 1-point proud stroll with butterfly | Reassigned; small butterfly approaches and pauses near the dog. |
| 1 | Former 0-point sleeping dog | Reassigned; resting pose and ball retained. |
| 2 | Existing sniffing pose | Pose, size and position retained. |
| 3 | Forepaw digging at the pit | Paw, soil and pit share scene coordinates. A small shoulder seam found during review was corrected; the corrected scene was inspected again in Chrome. |
| 4 | Raised paw beside a discovered bone | Visibly distinct silhouette from 3. |
| 5 | Existing play invitation | Pose, size and position retained. |
| 6 | Earlier rolling pose | Original atlas entry 1 reused; crop and ground contact inspected. |
| 7 | Earlier play-dead pose | Original atlas entry 20 reused; crop and ground contact inspected. |

The bar fills by the current total divided by seven: 0–3 green, 4–6 yellow, 7 red. Selecting 7 does not cause a BUST or clear the table. Reload retained the selected 7-point state. The short animations do not advance the game state. Finite animation counts, unchanged-value rendering guards and the reduced-motion static fallback were inspected in source.

## Recorded-result journal

An isolated candidate game contained three sample records: a **25% fill**, an **8% BUST**, and a **resource change with no probability**. These are verification fixtures, not a user's physical game.

- The journal displayed one rarest eligible result at **8%**, with a large percentage and visible rarity label.
- Expanding the first record showed the placed die, **Yard 3 → 4**, **Bones 2 → 2**, original dice count and probability note.
- Ending the game moved keyboard focus to **返回桌面**. Continuing the same game resumed it.
- A further BUST was confirmed through the actual UI at the displayed **5.3%** probability. The operation count became **4**, and the highlighted result changed to **5.3%**.
- Undo restored **3** records and the **8%** highlight. Reload retained those records and the highlight.
- A separate 3% sample rendered **一波三折 · 3% · 少见**, including at 320 px.
- An empty journal displayed “还没有记录。” without an empty award card or global summary tiles.

Expanded records retain their open state when the dialog is re-rendered during the same page session. Saved operations persist through reload; the expanded/collapsed presentation is not stored. Unknown and resource-only outcomes do not compete for the award. The unchanged model retains the frozen aggregate probability for a 5+ outcome rather than substituting an exact-count probability.

## Responsive inspection

Actual Chrome iframes provided the narrow viewports. The 390 px frame showed the Yard, status bar and controls; the 320 px frame showed the title, percentage, rarity label, expanded operation and journal footer.

| Frame width | Content width | Content scroll width | Observation |
|---|---:|---:|---|
| 390 px | 375 px | 375 px | No horizontal overflow; horizontal bar and controls remain visible. |
| 320 px | 305 px | 305 px | No horizontal overflow; title and odds wrap within the award card; expanded details and footer remain usable. |

The bar measured 104 px wide in both narrow frames. The 320 px journal was approximately 289 px wide. Viewport-override DOM checks also showed no horizontal overflow, but screenshot calls for that override timed out, so visual conclusions use the iframe captures and desktop screenshots. These are Chrome responsive checks, not physical-phone tests.

## Checks

| Suite | Result |
|---|---:|
| `node tests/test_game_model.cjs` | **17 passed** |
| `node tests/test_settlement_model.cjs` | **23 passed** |
| `python3 tests/test_release.py` | **8 passed** |

The first two suites ran against the unchanged model bytes. The release suite was also rerun on the final source and extracted offline package. It checks local runtime dependencies, current-game storage scope, required release files, page structure and JavaScript syntax.

Review covered changed rendering and journal paths, escaping of recorded text, expanded-record identity and focus after ending a game. This is implementation verification and bounded review, not independent human acceptance of the visual design.

## Screenshots

[Seven-point backyard](assets/preview-desktop.jpg) · [390 px Yard and 320 px expanded journal](assets/mobile.jpg) · [Recorded-result journal](assets/game-report.jpg)

These are actual Chrome captures from this revision. The mobile image was captured before the isolated shoulder-seam correction; its layout is unchanged by that correction. The final corrected shoulder was inspected separately. Journal images use the 8% verification fixture.
