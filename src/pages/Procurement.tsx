import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Building2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Search as SearchIcon,
  TrendingUp,
} from 'lucide-react';
import procSummary from '../../data/records/procurement-summary.json';
import { useLanguage } from '../hooks/useLanguage';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';
import Report from '../components/Report';

type PhilgepsAward = {
  awardRef: string;
  bidRef: string | null;
  entity: string;
  scope: 'local-entity' | 'regional-delivery';
  title: string;
  awardee: string | null;
  classification: string;
  mode: string;
  businessCategory: string | null;
  fundingSource: string | null;
  areaOfDelivery: string | null;
  abcPhp: number | null;
  contractAmountPhp: number | null;
  bidDate: string | null;
  awardDate: string | null;
  year: number | null;
  status: string | null;
};

type ViewTab = 'awards' | 'entities' | 'awardees' | 'yearly';

const fmt = (n: number) => n.toLocaleString('en-PH');
const fmtPhp = (n: number | null) => {
  if (n === null || !Number.isFinite(n)) return '—';
  if (n >= 1e9) return `₱${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `₱${(n / 1e6).toFixed(2)}M`;
  return `₱${Math.round(n).toLocaleString('en-PH')}`;
};

const PAGE_SIZE = 50;

export default function Procurement() {
  const { copy } = useLanguage();
  const [params, setParams] = useSearchParams();
  const [awards, setAwards] = useState<PhilgepsAward[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const tab = (params.get('tab') as ViewTab) || 'awards';
  const scope = params.get('scope') || 'local-entity';
  const entity = params.get('entity') || '';
  const year = params.get('year') || '';
  const classification = params.get('classification') || '';
  const q = (params.get('q') || '').slice(0, 120);

  useEffect(() => {
    let active = true;
    fetch('/data/procurement-awards.json')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        if (active) setAwards(data.awards || []);
      })
      .catch(err => {
        if (active) setLoadError(String(err));
      });
    return () => {
      active = false;
    };
  }, []);

  function update(key: string, val: string) {
    const next = new URLSearchParams(params);
    if (val) next.set(key, val);
    else next.delete(key);
    setPage(1);
    setParams(next, { replace: true });
  }

  const years = useMemo(
    () => procSummary.byYear.map(y => y.year).reverse(),
    []
  );

  const filteredAwards = useMemo(() => {
    if (!awards) return [];
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return awards.filter(a => {
      if (scope && scope !== 'all' && a.scope !== scope) return false;
      if (entity && a.entity !== entity) return false;
      if (year && String(a.year || '') !== year) return false;
      if (classification && a.classification !== classification) return false;
      if (words.length) {
        const hay =
          `${a.awardRef} ${a.bidRef || ''} ${a.entity} ${a.title} ${a.awardee || ''} ${a.businessCategory || ''} ${a.mode}`.toLowerCase();
        if (!words.every(w => hay.includes(w))) return false;
      }
      return true;
    });
  }, [awards, scope, entity, year, classification, q]);

  const visible = filteredAwards.slice(0, page * PAGE_SIZE);
  const maxYearAwarded = Math.max(
    1,
    ...procSummary.byYear.map(y => y.totalAwardedPhp || 0)
  );

  const tabs: Array<{ id: ViewTab; en: string; ceb: string }> = [
    {
      id: 'awards',
      en: `Awarded Contracts (${fmt(procSummary.metadata.uniqueAwardCount)})`,
      ceb: `Gi-award nga Kontrata (${fmt(procSummary.metadata.uniqueAwardCount)})`,
    },
    {
      id: 'entities',
      en: `Top Procuring Entities (${procSummary.topEntities.length})`,
      ceb: `Nag-unang Opisina (${procSummary.topEntities.length})`,
    },
    {
      id: 'awardees',
      en: `Top Suppliers & Contractors (${procSummary.topAwardees.length})`,
      ceb: `Nag-unang Supplier (${procSummary.topAwardees.length})`,
    },
    {
      id: 'yearly',
      en: 'Yearly Trend (2002–2025)',
      ceb: 'Tinuig nga Trend (2002–2025)',
    },
  ];

  return (
    <>
      <SEO
        title={copy(
          'Open PhilGEPS Siquijor Procurement Archive (2002–2025)',
          'Arkibo sa Subasta ug Kontrata sa PhilGEPS sa Siquijor (2002–2025)'
        )}
        description={copy(
          `Search ${fmt(procSummary.metadata.uniqueAwardCount)} deduplicated PhilGEPS awards and ${fmt(procSummary.metadata.uniqueNoticeCount)} bid notices across Siquijor LGUs, DPWH DEO, DepEd, SSC, and regional agencies.`,
          `Pangita sa ${fmt(procSummary.metadata.uniqueAwardCount)} ka gi-award nga kontrata ug ${fmt(procSummary.metadata.uniqueNoticeCount)} ka pahibalo sa subasta sa PhilGEPS para sa Siquijor.`
        )}
      />
      <Section>
        <Breadcrumbs className="mb-5" />
        <Heading>
          {copy(
            'Siquijor Public Procurement Archive (PhilGEPS)',
            'Arkibo sa Pagpamalit ug Subasta sa Siquijor (PhilGEPS)'
          )}
        </Heading>
        <p className="text-gray-700 mb-5 max-w-3xl">
          {copy(
            `Explore ${fmt(procSummary.metadata.uniqueNoticeCount)} deduplicated bid notices and ${fmt(procSummary.metadata.uniqueAwardCount)} awarded contracts (${procSummary.metadata.dateRange[0]} to ${procSummary.metadata.dateRange[1]}) from BetterGov.ph Open PhilGEPS Data.`,
            `Susiha ang ${fmt(procSummary.metadata.uniqueNoticeCount)} ka pahibalo sa subasta ug ${fmt(procSummary.metadata.uniqueAwardCount)} ka gi-award nga kontrata (${procSummary.metadata.dateRange[0]} hangtod ${procSummary.metadata.dateRange[1]}) gikan sa BetterGov.ph Open PhilGEPS Data.`
          )}
        </p>

        {/* ABC vs Contract Price Transparency Notice */}
        <div className="rounded-lg border border-primary-200 bg-primary-50 p-4 text-xs text-primary-900 mb-6">
          <strong>
            {copy(
              'Reading ABC vs. Contract Amount:',
              'Pagbasa sa ABC batok sa Contract Amount:'
            )}
          </strong>{' '}
          {copy(
            'Approved Budget for the Contract (ABC) is a bidding ceiling, not money paid. Awarded Contract Amount is the reported winning bid price; actual disbursement depends on delivery and COA audit.',
            'Ang Approved Budget for the Contract (ABC) maoy kisame sa subasta, dili pa bayad. Ang Contract Amount maoy presyo sa midaog nga kontrata; ang aktuwal nga bayad nagdepende sa paghuman ug COA audit.'
          )}
        </div>

        {/* KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600 flex items-center gap-1.5">
              <FileSpreadsheet
                className="size-4 text-primary-600"
                aria-hidden="true"
              />
              {copy('Unique Bid Notices', 'Mga Pahibalo sa Subasta')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {fmt(procSummary.metadata.uniqueNoticeCount)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {copy(
                'Deduplicated from 82,679 rows',
                'Gikuha gikan sa 82,679 ka linya'
              )}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600 flex items-center gap-1.5">
              <Building2
                className="size-4 text-primary-600"
                aria-hidden="true"
              />
              {copy('Awarded Contracts', 'Gi-award nga Kontrata')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {fmt(procSummary.metadata.uniqueAwardCount)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {fmt(procSummary.metadata.localEntityAwardCount)}{' '}
              {copy('local entities', 'lokal')} ·{' '}
              {fmt(procSummary.metadata.regionalDeliveryAwardCount)}{' '}
              {copy('regional delivery', 'rehiyonal')}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600 flex items-center gap-1.5">
              <TrendingUp
                className="size-4 text-primary-600"
                aria-hidden="true"
              />
              {copy('Total Awarded Value', 'Kinatibuk-ang Gi-award')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums font-mono">
              {fmtPhp(procSummary.metadata.totalAwardedPhp)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {copy(
                'Sum of deduplicated awards',
                'Sumada sa gi-award nga kontrata'
              )}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600">
              {copy(
                'Reported Notice ABC Ceilings',
                'Kisame sa ABC sa mga Subasta'
              )}
            </p>
            <p className="text-2xl font-bold text-gray-900 mt-1 tabular-nums font-mono">
              {fmtPhp(procSummary.metadata.totalNoticeAbcPhp)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {copy('Ceilings across all tenders', 'Kisame sa tanang subasta')}
            </p>
          </div>
        </div>

        {/* Downloads */}
        <div className="flex flex-wrap gap-3 mb-6 text-sm">
          <a
            href="/data/procurement-awards.csv"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-1.5 font-medium text-primary-700 hover:bg-primary-50"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('All Siquijor Awards CSV', 'Tanang Kontrata (CSV)')}
          </a>
          <a
            href="/data/procurement-summary.json"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-1.5 font-medium text-primary-700 hover:bg-primary-50"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('Summary Analytics JSON', 'Sumada (JSON)')}
          </a>
          <Link
            to="/government/transparency/procurement"
            className="inline-flex items-center gap-1.5 rounded-md border border-primary-200 bg-primary-50 px-3 py-1.5 font-medium text-primary-800 hover:underline"
          >
            {copy('Verified Procurement Guide', 'Giya sa Pagpamalit')} →
          </Link>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label={copy('Procurement views', 'Mga bahin sa PhilGEPS')}
          className="flex flex-wrap gap-2 mb-6 border-b border-gray-200 pb-3"
        >
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => update('tab', t.id)}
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

        {/* TAB 1: AWARD EXPLORER */}
        {tab === 'awards' && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label
                  htmlFor="proc-scope"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Entity Scope', 'Sakop sa Opisina')}
                </label>
                <select
                  id="proc-scope"
                  value={scope}
                  onChange={e => update('scope', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="local-entity">
                    {copy(
                      'Siquijor Entities Only',
                      'Lokal nga Opisina sa Siquijor'
                    )}
                  </option>
                  <option value="regional-delivery">
                    {copy(
                      'Regional Delivery to Siquijor',
                      'Rehiyonal nga Opisina'
                    )}
                  </option>
                  <option value="all">
                    {copy('All Siquijor Awards', 'Tanang Kontrata')}
                  </option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="proc-entity"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Procuring Entity', 'Opisina')}
                </label>
                <select
                  id="proc-entity"
                  value={entity}
                  onChange={e => update('entity', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="">
                    {copy('All entities', 'Tanang opisina')}
                  </option>
                  {procSummary.topEntities.map(e => (
                    <option key={e.entity} value={e.entity}>
                      {e.entity}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="proc-year"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Year', 'Tuig')}
                </label>
                <select
                  id="proc-year"
                  value={year}
                  onChange={e => update('year', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="">{copy('All years', 'Tanang tuig')}</option>
                  {years.map(y => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="proc-class"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Classification', 'Klasipikasyon')}
                </label>
                <select
                  id="proc-class"
                  value={classification}
                  onChange={e => update('classification', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="">{copy('All types', 'Tanang klase')}</option>
                  {procSummary.byClassification.map(c => (
                    <option key={c.classification} value={c.classification}>
                      {c.classification}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="proc-q"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy(
                    'Search title, supplier or ref',
                    'Pangita og titulo o supplier'
                  )}
                </label>
                <div className="relative">
                  <SearchIcon
                    className="size-4 absolute left-3 top-2.5 text-gray-500"
                    aria-hidden="true"
                  />
                  <input
                    id="proc-q"
                    type="search"
                    value={q}
                    onChange={e => update('q', e.target.value)}
                    placeholder={copy(
                      'Medicine, road, builder…',
                      'Tambal, dalan…'
                    )}
                    className="w-full rounded-md border border-gray-300 bg-surface pl-9 pr-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            {loadError ? (
              <p className="rounded-lg border border-danger-200 bg-danger-50 p-4 text-sm text-danger-800">
                {copy(
                  'Failed to load PhilGEPS awards archive.',
                  'Wala makarga ang arkibo sa PhilGEPS.'
                )}{' '}
                ({loadError})
              </p>
            ) : !awards ? (
              <p role="status" className="text-sm text-gray-600 py-6">
                {copy(
                  'Loading 12,048 deduplicated Siquijor PhilGEPS awards…',
                  'Gikarga ang 12,048 ka kontrata sa PhilGEPS…'
                )}
              </p>
            ) : (
              <>
                <p role="status" className="text-sm text-gray-700">
                  {copy(
                    `Showing ${fmt(visible.length)} of ${fmt(filteredAwards.length)} matching awarded contracts.`,
                    `Nagpakita og ${fmt(visible.length)} sa ${fmt(filteredAwards.length)} ka gi-award nga kontrata.`
                  )}
                </p>
                <div className="overflow-x-auto rounded-lg border border-gray-200 bg-surface">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-primary-50 text-gray-900">
                      <tr>
                        <th scope="col" className="p-3">
                          {copy('Award Date & Ref', 'Petsa ug Ref')}
                        </th>
                        <th scope="col" className="p-3">
                          {copy(
                            'Procuring Entity & Title',
                            'Opisina ug Titulo'
                          )}
                        </th>
                        <th scope="col" className="p-3">
                          {copy('Awardee / Supplier', 'Midaog nga Supplier')}
                        </th>
                        <th scope="col" className="p-3 text-right">
                          {copy('ABC Ceiling', 'Kisame sa ABC')}
                        </th>
                        <th scope="col" className="p-3 text-right">
                          {copy('Contract Amount', 'Kantidad sa Kontrata')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {visible.map(a => (
                        <tr key={a.awardRef}>
                          <td className="p-3 align-top font-mono whitespace-nowrap">
                            <span className="font-semibold text-gray-900 block">
                              {a.awardDate || a.bidDate || '—'}
                            </span>
                            <span className="text-[11px] text-gray-600">
                              #{a.awardRef}
                            </span>
                          </td>
                          <td className="p-3 align-top">
                            <span className="font-semibold text-gray-900 block">
                              {a.entity}
                            </span>
                            <span className="text-gray-700 block mt-0.5">
                              {a.title}
                            </span>
                            <span className="inline-block mt-1 text-[11px] text-gray-600">
                              {a.classification} · {a.mode}
                            </span>
                          </td>
                          <td className="p-3 align-top text-gray-800">
                            {a.awardee || '—'}
                          </td>
                          <td className="p-3 align-top text-right font-mono tabular-nums whitespace-nowrap text-gray-700">
                            {fmtPhp(a.abcPhp)}
                          </td>
                          <td className="p-3 align-top text-right font-mono font-bold tabular-nums whitespace-nowrap text-primary-900">
                            {fmtPhp(a.contractAmountPhp)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {visible.length < filteredAwards.length && (
                  <div className="mt-4 text-center">
                    <button
                      type="button"
                      onClick={() => setPage(p => p + 1)}
                      className="rounded-md border border-primary-300 bg-primary-50 px-4 py-2 text-sm font-medium text-primary-800 hover:bg-primary-100"
                    >
                      {copy(
                        `Load more (${fmt(filteredAwards.length - visible.length)} remaining)`,
                        `Ipakita ang dugang (${fmt(filteredAwards.length - visible.length)} nahibilin)`
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 2: TOP ENTITIES */}
        {tab === 'entities' && (
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-surface">
            <table className="w-full text-xs text-left">
              <thead className="bg-primary-50 text-gray-900">
                <tr>
                  <th scope="col" className="p-3">
                    {copy('Procuring Entity', 'Opisina')}
                  </th>
                  <th scope="col" className="p-3">
                    {copy('Scope', 'Sakop')}
                  </th>
                  <th scope="col" className="p-3 text-right">
                    {copy('Bid Notices', 'Mga Subasta')}
                  </th>
                  <th scope="col" className="p-3 text-right">
                    {copy('Awards', 'Gi-award')}
                  </th>
                  <th scope="col" className="p-3 text-right">
                    {copy('Total Awarded', 'Kinatibuk-ang Gi-award')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {procSummary.topEntities.map(e => (
                  <tr key={e.entity}>
                    <td className="p-3 font-medium text-gray-900">
                      <button
                        type="button"
                        onClick={() => {
                          const next = new URLSearchParams(params);
                          next.set('tab', 'awards');
                          next.set('scope', 'all');
                          next.set('entity', e.entity);
                          setPage(1);
                          setParams(next, { replace: true });
                        }}
                        className="text-left text-primary-700 hover:underline"
                      >
                        {e.entity}
                      </button>
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] text-gray-700">
                        {e.scope === 'local-entity'
                          ? copy('Siquijor entity', 'Lokal')
                          : copy('Regional delivery', 'Rehiyonal')}
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">
                      {fmt(e.noticeCount)}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">
                      {fmt(e.awardCount)}
                    </td>
                    <td className="p-3 text-right font-mono font-bold tabular-nums text-primary-900">
                      {fmtPhp(e.totalAwardedPhp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: TOP AWARDEES */}
        {tab === 'awardees' && (
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-surface">
            <table className="w-full text-xs text-left">
              <thead className="bg-primary-50 text-gray-900">
                <tr>
                  <th scope="col" className="p-3">
                    {copy('Supplier / Contractor', 'Supplier / Kontratista')}
                  </th>
                  <th scope="col" className="p-3 text-right">
                    {copy('Awards Won', 'Kontrata')}
                  </th>
                  <th scope="col" className="p-3 text-right">
                    {copy('Entities Served', 'Opisina')}
                  </th>
                  <th scope="col" className="p-3 text-right">
                    {copy('Total Contract Value', 'Kinatibuk-ang Kantidad')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {procSummary.topAwardees.map(w => (
                  <tr key={w.awardee}>
                    <td className="p-3 font-medium text-gray-900">
                      <button
                        type="button"
                        onClick={() => {
                          const next = new URLSearchParams(params);
                          next.set('tab', 'awards');
                          next.set('scope', 'all');
                          next.set('q', w.awardee);
                          setPage(1);
                          setParams(next, { replace: true });
                        }}
                        className="text-left text-primary-700 hover:underline"
                      >
                        {w.awardee}
                      </button>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">
                      {fmt(w.awardCount)}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">
                      {fmt(w.entityCount)}
                    </td>
                    <td className="p-3 text-right font-mono font-bold tabular-nums text-primary-900">
                      {fmtPhp(w.totalAwardedPhp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 4: YEARLY TREND */}
        {tab === 'yearly' && (
          <div className="rounded-lg border border-gray-200 bg-surface p-5 space-y-2.5">
            <h2 className="text-base font-bold text-gray-900 mb-3">
              {copy(
                'Siquijor Awarded Contracts by Year (2002–2025)',
                'Mga Gi-award nga Kontrata Matag Tuig (2002–2025)'
              )}
            </h2>
            {[...procSummary.byYear].reverse().map(y => (
              <div
                key={y.year}
                className="grid grid-cols-12 items-center gap-2 text-xs"
              >
                <span className="col-span-2 sm:col-span-1 font-mono font-semibold">
                  {y.year}
                </span>
                <div className="col-span-5 sm:col-span-7 h-3 rounded bg-gray-100 overflow-hidden">
                  <div
                    className="h-3 rounded bg-primary-600"
                    style={{
                      width: `${Math.min(100, ((y.totalAwardedPhp || 0) / maxYearAwarded) * 100)}%`,
                    }}
                  />
                </div>
                <span className="col-span-5 sm:col-span-4 text-right font-mono tabular-nums text-gray-700">
                  {fmtPhp(y.totalAwardedPhp)} ({fmt(y.awardCount)})
                </span>
              </div>
            ))}
          </div>
        )}

        <aside className="mt-8 rounded-lg border border-gray-200 bg-surface p-4 text-xs text-gray-700 space-y-1.5">
          <p className="font-semibold text-gray-900">
            {copy(
              'Source & Deduplication Notes',
              'Tinubdan ug Paagi sa Pag-ihap'
            )}
          </p>
          <p>{procSummary.metadata.caveat}</p>
          <p>
            <a
              href={procSummary.metadata.bettergovDatasetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary-700 underline font-medium"
            >
              BetterGov.ph Dataset 5 (Open PhilGEPS Data)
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
