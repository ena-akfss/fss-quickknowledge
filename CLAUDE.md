# Quick Knowledge

Static GitHub Pages study site for new Alaska Flight Service trainees. The full spec is `docs/PROJECT_BRIEF.md`. Every page and printout shows: **"Unofficial study aid. Not for operational use."**

## Content rules (brief section 2, non-negotiable)

1. Public information only. Nothing internal.
2. Every published fact, image and map layer traces to a public source. Each record stores its source link and the date it was checked.
3. `data/input/core-locations.csv` (the appendix) only says which locations to include. Its names, codes and study areas are unverified hints, not sources. The build never reads it.
4. Never request, use or add training materials.
5. Exclude internal procedures, phone or dial information, facility agreements, and test content or scoring.
6. Frequencies are not study items. Keep them out of site data, cards and quizzes. The hosted Chart Supplement pages cover lookup. The owner confirmed it is fine to host those unmodified public FAA pages.
7. Write weather and terrain text fresh from public references.
8. Use only public-domain or reuse-licensed images and map data. Store the author, license and source, and show any required credit.
9. Never invent a code, coordinate, cue, aircraft fact or source. Anything unverified goes on the review list.

Review: Liam approves content. Statuses are `draft`, `approved` and `needs_review`. Preview builds show drafts with a badge, and the public build includes approved content only (one owner exception: traced draft aircraft, see Aircraft). Automated data changes arrive as pull requests and are never published directly. Don't push, publish, enable Pages or create remotes without asking.

## Key decisions

