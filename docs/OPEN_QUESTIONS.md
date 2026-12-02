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

All 216 terrain features are **drafts**: they show in the preview build only. The list comes from the AAWU reference maps (every pass and non-airport place name), plus the major ranges, peaks, waters and rivers. Positions come from USGS GNIS. To publish them: "approve terrain" (or name the ones to drop or add).

| # | Question | Suggested |
| --- | --- | --- |
| 8a | Approve the 216 resolved features? | Yes, after a look in the preview |
| 8b | Approve the airways layer (low-altitude airways from FAA NASR, lines only)? | Yes |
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

## Answered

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
