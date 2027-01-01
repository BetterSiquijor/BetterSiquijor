import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Download,
  ExternalLink,
  HardHat,
  Layers,
  MapPin,
  Search as SearchIcon,
  ShieldAlert,
  Waves,
} from 'lucide-react';
import dpwhSummary from '../../data/derived/dpwh-summary.json';
import { useLanguage } from '../hooks/useLanguage';
import {
  attachSiquijorBaseLayers,
  SIQUIJOR_ISLAND_BOUNDS,
} from '../lib/leafletTiles';
import {
  NOAH_PALETTES,
  NoahCanvasGridLayer,
  type NoahCanvasRenderConfig,
} from '../lib/noahPmTiles';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';
import Report from '../components/Report';

type DpwhProject = {
  contractId: string;
  description: string;
  category: string;
  categoryGroup: string;
  status: string;
  infraYear: number | null;
  municipality: string;
  barangay: string | null;
  barangayPsgc: string | null;
  implementingOffice: string | null;
  contractor: string | null;
  programName: string | null;
  sourceOfFunds: string | null;
  budgetPhp: number | null;
  amountPaidPhp: number | null;
  progressPct: number | null;
  startDate: string | null;
  completionDate: string | null;
  lat: number | null;
  lon: number | null;
  isFloodControl: boolean;
  inFloodControlDashboard: boolean;
  floodControlDashboard?: {
    projectId: string | null;
    typeOfWork: string | null;
    implementingOffice: string | null;
    contractCostPhp: number | null;
    abcPhp: number | null;
  };
};

type NoahPreset = 'off' | 'storm_surge_ssa4' | 'landslide' | 'both';

