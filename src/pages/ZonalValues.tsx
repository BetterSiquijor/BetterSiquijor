import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Download,
  ExternalLink,
  MapPin,
  Search as SearchIcon,
} from 'lucide-react';
import zonalSummary from '../../data/derived/zonal-summary.json';
import census from '../../data/records/census.json';
import { useLanguage } from '../hooks/useLanguage';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';
import Report from '../components/Report';

type ZonalEntry = {
  municipality: string;
  municipalityCode: string | null;
  barangayCode: string | null;
  barangayName: string | null;
  zoneLabel: string | null;
  barangayMatch: string | null;
  street: string | null;
  vicinity: string | null;
  classification: string | null;
  landGroup: string;
  valuePhpPerSqm: number;
  rdo: string | null;
  departmentOrder: string | null;
  sourceAttachmentUrl: string | null;
};

const fmt = (n: number) => n.toLocaleString('en-PH');
const fmtSqm = (n: number | null | undefined) =>
  n == null
    ? '—'
    : `₱${n.toLocaleString('en-PH', { maximumFractionDigits: 2 })}`;

const PAGE_SIZE = 60;

export default function ZonalValues() {
  const { copy } = useLanguage();
  const [params, setParams] = useSearchParams();
  const [entries, setEntries] = useState<ZonalEntry[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const municipality = params.get('municipality') || '';
  const barangay = params.get('barangay') || '';
  const group = params.get('group') || '';
  const q = (params.get('q') || '').slice(0, 120);

  useEffect(() => {
    let active = true;
    fetch('/data/zonal-values.json')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        if (active) setEntries(data.entries || []);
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
    if (key === 'municipality') next.delete('barangay');
    if (val) next.set(key, val);
    else next.delete(key);
    setPage(1);
    setParams(next, { replace: true });
  }

  const availableBarangays = useMemo(() => {
    const list = census.municipalities
      .filter(m => !municipality || m.name === municipality)
      .flatMap(m =>
        m.barangays.map(b => ({
          psgc: b.psgc,
          name: b.name,
          municipality: m.name,
        }))
      );
    return list;
  }, [municipality]);

  const filtered = useMemo(() => {
    if (!entries) return [];
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const brgyLower = barangay.toLowerCase();
    return entries.filter(e => {
      if (municipality && e.municipality !== municipality) return false;
      if (group && e.landGroup !== group) return false;
      if (barangay) {
        const matchCode = e.barangayCode === barangay;
        const matchName =
          (e.barangayName || '').toLowerCase() === brgyLower ||
          (e.zoneLabel || '').toLowerCase().includes(brgyLower);
        if (!matchCode && !matchName) return false;
      }
      if (words.length) {
        const hay =
          `${e.municipality} ${e.barangayName || ''} ${e.zoneLabel || ''} ${e.street || ''} ${e.vicinity || ''} ${e.classification || ''} ${e.landGroup}`.toLowerCase();
        if (!words.every(w => hay.includes(w))) return false;
      }
      return true;
    });
  }, [entries, municipality, barangay, group, q]);

  const visible = filtered.slice(0, page * PAGE_SIZE);
  const landGroups = Object.keys(zonalSummary.metadata.landGroupCounts);

  return (
    <>
      <SEO
        title={copy(
          'BIR Land Zonal Values Lookup — Siquijor Province',
          'BIR Land Zonal Values sa Yuta — Probinsya sa Siquijor'
        )}
        description={copy(
          `Search ${fmt(zonalSummary.metadata.entryCount)} in-force BIR RDO 79 land zonal valuation rows across all 6 Siquijor municipalities and 127 PSGC-matched barangays.`,
          `Pangita sa ${fmt(zonalSummary.metadata.entryCount)} ka rekord sa BIR RDO 79 zonal value sa yuta sa tanang 6 ka lungsod ug 127 ka barangay sa Siquijor.`
        )}
      />
      <Section>
        <Breadcrumbs className="mb-5" />
        <Heading>
          {copy(
            'BIR Land Zonal Values (Siquijor)',
            'BIR Zonal Values sa Yuta (Siquijor)'
          )}
        </Heading>
        <p className="text-gray-700 mb-6 max-w-3xl">
          {copy(
            `Search ${fmt(zonalSummary.metadata.entryCount)} in-force Bureau of Internal Revenue (RDO 79 — Dumaguete City) land valuations in PHP per square meter across all 6 municipalities (${zonalSummary.metadata.departmentOrders.join(', ')}).`,
            `Pangita sa ${fmt(zonalSummary.metadata.entryCount)} ka opisyal nga BIR RDO 79 zonal value (₱ matag metro kwadrado) sa tanang unom ka lungsod sa Siquijor (${zonalSummary.metadata.departmentOrders.join(', ')}).`
          )}
        </p>

        {/* Municipality Summary Cards */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mb-7">
          {zonalSummary.byMunicipality.map(m => (
            <button
              key={m.municipality}
              type="button"
              onClick={() =>
                update(
                  'municipality',
                  municipality === m.municipality ? '' : m.municipality
                )
              }
              className={`text-left rounded-lg border p-4 transition-colors ${
                municipality === m.municipality
                  ? 'border-primary-600 bg-primary-50'
                  : 'border-gray-200 bg-surface hover:border-primary-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-gray-900">{m.municipality}</h2>
                <span className="text-xs font-mono text-gray-600">
                  {fmt(m.entryCount)} {copy('rows', 'linya')}
                </span>
              </div>
              <dl className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <dt className="text-gray-600">
                    {copy('Residential', 'Balay')}
                  </dt>
                  <dd className="font-mono font-semibold text-gray-900">
                    {fmtSqm(m.residential?.median)}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-600">
                    {copy('Commercial', 'Komersyal')}
                  </dt>
                  <dd className="font-mono font-semibold text-gray-900">
                    {fmtSqm(m.commercial?.median)}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-600">
                    {copy('Agricultural', 'Uma')}
                  </dt>
                  <dd className="font-mono font-semibold text-gray-900">
                    {fmtSqm(m.agricultural?.median)}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 text-[11px] text-gray-600">
                {copy('Median / sqm · Max:', 'Median / sqm · Kinatas-an:')}{' '}
                <strong className="font-mono">{fmtSqm(m.overall?.max)}</strong>
              </p>
            </button>
          ))}
        </div>

        {/* Downloads */}
        <div className="flex flex-wrap gap-3 mb-6 text-sm">
          <a
            href="/data/zonal-values.csv"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-1.5 font-medium text-primary-700 hover:bg-primary-50"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('Download all 4,584 rows (CSV)', 'I-download tanan (CSV)')}
          </a>
          <a
            href="/data/zonal-values.json"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-1.5 font-medium text-primary-700 hover:bg-primary-50"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('Download JSON', 'I-download (JSON)')}
          </a>
          <Link
            to="/barangays"
            className="inline-flex items-center gap-1.5 rounded-md border border-primary-200 bg-primary-50 px-3 py-1.5 font-medium text-primary-800 hover:underline"
          >
            <MapPin className="size-4" aria-hidden="true" />
            {copy('Browse by Barangay Hub', 'Tan-awa sa Barangay Hub')} →
          </Link>
        </div>

        {/* Filters */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-5">
          <div>
            <label
              htmlFor="zonal-muni"
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              {copy('Municipality', 'Lungsod')}
            </label>
            <select
              id="zonal-muni"
              value={municipality}
              onChange={e => update('municipality', e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
            >
              <option value="">
                {copy('All 6 municipalities', 'Tanang 6 ka lungsod')}
              </option>
              {census.municipalities.map(m => (
                <option key={m.slug} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="zonal-brgy"
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              {copy('Barangay', 'Barangay')}
            </label>
            <select
              id="zonal-brgy"
              value={barangay}
              onChange={e => update('barangay', e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
            >
              <option value="">
                {copy('All barangays & zones', 'Tanang barangay ug sona')}
              </option>
              {availableBarangays.map(b => (
                <option key={b.psgc} value={b.psgc}>
                  {municipality ? b.name : `${b.name} (${b.municipality})`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="zonal-group"
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              {copy('Land Use Group', 'Klase sa Yuta')}
            </label>
            <select
              id="zonal-group"
              value={group}
              onChange={e => update('group', e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
            >
              <option value="">
                {copy('All land groups', 'Tanang klase')}
              </option>
              {landGroups.map(g => (
                <option key={g} value={g}>
                  {g[0].toUpperCase() + g.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="zonal-q"
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              {copy('Street, vicinity or code', 'Dalan, lugar o code')}
            </label>
            <div className="relative">
              <SearchIcon
                className="size-4 absolute left-3 top-2.5 text-gray-500"
                aria-hidden="true"
              />
              <input
                id="zonal-q"
                type="search"
                value={q}
                onChange={e => update('q', e.target.value)}
                placeholder={copy(
                  'Poblacion, National Road, RR…',
                  'Poblacion, National Road, RR…'
                )}
                className="w-full rounded-md border border-gray-300 bg-surface pl-9 pr-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Results Table */}
        {loadError ? (
          <p className="rounded-lg border border-danger-200 bg-danger-50 p-4 text-sm text-danger-800">
            {copy(
              'Could not load full BIR zonal values file.',
              'Wala makarga ang file sa BIR zonal values.'
            )}{' '}
            ({loadError})
          </p>
        ) : !entries ? (
          <p role="status" className="text-sm text-gray-600 py-6">
            {copy(
              'Loading 4,584 BIR zonal valuation rows…',
              'Gikarga ang 4,584 ka rekord…'
            )}
          </p>
        ) : (
          <>
            <p role="status" className="text-sm text-gray-700 mb-3">
              {copy(
                `Showing ${fmt(visible.length)} of ${fmt(filtered.length)} matching valuation rows (sorted highest ₱/sqm first).`,
                `Nagpakita og ${fmt(visible.length)} sa ${fmt(filtered.length)} ka rekord (pinakataas nga ₱/sqm una).`
              )}
            </p>
            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-surface">
              <table className="w-full text-xs text-left">
                <thead className="bg-primary-50 text-gray-900">
                  <tr>
                    <th scope="col" className="p-3">
                      {copy(
                        'Municipality & Barangay / Zone',
                        'Lungsod ug Barangay / Sona'
                      )}
                    </th>
                    <th scope="col" className="p-3">
                      {copy('Street / Vicinity', 'Dalan / Duol nga Lugar')}
                    </th>
                    <th scope="col" className="p-3">
                      {copy('Class', 'Klase')}
                    </th>
                    <th scope="col" className="p-3 text-right">
                      {copy('Value / sqm', 'Balor / sqm')}
                    </th>
                    <th scope="col" className="p-3">
                      {copy('Dept. Order', 'Dept. Order')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {visible.map((e, idx) => (
                    <tr key={`${e.municipality}-${e.zoneLabel}-${idx}`}>
                      <td className="p-3 align-top">
                        <span className="font-semibold text-gray-900 block">
                          {e.barangayName || e.zoneLabel || '—'}
                        </span>
                        <span className="text-gray-600">{e.municipality}</span>
                        {!e.barangayCode && (
                          <span className="ml-1.5 inline-block rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-700">
                            {copy('Combined zone', 'Hiniusang sona')}
                          </span>
                        )}
                      </td>
                      <td className="p-3 align-top text-gray-800">
                        <div>
                          {e.street ||
                            copy('All streets / general', 'Tanang dalan')}
                        </div>
                        {e.vicinity && (
                          <div className="text-gray-600 mt-0.5">
                            {e.vicinity}
                          </div>
                        )}
                      </td>
                      <td className="p-3 align-top whitespace-nowrap">
                        <span className="font-mono font-semibold text-gray-900">
                          {e.classification || '—'}
                        </span>
                        <span className="block capitalize text-gray-600">
                          {e.landGroup}
                        </span>
                      </td>
                      <td className="p-3 align-top text-right font-mono font-bold text-primary-900 whitespace-nowrap tabular-nums">
                        {fmtSqm(e.valuePhpPerSqm)}
                      </td>
                      <td className="p-3 align-top font-mono text-gray-700 whitespace-nowrap">
                        {e.departmentOrder || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {visible.length < filtered.length && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => setPage(p => p + 1)}
                  className="rounded-md border border-primary-300 bg-primary-50 px-4 py-2 text-sm font-medium text-primary-800 hover:bg-primary-100"
                >
                  {copy(
                    `Load more (${fmt(filtered.length - visible.length)} remaining)`,
                    `Ipakita ang dugang (${fmt(filtered.length - visible.length)} nahibilin)`
                  )}
                </button>
              </div>
            )}
          </>
        )}

        <aside className="mt-8 rounded-lg border border-gray-200 bg-surface p-4 text-xs text-gray-700 space-y-1.5">
          <p className="font-semibold text-gray-900">
            {copy(
              'Source & Tax Verification Notice',
              'Tinubdan ug Pahinumdom sa Buhis'
            )}
          </p>
          <p>{zonalSummary.metadata.caveat}</p>
          <p>
            <a
              href={zonalSummary.metadata.bettergovDatasetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary-700 underline font-medium"
            >
              BetterGov.ph Dataset 17 (BIR Zonal Values)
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
