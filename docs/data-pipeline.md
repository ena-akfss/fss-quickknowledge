# Data pipeline

```
data/input/core-locations.csv   unverified list of which locations to include (never published)
        │  npm run data:match
        ▼
data/manual/locations.json      hand-maintained: id, study area, cue, display name, status, accepted match
data/generated/nasr/*.json      Alaska subset of FAA NASR (APT_BASE, LID, NAV_BASE, AWOS, WXL_BASE, COM), no frequencies or phones
data/generated/locations-faa.json  FAA fields for each matched location (codes, FAA name, type, position, sources)
data/generated/match-report.json   flags and candidates for review
data/generated/chart-supplement/index.json  page ranges per location for the current edition
        │  npm run data:build  (QK_BUILD=public|preview)
        ▼
public/data/locations.json, meta.json   what the site loads (not committed)
public/charts/<id>.pdf                  split Chart Supplement pages (not committed)
```

## Matching rules

1. Look up the hint code in NASR airports. Accept it when the hint name matches the FAA name or city (score ≥ 0.6). City/facility hints such as "Wasilla/Lake Lucille Seaplane" are scored part by part, and type words like "Seaplane" are compared with the facility type.
2. If the code isn't an airport, look in AWOS/ASOS, WXL weather reporting locations, navaids and communications outlets. These records are marked `non_airport`.
3. Search every Alaska airport by name. If another airport matches the name better than the hint code does, flag `better_name_match`. This caught `20K`, which should be `2OK`.
4. Flags marked **blocking** put a record on the review list. The public build withholds it even if it was approved.
5. Each Chart Supplement entry's coordinates are compared with NASR, as a second FAA source.

## Chart Supplement pages

Each location's pages are published at `charts/<location id>.pdf`, a path that never changes. 337 of 353 locations have an entry; weather stations, radio outlets and unlisted private strips don't.

**Storage.** The PDFs are not in git. Each edition's pages are zipped and attached to a GitHub Release named `chart-supplement-<effective date>`. A new zip, `charts-<date>-<hash>.zip`, is added whenever the set of pages changes. The page index (`data/generated/chart-supplement/index.json`, committed) records the edition's dates and the PDF's sha256. It also records the exact zip (`edition.bundle`: release tag, asset name and sha256). One edition is about 20 MB, so many editions fit easily within release and Pages limits.

**When a new edition is published:**

1. **Daily check** (`.github/workflows/update-data.yml`, 14:17 UTC): it downloads the edition that is in effect today.
2. **New pages:** if the edition or the set of locations changed, it splits the pages, uploads the zip to the edition's release, writes the bundle into the index, and opens a pull request.
3. **Review and merge:** check `reports/review-report.md`, then merge. Merging to `main` runs `.github/workflows/deploy.yml`, which downloads the zip named in the index, checks its sha256, and publishes the pages at the same paths, replacing the old edition.
4. **Until it's merged:** the site keeps the previous edition, and Home and each detail panel warn once its expiry date passes.

If a deploy runs before any zip exists, it splits the current FAA edition directly, but only if that PDF matches the approved sha256.

## Terrain features and airways

- `data/manual/terrain.json`: which features to study, with kind, display name, the GNIS names to search, a map frame to narrow the search, the AAWU spelling, and status. Optional `gnis_id` (an ambiguous name) or `nasr_faa_id` (an airstrip GNIS doesn't list).
- `npm run data:terrain -- --gnis <DomesticNames_AK.txt> [--ne-dir <dir>]` writes `data/generated/terrain/features.json`: position, source and check date for each feature, river lines (Natural Earth), elevations (Natural Earth peaks, or AWS Terrain Tiles, rounded to 100 ft), and a `problems` list for anything it couldn't resolve. It is run by hand when the list changes. GNIS changes rarely.
- `npm run data:nasr` also writes `data/generated/nasr/airways.json` (Alaska low-altitude airways: point identifiers and positions only).
- `npm run data:build` writes `public/data/terrain.json` (approved features only in the public build) and `public/data/airways.json` (empty publicly until the layer is approved in `data/manual/terrain-layers.json`).

## Aircraft drawings

1. `data/aircraft/source/candidates.json` lists the vetted three-view drawings from Wikimedia Commons. Each entry records the license and author from the file page. Only public-domain and CC BY/BY-SA files are listed.
2. Download the files by hand from their pages. Commons refuses automated downloads from the build environment.
3. Run `npm run aircraft:import -- --dir <folder>`. It copies matching files to `data/aircraft/source/<aircraft id>--<n>.<ext>` and records them in `manifest.json` with the check date.
4. Add crop and erase boxes for each view to `data/manual/aircraft-views.json`. Optional per view: `threshold` (grey level, %), `keep` (drop blobs smaller than this share of the largest, which clears labels and neighbouring views), `rotate` (degrees clockwise: top views nose down, front views fin up) and `bold` (thicken hairline SVG drawings). For an SVG source, a file-level `_hide` lists element ids (propeller arcs, ground lines) hidden before rendering, which is cleaner than erasing where they cross the drawing. Other keys starting with `_` are notes.
5. Run `npm run aircraft:trace` (needs ImageMagick and potrace), then check every tracing against the source drawing and its printed dimensions.
6. `npm run data:build` copies the drawing and its tracings to `public/aircraft/`. That folder is not committed.

`npm run validate` checks:
- every drawing's license, source page and check date;
- that every feature tag has a source;
- that an approved aircraft has a verified designator.

## Updates

`.github/workflows/update-data.yml` runs daily and on demand:
1. It downloads the current NASR CSV and the Chart Supplement Alaska PDF.
2. It regenerates `data/generated/`, validates the result and writes the review report.
3. It opens a pull request.

If any step fails, nothing is committed and the site keeps its last good data. Pages show data dates and warn when the Chart Supplement edition has expired.

The FAA link discovery in `scripts/fetch-faa.ts` is **untested**: the development sandbox can't reach faa.gov. Confirm it on the first manual run of the workflow.
