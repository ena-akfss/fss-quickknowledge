# Quick Knowledge review report

Generated 2026-12-01. Unofficial study aid. Not for operational use.

| Data | Version |
| --- | --- |
| FAA NASR | Cycle 2026-11-26 ([source](https://www.faa.gov/air_traffic/flight_info/aeronav/aero_data/NASR_Subscription/2026-11-26)) |
| Chart Supplement Alaska | 2026-10-29 to 2026-12-24, 533 pages, 497 directory entries |
| Scope | Phase 1 sample: 107 of 355 input rows |

**Status:** 97 approved, 0 draft, 10 needs review. Study area names: needs_review.

## How to approve

1. Read an area's table below. Rows marked **Needs review** have an open question listed under "Review list".
2. Approve a whole area: `npm run approve -- --area AB`. Rows with blocking questions are skipped and listed.
3. Or approve single records: `npm run approve -- --ids homer,kenai-muni-and-seaplane`.
4. To resolve a question, edit `data/manual/locations.json` (for example set `match`, `study_area` or `display_name`), then run `npm run data:match && npm run report`.

## Review list (blocking)

| Input hint | Question | Candidates from NASR |
| --- | --- | --- |
| Kasitsna Bay (5Z7) | 5Z7 is not in the current NASR airport, navaid, weather, communications or identifier data. | none |
| Downwind Landing (AK53) | AK53 is FAA "STONY MOUNTAIN LODGE" (LIME VILLAGE); input name is "Downwind Landing". | AK53 STONY MOUNTAIN LODGE (LIME VILLAGE, airport, score 0) |
| Alaska Regional Hospital Heliport (20K) | 20K is FAA "QUAIL CREEK" (QUAIL CREEK); input name is "Alaska Regional Hospital Heliport". Name matches 2OK "ALASKA RGNL HOSPITAL" better than 20K. | 20K QUAIL CREEK (QUAIL CREEK, airport, score 0); 2OK ALASKA RGNL HOSPITAL (ANCHORAGE, heliport, score 1) |
| Cantwell (TTW) | Input lists AB or FC. | TTW CANTWELL (CANTWELL, airport, score 1) |
| Mankomen Lake (4AK5) | 173 nm from the middle of the other AB locations. Confirm the study area. | 4AK5 MANKOMEN LAKE (MANKOMEN LAKE, airport, score 1) |
| Seward (SWD) | Input lists AB or AD. | SWD SEWARD (SEWARD, airport, score 1) |
| Jonesville Mine (JVM) | JVM is not in the current NASR airport, navaid, weather, communications or identifier data. | none |
| Sutton/Chickaloon (48AK) | Input "Sutton/Chickaloon" vs FAA "CASTLE MOUNTAIN AIRSTRIP" (CHICKALOON, airport). | 48AK CASTLE MOUNTAIN AIRSTRIP (CHICKALOON, airport, score 1) |
| Talkeetna/Bald Mountain (2AK7) | 2AK7 is FAA "HELIO" (BIG LAKE); input name is "Talkeetna/Bald Mountain". | 2AK7 HELIO (BIG LAKE, airport, score 0) |
| Trapper Creek/Talkeetna (61AK) | Input "Trapper Creek/Talkeetna" vs FAA "ERA CHULITNA RIVER" (TRAPPER CREEK/TALKEETNA, heliport). | 61AK ERA CHULITNA RIVER (TRAPPER CREEK/TALKEETNA, heliport, score 1) |

## Edge cases requested for Phase 1

| Hint | FAA name | FAA ID | ICAO | Type | Chart Supplement | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Cape Sarichef (26AK) | CAPE SARICHEF | 26AK | PACS | airport | p. 82 | none |
| Annette (ANN) | ANNETTE ISLAND | ANN | PANT | airport | p. 57–58 | name differs |
| Clarks Point (CLP) | CLARKS POINT | CLP | PFCL | airport | p. 92 | none |
| Nunapitchuk & Seaplane (16A) | NUNAPITCHUK | 16A | PPIT | airport | p. 205 | name differs |
| Aniak (ANI) | ANIAK | ANI | PANI | airport | p. 57 | none |
| Tahneta Pass RCO (HNE) | TAHNETA PASS RCO | HNE | — | comm outlet | no entry | non airport |
| Kulik Lake (LKK) | KULIK LAKE | LKK | PAKL | airport | p. 170 | none |
| Seward (SWD) | SEWARD | SWD | PAWD | airport | p. 237 | study area conflict (blocking) |
| Cantwell (TTW) | CANTWELL | TTW | PATW | airport | p. 78 | study area conflict (blocking) |
| Mekoryuk (MYU) | MEKORYUK | MYU | PAMY | airport | p. 185 | none |
| Portage Glacier (POR) | ASOS PORTAGE GLACIER - PORTAGE VISITOR CENTER | POR | — | weather station | no entry | non airport |
| Adak Island (ADK) | ADAK | ADK | PADK | airport | p. 36 | name differs |
| Attu/Casco Cove CGS (ATU) | CASCO COVE CGS | ATU | PAAT | military airfield | p. 82 | name differs |
| Eareckson AS, Shemya (SYA) | EARECKSON AS | SYA | PASY | military airfield | p. 106 | name differs |

## Chart Supplement

Each location's pages are published at `charts/<location id>.pdf`. The path stays the same across editions.

- Multi-page entries in the sample: homer (2), campbell-airstrip (2), lake-hood-seaplane-base-and-strip (2), merrill-field (2), ted-stevens-anchorage-international (2), beluga (2), bryant-aaf (2), elmendorf-afb (2), moose-pass-summit-lake-seaplane (2), tyonek-nikolai-creek (2), annette (2).
- Page-range cross-check (continuation markers vs next header) disagreed for 0 entries.
- Coordinates differing from NASR by more than 0.1 nm: none.
- No directory entry: tahneta-pass-rco (HNE): HNE has no airport-directory entry in this edition; kasitsna-bay: No accepted FAA match yet; downwind-landing: No accepted FAA match yet; alaska-regional-hospital-heliport: No accepted FAA match yet; mankomen-lake (4AK5): 4AK5 has no airport-directory entry in this edition; jonesville-mine: No accepted FAA match yet; talkeetna-bald-mountain: No accepted FAA match yet; browns-homestead-big-lake (95AK): 95AK has no airport-directory entry in this edition; portage-glacier (POR): POR has no airport-directory entry in this edition; chulitna (IEC): IEC has no airport-directory entry in this edition.

## Approximate-location cues

Drafted from map position. A cue shows on the public site only when both its text and its assignment are approved. Approve with `npm run approve -- --cues --area AB`, or edit `data/manual/cues.json`.

| Cue | Status | Assigned locations |
| --- | --- | --- |
| In the Anchorage Bowl | draft | Bryant AAF (FRN) (draft), Campbell Airstrip (CSR) (draft), Elmendorf AFB (EDF) (draft), Elmendorf Hospital (AK91) (draft), Flying Crown (AK12) (draft), Lake Hood (LHD) (draft), Merrill Fld (MRI) (draft), Providence Hospital (AK38) (draft), Ted Stevens Anchorage Intl (ANC) (draft) |
| Along Knik Arm, north of Anchorage | draft | Birchwood (BCV) (draft), Bold (A13) (draft), D&C Fire Lake Flying Club (D72) (draft), Goose Bay (Z40) (draft) |
| In the lower Mat-Su Valley | draft | Beaver Lake (D71) (draft), Big Lake (BGQ) (draft), Brocker Lake (6A7) (draft), Brown's Homestead (95AK) (draft), Warren "Bud" Woods Palmer Muni (PAQ) (draft), Butte Muni (AK1) (draft), Finger Lake (99Z) (draft), Grouse Ridge (AK93) (draft), Jones Landing (L95) (draft), Sky Ranch At Pioneer Peak (AK50) (draft), Upper Wasilla Lake (3K9) (draft), Wasilla (IYS) (draft), Anderson Lake (0AK1) (draft), Blodgett Lake (D75) (draft), Bluff Park Farm (71AK) (draft), Wasilla Creek Airpark (05AK) (draft), Gannon's Landing (AK83) (draft), Gattis Strip (16AK) (draft), Green's Strip (AK65) (draft), Hunt Strip (10AK) (draft), Island Lake (29A) (draft), Lake Lucille (4A3) (draft), Wasilla Lake (5L6) (draft), Lawrence Airstrip (55AK) (draft), Lincoln Village Airpark (89AK) (draft), Niklason Lake (4AK0) (draft), Piper Landing (AK25) (draft), Seymour Lake (3A3) (draft), Soloy Strip (87AK) (draft), Valley Flying Crown (AK27) (draft), Visnaw Lake (T66) (draft), Wolf Lake (4AK6) (draft) |
| In the upper Matanuska Valley | draft | Castle Mountain Airstrip (48AK) (draft) |
| In the Susitna Valley, along the Parks Highway | draft | Christiansen Lake (AK8) (draft), Songlo Vista (3AK3) (draft), Talkeetna (TKA) (draft), Era Chulitna River (61AK) (draft), Willow (UUO) (draft), Honeybee Lake Aero Park (25AK) (draft), Kashwitna Lake (AK34) (draft), Minuteman Lake (MFN) (draft), Willow SPB (2X2) (draft) |
| West of the Susitna River | draft | Nugget Bench (33AK) (draft), Skwentna (SKW) (draft) |
| Along the Parks Highway, north of Talkeetna | draft | Chulitna Weather Reporting Location (IEC) (draft) |
| Near Broad Pass | draft | Cantwell (TTW) (draft), Summit (UMM) (draft) |
| On the west side of Cook Inlet | draft | Beluga (BLG) (draft), Drift River (3AK5) (draft), Island Lake (2R3) (draft), Kenai Muni (ENA) (draft), Tyonek (TYE) (draft), Nikolai Creek (9AK3) (draft) |
| Along Turnagain Arm | draft | Girdwood (AQY) (draft), Hope (5HO) (draft) |
| On the northwest Kenai Peninsula | draft | Kasilof (5KS) (draft), Mackeys Lakes (L85) (draft), Soldotna (SXQ) (draft), Soldotna Hospital (SD1) (draft), Kenai River Airpark (1AK4) (draft), Sterling Air Park (40AK) (draft), Breeden (AK05) (draft), Dutch Landing Strip (88AK) (draft), Lakewood Airstrip (53AK) (draft) |
| On the eastern Kenai Peninsula | draft | Quartz Creek (JLA) (draft), Summit Lake (52Z) (draft), Providence Seward Medical Center (01AK) (draft), Seward (SWD) (draft) |
| On the southern Kenai Peninsula | draft | Bootleggers Cove (2AK4) (draft), Homer (HOM) (draft), Homer-Beluga Lake (5BL) (draft), Jakolof Bay (4Z9) (draft), Nanwalek (KEB) (draft), Ninilchik (NIN) (draft), Port Graham (PGM) (draft), Seldovia (SOV) (draft) |

AB locations without a cue: kasitsna-bay, downwind-landing, alaska-regional-hospital-heliport, mankomen-lake, jonesville-mine, talkeetna-bald-mountain.

## Locations by study area

### AB: Cook Inlet and Susitna Valley (93)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Homer (HOM) | HOMER → Homer | HOM | PAHO | airport | 59.64555, -151.47659 | 135–136 |  |
| Approved | Homer-Beluga Lake Seaplane (5BL) | HOMER-BELUGA LAKE → Homer-Beluga Lake | 5BL | — | seaplane base | 59.64156, -151.52113 | 136 | name differs |
| Approved | Bootlegger’s Cove (2AK4) | BOOTLEGGERS COVE → Bootleggers Cove | 2AK4 | — | airport | 59.47000, -151.51250 | 135 |  |
| Approved | Jakolof Bay (4Z9) | JAKOLOF BAY → Jakolof Bay | 4Z9 | — | airport | 59.45216, -151.52238 | 145 |  |
| **Needs review** | Kasitsna Bay (5Z7) | — | — | — | — | — | — | **code not found** |
| Approved | Nanwalek/English Bay (KEB) | NANWALEK → Nanwalek | KEB | PAAW | airport | 59.35215, -151.92516 | 192 | name differs |
| Approved | Ninilchik (NIN) | NINILCHIK → Ninilchik | NIN | — | airport | 60.02023, -151.58942 | 198 |  |
| Approved | Port Graham (PGM) | PORT GRAHAM → Port Graham | PGM | — | airport | 59.34848, -151.83032 | 221 |  |
| Approved | Seldovia & Seaplane (SOV) | SELDOVIA → Seldovia | SOV | PASO | airport | 59.44391, -151.70504 | 235 | name differs, colocated candidates |
| Approved | Butte Muni (AK1) | BUTTE MUNI → Butte Muni | AK1 | — | airport | 61.53032, -149.01764 | 208 |  |
| **Needs review** | Downwind Landing (AK53) | — | — | — | — | — | — | **code name mismatch** |
| Approved | Finger Lake Seaplane (99Z) | FINGER LAKE → Finger Lake | 99Z | — | seaplane base | 61.60924, -149.26354 | 209 | name differs |
| Approved | Buddy Woods Palmer Muni (PAQ) | WARREN "BUD" WOODS PALMER MUNI → Warren "Bud" Woods Palmer Muni | PAQ | PAAQ | airport | 61.59492, -149.08872 | 210 | name differs |
| Approved | Wasilla Creek Airpark (05AK) | WASILLA CREEK AIRPARK → Wasilla Creek Airpark | 05AK | — | airport | 61.66865, -149.18733 | 211 |  |
| Approved | Talkeetna & Heliport (TKA) | TALKEETNA → Talkeetna | TKA | PATK | airport | 62.32137, -150.09272 | 254 | name differs, colocated candidates |
| Approved | Christiansen Lake Seaplane (AK8) | CHRISTIANSEN LAKE → Christiansen Lake | AK8 | — | seaplane base | 62.31341, -150.06935 | 253 | name differs |
| **Needs review** | Alaska Regional Hospital Heliport (20K) | — | — | — | — | — | — | **code name mismatch**, **better name match** |
| Approved | Bold (Anchorage) (A13) | BOLD → Bold | A13 | — | airport | 61.34134, -148.99888 | 45 |  |
| Approved | Campbell Airstrip (CSR) | CAMPBELL AIRSTRIP → Campbell Airstrip | CSR | — | airport | 61.15870, -149.78061 | 45–46 |  |
| Approved | Flying Crown (Anchorage) (AK12) | FLYING CROWN → Flying Crown | AK12 | — | airport | 61.10598, -149.86379 | 47 |  |
| Approved | Lake Hood Seaplane Base and Strip (Anchorage) (LHD) | LAKE HOOD → Lake Hood | LHD | PALH | airport | 61.18664, -149.96539 | 48–49 | name differs, colocated candidates |
| Approved | Merrill Field (Anchorage) (MRI) | MERRILL FLD → Merrill Fld | MRI | PAMR | airport | 61.21355, -149.84471 | 50–51 | name differs |
| Approved | Providence Hospital Heliport (AK38) | PROVIDENCE HOSPITAL → Providence Hospital | AK38 | — | heliport | 61.18903, -149.82183 | 52 | name differs |
| Approved | Ted Stevens Anchorage International (ANC) | TED STEVENS ANCHORAGE INTL → Ted Stevens Anchorage Intl | ANC | PANC | airport | 61.17408, -149.99814 | 53–54 |  |
| Approved | Beluga (BLG) | BELUGA → Beluga | BLG | PABG | airport | 61.17296, -151.04542 | 66–67 |  |
| Approved | Big Lake (BGQ) | BIG LAKE → Big Lake | BGQ | PAGQ | airport | 61.53468, -149.81255 | 70 |  |
| Approved | Beaver Lake Seaplane (D71) | BEAVER LAKE → Beaver Lake | D71 | — | seaplane base | 61.57514, -149.84767 | 70 | name differs |
| Approved | Brocker Lake Seaplane (6A7) | BROCKER LAKE → Brocker Lake | 6A7 | — | seaplane base | 61.48184, -149.77324 | 70 | name differs |
| Approved | Jones Landing Seaplane (L95) | JONES LANDING → Jones Landing | L95 | — | seaplane base | 61.55477, -149.93934 | 71 | name differs |
| Approved | Birchwood (BCV) | BIRCHWOOD → Birchwood | BCV | PABV | airport | 61.41609, -149.50831 | 73 |  |
| Approved | Bryant AAF (FRN) | BRYANT AAF → Bryant AAF | FRN | PAFR | military airfield | 61.26590, -149.65331 | 75–76 |  |
| Approved | Cooper Landing/Quartz Creek (JLA) | QUARTZ CREEK → Quartz Creek | JLA | — | airport | 60.48426, -149.72290 | 95 | name differs |
| Approved | Eagle River/D&C Fire Lake Flying Club Seaplane (D72) | D&C FIRE LAKE FLYING CLUB → D&C Fire Lake Flying Club | D72 | — | seaplane base | 61.35252, -149.54635 | 105 | name differs |
| Approved | Elmendorf AFB (EDF) | ELMENDORF AFB → Elmendorf AFB | EDF | PAED | military airfield | 61.25135, -149.80653 | 111–112 |  |
| Approved | Elmendorf Hospital Heliport (AK91) | ELMENDORF HOSPITAL → Elmendorf Hospital | AK91 | — | heliport | 61.23538, -149.74928 | 113 | name differs |
| Approved | Girdwood (AQY) | GIRDWOOD → Girdwood | AQY | — | airport | 60.96902, -149.11935 | 125 |  |
| Approved | Goose Bay (Z40) | GOOSE BAY → Goose Bay | Z40 | — | airport | 61.39465, -149.84227 | 127 |  |
| Approved | Hope (5HO) | HOPE → Hope | 5HO | — | airport | 60.90725, -149.62281 | 139 |  |
| Approved | Kasilof (5KS) | KASILOF → Kasilof | 5KS | — | airport | 60.35052, -151.26286 | 153 |  |
| Approved | Drift River & Heliport (3AK5) | DRIFT RIVER → Drift River | 3AK5 | — | airport | 60.58887, -152.16198 | 154 | name differs |
| Approved | Island Lake Seaplane (2R3) | ISLAND LAKE → Island Lake | 2R3 | — | seaplane base | 60.70444, -151.31140 | 154 | name differs |
| Approved | Kenai Muni & Seaplane (ENA) | KENAI MUNI → Kenai Muni | ENA | PAEN | airport | 60.57328, -151.24483 | 155 | name differs, colocated candidates |
| **Needs review** | Mankomen Lake (4AK5) | MANKOMEN LAKE → Mankomen Lake | 4AK5 | — | airport | 62.98988, -144.48000 | — | **study area far** |
| Approved | Moose Pass/Summit Lake Seaplane (52Z) | SUMMIT LAKE → Summit Lake | 52Z | — | seaplane base | 60.64108, -149.49713 | 188–189 | name differs |
| Approved | Nugget Bench (33AK) | NUGGET BENCH → Nugget Bench | 33AK | — | airport | 62.51726, -150.94534 | 203 |  |
| Approved | Grouse Ridge (AK93) | GROUSE RIDGE → Grouse Ridge | AK93 | — | airport | 61.65518, -149.27349 | 209 |  |
| Approved | Sky Ranch At Pioneer Peak (AK50) | SKY RANCH AT PIONEER PEAK → Sky Ranch At Pioneer Peak | AK50 | — | airport | 61.55463, -149.14151 | 210 |  |
| Approved | Wolf Lake (4AK6) | WOLF LAKE → Wolf Lake | 4AK6 | — | airport | 61.63938, -149.28395 | 211 |  |
| Approved | Providence Seward Med. Ctr. Heliport (01AK) | PROVIDENCE SEWARD MEDICAL CENTER → Providence Seward Medical Center | 01AK | — | heliport | 60.10579, -149.44626 | 236 | name differs |
| Approved | Skwentna (SKW) | SKWENTNA → Skwentna | SKW | PASW | airport | 61.96611, -151.19539 | 244 |  |
| Approved | Soldotna/Kenai River Airpark (1AK4) | KENAI RIVER AIRPARK → Kenai River Airpark | 1AK4 | — | airport | 60.52415, -150.75221 | 245 | name differs |
| Approved | Mackeys Lakes Seaplane (L85) | MACKEYS LAKES → Mackeys Lakes | L85 | — | seaplane base | 60.53361, -150.99556 | 245 | name differs |
| Approved | Soldotna (SXQ) | SOLDOTNA → Soldotna | SXQ | PASX | airport | 60.47514, -151.03964 | 246 |  |
| Approved | Soldotna Hospital Heliport (SD1) | SOLDOTNA HOSPITAL → Soldotna Hospital | SD1 | — | heliport | 60.49265, -151.07894 | 246 | name differs |
| Approved | Sterling/Breeden (AK05) | BREEDEN → Breeden | AK05 | — | airport | 60.54105, -150.59922 | 249 | name differs |
| Approved | Sterling/Dutch Landing Strip (88AK) | DUTCH LANDING STRIP → Dutch Landing Strip | 88AK | — | airport | 60.54028, -150.86806 | 249 | name differs |
| Approved | Sterling/Lakewood Airstrip (53AK) | LAKEWOOD AIRSTRIP → Lakewood Airstrip | 53AK | — | airport | 60.53386, -150.85646 | 249 | name differs |
| Approved | Sterling Air Park (40AK) | STERLING AIR PARK → Sterling Air Park | 40AK | — | airport | 60.55742, -150.84349 | 250 |  |
| Approved | Summit (UMM) | SUMMIT → Summit | UMM | PAST | airport | 63.33104, -149.12884 | 251 |  |
| **Needs review** | Jonesville Mine (JVM) | — | — | — | — | — | — | **code not found** |
| **Needs review** | Sutton/Chickaloon (48AK) | CASTLE MOUNTAIN AIRSTRIP → Castle Mountain Airstrip | 48AK | — | airport | 61.79309, -148.49250 | 87 | **name differs** |
| **Needs review** | Talkeetna/Bald Mountain (2AK7) | — | — | — | — | — | — | **code name mismatch** |
| Approved | Songlo Vista (3AK3) | SONGLO VISTA → Songlo Vista | 3AK3 | — | airport | 62.56377, -150.22050 | 253 |  |
| **Needs review** | Trapper Creek/Talkeetna (61AK) | ERA CHULITNA RIVER → Era Chulitna River | 61AK | — | heliport | 62.56755, -150.23588 | 266 | **name differs** |
| Approved | Tyonek/Nikolai Creek (9AK3) | NIKOLAI CREEK → Nikolai Creek | 9AK3 | — | airport | 61.01388, -151.44891 | 269–270 | name differs |
| Approved | Tyonek (TYE) | TYONEK → Tyonek | TYE | — | airport | 61.07666, -151.13807 | 270 |  |
| Approved | Wasilla/Anderson Lake & Seaplane (0AK1) | ANDERSON LAKE → Anderson Lake | 0AK1 | — | airport | 61.61688, -149.32154 | 277 | name differs, colocated candidates |
| Approved | Wasilla/Blodget Lake Seaplane (D75) | BLODGETT LAKE → Blodgett Lake | D75 | — | seaplane base | 61.57608, -149.67557 | 277 | name differs |
| Approved | Wasilla/Buff Park Farm (71AK) | BLUFF PARK FARM → Bluff Park Farm | 71AK | — | airport | 61.52764, -149.49631 | 278 | name differs |
| Approved | Wasilla/Gannon’s Landing (AK83) | GANNON'S LANDING → Gannon's Landing | AK83 | — | airport | 61.62725, -149.60933 | 278 | name differs |
| Approved | Wasilla/Gattis Strip (16AK) | GATTIS STRIP → Gattis Strip | 16AK | — | airport | 61.59917, -149.34694 | 278 | name differs |
| Approved | Wasilla/Green’s Strip (AK65) | GREEN'S STRIP → Green's Strip | AK65 | — | airport | 61.59795, -149.35051 | 278 | name differs |
| Approved | Wasilla/Hunt Strip (10AK) | HUNT STRIP → Hunt Strip | 10AK | — | airport | 61.59188, -149.67791 | 279 | name differs |
| Approved | Wasilla/Island Lake Seaplane (29A) | ISLAND LAKE → Island Lake | 29A | — | seaplane base | 61.62890, -149.61784 | 279 | name differs |
| Approved | Wasilla/Lake Lucille Seaplane (4A3) | LAKE LUCILLE → Lake Lucille | 4A3 | — | seaplane base | 61.57503, -149.47561 | 279 | name differs |
| Approved | Wasilla/Lawrence Airstrip (55AK) | LAWRENCE AIRSTRIP → Lawrence Airstrip | 55AK | — | airport | 61.49578, -149.69932 | 279 | name differs |
| Approved | Wasilla/Lincoln Village Airpark (89AK) | LINCOLN VILLAGE AIRPARK → Lincoln Village Airpark | 89AK | — | airport | 61.55939, -149.70547 | 279 | name differs |
| Approved | Brown’s Homestead, Big Lake (95AK) | BROWN'S HOMESTEAD → Brown's Homestead | 95AK | — | airport | 61.47262, -149.98247 | — | name differs |
| Approved | Wasilla/Niklason Lake Seaplane (4AK0) | NIKLASON LAKE → Niklason Lake | 4AK0 | — | seaplane base | 61.62920, -149.27108 | 279 | name differs |
| Approved | Wasilla/Piper Landing (AK25) | PIPER LANDING → Piper Landing | AK25 | — | airport | 61.61750, -149.61474 | 279 | name differs |
| Approved | Wasilla/Seymour Lake Seaplane Base (3A3) | SEYMOUR LAKE → Seymour Lake | 3A3 | — | seaplane base | 61.61346, -149.66557 | 280 | name differs |
| Approved | Wasilla/Soloy Strip (87AK) | SOLOY STRIP → Soloy Strip | 87AK | — | airport | 61.65153, -149.28848 | 280 | name differs |
| Approved | Upper Wasilla Lake Seaplane (3K9) | UPPER WASILLA LAKE → Upper Wasilla Lake | 3K9 | — | seaplane base | 61.58875, -149.38506 | 280 | name differs |
| Approved | Wasilla/Valley Flying Crown (AK27) | VALLEY FLYING CROWN → Valley Flying Crown | AK27 | — | airport | 61.64258, -149.62445 | 280 | name differs |
| Approved | Wasilla/Visnaw Lake Seaplane (T66) | VISNAW LAKE → Visnaw Lake | T66 | — | seaplane base | 61.61901, -149.67856 | 281 | name differs |
| Approved | Wasilla (IYS) | WASILLA → Wasilla | IYS | PAWS | airport | 61.57199, -149.53956 | 281 |  |
| Approved | Wasilla Lake Seaplane (5L6) | WASILLA LAKE → Wasilla Lake | 5L6 | — | seaplane base | 61.58641, -149.40750 | 282 | name differs |
| Approved | Willow/Honeybee Lake Aero Park (25AK) | HONEYBEE LAKE AERO PARK → Honeybee Lake Aero Park | 25AK | — | airport | 61.71224, -150.06333 | 285 | name differs |
| Approved | Willow/Kashwitna Lake Seaplane (AK34) | KASHWITNA LAKE → Kashwitna Lake | AK34 | — | seaplane base | 61.83530, -150.07974 | 285 | name differs |
| Approved | Willow/Minuteman Lake Seaplane (MFN) | MINUTEMAN LAKE → Minuteman Lake | MFN | — | seaplane base | 61.72131, -150.04687 | 286 | name differs |
| Approved | Willow (UUO) | WILLOW → Willow | UUO | PAUO | airport | 61.75419, -150.05174 | 286 |  |
| Approved | Willow Seaplane (2X2) | WILLOW SPB → Willow SPB | 2X2 | — | seaplane base | 61.74344, -150.05969 | 286 |  |
| Approved | Chulitna (IEC) | CHULITNA weather reporting location → Chulitna Weather Reporting Location | IEC | — | weather station | 62.88286, -149.60228 | — | non airport |

### AJ: Unimak Pass to Adak (2)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Adak Island (ADK) | ADAK → Adak | ADK | PADK | airport | 51.88358, -176.64248 | 36 | name differs |
| Approved | Cape Sarichef (26AK) | CAPE SARICHEF → Cape Sarichef | 26AK | PACS | airport | 54.58243, -164.91448 | 82 |  |

### AK: Adak to Attu (2)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Attu/Casco Cove CGS (ATU) | CASCO COVE CGS → Casco Cove CGS | ATU | PAAT | military airfield | 52.83254, 173.17555 | 82 | name differs |
| Approved | Eareckson AS, Shemya (SYA) | EARECKSON AS → Eareckson AS | SYA | PASY | military airfield | 52.71226, 174.11359 | 106 | name differs |

### AG: Yukon-Kuskokwim Delta (2)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Mekoryuk (MYU) | MEKORYUK → Mekoryuk | MYU | PAMY | airport | 60.37239, -166.27019 | 185 |  |
| Approved | Nunapitchuk & Seaplane (16A) | NUNAPITCHUK → Nunapitchuk | 16A | PPIT | airport | 60.90600, -162.44058 | 205 | name differs |

### AF: Kuskokwim Valley (1)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Aniak (ANI) | ANIAK → Aniak | ANI | PANI | airport | 61.58141, -159.54530 | 57 |  |

### AH: Bristol Bay (1)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Clarks Point (CLP) | CLARKS POINT → Clarks Point | CLP | PFCL | airport | 58.83369, -158.52939 | 92 |  |

### AE: Kodiak Island (1)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Kulik Lake (LKK) | KULIK LAKE → Kulik Lake | LKK | PAKL | airport | 58.96501, -155.09561 | 170 |  |

### AC: Copper River Basin (1)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Tahneta Pass RCO (HNE) | TAHNETA PASS RCO → Tahneta Pass RCO | HNE | — | comm outlet | 61.83256, -147.32787 | — | non airport |

### AB|FC: Conflicting area (1)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Needs review** | Cantwell (TTW) | CANTWELL → Cantwell | TTW | PATW | airport | 63.39120, -148.95562 | 78 | **study area conflict** |

### AB|AD: Conflicting area (1)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Needs review** | Seward (SWD) | SEWARD → Seward | SWD | PAWD | airport | 60.12989, -149.41663 | 237 | **study area conflict** |

### JD: South Southeastern Alaska (1)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Annette (ANN) | ANNETTE ISLAND → Annette Island | ANN | PANT | airport | 55.04229, -131.57090 | 57–58 | name differs |

### AD: Central Gulf Coast (1)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Portage Glacier (POR) | ASOS PORTAGE GLACIER - PORTAGE VISITOR CENTER → ASOS Portage Glacier - Portage Visitor Center | POR | — | weather station | 60.78444, -148.84111 | — | non airport |

## Not yet processed

248 input rows are outside the Phase 1 sample and will be matched in Phase 3.
