# Navigation and guides

[Navigation](navigation.ts) defines the main links, record shortcuts, social links and footer groups. [Routes](routes.ts) lists standalone pages and facility tabs. [Community tools](community.json) supplies titles, descriptions and paths in English and Bisaya.

## Add a guide

1. Find the category in [services.yaml](services.yaml) or [government.yaml](government.yaml). For a new category, add its name, slug, description and [icon](../components/ui/CategoryIcon.tsx).
2. Add a page with a name, slug and short description to `content/<group>/<category>/index.yaml`. For example, see the [health index](../../content/services/health/index.yaml).
3. Create `<slug>.md` in that category folder. Start with one level-one heading, explain what the reader can do and include the original sources and reference dates. Check the [data guide](../../data/README.md) before editing pages generated from records.
4. Add Bisaya labels or summaries to [common.json](../../public/locales/ceb/common.json). Run `npm run build` and try the directory, direct URL and search.

The [YAML loader](yamlLoader.ts) discovers category indexes automatically. The [directory page](../pages/Directory.tsx) also includes matching facility tabs that have no Markdown file.

Store facts and citations in the [data folder](../../data/README.md). The build replaces the downloads in `public/data/`.
