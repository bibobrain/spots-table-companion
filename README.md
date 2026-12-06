# Pip & Paw 1.0

*A little company at the table.*

**[Play](https://bibobrain.github.io/spots-table-companion/)** · **[Download](https://github.com/bibobrain/spots-table-companion/releases/tag/v1.0.15)** · **[中文说明](docs/README.zh-CN.md)** · **[Guide](docs/guide.md)**

A free, unofficial companion for **Spots**. Match your dog cards and Yard, explore the odds of your next move, and keep a small journal of your game.

![Pip & Paw: dog cards, Yard, Bones and the next action](docs/images/table.jpg)

## At the table

1. **Set up your pack.** Add your dog cards, mark their filled spaces, and match the dice in your Yard and the Bones in your pool.
2. **Explore a move.** Use the shared **Roll & Action** panel: choose **Roll** or one of **22 Actions**, then set its parameters and **Bones Use**. Roll your physical dice when you are ready.
3. **Keep the moment.** Select the result and confirm the placements. When every unscored dog is full, the group scores automatically. Undo and Redo let you revisit a recorded change.

The Yard total sits beside the buried dice, and the Bone pool keeps the stock close at hand. Dog cards give the illustration and dice their own space. Phones show one short, wide card per row; tablets show two, and wider screens place the board beside the operation panel. Open **规则** for an Action’s full steps. A pending Action keeps its **继续** entry available while you browse.

For Scavenge, open **记录其他填格结果** when voluntary discards produce a fill count missing from the probability cards. Fill matching empty spaces first, then bury the remaining retained dice. The record keeps the actual placements and Bone balance; choices outside the displayed probability policy carry no result probability or rarity award. Retrieve names the fixed die's face if its placement is missing from the settlement.

## A small journal, with character

- **The whole game in one panel.** **Strategy** and **Rarest** sit above **Achievement** and **Action**. Open a supporting step, then use **Back** to return to the same reading.
- **145 captions, matched to the moment.** Choices, outcomes and longer sequences have their own conditions. Each strategy's evidence disclosure explains its frequency and links to every matching Action.
- **Room for the words.** Short source notes open in compact white bubbles, only where a phrase needs context.
- **Quiet materials.** Safe-result cards use pale gold for **稀有 (10%–<20%)**, amethyst for the rarer **罕见 (1%–<10%)**, and diamond for **极罕见 (0% < p < 1%)**. Amethyst has a slow, soft reflection; reduced-motion settings keep it still. Possible outcomes keep the same visual weight, including **0** and **5+**.

![The current-game journal: strategy readings and the rarest result](docs/images/journal.jpg)

The interface uses English headings and dog names, bilingual Action names, and Chinese instructions. The [guide](docs/guide.md) explains probabilities, sequence actions and saved games.

## Play locally

Download a release, extract the archive, and open **index.html** with the **assets** folder beside it. No installation or build is needed. The player works without a runtime server; external rule and source links need an internet connection.

For local development, serve the same directory:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Keep the runtime assets and their relative paths together when making changes.

## Feedback

[Report an issue](https://github.com/bibobrain/spots-table-companion/issues/new/choose) with the Action, dog-card faces and filled spaces, Yard dice, Bone pool, Bones selected for the action, and the result you tried to record. A screenshot of that board helps reproduce the situation.

## Credits

Pip & Paw is an independent fan project, unaffiliated with CMYK. Original code and interface artwork are [MIT licensed](LICENSE); third-party names, expressions and source material retain their respective rights and terms. See [NOTICE](NOTICE.md), the [phrase sources](assets/copy-provenance.json), and the [caption source data](assets/captions-data.js).

[Spots by CMYK](https://www.cmyk.games/products/spots) · [Rulebook](https://www.rulespal.com/spots/rulebook)
