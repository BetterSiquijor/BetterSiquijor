import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  Crosshair,
  Download,
  Droplets,
  ExternalLink,
  Info,
  Layers,
  LocateFixed,
  MapPin,
  Mountain,
  Navigation,
  Phone,
  RotateCcw,
  ShieldAlert,
  Waves,
} from 'lucide-react';
import noahSummary from '../../data/derived/noah-hazards.json';
import hotlinesData from '../../data/derived/hotlines.json';
import { useLanguage } from '../hooks/useLanguage';
import { useHomeArea } from '../hooks/useHomeArea';
import {
  attachSiquijorBaseLayers,
  SIQUIJOR_ISLAND_BOUNDS,
} from '../lib/leafletTiles';
import { formatDistanceKm, googleDirectionsUrl, haversineKm } from '../lib/geo';
import {
  getSharedNoahArchive,
  NOAH_PALETTES,
  NoahCanvasGridLayer,
  type NoahCanvasRenderConfig,
  type NoahLayerId,
  type NoahPointReport,
  type NoahSeverity,
} from '../lib/noahPmTiles';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';
import BuildingExposureSection from '../components/hazards/BuildingExposureSection';

type HazardMode = 'landslide' | 'storm_surge' | 'combined' | 'flood';
type SsaTier = 1 | 2 | 3 | 4;
type FloodPeriod = '5yr' | '25yr' | '100yr';

type WaterwayGeoJson = {
  type: 'FeatureCollection';
  features: GeoJSON.Feature[];
};

type InspectedPoint = {
  lat: number;
  lon: number;
  label?: string;
  municipality?: string;
  report: NoahPointReport | null;
  loading: boolean;
};

const SSA_META: Record<
  SsaTier,
  {
    layerId: NoahLayerId;
    shortEn: string;
    shortCeb: string;
    heightEn: string;
    heightCeb: string;
  }
> = {
  1: {
    layerId: 'storm_surge_ssa1',
    shortEn: 'SSA 1',
    shortCeb: 'SSA 1',
    heightEn: '2.01–3.0 m peak storm tide',
    heightCeb: '2.01–3.0 m kataas sa daluyong',
  },
  2: {
    layerId: 'storm_surge_ssa2',
    shortEn: 'SSA 2',
    shortCeb: 'SSA 2',
    heightEn: '3.01–4.0 m peak storm tide',
    heightCeb: '3.01–4.0 m kataas sa daluyong',
  },
  3: {
    layerId: 'storm_surge_ssa3',
    shortEn: 'SSA 3',
    shortCeb: 'SSA 3',
    heightEn: '4.01–5.0 m peak storm tide',
    heightCeb: '4.01–5.0 m kataas sa daluyong',
  },
  4: {
    layerId: 'storm_surge_ssa4',
    shortEn: 'SSA 4',
    shortCeb: 'SSA 4',
    heightEn: '> 5.0 m peak storm tide',
    heightCeb: 'Kapin sa 5.0 m nga daluyong',
  },
};

const FLOOD_META: Record<
  FloodPeriod,
  { layerId: NoahLayerId; en: string; ceb: string }
> = {
  '5yr': {
    layerId: 'flood_5yr',
    en: '5-year rain return',
    ceb: '5 ka tuig nga return period',
  },
  '25yr': {
    layerId: 'flood_25yr',
    en: '25-year rain return',
    ceb: '25 ka tuig nga return period',
  },
  '100yr': {
    layerId: 'flood_100yr',
    en: '100-year rain return',
    ceb: '100 ka tuig nga return period',
  },
};

function cleanTel(phone: string): string {
  const digits = phone.replace(/[^+\d]/g, '');
  return /^\d{7}$/.test(digits) ? `035${digits}` : digits;
}

function severityBadgeStyle(level: 0 | NoahSeverity): {
  bg: string;
  en: string;
  ceb: string;
} {
  if (level === 3) {
    return {
      bg: 'bg-red-100 text-red-900 border-red-300',
      en: 'High (3)',
      ceb: 'Taas (3)',
    };
  }
  if (level === 2) {
    return {
      bg: 'bg-amber-100 text-amber-950 border-amber-300',
      en: 'Medium (2)',
      ceb: 'Kasarangan (2)',
    };
  }
  if (level === 1) {
    return {
      bg: 'bg-yellow-100 text-yellow-950 border-yellow-300',
      en: 'Low (1)',
      ceb: 'Ubos (1)',
    };
  }
  return {
    bg: 'bg-gray-100 text-gray-700 border-gray-200',
    en: 'Outside zone',
    ceb: 'Gawas sa sona',
  };
}

