# Main page layout review

Reviewed the local development site on 2026-12-23 in Chrome at 1440 × 1000 and
390 × 1000 using `helper-scripts/preview-main-layouts.cjs`.

[Screenshot gallery](/tmp/brains-layout-review/index.html) (local,
temporary output; regenerate with the command below).

The projects index redirects to `/#projects`. Test its redirect separately and
cover its visual layout on the homepage rather than maintaining duplicate baselines.
ManoMano and the GraphQL component-testing article represent the two detail templates.

## Shared elements

| Element | Important layout and styling checks |
| --- | --- |
| Navigation | Logo and links share a desktop row; Hire us remains distinct. Mobile shows the logo and menu button. Capture the open mobile menu too: links and close button must fit without overlapping. |
| Typography | Recoleta headings and Neutrif body text load before screenshots. Preserve heading hierarchy, line height, and readable wrapping. |
| Colours | Brand yellow `#ffde1a`, dark text `#2d2d2d`, light grey `#fafafa`, and pale testimonial backgrounds `#f5f4eb`. |
| Containers | Content stays centred on desktop, with consistent mobile gutters. No horizontal page scroll, clipped headings, or overlapping text and images. |
| Calls to action and footer | Buttons retain padding, radius, contrast, and visible labels. Footer columns reflow within mobile width. Capture footer separately so upper-page content changes do not invalidate it. |

## Home — `/`

| Priority | Region | Checks |
| --- | --- | --- |
| High | `.homepage-hero` | Desktop copy on the left, illustration on the right, badge clear of both. Mobile order: heading, illustration, paragraphs, CTA; centred copy and no duplicate visible hero illustration. Preserve the full yellow background. |
| High | `.homepage-trusted-by`, `.homepage-client-logos` | Logos retain proportions and even spacing without stretching or colliding when wrapped. |
| High | `.homepage-references` | Pale background, legible quote, portrait and attribution. Arrows stay outside text. Check the shortest and longest quote to catch clipping and height problems. |
| Medium | `.homepage-services` | Four aligned service columns on desktop, stacked on mobile. Icons have comparable visual sizes, and Read more links align on desktop. |
| Medium | `.homepage-ai-stand`, callout | Centred heading and constrained copy, distinct white AI section, generous section spacing, and intact callout illustrations. |

## Projects — `/#projects` (also reached through `/projects/`)

| Priority | Region | Checks |
| --- | --- | --- |
| High | `.project-card--featured` | ManoMano copy left and image right on desktop; image above copy on mobile. Logo, heading, description, and story link remain separated. |
| High | `.featured-projects` | Femtasy and Lokalportal occupy two equal columns on desktop and one column on mobile. Their image boxes align and preserve artwork proportions. |
| High | `.more-projects`, `.project-card--compact` | Desktop rows use a small image beside copy. Mobile rows become full-width image-over-copy cards. The secondary heading is intentionally hidden on mobile. |
| Medium | Project section as a whole | Six cards, consistent gaps and logo heights. Direct navigation to `/projects/` lands at the project heading, rather than leaving it hidden above the viewport. |

## Single project — `/projects/manomano/`

| Priority | Region | Checks |
| --- | --- | --- |
| High | Page heading and `.big-part-yellow` | Centred title/subtitle; large hero artwork crosses the yellow/light-grey boundary. Mobile scales the artwork without cropping or stretching. |
| High | `#case-study` copy | Centred reading column with a 600px desktop maximum; mobile has 20px side margins. Paragraphs, lists, and section headings keep consistent spacing. |
| High | `.testimonial` | Portrait centred above the quote and across the background transition. Rounded portrait corners, centred quote and attribution, and no clipped text. Current portrait images can have unequal width and height: require a square crop only if a true circle is the intended design. |
| Medium | `.outcome-image`, `.final-testimonial`, callout | Outcome image stays within its column. Final testimonial meets the callout without an accidental extra bottom gap. |

## About us — `/about-us/`

