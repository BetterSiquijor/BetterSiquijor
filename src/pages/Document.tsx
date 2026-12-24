import { useTranslation } from 'react-i18next';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ExternalLink, FileSpreadsheet } from 'lucide-react';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Banner } from '@bettergov/kapwa/banner';
import { Card, CardHeader } from '@bettergov/kapwa/card';
import {
  loadMarkdownContent,
  type MarkdownContent,
} from '../lib/markdownLoader';
import { createMarkdownComponents } from '../lib/markdownComponents';
import { getTypographyTheme } from '../lib/typographyThemes';
import { SERVICE_CHECKLISTS } from '../data/checklists';
import ChecklistWidget from '../components/ChecklistWidget';
import { UPDATE_LOCATION_BY_GUIDE_SLUG } from '../lib/updateMaps';
import { useLanguage } from '../hooks/useLanguage';
import SEO from '../components/SEO';

const DumanhogDetourMap = lazy(
  () => import('../components/maps/DumanhogDetourMap')
);
const UpdateLocationMap = lazy(
  () => import('../components/maps/UpdateLocationMap')
);

const BUDGET_PORTAL_URL = 'https://budget.bettersiquijor.org';
const MUNICIPALITY_SLUGS = new Set([
  'enrique-villanueva',
  'larena',
  'lazi',
  'maria',
  'san-juan',
  'siquijor',
]);

const standalonePages = import.meta.glob('../../content/pages/*.md', {
  query: '?raw',
  import: 'default',
});
const components = createMarkdownComponents(getTypographyTheme('default'));
const urlTransform = (url: string) =>
  /^tel:[0-9+]+$/i.test(url) ? url : defaultUrlTransform(url);

