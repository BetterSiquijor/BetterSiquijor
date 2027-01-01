import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Download,
  ExternalLink,
  FileSearch,
  Landmark,
  ReceiptText,
  Scale,
  Search as SearchIcon,
} from 'lucide-react';
import coaData from '../../data/records/coa-audits.json';
import birCollections from '../../data/records/bir-collections.json';
import { useLanguage } from '../hooks/useLanguage';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';
import Report from '../components/Report';

type TabId = 'opinions' | 'findings' | 'financials' | 'barangays' | 'bir';

const fmt = (n: number) => n.toLocaleString('en-PH');
const fmtPhp = (n: number | null) => {
  if (n === null || !Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e9) return `${sign}₱${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}₱${(abs / 1e6).toFixed(2)}M`;
  return `${sign}₱${Math.round(abs).toLocaleString('en-PH')}`;
};

function opinionBadge(op: string | null) {
  const v = (op || '').toLowerCase();
  if (v.includes('unqualified') || v.includes('unmodified'))
    return 'bg-success-50 text-success-800 border-success-200';
  if (v.includes('qualified'))
    return 'bg-warning-50 text-warning-800 border-warning-200';
  if (v.includes('adverse') || v.includes('disclaimer'))
    return 'bg-danger-50 text-danger-800 border-danger-200';
  return 'bg-gray-100 text-gray-700 border-gray-300';
}

function opinionShort(op: string | null) {
  const v = (op || '').toLowerCase();
  if (v.includes('unqualified') || v.includes('unmodified')) return 'UNQ';
  if (v.includes('qualified')) return 'QUAL';
  if (v.includes('adverse')) return 'ADV';
  if (v.includes('disclaimer')) return 'DISC';
  return op ? op.slice(0, 4).toUpperCase() : '—';
}

