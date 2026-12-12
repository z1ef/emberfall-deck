# emberfall-deck

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/z1ef/emberfall-deck/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/z1ef/emberfall-deck/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Emberfall Deck** — a complete roguelike deckbuilder in the browser. Climb 8 floors of a branching room map (fights, elites, rests, shops, events, and a boss), build your deck from 16 cards with upgraded forms, collect 6 relics, and read every enemy's intent before you commit your energy. One seeded RNG stream drives the whole run, so every seed replays identically.

## Run it

```sh
node serve.ts --port 8941
# open http://localhost:8941/  (add ?seed=7 for a fixed run)
```

## How to play

- **Map:** click a glowing room to enter it. ⚔ fight, 💀 elite (drops a relic), 🔥 rest (heal or upgrade a card), 🛒 shop (cards, relics, healing, card removal), ❓ event, 👑 boss on floor 8.
- **Combat:** you have 3 energy per turn and draw 5 cards. Click a card (or press 1–9) to play it; targeted cards ask you to click an enemy when several are alive. Enemies telegraph their next move — ⚔ attack, 🛡 block, 💪 strength, 🌀 weaken — so block the big hits and punish Vulnerable turns.
- **Build:** after each fight pick 1 of 3 cards (or skip). Vulnerable makes enemies take +50% damage; Weak cuts their attacks by 25%; Strength adds to every hit. Powers stay in play for the fight.
- **Keys:** 1–9 play cards, E ends the turn, D views your deck, Esc cancels targeting.
- **Win/Lose:** defeat the Emberfall King on floor 8 to win the run; fall to 0 HP and the mountain reshuffles. A skilled run wins roughly one time in four — thin decks and upgraded key cards beat hoarding.

## Tech

Plain HTML, CSS and JavaScript ES modules — no libraries, no build step, no network requests. `main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library. Screenshots are real renders of the game in headless Chrome at 1280×480 (map, combat, card reward, victory), staged through the game's own `?shot=` states.

---

<sub>Entered on [make.fun](https://make.fun/?ref=3p1xdg1h&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
