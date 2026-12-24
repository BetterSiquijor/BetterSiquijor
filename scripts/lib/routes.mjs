import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { load } from 'js-yaml';
import { paths, facilityRoutes } from '../../src/data/routes.ts';

const readYaml = path => load(readFileSync(path, 'utf8'));

function checkSlugs(items, file) {
  const seen = new Set();
  for (const { slug } of items) {
    assert(
      typeof slug === 'string' &&
        slug &&
        !/[/?#]/.test(slug) &&
        slug !== '.' &&
        slug !== '..',
      `Invalid slug in ${file}: ${slug}`
    );
    assert(!seen.has(slug), `Duplicate slug in ${file}: ${slug}`);
    seen.add(slug);
  }
}

export function collectRoutes() {
  const routes = new Set([
    ...Object.values(paths),
    ...facilityRoutes.map(tab => tab.to),
  ]);
  const pages = [];
  for (const group of ['services', 'government']) {
    const definition = `src/data/${group}.yaml`;
    const { categories } = readYaml(definition);
    checkSlugs(categories, definition);
    for (const category of categories) {
      const path = `/${group}/${category.slug}`;
      routes.add(path);
      const indexFile = `content${path}/index.yaml`;
      const index = readYaml(indexFile);
      checkSlugs(index.pages, indexFile);
      for (const page of index.pages) {
        const file = `content${path}/${page.slug}.md`;
        assert(existsSync(file), `Indexed page exists: ${file}`);
        pages.push(file);
        routes.add(`${path}/${page.slug}`);
      }
    }
  }
  for (const file of readdirSync('content/pages')) {
    if (!file.endsWith('.md')) continue;
    pages.push(`content/pages/${file}`);
    routes.add('/' + file.slice(0, -3));
  }
  return { routes, pages };
}
