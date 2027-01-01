# Development

**CI profile** Interactive

Use Node from `.nvmrc` and pnpm from `package.json` (pnpm@11.5.2). Install dependencies with `pnpm install --frozen-lockfile`. Use `pnpm dev` for local work and `pnpm build` for the production bundle. The build already includes the TypeScript check.

## Checks

- `pnpm run test`

CI validates the compiled HTML, repository-relative entry assets, Advent badge and social preview. Browser checks use Playwright 1.58.2 and the hosted Ubuntu Chrome build (the runner version is logged) at the GitHub Pages repository subpath. Browser checks cover 1440 × 900 and 390 × 844.
- `ARRAKIS_CAPTURE=1 ARRAKIS_CHROMIUM="$CHROME_BIN" node tests/browser.cjs "$url"`

To run the smoke test locally, install `playwright@1.58.2` with npm in a temporary directory, run its `playwright install chromium`, and set `NODE_PATH` to that directory’s `node_modules`. Build the site, copy `dist` into a directory named `advent-of-slop-08-learning-languages` under the HTTP server root, and run `node scripts/ci-browser.cjs http://127.0.0.1:4173/advent-of-slop-08-learning-languages/`. Set `VITE_SITE_URL` to the canonical Pages URL when building for release.

## Review and release

Open a pull request targeting main. Initial topic-branch pushes run the build and model checks. Full browser checks run on pull requests, manual CI, deployment builds and reruns of topic-branch CI. CI evidence is attached to the workflow run. Use the manual CI audit input when reviewing pnpm advisories.

The owner merges after review. Publish runs the shared validation, uploads the tested artifact and deploys from main. The dependent verification job checks the expected release SHA and critical asset hashes after a bounded propagation period. If live verification fails after deployment succeeded, inspect the Pages URL and release marker in the verification log before retrying Publish. Checkout and validation use read-only permissions. The production URL is [The Language of Arrakis](https://olgaiv39.github.io/advent-of-slop-08-learning-languages/).

The practice UI and answer handlers share the displayed-question contract. A review
credits one answer on its owning lesson or journal screen. Exam feedback must be
advanced before another answer is accepted. The journal reads both legacy V1 keys. The first successful save migrates to
`arrakis-journal-v2`, which stores the full archive and review state in one
localStorage record. The original V1 keys are left untouched. Migration checks
both legacy bytes and the absence of the new key before committing. Later saves
check only the authoritative V2 record.

If a write is rejected, a complete same-tab recovery copy with the exact source
record can be saved to sessionStorage. If a later read fails, a previously
verified record can still serve as the source for that copy. Reload can restore that state and show
that a retry is still due. Retry commits the snapshot rather than replaying
answers. A changed or deleted source blocks recovery, and loading saved
progress requires confirmation before releasing the recovery copy. Malformed
and newer records are preserved. An inherited answered attempt with missing
review history is reported without synthesizing counts or due dates.

One localStorage record prevents mixed commits. The browser does not guarantee
atomic compare-and-write between tabs. If both stores are unavailable or the tab
is closed, uncommitted changes may be lost and the last durable state remains
coherent.

The location coordinator renders Back and Forward after either a popstate or
hashchange event. It applies the URL language and ignores duplicate events for
the same URL. Restoring a visible question does not credit another answer.
