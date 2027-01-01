import { useClock } from '../hooks/useClock';
import { ALL_UPDATES, advisoryPeriod, periodLabel } from '../lib/updates';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Layers,
  Map as MapIcon,
  MapPin,
  Mountain,
  Route,
  ShieldAlert,
  Wind,
} from 'lucide-react';
import facilitiesData from '../../data/records/facilities.json';
import facilityOsm from '../../data/records/facility-osm.json';
import schoolData from '../../data/derived/schools.json';
import educationOsm from '../../data/derived/education-osm.json';
import waterwaysOsm from '../../data/derived/waterways-osm.json';
import poiSummary from '../../data/derived/points-of-interest-osm.json';
import osmLayers from '../../data/derived/osm-layers.json';
import dpwhSummary from '../../data/derived/dpwh-summary.json';
import { UPDATE_LOCATIONS } from '../lib/updateMaps';
import { googleDirectionsUrl } from '../lib/geo';
import {
  formatPoiSubtype,
  loadSiquijorPois,
  POI_TAG_META,
  type PoiTagKey,
} from '../lib/poiOsm';
import { useLanguage } from '../hooks/useLanguage';
import { useHomeArea } from '../hooks/useHomeArea';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';
import FacilityMap, {
  type BoundaryOverlayMode,
  type FacilityMapPin,
  type TyphoonOverlayPreset,
} from '../components/maps/FacilityMap';
import {
  NOAH_PALETTES,
  type NoahCanvasRenderConfig,
  type NoahLayerId,
} from '../lib/noahPmTiles';

type NoahOverlayPreset =
  | 'off'
  | 'combined'
  | 'landslide'
  | 'storm_surge_ssa1'
  | 'storm_surge_ssa2'
  | 'storm_surge_ssa3'
  | 'storm_surge_ssa4';

type LayerId =
  | 'advisories'
  | 'health'
  | 'safety'
  | 'gateways'
  | 'schools'
  | 'waterways'
  | 'poi'
  | 'financial'
  | 'cultural'
  | 'healthOsm'
  | 'dpwh';

type OsmCoord = {
  lat: number;
  lon: number;
  osmId: string;
  osmName: string;
  osmUrl: string;
  googleMapsUrl: string;
};

type DpwhGeoJson = {
  features: Array<{
    properties: {
      contractId: string;
      infraYear: number | null;
      municipality: string | null;
      barangay: string | null;
      category: string | null;
      status: string | null;
      budgetPhp: number | null;
      contractor: string | null;
      isFloodControl: boolean;
      description: string | null;
    };
    geometry: {
      type: 'Point';
      coordinates: [number, number];
    };
  }>;
};

const MUNICIPALITIES = [
  'Enrique Villanueva',
  'Larena',
  'Lazi',
  'Maria',
  'San Juan',
  'Siquijor',
];

const LAYER_META: {
  id: LayerId;
  en: string;
  ceb: string;
  color: string;
  to: string;
}[] = [
  {
    id: 'advisories',
    en: 'Advisories & updates',
    ceb: 'Mga pahibalo ug balita',
    color: '#e11d48',
    to: '/updates',
  },
  {
    id: 'health',
    en: 'Hospitals & RHUs',
    ceb: 'Mga ospital ug RHU',
    color: '#0f766e',
    to: '/services/health/hospitals',
  },
  {
    id: 'safety',
    en: 'Police & Fire',
    ceb: 'Pulis ug Bombero',
    color: '#dc2626',
    to: '/services/public-safety/police-stations',
  },
  {
    id: 'gateways',
    en: 'Ports & Airport',
    ceb: 'Pantalan ug Tugpahanan',
    color: '#b45309',
    to: '/gateways',
  },
  {
    id: 'schools',
    en: 'Schools (OSM)',
    ceb: 'Mga eskwelahan (OSM)',
    color: '#7c3aed',
    to: '/services/education/find-school',
  },
  {
    id: 'waterways',
    en: 'Named Waterways & Falls',
    ceb: 'Mga suba ug busay',
    color: '#0284c7',
    to: '/waterways',
  },
  {
    id: 'poi',
    en: 'Points of Interest (OSM + Local)',
    ceb: 'Mga Lugar ug POI (OSM + Lokal)',
    color: '#9333ea',
    to: '/places',
  },
  {
    id: 'financial',
    en: 'Banks & ATMs (OSM)',
    ceb: 'Mga Bangko ug ATM (OSM)',
    color: '#16a34a',
    to: '/essentials',
  },
  {
    id: 'cultural',
    en: 'Cultural & Heritage (OSM)',
    ceb: 'Kultura ug Kabilin (OSM)',
    color: '#db2777',
    to: '/places',
  },
  {
    id: 'healthOsm',
    en: 'Clinics, Pharmacies & BHS (OSM)',
    ceb: 'Klinika, Botika ug BHS (OSM)',
    color: '#0d9488',
    to: '/services/health/rural-health-units',
  },
  {
    id: 'dpwh',
    en: 'DPWH Projects (2016–2025)',
    ceb: 'Mga Proyekto sa DPWH (2016–2025)',
    color: '#ea580c',
    to: '/projects',
  },
];

