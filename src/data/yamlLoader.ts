import { load } from 'js-yaml';
import government from './government.yaml?raw';
import services from './services.yaml?raw';
import { facilityRoutes } from './routes';

export type Group = 'services' | 'government';

interface Category {
  category: string;
  slug: string;
  description: string;
  icon: string;
}

interface CategoryIndex {
  title?: string;
  description?: string;
  layout?: 'grid' | 'list';
  pages: { name: string; slug: string; description?: string }[];
}

const categories = (source: string) =>
  (load(source) as { categories: Category[] }).categories;

export const directories = {
  services: categories(services),
  government: categories(government),
};

// Include the group in the key so categories in different directories can share a slug.
const files = import.meta.glob<string>('../../content/*/*/index.yaml', {
  query: '?raw',
  import: 'default',
  eager: true,
});

export function categoryIndex(group: Group, slug: string): CategoryIndex {
  const index = load(
    files[`../../content/${group}/${slug}/index.yaml`]
  ) as CategoryIndex;
  // Some interactive directories have no Markdown counterpart.
  const prefix = `/${group}/${slug}/`;
  for (const { label, to } of facilityRoutes) {
    if (!to.startsWith(prefix)) continue;
    const pageSlug = to.slice(prefix.length);
    if (!index.pages.some(page => page.slug === pageSlug)) {
      index.pages.push({ name: label, slug: pageSlug });
    }
  }
  return index;
}
