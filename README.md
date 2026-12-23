# Wil Handbook

A music handbook. It covers guitar and a first singing guide; other instruments will follow.

- **Neck**: scales, modes, arpeggios and intervals in any key and six tunings, with playback and hand positions.
- **Chords**: playable voicings for 15 chord types, computed for the chosen tuning.
- **Etudes**: six first-position pieces for sight-reading: standard notation with sparse guitar markings, playback, tempo, metronome and loop. The neck view is optional.
- **Singing**: a fry scream guide for complete beginners, with a 3D figure that follows each step, and sources.

Every view lives in the address bar, so it can be bookmarked or shared.

## Development

Needs [Bun](https://bun.sh) 1.5 or later; `asdf install` picks the right one from `.tool-versions`. The browser tests also need Node, because Playwright's runner does.

```sh
bun install
bun run dev       # http://localhost:4321/wil-handbook/
bun run test      # theory, voicings, etudes, synth and the singing guide's sources
bun run check     # type-check
bun run build     # build to dist/
bun run test:e2e  # browser tests against the built site
```

`PRODUCT.md` says what the site is for, `DESIGN.md` how it looks, and `AGENTS.md` how to work on it. A push to `main` runs every check and deploys to GitHub Pages.

## Where things are

| Path | What it holds |
| :--- | :--- |
| `src/lib/theory.ts` | Notes, spelling, scales, chord types |
| `src/lib/fretboard.ts` | Tunings, notes on the neck, hand positions |
| `src/lib/voicings.ts` | Chord voicing search and fingering |
| `src/lib/etudes.ts` | The etudes, written as `string fret length` tokens |
| `src/lib/pluck.ts`, `audio.ts` | Plucked-string synth and sequencer |
| `src/lib/score.ts` | Notation and guitar markings, drawn with VexFlow |
| `src/lib/fry-scream.ts` | The fry scream guide: steps, claims, sources and camera views |
| `src/lib/voice-scene.ts` | The 3D figure, built in code with three.js |
| `src/lib/voice-motion.ts`, `voice-sound.ts` | How the breath and folds move, and the example sounds |
| `src/components/` | React components; `Neck.tsx` is shared by every page |

To add an etude, append an entry to `ETUDES`. `53q` means string 5, fret 3, quarter note. Markings follow a slash: `53q/3` prints finger 3, `50q/s` circles the string number, `53q/p` marks the thumb. The tests check that every bar is full.

Types are checked by TypeScript 7. It reads `.astro` files through `@astrojs/ts-content-mapper`, which is still experimental.
