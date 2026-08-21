# Kasino

The Norwegian two-player card game, playable in a browser. No build step, no
dependencies — `index.html` is the whole game.

**Play:** https://mmaaseide23.github.io/Kasino/
**Rules:** https://mmaaseide23.github.io/Kasino/rules.html

## The game in one paragraph

Six deals, fifty-two cards, two players. You take cards off the table by playing a
card worth the same as them — singly or in combinations — or you build a pile up to a
number you are still holding and come back for it. Eleven points are handed out every
game, plus one every time somebody clears the table.

A card is worth its **hand value** the moment it leaves your hand, and its **board
value** once it is lying on the table. Three cards differ between the two:

| Card | In hand | On the board | Points |
|------|--------:|-------------:|-------:|
| Ace  | 14 | 1  | 1 each |
| 2♠   | 15 | 2  | 1 |
| 10♦  | 16 | 10 | 2 |

Everything else is face value, with J/Q/K as 11/12/13. Most spades (7 of 13) is worth
2, most cards (27 of 52) is worth 1, the final trick is worth 1, and each clear is
worth 1. A match is two games with the deal changing hands, decided on total points.

The full rules, including how builds are locked and why an ace can never take a single
card, are in [rules.html](rules.html).

## Playing

Pick a card from your hand, then pick what you want on the table, then **Take**,
**Build**, or **Drop**. Nothing is suggested to you and nothing is counted for you —
finding the combinations and remembering what has gone is the game.

Two modes: against the computer, or hot-seat on one screen with a pass screen between
turns.

## The opponent

It samples the hands it cannot see, searches each sampled world to the end of the
current deal with alpha-beta, and averages the results. It never reads the real hidden
state. Measured over paired games where both sides play the identical deal from both
seats:

| Match-up | Score | Avg points |
|---|---:|---|
| bot vs. random | 98.1% | 10.14 – 1.64 |
| bot vs. greedy heuristic | 70.0% | 7.96 – 4.96 |
| greedy vs. random | 93.8% | 9.39 – 2.67 |

Searching past the end of the current deal measured slightly *worse* than stopping at
it — beyond that you are searching a future the shuffle has not dealt yet — so the
depth is capped at one deal. A **Casual** setting is in the header if Sharp is too
much.

## Running it locally

Any static server works. It must be served over HTTP rather than opened as a `file://`
path, so the Google Fonts stylesheet loads:

```
python3 -m http.server 8811
```

Then open http://localhost:8811/.

## Layout

```
index.html   the whole game — rules engine, opponent, and interface
rules.html   the rules, written out in full
```

`index.html` has three script blocks, in order: the rules engine (values, dealing,
legal moves, scoring), the opponent, and the interface. The engine is pure logic with
no DOM access, so it can be pulled out and tested on its own.