export default function Hazards() {
  const { copy } = useLanguage();
  const { homeArea } = useHomeArea();
  const [params, setParams] = useSearchParams();

  const rawMode = params.get('mode');
  const mode: HazardMode =
    rawMode === 'storm_surge' ||
    rawMode === 'combined' ||
    rawMode === 'flood' ||
    rawMode === 'landslide'
      ? rawMode
      : 'combined';

  const rawSsa = Number(params.get('ssa') || '4');
  const ssaTier: SsaTier =
    rawSsa === 1 || rawSsa === 2 || rawSsa === 3 || rawSsa === 4 ? rawSsa : 4;

  const rawFlood = params.get('flood');
  const floodPeriod: FloodPeriod =
    rawFlood === '5yr' || rawFlood === '25yr' ? rawFlood : '100yr';

  const municipality = params.get('municipality') || '';
  const siteQuery = (params.get('q') || '').slice(0, 100);

  const [enabledSeverities, setEnabledSeverities] = useState<
    Record<NoahSeverity, boolean>
  >({
    1: true,
    2: true,
    3: true,
  });
  const [opacity, setOpacity] = useState<number>(0.72);
  const [showFacilities, setShowFacilities] = useState<boolean>(true);
  const [showSchools, setShowSchools] = useState<boolean>(false);
  const [showWaterways, setShowWaterways] = useState<boolean>(false);
  const [waterwaysData, setWaterwaysData] = useState<WaterwayGeoJson | null>(
    null
  );

  const [archiveReady, setArchiveReady] = useState<boolean>(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [locating, setLocating] = useState<boolean>(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [inspected, setInspected] = useState<InspectedPoint | null>(() => {
    const urlLat = Number(params.get('lat'));
    const urlLon = Number(params.get('lon'));
    if (
      Number.isFinite(urlLat) &&
      Number.isFinite(urlLon) &&
      urlLat >= 9.05 &&
      urlLat <= 9.35 &&
      urlLon >= 123.4 &&
      urlLon <= 123.76
    ) {
      return {
        lat: urlLat,
        lon: urlLon,
        report: null,
        loading: true,
      };
    }
    const defaultSite = noahSummary.screenedSites.find(
      s => s.sourceRecordId === 'port-lazi'
    );
    if (!defaultSite) return null;
    return {
      lat: defaultSite.lat,
      lon: defaultSite.lon,
      label: defaultSite.name,
      municipality: defaultSite.municipality,
      report: defaultSite.hazards as unknown as NoahPointReport,
      loading: false,
    };
  });

  const [siteFilterMode, setSiteFilterMode] = useState<'exposed' | 'all'>(
    'exposed'
  );
  const [siteGroupFilter, setSiteGroupFilter] = useState<
    'all' | 'facility' | 'school'
  >('all');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const noahGridRef = useRef<NoahCanvasGridLayer | null>(null);
  const waterwaysLayerRef = useRef<L.LayerGroup | null>(null);
  const pinsLayerRef = useRef<L.LayerGroup | null>(null);
  const inspectPinLayerRef = useRef<L.LayerGroup | null>(null);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  function setHazardMode(nextMode: HazardMode) {
    const next = new URLSearchParams(params);
    next.set('mode', nextMode);
    setParams(next, { replace: true });
  }

  const renderConfig = useMemo<NoahCanvasRenderConfig>(() => {
    const ssaLayerId = SSA_META[ssaTier].layerId;
    const layers =
      mode === 'landslide'
        ? [{ layerId: 'landslide' as NoahLayerId }]
        : mode === 'storm_surge'
          ? [{ layerId: ssaLayerId }]
          : mode === 'combined'
            ? [{ layerId: 'landslide' as NoahLayerId }, { layerId: ssaLayerId }]
            : [{ layerId: FLOOD_META[floodPeriod].layerId }];

    return {
      layers,
      enabledSeverities,
      opacity,
    };
  }, [mode, ssaTier, floodPeriod, enabledSeverities, opacity]);

  const layerStatsById = useMemo(
    () => new Map(noahSummary.layers.map(l => [l.layerId, l])),
    []
  );

  const inferNearestMunicipality = useCallback(
    (lat: number, lon: number): string => {
      let bestTown = 'Siquijor';
      let bestDist = Infinity;
      for (const site of noahSummary.screenedSites) {
        const d = haversineKm(lat, lon, site.lat, site.lon);
        if (d < bestDist) {
          bestDist = d;
          bestTown = site.municipality;
        }
      }
      return bestTown;
    },
    []
  );

  const inspectCoordinate = useCallback(
    async (
      lat: number,
      lon: number,
      opts?: { label?: string; municipality?: string; zoomTo?: number }
    ) => {
      const town = opts?.municipality || inferNearestMunicipality(lat, lon);
      setInspected({
        lat,
        lon,
        label: opts?.label,
        municipality: town,
        report: null,
        loading: true,
      });

      if (opts?.zoomTo && mapRef.current) {
        mapRef.current.setView([lat, lon], opts.zoomTo, { animate: true });
      }

      try {
        const report = await getSharedNoahArchive().queryPoint(lat, lon);
        setInspected({
          lat,
          lon,
          label: opts?.label,
          municipality: town,
          report,
          loading: false,
        });
      } catch (err) {
        setArchiveError(
          err instanceof Error ? err.message : 'Could not query hazard tile'
        );
        setInspected(prev => (prev ? { ...prev, loading: false } : null));
      }
    },
    [inferNearestMunicipality]
  );

  // Initialize PMTiles header once and resolve initial URL lat/lon asynchronously if supplied
  useEffect(() => {
    let cancelled = false;
    const archive = getSharedNoahArchive();
    archive
      .init()
      .then(() => {
        if (!cancelled) setArchiveReady(true);
      })
      .catch(err => {
        if (!cancelled) {
          setArchiveError(
            err instanceof Error
              ? err.message
              : 'Could not load Project NOAH PMTiles archive'
          );
        }
      });

    const urlLat = Number(params.get('lat'));
    const urlLon = Number(params.get('lon'));
    if (
      Number.isFinite(urlLat) &&
      Number.isFinite(urlLon) &&
      urlLat >= 9.05 &&
      urlLat <= 9.35 &&
      urlLon >= 123.4 &&
      urlLon <= 123.76
    ) {
      const town = inferNearestMunicipality(urlLat, urlLon);
      archive
        .queryPoint(urlLat, urlLon)
        .then(report => {
          if (!cancelled) {
            setInspected({
              lat: urlLat,
              lon: urlLon,
              municipality: town,
              report,
              loading: false,
            });
            mapRef.current?.setView([urlLat, urlLon], 15, { animate: true });
          }
        })
        .catch(() => {
          if (!cancelled) {
            setInspected(prev => (prev ? { ...prev, loading: false } : null));
          }
        });
    }

    return () => {
      cancelled = true;
    };
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load OpenStreetMap waterways GeoJSON on demand when toggled on
  useEffect(() => {
    if (!showWaterways || waterwaysData) return;
    let cancelled = false;
    fetch('/data/waterways-osm.geojson')
      .then(res => {
        if (!res.ok) throw new Error('Could not load waterways GeoJSON');
        return res.json();
      })
      .then((fc: WaterwayGeoJson) => {
        if (!cancelled) setWaterwaysData(fc);
      })
      .catch(() => {
        // Non-fatal optional overlay
      });
    return () => {
      cancelled = true;
    };
  }, [showWaterways, waterwaysData]);

  // Initialize Leaflet map + NoahCanvasGridLayer once
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      scrollWheelZoom: false,
      zoomControl: true,
      minZoom: 10,
      maxZoom: 19,
    });

    attachSiquijorBaseLayers(map);
    map.fitBounds(SIQUIJOR_ISLAND_BOUNDS, { padding: [16, 16] });

    const noahLayer = new NoahCanvasGridLayer(renderConfig);
    noahLayer.addTo(map);

    const wwGroup = L.layerGroup().addTo(map);
    const pinsGroup = L.layerGroup().addTo(map);
    const inspectGroup = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      inspectCoordinate(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    noahGridRef.current = noahLayer;
    waterwaysLayerRef.current = wwGroup;
    pinsLayerRef.current = pinsGroup;
    inspectPinLayerRef.current = inspectGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      noahGridRef.current = null;
      waterwaysLayerRef.current = null;
      pinsLayerRef.current = null;
      inspectPinLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inspectCoordinate]);

  // Update vector canvas styling in place with zero flicker
  useEffect(() => {
    noahGridRef.current?.setRenderConfig(renderConfig);
  }, [renderConfig]);

  // Fit viewport when municipality filter changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!municipality) {
      map.fitBounds(SIQUIJOR_ISLAND_BOUNDS, { padding: [16, 16] });
      return;
    }
    const vp = noahSummary.municipalityViewports.find(
      m => m.municipality === municipality
    );
    if (vp) {
      map.fitBounds(vp.bounds as L.LatLngBoundsExpression, {
        padding: [24, 24],
        maxZoom: 14,
      });
    }
  }, [municipality]);

  // Render optional waterways overlay
  useEffect(() => {
    const group = waterwaysLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showWaterways || !waterwaysData) return;

    L.geoJSON(waterwaysData, {
      style: () => ({
        color: '#0284c7',
        weight: 1.6,
        opacity: 0.85,
        fillColor: '#0284c7',
        fillOpacity: 0.25,
      }),
      pointToLayer: (_feat, latlng) =>
        L.circleMarker(latlng, {
          radius: 4,
          color: '#ffffff',
          weight: 1.5,
          fillColor: '#0284c7',
          fillOpacity: 0.9,
        }),
    }).addTo(group);
  }, [showWaterways, waterwaysData]);

  // Render optional facility and school reference markers
  useEffect(() => {
    const group = pinsLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const site of noahSummary.screenedSites) {
      if (site.group === 'facility' && !showFacilities) continue;
      if (site.group === 'school' && !showSchools) continue;
      if (municipality && site.municipality !== municipality) continue;

      const color =
        site.group === 'school'
          ? '#7c3aed'
          : site.kind === 'hospital' || site.kind === 'rhu'
            ? '#0f766e'
            : site.kind === 'seaport' || site.kind === 'airport'
              ? '#b45309'
              : '#1e293b';

      const marker = L.circleMarker([site.lat, site.lon], {
        radius: site.hasMappedHazard ? 6.5 : 5,
        color: '#ffffff',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.95,
      });

      marker.bindTooltip(`${site.name} (${site.municipality})`, {
        direction: 'top',
        offset: [0, -6],
      });
      marker.on('click', (e: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(e);
        inspectCoordinate(site.lat, site.lon, {
          label: site.name,
          municipality: site.municipality,
        });
      });
      marker.addTo(group);
    }
  }, [showFacilities, showSchools, municipality, inspectCoordinate]);

  // Render pulsing target ring at currently inspected point
  useEffect(() => {
    const group = inspectPinLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!inspected) return;

    L.circleMarker([inspected.lat, inspected.lon], {
      radius: 14,
      color: '#111827',
      weight: 2,
      fillColor: '#ffffff',
      fillOpacity: 0.25,
      interactive: false,
    }).addTo(group);

    L.circleMarker([inspected.lat, inspected.lon], {
      radius: 6,
      color: '#ffffff',
      weight: 2.5,
      fillColor: '#111827',
      fillOpacity: 1,
      interactive: false,
    }).addTo(group);
  }, [inspected]);

  function toggleSeverity(sev: NoahSeverity) {
    setEnabledSeverities(prev => ({ ...prev, [sev]: !prev[sev] }));
  }

  function handleLocateMe() {
    if (!('geolocation' in navigator)) {
      setGeoStatus(
        copy(
          'Geolocation is not supported in this browser.',
          'Dili suportado ang geolocation niining browser.'
        )
      );
      return;
    }
    setLocating(true);
    setGeoStatus(null);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        const onSiquijor =
          latitude >= 9.05 &&
          latitude <= 9.35 &&
          longitude >= 123.4 &&
          longitude <= 123.77;
        if (!onSiquijor) {
          setGeoStatus(
            copy(
              `Your GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)}) is outside Siquijor Island. Click anywhere on the map to inspect Siquijor hazard zones.`,
              `Ang imong GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)}) naa sa gawas sa Siquijor. Pindota ang bisan asang bahin sa mapa aron susihon.`
            )
          );
          return;
        }
        setGeoStatus(
          copy(
            'Inspecting Project NOAH hazard layers at your current GPS position.',
            'Gisusi ang mga layer sa Project NOAH sa imong lokasyon karon.'
          )
        );
        inspectCoordinate(latitude, longitude, {
          label: copy('Your current GPS location', 'Imong lokasyon karon'),
          zoomTo: 16,
        });
      },
      () => {
        setLocating(false);
        setGeoStatus(
          copy(
            'Could not access your GPS location. Allow location permission or click any spot on the map.',
            'Wala makuha ang imong lokasyon. Tugoti ang location permission o pindota ang mapa.'
          )
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  function handleResetView() {
    if (municipality) updateParam('municipality', '');
    mapRef.current?.fitBounds(SIQUIJOR_ISLAND_BOUNDS, { padding: [16, 16] });
  }

  const nearestEmergencySite = useMemo(() => {
    if (!inspected) return null;
    const candidates = noahSummary.screenedSites.filter(
      s =>
        s.group === 'facility' &&
        (s.kind === 'hospital' ||
          s.kind === 'rhu' ||
          s.kind === 'police' ||
          s.kind === 'fire')
    );
    if (candidates.length === 0) return null;
    let best = candidates[0];
    let bestKm = haversineKm(inspected.lat, inspected.lon, best.lat, best.lon);
    for (const c of candidates.slice(1)) {
      const km = haversineKm(inspected.lat, inspected.lon, c.lat, c.lon);
      if (km < bestKm) {
        best = c;
        bestKm = km;
      }
    }
    return { site: best, distanceKm: bestKm };
  }, [inspected]);

  const inspectedTownHotlines = useMemo(() => {
    const town = inspected?.municipality || municipality || 'Siquijor';
    return (
      hotlinesData.municipalDirectories.find(m => m.municipality === town) ||
      hotlinesData.municipalDirectories[0]
    );
  }, [inspected?.municipality, municipality]);

  const filteredScreenedSites = useMemo(() => {
    const words = siteQuery.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return noahSummary.screenedSites.filter(site => {
      if (siteFilterMode === 'exposed' && !site.hasMappedHazard) return false;
      if (siteGroupFilter !== 'all' && site.group !== siteGroupFilter) {
        return false;
      }
      if (municipality && site.municipality !== municipality) return false;
      if (words.length === 0) return true;
      const hay =
        `${site.name} ${site.municipality} ${site.barangay || ''} ${site.kindLabel}`.toLowerCase();
      return words.every(w => hay.includes(w));
    });
  }, [siteFilterMode, siteGroupFilter, municipality, siteQuery]);

  const landslideStats = layerStatsById.get('landslide');
  const activeSsaStats = layerStatsById.get(SSA_META[ssaTier].layerId);

  return (
    <>
      <SEO
        title={copy(
          'Project NOAH Hazard Maps — Siquijor Landslide, Storm Surge & Flood Assessment',
          'Mapa sa Peligro (Project NOAH) — Landslide, Storm Surge ug Baha sa Siquijor'
        )}
        description={copy(
          'Interactive Project NOAH natural hazard maps for Siquijor Province: explore rain-induced landslide susceptibility, Storm Surge Advisories 1–4, flood dataset coverage, click-anywhere point hazard reports, and screened schools, hospitals, and ports.',
          'Interactive nga mapa sa peligro gikan sa Project NOAH alang sa Probinsya sa Siquijor: susiha ang landslide, storm surge (SSA 1–4), ug ang kahimtang sa mga eskwelahan, ospital, ug pantalan.'
        )}
      />
      <main>
        <Section>
          <Breadcrumbs className="mb-5" />
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div>
              <Heading>
                {copy(
                  'Project NOAH Natural Hazard Maps',
                  'Mapa sa Peligro sa Kinaiyahan (Project NOAH)'
                )}
              </Heading>
              <p className="text-gray-700 mt-2 max-w-3xl">
                {copy(
                  'Explore high-resolution Project NOAH vector hazard assessments across Siquijor’s six municipalities. Toggle rain-induced landslide susceptibility and Storm Surge Advisories (SSA 1–4), zoom down to satellite building level, or click any spot on the island for an instant multi-hazard report.',
                  'Susiha ang detalyadong mapa sa peligro gikan sa Project NOAH sa tanang unom ka lungsod sa Siquijor. Pilia ang landslide ug Storm Surge Advisory (SSA 1–4), i-zoom sa satellite, o pindota ang bisan asang dapit sa mapa alang sa dinaliang taho sa peligro.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                to="/typhoons"
                className="inline-flex items-center gap-2 rounded-md border border-primary-300 bg-primary-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-primary-800 hover:bg-primary-100"
              >
                {copy(
                  'Historical Typhoon Tracks (1884–2026)',
                  'Kasaysayan sa Bagyo (1884–2026)'
                )}{' '}
                →
              </Link>
              <Link
                to="/readiness"
                className="inline-flex items-center gap-2 rounded-md border border-primary-600 bg-surface px-3.5 py-2 text-xs sm:text-sm font-semibold text-primary-700 hover:bg-primary-50"
              >
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                {copy(
                  'Typhoon & Readiness Hub',
                  'Giya sa Pagpangandam sa Bagyo'
                )}{' '}
                →
              </Link>
            </div>
          </div>

          {/* Control Panel */}
          <div className="rounded-xl border border-gray-300 bg-gray-50 p-4 sm:p-5 mb-6 space-y-4">
            {/* Primary Hazard Family Tabs */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-gray-600 mb-2 flex items-center gap-1.5">
                <Layers
                  className="w-3.5 h-3.5 text-primary-600"
                  aria-hidden="true"
                />
                {copy(
                  '1. Choose hazard layer family',
                  '1. Pilia ang matang sa peligro'
                )}
              </p>
              <div
                className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
                role="tablist"
                aria-label={copy(
                  'Project NOAH hazard families',
                  'Mga matang sa peligro sa Project NOAH'
                )}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'combined'}
                  onClick={() => setHazardMode('combined')}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    mode === 'combined'
                      ? 'border-gray-900 bg-gray-900 text-white shadow-sm'
                      : 'border-gray-300 bg-surface text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                      <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {copy('Combined Multi-Hazard', 'Hiniusa nga Peligro')}
                    </span>
                  </div>
                  <p
                    className={`text-xs mt-1 ${
                      mode === 'combined' ? 'text-gray-200' : 'text-gray-600'
                    }`}
                  >
                    {copy(
                      `Landslide + ${SSA_META[ssaTier].shortEn} coastal surge`,
                      `Landslide + ${SSA_META[ssaTier].shortCeb} sa baybayon`
                    )}
                  </p>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'landslide'}
                  onClick={() => setHazardMode('landslide')}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    mode === 'landslide'
                      ? 'border-amber-800 bg-amber-800 text-white shadow-sm'
                      : 'border-gray-300 bg-surface text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                      <Mountain
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                      {copy('Landslide & Debris Flow', 'Landslide / Dahili')}
                    </span>
                    <span className="text-xs font-mono opacity-90">
                      {landslideStats?.totalKm2} km²
                    </span>
                  </div>
                  <p
                    className={`text-xs mt-1 ${
                      mode === 'landslide' ? 'text-amber-100' : 'text-gray-600'
                    }`}
                  >
                    {copy(
                      'Rain-induced slope & runout zones',
                      ' bakilid ug agianan sa dahili sa yuta'
                    )}
                  </p>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'storm_surge'}
                  onClick={() => setHazardMode('storm_surge')}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    mode === 'storm_surge'
                      ? 'border-indigo-700 bg-indigo-700 text-white shadow-sm'
                      : 'border-gray-300 bg-surface text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                      <Waves className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {copy('Storm Surge (SSA 1–4)', 'Storm Surge / Daluyong')}
                    </span>
                    <span className="text-xs font-mono opacity-90">
                      {activeSsaStats?.totalKm2} km²
                    </span>
                  </div>
                  <p
                    className={`text-xs mt-1 ${
                      mode === 'storm_surge'
                        ? 'text-indigo-100'
                        : 'text-gray-600'
                    }`}
                  >
                    {copy(
                      SSA_META[ssaTier].heightEn,
                      SSA_META[ssaTier].heightCeb
                    )}
                  </p>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'flood'}
                  onClick={() => setHazardMode('flood')}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    mode === 'flood'
                      ? 'border-primary-700 bg-primary-700 text-white shadow-sm'
                      : 'border-gray-300 bg-surface text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                      <Droplets
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                      {copy(
                        'Flood (5 / 25 / 100-yr)',
                        'Baha (5 / 25 / 100-yr)'
                      )}
                    </span>
                    <span className="text-xs font-mono opacity-90">
                      {copy('Not mapped', 'Walay shapefile')}
                    </span>
                  </div>
                  <p
                    className={`text-xs mt-1 ${
                      mode === 'flood' ? 'text-primary-100' : 'text-gray-600'
                    }`}
                  >
                    {copy(
                      'See Siquijor coverage note & rivers',
                      'Tan-awa ang pahibalo ug mga suba'
                    )}
                  </p>
                </button>
              </div>
            </div>

            {/* Scenario selector for Storm Surge / Combined */}
            {(mode === 'storm_surge' || mode === 'combined') && (
              <div className="rounded-lg border border-indigo-200 bg-surface p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <p className="text-xs font-bold text-gray-900">
                    {copy(
                      'Storm Surge Advisory (SSA) scenario:',
                      'Ang-ang sa Storm Surge Advisory (SSA):'
                    )}
                  </p>
                  <span className="text-xs text-gray-600">
                    {copy(
                      'Modeled from 721 historical Philippine tropical cyclones (1951–2013)',
                      'Gimodelo gikan sa 721 ka bagyo sa Pilipinas (1951–2013)'
                    )}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {([1, 2, 3, 4] as const).map(tier => {
                    const meta = SSA_META[tier];
                    const st = layerStatsById.get(meta.layerId);
                    const active = ssaTier === tier;
                    return (
                      <button
                        key={tier}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateParam('ssa', String(tier))}
                        className={`rounded-md border px-3 py-2 text-left transition-colors ${
                          active
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-semibold'
                            : 'border-gray-200 bg-gray-50 text-gray-800 hover:bg-gray-100'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold">{meta.shortEn}</span>
                          <span className="font-mono text-[11px] text-indigo-800">
                            {st?.totalKm2} km²
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-600 mt-0.5">
                          {copy(meta.heightEn, meta.heightCeb)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Honest coverage notice when Flood tab is active */}
            {mode === 'flood' && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-amber-950 flex items-center gap-2">
                    <Info
                      className="w-4 h-4 text-amber-800 shrink-0"
                      aria-hidden="true"
                    />
                    {copy(
                      'Project NOAH Flood Return-Period Coverage Note for Siquijor',
                      'Pahibalo sa Sakop sa Project NOAH Flood Dataset sa Siquijor'
                    )}
                  </p>
                  <div className="flex gap-1.5">
                    {(['5yr', '25yr', '100yr'] as const).map(period => (
                      <button
                        key={period}
                        type="button"
                        onClick={() => updateParam('flood', period)}
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold border ${
                          floodPeriod === period
                            ? 'bg-amber-900 text-white border-amber-900'
                            : 'bg-surface text-amber-950 border-amber-300'
                        }`}
                      >
                        {copy(FLOOD_META[period].en, FLOOD_META[period].ceb)}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
                  {copy(
                    'While Project NOAH’s nationwide PMTiles archive includes 5-year (67 provinces), 25-year (72 provinces), and 100-year (80 of 81 provinces) flood inundation layers, no flood shapefile (Siquijor.zip) was published for Siquijor Province. An unmapped area does not mean zero flood risk—low-lying river mouths, karst sinks, and blocked highway culverts can still flood during heavy rain.',
                    'Bisan tuod adunay 5-year, 25-year, ug 100-year flood layers ang Project NOAH sa 80 ka probinsya sa Pilipinas, walay gipatik nga flood shapefile (Siquijor.zip) alang sa Probinsya sa Siquijor. Ang kawalay polygon wala magpasabot nga luwas sa baha ang ubos nga mga dapit ug agianan sa tubig.'
                  )}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowWaterways(v => !v)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700"
                  >
                    <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                    {showWaterways
                      ? copy(
                          'Hide 1,058 OSM Waterways & Drains',
                          'Tagoa ang 1,058 ka Suba ug Kanal'
                        )
                      : copy(
                          'Overlay 1,058 OSM Waterways & Drains on Map',
                          'Ipakita ang 1,058 ka Suba ug Kanal sa Mapa'
                        )}
                  </button>
                  <Link
                    to="/waterways"
                    className="text-xs font-semibold text-amber-950 underline"
                  >
                    {copy(
                      'Open full Waterways & Watersheds directory',
                      'Ablihi ang tibuok mapa sa mga suba'
                    )}{' '}
                    →
                  </Link>
                </div>
              </div>
            )}

            {/* Secondary filters: Municipality, Severity pills, Context overlays, Opacity */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-gray-200">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="hazard-municipality"
                  className="text-xs font-semibold text-gray-700"
                >
                  {copy('Municipality:', 'Lungsod:')}
                </label>
                <select
                  id="hazard-municipality"
                  value={municipality}
                  onChange={e => updateParam('municipality', e.target.value)}
                  className="rounded-md border border-gray-300 bg-surface px-2.5 py-1.5 text-xs font-medium"
                >
                  <option value="">
                    {copy('All six municipalities', 'Tanang unom ka lungsod')}
                  </option>
                  {noahSummary.municipalityViewports.map(m => (
                    <option key={m.municipality} value={m.municipality}>
                      {m.municipality}
                    </option>
                  ))}
                </select>
                {homeArea && municipality !== homeArea.municipality && (
                  <button
                    type="button"
                    onClick={() =>
                      updateParam('municipality', homeArea.municipality)
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-success-500 bg-success-50 px-2.5 py-1 text-xs font-semibold text-success-800 hover:bg-success-100"
                  >
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    {homeArea.municipality}
                  </button>
                )}
              </div>

              {/* Severity Filter Pills */}
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label={copy(
                  'Filter hazard severity levels',
                  'Pilia ang ang-ang sa peligro'
                )}
              >
                <span className="text-xs font-semibold text-gray-700 mr-1">
                  {copy('Severity:', 'Ang-ang:')}
                </span>
                {(
                  [
                    [1, copy('Low', 'Ubos')],
                    [2, copy('Medium', 'Kasarangan')],
                    [3, copy('High', 'Taas')],
                  ] as const
                ).map(([sev, labelText]) => {
                  const on = enabledSeverities[sev];
                  const swatch =
                    mode === 'storm_surge'
                      ? NOAH_PALETTES.storm_surge[sev]
                      : mode === 'flood'
                        ? NOAH_PALETTES.flood[sev]
                        : NOAH_PALETTES.landslide[sev];
                  return (
                    <button
                      key={sev}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleSeverity(sev)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        on
                          ? 'border-gray-900 bg-surface text-gray-900 shadow-2xs'
                          : 'border-gray-300 bg-gray-100 text-gray-500 line-through'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: swatch }}
                        aria-hidden="true"
                      />
                      {labelText}
                    </button>
                  );
                })}
              </div>

              {/* Reference overlays + Opacity */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={showFacilities}
                  onClick={() => setShowFacilities(v => !v)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                    showFacilities
                      ? 'border-gray-900 bg-gray-900 text-white'
                      : 'border-gray-300 bg-surface text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {copy('Facilities (22)', 'Mga Pasilidad (22)')}
                </button>
                <button
                  type="button"
                  aria-pressed={showSchools}
                  onClick={() => setShowSchools(v => !v)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                    showSchools
                      ? 'border-purple-700 bg-purple-700 text-white'
                      : 'border-gray-300 bg-surface text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {copy('Schools (86)', 'Eskwelahan (86)')}
                </button>
                <button
                  type="button"
                  aria-pressed={showWaterways}
                  onClick={() => setShowWaterways(v => !v)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                    showWaterways
                      ? 'border-sky-700 bg-sky-700 text-white'
                      : 'border-gray-300 bg-surface text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {copy('Waterways', 'Mga Suba')}
                </button>

                <label
                  htmlFor="hazard-opacity"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700 ml-1"
                >
                  <span>{copy('Opacity', 'Kahayag')}</span>
                  <select
                    id="hazard-opacity"
                    value={String(opacity)}
                    onChange={e => setOpacity(Number(e.target.value))}
                    className="rounded border border-gray-300 bg-surface px-1.5 py-1 text-xs"
                  >
                    <option value="0.4">40%</option>
                    <option value="0.55">55%</option>
                    <option value="0.72">72%</option>
                    <option value="0.9">90%</option>
                  </select>
                </label>
              </div>
            </div>
          </div>

          {/* Interactive Map + Live Multi-Hazard Site Inspector */}
          <section
            aria-label={copy(
              'Interactive Project NOAH Siquijor hazard map and site inspector',
              'Interactive nga mapa sa peligro ug tigsusi sa dapit'
            )}
            className="mb-10 rounded-xl border border-gray-300 bg-surface overflow-hidden shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  {copy(
                    'Interactive Siquijor Hazard Map & Point Inspector',
                    'Interactive nga Mapa sa Peligro sa Siquijor'
                  )}
                </h2>
                <p className="text-xs text-gray-600 mt-0.5" role="status">
                  {archiveError
                    ? `PMTiles error: ${archiveError}`
                    : archiveReady
                      ? copy(
                          'Click or tap anywhere on Siquijor to inspect all Project NOAH hazard layers at that exact spot · Switch to Satellite in top-right to view buildings',
                          'Pindota ang bisan asang bahin sa Siquijor aron makita ang tanang peligro sa maong dapit · Pilia ang Satellite sa tuo-ibabaw aron makita ang mga balay'
                        )
                      : copy(
                          'Streaming Siquijor Project NOAH PMTiles index…',
                          'Gikarga ang Siquijor Project NOAH PMTiles…'
                        )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleLocateMe}
                  disabled={locating}
                  className="inline-flex items-center gap-1.5 rounded-md border border-primary-300 bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-800 hover:bg-primary-100 disabled:opacity-60"
                >
                  <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                  {locating
                    ? copy('Checking GPS…', 'Gipangita…')
                    : copy('Check my location', 'Susiha ang akong lokasyon')}
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  className="inline-flex items-center gap-1 text-xs font-medium text-gray-700 hover:text-primary-700 underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy('Reset island view', 'Ibalik ang tibuok isla')}
                </button>
              </div>
            </div>

            {geoStatus && (
              <div
                role="status"
                className="px-4 py-2 text-xs bg-primary-50 border-b border-primary-200 text-primary-900"
              >
                {geoStatus}
              </div>
            )}

            <div className="grid lg:grid-cols-[1.6fr_1fr]">
              {/* Map + Legend Column */}
              <div className="border-b lg:border-b-0 lg:border-r border-gray-200 flex flex-col">
                <div className="relative isolate z-0 w-full h-[400px] sm:h-[500px] bg-blue-50 cursor-crosshair">
                  <div
                    ref={mapContainerRef}
                    className="w-full h-full"
                    role="region"
                    aria-label={copy(
                      'Project NOAH hazard map of Siquijor Province',
                      'Mapa sa Project NOAH alang sa Probinsya sa Siquijor'
                    )}
                  />
                </div>

                {/* Color Legend Bar */}
                <div className="p-3.5 bg-gray-50 border-t border-gray-200 space-y-2 text-xs">
                  {(mode === 'landslide' || mode === 'combined') && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <span className="font-bold text-gray-900 min-w-[140px]">
                        {copy(
                          'Landslide Susceptibility:',
                          'Peligro sa Landslide:'
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-xs shrink-0"
                          style={{
                            backgroundColor: NOAH_PALETTES.landslide[1],
                          }}
                        />
                        {copy(
                          'Low (1) — Continuous monitoring',
                          'Ubos (1) — Padayong pagbantay'
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-xs shrink-0"
                          style={{
                            backgroundColor: NOAH_PALETTES.landslide[2],
                          }}
                        />
                        {copy(
                          'Medium (2) — Slope protection needed',
                          'Kasarangan (2) — Kinahanglan og slope protection'
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-xs shrink-0"
                          style={{
                            backgroundColor: NOAH_PALETTES.landslide[3],
                          }}
                        />
                        {copy(
                          'High (3) — No dwelling zone',
                          'Taas (3) — Dili angay tukoran og balay'
                        )}
                      </span>
                    </div>
                  )}

                  {(mode === 'storm_surge' || mode === 'combined') && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <span className="font-bold text-gray-900 min-w-[140px]">
                        {copy(
                          `Storm Surge (${SSA_META[ssaTier].shortEn}):`,
                          `Daluyong (${SSA_META[ssaTier].shortCeb}):`
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-xs shrink-0"
                          style={{
                            backgroundColor: NOAH_PALETTES.storm_surge[1],
                          }}
                        />
                        {copy(
                          'Low (1) — 0.2–0.5 m surge depth',
                          'Ubos (1) — 0.2–0.5 m giladmon'
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-xs shrink-0"
                          style={{
                            backgroundColor: NOAH_PALETTES.storm_surge[2],
                          }}
                        />
                        {copy(
                          'Medium (2) — 0.5–1.5 m depth',
                          'Kasarangan (2) — 0.5–1.5 m giladmon'
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-xs shrink-0"
                          style={{
                            backgroundColor: NOAH_PALETTES.storm_surge[3],
                          }}
                        />
                        {copy(
                          'High (3) — > 1.5 m or high-velocity flow',
                          'Taas (3) — > 1.5 m o kusog nga sulog'
                        )}
                      </span>
                    </div>
                  )}

                  {mode === 'flood' && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <span className="font-bold text-gray-900 min-w-[140px]">
                        {copy(
                          'NOAH Flood Scale (Var):',
                          ' Sukod sa Baha sa NOAH:'
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-xs shrink-0"
                          style={{ backgroundColor: NOAH_PALETTES.flood[1] }}
                        />
                        {copy('Low (0–0.5 m)', 'Ubos (0–0.5 m)')}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-xs shrink-0"
                          style={{ backgroundColor: NOAH_PALETTES.flood[2] }}
                        />
                        {copy('Medium (>0.5–1.5 m)', 'Kasarangan (>0.5–1.5 m)')}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-xs shrink-0"
                          style={{ backgroundColor: NOAH_PALETTES.flood[3] }}
                        />
                        {copy('High (>1.5 m)', 'Taas (>1.5 m)')}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Live Multi-Hazard Site Inspector */}
              <div className="p-4 sm:p-5 flex flex-col justify-between gap-4 bg-surface">
                {inspected ? (
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-primary-700 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        {copy(
                          'Point Hazard Assessment (Zoom 14)',
                          'Taho sa Peligro sa Gipiling Dapit'
                        )}
                      </p>
                      <h3 className="text-lg font-bold text-gray-900 mt-0.5 leading-snug">
                        {inspected.label ||
                          copy(
                            `Pinned spot near ${inspected.municipality || 'Siquijor'}`,
                            `Gipiling dapit duol sa ${inspected.municipality || 'Siquijor'}`
                          )}
                      </h3>
                      <p className="text-xs font-mono text-gray-600 mt-0.5">
                        {inspected.lat.toFixed(5)}°N, {inspected.lon.toFixed(5)}
                        °E
                        {inspected.municipality
                          ? ` · ${inspected.municipality}`
                          : ''}
                      </p>
                    </div>

                    {inspected.loading || !inspected.report ? (
                      <p className="text-sm text-gray-600 py-4" role="status">
                        {copy(
                          'Evaluating zoom-14 vector hazard polygons…',
                          'Gisusi ang mga polygon sa peligro…'
                        )}
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {/* 1. Landslide */}
                        {(() => {
                          const ls = inspected.report.landslide;
                          const badge = severityBadgeStyle(ls);
                          return (
                            <div className="rounded-lg border border-gray-200 p-3">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                                  <Mountain
                                    className="w-3.5 h-3.5 text-amber-700"
                                    aria-hidden="true"
                                  />
                                  {copy(
                                    'Rain-Induced Landslide',
                                    'Landslide Tungod sa Ulan'
                                  )}
                                </span>
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${badge.bg}`}
                                >
                                  {copy(badge.en, badge.ceb)}
                                </span>
                              </div>
                              <p className="text-xs text-gray-600 mt-1.5">
                                {ls === 3
                                  ? copy(
                                      'Project NOAH guidance: High susceptibility / debris-flow runout — designated no-dwelling zone.',
                                      'Giya sa Project NOAH: Taas nga peligro sa landslide — dili angay tukoran og pinuy-anan.'
                                    )
                                  : ls === 2
                                    ? copy(
                                        'Project NOAH guidance: Build only with engineered slope protection and continuous monitoring.',
                                        'Giya sa Project NOAH: Kinahanglan og slope protection ug padayong pagbantay.'
                                      )
                                    : ls === 1
                                      ? copy(
                                          'Project NOAH guidance: Low susceptibility — monitor slopes during prolonged heavy rainfall.',
                                          'Giya sa Project NOAH: Ubos nga peligro — bantayi gihapon kon kusog ug dugay ang ulan.'
                                        )
                                      : copy(
                                          'Outside Project NOAH mapped landslide polygons at this coordinate.',
                                          'Gawas sa gimapa nga landslide zone sa Project NOAH niining koordinado.'
                                        )}
                              </p>
                            </div>
                          );
                        })()}

                        {/* 2. Storm Surge Matrix across SSA 1..4 */}
                        <div className="rounded-lg border border-gray-200 p-3">
                          <p className="text-xs font-bold text-gray-900 flex items-center gap-1.5 mb-2">
                            <Waves
                              className="w-3.5 h-3.5 text-indigo-700"
                              aria-hidden="true"
                            />
                            {copy(
                              'Coastal Storm Surge Exposure (SSA 1–4)',
                              'Peligro sa Storm Surge / Daluyong (SSA 1–4)'
                            )}
                          </p>
                          <div className="grid grid-cols-2 gap-1.5">
                            {([1, 2, 3, 4] as const).map(tier => {
                              const meta = SSA_META[tier];
                              const lvl = inspected.report![meta.layerId] ?? 0;
                              const badge = severityBadgeStyle(lvl);
                              return (
                                <button
                                  key={tier}
                                  type="button"
                                  onClick={() => {
                                    const next = new URLSearchParams(params);
                                    if (
                                      mode === 'flood' ||
                                      mode === 'landslide'
                                    ) {
                                      next.set('mode', 'storm_surge');
                                    }
                                    next.set('ssa', String(tier));
                                    setParams(next, { replace: true });
                                  }}
                                  className="flex items-center justify-between gap-1 rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-left hover:bg-gray-100"
                                >
                                  <span className="text-[11px] font-semibold text-gray-800">
                                    {meta.shortEn}
                                  </span>
                                  <span
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.bg}`}
                                  >
                                    {copy(badge.en, badge.ceb)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* 3. Flood coverage line */}
                        <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-gray-800 flex items-center gap-1.5">
                            <Droplets
                              className="w-3.5 h-3.5 text-primary-600"
                              aria-hidden="true"
                            />
                            {copy('Flood (5–100 yr):', 'Baha (5–100 yr):')}
                          </span>
                          <span className="text-gray-600">
                            {copy(
                              'Unmapped in NOAH Siquijor',
                              'Walay NOAH shapefile sa Siquijor'
                            )}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          mapRef.current?.setView(
                            [inspected.lat, inspected.lon],
                            17,
                            { animate: true }
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-50"
                      >
                        <LocateFixed
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                        {copy('Zoom to building level', 'I-zoom og duol')}
                      </button>
                      <a
                        href={googleDirectionsUrl(inspected.lat, inspected.lon)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-700"
                      >
                        <Navigation
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                        Google Maps
                      </a>
                    </div>

                    {/* Nearest Emergency Facility & Local MDRRMO Contacts */}
                    <div className="border-t border-gray-200 pt-3 space-y-2">
                      {nearestEmergencySite && (
                        <p className="text-xs text-gray-700">
                          <strong>
                            {copy(
                              'Nearest emergency station:',
                              'Pinakaduol nga estasyon sa emerhensiya:'
                            )}
                          </strong>{' '}
                          {nearestEmergencySite.site.name} (~
                          {formatDistanceKm(nearestEmergencySite.distanceKm)})
                        </p>
                      )}
                      {inspectedTownHotlines && (
                        <div>
                          <p className="text-xs font-semibold text-gray-800 mb-1.5">
                            {copy(
                              `${inspectedTownHotlines.municipality} emergency & DRRMO hotlines:`,
                              `Hotline sa emerhensiya sa ${inspectedTownHotlines.municipality}:`
                            )}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            <a
                              href="tel:911"
                              className="inline-flex items-center gap-1 rounded bg-error-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-error-700"
                            >
                              <Phone className="w-3 h-3" aria-hidden="true" />
                              911
                            </a>
                            {inspectedTownHotlines.entries
                              .slice(0, 2)
                              .flatMap(entry =>
                                entry.contactNumbers.slice(0, 1).map(num => (
                                  <a
                                    key={`${entry.office}-${num}`}
                                    href={`tel:${cleanTel(num)}`}
                                    className="inline-flex items-center gap-1 rounded border border-primary-300 bg-primary-50 px-2 py-1 text-xs font-semibold text-primary-800 hover:bg-primary-100"
                                  >
                                    <Phone
                                      className="w-3 h-3"
                                      aria-hidden="true"
                                    />
                                    {entry.office}: {num}
                                  </a>
                                ))
                              )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}

                <p className="text-[11px] text-gray-600 border-t border-gray-200 pt-3 leading-relaxed">
                  {copy(
                    'Regional 1:10,000 / 1:20,000 hazard polygons are for community planning and awareness. Follow official PAGASA, MGB, and PDRRMO evacuation directives during storms.',
                    'Kining mapa para sa kaamgohan ug pagplano sa komunidad. Sunda kanunay ang opisyal nga mando sa PAGASA, MGB, ug PDRRMO panahon sa bagyo.'
                  )}
                </p>
              </div>
            </div>
          </section>

          {/* Screened Public Facilities & Schools in Mapped NOAH Zones */}
          <section className="mb-10">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
              <div>
                <Heading level={2}>
                  {copy(
                    'Public facilities & schools hazard screening',
                    'Pagsusi sa peligro sa mga pasilidad ug eskwelahan'
                  )}
                </Heading>
                <p className="text-sm text-gray-700 mt-1 max-w-3xl">
                  {copy(
                    `${noahSummary.screeningSummary.sitesInAnyMappedZone} of ${noahSummary.screeningSummary.totalScreenedSites} OpenStreetMap-located public facilities (22) and schools (86) have pin coordinates inside a Project NOAH landslide or storm surge polygon at zoom 14.`,
                    `${noahSummary.screeningSummary.sitesInAnyMappedZone} sa ${noahSummary.screeningSummary.totalScreenedSites} ka pasilidad (22) ug eskwelahan (86) nga naa sa OpenStreetMap ang nahimutang sulod sa landslide o storm surge polygon sa Project NOAH.`
                  )}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSiteFilterMode('exposed')}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                    siteFilterMode === 'exposed'
                      ? 'border-gray-900 bg-gray-900 text-white'
                      : 'border-gray-300 bg-surface text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  {copy(
                    `Inside mapped zones (${noahSummary.screeningSummary.sitesInAnyMappedZone})`,
                    `Sulod sa sona (${noahSummary.screeningSummary.sitesInAnyMappedZone})`
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSiteFilterMode('all')}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                    siteFilterMode === 'all'
                      ? 'border-gray-900 bg-gray-900 text-white'
                      : 'border-gray-300 bg-surface text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  {copy(
                    `All screened sites (${noahSummary.screeningSummary.totalScreenedSites})`,
                    `Tanang gisusi (${noahSummary.screeningSummary.totalScreenedSites})`
                  )}
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 max-w-2xl mb-4">
              <div>
                <label
                  htmlFor="site-group-select"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Category', 'Kategorya')}
                </label>
                <select
                  id="site-group-select"
                  value={siteGroupFilter}
                  onChange={e =>
                    setSiteGroupFilter(
                      e.target.value as 'all' | 'facility' | 'school'
                    )
                  }
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="all">
                    {copy(
                      'Facilities & schools',
                      'Mga pasilidad ug eskwelahan'
                    )}
                  </option>
                  <option value="facility">
                    {copy(
                      'Hospitals, RHUs, police, fire & ports (22)',
                      'Ospital, RHU, pulis, bombero ug pantalan (22)'
                    )}
                  </option>
                  <option value="school">
                    {copy('Mapped schools (86)', 'Mga eskwelahan (86)')}
                  </option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="site-search-input"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy(
                    'Search facility or school',
                    'Pangitaa ang pasilidad o eskwelahan'
                  )}
                </label>
                <input
                  id="site-search-input"
                  type="search"
                  value={siteQuery}
                  maxLength={100}
                  onChange={e => updateParam('q', e.target.value)}
                  placeholder={copy(
                    'e.g. Port of Lazi, Basac, Cangmunag',
                    'pananglitan: Port of Lazi, Basac'
                  )}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                />
              </div>
            </div>

            {filteredScreenedSites.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredScreenedSites.map(site => {
                  const ls = site.hazards.landslide as 0 | NoahSeverity;
                  const ssa4 = site.hazards.storm_surge_ssa4 as
                    0 | NoahSeverity;
                  const ssa1 = site.hazards.storm_surge_ssa1 as
                    0 | NoahSeverity;
                  const lsBadge = severityBadgeStyle(ls);
                  const ssa4Badge = severityBadgeStyle(ssa4);

                  return (
                    <article
                      key={site.id}
                      className="rounded-lg border border-gray-300 bg-surface p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-primary-700">
                            {site.kindLabel}
                          </p>
                          <span className="text-xs text-gray-600">
                            {site.municipality}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-gray-900 mt-1">
                          {site.name}
                        </h3>
                        {site.barangay && (
                          <p className="text-xs text-gray-600 mt-0.5">
                            Barangay {site.barangay}, {site.municipality}
                          </p>
                        )}

                        <div className="mt-3 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-gray-700">
                              {copy('Landslide:', 'Landslide:')}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 font-semibold ${lsBadge.bg}`}
                            >
                              {copy(lsBadge.en, lsBadge.ceb)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-700">
                              {copy(
                                'Storm Surge (SSA 4):',
                                'Daluyong (SSA 4):'
                              )}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 font-semibold ${ssa4Badge.bg}`}
                            >
                              {copy(ssa4Badge.en, ssa4Badge.ceb)}
                            </span>
                          </div>
                          {ssa1 > 0 && (
                            <p className="text-[11px] text-amber-900 font-medium flex items-center gap-1 pt-0.5">
                              <AlertTriangle
                                className="w-3.5 h-3.5 text-amber-700 shrink-0"
                                aria-hidden="true"
                              />
                              {copy(
                                `Exposed even under SSA 1 (2–3 m surge: level ${ssa1})`,
                                `Apektado bisan sa SSA 1 (2–3 m daluyong: ang-ang ${ssa1})`
                              )}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-gray-100 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            inspectCoordinate(site.lat, site.lon, {
                              label: site.name,
                              municipality: site.municipality,
                              zoomTo: 16,
                            });
                            mapContainerRef.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'center',
                            });
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-primary-700 underline"
                        >
                          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                          {copy('Inspect on map', 'Tan-awa sa mapa')}
                        </button>
                        <Link
                          to={site.detailUrl}
                          className="text-gray-700 hover:text-primary-700 underline"
                        >
                          {copy('Directory record', 'Rekord sa direktoryo')} →
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-lg bg-gray-50 border border-gray-200 p-6 text-sm text-gray-700">
                {copy(
                  'No screened facilities or schools match your current filters.',
                  'Walay pasilidad o eskwelahan nga mitugma sa imong filter.'
                )}
              </p>
            )}
          </section>

          {/* Province-wide Siquijor Hazard Area Table */}
          <section className="mb-10">
            <Heading level={2} className="mb-2">
              {copy(
                'Siquijor mapped hazard area by Project NOAH layer',
                'Gilapdon sa gimapa nga peligro sa Siquijor matag layer'
              )}
            </Heading>
            <p className="text-sm text-gray-700 mb-4 max-w-3xl">
              {copy(
                'Surface areas (km² and hectares) are computed from zoom-14 vector polygons clipped strictly to non-overlapping Siquijor tile boundaries.',
                'Ang gilapdon (km² ug ektarya) gikalkulo gikan sa zoom-14 vector polygons sa Siquijor.'
              )}
            </p>
            <div className="overflow-x-auto border border-gray-300 rounded-lg">
              <table className="w-full text-sm text-left">
                <thead className="bg-primary-50 text-gray-900">
                  <tr>
                    <th scope="col" className="p-3.5">
                      {copy('Project NOAH Layer', 'Layer sa Project NOAH')}
                    </th>
                    <th scope="col" className="p-3.5 text-right">
                      {copy('Low (km²)', 'Ubos (km²)')}
                    </th>
                    <th scope="col" className="p-3.5 text-right">
                      {copy('Medium (km²)', 'Kasarangan (km²)')}
                    </th>
                    <th scope="col" className="p-3.5 text-right">
                      {copy('High (km²)', 'Taas (km²)')}
                    </th>
                    <th scope="col" className="p-3.5 text-right">
                      {copy('Total (km²)', 'Tibuok (km²)')}
                    </th>
                    <th scope="col" className="p-3.5 text-right">
                      {copy('Hectares', 'Ektarya')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    {
                      id: 'landslide' as NoahLayerId,
                      label: copy(
                        'Rain-Induced Landslide (incl. merged Flow-R debris flow)',
                        'Landslide tungod sa ulan (apil ang Flow-R debris flow)'
                      ),
                      onSelect: () => setHazardMode('landslide'),
                    },
                    {
                      id: 'storm_surge_ssa1' as NoahLayerId,
                      label: copy(
                        'Storm Surge Advisory 1 (2.01–3.0 m peak tide)',
                        'Storm Surge Advisory 1 (2.01–3.0 m daluyong)'
                      ),
                      onSelect: () => {
                        const next = new URLSearchParams(params);
                        next.set('mode', 'storm_surge');
                        next.set('ssa', '1');
                        setParams(next, { replace: true });
                      },
                    },
                    {
                      id: 'storm_surge_ssa2' as NoahLayerId,
                      label: copy(
                        'Storm Surge Advisory 2 (3.01–4.0 m peak tide)',
                        'Storm Surge Advisory 2 (3.01–4.0 m daluyong)'
                      ),
                      onSelect: () => {
                        const next = new URLSearchParams(params);
                        next.set('mode', 'storm_surge');
                        next.set('ssa', '2');
                        setParams(next, { replace: true });
                      },
                    },
                    {
                      id: 'storm_surge_ssa3' as NoahLayerId,
                      label: copy(
                        'Storm Surge Advisory 3 (4.01–5.0 m peak tide)',
                        'Storm Surge Advisory 3 (4.01–5.0 m daluyong)'
                      ),
                      onSelect: () => {
                        const next = new URLSearchParams(params);
                        next.set('mode', 'storm_surge');
                        next.set('ssa', '3');
                        setParams(next, { replace: true });
                      },
                    },
                    {
                      id: 'storm_surge_ssa4' as NoahLayerId,
                      label: copy(
                        'Storm Surge Advisory 4 (> 5.0 m peak tide)',
                        'Storm Surge Advisory 4 (> 5.0 m daluyong)'
                      ),
                      onSelect: () => {
                        const next = new URLSearchParams(params);
                        next.set('mode', 'storm_surge');
                        next.set('ssa', '4');
                        setParams(next, { replace: true });
                      },
                    },
                    {
                      id: 'flood_100yr' as NoahLayerId,
                      label: copy(
                        'Flood Return Periods (5-yr / 25-yr / 100-yr — no Siquijor shapefile published)',
                        'Baha (5-yr / 25-yr / 100-yr — walay shapefile sa Siquijor)'
                      ),
                      onSelect: () => setHazardMode('flood'),
                    },
                  ].map(row => {
                    const st = layerStatsById.get(row.id);
                    return (
                      <tr
                        key={row.id}
                        className="border-t border-gray-200 hover:bg-primary-50"
                      >
                        <th scope="row" className="p-3.5 font-medium">
                          <button
                            type="button"
                            onClick={row.onSelect}
                            className="text-primary-700 underline text-left"
                          >
                            {row.label}
                          </button>
                        </th>
                        <td className="p-3.5 text-right font-mono">
                          {st?.hasSiquijorData ? st.lowKm2.toFixed(2) : '—'}
                        </td>
                        <td className="p-3.5 text-right font-mono">
                          {st?.hasSiquijorData ? st.mediumKm2.toFixed(2) : '—'}
                        </td>
                        <td className="p-3.5 text-right font-mono font-semibold">
                          {st?.hasSiquijorData ? st.highKm2.toFixed(2) : '—'}
                        </td>
                        <td className="p-3.5 text-right font-mono font-bold">
                          {st?.hasSiquijorData ? st.totalKm2.toFixed(2) : '—'}
                        </td>
                        <td className="p-3.5 text-right font-mono">
                          {st?.hasSiquijorData
                            ? st.totalHectares.toLocaleString('en-PH')
                            : copy('Not published', 'Wala gipatik')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <BuildingExposureSection />

          {/* Methodology, Citations, Caveats & Open Downloads */}
          <details className="border-t border-gray-300 pt-6" open>
            <summary className="cursor-pointer font-semibold text-primary-700">
              {copy(
                'Methodology, coverage caveats, licensing & open GIS downloads',
                'Pamaagi, limitasyon sa datos, lisensya ug open GIS downloads'
              )}
            </summary>
            <div className="mt-4 space-y-3 text-sm text-gray-700 max-w-4xl">
              <p>{noahSummary.metadata.siquijorCoverageNote}</p>
              <p>{noahSummary.metadata.caveat}</p>
              <p>
                {copy(
                  'Primary scientific sources: ',
                  'Mga nag-unang tinubdan: '
                )}
                <strong>
                  Project NOAH /{' '}
                  <a
                    href="https://noah.up.edu.ph/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-700 underline"
                  >
                    UP Resilience Institute (UP NOAH Center)
                  </a>
                </strong>
                , <strong>DOST</strong>, <strong>PAGASA</strong>, and{' '}
                <strong>
                  UP National Institute of Geological Sciences (NIGS)
                </strong>
                ; cloud-optimized PMTiles compilation curated by{' '}
                <a
                  href={noahSummary.metadata.datasetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-700 underline"
                >
                  BetterGov.ph Open Data (Dataset 22)
                  <ExternalLink
                    className="w-3 h-3 inline ml-0.5"
                    aria-hidden="true"
                  />
                </a>
                . Distributed under the{' '}
                <a
                  href={noahSummary.metadata.licenseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-700 underline"
                >
                  {noahSummary.metadata.license}
                </a>
                .
              </p>

              <div className="flex flex-wrap gap-5 pt-2">
                <a
                  href={noahSummary.metadata.publicPmtilesDownload}
                  download
                  className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {copy(
                    'Download Siquijor NOAH vector tiles (PMTiles · 3.16 MB)',
                    'I-download ang Siquijor NOAH vector tiles (PMTiles · 3.16 MB)'
                  )}
                </a>
                <a
                  href={noahSummary.metadata.publicSummaryDownload}
                  download
                  className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {copy(
                    'Download hazard area & screening summary (JSON)',
                    'I-download ang summary sa peligro (JSON)'
                  )}
                </a>
                <a
                  href={noahSummary.metadata.publicExposureCsvDownload}
                  download
                  className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {copy(
                    'Download 108-site facility & school screening (CSV)',
                    'I-download ang talaan sa 108 ka pasilidad ug eskwelahan (CSV)'
                  )}
                </a>
              </div>
            </div>
          </details>
        </Section>
      </main>
    </>
  );
}
