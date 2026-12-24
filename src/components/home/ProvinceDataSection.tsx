import { Link } from 'react-router';
import { useLanguage } from '../../hooks/useLanguage';
import census from '../../../data/records/census.json';
import Section from '../ui/Section';
import { recordLinks } from '../../data/navigation';
import BudgetPortalSection from './BudgetPortalSection';

export default function ProvinceDataSection() {
  const { copy, label } = useLanguage();
  return (
    <Section className="py-10">
      <div className="grid gap-9 lg:grid-cols-2 lg:gap-14">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {copy('Siquijor at a glance', 'Ilha ang Siquijor')}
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
          <h2 className="text-2xl font-bold tracking-tight">
            {label('Local records')}
          </h2>
          <ul className="mt-3 divide-y divide-gray-200">
            {recordLinks.map(link => (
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
