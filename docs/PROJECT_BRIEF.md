# Quick Knowledge: Project Brief

Version 2, November 30, 2026. Owner and reviewer: Liam.

## 1. What this is

Quick Knowledge is a static study site, hosted on GitHub Pages, for new Flight Service trainees coming out of the Alaska Flight Service Training Academy and entering the operations environment. It teaches Alaska locations, terrain and common bush aircraft through short, interactive practice.

It is an unofficial study aid. Every page and printout shows: **"Unofficial study aid. Not for operational use."**

### Goals

- Connect each location's name, identifiers and place on the map.
- Recognize common bush aircraft by their visible features.
- Build a mental picture of Alaska's terrain.
- Separate what to memorize from what to look up.
- Stay current with little manual upkeep.

### Not in version 1

- Accounts, a backend, or instructor score tracking
- Operational or flight-planning use
- Supplementary locations (anything beyond the core list in the appendix). Don't research or add them. Keep the data model able to add sets later.
- Locations outside Alaska

## 2. Content rules (non-negotiable)

1. The site is 100% publicly accessible information. No internal information.
2. Every published fact, image and map layer traces to a public source. Each record stores its source link and the date checked.
3. The appendix only says which locations to include. Its names, codes and study areas are unverified hints, not sources.
4. Don't request, use or add any training materials to the repository.
5. Exclude internal procedures, phone or dial information, facility agreements, and test content or scoring.
6. Frequencies are not a memorization item. Leave them out of the data shown on the site, cards and quizzes. The linked Chart Supplement covers lookup.
7. Write weather and terrain text fresh from public references.
8. Use only public-domain or reuse-licensed images and map data. Store author, license and source, and show required credit.
9. Never invent a code, coordinate, cue, aircraft fact or source. Anything unverified goes on a review list.

### Review workflow

- Liam reviews the site's information.
- Records and content carry a status: `draft`, `approved` or `needs_review`.
- Local and preview builds show drafts with a visible badge. The public build includes only approved content.
- Generate a readable review report that supports approving an area at a time.
- Automated data changes are proposed for review (for example, as a pull request). They are not published directly.

## 3. Pages

All pages share one location data set.

| Page | What the trainee does |
| --- | --- |
| Home | Resumes practice, sees progress, follows a suggested area order |
| Map | Explores locations by area and opens detail panels |
| Practice | Flash cards, map quizzes, printable maps, lookup exercises |
| Aircraft | Browses, compares and drills aircraft types |
| Terrain | Explores terrain in 2D or 3D and takes feature quizzes |
| Reference | Airspace, routes, weather patterns, sources and data dates |

Suggested first study area: Cook Inlet and Susitna Valley (AB), in small groups. Trainees can choose any area.

## 4. Locations

### Data record

| Field | Notes |
| --- | --- |
| `id` | Permanent internal ID. Never derived only from a code. |
| `name` | Display name, checked against current FAA data |
| `facility_type` | Airport, seaplane base, heliport, military site, weather site, place, etc. |
| `faa_id` | Optional |
| `icao_id` | Optional |
| `lat`, `lon` | From a public source |
| `study_areas` | One primary area. Flag conflicts for review. |
| `cue` | Approximate-location text |
| `chart_supplement` | Link data, generated each edition |
| `sources`, `checked_on`, `status` | Provenance and review |

Rules:

- Include every core location, with or without an FAA or ICAO identifier.
- Never build an ICAO code by adding "PA" to the FAA ID. Take it from FAA data.
- Some FAA identifiers have four characters (for example 26AK). Never treat those as ICAO codes.
- Match each lookup code against FAA NASR data, and compare names and coordinates. A matching code alone isn't proof.
- Some entries aren't airports. Check other public FAA datasets (navaids, weather stations, location identifiers). Put anything unmatched on the review list.
- Tell apart records with the same or similar names by showing facility type.

### Flash cards

