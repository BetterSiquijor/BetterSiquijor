import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CreditCard,
  Download,
  ExternalLink,
  Filter,
  Search,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router';
import historySummary from '../../../data/derived/prosielco-history-summary.json';
import { useLanguage } from '../../hooks/useLanguage';
import { linkStyle } from './Controls';

type HistoryCategory =
  | 'scheduled'
  | 'supply'
  | 'unscheduled'
  | 'emergency'
  | 'billing'
  | 'office'
  | 'milestone';

type HistoryRecord = {
  id: string;
  publishedAt: string;
  date: string;
  month: string;
  category: HistoryCategory;
  towns: string[];
  barangays: string[];
  feeders: string[];
  substations: string[];
  providers: string[];
  title: string;
  excerpt: string;
  url: string;
  hasMedia: boolean;
  isImageOnly: boolean;
};

type Props = {
  selectedTown?: string;
};

const CATEGORY_META: Record<
  HistoryCategory,
  { en: string; ceb: string; badge: string }
> = {
  scheduled: {
    en: 'Scheduled maintenance',
    ceb: 'Gitakdang maintenance',
    badge: 'bg-blue-100 text-blue-900',
  },
  supply: {
    en: 'Supply / load shedding',
    ceb: 'Suplay / load shedding',
    badge: 'bg-red-100 text-red-900',
  },
  unscheduled: {
    en: 'Unscheduled / trip',
    ceb: 'Kalit nga trip / fault',
    badge: 'bg-orange-100 text-orange-900',
  },
  emergency: {
    en: 'Emergency interruption',
    ceb: 'Emerhensiya nga brownout',
    badge: 'bg-rose-100 text-rose-900',
  },
  billing: {
    en: 'Billing, rates & ERC',
    ceb: 'Bayranan, presyo ug ERC',
    badge: 'bg-emerald-100 text-emerald-900',
  },
  office: {
    en: 'Office & collection',
    ceb: 'Opisina ug bayranan',
    badge: 'bg-primary-50 text-primary-800',
  },
  milestone: {
    en: 'Grid & coop milestone',
    ceb: 'Kalamboan sa grid',
    badge: 'bg-purple-100 text-purple-900',
  },
};

const PAGE_SIZE = 20;

