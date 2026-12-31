import { useMemo } from 'react';
import {
  ArrowRight,
  ChevronRight,
  ExternalLink,
  Globe,
  Search,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import SEO from '../components/SEO';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import CategoryIcon from '../components/ui/CategoryIcon';
import Section from '../components/ui/Section';
import community from '../data/community.json';
import { MUNICIPAL_PORTALS } from '../data/municipalPortals';
import { directories, categoryIndex, type Group } from '../data/yamlLoader';
import { useFilters } from '../hooks/useFilters';
import { useLanguage } from '../hooks/useLanguage';

export default function Directory({ group }: { group: Group }) {
  const { t } = useTranslation();
  const { bisaya, copy, label } = useLanguage();
  const { category } = useParams();
  const { get, set } = useFilters();
  const query = get('q').slice(0, 120);
  const categories = directories[group];
  const current = categories.find(item => item.slug === category);
  const translation = group === 'services' ? 'services' : 'governmentActivity';

  const sections = useMemo(
    () =>
      directories[group].map(item => ({
        ...item,
        index: categoryIndex(group, item.slug),
      })),
    [group]
  );

  if (category && !current) {
    return (
      <Section>
        <h1>{copy('Category not found', 'Wala makit-i ang kategorya')}</h1>
        <Link className="text-primary-700 underline" to={'/' + group}>
          {t(translation + '.title')}
        </Link>
      </Section>
    );
  }

  const title = current ? label(current.category) : t(translation + '.title');
  const description = current
    ? t('categories.' + current.slug, { defaultValue: current.description })
    : t(translation + '.description');
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = sections
    .map(item => {
      const pages = item.index.pages
        .map(page => {
          const tool = community[page.slug as keyof typeof community];
          const name = bisaya && tool ? tool.cebTitle : label(page.name);
          const summary =
            bisaya && tool ? tool.cebDescription : page.description;
          return { ...page, displayName: name, summary };
        })
        .filter(page => {
          const haystack = [
            item.category,
            label(item.category),
            page.name,
            page.displayName,
            page.slug,
            page.summary,
            page.description,
          ]
            .join(' ')
            .toLowerCase();
          return terms.every(term => haystack.includes(term));
        });
      return { ...item, pages };
    })
    .filter(
      item => (!current || current.slug === item.slug) && item.pages.length
    );
  const total = matches.reduce((n, item) => n + item.pages.length, 0);

  return (
    <main>
      <SEO title={title} description={description} />
      <Section>
        <Breadcrumbs className="mb-5" />
        <h1>{title}</h1>
        <p className="max-w-3xl text-gray-700">{description}</p>
        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-14">
          <nav
            aria-label={copy('Browse categories', 'Mga kategorya')}
            className="lg:sticky lg:top-28"
          >
            <p className="mb-3 text-sm font-bold text-primary-800">
              {copy('Browse by topic', 'Pilia ang hilisgutan')}
            </p>
            <div className="flex flex-wrap gap-1.5 lg:flex-col">
              {[
                {
                  slug: '',
                  category:
                    group === 'services' ? 'All Services' : 'Government',
                  icon: 'BookOpen',
                },
                ...categories,
              ].map(item => {
                const active = (category || '') === item.slug;
                return (
                  <Link
                    key={item.slug}
                    to={'/' + group + (item.slug ? '/' + item.slug : '')}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold lg:py-3 ${active ? 'bg-primary-700 text-white' : 'border border-gray-200 bg-surface text-gray-800 hover:bg-primary-50 lg:border-none lg:bg-transparent'}`}
                  >
                    <CategoryIcon
                      name={item.icon}
                      className="hidden size-5 shrink-0 lg:block"
                    />
                    {label(item.category)}
                  </Link>
                );
              })}
            </div>
          </nav>
          <div className="min-w-0">
            <div role="search" className="relative">
              <Search
                className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-primary-700"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                maxLength={120}
                onChange={e => set('q', e.target.value)}
                aria-label={copy('Filter guides', 'Pangita og giya')}
                placeholder={copy(
                  'Find a guide or service…',
                  'Pangita og giya o serbisyo…'
                )}
                className="w-full border border-gray-300 bg-surface py-3.5 pl-12 pr-4"
              />
            </div>
            {terms.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                <p role="status">
                  {copy(
                    `${total} ${total === 1 ? 'match' : 'matches'}`,
                    `${total} ka resulta`
                  )}
                </p>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-primary-700 underline"
                  onClick={() => set('q', '')}
                >
                  <X className="size-4" aria-hidden="true" />
                  {copy('Clear', 'Hawani')}
                </button>
              </div>
            )}
            {total === 0 && (
              <Link
                className="home-action mt-5"
                to={'/search?q=' + encodeURIComponent(query)}
              >
                {copy(
                  'Search all of BetterSiquijor',
                  'Pangita sa tibuok BetterSiquijor'
                )}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            )}
            {matches.map(item => (
              <section key={item.slug} className="mt-6 mb-9">
                {!current && (
                  <h2 className="section-heading mb-3">
                    <Link
                      className="inline-flex items-center gap-3 hover:text-primary-600"
                      to={'/' + group + '/' + item.slug}
                    >
                      {label(item.category)}
                      <ArrowRight
                        className="size-5 shrink-0"
                        aria-hidden="true"
                      />
                    </Link>
                  </h2>
                )}
                {current &&
                  item.index.title &&
                  label(item.index.title) !== title && (
                    <h2 className="mb-3 text-xl font-semibold">
                      {label(item.index.title)}
                    </h2>
                  )}
                {item.index.description && (
                  <p className="mb-3 text-gray-700">{item.index.description}</p>
                )}
                <ul className="divide-y divide-gray-200 border-y border-gray-200">
                  {item.pages.map(page => (
                    <li key={page.slug}>
                      <Link
                        to={`/${group}/${item.slug}/${page.slug}`}
                        className="group flex items-center justify-between gap-4 py-4 pr-2 hover:bg-primary-50"
                      >
                        <div>
                          <span className="font-bold text-primary-800 group-hover:underline">
                            {page.displayName}
                          </span>
                          {page.summary && (
                            <p className="mt-1 text-sm leading-relaxed text-gray-700">
                              {page.summary}
                            </p>
                          )}
                        </div>
                        <ChevronRight
                          aria-hidden="true"
                          className="size-5 shrink-0 text-primary-600"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
                {group === 'government' &&
                  item.slug === 'municipalities' &&
                  MUNICIPAL_PORTALS.length > 0 && (
                    <aside className="mt-5 rounded-xl border border-primary-200 bg-primary-50/70 p-4 sm:p-5">
                      <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase text-primary-700">
                        <Globe className="size-3.5" aria-hidden="true" />
                        {copy(
                          'Community municipal portals',
                          'Mga lokal nga civic portal sa lungsod'
                        )}
                      </p>
                      <ul className="mt-2.5 space-y-3">
                        {MUNICIPAL_PORTALS.map(portal => (
                          <li
                            key={portal.slug}
                            className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
                          >
                            <div className="min-w-0 sm:flex-1">
                              <p className="text-sm font-bold text-gray-900">
                                {portal.name} ({portal.municipality})
                              </p>
                              <p className="mt-0.5 text-xs leading-relaxed text-gray-700">
                                {copy(portal.summary.en, portal.summary.ceb)}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold shrink-0">
                              <a
                                href={portal.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-md bg-primary-600 px-3 py-1.5 text-white hover:bg-primary-700"
                              >
                                {portal.displayHost}
                                <ExternalLink
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              </a>
                              <a
                                href={portal.repositoryUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-md border border-primary-300 bg-surface px-3 py-1.5 text-primary-700 hover:bg-primary-50"
                              >
                                GitHub
                                <ExternalLink
                                  className="size-3"
                                  aria-hidden="true"
                                />
                              </a>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </aside>
                  )}
              </section>
            ))}
          </div>
        </div>
      </Section>
    </main>
  );
}
