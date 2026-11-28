# The World in One Image — Friday 27 November 2026

[![The World in One Image — Friday 27 November 2026](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![Rank](https://make.fun/badge/news-image-20261127/nemesisbug/news-image-20261127-v2/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![Reward](https://make.fun/badge/news-image-20261127/nemesisbug/news-image-20261127-v2/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

A newspaper front page that sums up Friday 27 November 2026 in one image:
23 verified stories from every region, led by the EU summit failing to
agree its 2028–2034 budget and the €45 billion Ukraine loan going on hold.

## What it shows

- **Lead:** EU leaders end their Brussels summit a day early with no budget
  deal; the €45bn Ukraine loan is on hold until December (24 states back it).
- **By the numbers:** 12,021 Ebola cases in Congo · 155 drones fired at
  Ukraine · Brent $97.71 · Shanghai +3.74% · 100,000 UK veterans contacted.
- **Six regions:** Europe, Middle East, Ukraine war, Americas, Asia-Pacific,
  Africa + World — three stories each, every one first reported 27 Nov 2026.
- **Also today:** Houthi strike on Aramco's Jazan refinery, Canada's Supreme
  Court upholding the Quebec symbols ban, Depardieu ordered to stand trial,
  UN forecasting zero growth in maritime trade.
- **Markets:** Brent $97.71 a barrel, Shanghai +3.74%, world stocks rise.

All facts were cross-checked against public news briefings published on
27 November 2026 (One Turn day page, 10 Things Global News, Open Chronicle,
Informed Clearly; underlying wires AP, Reuters, BBC, AFP, CNBC, Euronews).

## How it works

`main.ts` (Node 22, standard library only) draws the page with a built-in
5×7 bitmap font and a minimal PNG encoder (zlib + hand-rolled CRC32).
No network, no randomness, no timestamps — both runs write identical bytes.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/entry.png — 1024x1024, well under the 1 MiB limit
```

## Verification (local, 28 Nov 2026)

- `node --check main.ts` — pass.
- Two runs write identical bytes: `entry.png` 26,614 bytes, sha256
  `99520fd9ea8d403f1d7a9a784c0ef8a85f028bf25dd5e6c0ee640b6907b7110d`.
- PNG signature valid, dimensions 1024×1024, size under the 1 MiB gate.
- Image inspected visually: masthead + date legible, lead story clear,
  six region boxes with no text overlap, numbers strip, markets line.
- 23 stories, each cross-checked against at least one public briefing
  published 27 Nov 2026; no invented dates, names or figures.

## Entry

- Bounty: [Sum up 27 November's world news in one image](https://make.fun/bounty/news-image-20261127)
- This is a renewal (v2) of the 27 November entry: same day, new render,
  more verified stories (23), denser and tidier layout, accurate date.
- License: MIT (see LICENSE).