export default function Document({
  categoryType,
}: {
  categoryType?: 'service' | 'government';
}) {
  const { t, i18n } = useTranslation();
  const { copy } = useLanguage();
  const { documentSlug, category } = useParams();
  const overview = t('guides.' + documentSlug, { defaultValue: '' });
  const [result, setResult] = useState<{
    key: string;
    document?: MarkdownContent;
    error?: boolean;
  }>({ key: '' });
  const key = `${categoryType}/${category}/${documentSlug}`;
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        let doc: MarkdownContent;
        if (categoryType && category && documentSlug) {
          doc = await loadMarkdownContent(documentSlug, category, categoryType);
        } else {
          const loader =
            standalonePages[`../../content/pages/${documentSlug}.md`];
          if (!loader) throw new Error('Page not found');
          const content = (await loader()) as string;
          doc = { content, title: content.match(/^#\s+(.+)$/m)?.[1] };
        }
        if (active) setResult({ key, document: doc });
      } catch {
        if (active) setResult({ key, error: true });
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [key, category, categoryType, documentSlug]);
  const loading = result.key !== key;
  const doc = result.document;
  const citationIndex =
    doc?.content.search(
      /^## Source(?:s)?(?: and dates| and review| citations?| and reference dates)?\s*$/m
    ) ?? -1;
  const mainContent =
    citationIndex >= 0 ? doc!.content.slice(0, citationIndex) : doc?.content;
  const citations =
    citationIndex >= 0
      ? doc!.content.slice(citationIndex).replace(/^##[^\n]*\n/, '')
      : '';

  const matchingChecklist =
    categoryType === 'service' && documentSlug
      ? SERVICE_CHECKLISTS.find(c => c.slug === documentSlug) || null
      : null;

  const isDumanhogDetourPage =
    categoryType === 'service' &&
    category === 'tourism' &&
    documentSlug === 'airport-and-regional-transit';

  const matchingUpdateLocation =
    !isDumanhogDetourPage && documentSlug
      ? UPDATE_LOCATION_BY_GUIDE_SLUG[documentSlug] || null
      : null;

  const isMunicipalityPage =
    categoryType === 'government' &&
    category === 'municipalities' &&
    Boolean(documentSlug && MUNICIPALITY_SLUGS.has(documentSlug));

  return (
    <>
      <SEO title={loading ? 'Loading' : doc?.title || 'Page not found'} />
      <main>
        <Section className="mb-12">
          <Breadcrumbs className="mb-8" />
          {loading ? (
            <p role="status">
              {copy('Loading information…', 'Gikarga ang impormasyon…')}
            </p>
          ) : result.error ? (
            <>
              <Banner
                type="error"
                title={copy('Page not found', 'Wala makita ang panid')}
                description={copy(
                  'This page is not in the current edition of BetterSiquijor.',
                  'Wala kini nga panid sa kasamtangang edisyon sa BetterSiquijor.'
                )}
                icon
              />
              <Link
                to="/"
                className="inline-block mt-6 text-primary-600 underline"
              >
                {copy('Return to the homepage', 'Balik sa sinugdanan')}
              </Link>
            </>
          ) : doc ? (
            <>
              {isDumanhogDetourPage && (
                <Suspense
                  fallback={
                    <p className="mb-8 text-sm text-gray-600" role="status">
                      {copy(
                        'Loading interactive detour map…',
                        'Gikarga ang mapa sa detour…'
                      )}
                    </p>
                  }
                >
                  <DumanhogDetourMap />
                </Suspense>
              )}
              {matchingUpdateLocation && (
                <Suspense
                  fallback={
                    <p className="mb-8 text-sm text-gray-600" role="status">
                      {copy(
                        'Loading interactive location map…',
                        'Gikarga ang mapa sa lokasyon…'
                      )}
                    </p>
                  }
                >
                  <UpdateLocationMap
                    mode="single"
                    updateId={matchingUpdateLocation.updateId}
                  />
                </Suspense>
              )}
              {matchingChecklist && (
                <div className="mb-6">
                  <ChecklistWidget checklist={matchingChecklist} compact />
                </div>
              )}
              <Card className="mb-8 markdown-content">
                <CardHeader>
                  {i18n.resolvedLanguage === 'ceb' && (
                    <aside className="rounded-md p-4 bg-primary-50 mb-5">
                      {overview && <p>{overview}</p>}
                      <p className="text-sm">
                        Ang tibuok dokumento sa ubos gisulat sa Ingles.
                      </p>
                    </aside>
                  )}
                  <div lang="en">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={components}
                      urlTransform={urlTransform}
                    >
                      {mainContent}
                    </ReactMarkdown>
                    {citations ? (
                      <details className="mt-8 border-t border-gray-200 pt-5">
                        <summary className="cursor-pointer font-medium text-primary-700">
                          {copy(
                            'Sources and reference dates',
                            'Mga tinubdan ug petsa'
                          )}
                        </summary>
                        <div className="pt-5">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={components}
                            urlTransform={urlTransform}
                          >
                            {citations}
                          </ReactMarkdown>
                        </div>
                      </details>
                    ) : null}
                  </div>
                </CardHeader>
              </Card>
              {isMunicipalityPage && (
                <aside className="rounded-lg border border-primary-200 bg-primary-50/60 p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                      <FileSpreadsheet
                        className="w-4 h-4 text-primary-700"
                        aria-hidden="true"
                      />
                      {copy(
                        'National Budget Projects (FY 2020–2027) & Local Verification',
                        'Nasodnong Badyet (FY 2020–2027) ug Pag-verify sa Datos'
                      )}
                    </h2>
                    <p className="text-sm text-gray-700 mt-1 max-w-2xl">
                      {copy(
                        'Inspect Siquijor’s 83 FY 2027 national budget lines (NEP vs. House Bill 10858) and 486 enacted 2020–2026 GAA allocations on Budget BetterSiquijor, or help verify missing municipal ordinances and barangay rosters.',
                        'Susiha ang 83 ka proyekto sa 2027 ug 486 ka alokasyon sa 2020–2026 GAA sa Budget BetterSiquijor, o tabangi sa pag-verify sa mga ordinansa ug kapitan.'
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3 text-sm font-semibold">
                    <a
                      href={BUDGET_PORTAL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 px-4 py-2 text-white hover:bg-primary-700"
                    >
                      {copy('Open Budget Portal', 'Ablihi ang Budget Portal')}
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                    <Link
                      to="/verify"
                      className="inline-flex items-center rounded-md border border-primary-600 bg-white px-4 py-2 text-primary-700 hover:bg-primary-50"
                    >
                      {copy('Help verify data', 'Tabang sa datos')} →
                    </Link>
                  </div>
                </aside>
              )}
            </>
          ) : null}
        </Section>
      </main>
    </>
  );
}
