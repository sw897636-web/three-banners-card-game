# Three Banners

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/sw897636-web/three-banners-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/sw897636-web/three-banners-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A complete, original card duel built for the [make.fun](https://make.fun) best card game bounty. Play it in any desktop browser from the static files under `game/` — no build step, no network requests, no dependencies.

## How to play

You and Mira, the banner rival, each hold 12 life and fight over three banner lanes. Every skirmish you are dealt five cards from a 36-card deck of four suits — Ember ▲, Tide ●, Grove ■, Star ★, values 1–9 — and take turns playing one card into any banner.

- **Bond** — two or more of your cards sharing a suit in one banner count double.
- **Clash** — Ember meets Tide, or Grove meets Star, and both cards shatter.
- **Read her** — Mira plays face up, and a ghost card shows exactly which card she will play into which banner next, so every threat can be countered.
- When both hands are empty, each banner is judged: the winner deals damage by margin, and taking two or more banners breaks the line for +2. First to reduce the other to 0 life wins.

Mouse: click a card, then a banner. Keyboard: 1–5 select, ← → aim, Enter plays.

## Layout

- `game/index.html` — the table, title screen, and end screens
- `game/styles.css` — felt, cards, banners, and animation
- `game/src/suits-and-deck.js` — suits, seeded randomness, deck building
- `game/src/banner-rules.js` — Bond, Clash, lane power, skirmish resolution
- `game/src/opponent-mind.js` — Mira's face-up planning and intent text
- `game/src/table-render.js` — cards, lanes, ghost intent, effects
- `game/src/sound-synth.js` — WebAudio-synthesized sound, no audio files
- `game/src/screenshot-states.js` — fixed reproducible states for screenshots
- `game/src/game-flow.js` — match flow from title to victory or defeat
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `screenshots/` — four real renders of the game; the first is the cover

## Run it

Serve `game/` with any static file server and open `index.html`, or open the GitHub Pages preview linked in the repository About. To produce the hand-in output: `MAKEFUN_OUTPUT_DIR=out node main.ts`.

Every suit is told apart by colour and shape together, cards slide and snap into their banners, bonds chime, clashes crash, and the win lands with a banner-break flourish — all synthesized live, nothing loaded from the network.

MIT licensed — see `LICENSE`.
