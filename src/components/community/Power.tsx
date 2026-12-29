import { useState } from 'react';
import { Calculator, MapPin, TrendingUp } from 'lucide-react';
import { useClock } from '../../hooks/useClock';
import { formatScheduleTime } from '../../lib/formatTime';
import { useFilters } from '../../hooks/useFilters';
import { useHomeArea } from '../../hooks/useHomeArea';
import { Link } from 'react-router';
import { power } from '../../../data/records/community.json';
import { municipalities } from '../../../data/records/census.json';
import { useLanguage } from '../../hooks/useLanguage';
import {
  Select,
  FilterBar,
  Evidence,
  Phone,
  linkStyle,
  inputStyle,
} from './Controls';
import Report from '../Report';
import PowerHistorySection from './PowerHistorySection';

type Notice = {
  id: string;
  kind?: string;
  feeder?: string;
  date: string;
  towns: string[];
  barangays: string[];
  start: string | null;
  end: string | null;
  en: string;
  ceb: string;
  sourceIds: string[];
};

type GenerationRow = {
  source: string;
  shareLabel: string;
  kwhPurchased: number;
  basicCostPhp: string;
  totalCostPhp: string;
  averageCostPerKwh: string;
};

type GenerationBreakdown = {
  category: string;
  totalKwh: number;
  totalCostPhp: string;
  totalAverageCostPerKwh?: string | null;
  otherAdjustmentsPhp: string | null;
  rows: GenerationRow[];
  noneSources: string[];
  note?: {
    en: string;
    ceb: string;
  };
};

type PowerMonth = {
  month: string;
  rates: string[];
  poster: string;
  generationSheet: string;
  generationBreakdown?: GenerationBreakdown;
};

const KWH_PRESETS = [
  { kwh: 50, en: '50 kWh (light)', ceb: '50 kWh (gamay)' },
  { kwh: 150, en: '150 kWh (typical home)', ceb: '150 kWh (kasagarang balay)' },
  { kwh: 300, en: '300 kWh (home + AC)', ceb: '300 kWh (balay + AC)' },
  { kwh: 500, en: '500 kWh (small shop)', ceb: '500 kWh (gamayng tindahan)' },
];

