# TIDELINE — ferry the last market barge across a flooding night river

![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/airdropgodx24/best-card-game-20261218-0000/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/airdropgodx24/best-card-game-20261218-0000/reward.svg)

Entered in [Make the best card game on make.fun](https://make.fun/bounty/best-card-game-20261218-0000).

A complete card duel in the browser. The River Keeper's hand is face up:
read his intent, counter his suit, chain FLOW by repeating your own suit,
snap equal values to steal hull, and bank cards for rope and repairs when
the current turns against you. Every card shows its value, its suit by
colour and shape, and its rope cost. Sink his hull (or outlast the deck)
to ferry the market crates to the far bank.

## Play

Serve `game/` with any static file server and open `index.html` in a
desktop browser. It plays fully offline. Click a card or press 1–5;
press B to bank a card, H for help, Enter to start.

## Layout

- `game/index.html` — the table
- `game/src/cards.js` — the four river suits and the deck
- `game/src/rules.js` — suit current, flow chains, snaps, banking
- `game/src/opponent.js` — the River Keeper's readable AI
- `game/src/render.js` — cards, hull bars and rope pips
- `game/src/audio.js` — synthesised river sounds, no files
- `game/src/main.js` — game flow, crossings, win and loss
- `game/src/table.css` — the flooding night river
- `main.ts` — copies `game/` and `screenshots/` out and writes the dossier
- `vendor/makefun-game.ts` — the kit library, unchanged
- `screenshots/` — title, table, win and loss renders of the game itself
