# Quick Knowledge review report

Generated 2026-12-02. Unofficial study aid. Not for operational use.

| Data | Version |
| --- | --- |
| FAA NASR | Cycle 2026-11-26 ([source](https://www.faa.gov/air_traffic/flight_info/aeronav/aero_data/NASR_Subscription/2026-11-26)) |
| Chart Supplement Alaska | 2026-10-29 to 2026-12-24, 533 pages, 500 directory entries |
| Scope | All input rows |

**Status:** 353 approved, 0 draft, 2 needs review. Study area names: approved.

## How to approve

1. Read an area's table below. Rows marked **Needs review** have an open question listed under "Review list".
2. Approve a whole area: `npm run approve -- --area AB`. Rows with blocking questions are skipped and listed.
3. Or approve single records: `npm run approve -- --ids homer,kenai-muni-and-seaplane`.
4. To resolve a question, edit `data/manual/locations.json` (for example set `match`, `study_area` or `display_name`), then run `npm run data:match && npm run report`.

## Review list (blocking)

| Input hint | Question | Candidates from NASR |
| --- | --- | --- |
| Snowshoe Lake (LLK) | No study area in input list. LLK is not in the current NASR airport, navaid, weather, communications or identifier data. | 5AK4 SNOWSHOE LAKE (GLENNALLEN, airport, score 1) |
| Sutton (JVM) | JVM is not in the current NASR airport, navaid, weather, communications or identifier data. | AK59 KING RANCH (SUTTON, airport, score 1); 52AK CRAG MOUNTAIN (SUTTON, airport, score 1); 04AN NORTH 40 (SUTTON, airport, score 1) |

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
| Seward (SWD) | SEWARD | SWD | PAWD | airport | p. 237 | none |
| Cantwell (TTW) | CANTWELL | TTW | PATW | airport | p. 78 | none |
| Mekoryuk (MYU) | MEKORYUK | MYU | PAMY | airport | p. 185 | none |
| Portage Glacier (POR) | ASOS PORTAGE GLACIER - PORTAGE VISITOR CENTER | POR | — | weather station | no entry | non airport |
| Adak Island (ADK) | ADAK | ADK | PADK | airport | p. 36 | name differs |
| Attu/Casco Cove CGS (ATU) | CASCO COVE CGS | ATU | PAAT | military airfield | p. 82 | name differs |
| Eareckson AS, Shemya (SYA) | EARECKSON AS | SYA | PASY | military airfield | p. 106 | name differs |

## Chart Supplement

Each location's pages are published at `charts/<location id>.pdf`. The path stays the same across editions.

- Multi-page entries in the sample: farewell (2), sparrevohn-lrrs (2), iliamna (2), gulkana (2), whittier (2), homer (2), campbell-airstrip (2), lake-hood-seaplane-base-and-strip (2), merrill-field (2), ted-stevens-anchorage-international (2), beluga (2), bryant-aaf (2), elmendorf-afb (2), moose-pass-summit-lake-seaplane (2), tyonek-nikolai-creek (2), kodiak (2), annette (2), wrangell (2), petersburg (2), juneau (2), gustavus (2), haines (2), fairbanks (2), ft-wainwright-ladd-aaf (2), eielson-afb (2).
- Page-range cross-check (continuation markers vs next header) disagreed for 0 entries.
- Coordinates differing from NASR by more than 0.1 nm: none.
- No directory entry: kwigillingok-seaplane: No accepted FAA match yet; newtok: No accepted FAA match yet; newtok-seaplane: No accepted FAA match yet; taylor-mountain-mine: No accepted FAA match yet; kvichak: No accepted FAA match yet; clearwater: No accepted FAA match yet; eureka (AZK): AZK has no airport-directory entry in this edition; tahneta-pass-rco (HNE): HNE has no airport-directory entry in this edition; kasitsna-bay: No accepted FAA match yet; downwind-landing (AK53): AK53 has no airport-directory entry in this edition; mankomen-lake (4AK5): 4AK5 has no airport-directory entry in this edition; jonesville-mine: No accepted FAA match yet; talkeetna-bald-mountain: No accepted FAA match yet; browns-homestead-big-lake (95AK): 95AK has no airport-directory entry in this edition; biorka-island (BKA): BKA has no airport-directory entry in this edition; portage-glacier (POR): POR has no airport-directory entry in this edition; chulitna (IEC): IEC has no airport-directory entry in this edition; port-alsworth (TPO): TPO has no airport-directory entry in this edition; puntilla-lake (PTI): PTI has no airport-directory entry in this edition; big-river-lakes (LVR): LVR has no airport-directory entry in this edition; merrill-pass-west (ERW): ERW has no airport-directory entry in this edition; hayes-river (HZZ): HZZ has no airport-directory entry in this edition; nabesna (IBN): IBN has no airport-directory entry in this edition; lazy-mountain (IZY): IZY has no airport-directory entry in this edition; port-alsworth-weather (PJA): PJA has no airport-directory entry in this edition; snowshoe-lake: No accepted FAA match yet; sutton: No accepted FAA match yet.

## Approximate-location cues

Drafted from map position. A cue shows on the public site only when both its text and its assignment are approved. Approve with `npm run approve -- --cues --area AB`, or edit `data/manual/cues.json`.

| Cue | Status | Assigned locations |
| --- | --- | --- |
| In the Anchorage Bowl | approved | Alaska Rgnl Hospital (2OK), Bryant AAF (FRN), Campbell Airstrip (CSR), Elmendorf AFB (EDF), Elmendorf Hospital (AK91), Flying Crown (AK12), Lake Hood (LHD), Merrill Fld (MRI), Providence Hospital (AK38), Ted Stevens Anchorage Intl (ANC) |
| Along Knik Arm, north of Anchorage | approved | Birchwood (BCV), Bold (A13), D&C Fire Lake Flying Club (D72), Goose Bay (Z40) |
| In the lower Mat-Su Valley | approved | Beaver Lake (D71), Big Lake (BGQ), Brocker Lake (6A7), Brown's Homestead (95AK), Warren "Bud" Woods Palmer Muni (PAQ), Butte Muni (AK1), Finger Lake (99Z), Grouse Ridge (AK93), Jones Landing (L95), Lazy Mountain Weather Reporting Location (IZY) (draft), Sky Ranch At Pioneer Peak (AK50), Upper Wasilla Lake (3K9), Wasilla (IYS), Anderson Lake (0AK1), Blodgett Lake (D75), Bluff Park Farm (71AK), Wasilla Creek Airpark (05AK), Gannon's Landing (AK83), Gattis Strip (16AK), Green's Strip (AK65), Hunt Strip (10AK), Island Lake (29A), Lake Lucille (4A3), Wasilla Lake (5L6), Lawrence Airstrip (55AK), Lincoln Village Airpark (89AK), Niklason Lake (4AK0), Piper Landing (AK25), Seymour Lake (3A3), Soloy Strip (87AK), Valley Flying Crown (AK27), Visnaw Lake (T66), Wolf Lake (4AK6) |
| In the upper Matanuska Valley | approved | Castle Mountain Airstrip (48AK) |
| In the Susitna Valley, along the Parks Highway | approved | Christiansen Lake (AK8), Songlo Vista (3AK3), Talkeetna (TKA), Era Chulitna River (61AK), Willow (UUO), Honeybee Lake Aero Park (25AK), Kashwitna Lake (AK34), Minuteman Lake (MFN), Willow SPB (2X2) |
| West of the Susitna River | approved | Nugget Bench (33AK), Skwentna (SKW) |
| Along the Parks Highway, north of Talkeetna | approved | Chulitna Weather Reporting Location (IEC) |
| Near Broad Pass | approved | Cantwell (TTW), Summit (UMM) |
| On the west side of Cook Inlet | approved | Beluga (BLG), Big River Lakes Weather Reporting Location (LVR) (draft), Drift River (3AK5), Island Lake (2R3), Kenai Muni (ENA), Tyonek (TYE), Nikolai Creek (9AK3) |
| Along Turnagain Arm | approved | Girdwood (AQY), Hope (5HO) |
| On the northwest Kenai Peninsula | approved | Kasilof (5KS), Mackeys Lakes (L85), Soldotna (SXQ), Soldotna Hospital (SD1), Kenai River Airpark (1AK4), Sterling Air Park (40AK), Breeden (AK05), Dutch Landing Strip (88AK), Lakewood Airstrip (53AK) |
| On the eastern Kenai Peninsula | approved | Quartz Creek (JLA), Lawing (9Z9) (draft), Summit Lake (52Z), Providence Seward Medical Center (01AK), Seward (SWD) |
| On the southern Kenai Peninsula | approved | Bootleggers Cove (2AK4), Homer (HOM), Homer-Beluga Lake (5BL), Jakolof Bay (4Z9), Nanwalek (KEB), Ninilchik (NIN), Port Graham (PGM), Seldovia (SOV) |

AB locations without a cue: kasitsna-bay, jonesville-mine, talkeetna-bald-mountain, merrill-pass-west, hayes-river, sutton.

## Locations by study area

### AB: Cook Inlet and Susitna Valley (94)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Homer (HOM) | HOMER → Homer | HOM | PAHO | airport | 59.64555, -151.47659 | 135–136 |  |
| Approved | Homer-Beluga Lake Seaplane (5BL) | HOMER-BELUGA LAKE → Homer-Beluga Lake | 5BL | — | seaplane base | 59.64156, -151.52113 | 136 | name differs |
| Approved | Bootlegger’s Cove (2AK4) | BOOTLEGGERS COVE → Bootleggers Cove | 2AK4 | — | airport | 59.47000, -151.51250 | 135 |  |
| Approved | Jakolof Bay (4Z9) | JAKOLOF BAY → Jakolof Bay | 4Z9 | — | airport | 59.45216, -151.52238 | 145 |  |
| Approved | Nanwalek/English Bay (KEB) | NANWALEK → Nanwalek | KEB | PAAW | airport | 59.35215, -151.92516 | 192 | name differs |
| Approved | Ninilchik (NIN) | NINILCHIK → Ninilchik | NIN | — | airport | 60.02023, -151.58942 | 198 |  |
| Approved | Port Graham (PGM) | PORT GRAHAM → Port Graham | PGM | — | airport | 59.34848, -151.83032 | 221 |  |
| Approved | Seldovia & Seaplane (SOV) | SELDOVIA → Seldovia | SOV | PASO | airport | 59.44391, -151.70504 | 235 | name differs, colocated candidates |
| Approved | Butte Muni (AK1) | BUTTE MUNI → Butte Muni | AK1 | — | airport | 61.53032, -149.01764 | 208 |  |
| Approved | Finger Lake Seaplane (99Z) | FINGER LAKE → Finger Lake | 99Z | — | seaplane base | 61.60924, -149.26354 | 209 | name differs |
| Approved | Buddy Woods Palmer Muni (PAQ) | WARREN "BUD" WOODS PALMER MUNI → Warren "Bud" Woods Palmer Muni | PAQ | PAAQ | airport | 61.59492, -149.08872 | 210 | name differs |
| Approved | Wasilla Creek Airpark (05AK) | WASILLA CREEK AIRPARK → Wasilla Creek Airpark | 05AK | — | airport | 61.66865, -149.18733 | 211 |  |
| Approved | Talkeetna & Heliport (TKA) | TALKEETNA → Talkeetna | TKA | PATK | airport | 62.32137, -150.09272 | 254 | name differs, colocated candidates |
| Approved | Christiansen Lake Seaplane (AK8) | CHRISTIANSEN LAKE → Christiansen Lake | AK8 | — | seaplane base | 62.31341, -150.06935 | 253 | name differs |
| Approved | Alaska Regional Hospital Heliport (20K) | ALASKA RGNL HOSPITAL → Alaska Rgnl Hospital | 2OK | — | heliport | 61.21270, -149.82658 | 44 | owner confirmed |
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
| Approved | Cantwell (TTW) | CANTWELL → Cantwell | TTW | PATW | airport | 63.39120, -148.95562 | 78 |  |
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
| Approved | Sutton/Chickaloon (48AK) | CASTLE MOUNTAIN AIRSTRIP → Castle Mountain Airstrip | 48AK | — | airport | 61.79309, -148.49250 | 87 | owner confirmed |
| Approved | Songlo Vista (3AK3) | SONGLO VISTA → Songlo Vista | 3AK3 | — | airport | 62.56377, -150.22050 | 253 |  |
| Approved | Trapper Creek/Talkeetna (61AK) | ERA CHULITNA RIVER → Era Chulitna River | 61AK | — | heliport | 62.56755, -150.23588 | 266 | owner confirmed |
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
| Approved | Big River Lakes (LVR) | BIG RIVER LAKES weather reporting location → Big River Lakes Weather Reporting Location | LVR | — | weather station | 60.81608, -152.30222 | — | non airport |
| Approved | Merrill Pass West (ERW) | MERRILL PASS WEST weather reporting location → Merrill Pass West Weather Reporting Location | ERW | — | weather station | 61.26600, -153.81894 | — | non airport |
| Approved | Hayes River (HZZ) | HAYES RIVER weather reporting location → Hayes River Weather Reporting Location | HZZ | — | weather station | 61.98278, -152.08556 | — | non airport |
| Approved | Lazy Mountain (IZY) | LAZY MOUNTAIN weather reporting location → Lazy Mountain Weather Reporting Location | IZY | — | weather station | 61.63281, -149.03556 | — | non airport |
| **Needs review** | Sutton (JVM) | — | — | — | — | — | — | **code not found** |

### AG: Yukon-Kuskokwim Delta (43)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Akiachak (Z13) | AKIACHAK → Akiachak | Z13 | PFZK | airport | 60.91381, -161.49333 | 37 |  |
| Approved | Akiachak Seaplane Base (KKI) | AKIACHAK → Akiachak | KKI | — | seaplane base | 60.90786, -161.43508 | 38 | name differs |
| Approved | Akiak (AKI) | AKIAK → Akiak | AKI | PFAK | airport | 60.90290, -161.23058 | 38 |  |
| Approved | Alakanuk (AUK) | ALAKANUK → Alakanuk | AUK | PAUK | airport | 62.68306, -164.72219 | 39 |  |
| Approved | Atmautluak (4A2) | ATMAUTLUAK → Atmautluak | 4A2 | PAAB | airport | 60.86787, -162.27427 | 62 |  |
| Approved | Bethel (BET) | BETHEL → Bethel | BET | PABE | airport | 60.77856, -161.83718 | 68 |  |
| Approved | Bethel Seaplane (Z59) | BETHEL → Bethel | Z59 | — | seaplane base | 60.78203, -161.74313 | 68 | name differs |
| Approved | Hangar Lake Seaplane (Z58) | HANGAR LAKE → Hangar Lake | Z58 | — | seaplane base | 60.80449, -161.72069 | 69 | name differs |
| Approved | Cape Newenham LRRS (EHM) | CAPE NEWENHAM LRRS → Cape Newenham LRRS | EHM | PAEH | military airfield | 58.64815, -162.06380 | 80 |  |
| Approved | Cape Romanzof LRRS (CZF) | CAPE ROMANZOF LRRS → Cape Romanzof LRRS | CZF | PACZ | military airfield | 61.78101, -166.03958 | 81 |  |
| Approved | Chefornak (CFK) | CHEFORNAK → Chefornak | CFK | PACK | airport | 60.13680, -164.27905 | 85 |  |
| Approved | Chevak (VAK) | CHEVAK → Chevak | VAK | PAVA | airport | 61.54083, -165.60089 | 86 |  |
| Approved | Eek (EEK) | EEK → Eek | EEK | PAEE | airport | 60.21369, -162.04389 | 107 |  |
| Approved | Emmonak (ENM) | EMMONAK → Emmonak | ENM | PAEM | airport | 62.78614, -164.49075 | 113 |  |
| Approved | Goodnews (GNU) | GOODNEWS → Goodnews | GNU | — | airport | 59.11786, -161.57367 | 127 |  |
| Approved | Hooper Bay (HPB) | HOOPER BAY → Hooper Bay | HPB | PAHP | airport | 61.52387, -166.14662 | 138 |  |
| Approved | Kalskag (KLG) | KALSKAG → Kalskag | KLG | PALG | airport | 61.53597, -160.34558 | 149 |  |
| Approved | Kasigluk (Z09) | KASIGLUK → Kasigluk | Z09 | PFKA | airport | 60.87333, -162.52431 | 152 |  |
| Approved | Kipnuk (IIK) | KIPNUK → Kipnuk | IIK | PAKI | airport | 59.93161, -164.02811 | 161 |  |
| Approved | Kongiganak (DUY) | KONGIGANAK → Kongiganak | DUY | PADY | airport | 59.96163, -162.88059 | 167 |  |
| Approved | Kotlik (2A9) | KOTLIK → Kotlik | 2A9 | PFKO | airport | 63.03058, -163.53264 | 167 |  |
| Approved | Kwethluk (KWT) | KWETHLUK → Kwethluk | KWT | PFKW | airport | 60.79033, -161.44369 | 171 |  |
| Approved | Kwigillingok (GGV) | KWIGILLINGOK → Kwigillingok | GGV | PAGG | airport | 59.87569, -163.16809 | 171 |  |
| Approved | Marshall Don Hunter, Sr. (MDM) | MARSHALL DON HUNTER SR → Marshall Don Hunter Sr | MDM | PADM | airport | 61.86417, -162.02611 | 180 |  |
| Approved | Mekoryuk (MYU) | MEKORYUK → Mekoryuk | MYU | PAMY | airport | 60.37239, -166.27019 | 185 |  |
| Approved | Mountain Village (MOU) | MOUNTAIN VILLAGE → Mountain Village | MOU | PAMO | airport | 62.09478, -163.68286 | 190 |  |
| Approved | Napakiak (WNA) | NAPAKIAK → Napakiak | WNA | PANA | airport | 60.69033, -161.97850 | 193 |  |
| Approved | Napaskiak Airport & Seaplane (PKA) | NAPASKIAK → Napaskiak | PKA | PAPK | airport | 60.70291, -161.77831 | 193 | name differs |
| Approved | Nightmute (IGT) | NIGHTMUTE → Nightmute | IGT | PAGT | airport | 60.46917, -164.70404 | 196 |  |
| Approved | Nunapitchuk & Seaplane (16A) | NUNAPITCHUK → Nunapitchuk | 16A | PPIT | airport | 60.90600, -162.44058 | 205 | name differs |
| Approved | Pilot Station (0AK) | PILOT STATION → Pilot Station | 0AK | PAAC | airport | 61.96148, -162.94235 | 216 |  |
| Approved | Platinum (PTU) | PLATINUM → Platinum | PTU | PAPM | airport | 59.01783, -161.82719 | 217 |  |
| Approved | Quinhagak (AQH) | QUINHAGAK → Quinhagak | AQH | PAQH | airport | 59.75509, -161.84537 | 226 |  |
| Approved | Russian Mission/Kako (9AK2) | KAKO → Kako | 9AK2 | — | airport | 61.89900, -161.43972 | 229 | name differs |
| Approved | Russian Mission & Seaplane (RSH) | RUSSIAN MISSION → Russian Mission | RSH | PARS | airport | 61.77489, -161.31940 | 229 | name differs |
| Approved | St. Mary’s (KSM) | ST MARY'S → St Mary's | KSM | PASM | airport | 62.06082, -163.30184 | 231 |  |
| Approved | Scammon Bay & Seaplane (SCM) | SCAMMON BAY → Scammon Bay | SCM | PACM | airport | 61.84454, -165.57375 | 234 | name differs |
| Approved | Sheldon Point & Seaplane (SXP) | NUNAM IQUA → Nunam Iqua | SXP | PAAU | airport | 62.52042, -164.84765 | 205 | owner confirmed |
| Approved | Toksook Bay (OOK) | TOKSOOK BAY → Toksook Bay | OOK | PAOO | airport | 60.54134, -165.08718 | 265 |  |
| Approved | Tuluksak (TLT) | TULUKSAK → Tuluksak | TLT | PALT | airport | 61.08773, -160.92335 | 267 |  |
| Approved | Tuntutuliak (A61) | TUNTUTULIAK → Tuntutuliak | A61 | PAAJ | airport | 60.35111, -162.65461 | 267 |  |
| Approved | Tuntutuliak Seaplane (Z20) | TUNTUTULIAK → Tuntutuliak | Z20 | — | seaplane base | 60.34146, -162.66562 | 268 | name differs |
| Approved | Tununak (4KA) | TUNUNAK → Tununak | 4KA | POKA | airport | 60.56953, -165.24628 | 268 |  |

### AH: Bristol Bay (36)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Aleknagik Mission School (4AK7) | ALEKNAGIK MISSION STRIP → Aleknagik Mission Strip | 4AK7 | — | airport | 59.28092, -158.59720 | 40 | name differs |
| Approved | Aleknagik Seaplane (Z33) | ALEKNAGIK → Aleknagik | Z33 | — | seaplane base | 59.27398, -158.62359 | 40 | name differs |
| Approved | Aleknagik/New (5A8) | ALEKNAGIK /NEW → Aleknagik /New | 5A8 | — | airport | 59.28256, -158.61787 | 40 |  |
| Approved | Big Mountain (37AK) | BIG MOUNTAIN → Big Mountain | 37AK | PABM | military airfield | 59.36125, -155.25882 | 71 |  |
| Approved | Clarks Point (CLP) | CLARKS POINT → Clarks Point | CLP | PFCL | airport | 58.83369, -158.52939 | 92 |  |
| Approved | Dillingham (DLG) | DILLINGHAM → Dillingham | DLG | PADL | airport | 59.04467, -158.50550 | 103 |  |
| Approved | Egegik (EII) | EGEGIK → Egegik | EII | PAII | airport | 58.18549, -157.37543 | 107 |  |
| Approved | Ekuk (KKU) | EKUK → Ekuk | KKU | — | airport | 58.81119, -158.55884 | 109 |  |
| Approved | Ekwok (KEK) | EKWOK → Ekwok | KEK | PAAV | airport | 59.35684, -157.47114 | 109 |  |
| Approved | Fort Jensen (AK60) | FORT JENSEN → Fort Jensen | AK60 | — | airport | 57.88510, -157.09682 | 145 |  |
| Approved | Igiugig (IGG) | IGIUGIG → Igiugig | IGG | PAIG | airport | 59.32404, -155.90177 | 143 |  |
| Approved | Iliamna (ILI) | ILIAMNA → Iliamna | ILI | PAIL | airport | 59.75558, -154.91775 | 143–144 |  |
| Approved | Katmai National Park/Lake Brooks Seaplane (5Z9) | LAKE BROOKS → Lake Brooks | 5Z9 | — | seaplane base | 58.55484, -155.77739 | 153 | name differs |
| Approved | King Salmon & Seaplane (AKN) | KING SALMON → King Salmon | AKN | PAKN | airport | 58.67650, -156.64869 | 160 | name differs, colocated candidates |
| Approved | Kokhanok (9K2) | KOKHANOK → Kokhanok | 9K2 | PFKK | airport | 59.43329, -154.80259 | 166 |  |
| Approved | Koliganek (JZZ) | KOLIGANEK → Koliganek | JZZ | PAJZ | airport | 59.72675, -157.26025 | 166 |  |
| Approved | Manokotak (MBA) | MANOKOTAK → Manokotak | MBA | PAMB | airport | 58.93206, -158.90189 | 179 |  |
| Approved | Nakeen (76Z) | NAKEEN → Nakeen | 76Z | — | airport | 58.92760, -157.04715 | 191 |  |
| Approved | Naknek & Seaplane (5NK) | NAKNEK → Naknek | 5NK | — | airport | 58.73466, -157.02521 | 191 | name differs, colocated candidates |
| Approved | New Stuyahok (KNW) | NEW STUYAHOK → New Stuyahok | KNW | PANW | airport | 59.45153, -157.37317 | 195 |  |
| Approved | Nondalton (5NN) | NONDALTON → Nondalton | 5NN | PANO | airport | 59.98023, -154.83917 | 200 |  |
| Approved | Nushagak (AK21) | NUSHAGAK → Nushagak | AK21 | — | airport | 59.13258, -157.77718 | 104 |  |
| Approved | Pedro Bay (4K0) | PEDRO BAY → Pedro Bay | 4K0 | — | airport | 59.79694, -154.12997 | 212 |  |
| Approved | Pilot Point (PNP) | PILOT POINT → Pilot Point | PNP | PAPN | airport | 57.58038, -157.57196 | 215 |  |
| Approved | Port Alsworth/Natwick (AK51) | WILDER RUNWAY → Wilder Runway | 05K | PAKX | airport | 60.19848, -154.32305 | 220 | owner confirmed |
| Approved | Port Heiden (PTH) | PORT HEIDEN → Port Heiden | PTH | PAPH | airport | 56.95910, -158.63336 | 222 |  |
| Approved | Portage Creek (A14) | PORTAGE CREEK → Portage Creek | A14 | PAOC | airport | 58.90653, -157.71117 | 224 |  |
| Approved | Shannons Pond Seaplane (AA15) | SHANNONS POND → Shannons Pond | AA15 | — | seaplane base | 59.05898, -158.57719 | 104 | name differs |
| Approved | South Naknek Nr 2 (WSN) | SOUTH NAKNEK NR 2 → South Naknek Nr 2 | WSN | PFWS | airport | 58.70208, -157.00258 | 247 |  |
| Approved | Tibbetts (Naknek) (4AK9) | TIBBETTS → Tibbetts | 4AK9 | — | airport | 58.73427, -157.00714 | 192 |  |
| Approved | Togiak Village (TOG) | TOGIAK → Togiak | TOG | PATG | airport | 59.05356, -160.39678 | 264 | name differs |
| Approved | Twin Hills (A63) | TWIN HILLS → Twin Hills | A63 | — | airport | 59.07453, -160.27504 | 269 |  |
| Approved | Ugashik Bay (UGB) | UGASHIK BAY → Ugashik Bay | UGB | — | airport | 57.42536, -157.73987 | 216 |  |
| Approved | Ugashik/New (9A8) | UGASHIK → Ugashik | 9A8 | — | airport | 57.52343, -157.39599 | 271 | name differs |
| Approved | Port Alsworth (TPO) | PORT ALSWORTH → Port Alsworth | TPO | — | airport | 60.20433, -154.31887 | — |  |
| Approved | Port Alsworth weather (PJA) | PORT ALSWORTH weather reporting location → Port Alsworth Weather Reporting Location | PJA | — | weather station | 60.19933, -154.33553 | — | non airport |

### AF: Kuskokwim Valley (21)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | McGrath (MCG) | MC GRATH → Mc Grath | MCG | PAMC | airport | 62.95278, -155.60705 | 181 |  |
| Approved | McGrath Seaplane (16Z) | MC GRATH → Mc Grath | 16Z | — | seaplane base | 62.95799, -155.59318 | 182 | name differs |
| Approved | Aniak (ANI) | ANIAK → Aniak | ANI | PANI | airport | 61.58141, -159.54530 | 57 |  |
| Approved | Chuathbaluk (9A3) | CHUATHBALUK → Chuathbaluk | 9A3 | PACH | airport | 61.57906, -159.21564 | 90 |  |
| Approved | Crooked Creek (CJX) | CROOKED CREEK → Crooked Creek | CJX | PACJ | airport | 61.87112, -158.13796 | 100 |  |
| Approved | Farewell (0AA4) | FAREWELL → Farewell | 0AA4 | — | airport | 62.50918, -153.89063 | 119–120 |  |
| Approved | Farewell Lake SPB (FKK) | FAREWELL LAKE → Farewell Lake | FKK | PAFK | seaplane base | 62.54245, -153.62251 | 120 | name differs |
| Approved | Farewell Lake/Tin Creek (TNW) | TIN CREEK → Tin Creek | TNW | PAFL | airport | 62.53212, -153.61279 | 120 | name differs |
| Approved | Lime Village (2AK) | LIME VILLAGE → Lime Village | 2AK | — | airport | 61.35913, -155.44039 | 177 |  |
| Approved | Nixon Fork Mine (AK40) | NIXON FORK MINE → Nixon Fork Mine | AK40 | — | airport | 63.22918, -154.76034 | 182 |  |
| Approved | Nikolai (FSP) | NIKOLAI → Nikolai | FSP | PAFS | airport | 63.01856, -154.35844 | 197 |  |
| Approved | Red Devil (RDV) | RED DEVIL → Red Devil | RDV | — | airport | 61.78806, -157.35025 | 228 |  |
| Approved | Sleetmute (SLQ) | SLEETMUTE → Sleetmute | SLQ | PASL | airport | 61.70051, -157.16585 | 245 |  |
| Approved | Sparrevohn LRRS (SVW) | SPARREVOHN LRRS → Sparrevohn LRRS | SVW | PASV | military airfield | 61.09711, -155.57481 | 247–248 |  |
| Approved | Stony River 2 (SRV) | STONY RIVER 2 → Stony River 2 | SRV | — | airport | 61.78975, -156.58853 | 250 |  |
| Approved | Tatalina LRRS (TLJ) | TATALINA LRRS → Tatalina LRRS | TLJ | PATL | military airfield | 62.89492, -155.97801 | 256 |  |
| Approved | Tatitna (8KA) | TATITNA → Tatitna | 8KA | — | airport | 62.29329, -153.36195 | 258 |  |
| Approved | Telida (2K5) | TELIDA → Telida | 2K5 | — | airport | 63.37898, -153.28422 | 260 |  |
| Approved | Downwind Landing (AK53) | STONY MOUNTAIN LODGE → Stony Mountain Lodge | AK53 | — | airport | 61.25709, -153.79788 | — | owner confirmed |
| Approved | Rainy Pass Lodge (6AK) | RAINY PASS LODGE → Rainy Pass Lodge | 6AK | — | airport | 62.08414, -152.71752 | 227 |  |
| Approved | Puntilla Lake (PTI) | PUNTILLA LAKE weather reporting location → Puntilla Lake Weather Reporting Location | PTI | — | weather station | 62.07331, -152.73308 | — | non airport |

### AC: Copper River Basin (21)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Tazlina (Z14) | TAZLINA → Tazlina | Z14 | — | airport | 62.06479, -146.46052 | 259 |  |
| Approved | Tazlina/Smokey Lake Seaplane (5AK) | TAZLINA/SMOKEY LAKE → Tazlina/Smokey Lake | 5AK | — | seaplane base | 62.06345, -146.44947 | 260 | name differs |
| Approved | Chistochina (CZO) | CHISTOCHINA → Chistochina | CZO | — | airport | 62.56233, -144.67244 | 89 |  |
| Approved | Chitina (CXC) | CHITINA → Chitina | CXC | PAAX | airport | 61.58320, -144.42980 | 90 |  |
| Approved | Copper Center 2 (Z93) | COPPER CENTER 2 → Copper Center 2 | Z93 | — | airport | 61.94119, -145.29408 | 96 |  |
| Approved | Eureka (AZK) | AWOS-3P EUREKA → AWOS-3p Eureka | AZK | — | weather station | 61.93700, -147.16887 | — | non airport |
| Approved | Glacier Creek (KGZ) | GLACIER CREEK → Glacier Creek | KGZ | — | airport | 61.45513, -142.38095 | 126 |  |
| Approved | Gulkana (GKN) | GULKANA → Gulkana | GKN | PAGK | airport | 62.15433, -145.45529 | 128–129 |  |
| Approved | Lake Louise (Z55) | LAKE LOUISE → Lake Louise | Z55 | PAAO | airport | 62.29162, -146.57735 | 174 |  |
| Approved | Lake Louise Seaplane (13S) | LAKE LOUISE → Lake Louise | 13S | — | seaplane base | 62.28286, -146.51887 | 174 | name differs |
| Approved | May Creek (MYK) | MAY CREEK → May Creek | MYK | — | airport | 61.33616, -142.68589 | 180 |  |
| Approved | McCarthy Jakes Bar (AK0) | JAKES BAR → Jakes Bar | AK0 | — | airport | 61.21887, -142.89121 | 183 | name differs |
| Approved | McCarthy (15Z) | MCCARTHY → Mccarthy | 15Z | PAMX | airport | 61.43782, -142.90250 | 183 |  |
| Approved | Swift Creek (McCarthy area) (AK31) | SWIFT CREEK → Swift Creek | AK31 | — | airport | 61.41122, -143.00124 | 183 |  |
| Approved | Paxson (PXK) | PAXSON → Paxson | PXK | PAXK | airport | 63.02458, -145.50055 | 211 |  |
| Approved | Sheep Mountain (SMU) | SHEEP MOUNTAIN → Sheep Mountain | SMU | PASP | airport | 61.81128, -147.50905 | 239 |  |
| Approved | Slana/Duffys Tavern (DDT) | DUFFYS TAVERN → Duffys Tavern | DDT | — | airport | 62.72461, -143.92051 | 244 | name differs |
| Approved | Tahneta Pass RCO (HNE) | TAHNETA PASS RCO → Tahneta Pass RCO | HNE | — | comm outlet | 61.83256, -147.32787 | — | non airport |
| Approved | Tolsona Lake Seaplane (58A) | TOLSONA LAKE → Tolsona Lake | 58A | — | seaplane base | 62.11341, -146.04107 | 266 | name differs |
| Approved | Mankomen Lake (4AK5) | MANKOMEN LAKE → Mankomen Lake | 4AK5 | — | airport | 62.98988, -144.48000 | — |  |
| Approved | Nabesna (IBN) | DEVILS MOUNTAIN LODGE → Nabesna | IBN | — | airport | 62.40185, -142.99547 | — | owner confirmed |

### AE: Kodiak Island (17)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Kulik Lake (LKK) | KULIK LAKE → Kulik Lake | LKK | PAKL | airport | 58.96501, -155.09561 | 170 |  |
| Approved | Levelock (9Z8) | LEVELOCK → Levelock | 9Z8 | PAAI | airport | 59.12708, -156.85989 | 177 |  |
| Approved | Akhiok (AKK) | AKHIOK → Akhiok | AKK | PAKH | airport | 56.93869, -154.18256 | 37 |  |
| Approved | Karluk (KYK) | KARLUK → Karluk | KYK | PAKY | airport | 57.56606, -154.45381 | 151 |  |
| Approved | Karluk Lake Seaplane (KKL) | KARLUK LAKE → Karluk Lake | KKL | — | seaplane base | 57.36704, -154.02759 | 151 | name differs |
| Approved | Kodiak (ADQ) | KODIAK → Kodiak | ADQ | PADQ | airport | 57.74979, -152.49394 | 164–165 |  |
| Approved | Kodiak (Lily Lake) Seaplane (9Z3) | KODIAK/LILLY LAKE → Kodiak/Lilly Lake | 9Z3 | — | seaplane base | 57.80258, -152.38273 | 165 | name differs |
| Approved | Kodiak Muni (KDK) | KODIAK MUNI → Kodiak Muni | KDK | PAKD | airport | 57.80592, -152.37384 | 165 |  |
| Approved | Trident Basin Seaplane (T44) | TRIDENT BASIN → Trident Basin | T44 | — | seaplane base | 57.78083, -152.39139 | 166 | name differs |
| Approved | Larsen Bay (2A3) | LARSEN BAY → Larsen Bay | 2A3 | PALB | airport | 57.53508, -153.97667 | 175 |  |
| Approved | Lazy Bay/Alitak Seaplane (ALZ) | ALITAK → Alitak | ALZ | — | seaplane base | 56.89621, -154.24686 | 176 | name differs |
| Approved | Moser Bay Seaplane (KMY) | MOSER BAY → Moser Bay | KMY | — | seaplane base | 57.02559, -154.14592 | 189 | name differs |
| Approved | Old Harbor (6R7) | OLD HARBOR → Old Harbor | 6R7 | — | airport | 57.21831, -153.26983 | 206 |  |
| Approved | Ouzinkie (4K5) | OUZINKIE → Ouzinkie | 4K5 | PAAE | airport | 57.94216, -152.46499 | 207 |  |
| Approved | Port Bailey Seaplane (KPY) | PORT BAILEY → Port Bailey | KPY | — | seaplane base | 57.93011, -153.04056 | 220 | name differs |
| Approved | Port Lions (ORI) | PORT LIONS → Port Lions | ORI | PORI | airport | 57.88493, -152.84757 | 222 |  |
| Approved | West Point Village Seaplane (KWP) | WEST POINT VILLAGE → West Point Village | KWP | — | seaplane base | 57.77011, -153.54895 | 283 | name differs |

### AI: Alaska Peninsula, Port Heiden to Unimak Pass (14)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Bear Lake - Johnson’s Landing (Z52) | JOHNSONS LANDING → Johnsons Landing | Z52 | — | airport | 56.03669, -160.26621 | 65 | name differs |
| Approved | Cold Bay (CDB) | COLD BAY → Cold Bay | CDB | PACD | airport | 55.20592, -162.72625 | 94 |  |
| Approved | False Pass (KFP) | FALSE PASS → False Pass | KFP | PAKF | airport | 54.84786, -163.40711 | 119 |  |
| Approved | Herendeen Bay (AK33) | HERENDEEN BAY → Herendeen Bay | AK33 | — | airport | 55.80139, -160.89925 | 133 |  |
| Approved | King Cove (KVC) | KING COVE → King Cove | KVC | PAVC | airport | 55.11638, -162.26654 | 159 |  |
| Approved | Nelson Lagoon (OUL) | NELSON LAGOON → Nelson Lagoon | OUL | PAOU | airport | 56.00754, -161.16037 | 194 |  |
| Approved | Perryville (PEV) | PERRYVILLE → Perryville | PEV | PAPE | airport | 55.90672, -159.16083 | 213 |  |
| Approved | Port Moller (1AK3) | PORT MOLLER → Port Moller | 1AK3 | PAAL | airport | 56.00599, -160.56079 | 94 |  |
| Approved | Sand Point (SDP) | SAND POINT → Sand Point | SDP | PASD | airport | 55.31370, -160.52142 | 233 |  |
| Approved | Squaw Harbor Seaplane (36H) | SQUAW HARBOR → Squaw Harbor | 36H | — | seaplane base | 55.23334, -160.55203 | 248 | name differs |
| Approved | Chignik (AJC) | CHIGNIK → Chignik | AJC | PAJC | airport | 56.31146, -158.37324 | 87 |  |
| Approved | Chignik Bay Seaplane (Z78) | CHIGNIK BAY → Chignik Bay | Z78 | — | seaplane base | 56.29561, -158.40148 | 88 | name differs |
| Approved | Chignik Flats/Lagoon (KCL) | CHIGNIK LAGOON → Chignik Lagoon | KCL | — | airport | 56.31097, -158.53449 | 88 | name differs |
| Approved | Chignik Lake (A79) | CHIGNIK LAKE → Chignik Lake | A79 | — | airport | 56.25546, -158.77783 | 88 |  |

### FF: Lower Yukon Valley (12)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Anvik (ANV) | ANVIK → Anvik | ANV | PANV | airport | 62.64733, -160.19006 | 59 |  |
| Approved | Anvik Seaplane (K40) | ANVIK → Anvik | K40 | — | seaplane base | 62.65622, -160.20545 | 60 | name differs |
| Approved | Flat (FLT) | FLAT → Flat | FLT | PAFT | airport | 62.45278, -157.98675 | 121 |  |
| Approved | Grayling (KGX) | GRAYLING → Grayling | KGX | PAGX | airport | 62.89209, -160.06640 | 128 |  |
| Approved | Holy Cross (HCA) | HOLY CROSS → Holy Cross | HCA | PAHC | airport | 62.18831, -159.77494 | 134 |  |
| Approved | Ophir (Z17) | OPHIR → Ophir | Z17 | — | airport | 63.14592, -156.52891 | 207 |  |
| Approved | Shageluk (& Seaplane) (SHX) | SHAGELUK → Shageluk | SHX | PAHX | airport | 62.69231, -159.56922 | 238 |  |
| Approved | Yankee Creek (A77) | YANKEE CREEK 2 → Yankee Creek 2 | A77 | — | airport | 63.00187, -156.36736 | 293 | name differs |
| Approved | Kaltag (KAL) | KALTAG → Kaltag | KAL | PAKV | airport | 64.31898, -158.74131 | 149 |  |
| Approved | Nulato (NUL) | NULATO → Nulato | NUL | PANU | airport | 64.72933, -158.07422 | 204 |  |
| Approved | Galena (GAL) | EDWARD G PITKA SR → Galena | GAL | PAGA | airport | 64.73619, -156.93455 | 124 | owner confirmed |
| Approved | Ruby (RBY) | RUBY → Ruby | RBY | PARY | airport | 64.72722, -155.46989 | 229 |  |

### FG: Arctic Slope, Coastal (11)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Cape Lisburne (LUR) | CAPE LISBURNE LRRS → Cape Lisburne LRRS | LUR | PALU | military airfield | 68.87513, -166.11108 | 79 | name differs |
| Approved | Point Lay (PIZ) | POINT LAY LRRS → Point Lay LRRS | PIZ | PPIZ | airport | 69.73289, -163.00533 | 218 | name differs |
| Approved | Wainwright (AWI) | WAINWRIGHT → Wainwright | AWI | PAWI | airport | 70.63800, -159.99475 | 276 |  |
| Approved | Atqasuk (ATK) | ATQASUK EDWARD BURNELL SR MEML → Atqasuk Edward Burnell Sr Meml | ATK | PATQ | airport | 70.46711, -157.43567 | 62 | name differs |
| Approved | Barrow (BRW) | WILEY POST-WILL ROGERS MEML → Wiley Post-Will Rogers Meml | BRW | PABR | airport | 71.28486, -156.76858 | 274 | owner confirmed |
| Approved | Umiat (UMT) | UMIAT → Umiat | UMT | PAUM | airport | 69.37111, -152.13498 | 271 |  |
| Approved | Nuiqsut (AQT) | NUIQSUT → Nuiqsut | AQT | PAQT | airport | 70.20983, -151.00647 | 204 |  |
| Approved | Nuiqsut (AK15) | ALPINE AIRSTRIP → Nuiqsut | AK15 | PALP | airport | 70.34428, -150.94475 | 203 | owner confirmed |
| Approved | Kuparuk (UBW) | UGNU-KUPARUK → Ugnu-Kuparuk | UBW | PAKU | airport | 70.33067, -149.59806 | 170 | name differs |
| Approved | Deadhorse (SCC) | DEADHORSE → Deadhorse | SCC | PASC | airport | 70.19475, -148.46516 | 101 |  |
| Approved | Barter Island LRRS (BTI) | BARTER ISLAND → Barter Island | BTI | PABA | airport | 70.11311, -143.65361 | 64 | name differs |

### FC: Tanana Valley (10)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Nenana (ENN) | NENANA MUNI → Nenana Muni | ENN | PANN | airport | 64.54730, -149.07393 | 195 | name differs |
| Approved | McKinley Park (INR) | MC KINLEY NTL PARK → Mc Kinley Ntl Park | INR | PAIN | airport | 63.73260, -148.91064 | 184 | name differs |
| Approved | Fairbanks (FAI) | FAIRBANKS INTL → Fairbanks Intl | FAI | PAFA | airport | 64.81536, -147.85667 | 116–117 | name differs |
| Approved | Ft. Wainwright/Ladd AAF (FBK) | LADD AAF → Ladd AAF | FBK | PAFB | military airfield | 64.83761, -147.61449 | 172–173 | name differs |
| Approved | Eielson AFB (EIL) | EIELSON AFB → Eielson AFB | EIL | PAEI | military airfield | 64.66564, -147.10143 | 108–109 |  |
| Approved | Delta Junction Ft. Greeley (BIG) | ALLEN AAF → Delta Junction Ft. Greeley | BIG | PABI | military airfield | 63.99516, -145.72004 | 42 | owner confirmed |
| Approved | Northway (ORT) | NORTHWAY → Northway | ORT | PAOR | airport | 62.96117, -141.92808 | 202 |  |
| Approved | Manley Hot Springs (MLY) | MANLEY HOT SPRINGS → Manley Hot Springs | MLY | PAML | airport | 64.98794, -150.64758 | 179 |  |
| Approved | Healy River (HRR) | HEALY RIVER → Healy River | HRR | PAHV | airport | 63.86758, -148.96883 | 132 |  |
| Approved | Minchumina (MHM) | MINCHUMINA → Minchumina | MHM | PAMH | airport | 63.88597, -152.30183 | 187 |  |

### FI: Northern Seward Peninsula and Lower Kobuk Valley (9)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Shishmaref (SHH) | SHISHMAREF → Shishmaref | SHH | PASH | airport | 66.24958, -166.08936 | 239 |  |
| Approved | Deering (DEE) | DEERING → Deering | DEE | PADE | airport | 66.06911, -162.76706 | 102 |  |
| Approved | Buckland (BVK) | BUCKLAND → Buckland | BVK | PABL | airport | 65.98156, -161.14914 | 77 |  |
| Approved | Selawik (WLK) | SELAWIK → Selawik | WLK | PASK | airport | 66.60014, -159.98575 | 235 |  |
| Approved | Kotzebue (OTZ) | RALPH WIEN MEML → Kotzebue | OTZ | PAOT | airport | 66.88481, -162.59814 | 168 | owner confirmed |
| Approved | Noatak (WTK) | NOATAK → Noatak | WTK | PAWN | airport | 67.56117, -162.98042 | 198 |  |
| Approved | Kivalina (KVL) | KIVALINA → Kivalina | KVL | PAVL | airport | 67.73614, -164.56350 | 161 |  |
| Approved | Red Dog (DGG) | RED DOG → Red Dog | DGG | PADG | airport | 68.03211, -162.89919 | 228 |  |
| Approved | Point Hope (PHO) | POINT HOPE → Point Hope | PHO | PAPO | airport | 68.34813, -166.79913 | 218 |  |

### FJ: Seward Peninsula and Eastern Norton Sound (8)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Teller (TER) | TELLER → Teller | TER | PATE | airport | 65.24039, -166.33939 | 261 |  |
| Approved | Nome (OME) | NOME → Nome | OME | PAOM | airport | 64.51256, -165.44439 | 199 |  |
| Approved | Golovin (GLV) | GOLOVIN → Golovin | GLV | PAGL | airport | 64.55046, -163.00717 | 126 |  |
| Approved | Koyuk (KKA) | KOYUK ALFRED ADAMS → Koyuk Alfred Adams | KKA | PAKK | airport | 64.93953, -161.15428 | 169 | name differs |
| Approved | Unalakleet (UNK) | UNALAKLEET → Unalakleet | UNK | PAUN | airport | 63.88850, -160.79911 | 272 |  |
| Approved | St. Michael (SMK) | ST MICHAEL → St Michael | SMK | PAMK | airport | 63.49006, -162.11039 | 231 |  |
| Approved | Shaktoolik (2C7) | SHAKTOOLIK → Shaktoolik | 2C7 | PFSH | airport | 64.37108, -161.22397 | 238 |  |
| Approved | White Mountain (WMO) | WHITE MOUNTAIN → White Mountain | WMO | PAWM | airport | 64.68919, -163.41275 | 284 |  |

### AD: Central Gulf Coast (7)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Whittier (IEM) | WHITTIER → Whittier | IEM | PAWR | airport | 60.77717, -148.71965 | 284–285 |  |
| Approved | Seward (SWD) | SEWARD → Seward | SWD | PAWD | airport | 60.12989, -149.41663 | 237 |  |
| Approved | Lawing (9Z9) | LAWING → Lawing | 9Z9 | — | airport | 60.41188, -149.36934 | 175 |  |
| Approved | Cordova (CDV) | MERLE K (MUDHOLE) SMITH → Cordova | CDV | PACV | airport | 60.49164, -145.47756 | 98 | owner confirmed |
| Approved | Middleton Island (MDO) | MIDDLETON ISLAND → Middleton Island | MDO | PAMD | airport | 59.44994, -146.30724 | 187 |  |
| Approved | Valdez (VDZ) | VALDEZ PIONEER FLD → Valdez Pioneer Fld | VDZ | PAVD | airport | 61.13422, -146.24477 | 275 | name differs |
| Approved | Portage Glacier (POR) | ASOS PORTAGE GLACIER - PORTAGE VISITOR CENTER → ASOS Portage Glacier - Portage Visitor Center | POR | — | weather station | 60.78444, -148.84111 | — | non airport |

### AJ: Unimak Pass to Adak (6)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Adak Island (ADK) | ADAK → Adak | ADK | PADK | airport | 51.88358, -176.64248 | 36 | name differs |
| Approved | Akutan (7AK) | AKUTAN → Akutan | 7AK | PAUT | airport | 54.14461, -165.60411 | 39 |  |
| Approved | Atka (AKA) | ATKA → Atka | AKA | PAAK | airport | 52.22058, -174.20619 | 61 |  |
| Approved | Cape Sarichef (26AK) | CAPE SARICHEF → Cape Sarichef | 26AK | PACS | airport | 54.58243, -164.91448 | 82 |  |
| Approved | Nikolski AS (IKO) | NIKOLSKI AS → Nikolski AS | IKO | PAKO | airport | 52.94156, -168.84903 | 197 |  |
| Approved | Unalaska/Dutch Harbor (DUT) | UNALASKA → Unalaska | DUT | PADU | airport | 53.89894, -166.54503 | 273 | name differs |

### JD: South Southeastern Alaska (6)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Annette (ANN) | ANNETTE ISLAND → Annette Island | ANN | PANT | airport | 55.04229, -131.57090 | 57–58 | name differs |
| Approved | Metlakatla (MTM) | METLAKATLA → Metlakatla | MTM | PAMM | seaplane base | 55.13077, -131.57431 | 186 |  |
| Approved | Ketchikan (KTN) | KETCHIKAN INTL → Ketchikan Intl | KTN | PAKT | airport | 55.35408, -131.71122 | 157 | name differs |
| Approved | Hydaburg (HYG) | HYDABURG → Hydaburg | HYG | PAHY | seaplane base | 55.20632, -132.82831 | 141 |  |
| Approved | Klawock (AKW) | KLAWOCK → Klawock | AKW | PAKW | airport | 55.57922, -133.07600 | 162 |  |
| Approved | Wrangell (WRG) | WRANGELL → Wrangell | WRG | PAWG | airport | 56.48433, -132.36983 | 287–288 |  |

### JC: Central Southeastern Alaska (6)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Petersburg (PSG) | PETERSBURG JAMES A JOHNSON → Petersburg James A Johnson | PSG | PAPG | airport | 56.80147, -132.94622 | 214–215 | name differs |
| Approved | Kake (AFE) | KAKE → Kake | AFE | PAFE | airport | 56.96136, -133.91026 | 147 |  |
| Approved | Angoon (AGN) | ANGOON → Angoon | AGN | PAGN | seaplane base | 57.50356, -134.58509 | 56 |  |
| Approved | Hoonah (HNH) | HOONAH → Hoonah | HNH | PAOH | airport | 58.09620, -135.40876 | 137 |  |
| Approved | Hoonah SPB (OOH) | HOONAH → Hoonah | OOH | POOH | seaplane base | 58.11216, -135.45181 | 138 | name differs |
| Approved | Juneau (JNU) | JUNEAU INTL → Juneau Intl | JNU | PAJN | airport | 58.35471, -134.57847 | 146–147 | name differs |

### FB: Upper Yukon Valley (6)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Tanana (TAL) | RALPH M CALHOUN MEML → Tanana | TAL | PATA | airport | 65.17439, -152.10811 | 255 | owner confirmed |
| Approved | Eagle (EAA) | EAGLE → Eagle | EAA | PAEG | airport | 64.77808, -141.14961 | 105 |  |
| Approved | Fort Yukon (FYU) | FORT YUKON → Fort Yukon | FYU | PFYU | airport | 66.57242, -145.24633 | 122 |  |
| Approved | Arctic Village (ARC) | ARCTIC VILLAGE → Arctic Village | ARC | PARC | airport | 68.11467, -145.57942 | 61 |  |
| Approved | Central (CEM) | CENTRAL → Central | CEM | PACE | airport | 65.57394, -144.78089 | 83 |  |
| Approved | Beaver (WBQ) | BEAVER → Beaver | WBQ | PAWB | airport | 66.36222, -147.40650 | 66 |  |

### FE: Koyukuk and Upper Kobuk Valley (6)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Ambler (AFM) | AMBLER → Ambler | AFM | PAFM | airport | 67.10620, -157.85716 | 43 |  |
| Approved | Shungnak (SHG) | SHUNGNAK → Shungnak | SHG | PAGH | airport | 66.88808, -157.16242 | 240 |  |
| Approved | Huslia (HLA) | HUSLIA → Huslia | HLA | PAHL | airport | 65.69786, -156.35139 | 140 |  |
| Approved | Indian Mountain LRRS (UTO) | INDIAN MOUNTAIN LRRS → Indian Mountain LRRS | UTO | PAIM | military airfield | 65.99277, -153.70349 | 144 |  |
| Approved | Bettles (BTT) | BETTLES → Bettles | BTT | PABT | airport | 66.91394, -151.52906 | 69 |  |
| Approved | Prospect Creek (PPC) | PROSPECT CREEK → Prospect Creek | PPC | PAPR | airport | 66.81406, -150.64361 | 224 |  |

### JB: Lynn Canal and Glacier Bay (5)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Funter Bay (FNR) | FUNTER BAY → Funter Bay | FNR | PANR | seaplane base | 58.25439, -134.89791 | 123 |  |
| Approved | Elfin Cove (ELV) | ELFIN COVE → Elfin Cove | ELV | PAEL | seaplane base | 58.19518, -136.34739 | 110 |  |
| Approved | Gustavus (GST) | GUSTAVUS → Gustavus | GST | PAGS | airport | 58.42528, -135.70742 | 129–130 |  |
| Approved | Haines (HNS) | HAINES → Haines | HNS | PAHN | airport | 59.24383, -135.52354 | 130–131 |  |
| Approved | Skagway (SGY) | SKAGWAY → Skagway | SGY | PAGY | airport | 59.46020, -135.31686 | 243 |  |

### FK: St. Lawrence Island and West Norton Sound (5)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Gambell (GAM) | GAMBELL → Gambell | GAM | PAGM | airport | 63.76662, -171.73278 | 124 |  |
| Approved | Savoonga (SVA) | SAVOONGA → Savoonga | SVA | PASA | airport | 63.68628, -170.49317 | 233 |  |
| Approved | Wales (IWK) | WALES → Wales | IWK | PAIW | airport | 65.62256, -168.09497 | 277 |  |
| Approved | Tin City LRRS (TNC) | TIN CITY LRRS → Tin City LRRS | TNC | PATC | military airfield | 65.56403, -167.92246 | 263 |  |
| Approved | Port Clarence (KPC) | PORT CLARENCE CGS → Port Clarence CGS | KPC | PAPC | military airfield | 65.25346, -166.85763 | 221 | name differs |

### JF: Southeast Coastal Waters (3)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Sitka (SIT) | SITKA ROCKY GUTIERREZ → Sitka Rocky Gutierrez | SIT | PASI | airport | 57.04683, -135.36107 | 242 | name differs |
| Approved | Port Alexander (AHP) | PORT ALEXANDER → Port Alexander | AHP | PAAP | seaplane base | 56.24684, -134.64815 | 219 |  |
| Approved | Biorka Island (BKA) | BIORKA ISLAND VORTAC → Biorka Island Vortac | BKA | — | navaid | 56.85941, -135.55131 | — | non airport |

### FH: North Slope of the Brooks Range (3)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Anaktuvuk Pass (AKP) | ANAKTUVUK PASS → Anaktuvuk Pass | AKP | PAKP | airport | 68.13361, -151.74333 | 43 |  |
| Approved | Galbraith Lake (GBH) | GALBRAITH LAKE → Galbraith Lake | GBH | PAGB | airport | 68.47967, -149.48992 | 123 |  |
| Approved | Chandalar Lake (WCR) | CHANDALAR LAKE → Chandalar Lake | WCR | PALR | airport | 67.50452, -148.48322 | 84 |  |

### AK: Adak to Attu (2)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Attu/Casco Cove CGS (ATU) | CASCO COVE CGS → Casco Cove CGS | ATU | PAAT | military airfield | 52.83254, 173.17555 | 82 | name differs |
| Approved | Eareckson AS, Shemya (SYA) | EARECKSON AS → Eareckson AS | SYA | PASY | military airfield | 52.71226, 174.11359 | 106 | name differs |

### AL: Pribilof Islands and Southeastern Bering Sea (2)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | St. George (PBV) | ST GEORGE → St George | PBV | PAPB | airport | 56.57736, -169.66372 | 230 |  |
| Approved | St. Paul Island (SNP) | ST PAUL ISLAND → St Paul Island | SNP | PASN | airport | 57.16631, -170.22256 | 232 |  |

### JE: Eastern Gulf Coast (1)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Approved | Yakutat (YAK) | YAKUTAT → Yakutat | YAK | PAYA | airport | 59.50332, -139.66027 | 292 |  |

### Unassigned: Unassigned (1)

| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Needs review** | Snowshoe Lake (LLK) | — | — | — | — | — | — | **study area unassigned**, **code not found** |

## Excluded by the owner

- Kwigillingok Seaplane (KWK): 2026-12-02: Owner (OPEN_QUESTIONS.md): removed from the core list.
- Newtok (EWU): 2026-12-02: Owner: remove Newtok entirely.
- Newtok Seaplane (WWT): 2026-12-02: Owner: remove Newtok entirely.
- Taylor Mountain Mine (AK64): 2026-12-02: Owner (OPEN_QUESTIONS.md): removed from the core list.
- Kvichak (Diamond J) (9Z7): 2026-12-02: Owner (OPEN_QUESTIONS.md): removed from the core list.
- Clearwater (Z86): 2026-12-02: Owner (OPEN_QUESTIONS.md): removed from the core list.
- Kasitsna Bay (5Z7): 2026-12-01: Owner: removed from the core list (5Z7 not in current FAA data).
- Jonesville Mine (JVM): 2026-12-01: Owner: removed from the core list (JVM not in current FAA data).
- Talkeetna/Bald Mountain (2AK7): 2026-12-01: Owner: removed from the core list (2AK7 is HELIO (Big Lake); no Bald Mountain facility found).

## Not yet processed

0 input rows are outside the Phase 1 sample and will be matched in Phase 3.