| Direction | Side A | Side B |
| --- | --- | --- |
| Forward | Full name, plus cue if the toggle is on | FAA ID and ICAO ID, labeled separately |
| Reverse (in v1) | FAA ID and ICAO ID, labeled separately | Full name, plus cue if the toggle is on |

- Show only the codes a location has. If a code is missing, omit it and its label, with no placeholder or "none" message.
- Leave locations with neither code out of flash card decks in both directions. Keep them on the map and printouts, and put them on the review list.
- In reverse mode, show the cue only with the name so it isn't a hint.
- Don't create a separate deck for unusual or tricky codes. They stay in their normal area decks.
- Decks filter by one or more study areas. Missed cards return sooner.
- Tap or press Space to flip. Rate with on-screen buttons or the keyboard.

### Show approximate location

- A toggle, off by default.
- One primary cue per location from a shared, consistent list. Examples: "In the Anchorage Bowl", "In the Y-K Delta", "North of the Alaska Range".
- Map boundaries may suggest cues, but Liam approves each one.
- A cue must not contain the answer or repeat the location's name.

### Map

- Filter pins by study area and facility type. Search by name or either code.
- The detail panel leads with name, codes, area and cue, then links to that location's Chart Supplement page.
- Map quizzes: find the named location, and name the highlighted one.

### Chart Supplement links

The old problem: Chart Supplement Alaska URLs change with every 56-day edition.

- Source: [FAA Digital Chart Supplement](https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/dafd/). The download contains single-page PDFs and an XML search database.
- Approach to prototype: a scheduled GitHub Action fetches the current edition and republishes location pages at unchanging paths, such as `charts/ANC.pdf`.
- Show the effective date. Flag missing, unmatched or expired entries.
- Test entries that run over several pages. A 2021 FAA recommendation indicated the XML listed only the first page of these. Check what it does now.
- Handle locations with no FAA ID through the internal ID.
- On the planning date, the edition seen was October 29, 2026, with the next on December 24, 2026. Verify current dates.
- This approach is untested. If it fails, report why and propose a fallback before building around it.

### Printable maps

- Whole state or one study area. Statewide uses 11×17 with Anchorage and Mat-Su insets. Area sheets use letter or tabloid.
- Three versions: blank labels, numbered with an answer column, and answer key.
- Pins with leader lines. Labels never overlap and stay large enough to write in.
- The statewide set may span several pages. Don't force every location onto one sheet.
- Save hand-set label adjustments in the repository.
- White, ink-light print styles. Test actual print or PDF output.

## 5. Terrain and 3D

