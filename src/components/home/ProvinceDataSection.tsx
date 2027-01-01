import { ArrowRight, Database, ExternalLink, Globe } from 'lucide-react';
import { Link } from 'react-router';
import { useLanguage } from '../../hooks/useLanguage';
import census from '../../../data/records/census.json';
import catalog from '../../../data/derived/data-catalog.json';
import {
  MUNICIPAL_PORTAL_BY_SLUG,
  MUNICIPAL_PORTALS,
} from '../../data/municipalPortals';
import Section from '../ui/Section';
import { recordLinks } from '../../data/navigation';
import BudgetPortalSection from './BudgetPortalSection';

export default function ProvinceDataSection() {
  const { copy, label } = useLanguage();
  const inlineRecordLinks = recordLinks.filter(link => link.href !== '/data');
  return (
    <Section className="py-10">
      <div className="grid gap-9 lg:grid-cols-2 lg:gap-14">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {copy('Siquijor at a glance', 'Siquijor sa usa ka tan-aw')}
          </h2>
          <p className="my-4 text-sm text-gray-700">
            {census.province.population.toLocaleString('en-PH')}{' '}
            {copy('residents', 'ka molupyo')} · {census.municipalities.length}{' '}
            {copy('municipalities', 'ka lungsod')} ·{' '}
            {census.province.barangayCount} {copy('barangays', 'ka barangay')}
          </p>
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <caption className="sr-only">
                {copy(
                  'All six Siquijor municipalities and 2024 census populations',
                  'Populasyon sa unom ka lungsod sa Siquijor sa sensus sa 2024'
                )}
              </caption>
              <thead className="bg-primary-50 text-gray-900">
                <tr>
                  <th scope="col" className="px-2 py-3 sm:px-4">
                    {copy('Municipality', 'Lungsod')}
                  </th>
                  <th scope="col" className="px-2 py-3 sm:px-4 text-right">
                    {label('Barangays')}
                  </th>
                  <th scope="col" className="px-2 py-3 sm:px-4 text-right">
                    {copy('Population (2024)', 'Populasyon (2024)')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {census.municipalities.map(m => {
                  const portal = MUNICIPAL_PORTAL_BY_SLUG[m.slug];
                  return (
                    <tr key={m.psgc} className="border-t border-gray-200">
                      <th scope="row" className="px-2 py-3 sm:px-4 font-medium">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <Link
                            className="text-primary-600 hover:underline"
                            to={'/government/municipalities/' + m.slug}
                          >
                            {m.name}
                          </Link>
                          {portal && (
                            <a
                              href={portal.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-primary-200 bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700 hover:bg-primary-100"
                              title={`${portal.name} (${portal.displayHost})`}
                            >
                              {portal.name}
                              <ExternalLink
                                className="size-3"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </div>
                      </th>
                      <td className="px-2 py-3 sm:px-4 text-right">
                        {m.barangayCount}
                      </td>
                      <td className="px-2 py-3 sm:px-4 text-right">
                        {m.population.toLocaleString('en-PH')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-700 mt-3">
            {copy(
              'Population from the PSA census of 1 July 2024. Geographic listing as of 31 July 2025.',
              'Populasyon sumala sa sensus sa PSA sa 1 Hulyo 2024. Lista sa mga lugar niadtong 31 Hulyo 2025.'
            )}
          </p>
          {MUNICIPAL_PORTALS.length > 0 && (
            <section
              id="municipal-portals"
              className="mt-7 border-t border-gray-200 pt-6"
            >
              <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                <Globe
                  className="size-5 shrink-0 text-primary-600"
                  aria-hidden="true"
                />
                {copy(
                  'Community municipal portals',
                  'Mga lokal nga civic portal sa lungsod'
                )}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-700">
                {copy(
                  'Independent, open-source town portals built by community volunteers for municipalities in Siquijor.',
                  'Mga independente ug open-source nga portal nga gibuhat sa mga boluntaryo alang sa mga lungsod sa Siquijor.'
                )}
              </p>
              <ul className="mt-3 space-y-3">
                {MUNICIPAL_PORTALS.map(portal => (
                  <li
                    key={portal.slug}
                    className="rounded-lg border border-primary-200 bg-primary-50/60 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-gray-900">
                        {portal.name} ·{' '}
                        {copy(
                          `Municipality of ${portal.municipality}`,
                          `Lungsod sa ${portal.municipality}`
                        )}
                      </span>
                      <a
                        href={portal.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline"
                      >
                        {portal.displayHost}
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-gray-700 sm:text-sm">
                      {copy(portal.summary.en, portal.summary.ceb)}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold">
                      <a
                        href={portal.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary-700 hover:underline"
                      >
                        {copy(
                          `Open ${portal.name}`,
                          `Ablihi ang ${portal.name}`
                        )}
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                      <a
                        href={portal.repositoryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary-700 hover:underline"
                      >
                        GitHub ({portal.maintainerHandle})
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                      <Link
                        to={`/government/municipalities/${portal.slug}`}
                        className="text-primary-700 hover:underline"
                      >
                        {copy(
                          `${portal.municipality} profile`,
                          `Profile sa ${portal.municipality}`
                        )}{' '}
                        →
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <div id="open-data">
          <div className="rounded-xl border border-primary-200 bg-primary-50/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-gray-900">
                <Database
                  className="size-5 shrink-0 text-primary-600"
                  aria-hidden="true"
                />
                {copy('Open data', 'Open data')}
              </h2>
              <span className="rounded-full border border-primary-200 bg-surface px-2.5 py-0.5 text-xs font-semibold text-primary-800">
                {copy(
                  `${catalog.metadata.datasetCount} datasets · ${catalog.metadata.downloadFileCount} files`,
                  `${catalog.metadata.datasetCount} ka dataset · ${catalog.metadata.downloadFileCount} ka file`
                )}
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-gray-700">
              {copy(
                `Find local records on audits, projects, procurement, zonal values, elections, population, and services across ${catalog.metadata.sourceCount} sources.`,
                `Pangita og mga rekord sa audit, proyekto, subasta, zonal value, piniliay, populasyon ug serbisyo gikan sa ${catalog.metadata.sourceCount} ka tinubdan.`
              )}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link
                to="/data"
                className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
              >
                {copy(
                  'Explore Open Data Catalog',
                  'Ablihi ang Open Data Catalog'
                )}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                to="/verify"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:underline py-1"
              >
                {label('Verify Siquijor Data')}{' '}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <ul className="mt-4 divide-y divide-gray-200">
            {[
              { label: 'COA Audits & Financials', href: '/audits' },
              { label: 'DPWH Projects', href: '/projects' },
              { label: 'PhilGEPS Procurement', href: '/procurement' },
              { label: 'BIR Zonal Values', href: '/zonal-values' },
              { label: 'Elections & Congress', href: '/elections' },
              ...inlineRecordLinks,
            ].map(link => (
              <li key={link.href}>
                <Link
                  to={link.href}
                  className="flex justify-between py-3 text-sm font-semibold text-primary-700 hover:underline"
                >
                  {label(link.label)} <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <BudgetPortalSection />
        </div>
      </div>
    </Section>
  );
}
