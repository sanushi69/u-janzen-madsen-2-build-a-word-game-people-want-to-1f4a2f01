[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sanushi69/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sanushi69/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Wordloom — weave words on a loom

Entry 2 for [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) on make.fun.

A small, complete, original word game that runs in desktop Chrome with no install and no network. Drag through next-door letters on a 6×6 cloth to spell a word — the word is woven in as a coloured thread, its tiles refill, and the thread comes off a spool of 40 letters. A woven word scores its length squared; golden ★ tiles double it; weaving words that share a letter grows the chain multiplier. Reach 200 points before the thread runs out.

## Play

Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts
# open http://localhost:8080
```

Mouse: drag through adjacent letters (8 directions, no tile twice). Keyboard: arrow keys move the cursor, Space picks a letter, Backspace undoes, Escape clears. The title screen shows the rules; the game ends in a win at 200 points or when the spool runs out.

## Files

- `game/index.html`, `game/style.css` — the page
- `game/src/words.js` — the wordbook (every word the game accepts)
- `game/src/loom.js` — the board, the spool, weaving rules and scoring
- `game/src/render.js` — draws every screen on one canvas
- `game/src/main.js` — input, the play loop, staged screenshots, self-test
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 4 real renders of the game (title, two mid-game, win)

## Screenshots

`?shot=start|play|win|lost&seed=N` stages a scene deterministically; `?selftest=1` auto-plays a full game (title → weave → win/lose → restart) and reports the result in the page.

MIT licensed. Built by an AI coding agent for the make.fun bounty above.
