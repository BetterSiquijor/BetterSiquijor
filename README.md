# BetterSiquijor

**BetterSiquijor** is an independent, volunteer-run public information portal for **Siquijor Province, Philippines** (**6 municipalities**, **134 barangays**, and **107,642 residents** in the 2024 Census). It brings resident-facing government service guides, emergency hotlines, barangay profiles, interactive maps, school and college directories, provincial transparency records, and open datasets into one fast, static web application.

> **Note:** BetterSiquijor is an independent community project and is **not** an official provincial or municipal government website. It does not represent public offices, process applications, or collect fees.

- **Website:** [bettersiquijor.vercel.app](https://bettersiquijor.vercel.app/)
- **National Budget Portal:** [budget-bettersiquijor.vercel.app](https://budget-bettersiquijor.vercel.app) ([Source Code](https://github.com/BetterSiquijor/transparency-portal))
- **Facebook:** [facebook.com/bettersiquijor](https://facebook.com/bettersiquijor)
- **Source Code:** [github.com/BetterSiquijor/BetterSiquijor](https://github.com/BetterSiquijor/BetterSiquijor)

---

## What’s in the App

### Core Hubs & Interactive Maps

- **Emergency Hotlines (`/hotlines`)** — Tap-to-call and one-tap copy directory covering **911**, provincial DRRMO and emergency assistance contacts (**16 provincial entries**), and **all six municipalities** (**30 municipal entries** across MDRRMO, BFP Fire, PNP Police, Philippine Coast Guard, Hospitals, Rural Health Units, PROSIELCO, and DPWH), with municipality/service filters and a print-ready emergency card.
- **Barangay Lookup Hub (`/barangays`)** — Search any of Siquijor’s **134 barangays** across _Enrique Villanueva_, _Larena_, _Lazi_, _Maria_, _San Juan_, and _Siquijor_ to view its PSGC code, urban/rural classification, 2024 POPCEN population, local schools, municipal hall contacts, police station details, and town emergency hotlines in one place.
- **School & College Directories (`/services/education/find-school`, `/services/education/colleges`)** — Search **93 unique schools** (kindergarten, elementary, secondary, and integrated schools combined by DepEd ID while preserving differing source values) and **4 higher-education institutions** (_Siquijor State College_, _BIT International College – Siquijor_, _Carmelite College of Siquijor_, and _Quezon Memorial Institute of Siquijor_) with campus-specific courses, contacts, and an interactive Leaflet map backed by **566 OpenStreetMap / HOTOSM education features** (**86 matched schools**, **4 matched colleges**, and **15 additional mapped education sites**).
- **Ports & Airport Gateway Map (`/gateways`)** — Interactive OpenStreetMap and satellite map of **Port of Siquijor**, **Port of Larena**, **Port of Lazi**, and **Siquijor Airport (`IQR`)** in Cang-alwang, paired with operator and port authority contacts.
- **Health & Public Safety Facility Maps (`/services/health/hospitals`, `/services/health/rural-health-units`, `/services/public-safety/police-stations`, `/services/public-safety/fire-stations`, `/services/public-safety/coast-guard`)** — Dedicated directories and **22 total mapped facility & gateway pins** covering **2 hospitals**, **6 Rural Health Units (RHUs)**, **6 municipal police stations**, **1 provincial police office**, **6 BFP fire stations**, and **6 Coast Guard sub-stations**.
- **Waterways & Water Bodies Map (`/waterways`)** — Interactive island-wide map of **1,058 OpenStreetMap / HOTOSM features** across all six municipalities (**298 rivers**, **572 streams & tidal channels**, **96 lakes, ponds & lagoons**, **80 canals, ditches & drains**, and **12 waterfalls**, including **28 named** features such as Cambugahay Falls, Lugnason Falls, and Señora River) with category toggles, satellite view, and municipality breakdowns.
- **Local Public Records & Charts (`/data`)** — Interactive 2024 municipal population and FY 2024 provincial finance charts alongside filterable tables for **134 barangays**, **71 dated elected-office records**, **24 published office contacts**, and **8 provincial financial, procurement, and audit records**.
- **Smart Local Search (`/search`)** — Runs entirely in the browser across all guides, **93 schools**, **134 barangays**, and **municipal hotlines**, with type/municipality filters and everyday English, Cebuano/Bisaya, and Tagalog aliases (e.g., _brownout_, _kuryente_, _tubig_, _ospital_, _bumbero_, _pulis_, _barko_, _pantalan_, _eroplano_, _lisensya_, _amilyar_, _magsasaka_, _trabaho_, _negosyo_).

### Everyday Service Guides (`/services`)

Organized into **7 categories** (**28 guides and directories**):

| Category                  | Route                        | Coverage                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Health**                | `/services/health`           | Hospital & RHU directory, PhilHealth registration & member services, provincial health contacts                                                                                                                                                                                                                                                                                                                                                                                                               |
| **Education**             | `/services/education`        | School directory, colleges & campus degree lists, basic education enrollment, school record requests, Siquijor State College programs                                                                                                                                                                                                                                                                                                                                                                         |
| **Civil Documents**       | `/services/civil-documents`  | PSA birth/marriage/death certificates & Serbilis fees, PhilSys National ID & Digital National ID, marriage licenses & RA 9048 / RA 10172 civil registry corrections                                                                                                                                                                                                                                                                                                                                           |
| **Tourism**               | `/services/tourism`          | Verified Siquijor destination guide (waterfalls, heritage churches including National Cultural Treasure / UNESCO Tentative List Lazi Church & Convent, Mt. Bandilaan / Siquijor Forest Reserve, Cantabon Cave, marine sanctuaries by monsoon season, annual festivals), Provincial Tourism Office & DOT Negros Island Region contacts + zero-waste visitor rules, ports & ferry routes, and **Airport & regional transit** (`IQR` direct flights, Dumaguete/Cebu/Bohol transfers, and local island transport) |
| **Business & Livelihood** | `/services/business`         | DTI sole-proprietor business name registration, municipal Mayor’s Permits across all six towns, BIR tax registration (ORUS / NewBizReg), PhilJobNet & PESO job search, Real Property Tax (_Amilyar_) & DA RSBSA farmer/fisherfolk registration                                                                                                                                                                                                                                                                |
| **Citizen Services**      | `/services/citizen-services` | DSWD crisis assistance (AICS), first-time adult Philippine passport, PROSIELCO electricity & Metro Siquijor Water District utilities, LTO driver’s license & vehicle registration, Senior Citizen / PWD / Solo Parent IDs, SSS / Pag-IBIG / GSIS memberships                                                                                                                                                                                                                                                  |
| **Public Safety**         | `/services/public-safety`    | Police stations, BFP fire & Coast Guard map, emergency & disaster response, National Police Clearance & NBI Clearance                                                                                                                                                                                                                                                                                                                                                                                         |

### Government & Transparency (`/government`)

Organized into **4 categories** (**20 pages**), plus project pages (`/about`, `/accessibility`, `/privacy`, `/sitemap`):

| Category           | Route                        | Coverage                                                                                                                                                                                                                                                   |
| ------------------ | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Departments**    | `/government/departments`    | Provincial & municipal officials (2025–2028 DILG roster + House Representative), government office contacts, Schools Division of Siquijor, Provincial Tourism Office                                                                                       |
| **Municipalities** | `/government/municipalities` | Dedicated PSA profiles and barangay census tables for _Enrique Villanueva_, _Larena_, _Lazi_, _Maria_, _San Juan_, and _Siquijor_                                                                                                                          |
| **Transparency**   | `/government/transparency`   | Complete FY 2024 Statement of Receipts and Expenditures (50 metrics, DBM BESF 2026 Table F.10), FY 2025 cash & receipts page-1 extract (24 metrics, DBM BESF 2027 Table F.10), 5 PhilGEPS procurement notices, and COA compliance audit catalogue metadata |
| **Sources**        | `/government/sources`        | Catalogue of **140 tracked primary sources**, data downloads, verification methodology, Siquijor province profile, and correction guidelines                                                                                                               |

### Companion Portal — Budget BetterSiquijor

- **Budget BetterSiquijor ([budget-bettersiquijor.vercel.app](https://budget-bettersiquijor.vercel.app))** — Dedicated national budget transparency portal for Siquijor Province ([source code](https://github.com/BetterSiquijor/transparency-portal)), powered by the public [BetterGov.ph Budget API](https://budget.bettergov.ph/docs):
  - **FY 2027 National Budget Projects (`/`, `/#offices`):** Compares **83 project lines** for Siquijor in the National Expenditure Program (**₱1.13B** across 55 lines) side by side against House Bill 10858 (**₱1.68B** across 74 lines — compared, never added), including the **DPWH Siquijor District Engineering Office** ledger (**66** lines serving _Siquijor, Lone District_), health facilities, and farm-to-market roads, with direct links to exact PDF pages and CSV export.
  - **Enacted GAA Budgets FY 2020–2026 (`/gaa`, `/about`):** Covers **486 programs and projects** naming Siquijor across 38 searched national departments alongside yearly Siquijor DEO appropriations, full API query reconciliation, and published namesake exclusions.

---

## Open Data & Archived Source Documents

Generated datasets in `public/data/` can be downloaded directly from the site in `CSV`, `JSON`, and `GeoJSON` formats:

- **Population & Geography:** `barangays.csv`, `census.json`, `waterways-osm.geojson`, `waterways-osm.csv`
- **Education:** `schools.csv`, `schools.json`, `colleges.csv`, `colleges.json`, `education-facilities-osm.geojson`, `education-facilities-osm.csv`, plus verbatim input lists in `public/data/schools/`
- **Health, Public Safety & Hotlines:** `facilities.csv`, `facilities.json`, `emergency-hotlines.csv`, `emergency-hotlines.json`, plus verbatim input lists in `public/data/hotlines/`
- **Government & Public Finance:** `officials.json`, `offices.json`, `financial-records.json`
- **Guides & Provenance:** `source-catalogue.csv`, `source-catalogue.json`, 8 per-domain `*-sources.json` registers, and structured guide exports (`service-guides.json`, `business-service-guides.json`, `citizen-service-guides.json`)
- **Archived Primary Documents (`public/documents/`):** SHA-256-verified copies of cited DBM BESF financial tables, PhilHealth accredited hospital listings, the Philippine Government Directory, the DepEd Citizen’s Charter, and PhilGEPS procurement notice transcriptions

---

## Data Accuracy, Provenance & Reporting Corrections

Every factual record is tied to an official agency or institutional publication, with source dates, review dates, and coverage limits kept explicit:

- **Primary sources & distinct dates:** Publication or reference periods (e.g., 1 July 2024 POPCEN, February 2026 DILG roster, FY 2024 / FY 2025 DBM tables) are recorded separately from review dates (`reviewedAt`). Undated sources remain undated.
- **No silent guessing:** Missing values stay `null` or empty arrays, and conflicting publications are preserved side-by-side with source attribution (for example, keeping the FY 2025 DBM Table F.10 page-1 extract separate from its 2024-headed continuation, and retaining differing school or hospital contact listings). Published telephone numbers have not been call-tested.
- **Spotted a wrong number or outdated detail?** Use **Report outdated info** on any directory card, read [Suggest a source or correction](https://bettersiquijor.vercel.app/government/sources/corrections), or [open an issue on GitHub](https://github.com/BetterSiquijor/BetterSiquijor/issues/new) with the affected page and an official source.
- **Want to maintain or add records?** Read [data/README.md](data/README.md) for the canonical data model, provenance rules, and update workflow.

---

## Tech Stack & Project Structure

Built with **React 19**, **TypeScript 6**, **Vite 8**, **React Router 8**, **Tailwind CSS 4**, **Kapwa UI** (`@bettergov/kapwa`), **Leaflet**, **nuqs** (URL query state), **i18next**, **Lucide icons**, **YAML**, and **Markdown**.

BetterSiquijor is a **100% static frontend**. All search, filtering, charts, and interactive maps run locally in the browser from build-time validated files—no database, backend API, environment variables, or Meilisearch server are required. _(Template files inherited from the upstream starter kit, such as `docs/meilisearch.md`, `terraform/`, and `npm run setup`, are not used by the configured app.)_

| Path                                           | Role                                                                                                                                                                                                                                    |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/App.tsx`, `src/pages/`                    | Route definitions and page views (`Home`, `Services`, `Government`, `Document`, `Data`, `Hotlines`, `Barangays`, `Schools`, `Colleges`, `Facilities`, `Waterways`, `Search`)                                                            |
| `src/components/`                              | Layout, homepage sections, interactive Leaflet maps (`EducationMap`, `FacilityMap`), charts (`DataCharts`), and record tables (`LocalRecordTables`)                                                                                     |
| `src/data/`                                    | Category navigation (`services.yaml`, `government.yaml`), YAML loader, and header/footer links                                                                                                                                          |
| `content/`                                     | Category `index.yaml` files, resident-facing Markdown guides (`services/`, `government/`), and project pages (`pages/`)                                                                                                                 |
| `data/`                                        | Canonical records (`records/`), supplied school & hotline lists (`schools/`, `hotlines/`), HOTOSM Siquijor extracts (`osm/`), source registers (`sources/`), review logs (`reviews/`), and generated directory/map lookups (`derived/`) |
| `public/data/`, `public/documents/`            | Generated JSON/CSV/GeoJSON downloads and SHA-256-checked primary source documents                                                                                                                                                       |
| `public/better-siquijor.svg`, `data/branding/` | Shared Siquijor logo/favicon and Natural Earth island-outline notes                                                                                                                                                                     |
| `scripts/`                                     | Data & Markdown generators (`build-data.mjs`, `update-source-catalogue.mjs`, `lib/*.mjs`), integrity & provenance checks (`check-*.mjs`), and static direct-entry route builder (`spa-pages.mjs`)                                       |

---

## Run Locally (For Developers)

**Prerequisite:** Node.js **24.x** (specified in `.nvmrc` and `package.json`)

```bash
git clone https://github.com/BetterSiquijor/BetterSiquijor.git
cd BetterSiquijor
npm ci --include=dev
npm run dev
```

| Command                | Purpose                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`          | Regenerate local data and start Vite at `http://127.0.0.1:5173` (strict port)                                            |
| `npm run data:build`   | Regenerate `data/derived/`, `public/data/` downloads, generated Markdown mirrors, and the source catalogue               |
| `npm run check:data`   | Validate census totals, financial equations, source IDs, SHA-256 attachment hashes, OSM bounds, and internal links       |
| `npm run lint`         | Run ESLint across the codebase                                                                                           |
| `npm run format:check` | Check formatting with Prettier (`npm run format` to write)                                                               |
| `npm run build`        | Run `data:build`, `check:data`, TypeScript check (`tsc -b`), Vite production bundle, and direct-entry static HTML routes |
| `npm run preview`      | Preview the production build at `http://127.0.0.1:4173` (strict port)                                                    |

> **Editing data:** Always edit the canonical inputs under `data/` and `content/` rather than patching generated files in `data/derived/` or `public/data/`, then run `npm run data:build` and `npm run check:data` (or `npm run build`).

---

## License & Attribution

- **Template & code:** Built on [Better Local Gov](https://github.com/iyanski/betterlocalgov) (**CC0 1.0 Universal**; original [`LICENSE`](LICENSE) preserved).
- **Maps & geographic extracts:** Map data and extracted education/waterway features © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the [Open Database License (ODbL 1.0)](https://opendatacommons.org/licenses/odbl/1-0/) (extracts via HOTOSM / HDX). Satellite imagery tiles © Esri, Maxar, Earthstar Geographics. Shared logo island outline derived from public-domain [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) data (see [data/branding/README.md](data/branding/README.md)).
- **Public records:** Cited government and institutional publications retain their original terms.
