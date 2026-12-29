import { ArrowRight, Database } from 'lucide-react';
import { Link } from 'react-router';
import { useLanguage } from '../../hooks/useLanguage';
import census from '../../../data/records/census.json';
import catalog from '../../../data/derived/data-catalog.json';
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
                {census.municipalities.map(m => (
                  <tr key={m.psgc} className="border-t border-gray-200">
                    <th scope="row" className="px-2 py-3 sm:px-4 font-medium">
                      <Link
                        className="text-primary-600 hover:underline"
                        to={'/government/municipalities/' + m.slug}
                      >
                        {m.name}
                      </Link>
                    </th>
                    <td className="px-2 py-3 sm:px-4 text-right">
                      {m.barangayCount}
                    </td>
                    <td className="px-2 py-3 sm:px-4 text-right">
                      {m.population.toLocaleString('en-PH')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-700 mt-3">
            {copy(
              'Population from the PSA census of 1 July 2024. Geographic listing as of 31 July 2025.',
              'Populasyon sumala sa sensus sa PSA sa 1 Hulyo 2024. Lista sa mga lugar niadtong 31 Hulyo 2025.'
            )}
          </p>
        </div>
        <div id="government">
          <div className="rounded-xl border border-primary-200 bg-primary-50/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-gray-900">
                <Database
                  className="size-5 shrink-0 text-primary-600"
                  aria-hidden="true"
                />
                {copy('Open Data & Local Records', 'Open Data ug Mga Rekord')}
              </h2>
              <span className="rounded-full border border-primary-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-primary-800">
                {copy(
                  `${catalog.metadata.datasetCount} datasets · ${catalog.metadata.downloadFileCount} files`,
                  `${catalog.metadata.datasetCount} ka dataset · ${catalog.metadata.downloadFileCount} ka file`
                )}
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-gray-700">
              {copy(
                `Browse and download verified CSV, JSON, GeoJSON, PMTiles, and PDF files—covering census, officials, offices, finances, salaries, PROSIELCO outages, ferries, hotlines, Project NOAH hazards, schools, OSM maps, and ${catalog.metadata.sourceCount} cited sources.`,
                `Tan-awa ug i-download ang gisusi nga mga file (CSV, JSON, GeoJSON, PMTiles, PDF)—lakip ang sensus, opisyal, opisina, panalapi, sweldo, brownout sa PROSIELCO, barko, hotline, Project NOAH, eskwelahan, mapa sa OSM, ug ${catalog.metadata.sourceCount} ka tinubdan.`
              )}
            </p>
            <div className="mt-4">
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
            </div>
          </div>
          <ul className="mt-4 divide-y divide-gray-200">
            {inlineRecordLinks.map(link => (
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