const osmById = facilityOsm.byId as Record<string, OsmCoord>;
const schoolsOsmById = educationOsm.schoolsById as Record<
  string,
  {
    lat: number;
    lon: number;
    osmId: string;
    osmName: string;
    osmUrl: string;
    googleMapsUrl: string;
  }
>;

function formatTagLabel(value: string | null | undefined, fallback: string) {
  if (!value) return fallback;
  return value.replace(/_/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase());
}

function buildAllLayerPins(): Record<LayerId, FacilityMapPin[]> {
  const health: FacilityMapPin[] = [];
  const safety: FacilityMapPin[] = [];
  const gateways: FacilityMapPin[] = [];

  const facilityById = new Map(facilitiesData.facilities.map(f => [f.id, f]));

  const inferTown = (id: string) => {
    const f = facilityById.get(id);
    if (f) return f.municipality;
    if (id.includes('enrique-villanueva')) return 'Enrique Villanueva';
    if (id.includes('san-juan')) return 'San Juan';
    if (id.includes('larena')) return 'Larena';
    if (id.includes('lazi')) return 'Lazi';
    if (id.includes('maria')) return 'Maria';
    return 'Siquijor';
  };

  for (const [id, coord] of Object.entries(osmById)) {
    const rec = facilityById.get(id);
    const municipality = inferTown(id);
    if (id.includes('hospital') || id.startsWith('rhu-')) {
      health.push({
        id: `health-${id}`,
        targetId: id,
        name: rec?.name || coord.osmName,
        municipality,
        badgeLabel: id.startsWith('rhu-') ? 'Rural Health Unit' : 'Hospital',
        subtitle: rec?.address || `${municipality}, Siquijor`,
        color: '#0f766e',
        ...coord,
      });
    } else if (id.includes('police') || id.startsWith('fire-')) {
      safety.push({
        id: `safety-${id}`,
        targetId: id,
        name: rec?.name || coord.osmName,
        municipality,
        badgeLabel: id.startsWith('fire-') ? 'Fire Station (BFP)' : 'Police',
        subtitle: rec?.address || `${municipality}, Siquijor`,
        color: '#dc2626',
        ...coord,
      });
    } else if (id.startsWith('port-') || id.startsWith('airport-')) {
      gateways.push({
        id: `gateway-${id}`,
        targetId: id,
        name: rec?.name || coord.osmName,
        municipality,
        badgeLabel: id.startsWith('airport-') ? 'Airport (IQR)' : 'Seaport',
        subtitle: rec?.address || `${municipality}, Siquijor`,
        color: '#b45309',
        ...coord,
      });
    }
  }

  const schools: FacilityMapPin[] = [];
  for (const s of schoolData.schools) {
    const coord = schoolsOsmById[s.id];
    if (!coord) continue;
    schools.push({
      id: `school-${s.id}`,
      targetId: s.id,
      name: s.name,
      municipality: s.municipality,
      badgeLabel: `${s.sector} · ${s.levels.join(' / ')}`,
      subtitle: `${s.barangay ? `Barangay ${s.barangay}, ` : ''}${s.municipality}`,
      color: '#7c3aed',
      lat: coord.lat,
      lon: coord.lon,
      osmId: coord.osmId,
      osmName: coord.osmName,
      osmUrl: coord.osmUrl,
      googleMapsUrl: coord.googleMapsUrl,
    });
  }

  const waterways: FacilityMapPin[] = waterwaysOsm.namedFeatures.map(w => ({
    id: `water-${w.id}`,
    targetId: w.id,
    name: w.name,
    municipality: w.municipality || 'Siquijor',
    badgeLabel: w.category,
    subtitle: `${w.barangay ? `Barangay ${w.barangay}, ` : ''}${w.municipality || 'Siquijor'}`,
    color: '#0284c7',
    lat: w.lat,
    lon: w.lon,
    osmId: w.osmId,
    osmName: w.name,
    osmUrl: w.osmUrl,
    googleMapsUrl: w.googleMapsUrl,
  }));

  const financial: FacilityMapPin[] = osmLayers.financialServices.items.map(
    item => {
      const kind = formatTagLabel(item.amenity, 'Financial service');
      const displayName =
        item.name || (item.operator ? `${item.operator} (${kind})` : kind);
      return {
        id: `fin-${item.id}`,
        targetId: item.id,
        name: displayName,
        municipality: item.municipality || 'Siquijor',
        badgeLabel: `${kind} · HOTOSM`,
        subtitle: `${item.barangay ? `Barangay ${item.barangay}, ` : ''}${item.municipality || 'Siquijor'}${item.operator && item.name ? ` · ${item.operator}` : ''}`,
        color: '#16a34a',
        lat: item.lat,
        lon: item.lon,
        osmId: item.id,
        osmName: displayName,
        osmUrl: item.osmUrl,
        googleMapsUrl: googleDirectionsUrl(item.lat, item.lon),
      };
    }
  );

  const cultural: FacilityMapPin[] = osmLayers.culturalPlaces.items.map(
    item => {
      const kind = formatTagLabel(
        item.historic || item.tourism || item.amenity,
        'Cultural site'
      );
      const displayName = item.name || `${kind} (unnamed in OSM)`;
      return {
        id: `cult-${item.id}`,
        targetId: item.id,
        name: displayName,
        municipality: item.municipality || 'Siquijor',
        badgeLabel: `${kind} · HOTOSM`,
        subtitle: `${item.barangay ? `Barangay ${item.barangay}, ` : ''}${item.municipality || 'Siquijor'}`,
        color: '#db2777',
        lat: item.lat,
        lon: item.lon,
        osmId: item.id,
        osmName: displayName,
        osmUrl: item.osmUrl,
        googleMapsUrl: googleDirectionsUrl(item.lat, item.lon),
      };
    }
  );

  const healthOsm: FacilityMapPin[] = osmLayers.healthFacilities.items.map(
    item => {
      const kind = formatTagLabel(
        item.healthcare || item.amenity,
        'Health facility'
      );
      const displayName = item.name || `${kind} (unnamed in OSM)`;
      return {
        id: `hosm-${item.id}`,
        targetId: item.id,
        name: displayName,
        municipality: item.municipality || 'Siquijor',
        badgeLabel: `${kind} · HOTOSM`,
        subtitle: `${item.barangay ? `Barangay ${item.barangay}, ` : ''}${item.municipality || 'Siquijor'}${item.healthcareSpeciality ? ` · ${item.healthcareSpeciality}` : ''}`,
        color: '#0d9488',
        lat: item.lat,
        lon: item.lon,
        osmId: item.id,
        osmName: displayName,
        osmUrl: item.osmUrl,
        googleMapsUrl: googleDirectionsUrl(item.lat, item.lon),
      };
    }
  );

  return {
    advisories: [],
    health,
    safety,
    gateways,
    schools,
    waterways,
    poi: [],
    financial,
    cultural,
    healthOsm,
    dpwh: [],
  };
}

