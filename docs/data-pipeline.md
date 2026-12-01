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

## Updates

`.github/workflows/update-data.yml` runs every Thursday and on demand:
1. It downloads the current NASR CSV and the Chart Supplement Alaska PDF.
2. It regenerates `data/generated/`, validates the result and writes the review report.
3. It opens a pull request.

If any step fails, nothing is committed and the site keeps its last good data. Pages show data dates and warn when the Chart Supplement edition has expired.

The FAA link discovery in `scripts/fetch-faa.ts` is **untested**: the development sandbox can't reach faa.gov. Confirm it on the first manual run of the workflow.
