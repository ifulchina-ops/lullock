# Lullock — the bedtime puzzle that dims you to sleep

[![Lullock on make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
![Lullock rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/ifulchina-ops/lullock/rank.svg)
![Lullock reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/ifulchina-ops/lullock/reward.svg)

Built for the [Lullock bounty on make.fun](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) — $2 winner-takes-all, escrowed, entries close 2026-11-30 15:00 UTC.

Lullock is an original, playable web app for desktop Chrome: one slow
rotating puzzle that gradually dims and quiets, then ends on a short
breathing cue. There is no score, no timer, no fail state and no fast
action — the whole point is a calm wind down for an adult who plays to
switch off.

## How to play

Serve `game/` with any static HTTP server and open `index.html`:

```sh
node serve.ts
# then open http://localhost:8080
```

Drag sideways (or use the ← → keys, or the mouse wheel) to turn the moon
slowly until its crescent rests on a sleep star. Let go near a star and the
moon is gently drawn the last little way in; the star gathers into the moon
with a soft pulse, a dotted arc on the ring always shows which way the next
star waits, and each star that settles dims the room a step and quiets the
hum — the sky darkens while the stars themselves come out brighter, the way
real stars do at night. Once all three stars rest, the moon is whole and a
breathing circle takes over: breathe in for five slow seconds, breathe out
for six, four times — four small dots above the moon fill as the breaths
pass — then goodnight. Press R to play again; after goodnight the moon
drifts on its own, barely moving.

Sound is synthesized in the browser with the Web Audio API and starts only
after your first gesture. The chime on each settle is two soft notes, and
the hum's low-pass filter follows the dim, getting woollier as the room
darkens. Everything runs offline: no install, no network. Players who asked
for reduced motion get still twinkles and pulses, and the canvas can be
tabbed to from the keyboard — a soft gold ring shows where the focus is, and
the hint line shortens itself on narrow screens so it never overflows.

## Screenshots

- `screenshots/1-start.jpg` — the bright opening, no star settled yet
- `screenshots/2-dimmed.jpg` — two stars rest, the room half dimmed
- `screenshots/3-breath.jpg` — the closing breathing cue

The game can pose itself for screenshots: open it with `?shot=start`,
`?shot=play`, or `?shot=end` (see `shots.json`). `main.ts` refuses to hand
in an entry whose promised screenshots are missing — re-render first.

## Layout

- `game/index.html` — the page; `game/styles.css` — the page chrome
- `game/src/main.js` — the session: input, loop, phases, R restart
- `game/src/config.js` — tuning: pace, dimming steps, breathing, magnet
- `game/src/puzzle.js` — the rotating moon, the settling stars, the magnet
- `game/src/dimmer.js` — the gradual dimming and quieting
- `game/src/audio.js` — the soft pad hum, the two-note settling chime
- `game/src/breath.js` — the closing breathing cue, with progress dots
- `game/src/render.js` — the canvas drawing: guide arc, gather, craters
- `main.ts` — the make.fun hand-in program (checks screenshots, copies
  `game/` and `screenshots/` to `/output`, writes `dossier.json`)
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged

## License

0BSD — see `LICENSE`.
