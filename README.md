# Kasino

The Norwegian two-player card game, playable in a browser — against the computer, across
one screen, or against someone anywhere. No build step, no dependencies, no server:
`index.html` is the whole game.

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
worth 1. A match is two games: the first deal is cut for at random and then changes
hands, and the match goes to whoever has more points across the two.

The full rules, including how builds are locked and why an ace can never take a single
card, are in [rules.html](rules.html).

## Playing

Pick a card from your hand, then pick what you want on the table, then **Take**,
**Build**, or **Drop**. Nothing is suggested to you and nothing is counted for you —
finding the combinations and remembering what has gone is the game.

Three ways to play: against the computer, hot-seat on one screen with a pass screen
between turns, or against somebody remotely.

## Playing someone remotely

The two browsers talk directly to each other over a WebRTC data channel. There is no
server, no account and no room list — the invitation *is* the connection.

1. One player picks **Invite someone**, which produces a link, about 750 characters of
   it. Send it however you like: iMessage, Discord, email.
2. The other opens it, types a name, and gets a reply code back.
3. The first pastes that code in and presses **Connect**.

Both of you have to stay on the page while you do it — the invitation and the reply are
only good while the tab that made them is open. After that the connection is direct and
the handshake is done with.

**Neither side is ever sent the other's cards.** The engine is deterministic, so the two
tables only need to agree on the deal and then hear each other's moves. The player who
invites shuffles once and makes two redacted copies of the deck — each one real where a
card is destined for that player or for the table, blank where it is destined for the
other — and keeps neither the original nor the other player's copy. A move then travels
as the indexes of what it touched plus the name of the card that did it, which is exactly
what you would see across a real table. Opening the console gets you a hand full of
blanks.

Every move carries a signature of the whole table with it — the board, the piles, the
counts, whose turn it is. If the two tables ever disagree, the game says so and stops
rather than drifting on into nonsense.

Two things to know. There is no TURN relay, so a small number of network pairs (strict
corporate NATs, some mobile carriers) cannot be joined at all; you are told so rather
than left waiting. And a dropped connection cannot be picked up again — the cards went
with it.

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
index.html   the whole game — rules engine, opponent, interface, remote play
rules.html   the rules, written out in full
```

`index.html` has four script blocks, in order: the rules engine (values, dealing, legal
moves, scoring), the opponent, the interface, and remote play. The engine is pure logic
with no DOM access, so it can be pulled out and tested on its own — and remote play
leans on exactly that, since two browsers running the same pure engine over the same
board stay in step on nothing but a list of moves.
