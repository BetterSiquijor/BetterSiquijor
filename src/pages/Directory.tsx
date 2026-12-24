import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import SEO from '../components/SEO';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import CategoryIcon from '../components/ui/CategoryIcon';
import Section from '../components/ui/Section';
import community from '../data/community.json';
import { directories, categoryIndex, type Group } from '../data/yamlLoader';
import { useLanguage } from '../hooks/useLanguage';

export default function Directory({ group }: { group: Group }) {
  const { t } = useTranslation();
  const { bisaya, copy, label } = useLanguage();
  const { category } = useParams();
  const categories = directories[group];
  const current = categories.find(item => item.slug === category);
  const translation = group === 'services' ? 'services' : 'governmentActivity';

  if (category && !current) {
    return (
      <Section>
        <h1 className="text-2xl font-bold">
          {copy('Category not found', 'Wala makit-i ang kategorya')}
        </h1>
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
  const index = current && categoryIndex(group, current.slug);

  return (
    <main>
      <SEO title={title} description={description} />
      <Section className="py-8 md:py-10">
        <Breadcrumbs className="mb-6" />
        <h1 className="text-3xl font-bold text-gray-900 md:text-4xl">
          {title}
        </h1>
        <p className="mt-3 max-w-3xl text-gray-700">{description}</p>
        {index ? (
          <div className="mt-7 max-w-4xl">
            {index.title && label(index.title) !== title && (
              <h2 className="mb-2 text-xl font-semibold">
                {label(index.title)}
              </h2>
            )}
            {index.description && (
              <p className="mb-3 text-gray-700">{index.description}</p>
            )}
            <ul
              className={
                index.layout === 'grid'
                  ? 'grid gap-4 sm:grid-cols-2'
                  : 'divide-y divide-gray-200 border-y border-gray-200'
              }
            >
              {index.pages.map(page => {
                const tool = bisaya
                  ? community[page.slug as keyof typeof community]
                  : undefined;
                const summary = tool?.cebDescription || page.description;
                return (
                  <li key={page.slug}>
                    <Link
                      to={`/${group}/${category}/${page.slug}`}
                      aria-labelledby={`title-${page.slug}`}
                      aria-describedby={
                        summary ? `summary-${page.slug}` : undefined
                      }
                      className="group flex items-center justify-between gap-4 py-4 pr-2 hover:bg-primary-50"
                    >
                      <div>
                        <h2
                          id={`title-${page.slug}`}
                          className="font-semibold text-primary-700 group-hover:underline"
                        >
                          {tool?.cebTitle || label(page.name)}
                        </h2>
                        {summary && (
                          <p
                            id={`summary-${page.slug}`}
                            className="mt-1 text-sm text-gray-700"
                          >
                            {summary}
                          </p>
                        )}
                      </div>
                      <ChevronRight
                        aria-hidden="true"
                        className="size-5 shrink-0 text-primary-600"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map(item => (
              <li key={item.slug}>
                <Link
                  to={`/${group}/${item.slug}`}
                  aria-labelledby={`title-${item.slug}`}
                  aria-describedby={`summary-${item.slug}`}
                  className="block h-full rounded-xl border border-gray-200 p-5 transition-colors hover:bg-primary-50 hover:border-primary-300"
                >
                  <h2
                    id={`title-${item.slug}`}
                    className="flex items-center gap-3 text-lg font-semibold text-primary-700"
                  >
                    <CategoryIcon
                      name={item.icon}
                      className="size-5 shrink-0"
                    />
                    {label(item.category)}
                  </h2>
                  <p
                    id={`summary-${item.slug}`}
                    className="mt-2 text-sm leading-relaxed text-gray-700"
                  >
                    {t('categories.' + item.slug, {
                      defaultValue: item.description,
                    })}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </main>
  );
}