const fmt = (n: number) => n.toLocaleString('en-PH');
const fmtPhp = (n: number | null) => {
  if (n === null || !Number.isFinite(n)) return '—';
  if (n >= 1e9) return `₱${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `₱${(n / 1e6).toFixed(2)}M`;
  return `₱${Math.round(n).toLocaleString('en-PH')}`;
};

const CAT_COLORS: Record<string, string> = {
  'Flood Control and Drainage': '#0284c7',
  Roads: '#d97706',
  'Buildings and Facilities': '#7c3aed',
  Bridges: '#dc2626',
  'Water Provision and Storage': '#0f766e',
};

function escHtml(s: string) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function noahConfigFor(preset: NoahPreset): NoahCanvasRenderConfig | null {
  if (preset === 'off') return null;
  const enabledSeverities = { 1: true, 2: true, 3: true };
  if (preset === 'storm_surge_ssa4') {
    return {
      layers: [
        { layerId: 'storm_surge_ssa4', colors: NOAH_PALETTES.storm_surge },
      ],
      enabledSeverities,
      opacity: 0.55,
    };
  }
  if (preset === 'landslide') {
    return {
      layers: [{ layerId: 'landslide', colors: NOAH_PALETTES.landslide }],
      enabledSeverities,
      opacity: 0.5,
    };
  }
  return {
    layers: [
      { layerId: 'landslide', colors: NOAH_PALETTES.landslide },
      { layerId: 'storm_surge_ssa4', colors: NOAH_PALETTES.storm_surge },
    ],
    enabledSeverities,
    opacity: 0.5,
  };
}

const PAGE_SIZE = 50;

export default function Projects() {
  const { copy } = useLanguage();
  const [params, setParams] = useSearchParams();
  const [projects, setProjects] = useState<DpwhProject[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [noahPreset, setNoahPreset] = useState<NoahPreset>('off');

  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerGroupRef = useRef<L.LayerGroup | null>(null);
  const noahLayerRef = useRef<NoahCanvasGridLayer | null>(null);

  const municipality = params.get('municipality') || '';
  const category = params.get('category') || '';
  const year = params.get('year') || '';
  const status = params.get('status') || '';
  const floodOnly = params.get('floodOnly') === '1';
  const q = (params.get('q') || '').slice(0, 120);

  useEffect(() => {
    let active = true;
    fetch('/data/dpwh-projects.json')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        if (active) setProjects(data.projects || []);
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

  const filtered = useMemo(() => {
    if (!projects) return [];
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return projects.filter(p => {
      if (municipality && p.municipality !== municipality) return false;
      if (category && p.categoryGroup !== category) return false;
      if (year && String(p.infraYear || '') !== year) return false;
      if (status && p.status !== status) return false;
      if (floodOnly && !p.isFloodControl) return false;
      if (words.length) {
        const hay =
          `${p.contractId} ${p.description} ${p.municipality} ${p.barangay || ''} ${p.contractor || ''} ${p.categoryGroup} ${p.programName || ''}`.toLowerCase();
        if (!words.every(w => hay.includes(w))) return false;
      }
      return true;
    });
  }, [projects, municipality, category, year, status, floodOnly, q]);

  const filteredBudget = useMemo(
    () => filtered.reduce((s, p) => s + (p.budgetPhp || 0), 0),
    [filtered]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;
    const map = L.map(mapElRef.current, {
      scrollWheelZoom: false,
    });
    attachSiquijorBaseLayers(map);
    map.fitBounds(SIQUIJOR_ISLAND_BOUNDS, { padding: [16, 16] });
    markerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerGroupRef.current = null;
      noahLayerRef.current = null;
    };
  }, []);

  // Update NOAH overlay layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (noahLayerRef.current) {
      map.removeLayer(noahLayerRef.current);
      noahLayerRef.current = null;
    }
    const cfg = noahConfigFor(noahPreset);
    if (cfg) {
      const layer = new NoahCanvasGridLayer(cfg);
      layer.addTo(map);
      noahLayerRef.current = layer;
    }
  }, [noahPreset]);

  // Update project markers on map
  useEffect(() => {
    const group = markerGroupRef.current;
    if (!group) return;
    group.clearLayers();
    const mapped = filtered.filter(p => p.lat !== null && p.lon !== null);
    for (const p of mapped) {
      const color = p.isFloodControl
        ? '#0284c7'
        : CAT_COLORS[p.categoryGroup] || '#475569';
      const marker = L.circleMarker([p.lat!, p.lon!], {
        radius: p.inFloodControlDashboard ? 7 : 5,
        color: '#ffffff',
        weight: 1.5,
        fillColor: color,
        fillOpacity: 0.85,
      });
      marker.bindPopup(
        `<div style="max-width:260px;font-size:12px;line-height:1.4">
          <div style="font-weight:700;margin-bottom:2px">${escHtml(p.contractId)} (${p.infraYear ?? '—'})</div>
          <div style="margin-bottom:4px">${escHtml(p.description)}</div>
          <div><strong>${escHtml(p.municipality)}</strong>${p.barangay ? ` · Brgy. ${escHtml(p.barangay)}` : ''}</div>
          <div>Budget: <strong>${escHtml(fmtPhp(p.budgetPhp))}</strong> · ${escHtml(p.status)}</div>
          ${p.contractor ? `<div style="margin-top:2px;color:#475569">${escHtml(p.contractor)}</div>` : ''}
        </div>`
      );
      marker.addTo(group);
    }
  }, [filtered]);

  const visible = filtered.slice(0, page * PAGE_SIZE);
  const years = useMemo(
    () => dpwhSummary.summary.byYear.map(y => y.year).reverse(),
    []
  );
  const categories = useMemo(
    () => dpwhSummary.summary.byCategory.map(c => c.category),
    []
  );
  const municipalities = useMemo(
    () => dpwhSummary.summary.byMunicipality.map(m => m.municipality),
    []
  );
  const statuses = useMemo(
    () => dpwhSummary.summary.byStatus.map(s => s.status),
    []
  );

  return (
    <>
      <SEO
        title={copy(
          'DPWH Infrastructure & Flood Control Projects — Siquijor',
          'Mga Proyekto sa DPWH ug Flood Control — Siquijor'
        )}
        description={copy(
          `Explore ${fmt(dpwhSummary.metadata.projectCount)} Siquijor DPWH roads, bridges, buildings, water supply, and ${fmt(dpwhSummary.metadata.floodControlCount)} flood control projects mapped against Project NOAH hazards.`,
          `Susiha ang ${fmt(dpwhSummary.metadata.projectCount)} ka proyekto sa DPWH sa Siquijor (dalan, tulay, bilding, tubig, ug ${fmt(dpwhSummary.metadata.floodControlCount)} flood control) uban sa mapa sa Project NOAH.`
        )}
      />
      <Section>
        <Breadcrumbs className="mb-5" />
        <Heading>
          {copy(
            'DPWH Infrastructure & Flood Control Projects',
            'Mga Proyekto sa DPWH ug Flood Control sa Siquijor'
          )}
        </Heading>
        <p className="text-gray-700 mb-6 max-w-3xl">
          {copy(
            `Interactive map and searchable database of ${fmt(dpwhSummary.metadata.projectCount)} Siquijor DPWH infrastructure projects (FY ${dpwhSummary.metadata.yearRange[0]}–${dpwhSummary.metadata.yearRange[1]}) from BetterGov.ph Datasets 19 & 2. Toggle Project NOAH hazard zones directly on the map to compare flood-control and road works against landslide and storm-surge exposure.`,
            `Mapa ug database sa ${fmt(dpwhSummary.metadata.projectCount)} ka proyekto sa DPWH sa Siquijor (FY ${dpwhSummary.metadata.yearRange[0]}–${dpwhSummary.metadata.yearRange[1]}) gikan sa BetterGov.ph Datasets 19 ug 2. Pwede nimong i-on ang Project NOAH hazard overlay aron itandi ang mga proyekto sa mga delikadong dapit.`
          )}
        </p>

        {/* KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600 flex items-center gap-1.5">
              <HardHat className="size-4 text-primary-600" aria-hidden="true" />
              {copy('DPWH Projects', 'Mga Proyekto sa DPWH')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {fmt(dpwhSummary.metadata.projectCount)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {fmt(dpwhSummary.metadata.mappedProjectCount)}{' '}
              {copy('geocoded on map', 'naa sa mapa')}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600">
              {copy('Total Contract Budget', 'Kinatibuk-ang Badyet')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums font-mono">
              {fmtPhp(dpwhSummary.metadata.totalBudgetPhp)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              FY {dpwhSummary.metadata.yearRange[0]}–
              {dpwhSummary.metadata.yearRange[1]}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600 flex items-center gap-1.5">
              <Waves className="size-4 text-primary-600" aria-hidden="true" />
              {copy('Flood Control & Shore', 'Flood Control ug Pampang')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {fmt(dpwhSummary.metadata.floodControlCount)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {dpwhSummary.metadata.floodControlDashboardCount}{' '}
              {copy('in Dataset 2 Dashboard', 'sa Dataset 2 Dashboard')}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600 flex items-center gap-1.5">
              <MapPin className="size-4 text-primary-600" aria-hidden="true" />
              {copy('Filtered Selection', 'Gipili nga Proyekto')}
            </p>
            <p className="text-2xl font-bold text-gray-900 mt-1 tabular-nums">
              {projects ? fmt(filtered.length) : '…'}
            </p>
            <p className="text-xs text-gray-600 mt-1 font-mono">
              {projects ? fmtPhp(filteredBudget) : ''}
            </p>
          </div>
        </div>

        {/* Downloads & Quick Links */}
        <div className="flex flex-wrap gap-3 mb-6 text-sm">
          <a
            href="/data/dpwh-projects.csv"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-1.5 font-medium text-primary-700 hover:bg-primary-50"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('Projects CSV', 'Mga Proyekto (CSV)')}
          </a>
          <a
            href="/data/dpwh-projects.geojson"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-1.5 font-medium text-primary-700 hover:bg-primary-50"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('Mapped GeoJSON', 'Mapa (GeoJSON)')}
          </a>
          <Link
            to="/hazards"
            className="inline-flex items-center gap-1.5 rounded-md border border-primary-200 bg-primary-50 px-3 py-1.5 font-medium text-primary-800 hover:underline"
          >
            <ShieldAlert className="size-4" aria-hidden="true" />
            {copy('Project NOAH Hazard Maps', 'Project NOAH Hazard Maps')} →
          </Link>
        </div>

        {/* Filters */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 mb-4">
          <div>
            <label
              htmlFor="dpwh-muni"
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              {copy('Municipality', 'Lungsod')}
            </label>
            <select
              id="dpwh-muni"
              value={municipality}
              onChange={e => update('municipality', e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
            >
              <option value="">{copy('All locations', 'Tanang lugar')}</option>
              {municipalities.map(m => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="dpwh-cat"
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              {copy('Category', 'Kategoriya')}
            </label>
            <select
              id="dpwh-cat"
              value={category}
              onChange={e => update('category', e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
            >
              <option value="">{copy('All categories', 'Tanang klase')}</option>
              {categories.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="dpwh-year"
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              {copy('Infra Year', 'Tuig')}
            </label>
            <select
              id="dpwh-year"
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
              htmlFor="dpwh-status"
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              {copy('Status', 'Status')}
            </label>
            <select
              id="dpwh-status"
              value={status}
              onChange={e => update('status', e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
            >
              <option value="">{copy('All statuses', 'Tanang status')}</option>
              {statuses.map(s => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="dpwh-q"
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              {copy(
                'Search description, contractor, ID',
                'Pangita og proyekto o kontratista'
              )}
            </label>
            <div className="relative">
              <SearchIcon
                className="size-4 absolute left-3 top-2.5 text-gray-500"
                aria-hidden="true"
              />
              <input
                id="dpwh-q"
                type="search"
                value={q}
                onChange={e => update('q', e.target.value)}
                placeholder={copy(
                  'Bridge, seawall, contractor…',
                  'Tulay, seawall…'
                )}
                className="w-full rounded-md border border-gray-300 bg-surface pl-9 pr-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Map Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs">
          <label className="inline-flex items-center gap-2 font-medium text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={floodOnly}
              onChange={e => update('floodOnly', e.target.checked ? '1' : '')}
              className="rounded border-gray-300"
            />
            {copy(
              'Flood control, drainage & shore protection only',
              'Flood control, drainage ug shore protection lang'
            )}
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-semibold text-gray-700 mr-1">
              <Layers className="size-3.5" aria-hidden="true" />
              {copy('NOAH Hazard Overlay:', 'NOAH Overlay:')}
            </span>
            {(
              [
                ['off', 'Off', 'Wala'],
                ['storm_surge_ssa4', 'Storm Surge (SSA 4)', 'Daluyong (SSA 4)'],
                ['landslide', 'Landslide', 'Dahili'],
                ['both', 'Both', 'Pareho'],
              ] as const
            ).map(([id, en, ceb]) => (
              <button
                key={id}
                type="button"
                onClick={() => setNoahPreset(id)}
                className={`rounded border px-2.5 py-1 font-medium transition-colors ${
                  noahPreset === id
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'border-gray-300 bg-surface text-gray-800 hover:bg-primary-50'
                }`}
              >
                {copy(en, ceb)}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Map */}
        <div className="rounded-lg border border-gray-300 overflow-hidden mb-7 bg-surface">
          <div
            ref={mapElRef}
            className="h-[380px] sm:h-[440px] w-full"
            aria-label={copy(
              'Map of Siquijor DPWH infrastructure projects',
              'Mapa sa mga proyekto sa DPWH sa Siquijor'
            )}
          />
          <div className="flex flex-wrap gap-3 px-4 py-2.5 text-xs border-t border-gray-200 text-gray-700">
            {Object.entries(CAT_COLORS).map(([label, hex]) => (
              <span key={label} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block size-2.5 rounded-full"
                  style={{ backgroundColor: hex }}
                />
                {label}
              </span>
            ))}
          </div>
        </div>

        {/* Top Contractors Summary */}
        <details className="rounded-lg border border-gray-200 bg-surface p-4 mb-6">
          <summary className="cursor-pointer text-sm font-bold text-gray-900">
            {copy(
              `Top 15 DPWH Contractors in Siquijor by Total Contract Budget`,
              `Nag-unang 15 ka Kontratista sa DPWH sa Siquijor`
            )}
          </summary>
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-xs text-left">
              <thead className="bg-primary-50 text-gray-900">
                <tr>
                  <th scope="col" className="p-2.5">
                    {copy('Contractor', 'Kontratista')}
                  </th>
                  <th scope="col" className="p-2.5 text-right">
                    {copy('Projects', 'Proyekto')}
                  </th>
                  <th scope="col" className="p-2.5 text-right">
                    {copy('Total Budget', 'Kinatibuk-ang Badyet')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {dpwhSummary.summary.topContractors.slice(0, 15).map(c => (
                  <tr key={c.contractor}>
                    <td className="p-2.5">
                      <button
                        type="button"
                        onClick={() => update('q', c.contractor)}
                        className="text-left text-primary-700 hover:underline font-medium"
                      >
                        {c.contractor}
                      </button>
                    </td>
                    <td className="p-2.5 text-right font-mono tabular-nums">
                      {fmt(c.count)}
                    </td>
                    <td className="p-2.5 text-right font-mono font-bold tabular-nums text-primary-900">
                      {fmtPhp(c.budgetPhp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>

        {/* Projects Table */}
        {loadError ? (
          <p className="rounded-lg border border-danger-200 bg-danger-50 p-4 text-sm text-danger-800">
            {copy(
              'Could not load DPWH projects.',
              'Wala makarga ang mga proyekto sa DPWH.'
            )}{' '}
            ({loadError})
          </p>
        ) : !projects ? (
          <p role="status" className="text-sm text-gray-600 py-6">
            {copy(
              'Loading 762 Siquijor DPWH projects…',
              'Gikarga ang 762 ka proyekto sa DPWH…'
            )}
          </p>
        ) : (
          <>
            <p role="status" className="text-sm text-gray-700 mb-3">
              {copy(
                `Showing ${fmt(visible.length)} of ${fmt(filtered.length)} matching projects.`,
                `Nagpakita og ${fmt(visible.length)} sa ${fmt(filtered.length)} ka proyekto.`
              )}
            </p>
            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-surface">
              <table className="w-full text-xs text-left">
                <thead className="bg-primary-50 text-gray-900">
                  <tr>
                    <th scope="col" className="p-3">
                      {copy('Contract & Year', 'Kontrata ug Tuig')}
                    </th>
                    <th scope="col" className="p-3">
                      {copy('Project & Location', 'Proyekto ug Lokasyon')}
                    </th>
                    <th scope="col" className="p-3">
                      {copy('Contractor', 'Kontratista')}
                    </th>
                    <th scope="col" className="p-3 text-right">
                      {copy('Budget', 'Badyet')}
                    </th>
                    <th scope="col" className="p-3">
                      {copy('Status', 'Status')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {visible.map(p => (
                    <tr key={p.contractId}>
                      <td className="p-3 align-top font-mono whitespace-nowrap">
                        <span className="font-bold text-gray-900 block">
                          {p.contractId}
                        </span>
                        <span className="text-gray-600">
                          FY {p.infraYear ?? '—'}
                        </span>
                      </td>
                      <td className="p-3 align-top">
                        <span className="text-gray-900 font-medium block">
                          {p.description}
                        </span>
                        <div className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
                          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-gray-800">
                            {p.municipality}
                            {p.barangay ? ` · Brgy. ${p.barangay}` : ''}
                          </span>
                          <span className="rounded bg-primary-50 px-1.5 py-0.5 text-primary-800">
                            {p.categoryGroup}
                          </span>
                          {p.inFloodControlDashboard && (
                            <span className="rounded border border-primary-300 bg-primary-50 px-1.5 py-0.5 font-semibold text-primary-900">
                              Dataset 2 Flood Control
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 align-top text-gray-700">
                        {p.contractor || '—'}
                      </td>
                      <td className="p-3 align-top text-right font-mono font-bold tabular-nums whitespace-nowrap text-primary-900">
                        {fmtPhp(p.budgetPhp)}
                      </td>
                      <td className="p-3 align-top whitespace-nowrap">
                        <span className="font-semibold text-gray-900 block">
                          {p.status}
                        </span>
                        {p.progressPct !== null && (
                          <span className="font-mono text-gray-600">
                            {p.progressPct}%
                          </span>
                        )}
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
            {copy('Sources & Methodology', 'Mga Tinubdan ug Pamaagi')}
          </p>
          <p>{dpwhSummary.metadata.caveat}</p>
          <p className="flex flex-wrap gap-4 pt-1">
            <a
              href="https://data.bettergov.ph/datasets/19"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary-700 underline font-medium"
            >
              BetterGov.ph Dataset 19 (DPWH Transparency)
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
            <a
              href="https://data.bettergov.ph/datasets/2"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary-700 underline font-medium"
            >
              BetterGov.ph Dataset 2 (Flood Control Dashboard)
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
