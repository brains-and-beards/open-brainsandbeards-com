Browser tests build the Astro site and start a production preview on port 4322.
Playwright stops the preview after the run. This keeps development updates from
interrupting tests. Tests use Google Chrome and Playwright's WebKit and Firefox
browsers. Install the latter once:

```sh
npx playwright install webkit firefox
npm test
```

Set `PLAYWRIGHT_BASE_URL` to test an already running server instead, for example
`PLAYWRIGHT_BASE_URL=http://localhost:4321 npm test`. This skips the build and preview.

CI builds the site once and shares `dist-astro` with browser tests and Lighthouse.
It sets `PLAYWRIGHT_SKIP_BUILD=1` so Playwright only starts the preview server.
You can use the same flag locally after running `npm run astro:build`.

The suite covers desktop Chrome
and mobile widths in Chrome, WebKit, and Firefox: arrows, keyboard controls,
desktop pagination, mouse dragging, Chrome touch swipes, and mobile touch taps.
It checks multiple complete laps in both directions, reversing direction, and
mobile track height matching the selected quote. Quick interrupted swipes and
lost pointer capture must also return to an exact slide boundary. Transitions are checked as soon
as they settle so tests catch interactions before the delayed loop reset.

Image tests cover source selection on the homepage and subpages, source resolution
limits, retina phones, loading priorities, and blog image alignment. Run just these
checks with `npm test -- responsive-images`.

Layout checks cover the homepage, projects section and redirect, case study,
About page, blog listing, and a rich-content blog article. They check responsive
columns, image/text order, containment, spacing, reading widths, navigation,
footer, typography, and key colours. Run them with:

```sh
npm test -- layout.spec.ts
```

These are geometry and CSS assertions, without content-sensitive screenshot
baselines. They inspect the rendered cards rather than fixing blog titles, team
size, related-post identities, row counts, or page heights. Blog images and authors
remain optional. A stable existing article exercises rich content independently
of whichever post is newest. Narrow and tablet widths are additionally checked
in desktop Chrome. Story tests derive pagination expectations from the rendered
archive and verify unique IDs across pages rather than a fixed story total.

On macOS, request escalated execution before running browser tests through Codex,
as required by `AGENTS.md`.
