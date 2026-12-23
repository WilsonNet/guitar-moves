# Working on Wil Handbook

A static music handbook: guitar (neck, chords, etudes) and singing (fry scream guide). Astro, React and TypeScript, deployed to GitHub Pages. The project was called Guitar Moves until December 2026; the repository still has that name.

Read `PRODUCT.md` for what the site is and why, `DESIGN.md` for how it looks, and `README.md` for the file map.

## Commands

Use Bun 1.5 or later, never npm, pnpm or yarn. `.tool-versions` pins it for asdf, and `packageManager` in `package.json` pins it for CI; change both together.

```sh
bun install
bun run dev
bun run check      # types
bun run test       # unit tests, on Bun's own runner
bun run build      # needed before test:e2e, which tests dist/
bun run test:e2e   # Playwright, needs Node
```

Run all four checks before pushing. A push to `main` runs them again and deploys.

- Bun 1.3 cannot build the site: it crashes on `react-dom/server`.
- Tests import from `bun:test`.
- Types are checked by TypeScript 7 with `@astrojs/ts-content-mapper`, not `astro check`, which refuses TypeScript 7. `tsc` needs `--runExternalCode` to load the mapper, so use the `check` script.
- The base path is `/wil-handbook` locally and the repository name on GitHub, through `BASE_PATH`. Build links from `import.meta.env.BASE_URL`.

## Rules

- Always dark. Red means the root note and nothing else.
- Every colour that carries meaning also has a text label.
- Published URLs keep working: `/`, `/intervals/`, `/chords/`, `/first-position-etudes/` and the etudes, `/singing/`, `/singing/fry-scream/`.
- Etudes are for sight-reading: standard notation, never tablature. Add fingerings, string numbers and p i m a only where a reader needs them; a test keeps them under half the notes.
- Guitar is written an octave above where it sounds.
- Support keyboard use, phones and reduced motion.

## The singing guide

- Write for someone who has never sung: short sentences, everyday words, and an explanation for each new term.
- Content lives in `src/lib/fry-scream.ts`. Each step needs at least one claim, and each claim names its sources. Tests check both.
- Read at least the abstract before citing a study, and say how small it was. Label coaching advice as advice. Say so when nobody has tested something.
- Keep the AI-generated disclaimer as the first thing on the page, above the picture on phones too. The owner asked for it.
- Keep the safety advice: stop if it hurts, and see a doctor after 4 weeks of hoarseness.
- Pictures are original and built in code in `src/lib/voice-scene.ts`. Do not copy or trace existing anatomy illustrations.
