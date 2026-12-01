# Quick Knowledge

**Unofficial study aid. Not for operational use.**

A static study site for new Alaska Flight Service trainees. It covers locations, terrain and common bush aircraft. See `docs/PROJECT_BRIEF.md` for the spec and `CLAUDE.md` for the rules, decisions and commands.

## Local setup

Requires Node 22 and, for Chart Supplement processing, `pdftotext` (poppler-utils).

```bash
npm install
QK_BUILD=preview npm run build
npx vite preview
```

Chart Supplement pages are not stored in git. To include them locally, run `npm run data:charts -- --pdf <CS_AK_YYYYMMDD.pdf> --split public/charts` before building.

## Data and review

- `docs/data-pipeline.md` covers where the data comes from and how updates flow.
- `reports/review-report.md` is the current review list, grouped by study area.