const ALL_LAYERS = buildAllLayerPins();

export default function IslandMap() {
  const { copy, bisaya } = useLanguage();
  const { homeArea } = useHomeArea();
  const now = useClock();
  const layers = useMemo(() => {
    const advisories: FacilityMapPin[] = [];
    for (const loc of UPDATE_LOCATIONS) {
      const update = ALL_UPDATES.find(item => item.id === loc.updateId);
      if (!update || advisoryPeriod(update, now) === 'past') continue;
      const name = bisaya ? loc.cebName : loc.name;
      advisories.push({
        id: 'advisory-' + loc.updateId,
        targetId: loc.updateId,
        name,
        municipality: loc.municipality,
        badgeLabel:
          periodLabel(update, now, bisaya) || (bisaya ? 'Balita' : 'Update'),
        subtitle: bisaya ? loc.cebPinSummary : loc.enPinSummary,
        color: '#e11d48',
        lat: loc.lat,
        lon: loc.lon,
        osmId: 'Brgy. ' + loc.barangay,
        osmName: name,
        osmUrl: loc.osmUrl,
        googleMapsUrl: googleDirectionsUrl(loc.lat, loc.lon),
      });
    }
    return { ...ALL_LAYERS, advisories };
  }, [bisaya, now]);
  const [params, setParams] = useSearchParams();
  const municipality = params.get('municipality') || '';
  const [activeLayers, setActiveLayers] = useState<Record<LayerId, boolean>>({
    advisories: true,
    health: true,
    safety: true,
    gateways: true,
    schools: false,
    waterways: false,
    poi: false,
    financial: false,
    cultural: false,
    healthOsm: false,
    dpwh: false,
  });
  const [poiPins, setPoiPins] = useState<FacilityMapPin[] | null>(null);
  const [poiLoading, setPoiLoading] = useState(false);
  const [dpwhPins, setDpwhPins] = useState<FacilityMapPin[] | null>(null);
  const [dpwhLoading, setDpwhLoading] = useState(false);
  const [boundaryOverlay, setBoundaryOverlay] =
    useState<BoundaryOverlayMode>('off');
  const [noahPreset, setNoahPreset] = useState<NoahOverlayPreset>('off');
  const [typhoonPreset, setTyphoonPreset] =
    useState<TyphoonOverlayPreset>('off');

  useEffect(() => {
    if (!activeLayers.poi || poiPins !== null) return;
    let cancelled = false;
    loadSiquijorPois()
      .then(parsed => {
        if (cancelled) return;
        const pins: FacilityMapPin[] = parsed
          .filter(p => Boolean(p.name))
          .map(p => {
            const [tagKey, value] = p.primarySubtypeKey.split(':') as [
              PoiTagKey,
              string,
            ];
            const subtitleParts = [
              `${p.barangay ? `Barangay ${p.barangay}, ` : ''}${p.municipality || 'Siquijor'}`,
              p.frequency,
              p.landmark
                ? `${bisaya ? 'Ilhanan' : 'Landmark'}: ${p.landmark}`
                : null,
              p.openingHours,
            ].filter(Boolean);
            return {
              id: `poi-${p.id}`,
              targetId: p.id,
              name: p.name!,
              municipality: p.municipality || 'Siquijor',
              badgeLabel: `${formatPoiSubtype(tagKey, value, bisaya)} · ${
                p.origin === 'local'
                  ? bisaya
                    ? 'Lokal nga dugang'
                    : 'Local overlay'
                  : bisaya
                    ? POI_TAG_META[p.primaryCategory].shortCeb
                    : POI_TAG_META[p.primaryCategory].shortEn
              }`,
              subtitle: subtitleParts.join(' · '),
              color: '#9333ea',
              lat: p.lat,
              lon: p.lon,
              osmId: p.osmId,
              osmName: p.name!,
              osmUrl: p.osmUrl,
              sourceLabel:
                p.origin === 'local'
                  ? (bisaya
                      ? p.sourceLabelCeb || p.sourceLabel
                      : p.sourceLabel) ||
                    (bisaya ? 'Lokal nga dugang' : 'Local POI overlay')
                  : null,
              googleMapsUrl: p.googleMapsUrl,
            };
          });
        setPoiPins(pins);
        setPoiLoading(false);
      })
      .catch(() => {
        if (!cancelled) setPoiLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeLayers.poi, poiPins, bisaya]);

  useEffect(() => {
    if (!activeLayers.dpwh || dpwhPins !== null) return;
    let cancelled = false;
    fetch('/data/dpwh-projects.geojson')
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<DpwhGeoJson>;
      })
      .then(data => {
        if (cancelled) return;
        const pins: FacilityMapPin[] = data.features.map(f => {
          const p = f.properties;
          const [lon, lat] = f.geometry.coordinates;
          const budget =
            typeof p.budgetPhp === 'number' && p.budgetPhp > 0
              ? `₱${(p.budgetPhp / 1_000_000).toFixed(2)}M`
              : null;
          const desc = p.description
            ? p.description.length > 110
              ? `${p.description.slice(0, 107)}…`
              : p.description
            : p.contractId;
          return {
            id: `dpwh-${p.contractId}`,
            targetId: p.contractId,
            name: `${p.contractId}${p.infraYear ? ` (${p.infraYear})` : ''}`,
            municipality: p.municipality || 'Siquijor',
            badgeLabel: `${p.isFloodControl ? 'Flood Control · ' : ''}${p.category || 'DPWH'}${p.status ? ` · ${p.status}` : ''}`,
            subtitle: [budget, p.barangay ? `Brgy. ${p.barangay}` : null, desc]
              .filter(Boolean)
              .join(' · '),
            color: p.isFloodControl ? '#0369a1' : '#ea580c',
            lat,
            lon,
            osmId: null,
            osmName: p.contractId,
            osmUrl: null,
            sourceLabel: 'DPWH Transparency Portal via BetterGov.ph',
            googleMapsUrl: googleDirectionsUrl(lat, lon),
          };
        });
        setDpwhPins(pins);
        setDpwhLoading(false);
      })
      .catch(() => {
        if (!cancelled) setDpwhLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeLayers.dpwh, dpwhPins]);

  const noahOverlayConfig = useMemo<NoahCanvasRenderConfig | null>(() => {
    if (noahPreset === 'off') return null;
    const layers: { layerId: NoahLayerId }[] =
      noahPreset === 'combined'
        ? [{ layerId: 'landslide' }, { layerId: 'storm_surge_ssa4' }]
        : [{ layerId: noahPreset }];
    return {
      layers,
      enabledSeverities: { 1: true, 2: true, 3: true },
      opacity: 0.68,
    };
  }, [noahPreset]);

  function toggleLayer(id: LayerId) {
    if (id === 'poi') setPoiLoading(!activeLayers.poi && poiPins === null);
    if (id === 'dpwh') setDpwhLoading(!activeLayers.dpwh && dpwhPins === null);
    setActiveLayers(prev => ({ ...prev, [id]: !prev[id] }));
  }

  function setTown(town: string) {
    const next = new URLSearchParams(params);
    if (town) next.set('municipality', town);
    else next.delete('municipality');
    setParams(next, { replace: true });
  }

  const visiblePins = useMemo(() => {
    const out: FacilityMapPin[] = [];
    for (const meta of LAYER_META) {
      if (!activeLayers[meta.id]) continue;
      const sourcePins =
        meta.id === 'poi'
          ? poiPins || []
          : meta.id === 'dpwh'
            ? dpwhPins || []
            : layers[meta.id];
      for (const pin of sourcePins) {
        if (!municipality || pin.municipality === municipality) {
          out.push(pin);
        }
      }
    }
    return out;
  }, [activeLayers, municipality, poiPins, dpwhPins, layers]);

  return (
    <>
      <SEO
        title={copy('Siquijor island map', 'Hiniusa nga mapa sa Siquijor')}
        description={copy(
          'Explore hospitals, Rural Health Units, police and fire stations, seaports, Siquijor Airport (IQR), schools, waterways, banks, cultural sites, DPWH projects, administrative boundaries, and Points of Interest together on one interactive map.',
          'Tan-awa sa usa ka mapa ang mga ospital, RHU, estasyon sa pulis ug bombero, pantalan, tugpahanan (IQR), eskwelahan, mga suba, bangko, kultura, proyekto sa DPWH, utlanan sa barangay, ug mga lugar sa Siquijor.'
        )}
      />
      <main>
        <Section>
          <Breadcrumbs className="mb-5" />
          <Heading>
            {copy('Siquijor island map', 'Hiniusa nga mapa sa Siquijor')}
          </Heading>
          <p className="text-gray-700 mb-6 max-w-3xl">
            {copy(
              'Choose a town and the places you want to see. Switch to “Offline Vector (Siquijor)” in the map’s layer menu to use self-contained OSM vector tiles offline. “Find nearest to me” measures straight-line distance from your location.',
              'Pilia ang lungsod ug mga layer nga gusto nimong makita. Pwede usab mopili og “Offline Vector (Siquijor)” sa menu sa mapa para sa offline vector tiles. Gamita ang “Pangitaa ang pinakaduol” aron makita ang pinakaduol kanimo.'
            )}
          </p>

          {/* Layer toggles + Municipality filter */}
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 mb-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                <Layers
                  className="w-4 h-4 text-primary-600"
                  aria-hidden="true"
                />
                {copy('Map layers', 'Mga layer sa mapa')}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {homeArea && municipality !== homeArea.municipality && (
                  <button
                    type="button"
                    onClick={() => setTown(homeArea.municipality)}
                    className="inline-flex items-center gap-1 rounded-full border border-success-500 bg-success-50 px-3 py-1 text-xs font-semibold text-success-800 hover:bg-success-100"
                  >
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    {homeArea.municipality}
                  </button>
                )}
                <label htmlFor="island-map-town" className="sr-only">
                  {copy('Filter by municipality', 'Pili og lungsod')}
                </label>
                <select
                  id="island-map-town"
                  value={municipality}
                  onChange={e => setTown(e.target.value)}
                  className="rounded-md border border-gray-300 bg-surface px-3 py-1.5 text-xs font-medium"
                >
                  <option value="">
                    {copy('All six municipalities', 'Tanang unom ka lungsod')}
                  </option>
                  {MUNICIPALITIES.map(m => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={copy('Toggle map layers', 'Pilia ang mga layer')}
            >
              {LAYER_META.map(layer => {
                const count =
                  layer.id === 'poi'
                    ? municipality
                      ? (poiSummary.municipalityCounts.find(
                          m => m.municipality === municipality
                        )?.named ?? 0)
                      : poiSummary.metadata.namedFeatureCount
                    : layer.id === 'dpwh'
                      ? dpwhPins
                        ? dpwhPins.filter(
                            p =>
                              !municipality || p.municipality === municipality
                          ).length
                        : municipality
                          ? (dpwhSummary.summary.byMunicipality.find(
                              m => m.municipality === municipality
                            )?.count ?? 0)
                          : dpwhSummary.metadata.mappedProjectCount
                      : layers[layer.id].filter(
                          p => !municipality || p.municipality === municipality
                        ).length;
                const on = activeLayers[layer.id];
                const isLoading =
                  (layer.id === 'poi' && poiLoading) ||
                  (layer.id === 'dpwh' && dpwhLoading);
                return (
                  <button
                    key={layer.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleLayer(layer.id)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      on
                        ? 'bg-gray-900 text-white border-gray-900'
                        : 'bg-surface text-gray-800 border-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: layer.color }}
                      aria-hidden="true"
                    />
                    <span>{copy(layer.en, layer.ceb)}</span>
                    <span className="opacity-80 tabular-nums">
                      ({isLoading ? '…' : count})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Administrative Boundaries Overlay Selector */}
            <div className="pt-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
                <label
                  htmlFor="island-map-boundaries"
                  className="text-xs font-semibold text-gray-900 inline-flex items-center gap-1.5"
                >
                  <MapIcon
                    className="w-3.5 h-3.5 text-primary-600"
                    aria-hidden="true"
                  />
                  {copy(
                    'Administrative Boundaries Overlay:',
                    'Utlanan sa Lungsod ug Barangay:'
                  )}
                </label>
                <select
                  id="island-map-boundaries"
                  value={boundaryOverlay}
                  onChange={e =>
                    setBoundaryOverlay(e.target.value as BoundaryOverlayMode)
                  }
                  className="w-full min-w-0 rounded-md border border-gray-300 bg-surface px-2.5 py-1.5 text-sm font-medium sm:w-auto"
                >
                  <option value="off">
                    {copy('Off (hide boundary lines)', 'Patay (walay utlanan)')}
                  </option>
                  <option value="municipal">
                    {copy(
                      '6 Municipalities (GeoJSON)',
                      '6 ka Lungsod (GeoJSON)'
                    )}
                  </option>
                  <option value="barangay">
                    {copy(
                      '134 Barangays (GeoJSON)',
                      '134 ka Barangay (GeoJSON)'
                    )}
                  </option>
                </select>
              </div>
              <Link
                to={
                  municipality
                    ? `/barangays?municipality=${encodeURIComponent(municipality)}`
                    : '/barangays'
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 underline"
              >
                {copy(
                  'Open interactive Barangay Directory & Map',
                  'Ablihi ang Direktoryo ug Mapa sa Barangay'
                )}{' '}
                →
              </Link>
            </div>

            {/* Project NOAH Hazard Vector Overlay Selector */}
            <div className="pt-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
                <label
                  htmlFor="island-map-noah"
                  className="text-xs font-semibold text-gray-900 inline-flex items-center gap-1.5"
                >
                  <Mountain
                    className="w-3.5 h-3.5 text-amber-700"
                    aria-hidden="true"
                  />
                  {copy(
                    'Project NOAH Hazard Overlay:',
                    'Project NOAH Hazard Overlay:'
                  )}
                </label>
                <select
                  id="island-map-noah"
                  value={noahPreset}
                  onChange={e =>
                    setNoahPreset(e.target.value as NoahOverlayPreset)
                  }
                  className="w-full min-w-0 rounded-md border border-gray-300 bg-surface px-2.5 py-1.5 text-sm font-medium sm:w-auto"
                >
                  <option value="off">
                    {copy(
                      'Off (hide hazard polygons)',
                      'Patay (walay overlay)'
                    )}
                  </option>
                  <option value="combined">
                    {copy(
                      'Combined: Landslide + Storm Surge (SSA 4)',
                      'Hiniusa: Landslide + Storm Surge (SSA 4)'
                    )}
                  </option>
                  <option value="landslide">
                    {copy(
                      'Rain-Induced Landslide (126.89 km²)',
                      'Landslide tungod sa ulan (126.89 km²)'
                    )}
                  </option>
                  <option value="storm_surge_ssa1">
                    {copy(
                      'Storm Surge Advisory 1 (2.01–3 m)',
                      'Storm Surge Advisory 1 (2.01–3 m)'
                    )}
                  </option>
                  <option value="storm_surge_ssa2">
                    {copy(
                      'Storm Surge Advisory 2 (3.01–4 m)',
                      'Storm Surge Advisory 2 (3.01–4 m)'
                    )}
                  </option>
                  <option value="storm_surge_ssa3">
                    {copy(
                      'Storm Surge Advisory 3 (4.01–5 m)',
                      'Storm Surge Advisory 3 (4.01–5 m)'
                    )}
                  </option>
                  <option value="storm_surge_ssa4">
                    {copy(
                      'Storm Surge Advisory 4 (> 5 m)',
                      'Storm Surge Advisory 4 (> 5 m)'
                    )}
                  </option>
                </select>
                {noahPreset !== 'off' && (
                  <span className="inline-flex flex-wrap items-center gap-2 text-[11px] text-gray-700 ml-1">
                    {(noahPreset === 'combined' ||
                      noahPreset === 'landslide') && (
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="w-2.5 h-2.5 rounded-xs"
                          style={{
                            backgroundColor: NOAH_PALETTES.landslide[3],
                          }}
                        />
                        {copy('Landslide (L/M/H)', 'Landslide')}
                      </span>
                    )}
                    {noahPreset !== 'landslide' && (
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="w-2.5 h-2.5 rounded-xs"
                          style={{
                            backgroundColor: NOAH_PALETTES.storm_surge[3],
                          }}
                        />
                        {copy('Storm Surge (L/M/H)', 'Storm Surge')}
                      </span>
                    )}
                  </span>
                )}
              </div>
              <Link
                to={
                  municipality
                    ? `/hazards?municipality=${encodeURIComponent(municipality)}`
                    : '/hazards'
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 underline"
              >
                <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                {copy(
                  'Open interactive NOAH Hazard Inspector',
                  'Ablihi ang NOAH Hazard Inspector'
                )}{' '}
                →
              </Link>
            </div>

            {/* Historical Typhoon Tracks Overlay Selector */}
            <div className="pt-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
                <label
                  htmlFor="island-map-typhoons"
                  className="text-xs font-semibold text-gray-900 inline-flex items-center gap-1.5"
                >
                  <Wind
                    className="w-3.5 h-3.5 text-primary-600"
                    aria-hidden="true"
                  />
                  {copy(
                    'Historical Typhoon Tracks (1884–2026):',
                    'Kasaysayan sa mga Agi sa Bagyo (1884–2026):'
                  )}
                </label>
                <select
                  id="island-map-typhoons"
                  value={typhoonPreset}
                  onChange={e =>
                    setTyphoonPreset(e.target.value as TyphoonOverlayPreset)
                  }
                  className="w-full min-w-0 rounded-md border border-gray-300 bg-surface px-2.5 py-1.5 text-sm font-medium sm:w-auto"
                >
                  <option value="off">
                    {copy(
                      'Off (hide typhoon tracks)',
                      'Patay (walay agi sa bagyo)'
                    )}
                  </option>
                  <option value="direct">
                    {copy(
                      '10 Direct Siquijor Island Crossings (1886–2018)',
                      '10 ka Direktang Pagtabok sa Siquijor (1886–2018)'
                    )}
                  </option>
                  <option value="within_25km">
                    {copy(
                      'Within 25 km of Siquijor (29 storms)',
                      'Sulod sa 25 km sa Siquijor (29 ka bagyo)'
                    )}
                  </option>
                  <option value="within_50km">
                    {copy(
                      'Within 50 km of Siquijor (48 storms)',
                      'Sulod sa 50 km sa Siquijor (48 ka bagyo)'
                    )}
                  </option>
                  <option value="within_100km">
                    {copy(
                      'Within 100 km of Siquijor (77 storms · full tracks)',
                      'Sulod sa 100 km sa Siquijor (77 ka bagyo · tibuok agi)'
                    )}
                  </option>
                  <option value="visayas_all">
                    {copy(
                      'All Visayas Corridor (519 storms · full tracks)',
                      'Tibuok Visayas Corridor (519 ka bagyo · tibuok agi)'
                    )}
                  </option>
                  <option value="philippines_all">
                    {copy(
                      'All Philippines Historical Tracks (2,478 storms · full tracks)',
                      'Tibuok Pilipinas (2,478 ka bagyo · tibuok agi)'
                    )}
                  </option>
                </select>
              </div>
              <Link
                to={
                  typhoonPreset === 'philippines_all'
                    ? '/typhoons?scope=philippines'
                    : typhoonPreset === 'visayas_all'
                      ? '/typhoons?scope=all'
                      : '/typhoons'
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 underline"
              >
                <Wind className="w-3.5 h-3.5" aria-hidden="true" />
                {copy(
                  'Open 142-Year Historical Typhoon Explorer',
                  'Ablihi ang Kasaysayan sa Bagyo (1884–2026)'
                )}{' '}
                →
              </Link>
            </div>
          </div>

          {/* Active Dumanhog Bridge detour map callout */}
          <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-amber-950 flex items-center gap-2">
              <Route
                className="w-4 h-4 text-amber-800 shrink-0"
                aria-hidden="true"
              />
              <span>
                <strong>
                  {copy(
                    'Dumanhog Bridge (B00012SJ) closed:',
                    'Sirado ang Dumanhog Bridge (B00012SJ):'
                  )}
                </strong>{' '}
                {copy(
                  'Need color-coded heavy-equipment and light-vehicle bypass routes?',
                  'Nagkinahanglan sa koloreng mapa sa mga detour alang sa sakyanan ug dagkong ekipo?'
                )}
              </span>
            </p>
            <Link
              to="/services/tourism/airport-and-regional-transit#dumanhog-detour-map"
              className="inline-flex items-center gap-1.5 rounded-md bg-amber-800 hover:bg-amber-900 text-white px-3 py-1.5 text-xs font-semibold transition-colors shrink-0"
            >
              {copy('Open Dumanhog Detour Map', 'Ablihi ang Detour Map')} →
            </Link>
          </div>

          <FacilityMap
            title={copy(
              'Siquijor OpenStreetMap — Combined Public Layers',
              'OpenStreetMap sa Siquijor — Hiniusa nga mga Layer'
            )}
            itemLabel={copy('places', 'ka lugar')}
            pins={visiblePins}
            totalFilteredCount={visiblePins.length}
            noahOverlayConfig={noahOverlayConfig}
            typhoonOverlayPreset={typhoonPreset}
            boundaryOverlay={boundaryOverlay}
          />

          {/* Links to detailed directories */}
          <div className="border-t border-gray-200 pt-6">
            <h2 className="text-base font-bold text-gray-900 mb-3">
              {copy(
                'Open full directories by layer',
                'Ablihi ang kompletong direktoryo matag layer'
              )}
            </h2>
            <div className="flex flex-wrap gap-4 text-sm font-medium">
              {LAYER_META.map(layer => (
                <Link
                  key={layer.id}
                  to={layer.to}
                  className="text-primary-700 underline inline-flex items-center gap-1.5"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: layer.color }}
                    aria-hidden="true"
                  />
                  {copy(layer.en, layer.ceb)} →
                </Link>
              ))}
              <Link to="/hazards" className="text-primary-700 underline">
                {copy(
                  'Project NOAH Hazard Maps',
                  'Mapa sa Peligro (Project NOAH)'
                )}{' '}
                →
              </Link>
              <Link to="/typhoons" className="text-primary-700 underline">
                {copy(
                  'Historical Typhoon Tracks (1884–2026)',
                  'Kasaysayan sa mga Agi sa Bagyo (1884–2026)'
                )}{' '}
                →
              </Link>
              <Link to="/hotlines" className="text-primary-700 underline">
                {copy('Emergency Hotlines', 'Mga hotline sa emerhensiya')} →
              </Link>
            </div>
          </div>
        </Section>
      </main>
    </>
  );
}