export default function Audits() {
  const { copy } = useLanguage();
  const [params, setParams] = useSearchParams();

  const tab = (params.get('tab') as TabId) || 'opinions';
  const lguKey = params.get('lgu') || '';
  const year = params.get('year') || '';
  const category = params.get('category') || '';
  const q = (params.get('q') || '').slice(0, 120);

  function setParam(key: string, val: string) {
    const next = new URLSearchParams(params);
    if (val) next.set(key, val);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const opinionYears = useMemo(
    () =>
      [...new Set(coaData.auditOpinions.map(o => o.fiscalYear))].sort(
        (a, b) => b - a
      ),
    []
  );
  const opinionLookup = useMemo(() => {
    const map = new Map<string, (typeof coaData.auditOpinions)[number]>();
    for (const o of coaData.auditOpinions) {
      map.set(`${o.lguKey}:${o.fiscalYear}`, o);
    }
    return map;
  }, []);

  const findingCategories = useMemo(
    () => [...new Set(coaData.auditFindings.map(f => f.category))].sort(),
    []
  );
  const findingYears = useMemo(
    () =>
      [...new Set(coaData.auditFindings.map(f => f.fiscalYear))].sort(
        (a, b) => b - a
      ),
    []
  );

  const filteredFindings = useMemo(() => {
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return coaData.auditFindings.filter(
      f =>
        (!lguKey || f.lguKey === lguKey) &&
        (!year || String(f.fiscalYear) === year) &&
        (!category || f.category === category) &&
        words.every(w =>
          `${f.lguName} ${f.category} ${f.findingText} ${f.auditOpinion || ''} ${f.fiscalYear}`
            .toLowerCase()
            .includes(w)
        )
    );
  }, [lguKey, year, category, q]);

  const activeLgu = lguKey || 'province-siquijor';
  const lguFinSeries = useMemo(
    () =>
      coaData.lguFinancialProfiles
        .filter(r => r.lguKey === activeLgu)
        .sort((a, b) => a.fiscalYear - b.fiscalYear),
    [activeLgu]
  );

  const filteredBarangayProfiles = useMemo(
    () =>
      coaData.barangayFinancialProfiles.filter(
        r => !lguKey || lguKey === 'province-siquijor' || r.lguKey === lguKey
      ),
    [lguKey]
  );

  const maxRevExp = Math.max(
    1,
    ...lguFinSeries.flatMap(r => [r.revenuePhp || 0, r.expensesPhp || 0])
  );
  const maxBirAnnual = Math.max(
    1,
    ...birCollections.annualSeries.map(a => a.amountPhpMillion || 0)
  );

  const tabs: Array<{ id: TabId; en: string; ceb: string }> = [
    {
      id: 'opinions',
      en: `Audit Opinions (${coaData.auditOpinions.length})`,
      ceb: `Mga Audit Opinion (${coaData.auditOpinions.length})`,
    },
    {
      id: 'findings',
      en: `Audit Findings (${coaData.auditFindings.length})`,
      ceb: `Mga Audit Finding (${coaData.auditFindings.length})`,
    },
    {
      id: 'financials',
      en: `LGU Financials (${coaData.lguFinancialProfiles.length})`,
      ceb: `Panalapi sa LGU (${coaData.lguFinancialProfiles.length})`,
    },
    {
      id: 'barangays',
      en: `Barangay Aggregates (${coaData.barangayFinancialProfiles.length})`,
      ceb: `Sumada sa Barangay (${coaData.barangayFinancialProfiles.length})`,
    },
    {
      id: 'bir',
      en: 'BIR RDO 79 Collections',
      ceb: 'Koleksyon sa BIR RDO 79',
    },
  ];

  return (
    <>
      <SEO
        title={copy(
          'COA Audits, LGU Finances & BIR Tax Collections — Siquijor',
          'COA Audits, Panalapi sa LGU ug Koleksyon sa BIR — Siquijor'
        )}
        description={copy(
          'Explore CY 2002–2025 COA Annual Financial Reports, audit opinions, 142 itemized audit findings, barangay financial aggregates, and BIR RDO 79 collections for Siquijor.',
          'Susiha ang 2002–2025 nga taho sa COA, mga audit opinion, 142 ka audit finding, panalapi sa barangay, ug koleksyon sa BIR RDO 79 para sa Siquijor.'
        )}
      />
      <Section>
        <Breadcrumbs className="mb-5" />
        <Heading>
          {copy(
            'COA Audits & Multi-Year LGU Finances',
            'Mga COA Audit ug Tinuig nga Panalapi sa LGU'
          )}
        </Heading>
        <p className="text-gray-700 mb-6 max-w-3xl">
          {copy(
            'Track Commission on Audit (COA) audit opinions (2009–2025), 142 itemized audit findings (2017–2025), multi-year financial statements (2002–2025) for Siquijor Province and all six municipalities, aggregated barangay finances, and BIR RDO 79 internal revenue trends.',
            'Sunda ang mga audit opinion sa COA (2009–2025), 142 ka audit finding (2017–2025), tinuig nga panalapi sa Probinsya ug unom ka lungsod sa Siquijor (2002–2025), sumada sa panalapi sa mga barangay, ug koleksyon sa buhis sa BIR RDO 79.'
          )}
        </p>

        {/* Top KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600 flex items-center gap-1.5">
              <Scale className="size-4 text-primary-600" aria-hidden="true" />
              {copy('COA Audit Opinions', 'Mga Audit Opinion')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {fmt(coaData.metadata.auditOpinionCount)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              CY {coaData.metadata.opinionYearRange[0]}–
              {coaData.metadata.opinionYearRange[1]} · 7 LGUs
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600 flex items-center gap-1.5">
              <FileSearch
                className="size-4 text-primary-600"
                aria-hidden="true"
              />
              {copy('Itemized Findings', 'Mga Audit Finding')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {fmt(coaData.metadata.auditFindingCount)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              CY {coaData.metadata.findingYearRange[0]}–
              {coaData.metadata.findingYearRange[1]}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600 flex items-center gap-1.5">
              <Landmark
                className="size-4 text-primary-600"
                aria-hidden="true"
              />
              {copy('LGU Annual Profiles', 'Tinuig nga Rekord sa LGU')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {fmt(coaData.metadata.financialProfileCount)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              CY {coaData.metadata.financialYearRange[0]}–
              {coaData.metadata.financialYearRange[1]}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600 flex items-center gap-1.5">
              <ReceiptText
                className="size-4 text-primary-600"
                aria-hidden="true"
              />
              {copy('Barangay Aggregates', 'Sumada sa Barangay')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {fmt(coaData.metadata.barangayProfileCount)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {copy('CY 2010–2025 by town', 'CY 2010–2025 matag lungsod')}
            </p>
          </div>
        </div>

        {/* Downloads + Cross-links */}
        <div className="flex flex-wrap gap-3 mb-6 text-sm">
          <a
            href="/data/coa-audit-findings.csv"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-1.5 font-medium text-primary-700 hover:bg-primary-50"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('Findings CSV', 'Findings (CSV)')}
          </a>
          <a
            href="/data/coa-audit-opinions.csv"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-1.5 font-medium text-primary-700 hover:bg-primary-50"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('Opinions CSV', 'Opinions (CSV)')}
          </a>
          <a
            href="/data/coa-lgu-financials.csv"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-1.5 font-medium text-primary-700 hover:bg-primary-50"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('LGU Financials CSV', 'Panalapi (CSV)')}
          </a>
          <Link
            to="/procurement"
            className="inline-flex items-center gap-1.5 rounded-md border border-primary-200 bg-primary-50 px-3 py-1.5 font-medium text-primary-800 hover:underline"
          >
            {copy('PhilGEPS Procurement Archive', 'Arkibo sa PhilGEPS')} →
          </Link>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 rounded-md border border-primary-200 bg-primary-50 px-3 py-1.5 font-medium text-primary-800 hover:underline"
          >
            {copy('DPWH Projects Tracker', 'Mga Proyekto sa DPWH')} →
          </Link>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label={copy('Audit views', 'Mga bahin sa audit')}
          className="flex flex-wrap gap-2 mb-6 border-b border-gray-200 pb-3"
        >
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setParam('tab', t.id)}
              className={`rounded-md border px-3.5 py-2 text-sm font-medium transition-colors ${
                tab === t.id
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'border-gray-300 bg-surface text-gray-800 hover:bg-primary-50'
              }`}
            >
              {copy(t.en, t.ceb)}
            </button>
          ))}
        </div>

        {/* TAB 1: AUDIT OPINIONS MATRIX */}
        {tab === 'opinions' && (
          <div className="space-y-6">
            <p className="text-sm text-gray-700 max-w-3xl">
              {copy(
                'Click any opinion badge to jump straight to that LGU and fiscal year’s itemized COA audit findings. Blank cells indicate years where COA did not list a separate opinion row for that LGU in the extracted Volume II summary.',
                'I-klik ang bisan unsang badge sa opinion aron makita ang mga audit finding alang niana nga LGU ug tuig. Ang blangko nga kolum nagpasabot nga walay bulag nga linya sa nakolekta nga COA Volume II summary.'
              )}
            </p>
            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-surface">
              <table className="w-full text-xs text-left">
                <thead className="bg-primary-50 text-gray-900">
                  <tr>
                    <th
                      scope="col"
                      className="p-3 font-semibold sticky left-0 bg-primary-50"
                    >
                      {copy('LGU', 'LGU')}
                    </th>
                    {opinionYears.map(yr => (
                      <th
                        key={yr}
                        scope="col"
                        className="p-2 text-center font-mono font-semibold"
                      >
                        {yr}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {coaData.lgus.map(lgu => (
                    <tr key={lgu.lguKey}>
                      <th
                        scope="row"
                        className="p-3 font-semibold text-gray-900 whitespace-nowrap sticky left-0 bg-surface"
                      >
                        {lgu.name}
                        <span className="block text-[11px] font-normal text-gray-600">
                          {lgu.findingCount} {copy('findings', 'ka finding')}
                        </span>
                      </th>
                      {opinionYears.map(yr => {
                        const op = opinionLookup.get(`${lgu.lguKey}:${yr}`);
                        return (
                          <td key={yr} className="p-1.5 text-center">
                            {op ? (
                              <button
                                type="button"
                                title={`${lgu.name} (${yr}): ${op.auditOpinion} — ${op.sourceFile} p.${op.sourcePage}`}
                                onClick={() => {
                                  const next = new URLSearchParams(params);
                                  next.set('tab', 'findings');
                                  next.set('lgu', lgu.lguKey);
                                  next.set('year', String(yr));
                                  setParams(next, { replace: true });
                                }}
                                className={`inline-block rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold hover:opacity-80 ${opinionBadge(op.auditOpinion)}`}
                              >
                                {opinionShort(op.auditOpinion)}
                              </button>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-3 text-xs text-gray-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="rounded border px-1.5 py-0.5 font-mono font-semibold bg-success-50 text-success-800 border-success-200">
                  UNQ
                </span>
                {copy('Unqualified / Unmodified', 'Unqualified / Unmodified')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="rounded border px-1.5 py-0.5 font-mono font-semibold bg-warning-50 text-warning-800 border-warning-200">
                  QUAL
                </span>
                {copy('Qualified', 'Qualified')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="rounded border px-1.5 py-0.5 font-mono font-semibold bg-danger-50 text-danger-800 border-danger-200">
                  ADV / DISC
                </span>
                {copy('Adverse / Disclaimer', 'Adverse / Disclaimer')}
              </span>
            </div>

            {/* Latest LGU Snapshot Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {coaData.lgus.map(lgu => (
                <article
                  key={lgu.lguKey}
                  className="rounded-lg border border-gray-200 bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-bold text-gray-900">{lgu.name}</h2>
                    {lgu.latestAuditOpinion && (
                      <span
                        className={`rounded border px-2 py-0.5 text-xs font-semibold ${opinionBadge(lgu.latestAuditOpinion)}`}
                      >
                        {lgu.latestAuditOpinion} ({lgu.latestAuditYear})
                      </span>
                    )}
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-gray-600">
                        {copy('Latest Revenue', 'Pinakabag-ong Kita')} (
                        {lgu.latestFinancialYear})
                      </dt>
                      <dd className="font-semibold text-gray-900 tabular-nums">
                        {fmtPhp(lgu.latestRevenuePhp)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-gray-600">
                        {copy('Latest Expenses', 'Pinakabag-ong Gasto')}
                      </dt>
                      <dd className="font-semibold text-gray-900 tabular-nums">
                        {fmtPhp(lgu.latestExpensesPhp)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-gray-600">
                        {copy('Total Assets', 'Kinatibuk-ang Assets')}
                      </dt>
                      <dd className="font-semibold text-gray-900 tabular-nums">
                        {fmtPhp(lgu.latestAssetsPhp)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-gray-600">
                        {copy('Audit Findings', 'Mga Audit Finding')}
                      </dt>
                      <dd className="font-semibold text-primary-700 tabular-nums">
                        <button
                          type="button"
                          onClick={() => {
                            const next = new URLSearchParams(params);
                            next.set('tab', 'findings');
                            next.set('lgu', lgu.lguKey);
                            next.delete('year');
                            setParams(next, { replace: true });
                          }}
                          className="underline"
                        >
                          {lgu.findingCount} {copy('records', 'ka rekord')} →
                        </button>
                      </dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: AUDIT FINDINGS EXPLORER */}
        {tab === 'findings' && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="audit-lgu"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('LGU', 'LGU')}
                </label>
                <select
                  id="audit-lgu"
                  value={lguKey}
                  onChange={e => setParam('lgu', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="">
                    {copy('All 7 Siquijor LGUs', 'Tanang 7 ka LGU sa Siquijor')}
                  </option>
                  {coaData.lgus.map(l => (
                    <option key={l.lguKey} value={l.lguKey}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="audit-year"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Fiscal Year', 'Tuig')}
                </label>
                <select
                  id="audit-year"
                  value={year}
                  onChange={e => setParam('year', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="">{copy('All years', 'Tanang tuig')}</option>
                  {findingYears.map(y => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="audit-cat"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Category', 'Kategoriya')}
                </label>
                <select
                  id="audit-cat"
                  value={category}
                  onChange={e => setParam('category', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="">
                    {copy('All categories', 'Tanang kategoriya')}
                  </option>
                  {findingCategories.map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="audit-q"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Search finding text', 'Pangita sa teksto')}
                </label>
                <div className="relative">
                  <SearchIcon
                    className="size-4 absolute left-3 top-2.5 text-gray-500"
                    aria-hidden="true"
                  />
                  <input
                    id="audit-q"
                    type="search"
                    value={q}
                    onChange={e => setParam('q', e.target.value)}
                    placeholder={copy('Cash, PPE, depreciation…', 'Cash, PPE…')}
                    className="w-full rounded-md border border-gray-300 bg-surface pl-9 pr-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <p role="status" className="text-sm text-gray-700">
              {copy(
                `Showing ${fmt(filteredFindings.length)} of ${fmt(coaData.auditFindings.length)} itemized COA findings.`,
                `Nagpakita og ${fmt(filteredFindings.length)} sa ${fmt(coaData.auditFindings.length)} ka audit finding sa COA.`
              )}
            </p>

            <div className="space-y-3">
              {filteredFindings.map(f => (
                <article
                  key={f.findingId}
                  className="rounded-lg border border-gray-200 bg-surface p-4"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs mb-2">
                    <span className="font-bold text-gray-900">{f.lguName}</span>
                    <span className="font-mono rounded bg-primary-50 px-2 py-0.5 text-primary-900 font-semibold">
                      CY {f.fiscalYear}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 font-semibold ${opinionBadge(f.auditOpinion)}`}
                    >
                      {f.auditOpinion}
                    </span>
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-gray-800">
                      {f.category}
                    </span>
                    {f.amountMentionedPhp !== null && (
                      <span className="font-mono font-semibold text-primary-800">
                        {copy('Amount mentioned:', 'Kantidad:')}{' '}
                        {fmtPhp(f.amountMentionedPhp)}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-800 leading-relaxed">
                    {f.findingText}
                  </p>
                  <p className="mt-2 text-xs text-gray-600 font-mono">
                    {copy('Source:', 'Tinubdan:')} {f.sourceFile}
                    {f.sourcePage ? `, p. ${f.sourcePage}` : ''}
                  </p>
                </article>
              ))}
            </div>

            {coaData.combinedOcrNotes.length > 0 && (
              <details className="rounded-lg border border-gray-200 bg-surface p-4 text-sm">
                <summary className="cursor-pointer font-semibold text-gray-900">
                  {copy(
                    `2019 COA Volume II combined-row OCR blocks (${coaData.combinedOcrNotes.length} blocks preserved separately)`,
                    `2019 COA Volume II nga hiniusang OCR block (${coaData.combinedOcrNotes.length} ka block nga gibulag)`
                  )}
                </summary>
                <p className="mt-2 text-xs text-gray-700">
                  {copy(
                    'In the 2019 COA Volume II extraction, two rows combined multiple Siquijor municipalities into one text block. Rather than attributing those findings to a single town, BetterSiquijor preserves them separately here:',
                    'Sa 2019 COA Volume II, duha ka linya ang nagtipon og ubay-ubay nga lungsod. Gibulag kini dinhi aron dili masayop ang paghatag sa usa lang ka lungsod:'
                  )}
                </p>
                <div className="mt-3 space-y-3">
                  {coaData.combinedOcrNotes.map(b => (
                    <div
                      key={b.upstreamLguId}
                      className="rounded border border-gray-200 p-3 text-xs"
                    >
                      <p className="font-semibold text-gray-900">
                        {b.label} — {b.auditOpinion} ({b.sourceFile} p.
                        {b.sourcePage})
                      </p>
                      <ul className="mt-2 list-disc pl-5 space-y-1 text-gray-700">
                        {b.findings.map(cf => (
                          <li key={cf.findingId}>
                            <strong>[{cf.category}]</strong> {cf.findingText}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        )}

        {/* TAB 3: MULTI-YEAR LGU FINANCIALS */}
        {tab === 'financials' && (
          <div className="space-y-6">
            <div className="max-w-sm">
              <label
                htmlFor="fin-lgu"
                className="block text-xs font-semibold text-gray-700 mb-1"
              >
                {copy('Select LGU', 'Pilia ang LGU')}
              </label>
              <select
                id="fin-lgu"
                value={activeLgu}
                onChange={e => setParam('lgu', e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
              >
                {coaData.lgus.map(l => (
                  <option key={l.lguKey} value={l.lguKey}>
                    {l.name} ({l.financialYearCount} {copy('years', 'ka tuig')})
                  </option>
                ))}
              </select>
            </div>

            {/* Clean CSS Bar Trend Chart (Revenue vs Expenses) */}
            <div className="rounded-lg border border-gray-200 bg-surface p-5">
              <h2 className="text-base font-bold text-gray-900 mb-1">
                {copy(
                  'Annual Revenue vs. Expenses (COA Financial Profiles)',
                  'Tinuig nga Kita batok Gasto (COA Financial Profiles)'
                )}
              </h2>
              <p className="text-xs text-gray-600 mb-4">
                {copy(
                  'Teal bar = Revenue; Slate bar = Expenses. Note that COA accounting standards transitioned from NGAS to PPSAS in 2015.',
                  'Teal = Kita; Slate = Gasto. Timan-i nga mibalhin ang sumbanan sa COA gikan sa NGAS ngadto sa PPSAS niadtong 2015.'
                )}
              </p>
              <div className="space-y-2.5">
                {[...lguFinSeries]
                  .reverse()
                  .slice(0, 14)
                  .map(r => (
                    <div
                      key={r.fiscalYear}
                      className="grid grid-cols-12 items-center gap-2 text-xs"
                    >
                      <span className="col-span-2 sm:col-span-1 font-mono font-semibold text-gray-800">
                        {r.fiscalYear}
                      </span>
                      <div className="col-span-6 sm:col-span-7 space-y-1">
                        <div className="h-2.5 w-full rounded bg-gray-100 overflow-hidden">
                          <div
                            className="h-2.5 rounded bg-primary-600"
                            style={{
                              width: `${Math.min(100, ((r.revenuePhp || 0) / maxRevExp) * 100)}%`,
                            }}
                          />
                        </div>
                        <div className="h-2 w-full rounded bg-gray-100 overflow-hidden">
                          <div
                            className="h-2 rounded bg-gray-500"
                            style={{
                              width: `${Math.min(100, ((r.expensesPhp || 0) / maxRevExp) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                      <span className="col-span-4 text-right font-mono tabular-nums text-gray-700">
                        {fmtPhp(r.revenuePhp)} / {fmtPhp(r.expensesPhp)}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-surface">
              <table className="w-full text-xs text-left">
                <thead className="bg-primary-50 text-gray-900">
                  <tr>
                    <th scope="col" className="p-3">
                      {copy('Year', 'Tuig')}
                    </th>
                    <th scope="col" className="p-3">
                      {copy('Std', 'Std')}
                    </th>
                    <th scope="col" className="p-3 text-right">
                      {copy('Revenue', 'Kita')}
                    </th>
                    <th scope="col" className="p-3 text-right">
                      {copy('Expenses', 'Gasto')}
                    </th>
                    <th scope="col" className="p-3 text-right">
                      {copy('Surplus/Deficit', 'Sobra/Kulang')}
                    </th>
                    <th scope="col" className="p-3 text-right">
                      {copy('Assets', 'Assets')}
                    </th>
                    <th scope="col" className="p-3 text-right">
                      {copy('Liabilities', 'Utang/Liabilities')}
                    </th>
                    <th scope="col" className="p-3 text-right">
                      {copy('Equity', 'Equity')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 tabular-nums font-mono">
                  {[...lguFinSeries].reverse().map(r => (
                    <tr key={r.fiscalYear}>
                      <td className="p-3 font-semibold text-gray-900">
                        {r.fiscalYear}
                      </td>
                      <td className="p-3 text-gray-600">
                        {r.accountingStandard || '—'}
                      </td>
                      <td className="p-3 text-right">{fmtPhp(r.revenuePhp)}</td>
                      <td className="p-3 text-right">
                        {fmtPhp(r.expensesPhp)}
                      </td>
                      <td className="p-3 text-right">
                        {fmtPhp(r.surplusDeficitPhp)}
                      </td>
                      <td className="p-3 text-right">{fmtPhp(r.assetsPhp)}</td>
                      <td className="p-3 text-right">
                        {fmtPhp(r.liabilitiesPhp)}
                      </td>
                      <td className="p-3 text-right">{fmtPhp(r.equityPhp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: BARANGAY FINANCIAL AGGREGATES */}
        {tab === 'barangays' && (
          <div className="space-y-4">
            <p className="text-sm text-gray-700 max-w-3xl">
              {copy(
                'Combined annual financial statements of all submitting barangays aggregated by parent municipality from COA Volume III reports (CY 2010–2025).',
                'Hiniusang tinuig nga panalapi sa tanang barangay nga misumite og financial statement matag lungsod gikan sa COA Volume III (CY 2010–2025).'
              )}
            </p>
            <div className="max-w-xs">
              <label
                htmlFor="brgy-fin-lgu"
                className="block text-xs font-semibold text-gray-700 mb-1"
              >
                {copy('Filter by municipality', 'Pilia ang lungsod')}
              </label>
              <select
                id="brgy-fin-lgu"
                value={lguKey}
                onChange={e => setParam('lgu', e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
              >
                <option value="">
                  {copy('All 6 municipalities', 'Tanang 6 ka lungsod')}
                </option>
                {coaData.lgus
                  .filter(l => l.lguType === 'municipality')
                  .map(l => (
                    <option key={l.lguKey} value={l.lguKey}>
                      {l.name}
                    </option>
                  ))}
              </select>
            </div>
            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-surface">
              <table className="w-full text-xs text-left">
                <thead className="bg-primary-50 text-gray-900">
                  <tr>
                    <th scope="col" className="p-3">
                      {copy('Year', 'Tuig')}
                    </th>
                    <th scope="col" className="p-3">
                      {copy('Municipality', 'Lungsod')}
                    </th>
                    <th scope="col" className="p-3 text-right">
                      {copy('Barangays w/ FS', 'Barangay nga may FS')}
                    </th>
                    <th scope="col" className="p-3 text-right">
                      {copy('Combined Revenue', 'Hiniusang Kita')}
                    </th>
                    <th scope="col" className="p-3 text-right">
                      {copy('Combined Expenses', 'Hiniusang Gasto')}
                    </th>
                    <th scope="col" className="p-3 text-right">
                      {copy('Combined Assets', 'Hiniusang Assets')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 tabular-nums">
                  {filteredBarangayProfiles.map(r => (
                    <tr key={`${r.lguKey}-${r.fiscalYear}`}>
                      <td className="p-3 font-mono font-semibold">
                        {r.fiscalYear}
                      </td>
                      <td className="p-3 font-medium text-gray-900">
                        {r.municipality}
                      </td>
                      <td className="p-3 text-right font-mono">
                        {r.barangaysWithFs ?? '—'} / {r.totalBarangays ?? '—'}
                      </td>
                      <td className="p-3 text-right font-mono">
                        {fmtPhp(r.revenuePhp)}
                      </td>
                      <td className="p-3 text-right font-mono">
                        {fmtPhp(r.expensesPhp)}
                      </td>
                      <td className="p-3 text-right font-mono">
                        {fmtPhp(r.assetsPhp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: BIR RDO 79 COLLECTIONS */}
        {tab === 'bir' && (
          <div className="space-y-6">
            <div className="rounded-lg border border-warning-200 bg-warning-50 p-4 text-sm text-warning-900">
              <p className="font-semibold">
                {copy(
                  'Important Scope Note: Combined Negros Oriental & Siquijor (BIR RDO 79)',
                  'Importante nga Pahinumdom: Hiniusang Negros Oriental ug Siquijor (BIR RDO 79)'
                )}
              </p>
              <p className="mt-1 text-xs leading-relaxed">
                {birCollections.metadata.scopeCaveat}
              </p>
            </div>

            <div className="rounded-lg border border-gray-200 bg-surface p-5">
              <h2 className="text-base font-bold text-gray-900 mb-3">
                {copy(
                  'Annual Internal Revenue Collections — Negros Oriental & Siquijor (CY 2005–2024)',
                  'Tinuig nga Koleksyon sa Buhis sa BIR — Negros Oriental ug Siquijor (2005–2024)'
                )}
              </h2>
              <div className="space-y-2">
                {[...birCollections.annualSeries].reverse().map(a => (
                  <div
                    key={a.year}
                    className="grid grid-cols-12 items-center gap-2 text-xs"
                  >
                    <span className="col-span-2 sm:col-span-1 font-mono font-semibold">
                      {a.year}
                    </span>
                    <div className="col-span-7 sm:col-span-8 h-3 rounded bg-gray-100 overflow-hidden">
                      <div
                        className="h-3 rounded bg-primary-600"
                        style={{
                          width: `${Math.min(100, ((a.amountPhpMillion || 0) / maxBirAnnual) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="col-span-3 text-right font-mono tabular-nums">
                      ₱
                      {a.amountPhpMillion.toLocaleString('en-PH', {
                        maximumFractionDigits: 2,
                      })}
                      M
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-surface p-5">
              <h2 className="text-base font-bold text-gray-900 mb-2">
                {copy(
                  `2025 Monthly Collections (Jan–Sep YTD: ₱${birCollections.ytd2025PhpMillion.toLocaleString('en-PH', { maximumFractionDigits: 2 })}M)`,
                  `Binulan nga Koleksyon sa 2025 (Ene–Sep: ₱${birCollections.ytd2025PhpMillion.toLocaleString('en-PH', { maximumFractionDigits: 2 })}M)`
                )}
              </h2>
              <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 mt-3">
                {birCollections.monthly2025.map(m => (
                  <div
                    key={m.month}
                    className="rounded border border-gray-200 p-3 text-xs"
                  >
                    <p className="font-semibold text-gray-700">
                      {m.label} 2025
                    </p>
                    <p className="mt-1 text-base font-bold text-primary-900 font-mono tabular-nums">
                      ₱{m.amountPhpMillion.toFixed(2)}M
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Provenance & Data Quality Notes */}
        <aside className="mt-10 rounded-lg border border-gray-200 bg-surface p-5 text-xs text-gray-700 space-y-2">
          <h2 className="text-sm font-bold text-gray-900">
            {copy(
              'Sources & Data Quality Notes',
              'Mga Tinubdan ug Kalidad sa Datos'
            )}
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            {coaData.metadata.dataQualityNotes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
          <p className="pt-1 flex flex-wrap gap-4">
            <a
              href={coaData.metadata.bettergovDatasetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary-700 underline font-medium"
            >
              BetterGov.ph Dataset 45 (COA Audits)
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
            <a
              href={birCollections.metadata.bettergovDatasetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary-700 underline font-medium"
            >
              BetterGov.ph Dataset 8 (BIR Collections)
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          </p>
        </aside>

        <div className="mt-8">
          <Report />
        </div>
      </Section>
    </>
  );
}
