# Data and source maintenance

This folder contains the editable records used by BetterSiquijor. Public downloads are generated; do not edit `public/data/` directly.

| Location                                                                                                            | Purpose                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `schools/*.json`                                                                                                    | Supplied elementary and secondary school lists; edit these original files to update schools                                                 |
| `osm/siquijor_education_facilities.geojson`                                                                         | Siquijor Province subset (`adm2_pcode == PH07061`) extracted from the HOTOSM / OpenStreetMap Philippines education facilities (ODbL 1.0)    |
| `hazards/siquijor_noah_hazards.pmtiles` and `hazards/siquijor_noah_manifest.json`                                   | Siquijor Province subset (`z0–z14`, 140 MVT tiles) extracted from the Project NOAH / BetterGov.ph nationwide hazard maps PMTiles (ODbL 1.0) |
| `hotlines/*.json`                                                                                                   | Supplied emergency assistance and PDRRMO hotline lists; exported verbatim alongside normalized JSON/CSV downloads                           |
| `derived/schools.json`, `derived/school-search.json`, `derived/education-osm.json`, and `derived/data-catalog.json` | Generated school directory, site-search entries, OpenStreetMap coordinate lookups, and `/data` Open Data catalog manifest; do not edit      |
| `records/colleges.json`                                                                                             | College identities, sectors, locations, contacts and campus-specific degree catalogues with field-level sources                             |
| `sources/college-sources.json`                                                                                      | UniFAST, CHED HEIDA, college websites and directly read institutional Facebook pages                                                        |
| `reviews/colleges-2026-11-18.json`                                                                                  | College source review, telephone discrepancies and catalogue access limits                                                                  |
| `records/facilities.json`                                                                                           | Hospital and police locations, contacts and substantiated Facebook links; field-level source references                                     |
| `sources/facility-sources.json`                                                                                     | PhilHealth September 2026 PDF, office-published pages, source access and date notes                                                         |
| `records/census.json`                                                                                               | Province, municipalities, and all 134 barangays; PSA codes, classifications, and 2024 populations                                           |
| `records/officials.json`                                                                                            | 71 dated elected-office records, with source IDs and row references                                                                         |
| `records/offices.json`                                                                                              | Office addresses, telephone numbers, email addresses, and per-record source dates                                                           |
| `records/financial-records.json`                                                                                    | 2024 complete statement, 2025 page-one extract, procurement notices, and COA catalogue entry                                                |
| `records/citizen-services.json`                                                                                     | Structured AICS and adult-passport requirements and steps                                                                                   |
| `sources/*-sources.json`                                                                                            | Agency publications, original URLs, editions, reference locators, and review dates                                                          |
| `guide-exports.json`                                                                                                | Maps Markdown guides to download filenames and source IDs                                                                                   |
| `reviews/2026-11-17.json`                                                                                           | Review evidence, newer editions checked, and unresolved source discrepancies                                                                |
| `../content/`                                                                                                       | Citizen-facing guides and page text                                                                                                         |
| `../public/documents/`                                                                                              | Unmodified source PDFs and clearly identified notice transcriptions                                                                         |

The React data tables import `records/` directly. The school directory imports generated `derived/schools.json`; `scripts/lib/schools.mjs` combines the two original school files by DepEd ID, preserves different source values, and excludes secondary-focused references from elementary-level counts. Original school JSON exports remain unchanged. `scripts/build-data.mjs` generates the public JSON/CSV files and guide downloads from these records and the Markdown pages. It also generates the 2025 financial extract page. `scripts/update-source-catalogue.mjs` generates the source catalogue.

## Salaries and allowances

The [local government data](records/local-government-pay.json) keeps DBM monthly salary schedules and COA annual Personal Services expenses separate from individual records. Verify grades, income classes, annexes and all eight steps against the PDFs in the [register](sources/salary-sources.json). Check the provincial and municipal statements separately, including continuation pages. Keep missing amounts null. A salary schedule alone cannot verify the local ordinance, step or pay of any officeholder.

