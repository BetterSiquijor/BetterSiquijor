# BetterSiquijor

Read the [repository guide](docs/README.md) for the current folder map and [data maintenance](data/README.md) for source and review rules.

- Use Node.js 24 and `npm ci --include=dev`. Run `npm run dev` to regenerate local data and start Vite. The template setup wizard is for new projects.
- [App.tsx](src/App.tsx) defines React Router pages. [Routes](src/data/routes.ts) and [category indexes](src/data/README.md) also feed the static build and internal link checks.
- Edit the original records and source registers. Regenerate downloads and derived files with `npm run data:build`.
- Use [English and Bisaya resources](public/locales/) and [useLanguage](src/hooks/useLanguage.ts). Verify both languages on mobile and desktop.
- Run `npm run format:check`, `npm run lint` and `npm run build`. The build includes data checks and TypeScript. Husky runs lint-staged before a commit.
