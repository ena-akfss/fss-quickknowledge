# Open questions

Questions waiting on Liam. Each has a suggested answer. Answer here (editing this file on GitHub works) or in chat. "Use the suggestions" is fine too.

Last updated 2026-12-02 (terrain added). FAA data: NASR cycle 2026-11-26.

## 1. Study areas I picked for two section 6 additions

| # | Location | Suggested area (nearest) | Note |
| --- | --- | --- | --- |
| 1a | Chandalar Lake (WCR) | FH North Slope of the Brooks Range | 63 nm from the middle of FH; FE is 127 nm |
| 1b | Nabesna (IBN) | AC Copper River Basin | 67 nm from the middle of AC |

Both are approved and live for now. Tell me if either belongs elsewhere.

## 2. Section 6 entries I can't verify in FAA data

| # | Entry | What I found | Suggested |
| --- | --- | --- | --- |
| 2a | Sutton (JVM / PAJV) | JVM is not in current FAA data (airports, navaids, weather, radio outlets or the identifier list) | Keep on the review list, hidden, and recheck each FAA cycle |
| 2b | Snowshoe Lake (LLK / PALK) | LLK is not in current FAA data. FAA has a different Snowshoe Lake, 5AK4, near Glennallen. | Same as 2a, or tell me if 5AK4 is the one |

## 3. Identifiers in section 6 that differ from FAA data

The site uses FAA's identifiers. These are differences between your guide and current FAA data, listed so you can correct the guide.

| Section 6 says | FAA data | Probably |
| --- | --- | --- |
| Deadhorse SSC | SCC (ICAO PASC) | Letters swapped in the guide |
| Golovin GVL | GLV (ICAO PAGL) | Letters swapped in the guide |
| Kuparuk UUK | UBW, UGNU-KUPARUK (ICAO PAKU) | Old or wrong code in the guide |
| Central PARL | CEM's ICAO is PACE | Old ICAO in the guide |
| Anchorage/Lake Hood PAHD | LHD's ICAO is PALH | Typo in the guide |
| Healy River HEAA2 | HRR, HEALY RIVER airport (ICAO PAHV) | HEAA2 isn't an FAA identifier; it looks like a non-FAA weather station ID. The site uses HRR. |
| Nabesna PABN, Port Alsworth PALJ, Slana PADT | FAA lists no ICAO code for IBN, TPO or DDT | Weather station IDs, not airport ICAO codes. The site shows only FAA's codes. |
| Dutch Harbor (PADU only) | DUT, UNALASKA (ICAO PADU) | Fine: the site shows DUT and PADU |

## 4. Study area names

The site now shows names first with the code faded beside them, like "Cook Inlet and Susitna Valley (AB)". I can't open the AAWU site from here, and the reference map PDF doesn't print area names, so I kept the names from your brief. Two differ from the headings in your guide:

- **JF:** the brief says "Southeast Coastal Waters"; the guide says "Coastal Waters".
- **FK:** the brief says "St. Lawrence Island and West Norton Sound"; the guide says "Lawrence Island and West Norton Sound".

Suggested: keep the brief's names unless the AAWU site says otherwise.

## 5. Exact forecast-zone boundaries (optional, lower priority now)

The map's study-area outlines are approximate: the outer edge is traced from your AAWU screenshot, and the lines between areas are drawn from the study locations. For the exact lines, save the zone data the AAWU page loads:

1. Open the AIRMET map page in Chrome or Edge.
2. Press F12 to open the developer tools, then open the **Network** tab.
3. Reload the page.
4. In the Network filter box, type `json`. If that shows nothing, try `geojson`, `zone` or `airmet`.
5. Click the request whose preview shows polygons or coordinates. Right-click it, choose **Open in new tab**, then save that page (Ctrl+S) and attach the file here.

## 6. Locations outside their area's traced zone

337 of 353 locations sit inside their own area's traced zone. Most of these 16 sit right on a zone border, where the tracing is less precise. A few may really belong to the other area. Nothing has been changed; tell me any you want moved.

| Location | Your list | Inside zone |
| --- | --- | --- |
| Cape Sarichef | AJ | AI |
| Yankee Creek | FF | AF |
| Kulik Lake | AE | AH |
| Levelock | AE | AH |
| Rainy Pass Lodge | AF | AB |
| Providence Seward Med. Ctr. Heliport | AB | AD |
| Lawing | AD | AB |
| Sutton/Chickaloon | AB | AC |
| Funter Bay | JB | JC |
| Portage Glacier | AD | AB |
| Puntilla Lake | AF | AB |
| Teller | FJ | FK |
| Tanana | FB | FC |
| Cape Lisburne | FG | FI |
| Merrill Pass West | AB | AF |
| Chandalar Lake | FH (my suggestion) | FB |

