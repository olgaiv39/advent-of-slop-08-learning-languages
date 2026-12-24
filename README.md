# The Language of Arrakis

*What gets lost in the subtitles?*

[Open the vocabulary preview](https://olgaiv39.github.io/advent-of-slop-08-learning-languages/) · [Advent of AI Slop, Day 8](https://advent-of-slop.quesma.com/day/8/) · [Companion atlas](https://olgaiv39.github.io/advent-of-slop-12-philosophers-fighting/)

![The Language of Arrakis, Phase 1 preview](public/preview.png)

An independent educational fan project about the words of *Dune*. Phase 1 offers a short, spoiler-free primer with vocabulary, practice and a progressive reading sample. The complete interactive lessons are planned for Phase 2.

English, Polish and Russian are available through the language switcher or `?lang=en`, `?lang=pl` and `?lang=ru`. Practice history and language preference are stored separately in the browser.

## Research and data

The dataset has **75 source-linked entries** and **38 reviewed questions**. The first collection is live. Six collections, two original reading exercises, the full vocabulary and the question bank are available as [versioned JSON](https://olgaiv39.github.io/advent-of-slop-08-learning-languages/data/arrakis.json).

Frank Herbert’s literary glossary and David J. Peterson’s production records are the core sources. Jessie Peterson (credited as Jessie Sams on some materials) co-authored the common-expression sheet and worked on the film language. Karin C. Ryding’s work and the separately cited Arabic, Hebrew and Caucasian references support comparisons with real traditions. See [methodology and sources](METHODOLOGY.md) and the [Phase 2 handoff](PHASE-2.md).

## Development

Use the Node version in `.nvmrc` and the pinned pnpm version.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
```

The build produces `dist/`, including `dist/data/arrakis.json`. GitHub Actions publishes `main` to GitHub Pages. The application is static and has zero runtime dependencies. With Playwright installed separately, run `node tests/browser.cjs <site URL>` to check the built preview.

## How it was made

OpenAI Codex (GPT-6) researched the sources and implemented the data, exercises and browser preview. The typography, page ornament and favicon were designed in code. The repository bundles original educational copy and individual attested lexical items. Token totals were unavailable.
