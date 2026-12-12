import { Link } from 'react-router';
import { useLanguage } from '../../hooks/useLanguage';
import census from '../../../data/records/census.json';
import Section from '../ui/Section';
import { Heading } from '../ui/Heading';
import { Text } from '../ui/Text';

export default function ProvinceDataSection() {
  const { copy, label } = useLanguage();
  return (
    <Section>
      <Heading level={2}>
        {copy('Siquijor at a glance', 'Ilha ang Siquijor')}
      </Heading>
      <Text className="text-gray-700 mb-6">
        {copy(
          'Get to know the six municipalities and 134 barangays that make up Siquijor.',
          'Ilha ang unom ka lungsod ug 134 ka barangay sa Siquijor.'
        )}
      </Text>
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
        {[
          [
            census.province.population.toLocaleString('en-PH'),
            copy('Residents · 2024 POPCEN', 'Mga molupyo · 2024 POPCEN'),
          ],
          [census.municipalities.length, label('Municipalities')],
          [census.province.barangayCount, label('Barangays')],
        ].map(([value, label]) => (
          <div
            key={label}
            className="border border-primary-500 border-t-4 rounded-lg p-6"
          >
            <dt className="text-sm text-gray-700">{label}</dt>
            <dd className="text-3xl font-bold text-gray-900 mt-2">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="overflow-x-auto rounded-lg border border-gray-300">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">
            {copy(
              'All six Siquijor municipalities and 2024 census populations',
              'Populasyon sa unom ka lungsod sa Siquijor sa sensus sa 2024'
            )}
          </caption>
          <thead className="bg-primary-50 text-gray-900">
            <tr>
              <th scope="col" className="p-4">
                {copy('Municipality', 'Lungsod')}
              </th>
              <th scope="col" className="p-4 text-right">
                {label('Barangays')}
              </th>
              <th scope="col" className="p-4 text-right">
                {copy('Population (2024)', 'Populasyon (2024)')}
              </th>
            </tr>
          </thead>
          <tbody>
            {census.municipalities.map(m => (
              <tr key={m.psgc} className="border-t border-gray-200">
                <th scope="row" className="p-4 font-medium">
                  <Link
                    className="text-primary-600 hover:underline"
                    to={'/government/municipalities/' + m.slug}
                  >
                    {m.name}
                  </Link>
                </th>
                <td className="p-4 text-right">{m.barangayCount}</td>
                <td className="p-4 text-right">
                  {m.population.toLocaleString('en-PH')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-5 mt-6 text-primary-600 font-medium">
        <Link to="/government/municipalities/compare">
          {copy('Compare municipalities', 'Itandi ang mga lungsod')} →
        </Link>
        <Link to="/barangays">
          {copy('Open Barangay Hub', 'Mga barangay')} →
        </Link>
        <Link to="/data">
          {copy('Browse local records', 'Susiha ang mga rekord')} →
        </Link>
        <Link to="/government/departments/office-directory">
          {copy('Find an office', 'Pangita og opisina')} →
        </Link>
        <Link to="/government/transparency">
          {copy('Explore provincial spending', 'Susiha ang gasto sa probinsya')}{' '}
          →
        </Link>
        <a
          href="https://budget-bettersiquijor.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
        >
          {copy('National budget projects', 'Mga proyekto sa nasodnong badyet')}{' '}
          ↗
        </a>
      </div>
      <p className="text-sm text-gray-700 mt-4">
        {copy(
          'Population from the PSA census of 1 July 2024. Geographic listing as of 31 July 2025.',
          'Populasyon sumala sa sensus sa PSA sa 1 Hulyo 2024. Lista sa mga lugar niadtong 31 Hulyo 2025.'
        )}
      </p>
    </Section>
  );
}
