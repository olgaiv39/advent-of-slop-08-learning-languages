# The Language of Arrakis

*What gets lost in the subtitles?*

[Enter the archive](https://olgaiv39.github.io/advent-of-slop-08-learning-languages/) · [Advent of AI Slop, Day 8](https://advent-of-slop.quesma.com/day/8/) · [The Architecture of Power](https://olgaiv39.github.io/advent-of-slop-12-philosophers-fighting/)

![The archive at dusk with the opening translation exercise](public/preview.png)

The Language of Arrakis is an independent educational fan project about the words of *Dune*. Guess the intent behind an idiom, then follow the language of water, ritual and authority through six collections. The searchable archive contains 75 source-linked entries and 38 questions. In two reading folios, familiar words take the place of translated cues. *Without Subtitles* closes with a downloadable PNG field report about this learning sample.

| Lexicon | Progressive reading |
| --- | --- |
| ![Searchable dictionary and a source-linked entry](docs/lexicon.jpg) | ![Reading folio with a recalled glossary cue](docs/reading.jpg) |

## Read, study and revisit

- Browse **Before the Cinema**, **The Desert**, **Faith and Prophecy**, **The Language of Power**, **Lost in Translation** and **Beyond Arrakis**.
- Open a word to see its context, related terms and source evidence. Review a meaning from memory or choose a question.
- Return to the **Field Journal** for scheduled reviews, optional practice and collection progress. Progress, the current exercise and language preferences stay in your browser. Use the journal’s reset to clear your study history.
- Choose English, Polish or Russian with the language switcher or `?lang=en`, `?lang=pl` or `?lang=ru`. The archive opens with introductory material. The spoiler setting can include Part Two and equivalent novel context.

## Sources and scope

Frank Herbert’s literary glossary and David J. Peterson’s published production records are the core sources. Jessie Peterson (credited as Jessie Sams on some materials) co-authored the common-expression sheet and worked on the film language. Read the [methodology and source notes](METHODOLOGY.md) or download the [versioned vocabulary and exercise dataset](https://olgaiv39.github.io/advent-of-slop-08-learning-languages/data/arrakis.json). The full dataset and individual external sources can contain plot details.

References distinguish established forms, film production variants, real-world parallels and editorial interpretations. The reading passages are original teaching exercises with verified word substitutions. The challenge describes performance on its own sample of vocabulary and interpretation.

## Development

Use the Node version in `.nvmrc` and the pinned pnpm version.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm dev
```

The build produces `dist/`, including `dist/data/arrakis.json`. GitHub Actions publishes `main` to GitHub Pages. Run `node tests/browser.cjs <site URL>` with Playwright available to exercise the built site. The app has no runtime dependencies.

OpenAI Codex (GPT-6) researched and implemented the experience. The archive landscape and folio are original OpenAI ImageGen artwork. The interface and PNG report are rendered in code. Token totals were unavailable.

## Docker

Run `docker compose up --build` to serve the production build locally. See the [Docker guide](docs/docker.md) for the port, development and validation commands.