| Priority | Region | Checks |
| --- | --- | --- |
| High | `.hero-grid` | Text left, founders photo right on desktop; text above photo on mobile. Anchor links wrap without colliding. Preserve photo crop and yellow section padding. |
| High | `.people-grid` | Two columns on desktop, one on mobile. Within each card the portrait remains beside the bio, including mobile. Consistent portrait sizes, dividers, and gaps; careers card retains its yellow border. |
| Medium | `.story-grid`, `.three-columns`, `.name-grid` | Multi-column sections stack in a readable order. Trait icons, headings, and body text align. |
| Medium | `.video-grid` | Two video slots on desktop, stacked on mobile; preserve embed aspect ratio and space even when external video content is unavailable. |
| Medium | Team quote and `.cta-grid` | Cream background and divider remain visible. Quote and CTA reflow without squeezing copy or buttons. |

## Blog — `/blog/`

| Priority | Region | Checks |
| --- | --- | --- |
| High | Header and `.header-subtitle` | Centred title; three illustrated categories across desktop and stacked on mobile, with aligned icons and labels. |
| High | `.first-post-big` | Featured image left and narrow title/author column right on desktop; image above title/author on mobile. Image overlaps the yellow boundary. Long titles remain fully visible. |
| High | `#posts-list` | Three columns at the reviewed desktop width, one on mobile. Thumbnail boxes have consistent 8:5 crops. Desktop titles clamp to two lines; mobile titles expand naturally. Author and date rows align. |
| High | `#load-more` | Desktop numbered pagination has joined borders and a visible current state. Mobile hides page numbers and stacks Newer/Older controls. Disabled styling remains distinct. |
| Medium | Contact form | Fields and submit button fit the container, retain spacing, and do not overflow on mobile. Do not submit a real message in layout tests. |

## Single blog post — `/blog/component-testing-with-graphql/`

| Priority | Region | Checks |
| --- | --- | --- |
| High | Heading/date and `.main-blog-image` | Long title wraps cleanly with room for the date. Centred hero crosses the yellow boundary, preserves its aspect ratio, and stays within the viewport. |
| High | `.blog-body > .narrow-column` | Centred desktop article column with an 800px maximum; readable mobile gutters. Check paragraph rhythm, heading spacing, lists, blockquotes, and link underlines. |
| High | Code and rich content | Code panels scroll internally rather than widening the page. Inline code wraps. Images remain contained. Use additional existing article fixtures for tables and videos absent from this article. |
| Medium | `.written-by-container`, `.estimateProject` | Centred author portrait and attribution. Course banner keeps copy and form readable; decorative side illustrations hide on mobile. |
| Medium | `.more-stories` | Two related cards sit side by side on desktop and stack on mobile with consistent image and title spacing. |

## Suggested Playwright coverage

1. Start with section screenshots for the high-priority regions, plus one shared
   navigation/footer set. Section baselines are easier to review than very tall
   full-page diffs.
2. Pair screenshots with geometry checks: expected row/column relationships,
   element containment, non-overlap, and no horizontal document overflow. Use
   small tolerances for subpixel rounding rather than exact page coordinates.
3. Use the existing 1440px desktop and 390px mobile projects. Add geometry checks
   at 320px and 768px; exercise breakpoint edges at 690/691px, 760/761px for About,
   and 1199/1200px for desktop layout changes. Only 1440px and 390px were visually
   reviewed here.
4. Wait for fonts, decoded images, and relevant React hydration. Scroll lazy-loaded
   sections into view. Freeze random hero/portrait selection, settle counters,
   disable animation, hide the Astro toolbar, and give external embeds a stable
   placeholder or mask for screenshots. Keep separate assertions for embed sizing.
5. Generate and review baselines in one consistent browser/OS environment.
   Keep cross-browser geometry assertions separate from pixel comparisons.

The existing suite already covers the projects redirect and card presence, carousel
interactions, About portrait behaviour, responsive image sources and proportions,
code blocks, and animated trust-bar values. Extend those checks where appropriate.

## Observed results and reproduction

All 12 route/viewport captures reported loaded fonts, no broken images, and no
horizontal document overflow. The existing `check-layout-findings.cjs` helper
also passed its four desktop/mobile checks for a visible featured-post link and
centred, rounded testimonial portraits. Its portrait check does not require equal
width and height. These results do not replace reviewed screenshot baselines.

Run outside the macOS Codex sandbox, following the repository's approval rule:

```sh
node helper-scripts/preview-main-layouts.cjs /tmp/brains-layout-review
node helper-scripts/check-layout-findings.cjs
```

The preview helper writes `index.html`, full-page screenshots, section screenshots,
and `layout.json` into the output directory. No new Playwright tests or screenshot
baselines were added as part of this review.