- **Stack:** Vite, TypeScript, Preact, MapLibre GL JS 6 (D3 for printable maps later), with hash routing and `base: "./"` so the site works under any Pages subpath. Data scripts run with `tsx` on Node 22. Chart Supplement parsing needs `pdftotext` (poppler-utils).
- **Data split:** `data/manual/` is hand-maintained (IDs, study area, cue, display name, status, accepted match). `data/generated/` is regenerated from FAA data and never edited by hand. Scripts only add new manual records and never overwrite manual fields.
- **IDs** are permanent slugs taken from the hint name when a record is created, such as `ted-stevens-anchorage-international`. Validation fails if a committed ID disappears.
- **Matching:** pinned by NASR site number (airports) or dataset key (AWOS, WXL, COM, NAV). ICAO codes come only from NASR `ICAO_ID`. Codes are never built from "PA" plus the FAA ID.
- **Co-located facilities** ("X & Seaplane", "& Heliport") form one study location, per the owner.
- **Cues** must not contain the full name or a code. Word overlap is allowed, per the owner. The shared list and per-location assignments live in `data/manual/cues.json`, and text and assignment are approved separately. Claude drafts them from map position (`data/manual/cue-regions.json`, `npm run cues:propose`). Liam approves them.
- **Study areas:** approving a record approves its study-area assignment, so the public build shows the area code. Area names stay hidden publicly until they are checked against a public weather reference (`data/manual/study-areas.json` status). A location unusually far from the rest of its area (more than max(150 nm, 3 × the area's median distance)) gets a blocking `study_area_far` flag.
- **Tiers:** each location is `primary` or `secondary` ("supplementary" in the UI), stored as `tier` in `data/manual/locations.json`. Primary means the owner selected it (the identifiers in section 6 of the owner's own study guide). The guide itself is never stored in the repo and none of its text is used. Supplementary locations are hidden by default on the map, in flash cards and quizzes, and on printouts, with a switch to include them.
- **Map:** the options side panel (left on desktop, bottom sheet on narrow screens) holds layers (topographic shading from AWS Terrain Tiles via MapLibre `color-relief` and `hillshade`, on by default), supplementary locations, flat or globe view, and study area and facility type filters. The map can't zoom out or pan beyond Alaska plus padding (`ALASKA_MAX_BOUNDS`, and a min zoom recomputed on resize).
- **Motion:** page changes cross-fade with the View Transitions API, or fade in where it's unsupported. Flash cards flip in 3D (`.fc-inner`, with the back rendered only once revealed). All motion is off under `prefers-reduced-motion`.
- **Index cards:** `src/print/IndexCards.tsx` prints the current deck on letter paper at 3, 4, 6 or 8 cards per page (one column or two). Fronts (names) and backs (identifiers) alternate pages. The grid is centred, and backs print in the mirrored column, so they line up under a long-edge duplex flip. A test checks the positions.
- **Owner decisions:** a match the owner confirms is stored with `match.method: "manual"`, which resolves code and name questions. Locations the owner removes get `status: "excluded"`: the id is kept so it is never reused, and they are never published. Open questions for Liam live in `docs/OPEN_QUESTIONS.md`.
- **Forecast zones on the map:** `data/manual/forecast-zones.json` holds the 25 AAWU area forecast and AIRMET zones, traced from the owner's screenshot of the AAWU AIRMET map. Boundary lines were detected in the image, regions labelled by the study locations inside them, and edges simplified with TopoJSON so shared borders stay identical (`scripts/trace-forecast-zones.ts`). They're approximate, but 337 of 353 locations fall inside their own area's zone, and a test checks this. The screenshot isn't stored. The layer is on by default with a switch, and hovering an area away from pins shows its name.
- **Icons:** Font Awesome Free (icons CC BY 4.0), rendered as inline SVG by `src/components/Icon.tsx`. The credit is on the Reference page.
- **Practice sources:** study areas use a two-list picker (`DualList`: select on the left, Add moves them right, Remove moves them back). A custom set (`CustomSet`: search by name or identifier, then "Add to set") is stored in practice settings and used exactly as chosen.
- **Page transitions:** the app shows a "Loading…" screen between pages. It fades in, the page swaps, then it fades out when the page calls `usePageReady`/`signalPageReady`; the map waits for its first idle frame. Panels and modals animate in and out (`usePresence`).
- **Study area display:** the name comes first, with the code faded beside it as a reference ("Cook Inlet and Susitna Valley (AB)", `src/components/AreaName.tsx`). Lists are sorted by name.
- **Chart Supplement preview:** the detail panel opens a modal (`src/components/ChartModal.tsx`, a native `<dialog>`) that renders the location's PDF pages with pdf.js, loaded on demand, so the preview works the same on iOS. An "Open in new tab" link opens the PDF itself, and Esc closes only the modal.
- **Section 6 additions:** rows added at the owner's request are appended to `data/input/core-locations.csv`, with review note "added from owner's section 6 list".
- **Duplicate names:** when two locations share a display name, the site adds the town (`label`, e.g. "Island Lake (Kenai)").
- **Practice:** flash cards use Leitner spaced repetition (`src/lib/progress.ts`). Missed cards return 3 cards later and are due again the same day. Progress lives in browser storage, with JSON export and import (merge keeps the most recently practised card). Keyboard: Space flips; 1, 2 and 3 rate.
- **Printable maps:** D3 Alaska Albers projection, with an overview sheet plus inset sheets per area (`data/manual/print-layouts.json`, which also holds hand-set label offsets). Label placement (`src/print/layout.ts`) is greedy with retries and local repair. Tests assert no overlaps, crossings or unplaced labels for every AB sheet. Outliers more than 150 nm away are listed, not drawn. Shaded relief (`src/print/relief.ts`) is rendered in the browser from AWS Terrain Tiles (Terrarium PNG, CORS-enabled), reprojected per sheet with a pale tint and hillshade. Every sheet prints the required terrain attribution. Without tiles, sheets print plain. Water, lake, range and peak names (`src/assets/geo-labels.json`, built by `npm run data:geolabels` from Natural Earth) are placed after the location labels and never cover them. Natural Earth has no Kenai or Talkeetna Mountains: smaller features would need USGS GNIS.
- **Map hover tag:** with a mouse, hovering near a pin shows its name and FAA ID at the cursor, and clicking opens the detail panel. The tag is extra only, because touch has no hover, and quiz maps never show it.
- **Chart Supplement:** pages are split per location to `charts/<location id>.pdf`, a path that never changes between editions. The page index (`data/generated/chart-supplement/index.json`) is committed. The PDFs are not committed: each edition's pages are a zip on a GitHub Release (`chart-supplement-<effective>`), named in the index (`edition.bundle`) with its sha256. The daily `update-data` workflow builds the zip and opens a PR when the edition or the page set changes. `deploy` (on push to main, or manual) publishes exactly that zip. See `docs/data-pipeline.md`.
- **Layout breakpoints:** 1024 px and wider gets a collapsible sidebar and a right detail panel. 768–1023 px gets a top bar, a menu drawer and a bottom sheet. Under 768 px gets bottom navigation and a bottom sheet. Short, wide screens (phones in landscape) get the drawer and a side panel. Touch targets are at least 44 px.
- **Basemap:** Natural Earth 1:10m (public domain) via `world-atlas`, clipped and shifted so the Aleutians are continuous across 180°.
- **Terrain (Phase 4):** `data/manual/terrain.json` says which features to study (passes, peaks, ranges, bays and sounds, lakes, rivers, and AAWU weather place names, which are the non-airport names on the AAWU Area Forecast and AIRMET reference maps). Positions come from USGS GNIS (`npm run data:terrain -- --gnis <DomesticNames_AK.txt>`), pinned by `gnis_id` when a name is ambiguous, or from NASR by `nasr_faa_id` for airstrips GNIS lacks. Names that can't be resolved go on the review list (`needs_review`), never guessed. River lines come from Natural Earth. Peak elevations come from Natural Earth where it names the peak; otherwise, and for passes, they're sampled from AWS Terrain Tiles and shown as "about", rounded to 100 ft. Explore facts are computed only from this data (elevation, AAWU name, approximate study area, distance and direction from the nearest primary locations). No descriptive text is written until Liam approves sources. Features are drafts until `npm run approve -- --terrain --all-clean` (or `--ids`).
- **Terrain page:** explore only (the owner removed Find it and Name it: tiles load too slowly when quizzes jump around). Tap a feature for its facts. 3D (MapLibre terrain on a separate `dem3d` source) loads only when 3D is chosen, with tilt, rotate, exaggeration (value shown), reset north, and the Alaska Range and Cook Inlet presets. Right-drag orbits (rotates and tilts) in 3D (`createAlaskaMap({ orbit: true })`). A dismissible hint box explains the mouse or touch controls. Study location pins are off by default on this page. Natural Earth names that duplicate a terrain feature are hidden. Feature markers are MapLibre markers: never give `.tf` (or any marker element) a `position`, which breaks MapLibre's absolute positioning and makes labels drift on zoom.
- **Airways:** low-altitude airways (V, T and colored) in Alaska from NASR `AWY_SEG_ALT` + `FIX_BASE`/`NAV_BASE`, positions only (no MEAs or courses), in `data/generated/nasr/airways.json`. The layer is gated by `data/manual/terrain-layers.json` (`npm run approve -- --airways`). Airspace shapes aren't in the NASR CSVs, so they wait for the FAA airspace download (Phase 6).
- **Aircraft (Phase 5):** `data/manual/aircraft.json` holds 25 types: the owner's 17, plus suggested Alaska types. Designators stay `unverified` until checked against FAA JO 7360.1, and approval needs a verified designator. Drawings are public-domain or CC BY/BY-SA three-views from Wikimedia Commons, vetted in `data/aircraft/source/candidates.json`. Downloaded files and their license, author, page and check date are in `manifest.json`. Commons blocks automated downloads here, so the owner downloads files and `npm run aircraft:import -- --dir <folder>` adds them. `npm run aircraft:trace` traces the views listed in `data/manual/aircraft-views.json` (crop and erase boxes in source pixels) with ImageMagick and potrace, into `data/aircraft/traced/<file>--side|top|front.svg`. SVG sources are rendered with Playwright first; a file-level `_hide` list hides construction lines (propeller arcs, ground lines) by element id. Where a drawing shows a structurally different model, `variant` holds a note with its source; per the owner it is public as a draft (Draft badge, "not yet checked") until `status` is `approved` with a check date. Tracings of CC BY-SA drawings stay CC BY-SA, with credit. Feature tags need a source each: `drawing:<file>` for what the drawing shows, otherwise FAA data. The Aircraft page has feature filters grouped by Wing, Engines, Landing gear and Tail (OR within a group, AND across; folded on phones), cards with the traced side view and a one-line summary, and a detail dialog (Side/Top/Front switch, a compact feature table with its source said once, previous/next and arrow keys). Per the owner, the public build also shows draft aircraft once they have a traced drawing, with the Draft badge and the unverified-designator mark. Review notes stay preview-only, and other drafts aren't published.
- **Owner notes recorded as hints** (each still verified against FAA data): AK0 is Jakes Bar, AK15 is Alpine Airstrip in Nuiqsut, and ADQ and KDK are separate airports.

## Commands

```bash
npm install
npm run dev                      # local dev server (needs public/data: run data:build first)
QK_BUILD=preview npm run data:build   # merge data, drafts included
npm run build                    # public build (approved only) → dist/
npm run build:preview            # preview build with draft badges
npm run typecheck && npm run validate && npm test
npm run test:e2e                 # Playwright; serves dist/ under /fss-quickknowledge/
```

Data update (manual, from FAA downloads):

```bash
npm run data:nasr -- --dir <unzipped NASR CSV folder>
npm run data:match -- --all      # every input row (without --all: the Phase 1 sample only)
npm run data:charts -- --pdf <CS_AK_YYYYMMDD.pdf> --split public/charts
npm run validate && npm run report    # → reports/review-report.md / .html
npm run approve -- --area AB     # after review; skips rows with open questions
npm run cues:propose             # draft cue assignments for new locations
npm run approve -- --cues --area AB   # approve an area's cue texts and assignments
npm run aircraft:import -- --dir <folder>   # add drawings downloaded from Commons (vetted list only)
npm run aircraft:trace           # trace side/top/front views (needs ImageMagick + potrace)
```

Terrain: download the GNIS Alaska file (https://prd-tnm.s3.amazonaws.com/StagedProducts/GeographicNames/DomesticNames/DomesticNames_AK_Text.zip), unzip it, then `npm run data:terrain -- --gnis <DomesticNames_AK.txt>`.

Other: `npm run charts:simulate -- --pdf <pdf> --work <scratch dir>` runs the edition-change test, `npm run data:basemap` rebuilds the basemap, and `npm run data:fetch -- --out <dir>` is the FAA download used by the Action.
