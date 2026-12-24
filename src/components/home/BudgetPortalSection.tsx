import { ExternalLink } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';

const budgetUrl = 'https://budget.bettersiquijor.org';

export default function BudgetPortalSection() {
  const { copy } = useLanguage();
  const links = [
    [copy('FY 2027 projects', 'Mga proyekto sa 2027'), '/'],
    [copy('DPWH district office', 'Opisina sa DPWH'), '/#offices'],
    [
      copy('Enacted budgets, 2020–2026', 'Giaprobahang badyet, 2020–2026'),
      '/gaa',
    ],
    [copy('About the data', 'Mahitungod sa datos'), '/about'],
  ];
  return (
    <section id="budget-portal" className="mt-7 border-t border-gray-200 pt-6">
      <h3 className="text-lg font-bold">
        {copy(
          'National budget for Siquijor',
          'Nasodnong badyet alang sa Siquijor'
        )}
      </h3>
      <p className="my-2 text-sm leading-relaxed text-gray-700">
        {copy(
          'Compare proposed and enacted allocations on Budget BetterSiquijor. Actual spending may differ.',
          'Itandi ang gisugyot ug giaprobahang pondo sa Budget BetterSiquijor. Posibleng lahi ang aktuwal nga gasto.'
        )}
      </p>
      <ul className="flex flex-wrap gap-x-5">
        {links.map(([name, path]) => (
          <li key={path}>
            <a
              href={budgetUrl + path}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 py-2 text-sm font-medium text-primary-700 hover:underline"
            >
              {name} <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
