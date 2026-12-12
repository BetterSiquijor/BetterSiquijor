import {
  Building2,
  ExternalLink,
  FileSpreadsheet,
  History,
  type LucideIcon,
} from 'lucide-react';
import { Card, CardContent } from '@bettergov/kapwa/card';
import Section from '../ui/Section';
import { Heading } from '../ui/Heading';
import { Text } from '../ui/Text';
import { useLanguage } from '../../hooks/useLanguage';

const BUDGET_PORTAL_URL = 'https://budget-bettersiquijor.vercel.app';

interface BudgetFeature {
  title: string;
  href: string;
  metric: string;
  description: string;
  Icon: LucideIcon;
  ceb: { title: string; metric: string; description: string };
}

const features: BudgetFeature[] = [
  {
    title: 'FY 2027 Budget Projects',
    href: `${BUDGET_PORTAL_URL}/`,
    metric: '83 project lines · NEP vs. House Bill 10858',
    description:
      'Compare Siquijor’s FY 2027 projects across DPWH, health facilities, and farm-to-market roads with direct links to the exact PDF page in each budget document.',
    Icon: FileSpreadsheet,
    ceb: {
      title: 'Mga proyekto sa badyet sa 2027',
      metric: '83 ka proyekto · NEP ug House Bill 10858',
      description:
        'Itandi ang mga proyekto sa Siquijor sa DPWH, mga pasilidad sa panglawas ug mga dalan gikan sa uma paingon sa merkado. Ablihi ang pahina sa matag dokumento.',
    },
  },
  {
    title: 'DPWH Office & Lone District',
    href: `${BUDGET_PORTAL_URL}/#offices`,
    metric: 'Siquijor District Engineering Office',
    description:
      'Inspect the 66 FY 2027 lines listed under the Siquijor District Engineering Office serving Siquijor’s Lone Legislative District, grouped by comparison status.',
    Icon: Building2,
    ceb: {
      title: 'Opisina sa DPWH ug distrito sa Siquijor',
      metric: 'Siquijor District Engineering Office',
      description:
        'Susiha ang 66 ka linya sa badyet sa 2027 ilalom sa Siquijor District Engineering Office, nga nagserbisyo sa bugtong distrito sa probinsya.',
    },
  },
  {
    title: 'Enacted Budgets (2020–2026)',
    href: `${BUDGET_PORTAL_URL}/gaa`,
    metric: '486 programs & projects · GAA 2020–2026',
    description:
      'Browse seven years of enacted General Appropriations Act allocations naming Siquijor across national departments alongside yearly DPWH office totals.',
    Icon: History,
    ceb: {
      title: 'Mga giaprobahang badyet (2020–2026)',
      metric: '486 ka programa ug proyekto · GAA 2020–2026',
      description:
        'Susiha ang pito ka tuig nga alokasyon sa mga ahensya alang sa Siquijor sa General Appropriations Act ug ang kinatibuk-ang alokasyon sa DPWH matag tuig.',
    },
  },
];

export default function BudgetPortalSection() {
  const { bisaya, copy } = useLanguage();
  const cards = features.map(item =>
    bisaya ? { ...item, ...item.ceb } : item
  );
  return (
    <Section id="budget-portal">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <Heading level={2}>
            {copy(
              'National Budget Transparency Portal',
              'Nasodnong badyet alang sa Siquijor'
            )}
          </Heading>
          <Text className="text-gray-600 mt-1 max-w-3xl">
            {copy(
              'Track FY 2027 national budget projects for Siquijor and explore enacted 2020–2026 appropriations on',
              'Susiha ang mga proyekto sa nasodnong badyet sa 2027 ug ang giaprobahang pondo sa 2020–2026 sa'
            )}{' '}
            <span className="font-semibold text-gray-800">
              Budget BetterSiquijor
            </span>
            .
          </Text>
        </div>
        <a
          href={BUDGET_PORTAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-medium text-sm px-5 py-2.5 rounded-md transition-colors shrink-0 self-start md:self-auto"
        >
          <span>
            {copy(
              'Open Budget BetterSiquijor',
              'Ablihi ang Budget BetterSiquijor'
            )}
          </span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cards.map(({ title, href, metric, description, Icon }) => (
          <Card
            key={href}
            hoverable
            className="border-t-4 border-primary-500 h-full bg-white"
          >
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${title} · Budget BetterSiquijor`}
              className="h-full text-primary-600 hover:text-primary-700 font-medium transition-colors flex"
            >
              <CardContent className="flex flex-col h-full p-6">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary-100 text-primary-600 p-3 rounded-md shrink-0">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {title}
                    </h3>
                  </div>
                  <ExternalLink
                    className="h-4 w-4 text-gray-400 shrink-0 mt-1"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-700 mb-2">
                  {metric}
                </p>
                <Text className="text-gray-800">{description}</Text>
              </CardContent>
            </a>
          </Card>
        ))}
      </div>

      <p className="text-xs text-gray-600 mt-4">
        {copy(
          'The BetterGov.ph Budget API lists proposed and enacted allocations in the NEP, House Bill 10858 and 2020–2026 GAAs. Actual spending may differ. Compare the NEP and House versions separately.',
          'Gikan sa BetterGov.ph Budget API ang gisugyot ug giaprobahang pondo sa NEP, House Bill 10858 ug mga GAA sa 2020–2026. Posibleng lahi ang aktuwal nga gasto. Itandi ang mga bersiyon sa NEP ug House Bill nga walay pagdugang sa ilang mga kantidad.'
        )}{' '}
        <a
          href={`${BUDGET_PORTAL_URL}/about`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary-600 hover:underline font-medium"
        >
          {copy(
            'About the data & queries',
            'Mahitungod sa datos ug pagpangita'
          )}{' '}
          ↗
        </a>
      </p>
    </Section>
  );
}
