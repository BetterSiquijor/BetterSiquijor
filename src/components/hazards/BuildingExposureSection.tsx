import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Building2, Download, Search as SearchIcon } from 'lucide-react';
import bldgExposure from '../../../data/hazards/siquijor_building_exposure.json';
import { useLanguage } from '../../hooks/useLanguage';
import { Heading } from '../ui/Heading';

const fmt = (n: number) => n.toLocaleString('en-PH');

export default function BuildingExposureSection() {
  const { copy } = useLanguage();
  const [municipality, setMunicipality] = useState('');
  const [q, setQ] = useState('');
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return bldgExposure.byBarangay.filter(
      b =>
        b.totalBuildings > 0 &&
        (!municipality || b.municipality === municipality) &&
        words.every(w =>
          `${b.barangay} ${b.municipality} ${b.psgc}`.toLowerCase().includes(w)
        )
    );
  }, [municipality, q]);

  const rows = showAll ? filtered : filtered.slice(0, 20);

  return (
    <section className="mt-10 border-t border-gray-300 pt-8 space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="mb-0 flex items-center gap-2">
          <Building2
            className="w-6 h-6 text-primary-600 shrink-0"
            aria-hidden="true"
          />
          {copy(
            `Building-Level Hazard Exposure (${fmt(bldgExposure.province.totalBuildings)} OSM Buildings)`,
            `Exposure sa mga Bilding sa Peligro (${fmt(bldgExposure.province.totalBuildings)} ka Bilding sa OSM)`
          )}
        </Heading>
        <Link
          to="/projects?floodOnly=1"
          className="text-sm font-semibold text-primary-700 underline"
        >
          {copy(
            'Compare with DPWH Flood Control Projects →',
            'Itandi sa mga Proyekto sa Flood Control sa DPWH →'
          )}
        </Link>
      </div>

      <p className="text-sm text-gray-700 max-w-4xl">
        {copy(
          `Computed by intersecting ${fmt(bldgExposure.province.totalBuildings)} OpenStreetMap building centroids (BetterGov.ph Dataset 40) against Project NOAH z14 landslide and Storm Surge Advisory polygons (Dataset 22) and Dataset 23 barangay boundaries. Across Siquijor, ${fmt(bldgExposure.province.anyHazard)} mapped buildings (${bldgExposure.province.pctAnyHazard}%) fall inside mapped hazard zones: ${fmt(bldgExposure.province.landslideAny)} in landslide zones (${fmt(bldgExposure.province.landslideHigh)} high) and ${fmt(bldgExposure.province.ssa4)} in SSA 4 storm surge.`,
          `Gikwenta pinaagi sa pagtandi sa ${fmt(bldgExposure.province.totalBuildings)} ka bilding sa OpenStreetMap (BetterGov.ph Dataset 40) sa mga mapa sa Project NOAH (Dataset 22) ug utlanan sa barangay (Dataset 23). ${fmt(bldgExposure.province.anyHazard)} ka namapa nga bilding (${bldgExposure.province.pctAnyHazard}%) anaa sa hazard zone: ${fmt(bldgExposure.province.landslideAny)} sa landslide (${fmt(bldgExposure.province.landslideHigh)} taas) ug ${fmt(bldgExposure.province.ssa4)} sa SSA 4 storm surge.`
        )}
      </p>

      <div className="rounded-lg border border-warning-200 bg-warning-50 p-3.5 text-xs text-warning-900">
        <strong>{copy('Coverage caveat:', 'Limitasyon sa datos:')}</strong>{' '}
        {bldgExposure.metadata.caveat}
      </div>

      {/* Municipality Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {bldgExposure.byMunicipality.map(m => (
          <button
            key={m.slug}
            type="button"
            onClick={() =>
              setMunicipality(
                municipality === m.municipality ? '' : m.municipality
              )
            }
            className={`text-left rounded-lg border p-3.5 text-xs transition-colors ${
              municipality === m.municipality
                ? 'border-primary-600 bg-primary-50'
                : 'border-gray-200 bg-surface hover:border-primary-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-gray-900 text-sm">
                {m.municipality}
              </span>
              <span className="font-mono font-semibold text-primary-900">
                {m.pctAnyHazard}% {copy('exposed', 'exposed')}
              </span>
            </div>
            <p className="mt-1 text-gray-700 font-mono">
              {fmt(m.anyHazard)} / {fmt(m.totalBuildings)}{' '}
              {copy('OSM buildings', 'bilding sa OSM')}
            </p>
            <p className="mt-1 text-gray-600 font-mono">
              {copy('High landslide:', 'Taas dahili:')} {fmt(m.landslideHigh)} ·{' '}
              SSA 4: {fmt(m.ssa4)}
            </p>
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label
            htmlFor="bldg-exp-muni"
            className="block text-xs font-semibold text-gray-700 mb-1"
          >
            {copy('Municipality', 'Lungsod')}
          </label>
          <select
            id="bldg-exp-muni"
            value={municipality}
            onChange={e => setMunicipality(e.target.value)}
            className="rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
          >
            <option value="">
              {copy('All 6 municipalities', 'Tanang 6 ka lungsod')}
            </option>
            {bldgExposure.byMunicipality.map(m => (
              <option key={m.slug} value={m.municipality}>
                {m.municipality}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[200px] max-w-sm">
          <label
            htmlFor="bldg-exp-q"
            className="block text-xs font-semibold text-gray-700 mb-1"
          >
            {copy('Filter barangay', 'Pangita og barangay')}
          </label>
          <div className="relative">
            <SearchIcon
              className="size-4 absolute left-3 top-2.5 text-gray-500"
              aria-hidden="true"
            />
            <input
              id="bldg-exp-q"
              type="search"
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder={copy(
                'Tigbawan, Catamboan, San Juan…',
                'Tigbawan, Catamboan…'
              )}
              className="w-full rounded-md border border-gray-300 bg-surface pl-9 pr-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <a
            href="/data/noah-building-exposure.csv"
            download
            className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-surface px-3 py-2 font-medium text-primary-700 hover:bg-primary-50"
          >
            <Download className="size-3.5" aria-hidden="true" />
            {copy('Building exposure CSV', 'Building exposure (CSV)')}
          </a>
        </div>
      </div>

      {/* Barangay Exposure Table */}
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-surface">
        <table className="w-full text-xs text-left">
          <thead className="bg-primary-50 text-gray-900">
            <tr>
              <th scope="col" className="p-3">
                {copy('Barangay', 'Barangay')}
              </th>
              <th scope="col" className="p-3 text-right">
                {copy('Mapped Buildings', 'Bilding sa OSM')}
              </th>
              <th scope="col" className="p-3 text-right">
                {copy('Any NOAH Zone', 'Bisan Unsang Zone')}
              </th>
              <th scope="col" className="p-3 text-right">
                {copy('High Landslide', 'Taas Dahili')}
              </th>
              <th scope="col" className="p-3 text-right">
                {copy('SSA 1', 'SSA 1')}
              </th>
              <th scope="col" className="p-3 text-right">
                {copy('SSA 4', 'SSA 4')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 tabular-nums">
            {rows.map(b => (
              <tr key={b.psgc}>
                <td className="p-3">
                  <Link
                    to={`/barangays?municipality=${encodeURIComponent(b.municipality)}&barangay=${encodeURIComponent(b.psgc)}`}
                    className="font-semibold text-primary-700 hover:underline"
                  >
                    {b.barangay}
                  </Link>
                  <span className="text-gray-600 ml-1.5">{b.municipality}</span>
                </td>
                <td className="p-3 text-right font-mono">
                  {fmt(b.totalBuildings)}
                </td>
                <td className="p-3 text-right font-mono font-bold text-gray-900">
                  {fmt(b.anyHazard)} ({b.pctAnyHazard}%)
                </td>
                <td className="p-3 text-right font-mono">
                  {fmt(b.landslideHigh)}
                </td>
                <td className="p-3 text-right font-mono">{fmt(b.ssa1)}</td>
                <td className="p-3 text-right font-mono font-semibold text-primary-900">
                  {fmt(b.ssa4)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length > 20 && (
        <button
          type="button"
          onClick={() => setShowAll(s => !s)}
          className="text-sm font-semibold text-primary-700 underline"
        >
          {showAll
            ? copy('Show top 20 barangays', 'Ipakita ang top 20 lang')
            : copy(
                `Show all ${filtered.length} barangays with mapped buildings`,
                `Ipakita tanang ${filtered.length} ka barangay`
              )}
        </button>
      )}
    </section>
  );
}