| Data option | Best use | Terms |
| --- | --- | --- |
| [AWS Terrain Tiles](https://aws.amazon.com/public-datasets/terrain) | First prototype: ready-made tiles | [Attribution required](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) |
| [USGS Alaska elevation data](https://www.usgs.gov/core-science-systems/ngp/user-engagement-office/alaska-mapping-initiative) (IfSAR, 5 m) | Detailed custom areas if needed; requires processing | Free for any use |
| [USGS 3DEP](https://www.sciencebase.gov/catalog/item/4f70aaece4b058caae3f8de9) (about 60 m) | Smaller starting point for custom statewide tiles | Public domain |

Check current terms and access before using any of these.

- Toggleable layers: locations, mountain ranges, passes, rivers and water bodies, weather place names, airways, airspace.
- Controls: 2D/3D, tilt, rotate, reset north, vertical exaggeration with its value shown, and preset views (Alaska Range, Cook Inlet).
- Modes: **Explore** (two or three facts relevant to flying and weather), **Find it** (tap the named feature), **Name it** (identify the highlighted feature). Later: **Pass view** with an elevation profile.
- 2D must be complete by itself. Load 3D only when requested. 3D is for study, not terrain avoidance.
- [MapLibre 3D terrain example](https://maplibre.org/maplibre-gl-js/docs/examples/3d-terrain/)
- Place names reference: [Alaska Aviation Weather Unit maps](https://www.weather.gov/media/aawu/aawu_reference_maps.pdf). No ready-made GIS file for aviation forecast area boundaries was found during planning. NWS public forecast zones may not match. If boundaries are traced from a reusable public map, label them approximate.

## 6. Aircraft recognition

Teach visible features first, then connect them to a name and type designator.

### Aircraft set

Version 1 covers 10–15 common Alaska bush aircraft. Pilot four first: C172, C185, C208, DHC2.

Other candidates: PA18, PA31, PA32, C206, C207, DHC3, DH3T, DH2T, DHC6, BN2P, PC12. This list is an unverified suggestion. Check relevance and every designator against the current edition of [FAA Order JO 7360.1](https://www.faa.gov/airports/resources/advisory_circulars/index.cfm/go/document.information/documentID/1043797). Measurements: [FAA Aircraft Characteristics Database](https://www.faa.gov/airports/engineering/aircraft_char_database/) and other cited public sources.

### Feature tags

| Group | Starting values |
| --- | --- |
| Category | Airplane (leave room for helicopter later) |
| Wing | High, mid, low, biplane; strut-braced or not |
| Engines | Count; piston, turboprop or jet |
| Landing gear | Tricycle, tailwheel (tail dragger); fixed or retractable |
| Configurations | Wheels, floats, amphibious floats, skis |
| Tail | Conventional, T-tail, other |
| Other cues | Cargo pod, window pattern, nose shape, relative size |

"Twin prop" is derived from engine count and type. Floats and skis are configurations of a type. Tags must be able to differ by variant or configuration.

### Aircraft page

- Two to four photos from different angles, including common configurations.
- Side, front and top SVG views. Selecting a feature tag highlights that part.
- Name, designator, tags and one "how to tell it apart" note.
- A compare view with look-alikes side by side at the same scale.

### Practice modes

| Mode | Prompt → answer |
| --- | --- |
| Identify | Photo or silhouette → name and designator |
| Spot features | Aircraft → select visible features |
| Narrow it down | "High wing, single engine, tail dragger" → select every match |
| Tell apart | Two look-alikes → pick the named one and the clue |
| Recall | Name ↔ designator |

Narrow it down accepts the full set of matches. Evaluate tags for the configuration shown.

### SVGs and photos

- Preferred: original drawings on one template with named layers for wing, engine, gear and tail, with swappable gear.
- Alternative if drawings don't hold up: Liam can consider simple 3D models exported as side, front and top outlines.
- Don't trace drawings unless their terms allow it. Check proportions against published measurements.
- Build placeholders and the layer spec first. Don't present rough or inaccurate art as final.
- Photo licenses vary by file, including on [Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia).

## 7. Reference

Airspace (including military areas, restricted areas and warning areas), airways and routes, regional weather patterns, a sources page and data dates. Add lookup exercises that teach trainees where to find information they don't need to memorize. All content comes from public sources and follows section 2.

## 8. UI

Neutral, quiet, Notion-like clarity without Notion branding. Flat fills, thin borders, rounded corners. Color on maps and quiz results should carry meaning.

| Element | Direction |
| --- | --- |
| Themes | Light and dark; follow the device by default, with a manual switch |
| Light | White surface, #F7F6F3 sidebar, #2F2E2B text, #E6E4DF borders |
| Dark | #191919 background, #232323 surface, #E8E6E1 text, #373737 borders |
| Accent | One muted blue for links, selection and primary actions |
| Shape | 8 px controls, 12 px cards |
| Type | Clean sans-serif; monospace identifiers that clearly separate 0/O and 1/I |
| Icons | Tabler (thin line); no emoji |

### Responsive requirements

Every study tool works fully on desktop, iPad and any phone, in portrait and landscape. Test down to 320 px wide.

- Desktop: collapsible left sidebar, wide work area, right-hand detail panel.
- iPad: collapsible sidebar in landscape. In portrait, the sidebar tucks away and details slide up from below.
- Phone: bottom navigation, and detail panels that slide up from below.
- Touch targets at least 44 px. Nothing depends on hover. Respect safe areas.
- Readable contrast (aim for WCAG 2.1 AA), visible keyboard focus, and labels or patterns that back up color.
- Map and 3D gestures must not trap page scrolling.
- Test in Safari (iPad and iPhone) as well as Chromium and Firefox. Say what was only emulated.

## 9. Technical approach

- Fully static site. GitHub Actions prepares data and deploys.
- Interactive map: MapLibre GL JS (2D, globe, 3D terrain). Test the Aleutians across the 180° line early.
- Printable maps: D3 with SVG in an Alaska projection.
- Data: JSON and GeoJSON. Keep generated FAA fields separate from hand-maintained study areas, cues and notes, so updates never overwrite manual work.
- Location data: [FAA 28-day NASR subscription](https://www.faa.gov/air_traffic/flight_info/aeronav/aero_data/NASR_Subscription/2026-11-26). Find the current cycle.
- Failed updates keep the last good version and show a stale-data warning.
- Progress is saved in the browser, with export and import. No sync. The site must still work if storage is unavailable.
- Must work under a GitHub Pages project subpath.
- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): 1 GB published site and a 100 GB monthly soft bandwidth limit. Compress images and chart pages. Measure before hosting custom terrain tiles.
- No secrets in client code. Prefer services that need no API key.
- Keep dependencies modest. Document local setup, data updates and review steps.

## 10. Build phases

| Phase | Scope | Done when |
| --- | --- | --- |
| 1. Foundation | Content rules, data schema and validation, UI shell, Chart Supplement and Aleutian prototypes | Sample records trace to sources. Chart links hold across a tested edition change. |
| 2. Cook Inlet | Map, flash cards both directions, cues, printable sheets | A study session works on desktop, iPad and phone. The printout is writable on paper. |
| 3. All core locations | Remaining study areas | Every core entry is approved or on the review list. |
| 4. Terrain | 2D layers and quizzes, then 3D | It works on desktop, iPad and phone. |
| 5. Aircraft | Four-aircraft pilot, then 10–15 types | Pilot types are distinguishable and the drawing method is practical to repeat. |
| 6. Reference and polish | Airspace, routes, weather, lookup exercises, accessibility | Every page passes the source and access checks. |

The four-aircraft drawing test may run alongside phases 2–4.

## 11. Risks

| Risk | Handling |
| --- | --- |
| Outdated or mismatched data | Show data dates; review changes |
| Chart Supplement automation fails | Prototype first; report and propose a fallback |
| No official weather area boundaries | Label any traced layer approximate |
| 3D is slow or tile service changes | Keep 2D complete; make the terrain source replaceable |
| Aircraft art takes too long | Judge effort after four aircraft |
| Trainees treat the site as official | Persistent disclaimer |

## 12. Not yet decided

Repository name, custom domain, and code and content licenses. Ask Liam when each matters.

## Appendix: core location list (unverified)

This is the owner's list of core study locations, cleared for publication. Verify everything against public sources.

- `name`: a matching hint. Confirm the display name; some may contain misspellings or old names.
- `lookup_code`: a search hint only. It may be outdated or wrong, and isn't labeled as FAA or ICAO until verified.
- `study_area`: a grouping code. `|` means two conflicting values. Blank means unassigned.

### Study area codes

Check names and groupings against current public aviation weather references.

| Code | Name | Code | Name |
| --- | --- | --- | --- |
| JD | South Southeastern Alaska | AF | Kuskokwim Valley |
| JC | Central Southeastern Alaska | AG | Yukon-Kuskokwim Delta |
| JF | Southeast Coastal Waters | FK | St. Lawrence Island and West Norton Sound |
| JB | Lynn Canal and Glacier Bay | FJ | Seward Peninsula and Eastern Norton Sound |
| JE | Eastern Gulf Coast | FF | Lower Yukon Valley |
| AD | Central Gulf Coast | FC | Tanana Valley |
| AB | Cook Inlet and Susitna Valley | FB | Upper Yukon Valley |
| AC | Copper River Basin | FE | Koyukuk and Upper Kobuk Valley |
| AE | Kodiak Island | FI | Northern Seward Peninsula and Lower Kobuk Valley |
| AI | Alaska Peninsula, Port Heiden to Unimak Pass | FH | North Slope of the Brooks Range |
| AJ | Unimak Pass to Adak | FG | Arctic Slope, Coastal |
| AK | Adak to Attu | | |
| AL | Pribilof Islands and Southeastern Bering Sea | | |
| AH | Bristol Bay | | |

### Locations

```csv
name,lookup_code,study_area,review_note
Adak Island,ADK,AJ,
Akutan,7AK,AJ,
Atka,AKA,AJ,
Bear Lake - Johnson’s Landing,Z52,AI,
Cape Sarichef,26AK,AJ,
Attu/Casco Cove CGS,ATU,AK,
Cold Bay,CDB,AI,
"Eareckson AS, Shemya",SYA,AK,
False Pass,KFP,AI,
Herendeen Bay,AK33,AI,
King Cove,KVC,AI,
Nelson Lagoon,OUL,AI,
Nikolski AS,IKO,AI,
Perryville,PEV,AI,
Port Moller,1AK3,AI,
St. George,PBV,AL,
St. Paul Island,SNP,AL,
Sand Point,SDP,AI,
Squaw Harbor Seaplane,36H,AI,
Unalaska/Dutch Harbor,DUT,AJ,
Akiachak,Z13,AG,
Akiachak Seaplane Base,KKI,AG,
Akiak,AKI,AG,
Alakanuk,AUK,AG,
Atmautluak,4A2,AG,
Bethel,BET,AG,
Bethel Seaplane,Z59,AG,
Hangar Lake Seaplane,Z58,AG,
Cape Newenham LRRS,EHM,AG,
Cape Romanzof LRRS,CZF,AG,
Chefornak,CFK,AG,
Chevak,VAK,AG,
Eek,EEK,AG,
Emmonak,ENM,AG,
Goodnews,GNU,AG,
Hooper Bay,HPB,AG,
Kalskag,KLG,AG,
Kasigluk,Z09,AG,
Kipnuk,IIK,AG,
Kongiganak,DUY,AG,
Kotlik,2A9,AG,
Kwethluk,KWT,AG,
Kwigillingok,GGV,AG,
Kwigillingok Seaplane,KWK,AG,
"Marshall Don Hunter, Sr.",MDM,AG,
Mekoryuk,MYU,AG,
Mountain Village,MOU,AG,
Napakiak,WNA,AG,
Napaskiak Airport & Seaplane,PKA,AG,
Newtok,EWU,AG,
Newtok Seaplane,WWT,AG,
Nightmute,IGT,AG,
Nunapitchuk & Seaplane,16A,AG,
Pilot Station,0AK,AG,
Platinum,PTU,AG,
Quinhagak,AQH,AG,
Russian Mission/Kako,9AK2,AG,
Russian Mission & Seaplane,RSH,AG,
St. Mary’s,KSM,AG,
Scammon Bay & Seaplane,SCM,AG,
Sheldon Point & Seaplane,SXP,AG,
Toksook Bay,OOK,AG,
Tuluksak,TLT,AG,
Tuntutuliak,A61,AG,
Tuntutuliak Seaplane,Z20,AG,
Tununak,4KA,AG,
McGrath,MCG,AF,
McGrath Seaplane,16Z,AF,
Aniak,ANI,AF,
Anvik,ANV,FF,
Anvik Seaplane,K40,FF,
Chuathbaluk,9A3,AF,
Crooked Creek,CJX,AF,
Farewell,0AA4,AF,
Farewell Lake SPB,FKK,AF,
Farewell Lake/Tin Creek,TNW,AF,
Flat,FLT,FF,
Grayling,KGX,FF,
Holy Cross,HCA,FF,
Lime Village,2AK,AF,
Nixon Fork Mine,AK40,AF,
Nikolai,FSP,AF,
Ophir,Z17,FF,
Red Devil,RDV,AF,
Shageluk (& Seaplane),SHX,FF,
Sleetmute,SLQ,AF,
Sparrevohn LRRS,SVW,AF,
Stony River 2,SRV,AF,
Tatalina LRRS,TLJ,AF,
Tatitna,8KA,AF,
Taylor Mountain Mine,AK64,AF,
Tazlina,Z14,AF,
Tazlina/Smokey Lake Seaplane,5AK,AF,
Telida,2K5,AF,
Yankee Creek,A77,FF,
Aleknagik Mission School,4AK7,AH,
Aleknagik Seaplane,Z33,AH,
Aleknagik/New,5A8,AH,
Big Mountain,37AK,AH,
Clarks Point,CLP,AH,
Dillingham,DLG,AH,
Egegik,EII,AH,
Ekuk,KKU,AH,
Ekwok,KEK,AH,
Fort Jensen,AK60,AH,
Igiugig,IGG,AH,
Iliamna,ILI,AH,
Katmai National Park/Lake Brooks Seaplane,5Z9,AH,
King Salmon & Seaplane,AKN,AH,
Kokhanok,9K2,AH,
Koliganek,JZZ,AH,
Kulik Lake,LKK,AE,
Kvichak (Diamond J),9Z7,AH,
Levelock,9Z8,AE,
Manokotak,MBA,AH,
Nakeen,76Z,AH,
Naknek & Seaplane,5NK,AH,
New Stuyahok,KNW,AH,
Nondalton,5NN,AH,
Nushagak,AK21,AH,
Pedro Bay,4K0,AH,
Pilot Point,PNP,AH,
Port Alsworth/Natwick,AK51,AH,
Port Heiden,PTH,AH,
Portage Creek,A14,AH,
Shannons Pond Seaplane,AA15,AH,
South Naknek Nr 2,WSN,AH,
Tibbetts (Naknek),4AK9,AH,
Togiak Village,TOG,AH,
Twin Hills,A63,AH,
Ugashik Bay,UGB,AH,
Ugashik/New,9A8,AH,
Chistochina,CZO,AC,
Chitina,CXC,AC,
Clearwater,Z86,AC,
Copper Center 2,Z93,AC,
Eureka,AZK,AC,
Glacier Creek,KGZ,AC,
Gulkana,GKN,AC,
Lake Louise,Z55,AC,
Lake Louise Seaplane,13S,AC,
May Creek,MYK,AC,
McCarthy Jakes Bar,AK0,AC,
McCarthy,15Z,AC,
Swift Creek (McCarthy area),AK31,AC,
Paxson,PXK,AC,
Sheep Mountain,SMU,AC,
Slana/Duffys Tavern,DDT,FC|AC,confirm study area
Tahneta Pass RCO,HNE,AC,
Tolsona Lake Seaplane,58A,AC,
Whittier,IEM,AD,
Homer,HOM,AB,
Homer-Beluga Lake Seaplane,5BL,AB,
Bootlegger’s Cove,2AK4,AB,
Jakolof Bay,4Z9,AB,
Kasitsna Bay,5Z7,AB,
Nanwalek/English Bay,KEB,AB,
Ninilchik,NIN,AB,
Port Graham,PGM,AB,
Seldovia & Seaplane,SOV,AB,
Butte Muni,AK1,AB,
Downwind Landing,AK53,AB,
Finger Lake Seaplane,99Z,AB,
Buddy Woods Palmer Muni,PAQ,AB,
Wasilla Creek Airpark,05AK,AB,
Talkeetna & Heliport,TKA,AB,
Christiansen Lake Seaplane,AK8,AB,
Alaska Regional Hospital Heliport,20K,AB,
Bold (Anchorage),A13,AB,
Campbell Airstrip,CSR,AB,
Flying Crown (Anchorage),AK12,AB,
Lake Hood Seaplane Base and Strip (Anchorage),LHD,AB,
Merrill Field (Anchorage),MRI,AB,
Providence Hospital Heliport,AK38,AB,
Ted Stevens Anchorage International,ANC,AB,
Beluga,BLG,AB,
Big Lake,BGQ,AB,
Beaver Lake Seaplane,D71,AB,
Brocker Lake Seaplane,6A7,AB,
Jones Landing Seaplane,L95,AB,
Birchwood,BCV,AB,
Bryant AAF,FRN,AB,
Cantwell,TTW,AB|FC,confirm study area
Cooper Landing/Quartz Creek,JLA,AB,
Eagle River/D&C Fire Lake Flying Club Seaplane,D72,AB,
Elmendorf AFB,EDF,AB,
Elmendorf Hospital Heliport,AK91,AB,
Girdwood,AQY,AB,
Goose Bay,Z40,AB,
Hope,5HO,AB,
Kasilof,5KS,AB,
Drift River & Heliport,3AK5,AB,
Island Lake Seaplane,2R3,AB,
Kenai Muni & Seaplane,ENA,AB,
Mankomen Lake,4AK5,AB,
Moose Pass/Summit Lake Seaplane,52Z,AB,
Nugget Bench,33AK,AB,
Grouse Ridge,AK93,AB,
Sky Ranch At Pioneer Peak,AK50,AB,
Wolf Lake,4AK6,AB,
Rainy Pass Lodge,6AK,AF,
Providence Seward Med. Ctr. Heliport,01AK,AB,
Seward,SWD,AB|AD,confirm study area
Lawing,9Z9,AD,
Skwentna,SKW,AB,
Soldotna/Kenai River Airpark,1AK4,AB,
Mackeys Lakes Seaplane,L85,AB,
Soldotna,SXQ,AB,
Soldotna Hospital Heliport,SD1,AB,
Sterling/Breeden,AK05,AB,
Sterling/Dutch Landing Strip,88AK,AB,
Sterling/Lakewood Airstrip,53AK,AB,
Sterling Air Park,40AK,AB,
Summit,UMM,AB,
Jonesville Mine,JVM,AB,
Sutton/Chickaloon,48AK,AB,
Talkeetna/Bald Mountain,2AK7,AB,
Songlo Vista,3AK3,AB,
Trapper Creek/Talkeetna,61AK,AB,
Tyonek/Nikolai Creek,9AK3,AB,
Tyonek,TYE,AB,
Wasilla/Anderson Lake & Seaplane,0AK1,AB,
Wasilla/Blodget Lake Seaplane,D75,AB,
Wasilla/Buff Park Farm,71AK,AB,
Wasilla/Gannon’s Landing,AK83,AB,
Wasilla/Gattis Strip,16AK,AB,
Wasilla/Green’s Strip,AK65,AB,
Wasilla/Hunt Strip,10AK,AB,
Wasilla/Island Lake Seaplane,29A,AB,
Wasilla/Lake Lucille Seaplane,4A3,AB,
Wasilla/Lawrence Airstrip,55AK,AB,
Wasilla/Lincoln Village Airpark,89AK,AB,
"Brown’s Homestead, Big Lake",95AK,AB,
Wasilla/Niklason Lake Seaplane,4AK0,AB,
Wasilla/Piper Landing,AK25,AB,
Wasilla/Seymour Lake Seaplane Base,3A3,AB,
Wasilla/Soloy Strip,87AK,AB,
Upper Wasilla Lake Seaplane,3K9,AB,
Wasilla/Valley Flying Crown,AK27,AB,
Wasilla/Visnaw Lake Seaplane,T66,AB,
Wasilla,IYS,AB,
Wasilla Lake Seaplane,5L6,AB,
Willow/Honeybee Lake Aero Park,25AK,AB,
Willow/Kashwitna Lake Seaplane,AK34,AB,
Willow/Minuteman Lake Seaplane,MFN,AB,
Willow,UUO,AB,
Willow Seaplane,2X2,AB,
Akhiok,AKK,AE,
Chignik,AJC,AE|AI,confirm study area
Chignik Bay Seaplane,Z78,AE,
Chignik Flats/Lagoon,KCL,AE,
Chignik Lake,A79,AE,
Karluk,KYK,AE,
Karluk Lake Seaplane,KKL,AE,
Kodiak,ADQ,AE,
Kodiak (Lily Lake) Seaplane,9Z3,AE,
Kodiak Muni,KDK,AE,
Trident Basin Seaplane,T44,AE,
Larsen Bay,2A3,AE,
Lazy Bay/Alitak Seaplane,ALZ,AE,
Moser Bay Seaplane,KMY,AE,
Old Harbor,6R7,AE,
Ouzinkie,4K5,AE,
Port Bailey Seaplane,KPY,AE,
Port Lions,ORI,AE,
West Point Village Seaplane,KWP,AE,
Annette,ANN,JD,
Metlakatla,MTM,JD,
Ketchikan,KTN,JD,
Hydaburg,HYG,JD,
Klawock,AKW,JD,
Wrangell,WRG,JD,
Petersburg,PSG,JC,
Kake,AFE,JC,
Angoon,AGN,JC,
Hoonah,HNH,JC,
Hoonah SPB,OOH,JC,
Juneau,JNU,JC,
Sitka,SIT,JF,
Port Alexander,AHP,JF,
Biorka Island,BKA,JF,
Funter Bay,FNR,JB,
Elfin Cove,ELV,JB,
Gustavus,GST,JB,
Haines,HNS,JB,
Skagway,SGY,JB,
Yakutat,YAK,JE,
Cordova,CDV,AD,
Middleton Island,MDO,AD,
Valdez,VDZ,AD,
Portage Glacier,POR,AD,
Chulitna,IEC,AB,
Port Alsworth,TPO,AH,
Puntilla Lake,PTI,AF,
Gambell,GAM,FK,
Savoonga,SVA,FK,
Wales,IWK,FK,
Tin City LRRS,TNC,FK,
Teller,TER,FJ,
Nome,OME,FJ,
Golovin,GLV,FJ,
Koyuk,KKA,FJ,
Unalakleet,UNK,FJ,
St. Michael,SMK,FJ,
Kaltag,KAL,FF,
Nulato,NUL,FF,
Galena,GAL,FF,
Ruby,RBY,FF,
Nenana,ENN,FC,
McKinley Park,INR,FC,
Fairbanks,FAI,FC,
Ft. Wainwright/Ladd AAF,FBK,FC,
Eielson AFB,EIL,FC,
Delta Junction Ft. Greeley,BIG,FC,
Northway,ORT,FC,
Manley Hot Springs,MLY,FC,
Tanana,TAL,FB,
Eagle,EAA,FB,
Fort Yukon,FYU,FB,
Arctic Village,ARC,FB,
Central,CEM,FB,
Ambler,AFM,FE,
Shungnak,SHG,FE,
Huslia,HLA,FE,
Indian Mountain LRRS,UTO,FE,
Bettles,BTT,FE,
Prospect Creek,PPC,FE,
Shishmaref,SHH,FI,
Deering,DEE,FI,
Buckland,BVK,FI,
Selawik,WLK,FI,
Kotzebue,OTZ,FI,
Noatak,WTK,FI,
Kivalina,KVL,FI,
Red Dog,DGG,FI,
Point Hope,PHO,FI,
Anaktuvuk Pass,AKP,FH,
Galbraith Lake,GBH,FH,
Cape Lisburne,LUR,FG,
Point Lay,PIZ,FG,
Wainwright,AWI,FG,
Atqasuk,ATK,FG,
Barrow,BRW,FG,
Umiat,UMT,FG,
Nuiqsut,AQT,FG,
Nuiqsut,AK15,FG,
Kuparuk,UBW,FG,
Deadhorse,SCC,FG,
Barter Island LRRS,BTI,FG,
Healy River,HRR,,assign study area
Minchumina,MHM,,assign study area
Shaktoolik,2C7,,assign study area
White Mountain,WMO,,assign study area
Big River Lakes,LVR,,assign study area
Merrill Pass West,ERW,,assign study area
```