export default function PowerHistorySection({ selectedTown = '' }: Props) {
  const { copy } = useLanguage();
  const [records, setRecords] = useState<HistoryRecord[] | null>(null);
  const [loadError, setLoadError] = useState(false);

  const [chartYear, setChartYear] = useState<string>('all');
  const [activeMonth, setActiveMonth] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [townFilter, setTownFilter] = useState<string>(selectedTown);
  const [feederFilter, setFeederFilter] = useState<string>('');
  const [query, setQuery] = useState<string>('');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  // Sync the town without resetting the user's other archive filters.
  const [previousTown, setPreviousTown] = useState(selectedTown);
  if (previousTown !== selectedTown) {
    setPreviousTown(selectedTown);
    setTownFilter(selectedTown);
    setVisibleCount(PAGE_SIZE);
  }

  useEffect(() => {
    let active = true;
    fetch('/data/prosielco-history.json')
      .then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then((doc: { records?: HistoryRecord[] }) => {
        if (active) setRecords(doc.records || []);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const year2025 = historySummary.byYear.find(y => y.year === '2025');
  const year2026 = historySummary.byYear.find(y => y.year === '2026');
  const supplyDropPct =
    year2025 && year2026 && year2025.supply > 0
      ? Math.round(
          ((year2025.supply - year2026.supply) / year2025.supply) * 1000
        ) / 10
      : null;

  const chartMonths = useMemo(() => {
    if (chartYear === 'all') return historySummary.byMonth;
    return historySummary.byMonth.filter(m =>
      m.month.startsWith(chartYear + '-')
    );
  }, [chartYear]);

  const maxOutages = Math.max(1, ...chartMonths.map(m => m.outages));
  const selectedMonthStats = activeMonth
    ? historySummary.byMonth.find(m => m.month === activeMonth) || null
    : null;

  const filteredRecords = useMemo(() => {
    if (!records) return [];
    const q = query.trim().toLowerCase();
    return records.filter(r => {
      if (chartYear !== 'all' && !r.date.startsWith(chartYear + '-')) {
        return false;
      }
      if (activeMonth && r.month !== activeMonth) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) {
        return false;
      }
      if (townFilter && !r.towns.includes(townFilter)) return false;
      if (feederFilter && !r.feeders.includes(feederFilter)) return false;
      if (q) {
        const hay = [
          r.date,
          r.title,
          r.excerpt,
          ...r.towns,
          ...r.barangays,
          ...r.feeders,
          ...r.substations,
          ...r.providers,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    records,
    chartYear,
    activeMonth,
    categoryFilter,
    townFilter,
    feederFilter,
    query,
  ]);

  const hasActiveFilters = Boolean(
    chartYear !== 'all' ||
    activeMonth ||
    categoryFilter !== 'all' ||
    townFilter ||
    feederFilter ||
    query.trim()
  );

  function resetArchiveFilters() {
    setChartYear('all');
    setActiveMonth('');
    setCategoryFilter('all');
    setTownFilter('');
    setFeederFilter('');
    setQuery('');
    setVisibleCount(PAGE_SIZE);
  }

  const maxTownOutages = Math.max(
    1,
    ...historySummary.byTown.map(t => t.outages)
  );

  // SVG stacked bar chart dimensions
  const svgW = 740;
  const svgH = 220;
  const padL = 34;
  const padR = 14;
  const padT = 18;
  const padB = 42;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const barStep = plotW / Math.max(1, chartMonths.length);
  const barW = Math.max(6, Math.min(28, barStep * 0.72));

  return (
    <div className="border-t border-gray-200 pt-7 mt-8 space-y-6">
      {/* Consumer Billing, GCash Windows & Subsidy Reference */}
      <section
        id="billing-guide"
        aria-labelledby="billing-guide-heading"
        className="rounded-lg border border-gray-200 bg-surface p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
          <div>
            <h2
              id="billing-guide-heading"
              className="text-lg font-bold text-gray-900 flex items-center gap-2"
            >
              <CreditCard
                className="w-5 h-5 text-primary-600"
                aria-hidden="true"
              />
              {copy(
                'PROSIELCO GCash windows, Lifeline zero billing & subsidies',
                'Iskedyul sa GCash, Lifeline zero billing ug mga subsidy sa PROSIELCO'
              )}
            </h2>
            <p className="text-xs text-gray-600 mt-0.5">
              {copy(
                'Compiled from official PROSIELCO Facebook consumer advisories (Oct 2025 – Nov 2026). Confirm account-specific due dates with PROSIELCO.',
                'Gikan sa opisyal nga mga pahibalo sa PROSIELCO sa Facebook (Okt 2025 – Nob 2026). Kumpirmaha sa PROSIELCO ang petsa sa imong account.'
              )}
            </p>
          </div>
          <Link
            className={`text-xs ${linkStyle}`}
            to="/services/citizen-services/utilities"
          >
            {copy('Full utility guide', 'Kompletong giya sa utility')} →
          </Link>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="border border-gray-200 rounded-md overflow-hidden">
            <div className="bg-primary-50 px-3.5 py-2 border-b border-gray-200">
              <h3 className="text-sm font-semibold text-gray-900">
                {copy(
                  'Monthly GCash payment schedule (Mar & May 2026 advisories)',
                  'Binulan nga iskedyul sa pagbayad sa GCash (Mar ug Mayo 2026)'
                )}
              </h3>
              <p className="text-xs text-gray-600 mt-0.5">
                {copy(
                  'Wait 5 days after meter reading; bank transfer accepted anytime.',
                  'Hulat og 5 ka adlaw human sa meter reading; ang bank transfer pwede bisan kanus-a.'
                )}
              </p>
            </div>
            <table className="w-full text-sm text-left tabular-nums">
              <tbody>
                {historySummary.gcashWindows.map(row => (
                  <tr
                    key={row.municipality}
                    className="border-t first:border-0 border-gray-100"
                  >
                    <td className="px-3.5 py-2 font-medium text-gray-900">
                      {row.municipality}
                    </td>
                    <td className="px-3.5 py-2 text-right text-gray-700">
                      {copy(
                        `${row.windowEn} of the month`,
                        `${row.windowCeb} sa bulan`
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 text-sm text-gray-800">
            <div className="rounded-md border border-emerald-200 bg-emerald-50/60 p-3.5">
              <h3 className="font-semibold text-emerald-950">
                {copy(
                  'Expanded Lifeline Rate — 0–50 kWh = 100% discount',
                  'Expanded Lifeline Rate — 0–50 kWh = 100% diskwento (libre)'
                )}
              </h3>
              <p className="text-xs text-emerald-900 mt-1">
                {copy(
                  'Under RA 11552 & ERC Res. No. 02, s. 2026 (Mar & Aug 2026 advisories), DSWD-matched 4Ps households and validated marginalized homes using 0–50 kWh/month qualify for zero billing on applicable lifeline charges (one grant per household; meter in beneficiary’s name). Non-lifeline consumers pay ₱0.01/kWh.',
                  'Ubos sa RA 11552 ug ERC Res. No. 02, s. 2026, ang mga 4Ps ug validated nga kabus nga panimalay nga mokonsumo og 0–50 kWh/bulan kwalipikado sa 100% discount (zero billing sa applicable lifeline charges). ₱0.01/kWh ang lifeline subsidy charge sa uban.'
                )}
              </p>
            </div>

            <div className="rounded-md border border-gray-200 bg-gray-50 p-3.5">
              <h3 className="font-semibold text-gray-900">
                {copy(
                  'Senior Citizen 5% discount (RA 9994)',
                  '5% diskwento sa Senior Citizen (RA 9994)'
                )}
              </h3>
              <p className="text-xs text-gray-700 mt-1">
                {copy(
                  'Applies to residential personal-dwelling accounts registered in the senior citizen’s name consuming 100 kWh or less/month (excluding VAT & taxes). Apply at PROSIELCO Nonoc, Larena with OSCA ID and latest bill.',
                  'Para sa residential personal nga panimalay nga nakapangalan sa senior citizen ug dili molapas sa 100 kWh/bulan (walay labot ang VAT). Pag-apply sa PROSIELCO Nonoc dala ang OSCA ID ug bag-ong bill.'
                )}
              </p>
            </div>

            <div className="rounded-md border border-primary-200 bg-primary-50/40 p-3.5">
              <h3 className="font-semibold text-gray-900">
                {copy(
                  'Why Siquijor generation is subsidized (SAGR vs. TCGR & UC-ME)',
                  'Nganong may subsidy ang henerasyon sa Siquijor (SAGR vs. TCGR ug UC-ME)'
                )}
              </h3>
              <p className="text-xs text-gray-700 mt-1">
                {copy(
                  'As of June 2026, Siquijor’s True Cost Generation Rate (TCGR) was ₱42.22/kWh. EPIRA UC-ME subsidies keep Residential SAGR at ₱8.2582/kWh, while Commercial/Industrial moved to Year 2 SAGR of ₱9.6980/kWh starting Nov 2026 billing (NPC Advisory 2026-09). UC-ME is ₱0.3397/kWh effective Oct 2026 (remitted directly to PSALM).',
                  'Niadtong Hunyo 2026, ₱42.22/kWh ang True Cost Generation Rate (TCGR) sa Siquijor. Tungod sa UC-ME subsidy, nagpabilin sa ₱8.2582/kWh ang Residential SAGR samtang nahimong ₱9.6980/kWh ang Commercial/Industrial Year 2 SAGR sugod Nob 2026 (NPC Advisory 2026-09). Ang UC-ME kay ₱0.3397/kWh sugod Okt 2026 (diretso sa PSALM).'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Year Power Outage & Reliability History */}
      <section id="power-history" aria-labelledby="power-history-heading">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <h2
              id="power-history-heading"
              className="text-xl font-bold text-gray-900 flex items-center gap-2"
            >
              <BarChart3
                className="w-5 h-5 text-primary-600"
                aria-hidden="true"
              />
              {copy(
                '3-year PROSIELCO power history & outage archive (Dec 2023 – Dec 2026)',
                '3-ka-tuig nga kasaysayan ug archive sa kuryente sa PROSIELCO (Dis 2023 – Dis 2026)'
              )}
            </h2>
            <p className="text-xs text-gray-600 mt-1">
              {copy(
                `${historySummary.metadata.includedRecords} operational advisories structured from ${historySummary.metadata.scrapedTotalPosts} official PROSIELCO Facebook posts (${historySummary.metadata.dateRange.start} to ${historySummary.metadata.dateRange.end}).`,
                `${historySummary.metadata.includedRecords} ka opisyal nga pahibalo sa kuryente gikan sa ${historySummary.metadata.scrapedTotalPosts} ka Facebook post sa PROSIELCO (${historySummary.metadata.dateRange.start} hangtod ${historySummary.metadata.dateRange.end}).`
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <a
              className={`inline-flex items-center gap-1 ${linkStyle}`}
              href="/data/prosielco-history.csv"
              download
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              CSV ({historySummary.metadata.includedRecords})
            </a>
            <a
              className={`inline-flex items-center gap-1 ${linkStyle}`}
              href="/data/prosielco-history.json"
              download
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              JSON
            </a>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-5 tabular-nums">
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold text-gray-600 uppercase">
              {copy('Operational advisories', 'Mga pahibalo nga nalista')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1">
              {historySummary.totals.total}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {copy(
                `${historySummary.totals.outages} interruption/supply · ${historySummary.totals.billing + historySummary.totals.office + historySummary.totals.milestone} billing/policy`,
                `${historySummary.totals.outages} brownout/suplay · ${historySummary.totals.billing + historySummary.totals.office + historySummary.totals.milestone} bayranan/polisiya`
              )}
            </p>
          </div>
          <div className="rounded-lg border border-red-200 bg-red-50/50 p-4">
            <p className="text-xs font-semibold text-red-900 uppercase">
              {copy(
                '2025 supply / load shedding',
                '2025 suplay / load shedding'
              )}
            </p>
            <p className="text-2xl font-bold text-red-800 mt-1">
              {year2025?.supply ?? 0}
            </p>
            <p className="text-xs text-red-900/80 mt-1">
              {copy(
                'Peak SIPCOR power crisis (Apr–Aug 2025)',
                'Kinapungkayan sa krisis sa SIPCOR (Abr–Ago 2025)'
              )}
            </p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
            <p className="text-xs font-semibold text-emerald-900 uppercase">
              {copy(
                '2026 supply / load shedding',
                '2026 suplay / load shedding'
              )}
            </p>
            <p className="text-2xl font-bold text-emerald-800 mt-1">
              {year2026?.supply ?? 0}
            </p>
            <p className="text-xs text-emerald-900/80 mt-1">
              {copy(
                `${supplyDropPct !== null ? `−${supplyDropPct}% vs 2025` : 'Down sharply'} · 9 in Feb fuel delay`,
                `${supplyDropPct !== null ? `−${supplyDropPct}% vs 2025` : 'Miubos pag-ayo'} · 9 sa Peb fuel delay`
              )}
            </p>
          </div>
          <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-4">
            <p className="text-xs font-semibold text-blue-900 uppercase">
              {copy('2026 planned maintenance', '2026 gitakdang maintenance')}
            </p>
            <p className="text-2xl font-bold text-blue-900 mt-1">
              {year2026?.scheduled ?? 0}
            </p>
            <p className="text-xs text-blue-900/80 mt-1">
              {copy(
                `Up from ${year2025?.scheduled ?? 0} in 2025 (line clearing & upgrades)`,
                `Misaka gikan ${year2025?.scheduled ?? 0} sa 2025 (line clearing ug upgrade)`
              )}
            </p>
          </div>
        </div>

        {/* Stacked Monthly Frequency Chart */}
        <div className="rounded-lg border border-gray-200 bg-surface p-5 mb-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h3 className="text-base font-bold text-gray-900">
                {copy(
                  'Monthly power interruption & supply advisories',
                  'Binulan nga gidaghanon sa mga pahibalo sa brownout ug suplay'
                )}
              </h3>
              <p className="text-xs text-gray-600 mt-0.5">
                {selectedMonthStats
                  ? copy(
                      `${selectedMonthStats.month}: ${selectedMonthStats.outages} outage advisories (${selectedMonthStats.supply} supply/load shedding · ${selectedMonthStats.unscheduled + selectedMonthStats.emergency} emergency/unscheduled · ${selectedMonthStats.scheduled} scheduled). Click bar again to clear.`,
                      `${selectedMonthStats.month}: ${selectedMonthStats.outages} ka pahibalo sa brownout (${selectedMonthStats.supply} suplay/load shedding · ${selectedMonthStats.unscheduled + selectedMonthStats.emergency} emerhensiya/kalit · ${selectedMonthStats.scheduled} gitakda). I-klik pag-usab aron matangtang.`
                    )
                  : copy(
                      'Click any month bar to filter the full 855-record PROSIELCO archive below.',
                      'I-klik ang bisan unsang bulan aron masala ang 855 ka rekord sa ubos.'
                    )}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {(['all', '2026', '2025', '2024'] as const).map(yr => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => {
                    setChartYear(yr);
                    if (
                      yr !== 'all' &&
                      activeMonth &&
                      !activeMonth.startsWith(yr + '-')
                    ) {
                      setActiveMonth('');
                    }
                    setVisibleCount(PAGE_SIZE);
                  }}
                  aria-pressed={chartYear === yr}
                  className={`rounded-full px-2.5 py-1 font-medium border ${
                    chartYear === yr
                      ? 'bg-primary-700 text-white border-primary-700'
                      : 'bg-gray-50 text-gray-800 border-gray-200 hover:bg-primary-50'
                  }`}
                >
                  {yr === 'all'
                    ? copy('All (2023–2026)', 'Tanan (2023–2026)')
                    : yr}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-gray-700 mb-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-red-600 inline-block" />
              {copy(
                'Supply shortage / load shedding',
                'Kakulang sa suplay / load shedding'
              )}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-orange-500 inline-block" />
              {copy(
                'Emergency & unscheduled trips',
                'Emerhensiya ug kalit nga trip'
              )}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-primary-600 inline-block" />
              {copy('Scheduled maintenance', 'Gitakdang maintenance')}
            </span>
          </div>

          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[580px] h-52"
              role="img"
              aria-label={copy(
                'Monthly PROSIELCO power interruption and supply advisories from December 2023 to December 2026',
                'Binulan nga mga pahibalo sa brownout sa PROSIELCO gikan Disyembre 2023 hangtod Disyembre 2026'
              )}
            >
              {[0, 0.5, 1].map(frac => {
                const y = padT + plotH * (1 - frac);
                const val = Math.round(maxOutages * frac);
                return (
                  <g key={frac}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={svgW - padR}
                      y2={y}
                      stroke={frac === 0 ? '#cbd5e1' : '#e2e8f0'}
                      strokeDasharray={frac === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 6}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="9.5"
                      fill="var(--color-gray-700)"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {chartMonths.map((m, idx) => {
                const cx = padL + idx * barStep + barStep / 2;
                const x = cx - barW / 2;
                const hSupply = (m.supply / maxOutages) * plotH;
                const hUnsched =
                  ((m.unscheduled + m.emergency) / maxOutages) * plotH;
                const hSched = (m.scheduled / maxOutages) * plotH;
                const ySupply = padT + plotH - hSupply;
                const yUnsched = ySupply - hUnsched;
                const ySched = yUnsched - hSched;
                const isSelected = activeMonth === m.month;
                const showYear = m.month.endsWith('-01') || idx === 0;
                const showMonth =
                  chartMonths.length <= 14 ||
                  idx % 2 === 0 ||
                  m.month === '2025-07' ||
                  m.month === '2025-09';

                return (
                  <g
                    key={m.month}
                    className="cursor-pointer"
                    onClick={() => {
                      setActiveMonth(prev => (prev === m.month ? '' : m.month));
                      setVisibleCount(PAGE_SIZE);
                    }}
                  >
                    <title>
                      {`${m.month}: ${m.outages} outage posts (Supply: ${m.supply}, Emergency/Trip: ${m.unscheduled + m.emergency}, Scheduled: ${m.scheduled})`}
                    </title>
                    <rect
                      x={x - 1}
                      y={padT}
                      width={barW + 2}
                      height={plotH}
                      fill={
                        isSelected ? 'var(--color-primary-50)' : 'transparent'
                      }
                      rx="2"
                    />
                    {hSupply > 0 && (
                      <rect
                        x={x}
                        y={ySupply}
                        width={barW}
                        height={hSupply}
                        fill="#dc2626"
                      />
                    )}
                    {hUnsched > 0 && (
                      <rect
                        x={x}
                        y={yUnsched}
                        width={barW}
                        height={hUnsched}
                        fill="#f97316"
                      />
                    )}
                    {hSched > 0 && (
                      <rect
                        x={x}
                        y={ySched}
                        width={barW}
                        height={hSched}
                        fill="#0066eb"
                      />
                    )}
                    {isSelected && (
                      <rect
                        x={x - 1}
                        y={ySched - 1}
                        width={barW + 2}
                        height={hSupply + hUnsched + hSched + 2}
                        fill="none"
                        stroke="#0f172a"
                        strokeWidth="1.5"
                        rx="1.5"
                      />
                    )}
                    {showMonth && (
                      <text
                        x={cx}
                        y={padT + plotH + 13}
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight={isSelected ? '700' : '400'}
                        fill={
                          isSelected ? 'var(--ink)' : 'var(--color-gray-700)'
                        }
                      >
                        {m.month.slice(5)}
                      </text>
                    )}
                    {showYear && (
                      <text
                        x={cx}
                        y={svgH - 8}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="700"
                        fill="var(--color-gray-800)"
                      >
                        {m.month.slice(0, 4)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Timeline Milestones */}
          <div className="mt-4 pt-3 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-700 mb-2">
              {copy(
                'Key grid milestones (click to inspect month in archive):',
                'Mga mahinungdanong panghitabo sa grid (i-klik aron matan-aw ang bulan):'
              )}
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {historySummary.milestones.map(ms => {
                const isActive = activeMonth === ms.month;
                return (
                  <button
                    key={ms.month}
                    type="button"
                    onClick={() => {
                      setChartYear('all');
                      setActiveMonth(prev =>
                        prev === ms.month ? '' : ms.month
                      );
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`text-left rounded-md border p-2.5 text-xs transition-colors ${
                      isActive
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-200 bg-gray-50/70 hover:bg-primary-50/50'
                    }`}
                  >
                    <span className="font-bold text-primary-900 tabular-nums">
                      {ms.month}
                    </span>
                    <p className="text-gray-700 mt-0.5 leading-snug">
                      {copy(ms.en, ms.ceb)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Municipality & Feeder Breakdown */}
        <div className="grid gap-5 lg:grid-cols-2 mb-5">
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <h3 className="text-sm font-bold text-gray-900 mb-1">
              {copy(
                'Outage advisories mentioning each municipality',
                'Mga pahibalo sa brownout nga naghisgot sa matag lungsod'
              )}
            </h3>
            <p className="text-xs text-gray-600 mb-3">
              {copy(
                'Multi-town feeder outages are counted under each affected town. Click a town to filter the archive.',
                'Ang mga feeder outage nga daghang lungsod gikwenta sa matag apektadong lungsod. I-klik aron masala.'
              )}
            </p>
            <div className="space-y-2 tabular-nums">
              {historySummary.byTown.map(row => {
                const pct = Math.round((row.outages / maxTownOutages) * 100);
                const selected = townFilter === row.town;
                return (
                  <button
                    key={row.town}
                    type="button"
                    onClick={() => {
                      setTownFilter(prev =>
                        prev === row.town ? '' : row.town
                      );
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`w-full text-left rounded p-1.5 transition-colors ${
                      selected
                        ? 'bg-primary-50 ring-1 ring-primary-500'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-gray-900">
                        {row.town}
                      </span>
                      <span className="text-gray-700">
                        <strong>{row.outages}</strong>{' '}
                        {copy(
                          `(supply ${row.supply} · sched ${row.scheduled})`,
                          `(suplay ${row.supply} · gitakda ${row.scheduled})`
                        )}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full bg-primary-600 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-surface p-4 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900 mb-1 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-primary-600" aria-hidden="true" />
                {copy(
                  'Feeders, substations & generation providers mentioned',
                  'Mga feeder, substation ug power provider nga nahisgutan'
                )}
              </h3>
              <p className="text-xs text-gray-600 mb-2.5">
                {copy(
                  'Click any feeder to filter the historical archive below.',
                  'I-klik ang bisan unsang feeder aron masala ang archive sa ubos.'
                )}
              </p>
              <div className="flex flex-wrap gap-1.5 tabular-nums">
                {historySummary.byFeeder.map(f => {
                  const active = feederFilter === f.feeder;
                  return (
                    <button
                      key={f.feeder}
                      type="button"
                      onClick={() => {
                        setFeederFilter(prev =>
                          prev === f.feeder ? '' : f.feeder
                        );
                        setVisibleCount(PAGE_SIZE);
                      }}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium border ${
                        active
                          ? 'bg-primary-700 text-white border-primary-700'
                          : 'bg-gray-50 text-gray-800 border-gray-200 hover:bg-primary-50'
                      }`}
                    >
                      {f.feeder} · {f.count}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100 text-xs tabular-nums">
              <div>
                <p className="font-semibold text-gray-700 mb-1.5">
                  {copy('Substations cited', 'Mga substation')}
                </p>
                <ul className="space-y-1 text-gray-700">
                  {historySummary.bySubstation.map(s => (
                    <li
                      key={s.substation}
                      className="flex items-center justify-between"
                    >
                      <span>{s.substation}</span>
                      <strong>{s.count}</strong>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-semibold text-gray-700 mb-1.5">
                  {copy('Power providers cited', 'Mga power provider')}
                </p>
                <ul className="space-y-1 text-gray-700">
                  {historySummary.byProvider.map(p => (
                    <li
                      key={p.provider}
                      className="flex items-center justify-between"
                    >
                      <span>{p.provider}</span>
                      <strong>{p.count}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Searchable & Filterable Archive */}
        <div className="rounded-lg border border-gray-200 bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Filter className="w-4 h-4 text-primary-600" aria-hidden="true" />
              {copy(
                'Searchable PROSIELCO advisory archive (2023–2026)',
                'Masusi nga archive sa mga pahibalo sa PROSIELCO (2023–2026)'
              )}
            </h3>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetArchiveFilters}
                className="text-xs font-medium text-primary-700 underline hover:text-primary-900"
              >
                {copy('Clear archive filters', 'Limpyohi ang mga filter')}
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-4">
            <label className="text-xs font-medium text-gray-700 block">
              <span>
                {copy(
                  'Search barangay, cause or keyword',
                  'Pangita og barangay, hinungdan o pulong'
                )}
              </span>
              <div className="relative mt-1">
                <Search
                  className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={e => {
                    setQuery(e.target.value);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  placeholder={copy(
                    'e.g. Paliton, fuel, SAGR, Feeder 2',
                    'pananglitan: Paliton, fuel, SAGR, Feeder 2'
                  )}
                  className="w-full rounded border border-gray-300 bg-surface pl-8 pr-2.5 py-1.5 text-sm text-gray-900"
                />
              </div>
            </label>

            <label className="text-xs font-medium text-gray-700 block">
              <span>{copy('Category', 'Kategoriya')}</span>
              <select
                value={categoryFilter}
                onChange={e => {
                  setCategoryFilter(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="mt-1 w-full rounded border border-gray-300 bg-surface px-2.5 py-1.5 text-sm text-gray-900"
              >
                <option value="all">
                  {copy('All categories', 'Tanang kategoriya')}
                </option>
                {(Object.keys(CATEGORY_META) as HistoryCategory[]).map(cat => (
                  <option key={cat} value={cat}>
                    {copy(CATEGORY_META[cat].en, CATEGORY_META[cat].ceb)}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-medium text-gray-700 block">
              <span>{copy('Municipality', 'Lungsod')}</span>
              <select
                value={townFilter}
                onChange={e => {
                  setTownFilter(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="mt-1 w-full rounded border border-gray-300 bg-surface px-2.5 py-1.5 text-sm text-gray-900"
              >
                <option value="">{copy('All towns', 'Tanang lungsod')}</option>
                {historySummary.byTown.map(t => (
                  <option key={t.town} value={t.town}>
                    {t.town}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-medium text-gray-700 block">
              <span>{copy('Month', 'Bulan')}</span>
              <select
                value={activeMonth}
                onChange={e => {
                  setActiveMonth(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="mt-1 w-full rounded border border-gray-300 bg-surface px-2.5 py-1.5 text-sm text-gray-900 tabular-nums"
              >
                <option value="">
                  {copy('All 37 months', 'Tanang 37 ka bulan')}
                </option>
                {[...historySummary.byMonth].reverse().map(m => (
                  <option key={m.month} value={m.month}>
                    {m.month} ({m.total})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {loadError ? (
            <p className="text-sm text-red-700">
              {copy(
                'Could not load the full archive JSON. You can still download the dataset directly above.',
                'Wala ma-load ang kompletong archive JSON. Mahimo gihapon nimo ma-download ang dataset sa taas.'
              )}
            </p>
          ) : records === null ? (
            <p className="text-sm text-gray-600">
              {copy(
                'Loading 855 PROSIELCO historical records…',
                'Gikarga ang 855 ka rekord sa PROSIELCO…'
              )}
            </p>
          ) : (
            <>
              <p className="text-xs text-gray-600 mb-3 tabular-nums">
                {copy(
                  `Showing ${Math.min(visibleCount, filteredRecords.length)} of ${filteredRecords.length} matching records (from ${records.length} archived PROSIELCO advisories).`,
                  `Gipakita ang ${Math.min(visibleCount, filteredRecords.length)} sa ${filteredRecords.length} ka rekord nga mitukma (gikan sa ${records.length} ka pahibalo sa PROSIELCO).`
                )}
              </p>

              {filteredRecords.length === 0 ? (
                <p className="text-sm text-gray-700 py-4">
                  {copy(
                    'No archived advisories match these filters.',
                    'Walay pahibalo nga mitukma sa imong mga filter.'
                  )}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {filteredRecords.slice(0, visibleCount).map(item => {
                    const meta = CATEGORY_META[item.category];
                    return (
                      <article
                        key={item.id}
                        className="rounded-md border border-gray-200 p-3.5 bg-gray-50/40"
                      >
                        <div className="flex flex-wrap items-center gap-1.5 text-xs mb-1.5">
                          <span
                            className={`rounded px-2 py-0.5 font-semibold ${meta.badge}`}
                          >
                            {copy(meta.en, meta.ceb)}
                          </span>
                          <time
                            dateTime={item.publishedAt}
                            className="font-semibold text-gray-700 tabular-nums"
                          >
                            {item.date}
                          </time>
                          {item.feeders.map(f => (
                            <span
                              key={f}
                              className="rounded bg-gray-100 text-gray-700 px-1.5 py-0.5"
                            >
                              {f}
                            </span>
                          ))}
                          {item.providers.map(p => (
                            <span
                              key={p}
                              className="rounded bg-slate-100 text-slate-700 px-1.5 py-0.5"
                            >
                              {p}
                            </span>
                          ))}
                        </div>

                        <h4 className="text-sm font-semibold text-gray-900">
                          {item.title}
                        </h4>

                        {(item.towns.length > 0 ||
                          item.barangays.length > 0) && (
                          <p className="text-xs text-gray-700 mt-0.5">
                            {item.towns.join(', ')}
                            {item.barangays.length > 0
                              ? ` · ${item.barangays.slice(0, 8).join(', ')}${item.barangays.length > 8 ? ` (+${item.barangays.length - 8})` : ''}`
                              : ''}
                          </p>
                        )}

                        <p className="text-xs text-gray-700 mt-1 leading-relaxed">
                          {item.isImageOnly
                            ? copy(
                                `${item.excerpt} — Poster-only Facebook announcement; inspect the original post graphic for exact timetable and barangays.`,
                                `${item.excerpt} — Poster lang ang gi-post sa Facebook; ablihi ang orihinal nga post para sa kompletong oras ug mga barangay.`
                              )
                            : item.excerpt}
                        </p>

                        <div className="mt-2">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1 text-xs ${linkStyle}`}
                          >
                            {copy(
                              'View original PROSIELCO Facebook post',
                              'Tan-awa ang orihinal nga Facebook post sa PROSIELCO'
                            )}
                            <ExternalLink
                              className="w-3 h-3"
                              aria-hidden="true"
                            />
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {visibleCount < filteredRecords.length && (
                <div className="mt-4 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount(v => v + PAGE_SIZE)}
                    className="rounded-md border border-primary-300 bg-primary-50 px-4 py-2 text-sm font-semibold text-primary-800 hover:bg-primary-100"
                  >
                    {copy(
                      `Show ${Math.min(PAGE_SIZE, filteredRecords.length - visibleCount)} more (${filteredRecords.length - visibleCount} remaining)`,
                      `Ipakita ang sunod nga ${Math.min(PAGE_SIZE, filteredRecords.length - visibleCount)} (${filteredRecords.length - visibleCount} nahibilin)`
                    )}
                  </button>
                </div>
              )}
            </>
          )}

          <p className="text-xs text-gray-600 mt-4 pt-3 border-t border-gray-100">
            {copy(
              `Methodology note: Counts reflect official PROSIELCO Facebook advisories published between ${historySummary.metadata.dateRange.start} and ${historySummary.metadata.dateRange.end} (${historySummary.metadata.includedRecords} operational posts from ${historySummary.metadata.scrapedTotalPosts} scraped; ${historySummary.metadata.excludedEmptyOrLinks} blank/link shares, ${historySummary.metadata.excludedNonOperational} non-operational posts, and ${historySummary.metadata.deduplicatedSameDayReposts} same-day reposts excluded; ${historySummary.totals.imageOnly} poster-only captions flagged). Advisory counts are not metered SAIDI/SAIFI outage-hour telemetry.`,
              `Pahinumdom sa pamaagi: Ang ihap gibase sa opisyal nga mga Facebook post sa PROSIELCO gikan ${historySummary.metadata.dateRange.start} hangtod ${historySummary.metadata.dateRange.end} (${historySummary.metadata.includedRecords} ka opisyal nga pahibalo gikan sa ${historySummary.metadata.scrapedTotalPosts} ka post; ${historySummary.totals.imageOnly} ka poster-only nga post gimarkahan). Dili kini opisyal nga SAIDI/SAIFI outage-hour telemetry.`
            )}
          </p>
        </div>
      </section>
    </div>
  );
}
