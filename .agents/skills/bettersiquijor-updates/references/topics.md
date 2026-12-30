# Topic and feed rules

Use only the relevant sections. Paths start at the repository root. Follow `data/README.md` for records and sources. Use `src/data/routes.ts`, content indexes and `src/data/community.json` to confirm destinations.

## Choose where the facts belong

Edit `data/records/community.json` with `data/sources/community-sources.json` for supported community tools. Check `scripts/check-community.mjs` and `scripts/lib/community.mjs`. The latter owns the generated search pages, including the ferry, brownout, events and scholarship pages. The build also generates the source catalogue, `data/derived/` and `public/data/`.

### Power, water and telecommunications

- For PROSIELCO use `power.notices`, `power.months` or `power.phones`. Preserve partial coverage, affected feeders and both language descriptions. Timed notices require a start and end with `+08:00`. Leave both null for an untimed report and check the history view. Distinguish an emergency interruption from a scheduled one and an office closure. The separate `data/records/prosielco-history.json` archive contains dated historical evidence. Avoid duplicating it as current outages.
- Preserve monthly decimal strings in `power.classes` order, billing month, poster, generation sheet and original precision. Update `content/services/citizen-services/utilities.md` for verified contact changes.
- For water, internet or mobile service interruptions, use a sourced `Power & Utilities` card with the affected provider, coverage and window. Keep the power tracker specific to PROSIELCO.

### Travel, public works and detours

- Use `ferries` for sailings and `mode: "bus-roro"` for combined trips. Store local `HH:mm`. Supply **both** `days` (Sunday 0 through Saturday 6) and `dates` (ISO dates). Populate only one, leaving both empty solely for confirmed daily service. Keep each direction separate. Match `sailings` and ETA rows to `times` in order. Preserve conflicting port and operator readings in `ppaTimes` and `operatorTimes` with sources. Check any fare restrictions in the validator.
- For flights, use `content/services/tourism/airport-and-regional-transit.md`, its guide export and service sources. Update `content/services/tourism/ports-and-ferries.md` when transfers or sea routes change. A suspension belongs in a dated advisory. Check the trip finder for misleading departures.
- For roads, bridges and infrastructure, use `listings.infrastructure`. Keep project ID, limits, traffic classes, exceptions and route order. Keep cancelled bids, re-bids and closures distinct. Only a tag starting with `Bid ` may carry `abc`. Never combine it with `reportedCost`. Link major detours from relevant transit, port and municipal guides.
- For verified locations use `data/records/update-maps.json` and `src/lib/updateMaps.ts`. Preserve `updateId`, municipality, bilingual text and evidence for coordinates. Draw only documented corridors. Never infer an alternate route from a pin.

### Public services, weather and local government

- For typhoon or disaster bulletins, class suspensions and temporary health announcements use `Civic & Public Services` with the issuing authority, bulletin time, affected dates and precise scope. Check for superseding bulletins. Distinguish school levels, shifts and exceptions. Use an appropriate existing destination such as `/readiness`, a school guide or a health page. Static hazard maps cannot establish a current warning.
- For lasting health or emergency contact changes check `content/services/health/`, `data/records/facilities.json`, `data/sources/facility-sources.json` and the original `data/hotlines/` files as relevant. Only use explicitly published service numbers.
- For government vacancies use a dated civic card pointing to a relevant page such as `/services/business/job-search`. For scholarships use `listings.scholarships` with the original cycle, confirmed deadline or explicit closure. Keep unknown deadlines null with `asOf`. For training or student programmes check `listings.tesda` and `listings.student-opportunities`.
- Use `listings.events` for fiestas and community events with months 1–12. Keep the actual dates and year in both languages. Use `listings.public-markets` for markets and related programmes. Verify recurring editions before reusing dates.
- For enacted ordinances use `listings.ordinances` with the correct municipality, number, year and effectivity. Put historical signatories in `historicalContext` or `historicalRecords` in `data/records/officials.json` and preserve the elected roster. Link dedicated pages from `content/government/municipalities/<town>.md` and affected guides. For environmental notices distinguish a temporary closure from a standing regulation.
- For spending or procurement check `data/records/financial-records.json`, `data/sources/financial-sources.json` and `content/government/transparency/`. Preserve fiscal period, issuing body, units, page references and project numbers. Separate ceilings, awards, actual payments and completion claims.
- When a temporary announcement has no matching tracker, use a curated card and record the review evidence. Add a lasting guide only if warranted. Register it in its category's `index.yaml`, `data/guide-exports.json` and the relevant source register, then verify internal links and search.

## Keep a single accurate feed entry

Read `scripts/lib/updates.mjs` and `data/records/updates.json` for current rules. Check `autoSince` and `autoBaselines` before assuming an item will appear. Do not change the thresholds to force a card.

- The generator handles power notices and monthly rates, ferry sources, eligible guides and five listing groups (`infrastructure`, `ordinances`, `events`, `scholarships` and `public-markets`). It uses review dates for some publication dates. A guide's exported `reviewed` date takes precedence over its text.
- When the generated card handles the story correctly, keep it. Use a curated entry for grouped notices, corrections, unsupported topics or misleading generated copy. Check generated guide summaries for English fallback in Bisaya, and verify the category of transparency guides.
- Follow `UpdateItem` in `src/lib/updates.ts`. Use a stable ID, actual portal `publishedAt`, separate `effectiveDate` (null if unknown), supported category and urgency, verified `towns`, direct HTTPS source and working internal action. An empty town array or all six towns renders as island-wide. Never use an empty array as a placeholder for unknown coverage.
- On curated cards use `covers` for each underlying change, such as `infrastructure:bridge-reib`, `ferry-source:sq-ceres-cebu`, `guide:content/services/tourism/ports-and-ferries.md` or `route:/services/tourism/ports-and-ferries`. Coverage is date-sensitive. A later source review can still produce a card.
- For power, check `power-month:YYYY-MM`, `power-source:<sourceId>` and `power-notice:YYYY-MM-DD`. A date beyond the notice baseline can still generate a card despite source coverage. The date key can suppress **every** notice on that date. Verify every group before using it.
- Confirm sorting by publication date, including same-day ordering. Only the first four feed entries appear on the homepage. The feed and historical records can legitimately refer to the same source. Investigate overlaps before suppressing anything.
