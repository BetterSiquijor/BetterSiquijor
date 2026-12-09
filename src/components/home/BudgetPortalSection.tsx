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

const BUDGET_PORTAL_URL = 'https://budget-bettersiquijor.vercel.app';

interface BudgetFeature {
  title: string;
  href: string;
  metric: string;
  description: string;
  Icon: LucideIcon;
}

const features: BudgetFeature[] = [
  {
    title: 'FY 2027 Budget Projects',
    href: `${BUDGET_PORTAL_URL}/`,
    metric: '83 project lines · NEP vs. House Bill 10858',
    description:
      'Compare Siquijor’s FY 2027 projects across DPWH, health facilities, and farm-to-market roads with direct links to the exact PDF page in each budget document.',
    Icon: FileSpreadsheet,
  },
  {
    title: 'DPWH Office & Lone District',
    href: `${BUDGET_PORTAL_URL}/#offices`,
    metric: 'Siquijor District Engineering Office',
    description:
      'Inspect the 66 FY 2027 lines listed under the Siquijor District Engineering Office serving Siquijor’s Lone Legislative District, grouped by comparison status.',
    Icon: Building2,
  },
  {
    title: 'Enacted Budgets (2020–2026)',
    href: `${BUDGET_PORTAL_URL}/gaa`,
    metric: '486 programs & projects · GAA 2020–2026',
    description:
      'Browse seven years of enacted General Appropriations Act allocations naming Siquijor across national departments alongside yearly DPWH office totals.',
    Icon: History,
  },
];

export default function BudgetPortalSection() {
  return (
    <Section id="budget-portal">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <Heading level={2}>National Budget Transparency Portal</Heading>
          <Text className="text-gray-600 mt-1 max-w-3xl">
            Track every FY 2027 national budget project for Siquijor and explore
            enacted 2020–2026 appropriations on{' '}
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
          <span>Open Budget BetterSiquijor</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {features.map(({ title, href, metric, description, Icon }) => (
          <Card
            key={href}
            hoverable
            className="border-t-4 border-primary-500 h-full bg-white"
          >
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${title} on Budget BetterSiquijor`}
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
        Powered by the public BetterGov.ph Budget API. Amounts are
        appropriations as published in the NEP, House Bill 10858, and FY
        2020–2026 GAAs (not money spent); NEP and House bill versions are
        compared side by side, never added.{' '}
        <a
          href={`${BUDGET_PORTAL_URL}/about`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary-600 hover:underline font-medium"
        >
          About the data &amp; queries ↗
        </a>
      </p>
    </Section>
  );
}