## 7. Cues for the newly approved locations

Cues ("Show approximate location") exist only for AB so far, and a few new AB locations have draft cues. **Suggested:** I draft cues for every area from map position, for your approval.

## 8. Terrain (Phase 4)

The 216 resolved terrain features were **approved on 2026-12-02** and are public (the airways layer was approved too, then removed at the owner's request on 2026-12-03). The list comes from the AAWU reference maps (every pass and non-airport place name), plus the major ranges, peaks, waters and rivers. Positions come from USGS GNIS. Name any to drop or add.

| # | Question | Suggested |
| --- | --- | --- |
| 8c | I added four features that aren't on the AAWU maps: Thompson Pass, Broad Pass, Portage Pass (Whittier) and Indian Mountain. Keep them? | Keep |
| 8d | The Explore panel shows only computed facts (elevation, AAWU name, area, distance from nearby locations). Want short written notes on passes (for example typical weather)? I'd need public references you're happy with, and you'd approve each note. | Later, pass by pass |
| 8e | Airspace layer: the FAA airspace shapes aren't in the NASR files you gave me. If you want it, download "Class Airspace" and "Special Use Airspace" (shapefile or GeoJSON) from the FAA ADDS open data site and attach them. | Download when convenient |

These nine couldn't be placed from GNIS or NASR and stay hidden. Give me a position source or tell me to drop them:

| Feature | Why |
| --- | --- |
| Windy Pass, Chilkoot Pass, White Pass | Not in the GNIS Alaska file as passes (Chilkoot and White Pass sit on the border) |
| Unimak Pass | Not in GNIS as a channel |
| Misty Fjords | No point feature; it's a large area |
| Yukon River Bridge, Steese Hwy, Taylor Hwy | Road points on the AAWU map with no GNIS feature |
| Hot Springs (Seward Peninsula) | More than one possible hot springs; I can't tell which one the AAWU map means |

## 9. Aircraft (Phase 5)

All 25 aircraft are drafts. Nothing is published until you approve them, and approval needs a checked FAA designator.

- **9a. Downloads I need from you.** Two kinds of file, for different reasons:
  - **FAA designators and engine type.** Please download FAA Order JO 7360.1 (Aircraft Type Designators, current edition, PDF) from faa.gov. The FAA Aircraft Characteristics Database (Excel, from faa.gov's Airport Design page) would also help. Every designator below is unverified until I've checked it against JO 7360.1.
  - **Drawings:** received 2026-12-03. All 18 aircraft with a vetted drawing are imported, traced (side, top and front) and checked against the source.
- **9b. Designators you listed that look wrong.** Please confirm:
  - **Skywagon:** you wrote C182, but the Cessna Skywagon is the 180/185 (C185). I've drafted it as C185. The 182 is the Skylane, which is already on the list.
  - **Tri-Pacer:** you wrote PA20, but the Tri-Pacer is the PA-22 (PA-20 is the Pacer, the tailwheel version). I've drafted it as PA22.
  - **Spellings:** "Curtis" is Curtiss, and "Maul" is Maule.
  - **Turbine Beaver and Otter:** these have their own designators (DH2T, DH3T). Should they be included?
- **9c. Suggested additions.** I added Cessna 206, Cessna 207, Cessna 208 Caravan, Piper PA-31 Navajo, Piper PA-32, DHC-6 Twin Otter, BN-2 Islander and Pilatus PC-12. Keep or remove?
- **9d. No reuse-licensed drawing found** for the Robinson R44, GlaStar, Maule M-5, Tecnam P2012, DHC-6 Twin Otter, BN-2 Islander or Pilatus PC-12. Options:
  1. A drawing you know of with a public-domain or CC BY/BY-SA license.
  2. A manufacturer's permission.
  3. Leave them without a drawing, showing features only.
- **9e. Variant notes to check.** Where a drawing shows a structurally different model, the detail view now has a note. They're public with a Draft badge (`needs_review`) because I couldn't open the source pages from here; the facts come from search results. Please confirm each against its source, then I'll set the check date and status:
  - **Skywagon (C185):** drawing is a 180E. The 185 adds an extra cabin window and a larger dorsal fin. Source: AOPA Pilot, June 1998, "A winged sport utility vehicle".
  - **Tri-Pacer:** drawing is the two-seat PA-22-108 Colt, with no flaps, rear side windows or rear door. Source: Plane & Pilot, "Piper PA-22-108 Colt".
  - **Navajo:** drawing is the PA-31-350 Chieftain, 2 ft longer with an extra cabin window. Source: Wikipedia, "Piper PA-31 Navajo".
  - **Caravan:** drawing is the original 208 with a cargo pod; the 208B Grand Caravan is about 4 ft longer. Source: Wikipedia, "Cessna 208 Caravan".
  - No note for the Beaver (L-20A) and Otter (U-1A): I found no documented external difference from the civil aircraft, only markings, which are erased.
  - No note for the Stationair (TU206A drawing: same right-side cargo doors), Super King Air (B200), Bonanza (V35B, a Model 35) or Cherokee Six (PA-32-260).
- **9f. Features** (wing, struts, engine count, gear and tail) are read from each drawing; the detail view says so once ("Features read from the drawing above"). Engine type (piston or turboprop) and retractable gear will come from FAA data once you've sent the files in 9a.
- **9g. Photo sites.** Each aircraft links to a Wikimedia Commons image search (checked: it returns type photos with licenses). JetPhotos and Airliners.net can't be reached from here, so I couldn't confirm their search links or whether their terms allow more than linking. Want them added once you've checked a search URL? Curated photos (a few vetted Commons photos per type, with credit) are possible as a later step.

## 10. Map layers

- **10a. Sectional base map: confirm the FAA tile service.** The map has a Sectional base-map option (public as a draft since 2026-12-03, at your request), using the FAA's ArcGIS Online tile service. This session can't reach that host, so the address is inferred: the FAA's host serves `VFR_Terminal`, `IFR_High` and `IFR_AreaLow`, and an Esri forum names the sectional service `VFR_Sectional`. Please open https://tiles.arcgis.com/tiles/ssFJjBXIUyZDrSYZ/arcgis/rest/services/VFR_Sectional/MapServer?f=pjson and tell me (or paste) what it shows, mainly whether it exists, covers Alaska, and its highest level of detail ("lods"). Then I'll set `data/manual/map-layers.json` to approved with the check date and the Draft badge comes off. If the tiles don't load on the live site, the address is wrong. Sectionals print frequencies; like the Chart Supplement pages it's an unmodified FAA chart for reference, not study data. OK?
- **10b. Airways layer removed** from the Terrain page, as asked (2026-12-03).

## Answered

- **2026-12-03:**
  - Variant drawings are fine; add a note only where the difference is structural (see 9e).
  - Side views keep their drawn direction where mirroring would move a door. The C206 and C207 have their cargo doors on the right only, and the Navajo drawing shows a cabin door on its visible (right) side, so all three stay as drawn.

- **2026-12-02 (second round):**
  - All cleanly matched locations approved: 353 in total.
  - Newtok removed entirely, both EWU and the Newtok Seaplane (WWT).
  - Section 6 locations added: Chandalar Lake, Hayes River, Nabesna, Lazy Mountain, Port Alsworth (weather station PJA), Port Clarence and Beaver. Every section 6 location is now primary: 171 in total.
  - Healy River stays HRR, now primary.
  - Northway stays in FC.
- **2026-12-02 (first round):**
  - **Study areas:** Healy River FC; Minchumina FC; Shaktoolik FJ; White Mountain FJ; Big River Lakes AB; Merrill Pass West AB; Slana/Duffys Tavern AC; Chignik AI; Tazlina and Tazlina/Smokey Lake AC; Chignik Bay, Chignik Lagoon and Chignik Lake AI; Nikolski AJ; Adak and Atka stay AJ.
  - **Renamed places:** Sheldon Point is SXP Nunam Iqua; Barrow is BRW (Utqiagvik).
  - **Display names:** Cordova, Galena, Delta Junction Ft. Greeley, Tanana, Kotzebue and Nuiqsut show your list's names rather than FAA's airport names.
  - **Port Alsworth:** both strips kept, TPO and 05K Wilder Runway.
  - **Removed:** Taylor Mountain Mine, Kwigillingok Seaplane (KWK), Kvichak (Diamond J) and Clearwater.
- **2026-12-01:** see `review_notes` in `data/manual/locations.json`.