const fmtPeso = (value: number) =>
  '₱' +
  value.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function Power() {
  const { copy, label } = useLanguage();
  const { get, set, reset } = useFilters();
  const { homeArea } = useHomeArea();
  const now = useClock();
  const [kwhInput, setKwhInput] = useState('150');
  const [selectedChartMonth, setSelectedChartMonth] = useState<string | null>(
    null
  );

  const town = municipalities.find(m => m.name === get('town'));
  const notices: Notice[] = power.notices;
  const relevant = notices.filter(
    n =>
      (!town || !n.towns.length || n.towns.includes(town.name)) &&
      (!get('barangay') ||
        !n.barangays.length ||
        n.barangays.includes(get('barangay')))
  );
  const pending = (n: Notice) => n.start && n.end && Date.parse(n.end) > now;
  const current = relevant
    .filter(pending)
    .sort((a, b) => (a.start || a.date).localeCompare(b.start || b.date));
  const history = relevant
    .filter(n => !pending(n))
    .sort((a, b) => (b.start || b.date).localeCompare(a.start || a.date));

  const rateClass = Math.max(0, power.classes.indexOf(get('class')));
  const rateClassName = power.classes[rateClass];
  const allRows = [...(power.months as PowerMonth[])].sort((a, b) =>
    b.month.localeCompare(a.month)
  );
  const availableYears = [
    ...new Set(allRows.map(m => m.month.slice(0, 4))),
  ].sort((a, b) => b.localeCompare(a));
  const yearFilter = availableYears.includes(get('year')) ? get('year') : '';
  const rows = yearFilter
    ? allRows.filter(m => m.month.startsWith(yearFilter + '-'))
    : allRows;
  const chronological = [...rows].reverse();

  // Trend chart math
  const points = chronological.map(m => ({
    month: m.month,
    year: m.month.slice(0, 4),
    rate: Number(m.rates[rateClass]),
    raw: m.rates[rateClass],
  }));
  const ratesOnly = points.map(p => p.rate);
  const minRate = Math.min(...ratesOnly);
  const maxRate = Math.max(...ratesOnly);
  const latest = rows[0];
  const prev = rows[1];
  const latestRateNum = Number(latest?.rates[rateClass] || 0);
  const prevRateNum = prev ? Number(prev.rates[rateClass]) : null;
  const activePoint =
    points.find(p => p.month === selectedChartMonth) || points.at(-1)!;
  const activeMonthRow =
    rows.find(m => m.month === activePoint?.month) || latest;

  // Bill estimator math
  const parsedKwh = Number(kwhInput);
  const validKwh =
    Number.isFinite(parsedKwh) && parsedKwh >= 0
      ? Math.min(parsedKwh, 100000)
      : 0;
  const estimatedBill = validKwh * latestRateNum;
  const prevEstimatedBill =
    prevRateNum !== null ? validKwh * prevRateNum : null;
  const billDelta =
    prevEstimatedBill !== null ? estimatedBill - prevEstimatedBill : null;

  // SVG coordinates (grouped by year so unpublished 2025 gap is shown with a dashed connector)
  const svgW = 640;
  const svgH = 212;
  const padX = 36;
  const padTop = 22;
  const padBottom = 40;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padTop - padBottom;
  const span = Math.max(maxRate - minRate, 0.05);
  const coords = points.map((p, idx) => {
    const x =
      points.length > 1
        ? padX + (idx / (points.length - 1)) * plotW
        : padX + plotW / 2;
    const y = padTop + plotH - ((p.rate - minRate) / span) * plotH;
    return { ...p, x, y };
  });
  const yearGroups = [...new Set(coords.map(c => c.year))].map(yr => {
    const seg = coords.filter(c => c.year === yr);
    const poly = seg.map(c => `${c.x},${c.y}`).join(' ');
    const area =
      seg.length > 0
        ? `M ${seg[0].x} ${padTop + plotH} ` +
          seg.map(c => `L ${c.x} ${c.y}`).join(' ') +
          ` L ${seg[seg.length - 1].x} ${padTop + plotH} Z`
        : '';
    const midX = seg.length > 0 ? (seg[0].x + seg[seg.length - 1].x) / 2 : padX;
    return { year: yr, seg, poly, area, midX };
  });

  function notice(n: Notice) {
    const isEmergency = n.kind === 'emergency';
    const isAdvisory = n.kind === 'advisory';
    const isBilling = n.kind === 'billing';
    const isMilestone = n.kind === 'milestone';
    const isSupply = n.kind === 'supply';
    return (
      <article
        className={`rounded-md border bg-surface p-4 ${
          isEmergency || isSupply
            ? 'border-red-300 border-l-4 border-l-red-600'
            : 'border-gray-200'
        }`}
        key={n.id}
      >
        {(n.kind || n.feeder) && (
          <div className="flex flex-wrap gap-2 mb-2 text-xs font-semibold">
            {isEmergency && (
              <span className="rounded bg-red-100 text-red-800 px-2 py-0.5">
                {copy('Emergency interruption', 'Emerhensiya nga brownout')}
              </span>
            )}
            {isSupply && (
              <span className="rounded bg-red-100 text-red-900 px-2 py-0.5">
                {copy('Supply / load shedding', 'Suplay / load shedding')}
              </span>
            )}
            {n.kind === 'scheduled' && (
              <span className="rounded bg-amber-100 text-amber-900 px-2 py-0.5">
                {copy('Scheduled interruption', 'Gitakdang brownout')}
              </span>
            )}
            {isBilling && (
              <span className="rounded bg-emerald-100 text-emerald-900 px-2 py-0.5">
                {copy('Billing, rates & ERC', 'Bayranan, presyo ug ERC')}
              </span>
            )}
            {isMilestone && (
              <span className="rounded bg-purple-100 text-purple-900 px-2 py-0.5">
                {copy('Grid & coop milestone', 'Kalamboan sa grid')}
              </span>
            )}
            {isAdvisory && (
              <span className="rounded bg-primary-50 text-primary-800 px-2 py-0.5">
                {copy(
                  'Office & collection advisory',
                  'Pahibalo sa opisina ug bayranan'
                )}
              </span>
            )}
            {n.feeder && (
              <span className="rounded bg-gray-100 text-gray-800 px-2 py-0.5">
                {n.feeder}
              </span>
            )}
          </div>
        )}
        <h3 className="font-semibold">
          {n.date} ·{' '}
          {n.towns.join(', ') || copy('Province-wide', 'Tibuok probinsya')}
        </h3>
        {n.barangays.length > 0 && (
          <p className="text-sm font-medium text-gray-800 mt-0.5">
            {n.barangays.join(', ')}
          </p>
        )}
        {n.start && n.end && (
          <p className="text-sm text-gray-700 mt-0.5">
            <time dateTime={n.start}>{formatScheduleTime(n.start)}</time> –{' '}
            <time dateTime={n.end}>{formatScheduleTime(n.end)}</time> (
            {copy('Philippine time', 'Oras sa Pilipinas')})
          </p>
        )}
        <p className="mt-1.5 text-sm text-gray-800">{copy(n.en, n.ceb)}</p>
        <Evidence
          ids={n.sourceIds}
          record={'PROSIELCO · ' + n.date + ' · ' + n.id}
        />
      </article>
    );
  }

  return (
    <>
      <h2 className="text-xl font-bold mb-3">
        {copy('Scheduled interruptions', 'Iskedyul sa brownout')}
      </h2>
      {homeArea && town?.name !== homeArea.municipality && (
        <div className="mb-3">
          <button
            type="button"
            onClick={() => set('town', homeArea.municipality, ['barangay'])}
            className="inline-flex items-center gap-1.5 rounded-full border border-primary-300 bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-800 hover:bg-primary-100"
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            {copy(
              `Filter to my town (${homeArea.municipality})`,
              `Ipakita ang akong lungsod (${homeArea.municipality})`
            )}
          </button>
        </div>
      )}
      <FilterBar reset={reset}>
        <Select
          label={copy('Municipality', 'Lungsod')}
          options={municipalities.map(m => m.name)}
          all={copy('All towns', 'Tanang lungsod')}
          value={town?.name || ''}
          onChange={v => set('town', v, ['barangay'])}
        />
        {town && (
          <Select
            label="Barangay"
            all={copy('All barangays', 'Tanang barangay')}
            value={get('barangay')}
            options={town.barangays.map(b => b.name)}
            onChange={v => set('barangay', v)}
          />
        )}
      </FilterBar>
      <div className="space-y-3">{current.map(notice)}</div>
      {!current.length && (
        <p role="status" className="font-medium">
          {copy(
            'No verified current or upcoming schedule is on file for this selection. Outages may still occur.',
            'Walay napamatud-ang iskedyul karon o sa umaabot alang sa napiling lugar. Posible gihapon ang brownout.'
          )}
        </p>
      )}
      <p className="text-gray-700 mt-2">
        {copy(
          'This is a manually updated list. Confirm local conditions with PROSIELCO.',
          'Manwal ang pagbag-o sa listahan. Kumpirmaha sa PROSIELCO ang kahimtang sa inyong lugar.'
        )}
      </p>
      <div className="mt-3 flex flex-wrap gap-4">
        {power.phones.map(phone => (
          <Phone key={phone} phone={phone} />
        ))}
        <Link className={linkStyle} to="/services/citizen-services/utilities">
          {copy('Utility contacts', 'Mga kontak sa tubig ug kuryente')}
        </Link>
        <a className={linkStyle} href="#billing-guide">
          {copy('GCash & Lifeline guide ↓', 'Iskedyul sa GCash ug Lifeline ↓')}
        </a>
        <a className={linkStyle} href="#power-history">
          {copy(
            '3-year outage history ↓',
            '3-ka-tuig nga rekord sa brownout ↓'
          )}
        </a>
      </div>
      <details className="my-5">
        <summary className="cursor-pointer font-medium text-primary-700">
          {copy('Past reports', 'Nangaging mga taho')} ({history.length})
        </summary>
        <div className="grid md:grid-cols-2 gap-3 my-3">
          {history.map(notice)}
        </div>
      </details>

      {/* Power rates + Bill Estimator + Trend Chart */}
      <div className="border-t border-gray-200 pt-6 mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">
            {copy('Power rates per kWh', 'Presyo sa kuryente matag kWh')}
          </h2>
          <p className="text-xs text-gray-600 mt-1">
            {copy(
              'Compare all 23 published PROSIELCO monthly rate posters and generation breakdowns across 2024 (SIPCOR) and 2026 (TPI).',
              'Itandi ang tanang 23 ka binulan nga poster sa presyo ug gasto sa henerasyon sa PROSIELCO sa 2024 (SIPCOR) ug 2026 (TPI).'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Select
            label={copy('Year', 'Tuig')}
            all={copy('All (2024 & 2026)', 'Tanan (2024 ug 2026)')}
            value={yearFilter}
            options={availableYears}
            onChange={v => {
              set('year', v);
              setSelectedChartMonth(null);
            }}
          />
          <Select
            label={copy('Customer class', 'Klase sa konsumidor')}
            value={rateClassName}
            options={power.classes}
            onChange={v => set('class', v)}
          />
        </div>
      </div>

      {/* Interactive Bill Estimator */}
      <section
        aria-labelledby="bill-estimator-heading"
        className="mt-4 rounded-lg border border-primary-200 bg-primary-50/60 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3
            id="bill-estimator-heading"
            className="text-base font-bold text-gray-900 flex items-center gap-2"
          >
            <Calculator
              className="w-4 h-4 text-primary-700"
              aria-hidden="true"
            />
            {copy(
              'Monthly PROSIELCO bill estimator',
              'Banabana sa binulan nga bayranan sa PROSIELCO'
            )}
          </h3>
          <span className="text-xs font-medium text-primary-800 bg-surface border border-primary-200 rounded-full px-2.5 py-0.5 tabular-nums">
            {label(rateClassName)} · {latest?.month}: ₱
            {latest?.rates[rateClass]}/kWh
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-[1fr_1.3fr] items-start">
          <div>
            <label
              htmlFor="prosielco-kwh"
              className="block text-sm font-medium text-gray-800"
            >
              {copy(
                'Monthly usage (kWh on your meter or previous bill)',
                'Binulan nga konsumo (kWh sa metro o miaging bill)'
              )}
              <input
                id="prosielco-kwh"
                type="number"
                min={0}
                max={100000}
                step={1}
                inputMode="decimal"
                value={kwhInput}
                onChange={e => setKwhInput(e.target.value)}
                className={inputStyle}
              />
            </label>
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {KWH_PRESETS.map(p => (
                <button
                  key={p.kwh}
                  type="button"
                  onClick={() => setKwhInput(String(p.kwh))}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium border transition-colors ${
                    validKwh === p.kwh
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-surface text-primary-800 border-primary-200 hover:bg-primary-100'
                  }`}
                >
                  {copy(p.en, p.ceb)}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-md bg-surface border border-primary-200 p-4 space-y-2 tabular-nums">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm text-gray-700">
                {copy(
                  `Estimated charge (${latest?.month})`,
                  `Banabana nga bayranan (${latest?.month})`
                )}
              </span>
              <span className="text-2xl font-bold text-primary-900">
                {fmtPeso(estimatedBill)}
              </span>
            </div>
            {billDelta !== null && prev && (
              <p className="text-xs text-gray-700">
                {billDelta >= 0 ? '+' : ''}
                {fmtPeso(billDelta)}{' '}
                {copy(
                  `compared to ${prev.month} (₱${prev.rates[rateClass]}/kWh)`,
                  `itandi sa ${prev.month} (₱${prev.rates[rateClass]}/kWh)`
                )}
              </p>
            )}
            <p className="text-xs text-gray-600 pt-1 border-t border-gray-100">
              {copy(
                `At ${validKwh} kWh across ${points[0]?.month}–${latest?.month}, monthly estimates ranged from ${fmtPeso(validKwh * minRate)} to ${fmtPeso(validKwh * maxRate)}. Actual bills may differ due to fixed metering charges, lifeline subsidies, senior discounts, or VAT.`,
                `Sa ${validKwh} kWh gikan ${points[0]?.month}–${latest?.month}, ang banabana kay ${fmtPeso(validKwh * minRate)} hangtod ${fmtPeso(validKwh * maxRate)}. Posibleng lahi ang aktuwal nga bill tungod sa fixed charge, lifeline subsidy, diskwento sa senior, o VAT.`
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Rate Trend Chart */}
      <section
        aria-labelledby="rate-trend-heading"
        className="mt-5 rounded-lg border border-gray-200 bg-surface p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <div>
            <h3
              id="rate-trend-heading"
              className="text-base font-bold text-gray-900 flex items-center gap-2"
            >
              <TrendingUp
                className="w-4 h-4 text-primary-600"
                aria-hidden="true"
              />
              {copy(
                `Rate trend — ${label(rateClassName)}`,
                `Dagan sa presyo — ${label(rateClassName)}`
              )}
            </h3>
            <p className="text-xs text-gray-600 mt-0.5">
              {copy(
                'Select any month to inspect its published ₱/kWh rate and generation breakdown below.',
                'Pilia ang bisan unsang bulan aron makita ang presyo matag kWh ug detalye sa henerasyon sa ubos.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs tabular-nums">
            <span className="text-gray-700">
              {copy('Low', 'Kinubsan')}: <strong>₱{minRate.toFixed(4)}</strong>
            </span>
            <span className="text-gray-700">
              {copy('High', 'Kinatas-an')}:{' '}
              <strong>₱{maxRate.toFixed(4)}</strong>
            </span>
            <span className="text-primary-800 font-semibold">
              {activePoint.month}: ₱{activePoint.raw}/kWh
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full min-w-[520px] h-48"
            role="img"
            aria-label={copy(
              `PROSIELCO monthly rate trend for ${rateClassName} from ${points[0]?.month} to ${latest?.month}`,
              `Binulan nga presyo sa PROSIELCO para sa ${label(rateClassName)} gikan ${points[0]?.month} hangtod ${latest?.month}`
            )}
          >
            <line
              x1={padX}
              y1={padTop}
              x2={svgW - padX}
              y2={padTop}
              stroke="var(--color-gray-200)"
              strokeDasharray="3 3"
            />
            <line
              x1={padX}
              y1={padTop + plotH / 2}
              x2={svgW - padX}
              y2={padTop + plotH / 2}
              stroke="var(--color-gray-200)"
              strokeDasharray="3 3"
            />
            <line
              x1={padX}
              y1={padTop + plotH}
              x2={svgW - padX}
              y2={padTop + plotH}
              stroke="var(--color-gray-300)"
            />
            {yearGroups.map((g, gi) => {
              const nextGroup = yearGroups[gi + 1];
              const lastPt = g.seg.at(-1);
              const nextPt = nextGroup?.seg[0];
              const midGapX =
                lastPt && nextPt ? (lastPt.x + nextPt.x) / 2 : null;
              return (
                <g key={g.year}>
                  {g.area && (
                    <path d={g.area} fill="#0066eb" fillOpacity="0.08" />
                  )}
                  {g.poly && (
                    <polyline
                      fill="none"
                      stroke="#0066eb"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={g.poly}
                    />
                  )}
                  {lastPt && nextPt && midGapX !== null && (
                    <>
                      <line
                        x1={lastPt.x}
                        y1={lastPt.y}
                        x2={nextPt.x}
                        y2={nextPt.y}
                        stroke="#94a3b8"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                      />
                      <line
                        x1={midGapX}
                        y1={padTop - 4}
                        x2={midGapX}
                        y2={svgH - 6}
                        stroke="#cbd5e1"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                    </>
                  )}
                  <text
                    x={g.midX}
                    y={svgH - 5}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="var(--color-gray-700)"
                  >
                    {g.year === '2024'
                      ? '2024 (SIPCOR)'
                      : g.year === '2026'
                        ? '2026 (TPI)'
                        : g.year}
                  </text>
                </g>
              );
            })}
            {coords.map(c => {
              const active = c.month === activePoint.month;
              return (
                <g key={c.month}>
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={active ? 6 : 3.8}
                    fill={active ? '#003d8d' : '#0066eb'}
                    stroke="#ffffff"
                    strokeWidth="2"
                    className="cursor-pointer"
                    onClick={() => setSelectedChartMonth(c.month)}
                  >
                    <title>{`${c.month}: ₱${c.raw}/kWh`}</title>
                  </circle>
                  <text
                    x={c.x}
                    y={padTop + plotH + 15}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill={active ? 'var(--ink)' : 'var(--color-gray-700)'}
                    fontWeight={active ? '700' : '400'}
                  >
                    {c.month.slice(5)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="space-y-2 mt-3">
          {yearGroups.map(g => (
            <div
              key={g.year}
              className="flex flex-wrap items-center gap-1.5 text-xs"
            >
              <span className="font-semibold text-gray-700 mr-1 tabular-nums">
                {g.year}:
              </span>
              {g.seg.map(p => (
                <button
                  key={p.month}
                  type="button"
                  onClick={() => setSelectedChartMonth(p.month)}
                  aria-pressed={activePoint.month === p.month}
                  className={`rounded px-2 py-1 text-xs tabular-nums border ${
                    activePoint.month === p.month
                      ? 'bg-primary-700 text-white border-primary-700'
                      : 'bg-gray-50 text-gray-800 border-gray-200 hover:bg-primary-50'
                  }`}
                >
                  {p.month.slice(5)}: ₱{p.raw}
                </button>
              ))}
            </div>
          ))}
        </div>
      </section>

      {activeMonthRow && activeMonthRow.generationBreakdown && (
        <section
          id="generation-breakdown"
          aria-labelledby="generation-breakdown-heading"
          className="mt-5 rounded-lg border border-gray-200 bg-surface p-5"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
            <div>
              <h3
                id="generation-breakdown-heading"
                className="text-base font-bold text-gray-900"
              >
                {copy(
                  `Breakdown of generation charges — ${activeMonthRow.month}`,
                  `Detalye sa gasto sa henerasyon — ${activeMonthRow.month}`
                )}
              </h3>
              <p className="text-xs text-gray-600 mt-0.5">
                {activeMonthRow.generationBreakdown.rows.length > 1
                  ? copy(
                      `${activeMonthRow.generationBreakdown.category} (PROSIELCO official generation sheet). Commercial / Industrial power carries a separate TPI average generation rate.`,
                      `${activeMonthRow.generationBreakdown.category} (opisyal nga talaan sa PROSIELCO). Lahi ang average generation rate sa TPI para sa Commercial / Industrial.`
                    )
                  : copy(
                      `${activeMonthRow.generationBreakdown.category} (PROSIELCO official generation sheet — 100% ${activeMonthRow.generationBreakdown.rows[0]?.source.replace(/^\d+\.\s*/, '') || 'IPP'} supply).`,
                      `${activeMonthRow.generationBreakdown.category} (opisyal nga talaan sa PROSIELCO — 100% gikan sa ${activeMonthRow.generationBreakdown.rows[0]?.source.replace(/^\d+\.\s*/, '') || 'IPP'}).`
                    )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                <span>{copy('Month:', 'Bulan:')}</span>
                <select
                  aria-label={copy(
                    'Select month for generation breakdown',
                    'Pilia ang bulan para sa gasto sa henerasyon'
                  )}
                  value={activeMonthRow.month}
                  onChange={e => setSelectedChartMonth(e.target.value)}
                  className="rounded border border-gray-300 bg-surface px-2 py-1 text-xs font-semibold text-gray-900 tabular-nums"
                >
                  {rows.map(r => (
                    <option key={r.month} value={r.month}>
                      {r.month}
                    </option>
                  ))}
                </select>
              </label>
              <a
                className={`text-xs ${linkStyle}`}
                href={activeMonthRow.generationSheet}
              >
                {copy('View original sheet', 'Tan-awa ang orihinal nga talaan')}{' '}
                ↗
              </a>
            </div>
          </div>
          <div className="overflow-x-auto border border-gray-200 rounded-md">
            <table className="w-full text-sm text-left tabular-nums">
              <thead className="bg-primary-50 text-gray-900">
                <tr>
                  <th className="p-3" scope="col">
                    {copy('Source', 'Tinubdan')}
                  </th>
                  <th className="p-3" scope="col">
                    {copy('Share / scope', 'Bahin / sakop')}
                  </th>
                  <th className="p-3 text-right" scope="col">
                    {copy('kWh purchased', 'kWh nga gipalit')}
                  </th>
                  <th className="p-3 text-right" scope="col">
                    {copy('Total generation cost', 'Kinatibuk-ang gasto')}
                  </th>
                  <th className="p-3 text-right" scope="col">
                    {copy('Average (₱/kWh)', 'Average (₱/kWh)')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {activeMonthRow.generationBreakdown.rows.map(row => (
                  <tr
                    key={row.source + row.shareLabel}
                    className="border-t border-gray-200"
                  >
                    <td className="p-3 font-medium">{row.source}</td>
                    <td className="p-3">{row.shareLabel}</td>
                    <td className="p-3 text-right">
                      {row.kwhPurchased.toLocaleString('en-PH')}
                    </td>
                    <td className="p-3 text-right">
                      {fmtPeso(Number(row.totalCostPhp))}
                    </td>
                    <td className="p-3 text-right font-semibold text-primary-800">
                      ₱{row.averageCostPerKwh}
                    </td>
                  </tr>
                ))}
                <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                  <td className="p-3">{copy('Total', 'Tanan')}</td>
                  <td className="p-3">100%</td>
                  <td className="p-3 text-right">
                    {activeMonthRow.generationBreakdown.totalKwh.toLocaleString(
                      'en-PH'
                    )}
                  </td>
                  <td className="p-3 text-right">
                    {fmtPeso(
                      Number(activeMonthRow.generationBreakdown.totalCostPhp)
                    )}
                  </td>
                  <td className="p-3 text-right">
                    {activeMonthRow.generationBreakdown.totalAverageCostPerKwh
                      ? `₱${activeMonthRow.generationBreakdown.totalAverageCostPerKwh}`
                      : '—'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-600 mt-2.5">
            {copy(
              `Reported as NONE: ${activeMonthRow.generationBreakdown.noneSources.join(', ')}. Other cost adjustments (DAA, NSS, and other billing adjustments): none.`,
              `Gireport nga WALA (NONE): ${activeMonthRow.generationBreakdown.noneSources.join(', ')}. Ubang kausaban sa gasto (DAA, NSS, ug uban pang billing adjustments): wala.`
            )}
          </p>
          {activeMonthRow.generationBreakdown.note && (
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-1.5 mt-2">
              {copy(
                activeMonthRow.generationBreakdown.note.en,
                activeMonthRow.generationBreakdown.note.ceb
              )}
            </p>
          )}
        </section>
      )}

      <p className="my-4 text-sm text-gray-700">
        {copy(
          'PROSIELCO publishes its 2024 monthly posters under 2024 Power Rate (SIPCOR bilateral IPP) and its 2026 monthly posters at the /2025-power-rate/ URL (TPI bilateral IPP); no separate 2025 monthly rate page is published on prosielco.com.',
          'Gipublikar sa PROSIELCO ang mga poster sa 2024 ubos sa 2024 Power Rate (SIPCOR) ug ang mga poster sa 2026 sa /2025-power-rate/ nga link (TPI); walay bulag nga panid alang sa 2025 sa prosielco.com.'
        )}
      </p>
      <div className="border border-gray-200 rounded-lg">
        {rows.map((m, i) => {
          const next = rows[i + 1];
          const diff = next
            ? Math.round(Number(m.rates[rateClass]) * 10000) -
              Math.round(Number(next.rates[rateClass]) * 10000)
            : null;
          const isSelected = activeMonthRow?.month === m.month;
          return (
            <div
              key={m.month}
              className={`p-4 border-b last:border-0 border-gray-200 grid sm:grid-cols-[1fr_1fr_2.2fr] gap-2 items-start tabular-nums ${
                isSelected ? 'bg-primary-50/40' : ''
              }`}
            >
              <div>
                <strong>{m.month}</strong>
                {m.generationBreakdown && (
                  <p className="text-xs text-gray-600 mt-0.5">
                    {m.generationBreakdown.rows[0]?.source.replace(
                      /^\d+\.\s*/,
                      ''
                    )}{' '}
                    · {m.generationBreakdown.totalKwh.toLocaleString('en-PH')}{' '}
                    kWh
                  </p>
                )}
              </div>
              <div>
                <b className="text-primary-800">₱{m.rates[rateClass]}</b>
                {diff !== null && (
                  <p className="text-xs text-gray-700">
                    {diff > 0 ? '+' : ''}
                    {(diff / 10000).toFixed(4)} {copy('vs.', 'itandi sa')}{' '}
                    {next.month}
                  </p>
                )}
              </div>
              <div className="text-sm">
                <a className={linkStyle} href={m.poster}>
                  {copy('Rate poster', 'Poster sa presyo')} · {m.month}
                </a>{' '}
                ·{' '}
                <a className={linkStyle} href={m.generationSheet}>
                  {copy('Generation sheet', 'Talaan sa henerasyon')}
                </a>
                {m.generationBreakdown && (
                  <>
                    {' '}
                    ·{' '}
                    <button
                      type="button"
                      onClick={() => setSelectedChartMonth(m.month)}
                      className={`text-xs font-medium underline ${
                        isSelected
                          ? 'text-primary-900 font-semibold'
                          : 'text-primary-700 hover:text-primary-900'
                      }`}
                    >
                      {isSelected
                        ? copy('Showing breakdown', 'Gipakita sa taas')
                        : copy('Inspect breakdown', 'Tan-awa ang detalye')}
                    </button>
                  </>
                )}
                <Report
                  record={
                    'PROSIELCO ' + m.month + ' · ' + power.classes[rateClass]
                  }
                  source={m.poster}
                />
              </div>
            </div>
          );
        })}
      </div>
      <PowerHistorySection selectedTown={town?.name || ''} />
      <Evidence ids={power.sourceIds} />
    </>
  );
}
