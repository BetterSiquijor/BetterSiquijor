# BetterSiquijor

[BetterSiquijor](https://bettersiquijor.org/) is an independent, volunteer-run guide to Siquijor Province, Philippines. Find a local office, check ferry departures, look up a school or compare public records across the province’s six municipalities and 134 barangays.

**BetterSiquijor is not an official government website.** Contact the responsible office directly for applications, payments and service requests.

[Search the site](https://bettersiquijor.org/search) · [Emergency hotlines](https://bettersiquijor.org/hotlines) · [Barangay lookup](https://bettersiquijor.org/barangays) · [Public records](https://bettersiquijor.org/data) · [Sitemap](https://bettersiquijor.org/sitemap)

[Directory and downloads](docs/directory.md) · [Repository guide](docs/README.md) · [Data maintenance](data/README.md) · [Salary data](data/README.md#salaries-and-allowances)

## Help improve the guide

**Siquijodnons can contribute without writing code.** We especially need current fare tables, market hours, ferry and power notices, scholarship announcements, municipal ordinances and dated lists of barangay officials.

[Open a GitHub issue](https://github.com/BetterSiquijor/BetterSiquijor/issues/new), [join the official Discord server](https://discord.gg/bYBgkgdCVB) or [send BetterSiquijor a Facebook DM](https://facebook.com/bettersiquijor). Please include the following details.

1. The page link and the municipality or barangay, if relevant.
2. What is missing or outdated and what should change.
3. A link to the original public notice or document, its publisher and its date or reporting period. For a long document, include the page or table.

On the site, choose **Report outdated information** and then **Prepare report on GitHub**. The draft includes the page path and, where available, the record and source link. It leaves out your search terms and filters. Review the draft before submitting it.

GitHub issues are public. Leave out personal phone numbers, IDs, account details and private documents. Volunteers review the source before updating a record. See the [correction guidelines](content/government/sources/corrections.md).

## Run locally

Use **Node.js 24.x**, as specified in [`.nvmrc`](.nvmrc) and [`package.json`](package.json).

```bash
git clone https://github.com/BetterSiquijor/BetterSiquijor.git
cd BetterSiquijor
npm ci --include=dev
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Search, filters and charts use local data. Map tiles load from external providers. No database, API keys or setup wizard are required.

| Command                | Purpose                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run dev`          | Regenerate data and start Vite on port 5173                                                      |
| `npm run data:build`   | Regenerate directory data, Markdown search pages, downloads and the source catalogue             |
| `npm run check:data`   | Check source references, record consistency, generated files, internal links and document hashes |
| `npm run lint`         | Run ESLint                                                                                       |
| `npm run format:check` | Check formatting with Prettier                                                                   |
| `npm run build`        | Regenerate and check data, run TypeScript, build with Vite and prepare direct-entry HTML routes  |
| `npm run preview`      | Serve the production build at [http://127.0.0.1:4173](http://127.0.0.1:4173)                     |

## Where to make changes

| Goal                                | Start here                                                              |
| ----------------------------------- | ----------------------------------------------------------------------- |
| Change the homepage or menus        | [Homepage](src/pages/Home.tsx) and [navigation](src/data/navigation.ts) |
| Write a service or government guide | [Categories and page indexes](src/data/README.md)                       |
| Update a record or a citation       | [Data maintenance](data/README.md)                                      |
| Add a route, map or translation     | [Repository guide](docs/README.md)                                      |

Run `npm run lint` and `npm run build` before submitting a change. Test the affected page on desktop and mobile. Describe any source documents and reporting dates you checked.

## License and attribution

- Built on [Better Local Gov](https://github.com/iyanski/betterlocalgov) under [CC0 1.0 Universal](LICENSE).
- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). Education, waterway, and [Points of Interest (BetterGov.ph Dataset 31)](https://data.bettergov.ph/datasets/31) extracts come from HOTOSM via HDX. Natural hazard vector layers come from [Project NOAH / UP Resilience Institute](https://noah.up.edu.ph/), DOST, PAGASA and UP NIGS via [BetterGov.ph Dataset 22](https://data.bettergov.ph/datasets/22) under ODbL 1.0. Historical tropical cyclone tracks (1884–2026) come from [NOAA NCEI IBTrACS v04r01](https://www.ncei.noaa.gov/products/international-best-track-archive) (Western North Pacific basin) with [GADM v4.1](https://gadm.org/) provincial boundaries and verified PAGASA local names. Satellite imagery tiles © Esri, Maxar, Earthstar Geographics.
- The [Siquijor beach photograph](https://www.pexels.com/photo/tropical-beach-with-clear-blue-waters-in-siquijor-41039286/) on the homepage is by Picasso Dela Cruz, used under the [Pexels license](https://www.pexels.com/license/).
- The [BetterSiquijor logo](public/better-siquijor.svg) uses a public-domain [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) island outline. See the [branding notes](data/branding/README.md).
- Cited government and institutional publications retain their original terms.
