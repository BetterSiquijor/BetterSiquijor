# Repository guide

[Run locally](../README.md#run-locally) · [Directory and downloads](directory.md) · [Data maintenance](../data/README.md)

BetterSiquijor is a static React and TypeScript site built with Vite. The browser reads local data for search, filters, charts, and self-contained Siquijor offline vector tiles (PMTiles). External raster/satellite map imagery still comes from external providers when selected.

## Find a file

| To change                     | Start here                                                                                                                                                                                                                                                                                           |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Homepage and menus            | [Home](../src/pages/Home.tsx), [sections](../src/components/home/), [header and footer](../src/components/layout/) and [navigation](../src/data/navigation.ts)                                                                                                                                       |
| Routes and pages              | [App.tsx](../src/App.tsx), [pages](../src/pages/) and [components](../src/components/)                                                                                                                                                                                                               |
| Community tools               | [Page definitions](../src/data/community.json), [Community.tsx](../src/pages/Community.tsx) and [tool components](../src/components/community/)                                                                                                                                                      |
| Community facts and citations | [Canonical records](../data/records/community.json), [source register](../data/sources/community-sources.json) and [review notes](../data/reviews/)                                                                                                                                                  |
| Charts, tables and records    | [Data page](../src/pages/Data.tsx), [Audits](../src/pages/Audits.tsx), [Projects](../src/pages/Projects.tsx), [Procurement](../src/pages/Procurement.tsx), [Zonal Values](../src/pages/ZonalValues.tsx), [Elections](../src/pages/Elections.tsx) and [record components](../src/components/records/) |
| Maps and markers              | [Island map](../src/pages/IslandMap.tsx), [map components](../src/components/maps/), [offline OSM PMTiles](../src/lib/osmPmTiles.ts) and [geographic helpers](../src/lib/README.md)                                                                                                                  |
| Other directories and maps    | [Records](../data/records/), [boundaries & PMTiles](../data/geo/), [school lists](../data/schools/), [hotline lists](../data/hotlines/) and [OpenStreetMap extracts](../data/osm/)                                                                                                                   |
| Navigation and guides         | [Category definitions](../src/data/), [service guides](../content/services/), [government guides](../content/government/) and [project pages](../content/pages/)                                                                                                                                     |
| Language support              | [Language configuration](../src/i18n.ts), [English](../public/locales/en/common.json), [Bisaya](../public/locales/ceb/common.json) and [language helpers](../src/hooks/useLanguage.ts)                                                                                                               |
| Reporting corrections         | [Report.tsx](../src/components/Report.tsx) and [correction guidelines](../content/government/sources/corrections.md)                                                                                                                                                                                 |
| Generation and checks         | [Build scripts](../scripts/), [BetterGov extract pipeline](../scripts/lib/bettergov-extracts.mjs), [community page generator](../scripts/lib/community.mjs) and [checks](../scripts/check-data.mjs)                                                                                                  |

For a data change, follow the [maintenance guide](../data/README.md). Edit the canonical inputs, cite the original publication and record the scope of your review. The build regenerates `data/derived/`, `public/data/` and the community Markdown pages used by search. Direct edits to those outputs will be overwritten.

Run `npm run build` and test the affected page, filters and downloads on desktop and mobile. In your pull request, describe what changed, which sources you reviewed and which checks passed. Automated checks validate consistency. Volunteers still need to verify the underlying facts.

## Add a page

- For a guide, follow [the category instructions](../src/data/README.md). The directory, link checker and static build use the same YAML indexes. A standalone Markdown file in [content/pages](../content/pages/) gets a URL from its filename.
- For an interactive page, create the component in [src/pages](../src/pages/) and register it in [App.tsx](../src/App.tsx). Put standalone paths and facility tabs in [routes.ts](../src/data/routes.ts). Both [link checks](../scripts/check-data.mjs) and [static HTML generation](../scripts/spa-pages.mjs) use [the same route collector](../scripts/lib/routes.mjs).
- Link the page from the relevant directory or [sitemap](../content/pages/sitemap.md). Check [local search](../src/lib/searchIndex.ts) for relevant English and Bisaya terms.
- Add translations in [public/locales](../public/locales/) for repeated labels. Use `useLanguage().copy(english, bisaya)` for one-off phrases. Check both languages at phone width.

## Build and verify

1. Use Node.js 24 and `npm ci --include=dev`. The [development server](../vite.config.ts) listens on port 5173.
2. Run `npm run data:build` after changing a guide or record. The [build script](../scripts/build-data.mjs) produces exports, search pages and the source catalogue.
3. Run `npm run format:check` and `npm run lint`. Formatters leave supplied files and generated downloads alone. Use `npm run check:data` to verify data, document hashes and links.
4. Run `npm run build` and `npm run preview`. Open the changed URL directly and reload it. The production files are in `dist/`. [Vercel](../vercel.json) uses this folder. [Terraform](../terraform/) contains the separate infrastructure configuration.

## Historical material

The [starter-kit archive](starter-kit/) preserves the upstream guides and sample translations. The setup wizard, YAML conversion command and external search indexer belong to that template. The portal already has its own branding and searches in the browser.

## Offline access and browser tests

Run `npm run build` to create a production preview. The build reads Vite’s manifest, follows shared imports and creates a versioned service worker for the homepage, hotlines, barangays, community tools, updates, search and readiness pages. The first online visit must finish installing the worker. Map imagery and live feeds still need a connection. Cached schedules may be out of date.

Run `npx playwright install chromium` once, then `npm run test:browser` after a production build. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an installed Chromium browser. The tests start their own local preview, simulate external feed failures, and capture sharing and clipboard requests inside an isolated browser. They also check the first offline visit, phone and desktop layouts, both languages, saved routes, Philippine date changes and PNG downloads.
