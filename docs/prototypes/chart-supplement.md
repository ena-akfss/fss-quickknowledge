# Prototype: stable Chart Supplement links

Status: **works on one real edition plus a simulated edition change.** It hasn't been tested across two real editions yet.

## What the FAA files looked like

The owner provided `CS_AK_20261029.pdf`: one combined 533-page Alaska PDF, effective 0901Z 29 OCT 2026 to 0901Z 24 DEC 2026. This was not the Digital Chart Supplement zip of single-page PDFs plus the XML search file that the brief describes. So this prototype finds page ranges from the PDF's own text instead of the XML.

The 2021 XML first-page-only issue couldn't be checked, because no XML file was available. The approach here doesn't depend on that XML.

## Method

1. Run `pdftotext -layout` over the PDF and find airport-directory headers. These are lines like `TED STEVENS ANCHORAGE INTL (ANC)(PANC) ... UTC–9(–8DT) N61º10.45´ W149º59.89´`, with the longitude sometimes wrapped onto the next line.
2. Work out each entry's page range in two independent ways and compare them:
   - **Continuation markers:** if the entry is the last one on a page that ends with "CONTINUED ON NEXT PAGE", and the next page starts with "CONTINUED FROM PRECEDING PAGE", the entry continues.
   - **Next header:** the entry runs until the next entry's header.
3. Split those pages to `charts/<location id>.pdf`. Check that page 1 of each split file contains `(<FAA ID>)`.
4. Compare each Chart Supplement header position with NASR coordinates.
5. Store the edition's dates and sha256, plus each location's page range, in `data/generated/chart-supplement/index.json`. The deploy workflow only publishes PDFs from the edition whose hash matches the approved index.

## Results (Phase 1 sample, 107 locations)

| Check | Result |
| --- | --- |
| Directory entries found | 497 |
| Sample locations indexed | 97 |
| Multi-page entries | 11, all two pages (ANC 53–54, MRI 50–51, LHD 48–49, EDF 111–112, FRN 75–76, HOM 135–136, CSR, BLG, 52Z, 9AK3, ANN). The two page-range methods agree on all 11. |
| Split files whose first page has the right header | 97 of 97 |
| Coordinates vs NASR | All within 0.005 nm |
| No directory entry | HNE (RCO), POR and IEC (weather sites), 4AK5 and 95AK (private strips not listed), plus 5 still unmatched |
| Size | 97 files, 5.3 MB (about 55 KB per location) |

ANC was checked by hand. The next page (55) begins with the separate ANCHORAGE VOR/DME navaid entry, so ANC really does end on page 54.

## Edition change (simulated)

No second real edition was available, so `scripts/simulate-edition-change.ts` builds a synthetic edition B from the real edition A. It:
- removes two front-matter pages, which shifts every directory page by -2;
- removes the page holding Kulik Lake (LKK) to simulate a dropped entry;
- labels the result effective 2026-12-24 to 2027-02-18.

The synthetic PDF stays in a scratch folder and is never published.

| Check | Result |
| --- | --- |
| Paths kept across editions | 96 of 96: same `charts/<id>.pdf` |
| Pages moved | 96 of 96: each split file still starts with its own header |
| Dropped entry | `kulik-lake` reported missing in edition B |
| Expired edition | `chartState()` returns `expired` once the expiry date is reached. The Home page and detail panel then warn (unit tested). |

Still to confirm with a real second edition, from the Dec 24, 2026 download:
- Do header formats or page furniture change between editions?
- Does the FAA publish the combined Alaska PDF at a predictable link? `scripts/fetch-faa.ts` assumes a `CS_AK_YYYYMMDD.pdf` link on the Digital Chart Supplement page.

## Fallback if the automation fails

If the FAA stops offering a combined Alaska PDF, or the link can't be discovered, there are two options:
1. Keep the same `charts/<id>.pdf` paths but fill them from the DCS zip's single-page PDFs, using the XML for page lists. This needs a check of the multi-page issue.
2. Make `charts/<id>` a small redirect page to the FAA's current URL for that entry. This avoids hosting, but each edition's URLs still have to be found, and it depends on FAA URLs that change.
