import Calendar from '../components/community/Calendar';
import { lazy, Suspense } from 'react';
import { Link } from 'react-router';
import pages from '../data/community.json';
import { useLanguage } from '../hooks/useLanguage';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import { Heading } from '../components/ui/Heading';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { linkStyle } from '../components/community/Controls';
import Directory from '../components/community/Directory';
import Power from '../components/community/Power';
import Ferries from '../components/community/Ferries';
const Compare = lazy(() => import('../components/community/Compare'));

export default function Community({ slug }: { slug: keyof typeof pages }) {
  const { copy, label } = useLanguage();
  const page = pages[slug];
  const [group, category] = page.category.split('/');
  const title = copy(page.title, page.cebTitle);
  const intro = copy(page.description, page.cebDescription);
  return (
    <main>
      <SEO title={title} description={intro} />
      <Section>
        <Breadcrumbs
          className="mb-6 flex-wrap gap-y-1"
          items={[
            { label: label('Home'), href: '/' },
            {
              label: label(group === 'services' ? 'Services' : 'Government'),
              href: '/' + group,
            },
            {
              label: label(
                category
                  .split('-')
                  .map(s => s[0].toUpperCase() + s.slice(1))
                  .join(' ')
              ),
              href: '/' + page.category,
            },
            { label: title },
          ]}
        />
        <Heading>{title}</Heading>
        <p className="text-gray-700 mb-6">{intro}</p>
        {slug === 'events' ? (
          <Calendar />
        ) : slug === 'brownouts' ? (
          <Power />
        ) : slug === 'ferries' ? (
          <Ferries />
        ) : slug === 'compare' ? (
          <Suspense
            fallback={<p role="status">{copy('Loading…', 'Naghulat…')}</p>}
          >
            <Compare />
          </Suspense>
        ) : (
          <Directory slug={slug} />
        )}
        <div className="flex flex-wrap gap-4 text-sm mt-8 border-t border-gray-200 pt-5">
          <Link className={linkStyle} to={'/' + page.category}>
            {copy('More in this category', 'Uban pa sa maong matang')}
          </Link>
          <a className={linkStyle} href="/data/community.json" download>
            {copy('Download community records', 'I-download ang mga rekord')}{' '}
            (JSON)
          </a>
          <a className={linkStyle} href="/data/community-sources.json" download>
            {copy('Download sources', 'I-download ang mga tinubdan')} (JSON)
          </a>
        </div>
      </Section>
    </main>
  );
}