[BetterGov.ph dataset 44](https://data.bettergov.ph/datasets/44) supplies the independent extraction of COA ROSA. The [source register](sources/salary-sources.json) pins the Parquet files and their SHA-256 checksums. [Review notes](reviews/salaries-2026-12-25.json) document the agency totals, variant names and reporting limits.

Run `npm run data:import:salaries` to refresh [the local records](records/salaries.json) from those files. To use downloaded copies of `salaries_by_agency.parquet` and `details_position_breakdown.parquet`, run `npm run data:import:salaries -- /path/to/directory`. The importer verifies both files and reconciles the records before writing. For a new edition, compare its manifest, coverage, agency labels and totals, then update the register, review notes, checks and [guide](../content/government/transparency/salaries.md).

Run `npm run build` to regenerate the CSV and JSON downloads and check them. Routine builds use the checked-in extract offline. The CSV has one row per Part II agency record. The JSON nests Part VI position details under that same record. Sum only the Part II `amountPhp` fields. Monetary values are decimal strings in pesos, with `null` for blank fields.

## Community tools

Edit `records/community.json` and `sources/community-sources.json` together. See `reviews/community-2026-12-12.json` for the first review. Navigation and English and Bisaya page labels live in `../src/data/community.json`. The build regenerates the twelve Markdown search pages, public JSON downloads and source catalogue. Run `npm run build` to check the references and generated output.

- Store power prices as decimal strings in the order of `power.classes`. Keep the original precision, billing month, rate poster and separate generation sheet together. A timed interruption needs both timestamps with the Philippine offset `+08:00`. Reports without schedule times go into history. Empty area lists apply across the parent area.
- Store ferry times as local `HH:mm`. The page and search use 12-hour AM/PM. A dated sailing appears only on its listed dates. A recurring schedule uses weekdays from Sunday (0) to Saturday (6). Use two empty arrays only for an explicitly daily service. Preserve disagreements in `operatorTimes` and cite each reading.
- Retain the original application cycle, closing date and any explicit closure notice. Dates use Philippine time. A missing scholarship deadline requires provider confirmation. Event filter months run from 1 to 12. Keep historical dates in both language descriptions.
- Match barangay officials to PSA codes and keep the date of the cited record. Check the reference years and the scope of each financial field before adding comparisons.

## Source rules

- Use the responsible government agency or institution, including the college's own publications for private-college contacts and courses. For PSA Serbilis fees, identify the PSA-authorized provider and the exact receiving channel; do not label those fees as universal PSA outlet prices.
- Keep the publisher, source URL, source edition/reference period, review date, and relevant page/row together. An undated source stays undated.
- `sourceAsOf`, `period`, and census reference dates describe the publication's data. `reviewedAt`, `reviewed`, and `retrievedAt` describe our checks. A review date must never substitute for a publication date or a live-tenure check.
- Missing values are `null` or empty arrays. Zero is used only when the original source actually reports zero. Never infer dialing codes, personal contacts, office hours, fees, deadlines, eligibility, awards, or completion.
- Government publications can disagree. Preserve the conflicting readings and their sources; do not silently resolve them. DILG's February 2026 roster is a dated directory, not a live tenure certification.
- The DBM BESF 2027 first page is headed 2025, but its continuation is headed 2024. Only the first page's 24 clearly dated values are included in the 2025 extract. Its continuation is not combined into a 2025 total. The complete 2024 statement remains separate.
- Procurement ABCs are ceilings, not payments or award prices. Past deadlines stay historical. The COA entry contains catalogue metadata, not findings or an audit opinion.

## Update workflow

1. Read the responsible agency's current publication. Compare its effective date and scope with the existing source; do not use search snippets as the sole evidence for requirements or figures.
2. Edit the canonical record and source register. Keep identifiers stable. Update the relevant `content/` guide if a requirement or figure changed.
3. Record the evidence and exact scope of the review in `reviews/`. Advance review dates only after a substantive source comparison. Link availability alone does not verify facts or freshness.
4. Run `npm run data:build` to regenerate downloads and catalogues.
5. Run `npm run check:data` and `npm run build`. Check the affected local page and filters.

Builds check unique codes, census reconciliation, financial units/precision and equations, attachment hashes, source IDs, guide/export parity, local links, and generated-file parity. These checks detect inconsistent edits; they cannot certify that an agency has published no newer information.

The college directory imports `records/colleges.json` directly. `scripts/lib/colleges.mjs` generates JSON/CSV downloads and the Markdown mirror used by site search. Update the canonical records and `sources/college-sources.json`, then rebuild. Keep programme sources specific to the campus. A UniFAST institutional listing is not a degree-accreditation certificate or an individual scholarship entitlement. Empty programme arrays mean no supported degree list was added; never fill them from guesses or another campus's catalogue.
