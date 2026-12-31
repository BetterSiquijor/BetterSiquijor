import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  Compass,
  Download,
  ExternalLink,
  Filter,
  Globe,
  Info,
  Layers,
  MapPin,
  Maximize2,
  Mountain,
  RotateCcw,
  Search as SearchIcon,
  ShieldAlert,
  Sparkles,
  Target,
  Wind,
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import {
  buildGeodesicRingLatLngs,
  CATEGORY_ORDER,
  CATEGORY_RANK,
  CATEGORY_STYLE,
  decodeTrackTuples,
  findNearestStormAtLatLng,
  formatProximityLabel,
  formatShortDate,
  formatStormName,
  loadPhilippinesTyphoons,
  loadTyphoonPoints,
  SIQUIJOR_CENTER,
  SIQUIJOR_TOWNS,
  typhoonSummary,
  windKtToCategory,
  type DecodedPhilippinesTyphoons,
  type RawTrackTuple,
  type TrackPoint,
  type TyphoonCategory,
  type TyphoonStormRecord,
} from '../lib/typhoonTracks';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';
import StormInspector from '../components/typhoons/StormInspector';
import TyphoonCharts from '../components/typhoons/TyphoonCharts';
import TyphoonAtlasGallery from '../components/typhoons/TyphoonAtlasGallery';

type ScopePreset =
  | 'within_100km'
  | 'direct'
  | 'within_50km'
  | 'landmarks'
  | 'all'
  | 'philippines';

type IntensityFilter =
  'all' | 'ts_plus' | 'cat1_plus' | 'cat3_plus' | 'cat4_plus' | 'unrated';

type EraFilter = 'all' | '2000_2026' | '1945_1999' | '1884_1944';
type SortKey =
  'date_desc' | 'date_asc' | 'dist_asc' | 'local_desc' | 'life_desc';

const PAGE_SIZE = 25;
const fmt = (n: number) => n.toLocaleString('en-PH');

const LANDMARK_BY_SID = new Map(
  typhoonSummary.curated.landmarks.map(item => [item.sid, item])
);
const STORM_BY_SID = new Map<string, TyphoonStormRecord>(
  typhoonSummary.storms.map(s => [s.sid, s])
);
const DIRECT_CROSSINGS = typhoonSummary.curated.directCrossingSids
  .map(sid => STORM_BY_SID.get(sid))
  .filter((s): s is TyphoonStormRecord => Boolean(s));

const VALID_SCOPES = new Set<ScopePreset>([
  'within_100km',
  'direct',
  'within_50km',
  'landmarks',
  'all',
  'philippines',
]);

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function closestPointIndex(points: TrackPoint[]): number {
  if (points.length === 0) return 0;
  let bestI = 0;
  let bestD = Infinity;
  for (let i = 0; i < points.length; i++) {
    if (points[i].distKm < bestD) {
      bestD = points[i].distKm;
      bestI = i;
    }
  }
  return bestI;
}

export default function Typhoons() {
  const { copy, bisaya } = useLanguage();
  const [params, setParams] = useSearchParams();

  const rawScope = params.get('scope') as ScopePreset | null;
  const scope: ScopePreset =
    rawScope && VALID_SCOPES.has(rawScope) ? rawScope : 'within_100km';
  const query = (params.get('q') || '').slice(0, 100);
  const intensity = (params.get('intensity') || 'all') as IntensityFilter;
  const monthParam = params.get('month') || '';
  const era = (params.get('era') || 'all') as EraFilter;
  const province = params.get('province') || '';
  const sortBy = (params.get('sort') || 'date_desc') as SortKey;
  const selectedSidParam = params.get('storm') || '';

  const [showRings, setShowRings] = useState(true);
  const [showTowns, setShowTowns] = useState(true);
  const [mapZoom, setMapZoom] = useState(8);
  const [spotlightTab, setSpotlightTab] = useState<'landmarks' | 'direct'>(
    'landmarks'
  );
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [pointsBySid, setPointsBySid] = useState<Record<
    string,
    RawTrackTuple[]
  > | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [phData, setPhData] = useState<DecodedPhilippinesTyphoons | null>(null);
  const [phError, setPhError] = useState<string | null>(null);

  const needsPhilippinesData =
    scope === 'philippines' ||
    (Boolean(selectedSidParam) && !STORM_BY_SID.has(selectedSidParam));

  // Playback state keyed to storm SID so switching storms resets cleanly without effect cascades
  const [playback, setPlayback] = useState<{
    sid: string;
    idx: number;
    playing: boolean;
  }>({ sid: '', idx: 0, playing: false });

  const mapSectionRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const canvasRendererRef = useRef<L.Canvas | null>(null);
  const ringsGroupRef = useRef<L.LayerGroup | null>(null);
  const townsGroupRef = useRef<L.LayerGroup | null>(null);
  const tracksGroupRef = useRef<L.LayerGroup | null>(null);
  const highlightGroupRef = useRef<L.LayerGroup | null>(null);
  const eyeMarkerRef = useRef<L.CircleMarker | null>(null);

  const pointsLoading = needsPhilippinesData
    ? phData === null && phError === null
    : pointsBySid === null && loadError === null;

  // Lazy-fetch compact Visayas track points (33,236 fixes across 519 storms, ~378 KB gzip)
  useEffect(() => {
    let cancelled = false;
    loadTyphoonPoints()
      .then(payload => {
        if (!cancelled) setPointsBySid(payload.pointsBySid);
      })
      .catch(err => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : 'Failed to load track points'
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Lazy-fetch all 2,478 Philippines full-track cyclones (147,173 fixes, ~1.05 MB gzip) on demand
  useEffect(() => {
    if (!needsPhilippinesData || phData) return;
    let cancelled = false;
    loadPhilippinesTyphoons()
      .then(data => {
        if (!cancelled) {
          setPhData(data);
          setPhError(null);
        }
      })
      .catch(err => {
        if (!cancelled) {
          setPhError(
            err instanceof Error
              ? err.message
              : 'Failed to load Philippines typhoon archive'
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [needsPhilippinesData, phData]);

  const activePointsBySid = useMemo(() => {
    if (phData && (scope === 'philippines' || needsPhilippinesData)) {
      return phData.pointsBySid;
    }
    return pointsBySid;
  }, [phData, scope, needsPhilippinesData, pointsBySid]);

  const selectedStorm = selectedSidParam
    ? (STORM_BY_SID.get(selectedSidParam) ??
      phData?.stormBySid.get(selectedSidParam) ??
      null)
    : null;

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      setParams(
        prev => {
          const next = new URLSearchParams(prev);
          if (value) next.set(key, value);
          else next.delete(key);
          return next;
        },
        { replace: true }
      );
      setVisibleLimit(PAGE_SIZE);
    },
    [setParams, setVisibleLimit]
  );

  const handleSelectStorm = useCallback(
    (sid: string | null, scrollToMap = false) => {
      setParams(
        prev => {
          const next = new URLSearchParams(prev);
          if (sid) next.set('storm', sid);
          else next.delete('storm');
          return next;
        },
        { replace: true }
      );
      if (scrollToMap && mapSectionRef.current) {
        mapSectionRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    },
    [setParams]
  );

  const resetFilters = useCallback(() => {
    setParams(
      prev => {
        const next = new URLSearchParams();
        const currentStorm = prev.get('storm');
        if (currentStorm) next.set('storm', currentStorm);
        return next;
      },
      { replace: true }
    );
    setVisibleLimit(PAGE_SIZE);
  }, [setParams, setVisibleLimit]);

  const activeMonthNumber = useMemo(() => {
    if (!monthParam || monthParam === 'peak') return null;
    const n = Number(monthParam);
    return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
  }, [monthParam]);

  const filteredStorms = useMemo(() => {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const sourceList =
      scope === 'philippines'
        ? (phData?.storms ?? typhoonSummary.storms)
        : typhoonSummary.storms;

    const list = sourceList.filter(s => {
      // Scope preset
      if (scope === 'direct' && !s.crossedSiquijor) return false;
      if (scope === 'within_50km' && s.minDistKm > 50) return false;
      if (scope === 'within_100km' && s.minDistKm > 100) return false;
      if (scope === 'landmarks' && !LANDMARK_BY_SID.has(s.sid)) return false;

      // Intensity filter (checks lifetime peak category)
      const peakRank =
        CATEGORY_RANK[s.lifetimePeak.cat as TyphoonCategory] ?? 0;
      if (intensity === 'ts_plus' && peakRank < CATEGORY_RANK.TS) return false;
      if (intensity === 'cat1_plus' && peakRank < CATEGORY_RANK['Cat 1'])
        return false;
      if (intensity === 'cat3_plus' && peakRank < CATEGORY_RANK['Cat 3'])
        return false;
      if (intensity === 'cat4_plus' && peakRank < CATEGORY_RANK['Cat 4'])
        return false;
      if (intensity === 'unrated' && s.lifetimePeak.cat !== 'Unrated')
        return false;

      // Month / Seasonality
      if (monthParam === 'peak' && ![11, 12, 1, 2].includes(s.month))
        return false;
      if (activeMonthNumber !== null && s.month !== activeMonthNumber)
        return false;

      // Era
      if (era === '2000_2026' && s.season < 2000) return false;
      if (era === '1945_1999' && (s.season < 1945 || s.season > 1999))
        return false;
      if (era === '1884_1944' && s.season > 1944) return false;

      // Province crossed
      if (province && !s.provinces.includes(province)) return false;

      // Free-text query
      if (words.length > 0) {
        const hay =
          `${s.season} ${s.name} ${s.pagasaName || ''} ${s.sid} ${s.provinces.join(' ')} ${s.localPeak.cat} ${s.lifetimePeak.cat}`.toLowerCase();
        if (!words.every(w => hay.includes(w))) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'date_asc') return a.startUtc.localeCompare(b.startUtc);
      if (sortBy === 'dist_asc')
        return (
          a.minDistKm - b.minDistKm || b.startUtc.localeCompare(a.startUtc)
        );
      if (sortBy === 'local_desc') {
        return (
          (b.localPeak.maxWindKt ?? -1) - (a.localPeak.maxWindKt ?? -1) ||
          a.minDistKm - b.minDistKm
        );
      }
      if (sortBy === 'life_desc') {
        return (
          (b.lifetimePeak.maxWindKt ?? -1) - (a.lifetimePeak.maxWindKt ?? -1) ||
          a.minDistKm - b.minDistKm
        );
      }
      return b.startUtc.localeCompare(a.startUtc);
    });

    return list;
  }, [
    scope,
    phData,
    intensity,
    monthParam,
    activeMonthNumber,
    era,
    province,
    query,
    sortBy,
  ]);

  const selectedTrackPoints = useMemo<TrackPoint[] | null>(() => {
    if (!selectedStorm || !activePointsBySid) return null;
    const raw =
      activePointsBySid[selectedStorm.sid] ??
      pointsBySid?.[selectedStorm.sid] ??
      phData?.pointsBySid[selectedStorm.sid];
    return raw ? decodeTrackTuples(raw) : null;
  }, [selectedStorm, activePointsBySid, pointsBySid, phData]);

  const defaultSelectedIdx = useMemo(() => {
    if (!selectedTrackPoints) return 0;
    return closestPointIndex(selectedTrackPoints);
  }, [selectedTrackPoints]);

  const activePlaybackIdx =
    selectedStorm && playback.sid === selectedStorm.sid
      ? Math.min(
          playback.idx,
          Math.max(0, (selectedTrackPoints?.length ?? 1) - 1)
        )
      : defaultSelectedIdx;

  const isPlaying =
    Boolean(selectedStorm) &&
    playback.sid === selectedStorm?.sid &&
    playback.playing;

  // Step-by-step track playback interval
  useEffect(() => {
    if (!isPlaying || !selectedStorm || !selectedTrackPoints) return;
    const maxIdx = selectedTrackPoints.length - 1;
    const timer = window.setInterval(() => {
      setPlayback(prev => {
        if (prev.sid !== selectedStorm.sid || !prev.playing) return prev;
        if (prev.idx >= maxIdx) {
          return { ...prev, playing: false };
        }
        return { ...prev, idx: prev.idx + 1 };
      });
    }, 260);
    return () => window.clearInterval(timer);
  }, [isPlaying, selectedStorm, selectedTrackPoints]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const canvasRenderer = L.canvas({ padding: 0.5 });
    canvasRendererRef.current = canvasRenderer;

    const map = L.map(mapContainerRef.current, {
      preferCanvas: true,
      renderer: canvasRenderer,
      center: [SIQUIJOR_CENTER.lat + 0.15, SIQUIJOR_CENTER.lon],
      zoom: 8,
      minZoom: 3,
      maxZoom: 15,
      scrollWheelZoom: false,
    });

    const satelliteBase = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution:
          'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
      }
    );

    const satelliteLabels = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{x}/{y}',
      {
        maxZoom: 19,
        opacity: 0.85,
        attribution: 'Labels &copy; Esri',
      }
    );

    const satelliteWithLabels = L.layerGroup([satelliteBase, satelliteLabels]);

    const esriOcean = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/{z}/{x}/{y}',
      {
        maxZoom: 13,
        attribution:
          'Tiles &copy; Esri &mdash; GEBCO, NOAA, National Geographic',
      }
    );

    const osmLayer = L.tileLayer(
      'https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png',
      {
        subdomains: 'abc',
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors · OSM France',
      }
    );

    const esriStreet = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri &mdash; World Street Map',
      }
    );

    satelliteWithLabels.addTo(map);
    L.control
      .layers(
        {
          'Satellite & labels (Esri)': satelliteWithLabels,
          'Ocean bathymetry (Esri)': esriOcean,
          OpenStreetMap: osmLayer,
          'Street & relief (Esri)': esriStreet,
        },
        undefined,
        { position: 'topright' }
      )
      .addTo(map);

    ringsGroupRef.current = L.layerGroup().addTo(map);
    townsGroupRef.current = L.layerGroup().addTo(map);
    tracksGroupRef.current = L.layerGroup().addTo(map);
    highlightGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const handleZoomEnd = () => {
      setMapZoom(map.getZoom());
    };
    map.on('zoomend', handleZoomEnd);

    return () => {
      map.off('zoomend', handleZoomEnd);
      map.remove();
      mapRef.current = null;
      canvasRendererRef.current = null;
      ringsGroupRef.current = null;
      townsGroupRef.current = null;
      tracksGroupRef.current = null;
      highlightGroupRef.current = null;
      eyeMarkerRef.current = null;
    };
  }, []);

  // Draw geodesic range rings around Siquijor Island (25, 50, 100, 150 km)
  useEffect(() => {
    const group = ringsGroupRef.current;
    const renderer = canvasRendererRef.current;
    if (!group || !renderer) return;
    group.clearLayers();
    if (!showRings) return;

    const ringSpecs = [
      { km: 25, color: '#fde047', dash: '3 4', weight: 1.2, opacity: 0.78 },
      { km: 50, color: '#fef08a', dash: '5 5', weight: 1.35, opacity: 0.8 },
      { km: 100, color: '#7dd3fc', dash: '6 5', weight: 1.2, opacity: 0.65 },
      { km: 150, color: '#93c5fd', dash: '8 6', weight: 1.0, opacity: 0.45 },
    ];

    for (const r of ringSpecs) {
      const latlngs = buildGeodesicRingLatLngs(
        SIQUIJOR_CENTER.lat,
        SIQUIJOR_CENTER.lon,
        r.km
      );
      L.polyline(latlngs, {
        renderer,
        color: r.color,
        weight: r.weight,
        dashArray: r.dash,
        opacity: r.opacity,
        interactive: false,
      }).addTo(group);

      // Avoid stacking 4 ring labels at national/Pacific zoom levels (<=6)
      if (mapZoom >= 7 || (mapZoom === 6 && r.km === 150)) {
        const rad = (225 * Math.PI) / 180;
        const dLat = (r.km * Math.sin(rad)) / 111.32;
        const dLon =
          (r.km * Math.cos(rad)) /
          (111.32 * Math.cos((SIQUIJOR_CENTER.lat * Math.PI) / 180));
        L.marker([SIQUIJOR_CENTER.lat + dLat, SIQUIJOR_CENTER.lon + dLon], {
          interactive: false,
          icon: L.divIcon({
            className: '',
            html: `<span style="display:inline-block;padding:1px 5px;border-radius:4px;background:rgba(6,17,30,0.85);color:${r.color};font-size:10px;font-weight:700;border:1px solid rgba(148,163,184,0.35);white-space:nowrap;">${r.km} km</span>`,
            iconSize: [44, 16],
            iconAnchor: [22, 8],
          }),
        }).addTo(group);
      }
    }

    // At Philippines / Western Pacific zoom (<=5), display a single crisp Siquijor locator badge
    if (mapZoom <= 5) {
      L.marker([SIQUIJOR_CENTER.lat, SIQUIJOR_CENTER.lon], {
        interactive: false,
        icon: L.divIcon({
          className: '',
          html: `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:999px;background:rgba(6,17,30,0.92);color:#fde047;font-size:10px;font-weight:800;letter-spacing:0.03em;border:1.5px solid #fde047;box-shadow:0 2px 8px rgba(0,0,0,0.55);white-space:nowrap;">★ SIQUIJOR</span>`,
          iconSize: [78, 20],
          iconAnchor: [39, -6],
        }),
      }).addTo(group);
    }
  }, [showRings, mapZoom]);

  // Draw Siquijor's 6 coastal municipalities
  useEffect(() => {
    const group = townsGroupRef.current;
    const renderer = canvasRendererRef.current;
    if (!group || !renderer) return;
    group.clearLayers();
    if (!showTowns) return;

    for (const town of SIQUIJOR_TOWNS) {
      L.circleMarker([town.lat, town.lon], {
        renderer,
        radius: 4,
        color: '#06111e',
        weight: 1.4,
        fillColor: '#fde047',
        fillOpacity: 0.95,
      })
        .bindTooltip(`${town.name}, Siquijor`, {
          direction: 'top',
          offset: [0, -4],
        })
        .addTo(group);
    }
  }, [showTowns]);

  // Auto-adjust viewport gently when changing preset scope (without overriding selected storm)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || selectedStorm) return;
    if (scope === 'direct') {
      map.setView([SIQUIJOR_CENTER.lat, SIQUIJOR_CENTER.lon], 10, {
        animate: true,
      });
    } else if (scope === 'within_50km') {
      map.setView([SIQUIJOR_CENTER.lat, SIQUIJOR_CENTER.lon], 9, {
        animate: true,
      });
    } else if (scope === 'within_100km') {
      map.setView([SIQUIJOR_CENTER.lat + 0.12, SIQUIJOR_CENTER.lon], 8, {
        animate: true,
      });
    } else if (scope === 'philippines') {
      map.setView([12.6, 122.6], 5, { animate: true });
    } else {
      map.setView([9.85, 123.7], 7, { animate: true });
    }
  }, [scope, selectedStorm]);

  // Render filtered historical tracks (segment-colored by 1-min SSHWS intensity)
  useEffect(() => {
    const group = tracksGroupRef.current;
    const renderer = canvasRendererRef.current;
    const map = mapRef.current;
    if (!group || !renderer || !map) return;
    group.clearLayers();
    if (!activePointsBySid) return;

    const hasSelection = Boolean(selectedStorm);
    const isDense = filteredStorms.length > 120;
    const isUltraDense = filteredStorms.length > 600;
    const useLandmarkColors = scope === 'landmarks' && !hasSelection;

    // For >600 storms (e.g., all 2,478 Philippines tracks), batch segments into 8 Canvas
    // multi-polylines (one per SSHWS category) for smooth 60 FPS pan/zoom + map click hit-test.
    if (isUltraDense) {
      const segmentsByCat: Record<TyphoonCategory, [number, number][][]> = {
        Unrated: [],
        TD: [],
        TS: [],
        'Cat 1': [],
        'Cat 2': [],
        'Cat 3': [],
        'Cat 4': [],
        'Cat 5': [],
      };

      for (const storm of filteredStorms) {
        if (selectedStorm && storm.sid === selectedStorm.sid) continue;
        const rawPts = activePointsBySid[storm.sid];
        if (!rawPts || rawPts.length < 2) continue;

        let runCat: TyphoonCategory | null = null;
        let runCoords: [number, number][] = [];

        const flushBatch = () => {
          if (runCat && runCoords.length >= 2) {
            segmentsByCat[runCat].push(runCoords);
          }
        };

        for (let i = 0; i < rawPts.length - 1; i++) {
          const p0 = rawPts[i];
          const p1 = rawPts[i + 1];
          if (Math.abs(p1[1] - p0[1]) > 10) {
            flushBatch();
            runCat = null;
            runCoords = [];
            continue;
          }
          const w0 = p0[2];
          const w1 = p1[2];
          const avgW =
            w0 !== null && w1 !== null ? (w0 + w1) * 0.5 : (w0 ?? w1 ?? null);
          const segCat = windKtToCategory(avgW);
          if (segCat === runCat) {
            runCoords.push([p1[0], p1[1]]);
          } else {
            flushBatch();
            runCat = segCat;
            runCoords = [
              [p0[0], p0[1]],
              [p1[0], p1[1]],
            ];
          }
        }
        flushBatch();
      }

      for (const cat of CATEGORY_ORDER) {
        const lines = segmentsByCat[cat];
        if (lines.length === 0) continue;
        const st = CATEGORY_STYLE[cat];
        const opacity = hasSelection
          ? Math.min(0.14, st.opacity * 0.16)
          : cat === 'Cat 5'
            ? 0.58
            : cat === 'Cat 4'
              ? 0.48
              : cat === 'Cat 3'
                ? 0.4
                : cat === 'Unrated'
                  ? 0.16
                  : 0.28;
        const weight = hasSelection
          ? 0.75
          : cat === 'Cat 5'
            ? 1.5
            : cat === 'Cat 4'
              ? 1.25
              : 0.9;
        L.polyline(lines, {
          renderer,
          color: st.color,
          weight,
          opacity,
          interactive: false,
        }).addTo(group);
      }

      const onMapClick = (ev: L.LeafletMouseEvent) => {
        const zoom = map.getZoom();
        const toleranceDeg = Math.max(
          0.08,
          Math.min(1.8, 1.8 / Math.pow(2, zoom - 4))
        );
        const hit = findNearestStormAtLatLng(
          ev.latlng.lat,
          ev.latlng.lng,
          filteredStorms,
          activePointsBySid,
          toleranceDeg
        );
        if (hit) handleSelectStorm(hit.sid);
      };
      map.on('click', onMapClick);
      return () => {
        map.off('click', onMapClick);
      };
    }

    // Sort weaker storms beneath stronger storms so Cat 4–5 tracks shine on top
    const ordered = [...filteredStorms].sort(
      (a, b) =>
        (CATEGORY_RANK[a.lifetimePeak.cat as TyphoonCategory] ?? 0) -
        (CATEGORY_RANK[b.lifetimePeak.cat as TyphoonCategory] ?? 0)
    );

    for (const storm of ordered) {
      if (selectedStorm && storm.sid === selectedStorm.sid) continue;
      const rawPts = activePointsBySid[storm.sid];
      if (!rawPts || rawPts.length < 2) continue;

      const lm = LANDMARK_BY_SID.get(storm.sid);
      const tooltipHtml = `<strong>${escapeHtml(formatStormName(storm))}</strong><br/>${escapeHtml(formatProximityLabel(storm, bisaya))} · ${escapeHtml(storm.localPeak.cat)} ${escapeHtml(bisaya ? 'duol' : 'local')} / ${escapeHtml(storm.lifetimePeak.cat)} ${escapeHtml(bisaya ? 'peak' : 'peak')}`;

      if (useLandmarkColors && lm) {
        const latlngs: [number, number][] = [];
        for (const p of rawPts) latlngs.push([p[0], p[1]]);
        const line = L.polyline(latlngs, {
          renderer,
          color: lm.color,
          weight: 2.8,
          opacity: 0.92,
          dashArray: lm.dashed ? '6 5' : undefined,
        });
        line.bindTooltip(tooltipHtml, { sticky: true });
        line.on('click', () => handleSelectStorm(storm.sid));
        line.addTo(group);
        continue;
      }

      // Group contiguous same-category segments to minimize Leaflet layer count while preserving exact segment intensity colors!
      let runCat: TyphoonCategory | null = null;
      let runCoords: [number, number][] = [];

      const flushRun = () => {
        if (!runCat || runCoords.length < 2) return;
        const st = CATEGORY_STYLE[runCat];
        const baseOpacity = hasSelection
          ? Math.min(0.22, st.opacity * 0.25)
          : isDense
            ? Math.max(0.24, st.opacity * 0.62)
            : Math.min(0.95, st.opacity * 0.95);
        const weight = hasSelection
          ? Math.max(1.1, st.weight * 0.72)
          : isDense
            ? Math.max(1.0, st.weight * 0.72)
            : st.weight;

        const segLine = L.polyline(runCoords, {
          renderer,
          color: st.color,
          weight,
          opacity: baseOpacity,
          dashArray: storm.trackType.toUpperCase().includes('PROVISIONAL')
            ? '5 4'
            : undefined,
        });
        segLine.bindTooltip(tooltipHtml, { sticky: true });
        segLine.on('click', () => handleSelectStorm(storm.sid));
        segLine.addTo(group);
      };

      for (let i = 0; i < rawPts.length - 1; i++) {
        const p0 = rawPts[i];
        const p1 = rawPts[i + 1];
        if (Math.abs(p1[1] - p0[1]) > 10) {
          flushRun();
          runCat = null;
          runCoords = [];
          continue;
        }
        const w0 = p0[2];
        const w1 = p1[2];
        const avgW =
          w0 !== null && w1 !== null ? (w0 + w1) * 0.5 : (w0 ?? w1 ?? null);
        const segCat = windKtToCategory(avgW);
        if (segCat === runCat) {
          runCoords.push([p1[0], p1[1]]);
        } else {
          flushRun();
          runCat = segCat;
          runCoords = [
            [p0[0], p0[1]],
            [p1[0], p1[1]],
          ];
        }
      }
      flushRun();
    }
  }, [
    filteredStorms,
    activePointsBySid,
    selectedStorm,
    scope,
    bisaya,
    handleSelectStorm,
  ]);

  // Render spotlighted selected storm track + clickable 6-hourly fix dots + closest approach star
  useEffect(() => {
    const group = highlightGroupRef.current;
    const renderer = canvasRendererRef.current;
    const map = mapRef.current;
    if (!group || !renderer || !map) return;
    group.clearLayers();
    eyeMarkerRef.current = null;

    if (
      !selectedStorm ||
      !selectedTrackPoints ||
      selectedTrackPoints.length === 0
    )
      return;

    const allCoords: [number, number][] = selectedTrackPoints.map(p => [
      p.lat,
      p.lon,
    ]);

    // Dark contrast outline halo under selected track
    if (allCoords.length >= 2) {
      L.polyline(allCoords, {
        renderer,
        color: '#06111e',
        weight: 6.5,
        opacity: 0.85,
        interactive: false,
      }).addTo(group);

      // Segment-colored bright foreground track
      for (let i = 0; i < selectedTrackPoints.length - 1; i++) {
        const p0 = selectedTrackPoints[i];
        const p1 = selectedTrackPoints[i + 1];
        if (Math.abs(p1.lon - p0.lon) > 10) continue;
        const avgW =
          p0.windKt !== null && p1.windKt !== null
            ? (p0.windKt + p1.windKt) * 0.5
            : (p0.windKt ?? p1.windKt ?? null);
        const segCat = windKtToCategory(avgW);
        L.polyline(
          [
            [p0.lat, p0.lon],
            [p1.lat, p1.lon],
          ],
          {
            renderer,
            color: CATEGORY_STYLE[segCat].color,
            weight: 3.8,
            opacity: 1,
            dashArray: selectedStorm.trackType
              .toUpperCase()
              .includes('PROVISIONAL')
              ? '7 5'
              : undefined,
            interactive: false,
          }
        ).addTo(group);
      }
    }

    // Clickable 6-hourly best-track fix dots
    selectedTrackPoints.forEach((pt, idx) => {
      const st = CATEGORY_STYLE[pt.cat];
      const dot = L.circleMarker([pt.lat, pt.lon], {
        renderer,
        radius: 4.2,
        color: '#06111e',
        weight: 1.2,
        fillColor: st.color,
        fillOpacity: 0.96,
      });
      dot.bindTooltip(
        `<strong>${escapeHtml(formatStormName(selectedStorm))}</strong><br/>${escapeHtml(pt.timeUtc)} UTC · ${escapeHtml(pt.cat)}${pt.windKt !== null ? ` (${pt.windKt} kt / ${pt.windKph} kph)` : ''}${pt.presHpa !== null ? ` · ${pt.presHpa} hPa` : ''}<br/>${pt.distKm} km ${escapeHtml(bisaya ? 'gikan Siquijor' : 'from Siquijor')}`,
        { direction: 'top', offset: [0, -6] }
      );
      dot.on('click', () => {
        setPlayback({ sid: selectedStorm.sid, idx, playing: false });
      });
      dot.addTo(group);
    });

    // Closest approach marker to Siquijor
    const ca = selectedStorm.approach;
    L.marker([ca.lat, ca.lon], {
      icon: L.divIcon({
        className: '',
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:#fde047;border:2.5px solid #06111e;box-shadow:0 0 0 4px rgba(253,224,71,0.35);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:900;color:#06111e;">★</div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      }),
    })
      .bindTooltip(
        `${escapeHtml(bisaya ? 'Pinakaduol sa Siquijor' : 'Closest approach to Siquijor')}: ${escapeHtml(formatProximityLabel(selectedStorm, bisaya))}`,
        { direction: 'top', offset: [0, -10] }
      )
      .addTo(group);

    // Fit full genesis-to-dissipation track cleanly so users immediately see the whole storm path
    const fullBounds = L.latLngBounds(allCoords);
    if (selectedStorm.minDistKm <= 250) {
      fullBounds.extend([SIQUIJOR_CENTER.lat, SIQUIJOR_CENTER.lon]);
    }
    map.fitBounds(fullBounds.pad(0.14), { maxZoom: 9, animate: true });
  }, [selectedStorm, selectedTrackPoints, bisaya]);

  // Move live playback eye indicator whenever activePlaybackIdx updates
  useEffect(() => {
    const group = highlightGroupRef.current;
    const renderer = canvasRendererRef.current;
    if (!group || !renderer) return;

    if (eyeMarkerRef.current) {
      group.removeLayer(eyeMarkerRef.current);
      eyeMarkerRef.current = null;
    }

    if (!selectedTrackPoints || selectedTrackPoints.length === 0) return;
    const pt = selectedTrackPoints[activePlaybackIdx];
    if (!pt) return;

    const st = CATEGORY_STYLE[pt.cat];
    const marker = L.circleMarker([pt.lat, pt.lon], {
      renderer,
      radius: 9,
      color: '#ffffff',
      weight: 2.5,
      fillColor: st.color,
      fillOpacity: 0.95,
      interactive: false,
    });
    marker.addTo(group);
    eyeMarkerRef.current = marker;
  }, [selectedTrackPoints, activePlaybackIdx]);

  const handleFitFullTrack = useCallback(() => {
    const map = mapRef.current;
    if (!map || !selectedTrackPoints || selectedTrackPoints.length === 0)
      return;
    const bounds = L.latLngBounds(
      selectedTrackPoints.map(p => [p.lat, p.lon] as [number, number])
    );
    map.fitBounds(bounds.pad(0.12), { animate: true });
  }, [selectedTrackPoints]);

  const handleZoomSiquijor = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([SIQUIJOR_CENTER.lat, SIQUIJOR_CENTER.lon], 10, {
      animate: true,
    });
  }, []);

  const handleViewVisayas = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([10.0, 123.7], 7, { animate: true });
  }, []);

  const handleViewPhilippines = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([12.6, 122.6], 5, { animate: true });
  }, []);

  const handleViewPacific = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([16.5, 130.0], 4, { animate: true });
  }, []);

  const hasActiveFilters =
    scope !== 'within_100km' ||
    Boolean(query) ||
    intensity !== 'all' ||
    Boolean(monthParam) ||
    era !== 'all' ||
    Boolean(province);

  const visibleTableRows = filteredStorms.slice(0, visibleLimit);
  const { stats, metadata } = typhoonSummary;

  const PRESET_TABS: {
    id: ScopePreset;
    en: string;
    ceb: string;
    count: number;
  }[] = [
    {
      id: 'within_100km',
      en: 'Within 100 km',
      ceb: 'Sulod sa 100 km',
      count: stats.within100km,
    },
    {
      id: 'direct',
      en: 'Direct Siquijor Hits',
      ceb: 'Direktang Miigo',
      count: stats.directCrossings,
    },
    {
      id: 'within_50km',
      en: 'Within 50 km',
      ceb: 'Sulod sa 50 km',
      count: stats.within50km,
    },
    {
      id: 'landmarks',
      en: '14 Landmark Cyclones',
      ceb: '14 ka Halandumon',
      count: typhoonSummary.curated.landmarks.length,
    },
    {
      id: 'all',
      en: 'All Visayas Corridor',
      ceb: 'Tibuok Visayas',
      count: stats.totalVisayasCorridor,
    },
    {
      id: 'philippines',
      en: 'All Philippines Tracks',
      ceb: 'Tibuok Pilipinas',
      count: stats.totalPhilippines,
    },
  ];

  return (
    <>
      <SEO
        title={copy(
          'Historical Typhoon Tracks of Siquijor, Visayas & the Philippines (1884–2026)',
          'Kasaysayan sa mga Agi sa Bagyo sa Siquijor, Visayas ug Pilipinas (1884–2026)'
        )}
        description={copy(
          'Explore 142 years (1884–2026) of NOAA IBTrACS v04r01 tropical cyclone tracks across Siquijor Island, the Visayas, and the entire Philippines: 2,478 Philippines full tracks (147,173 fixes), 519 Visayas corridor storms, 77 within 100 km, 10 direct Siquijor crossings, 6-hourly playback, seasonality charts, and open GeoJSON/JSON/CSV downloads.',
          'Susiha ang 142 ka tuig (1884–2026) nga kasaysayan sa mga agi sa bagyo sa Siquijor, Visayas ug tibuok Pilipinas gikan sa NOAA IBTrACS v04r01: 2,478 ka bagyo sa Pilipinas, 519 sa Visayas, 77 sulod sa 100 km, 10 ka direktang pagtabok sa Siquijor, interactive nga mapa, tsart, ug GeoJSON/JSON/CSV.'
        )}
      />

      <main>
        <Section>
          <Breadcrumbs className="mb-5" />

          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div className="max-w-3xl">
              <Heading>
                {copy(
                  'Historical typhoon tracks of Siquijor, Visayas & the Philippines (1884–2026)',
                  'Kasaysayan sa mga agi sa bagyo sa Siquijor, Visayas ug Pilipinas (1884–2026)'
                )}
              </Heading>
              <p className="text-gray-700 mt-2 leading-relaxed">
                {copy(
                  'Complete 142-year best-track archive from NOAA NCEI IBTrACS v04r01 (Western North Pacific basin, 1884–2026) covering all 2,478 Philippines-area tropical cyclones with full Pacific-to-Asia tracks — including 519 Visayas and Bohol Sea storms, 77 within 100 km of Siquijor Island, and all 10 direct island crossings.',
                  'Kompletong 142-ka-tuig nga arkibo gikan sa NOAA NCEI IBTrACS v04r01 (1884–2026) nga naglangkob sa tanang 2,478 ka bagyo sa tibuok Pilipinas lakip ang tibuok nilang agi sa Pasipiko — 519 sa Visayas ug Bohol Sea, 77 sulod sa 100 km sa Siquijor, ug tanang 10 ka direktang pagtabok sa isla.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/readiness"
                className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-700"
              >
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                {copy('Live Typhoon Readiness', 'Pagpangandam sa Bagyo')}
              </Link>
              <Link
                to="/hazards"
                className="inline-flex items-center gap-1.5 rounded-md border border-primary-300 bg-surface px-3.5 py-2 text-xs font-semibold text-primary-700 hover:bg-primary-50"
              >
                <Mountain className="w-4 h-4" aria-hidden="true" />
                {copy('NOAH Hazard Maps', 'NOAH Hazard Maps')}
              </Link>
            </div>
          </div>

          {/* Historical Archive vs Live Warning Callout */}
          <div className="rounded-lg border-l-4 border-amber-500 bg-amber-50/80 p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-amber-950 flex items-start gap-2 max-w-4xl">
              <AlertTriangle
                className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong>
                  {copy(
                    'Historical climatology archive — not a live forecast:',
                    'Kasaysayan sa klima — dili live nga weather forecast:'
                  )}
                </strong>{' '}
                {copy(
                  'For active Tropical Cyclone Wind Signals (TCWS), sea-travel cancellations, and emergency evacuations, always check official PAGASA, Coast Guard Station Siquijor, and PDRRMO bulletins.',
                  'Alang sa aktibong storm signal (TCWS), kanselasyon sa barko, ug bakwit, susiha kanunay ang opisyal nga pahibalo sa PAGASA, Coast Guard Station Siquijor, ug PDRRMO.'
                )}
              </span>
            </p>
            <Link
              to="/readiness"
              className="text-xs font-bold text-amber-950 underline shrink-0"
            >
              {copy(
                'Check live PAGASA & PCG links',
                'Mga live link sa PAGASA ug PCG'
              )}{' '}
              →
            </Link>
          </div>

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-7">
            <button
              type="button"
              onClick={() => updateParam('scope', 'philippines')}
              className="rounded-xl border border-gray-200 border-t-4 border-t-primary-600 bg-surface p-4 text-left hover:border-primary-300 transition-colors"
            >
              <p className="text-2xl sm:text-3xl font-bold text-gray-900 font-mono">
                {fmt(stats.totalPhilippines)}
              </p>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-700 mt-1">
                {copy(
                  'Philippines tracks (1884–2026)',
                  'Mga bagyo sa Pilipinas (1884–2026)'
                )}
              </p>
              <p className="text-[11px] text-gray-600 mt-0.5">
                {copy(
                  `${fmt(metadata.philippinesPointCount)} full Pacific fixes`,
                  `${fmt(metadata.philippinesPointCount)} ka punto sa track`
                )}
              </p>
            </button>

            <button
              type="button"
              onClick={() => updateParam('scope', 'all')}
              className="rounded-xl border border-gray-200 border-t-4 border-t-sky-500 bg-surface p-4 text-left hover:border-primary-300 transition-colors"
            >
              <p className="text-2xl sm:text-3xl font-bold text-gray-900 font-mono">
                {fmt(stats.totalVisayasCorridor)}
              </p>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-700 mt-1">
                {copy('Visayas corridor', 'Visayas corridor')}
              </p>
              <p className="text-[11px] text-gray-600 mt-0.5">
                {copy(
                  `${fmt(metadata.pointCount)} fixes · 16 provinces`,
                  `${fmt(metadata.pointCount)} ka punto · 16 probinsya`
                )}
              </p>
            </button>

            <button
              type="button"
              onClick={() => updateParam('scope', null)}
              className="rounded-xl border border-gray-200 border-t-4 border-t-amber-500 bg-surface p-4 text-left hover:border-primary-300 transition-colors"
            >
              <p className="text-2xl sm:text-3xl font-bold text-gray-900 font-mono">
                {stats.within100km}
              </p>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-700 mt-1">
                {copy(
                  'Within 100 km of Siquijor',
                  'Sulod sa 100 km sa Siquijor'
                )}
              </p>
              <p className="text-[11px] text-gray-600 mt-0.5">
                {copy(
                  `${stats.within50km} within 50 km · ${stats.novToFebWithin100km} (60%) Nov–Feb`,
                  `${stats.within50km} sulod 50 km · ${stats.novToFebWithin100km} (60%) Nob–Peb`
                )}
              </p>
            </button>

            <button
              type="button"
              onClick={() => updateParam('scope', 'direct')}
              className="rounded-xl border border-gray-200 border-t-4 border-t-purple-500 bg-surface p-4 text-left hover:border-primary-300 transition-colors"
            >
              <p className="text-2xl sm:text-3xl font-bold text-gray-900 font-mono">
                {stats.directCrossings}
              </p>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-700 mt-1">
                {copy('Direct island crossings', 'Direktang mitabok sa isla')}
              </p>
              <p className="text-[11px] text-gray-600 mt-0.5">
                {copy(
                  `1886–2018 · ${stats.within25km} passed within 25 km`,
                  `1886–2018 · ${stats.within25km} sulod sa 25 km`
                )}
              </p>
            </button>
          </div>

          {/* Interactive Map & Filter Workbench */}
          <div ref={mapSectionRef} className="space-y-4 mb-10">
            {/* Filter Controls Card */}
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3.5">
              {/* Preset Scope Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label={copy(
                    'Proximity view presets',
                    'Mga preset sa mapa'
                  )}
                >
                  {PRESET_TABS.map(tab => {
                    const active = scope === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          updateParam(
                            'scope',
                            tab.id === 'within_100km' ? null : tab.id
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-primary-600 text-white border-primary-600'
                            : 'bg-surface text-gray-800 border-gray-300 hover:bg-primary-50'
                        }`}
                      >
                        <span>{copy(tab.en, tab.ceb)}</span>
                        <span className="opacity-85 font-mono">
                          ({tab.count})
                        </span>
                      </button>
                    );
                  })}
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy('Reset filters', 'I-reset')}
                  </button>
                )}
              </div>

              {/* Search & Secondary Filter Row */}
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                <div className="relative sm:col-span-2 lg:col-span-1">
                  <label htmlFor="typhoon-search" className="sr-only">
                    {copy(
                      'Search storm name, PAGASA name, or year',
                      'Pangita og ngalan sa bagyo o tuig'
                    )}
                  </label>
                  <SearchIcon
                    className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="typhoon-search"
                    type="search"
                    value={query}
                    onChange={e => updateParam('q', e.target.value || null)}
                    placeholder={copy(
                      'Odette, Pablo, 2026…',
                      'Odette, Pablo, 2026…'
                    )}
                    className="w-full rounded-lg border border-gray-300 bg-surface pl-9 pr-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="typhoon-intensity" className="sr-only">
                    {copy('Filter by intensity', 'Filter sa kakusgon')}
                  </label>
                  <select
                    id="typhoon-intensity"
                    value={intensity}
                    onChange={e =>
                      updateParam(
                        'intensity',
                        e.target.value === 'all' ? null : e.target.value
                      )
                    }
                    className="w-full rounded-lg border border-gray-300 bg-surface px-3 py-2 text-sm"
                  >
                    <option value="all">
                      {copy('All intensities', 'Tanang kakusgon')}
                    </option>
                    <option value="ts_plus">
                      {copy(
                        'Tropical Storm+ (≥34 kt)',
                        'Tropical Storm+ (≥34 kt)'
                      )}
                    </option>
                    <option value="cat1_plus">
                      {copy(
                        'Typhoon / Cat 1+ (≥64 kt)',
                        'Bagyo / Cat 1+ (≥64 kt)'
                      )}
                    </option>
                    <option value="cat3_plus">
                      {copy(
                        'Major / Cat 3+ (≥96 kt)',
                        'Kusog / Cat 3+ (≥96 kt)'
                      )}
                    </option>
                    <option value="cat4_plus">
                      {copy(
                        'Cat 4–5 Super (≥113 kt)',
                        'Cat 4–5 Super (≥113 kt)'
                      )}
                    </option>
                    <option value="unrated">
                      {copy('Pre-1945 Unrated only', 'Pre-1945 (Walay sukod)')}
                    </option>
                  </select>
                </div>

                <div>
                  <label htmlFor="typhoon-month" className="sr-only">
                    {copy('Filter by month', 'Filter sa bulan')}
                  </label>
                  <select
                    id="typhoon-month"
                    value={monthParam}
                    onChange={e => updateParam('month', e.target.value || null)}
                    className="w-full rounded-lg border border-gray-300 bg-surface px-3 py-2 text-sm"
                  >
                    <option value="">
                      {copy('All months', 'Tanang bulan')}
                    </option>
                    <option value="peak">
                      {copy(
                        'Peak Amihan (Nov–Feb)',
                        'Panahon sa Amihan (Nob–Peb)'
                      )}
                    </option>
                    {stats.byMonth.map(m => (
                      <option key={m.month} value={String(m.month)}>
                        {bisaya ? m.ceb : m.key} ({m.within100km}{' '}
                        {copy('≤100 km', '≤100 km')})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="typhoon-era" className="sr-only">
                    {copy('Filter by historical era', 'Filter sa panahon')}
                  </label>
                  <select
                    id="typhoon-era"
                    value={era}
                    onChange={e =>
                      updateParam(
                        'era',
                        e.target.value === 'all' ? null : e.target.value
                      )
                    }
                    className="w-full rounded-lg border border-gray-300 bg-surface px-3 py-2 text-sm"
                  >
                    <option value="all">
                      {copy('All years (1884–2026)', 'Tanang tuig (1884–2026)')}
                    </option>
                    <option value="2000_2026">
                      {copy('Modern era (2000–2026)', 'Moderno (2000–2026)')}
                    </option>
                    <option value="1945_1999">
                      {copy(
                        'Instrumental (1945–1999)',
                        'Instrumental (1945–1999)'
                      )}
                    </option>
                    <option value="1884_1944">
                      {copy(
                        'Pre-1945 archive (1884–1944)',
                        'Arkibo (1884–1944)'
                      )}
                    </option>
                  </select>
                </div>

                <div>
                  <label htmlFor="typhoon-province" className="sr-only">
                    {copy(
                      'Filter by Visayas province crossed',
                      'Filter sa probinsya nga gitabok'
                    )}
                  </label>
                  <select
                    id="typhoon-province"
                    value={province}
                    onChange={e =>
                      updateParam('province', e.target.value || null)
                    }
                    className="w-full rounded-lg border border-gray-300 bg-surface px-3 py-2 text-sm"
                  >
                    <option value="">
                      {copy(
                        'Any Visayas province',
                        'Bisan unsang probinsya sa Visayas'
                      )}
                    </option>
                    {stats.byVisayasProvinceDirectCrossings.map(p => (
                      <option key={p.province} value={p.province}>
                        {p.province} ({p.count})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Map Overlay Toggles + Result Count */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-200 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold text-gray-900 inline-flex items-center gap-1.5">
                    <Filter
                      className="w-3.5 h-3.5 text-primary-600"
                      aria-hidden="true"
                    />
                    {scope === 'philippines'
                      ? copy(
                          `Showing ${fmt(filteredStorms.length)} of ${fmt(stats.totalPhilippines)} Philippines storms`,
                          `Nagpakita og ${fmt(filteredStorms.length)} sa ${fmt(stats.totalPhilippines)} ka bagyo sa Pilipinas`
                        )
                      : copy(
                          `Showing ${fmt(filteredStorms.length)} of ${fmt(stats.totalVisayasCorridor)} Visayas corridor storms`,
                          `Nagpakita og ${fmt(filteredStorms.length)} sa ${fmt(stats.totalVisayasCorridor)} ka bagyo sa Visayas`
                        )}
                  </span>
                  {pointsLoading && (
                    <span className="text-primary-700 font-medium">
                      {needsPhilippinesData
                        ? copy(
                            'Loading all 2,478 Philippines full tracks (147,173 fixes)…',
                            'Gikarga ang tanang 2,478 ka track sa Pilipinas (147,173 ka punto)…'
                          )
                        : copy(
                            'Loading 33,236 best-track coordinates…',
                            'Gikarga ang 33,236 ka punto sa track…'
                          )}
                    </span>
                  )}
                  {(loadError || phError) && (
                    <span className="text-error-700 font-medium">
                      {phError || loadError}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-gray-800 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showRings}
                      onChange={e => setShowRings(e.target.checked)}
                      className="rounded border-gray-300"
                    />
                    {copy(
                      '25 / 50 / 100 / 150 km rings',
                      'Mga singsing 25 / 50 / 100 / 150 km'
                    )}
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-gray-800 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showTowns}
                      onChange={e => setShowTowns(e.target.checked)}
                      className="rounded border-gray-300"
                    />
                    {copy('6 Siquijor towns', '6 ka lungsod sa Siquijor')}
                  </label>
                </div>
              </div>
            </div>

            {/* Map + Storm Inspector Grid */}
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)] items-start">
              <div className="min-w-0 rounded-xl border border-gray-200 overflow-hidden bg-[#081728]">
                {/* Quick Map Camera / Whole-Track Extent Bar */}
                <div className="bg-[#0a1a2d] border-b border-slate-700 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-slate-300 uppercase tracking-wide inline-flex items-center gap-1 mr-1">
                      <Globe
                        className="w-3.5 h-3.5 text-sky-400"
                        aria-hidden="true"
                      />
                      {copy('Map view:', 'Tan-aw sa mapa:')}
                    </span>
                    <button
                      type="button"
                      onClick={handleZoomSiquijor}
                      className="rounded-md border border-slate-600 bg-slate-800/80 px-2.5 py-1 font-semibold text-slate-100 hover:bg-slate-700"
                    >
                      Siquijor
                    </button>
                    <button
                      type="button"
                      onClick={handleViewVisayas}
                      className="rounded-md border border-slate-600 bg-slate-800/80 px-2.5 py-1 font-semibold text-slate-100 hover:bg-slate-700"
                    >
                      Visayas
                    </button>
                    <button
                      type="button"
                      onClick={handleViewPhilippines}
                      className="rounded-md border border-slate-600 bg-slate-800/80 px-2.5 py-1 font-semibold text-slate-100 hover:bg-slate-700"
                    >
                      {copy('Philippines', 'Pilipinas')}
                    </button>
                    <button
                      type="button"
                      onClick={handleViewPacific}
                      className="rounded-md border border-sky-500/60 bg-sky-900/50 px-2.5 py-1 font-semibold text-sky-200 hover:bg-sky-800/70"
                    >
                      {copy('Full Pacific Tracks', 'Tibuok Pasipiko')}
                    </button>
                  </div>
                  {selectedStorm && (
                    <button
                      type="button"
                      onClick={handleFitFullTrack}
                      className="inline-flex items-center gap-1 rounded-md bg-primary-600 px-2.5 py-1 font-semibold text-white hover:bg-primary-500"
                    >
                      <Maximize2 className="w-3 h-3" aria-hidden="true" />
                      {copy('Fit whole track', 'Tibuok agi')}
                    </button>
                  )}
                </div>

                <div
                  ref={mapContainerRef}
                  className="w-full h-[460px] sm:h-[560px]"
                  aria-label={copy(
                    'Interactive map of historical tropical cyclone tracks across Siquijor Island, the Visayas, and the Philippines',
                    'Interactive nga mapa sa kasaysayan sa mga agi sa bagyo sa Siquijor, Visayas ug Pilipinas'
                  )}
                />
                {/* Intensity Legend Strip */}
                <div className="bg-[#0a1a2d] border-t border-slate-700 px-3.5 py-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] text-slate-200">
                  <span className="font-bold text-slate-300 uppercase tracking-wide inline-flex items-center gap-1">
                    <Layers
                      className="w-3.5 h-3.5 text-sky-400"
                      aria-hidden="true"
                    />
                    {copy('1-min SSHWS:', 'SSHWS 1-min:')}
                  </span>
                  {CATEGORY_ORDER.map(cat => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <span
                        className="w-3 h-1.5 rounded-full inline-block"
                        style={{ backgroundColor: CATEGORY_STYLE[cat].color }}
                      />
                      <span>{cat}</span>
                    </span>
                  ))}
                  <span className="inline-flex items-center gap-1.5 text-slate-300 whitespace-nowrap">
                    <span className="w-4 border-t-2 border-dashed border-sky-300 inline-block" />
                    {copy('Provisional (2026)', 'Provisional (2026)')}
                  </span>
                </div>
              </div>

              <StormInspector
                storm={selectedStorm}
                landmarkMeta={
                  selectedStorm
                    ? (LANDMARK_BY_SID.get(selectedStorm.sid) ?? null)
                    : null
                }
                trackPoints={selectedTrackPoints}
                pointsLoading={pointsLoading}
                playbackIdx={activePlaybackIdx}
                isPlaying={isPlaying}
                onTogglePlay={() => {
                  if (!selectedStorm || !selectedTrackPoints) return;
                  setPlayback(prev => {
                    const isSame = prev.sid === selectedStorm.sid;
                    const maxIdx = selectedTrackPoints.length - 1;
                    if (isSame && prev.playing) {
                      return { ...prev, playing: false };
                    }
                    const startIdx = isSame && prev.idx < maxIdx ? prev.idx : 0;
                    return {
                      sid: selectedStorm.sid,
                      idx: startIdx,
                      playing: true,
                    };
                  });
                }}
                onChangePlaybackIdx={idx => {
                  if (!selectedStorm) return;
                  setPlayback({ sid: selectedStorm.sid, idx, playing: false });
                }}
                onJumpClosestApproach={() => {
                  if (!selectedStorm) return;
                  setPlayback({
                    sid: selectedStorm.sid,
                    idx: defaultSelectedIdx,
                    playing: false,
                  });
                }}
                onFitFullTrack={handleFitFullTrack}
                onZoomSiquijor={handleZoomSiquijor}
                onClearSelection={() => handleSelectStorm(null)}
              />
            </div>
          </div>

          {/* Curated Spotlight: 14 Landmark Cyclones & All 10 Direct Crossings */}
          <section
            aria-labelledby="spotlight-storms-heading"
            className="mb-12 space-y-4"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="spotlight-storms-heading"
                  className="section-heading text-gray-900"
                >
                  {copy(
                    'Benchmark Siquijor cyclones & direct crossings',
                    'Mga bantugang bagyo ug direktang pagtabok sa Siquijor'
                  )}
                </h2>
                <p className="text-sm text-gray-700 mt-1">
                  {copy(
                    'Select any notable storm below to spotlight its track and play back its 6-hourly path on the map.',
                    'Pindota ang bisan unsang bagyo sa ubos aron tan-awon ug i-animate ang agi niini sa mapa.'
                  )}
                </p>
              </div>
              <div
                className="flex flex-wrap gap-2"
                role="tablist"
                aria-label={copy(
                  'Curated storm lists',
                  'Gipili nga talaan sa bagyo'
                )}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={spotlightTab === 'landmarks'}
                  onClick={() => setSpotlightTab('landmarks')}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    spotlightTab === 'landmarks'
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-surface text-gray-800 border-gray-300 hover:bg-primary-50'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy('14 Landmark Cyclones', '14 ka Halandumon')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={spotlightTab === 'direct'}
                  onClick={() => setSpotlightTab('direct')}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    spotlightTab === 'direct'
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-surface text-gray-800 border-gray-300 hover:bg-primary-50'
                  }`}
                >
                  <Target className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy(
                    'All 10 Direct Crossings (0 km)',
                    'Tanang 10 ka Direktang Pagtabok (0 km)'
                  )}
                </button>
              </div>
            </div>

            {spotlightTab === 'landmarks' ? (
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {typhoonSummary.curated.landmarks.map((lm, idx) => {
                  const s = STORM_BY_SID.get(lm.sid);
                  if (!s) return null;
                  const isActive = selectedStorm?.sid === s.sid;
                  const localStyle =
                    CATEGORY_STYLE[s.localPeak.cat as TyphoonCategory] ||
                    CATEGORY_STYLE.Unrated;
                  return (
                    <button
                      key={lm.sid}
                      type="button"
                      onClick={() => handleSelectStorm(s.sid, true)}
                      className={`rounded-xl border p-4 text-left transition-colors flex flex-col justify-between gap-2.5 ${
                        isActive
                          ? 'border-primary-600 bg-primary-50/80 ring-2 ring-primary-500'
                          : 'border-gray-200 bg-surface hover:border-primary-300'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-gray-700">
                            <span
                              className="w-3 h-1.5 rounded-full inline-block"
                              style={{ backgroundColor: lm.color }}
                            />
                            #{idx + 1} ·{' '}
                            {formatShortDate(s.approach.timeUtc, bisaya)}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${localStyle.badgeClass}`}
                          >
                            {s.localPeak.cat}
                          </span>
                        </div>
                        <h3 className="font-bold text-base text-gray-900">
                          {formatStormName(s)}
                        </h3>
                        <p className="text-xs text-gray-700 leading-relaxed">
                          {copy(lm.noteEn, lm.noteCeb)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-200 text-[11px] font-mono text-gray-700">
                        <span className="font-semibold text-gray-900">
                          {formatProximityLabel(s, bisaya)}
                        </span>
                        <span>
                          {s.lifetimePeak.maxWindKt !== null
                            ? `${copy('Peak', 'Kinakusgan')}: ${s.lifetimePeak.maxWindKt} kt`
                            : copy('Pre-1945 archive', 'Pre-1945')}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {DIRECT_CROSSINGS.map((s, idx) => {
                  const isActive = selectedStorm?.sid === s.sid;
                  const lm = LANDMARK_BY_SID.get(s.sid);
                  const lifeStyle =
                    CATEGORY_STYLE[s.lifetimePeak.cat as TyphoonCategory] ||
                    CATEGORY_STYLE.Unrated;
                  return (
                    <button
                      key={s.sid}
                      type="button"
                      onClick={() => handleSelectStorm(s.sid, true)}
                      className={`rounded-xl border p-4 text-left transition-colors flex flex-col justify-between gap-2.5 ${
                        isActive
                          ? 'border-primary-600 bg-primary-50/80 ring-2 ring-primary-500'
                          : 'border-gray-200 bg-surface hover:border-primary-300'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-bold text-purple-900">
                            #{idx + 1} ·{' '}
                            {formatShortDate(s.approach.timeUtc, bisaya)}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${lifeStyle.badgeClass}`}
                          >
                            {copy('Life', 'Tibuok')}: {s.lifetimePeak.cat}
                          </span>
                        </div>
                        <h3 className="font-bold text-base text-gray-900">
                          {formatStormName(s)}
                        </h3>
                        <p className="text-xs text-gray-700 leading-relaxed">
                          {lm
                            ? copy(lm.noteEn, lm.noteCeb)
                            : s.season < 1945
                              ? copy(
                                  'Pre-1945 archival track recorded crossing Siquijor Island (no standardized instrumental wind speed available).',
                                  'Arkibo sa wala pa ang 1945 nga nagpakita og direktang pagtabok sa Isla sa Siquijor (walay opisyal nga sukod sa hangin).'
                                )
                              : copy(
                                  `Direct crossing of Siquijor Island (${s.localPeak.maxWindKt !== null ? `${s.localPeak.maxWindKt} kt nearby` : 'unrated nearby'}; ${s.lifetimePeak.maxWindKt !== null ? `${s.lifetimePeak.maxWindKt} kt lifetime peak` : 'unrated'}).`,
                                  `Direktang mitabok sa Isla sa Siquijor (${s.localPeak.maxWindKt !== null ? `${s.localPeak.maxWindKt} kt sa duol` : 'walay sukod sa duol'}; ${s.lifetimePeak.maxWindKt !== null ? `${s.lifetimePeak.maxWindKt} kt kinakusgan` : 'walay sukod'}).`
                                )}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-gray-200 text-[11px] font-mono text-gray-700">
                        <span className="font-semibold text-gray-900">
                          0 km · {copy('Direct Crossing', 'Direktang Pagtabok')}
                        </span>
                        <span>
                          {s.pointCount} {copy('fixes', 'punto')}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Interactive Climatology & Regional Comparison Charts */}
          <div className="mb-12">
            <TyphoonCharts
              activeMonth={activeMonthNumber}
              activeProvince={province}
              onSelectMonth={m => {
                updateParam('month', m !== null ? String(m) : null);
                mapSectionRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }}
              onSelectProvince={prov => {
                if (prov && scope !== 'all') {
                  setParams(
                    prev => {
                      const next = new URLSearchParams(prev);
                      next.set('scope', 'all');
                      next.set('province', prov);
                      return next;
                    },
                    { replace: true }
                  );
                } else {
                  updateParam('province', prov || null);
                }
                mapSectionRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }}
            />
          </div>

          {/* Complete Searchable & Sortable 519-Storm Directory Table */}
          <section
            aria-labelledby="storm-table-heading"
            className="mb-12 space-y-4"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="storm-table-heading"
                  className="section-heading text-gray-900"
                >
                  {copy(
                    'Historical cyclone archive table',
                    'Kompletong talaan sa mga bagyo'
                  )}
                </h2>
                <p className="text-sm text-gray-700 mt-1">
                  {copy(
                    `Showing ${visibleTableRows.length} of ${fmt(filteredStorms.length)} matching cyclones. Click any row to inspect its track on the map.`,
                    `Nagpakita og ${visibleTableRows.length} sa ${fmt(filteredStorms.length)} ka bagyo. Pindota ang bisan unsang linya aron tan-awon sa mapa.`
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="typhoon-sort"
                  className="text-xs font-semibold text-gray-700"
                >
                  {copy('Sort by:', 'Han-ay:')}
                </label>
                <select
                  id="typhoon-sort"
                  value={sortBy}
                  onChange={e =>
                    updateParam(
                      'sort',
                      e.target.value === 'date_desc' ? null : e.target.value
                    )
                  }
                  className="rounded-lg border border-gray-300 bg-surface px-3 py-1.5 text-xs font-medium"
                >
                  <option value="date_desc">
                    {copy(
                      'Newest first (2026 → 1884)',
                      'Pinakabag-o una (2026 → 1884)'
                    )}
                  </option>
                  <option value="date_asc">
                    {copy(
                      'Oldest first (1884 → 2026)',
                      'Pinakadaan una (1884 → 2026)'
                    )}
                  </option>
                  <option value="dist_asc">
                    {copy(
                      'Closest to Siquijor first',
                      'Pinakaduol sa Siquijor una'
                    )}
                  </option>
                  <option value="local_desc">
                    {copy(
                      'Strongest near Siquijor (≤150 km)',
                      'Pinakakusog duol sa Siquijor'
                    )}
                  </option>
                  <option value="life_desc">
                    {copy(
                      'Strongest lifetime peak',
                      'Pinakakusog sa tibuok kinabuhi'
                    )}
                  </option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-gray-200 bg-surface">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-primary-50 text-gray-900">
                  <tr>
                    <th scope="col" className="p-3 font-semibold">
                      {copy('Year & Storm (PAGASA)', 'Tuig ug Bagyo (PAGASA)')}
                    </th>
                    <th scope="col" className="p-3 font-semibold">
                      {copy('Closest Date', 'Petsa sa Pag-agi')}
                    </th>
                    <th scope="col" className="p-3 font-semibold text-right">
                      {copy('Min Dist.', 'Gilay-on')}
                    </th>
                    <th scope="col" className="p-3 font-semibold">
                      {copy('Near Siquijor (≤150 km)', 'Duol sa Siquijor')}
                    </th>
                    <th scope="col" className="p-3 font-semibold">
                      {copy('Lifetime Peak', 'Kinakusgan (Tibuok)')}
                    </th>
                    <th scope="col" className="p-3 font-semibold">
                      {copy(
                        'Visayas Provinces Crossed',
                        'Mga Probinsya nga Gitabok'
                      )}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleTableRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-8 text-center text-sm text-gray-600"
                      >
                        {copy(
                          'No historical cyclones match your active filters. Try widening the proximity preset or resetting filters.',
                          'Walay bagyo nga mitugma sa imong filter. Sulayi ang pagpalapad sa gilay-on o pag-reset sa filter.'
                        )}
                      </td>
                    </tr>
                  ) : (
                    visibleTableRows.map(s => {
                      const isSelected = selectedStorm?.sid === s.sid;
                      const localSt =
                        CATEGORY_STYLE[s.localPeak.cat as TyphoonCategory] ||
                        CATEGORY_STYLE.Unrated;
                      const lifeSt =
                        CATEGORY_STYLE[s.lifetimePeak.cat as TyphoonCategory] ||
                        CATEGORY_STYLE.Unrated;
                      const isProv = s.trackType
                        .toUpperCase()
                        .includes('PROVISIONAL');
                      return (
                        <tr
                          key={s.sid}
                          onClick={() => handleSelectStorm(s.sid, true)}
                          className={`border-t border-gray-200 cursor-pointer transition-colors ${
                            isSelected ? 'bg-primary-100/70' : ''
                          }`}
                        >
                          <th scope="row" className="p-3 font-semibold">
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                handleSelectStorm(s.sid, true);
                              }}
                              className="text-left text-primary-700 hover:underline font-bold inline-flex flex-wrap items-center gap-1.5"
                            >
                              <span>{formatStormName(s)}</span>
                              {s.crossedSiquijor && (
                                <span className="rounded-full bg-purple-100 border border-purple-300 px-1.5 py-0.5 text-[10px] font-bold text-purple-900 no-underline">
                                  {copy('Direct', 'Direkta')}
                                </span>
                              )}
                              {isProv && (
                                <span className="rounded-full bg-amber-100 border border-amber-300 px-1.5 py-0.5 text-[10px] font-semibold text-amber-950 no-underline">
                                  {copy('Provisional', 'Provisional')}
                                </span>
                              )}
                            </button>
                          </th>
                          <td className="p-3 font-mono whitespace-nowrap text-gray-700">
                            {formatShortDate(s.approach.timeUtc, bisaya)}
                          </td>
                          <td className="p-3 text-right font-mono whitespace-nowrap font-semibold text-gray-900">
                            {s.crossedSiquijor || s.minDistKm === 0
                              ? '0 km'
                              : `${s.minDistKm < 10 ? s.minDistKm.toFixed(1) : Math.round(s.minDistKm)} km`}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            {s.tier === 'philippines_other' ? (
                              <span className="text-xs text-gray-500">—</span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${localSt.badgeClass}`}
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{ backgroundColor: localSt.color }}
                                />
                                {s.localPeak.cat}
                                {s.localPeak.maxWindKt !== null
                                  ? ` · ${s.localPeak.maxWindKt} kt`
                                  : ''}
                              </span>
                            )}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${lifeSt.badgeClass}`}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: lifeSt.color }}
                              />
                              {s.lifetimePeak.cat}
                              {s.lifetimePeak.maxWindKt !== null
                                ? ` · ${s.lifetimePeak.maxWindKt} kt`
                                : ''}
                            </span>
                          </td>
                          <td className="p-3 text-xs text-gray-700 max-w-xs">
                            {s.provinces.length > 0
                              ? s.provinces.join(', ')
                              : s.tier === 'philippines_other'
                                ? copy(
                                    'Outside Visayas (PH area)',
                                    'Gawas sa Visayas (Pilipinas)'
                                  )
                                : copy('Offshore / Bohol Sea', 'Sa dagat lang')}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {visibleTableRows.length < filteredStorms.length && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setVisibleLimit(prev => prev + PAGE_SIZE)}
                  className="rounded-lg border border-primary-300 bg-surface px-5 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-50"
                >
                  {copy(
                    `Load more cyclones (${fmt(filteredStorms.length - visibleTableRows.length)} remaining)`,
                    `Tan-awa ang dugang (${fmt(filteredStorms.length - visibleTableRows.length)} nahibilin)`
                  )}
                </button>
              </div>
            )}
          </section>

          {/* Publication-Grade Cartographic Atlas Posters */}
          <div className="mb-12">
            <TyphoonAtlasGallery />
          </div>

          {/* Related Tools Strip */}
          <div className="rounded-xl border border-primary-200 bg-primary-50/70 p-5 mb-10 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <p className="font-bold text-base text-gray-900 flex items-center gap-2">
                <Compass
                  className="w-5 h-5 text-primary-600 shrink-0"
                  aria-hidden="true"
                />
                {copy(
                  'Combine historical storm paths with Siquijor hazard and readiness tools',
                  'Ihiusa ang kasaysayan sa bagyo uban sa mga mapa sa peligro ug pagpangandam'
                )}
              </p>
              <p className="text-sm text-gray-700 mt-1">
                {copy(
                  'Check coastal Storm Surge Advisories (SSA 1–4) and landslide zones on Project NOAH, review your municipal DRRMO hotlines, or view direct crossings overlaid on the Unified Island Map.',
                  'Susiha ang mga sona sa Storm Surge (SSA 1–4) ug landslide sa Project NOAH, mga hotline sa DRRMO, o tan-awa ang direktang agi sa bagyo sa Hiniusa nga Mapa sa Isla.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
              <Link
                to="/hazards"
                className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 px-3.5 py-2 text-white hover:bg-primary-700"
              >
                <Mountain className="w-3.5 h-3.5" aria-hidden="true" />
                {copy('NOAH Hazard Maps', 'NOAH Hazard Maps')} →
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-1.5 rounded-md border border-primary-300 bg-surface px-3.5 py-2 text-primary-700 hover:bg-primary-50"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                {copy('Unified Island Map', 'Hiniusa nga Mapa')} →
              </Link>
              <Link
                to="/readiness"
                className="inline-flex items-center gap-1.5 rounded-md border border-primary-300 bg-surface px-3.5 py-2 text-primary-700 hover:bg-primary-50"
              >
                <Wind className="w-3.5 h-3.5" aria-hidden="true" />
                {copy('Readiness & Hotlines', 'Pagpangandam ug Hotline')} →
              </Link>
            </div>
          </div>

          {/* Methodology, Provenance, Caveats & Open Data Downloads */}
          <details className="border-t border-gray-300 pt-6" open>
            <summary className="cursor-pointer font-semibold text-primary-700 inline-flex items-center gap-1.5">
              <Info className="w-4 h-4" aria-hidden="true" />
              {copy(
                'Methodology, scientific caveats, citations & open downloads',
                'Pamaagi, limitasyon sa datos, tinubdan ug open downloads'
              )}
            </summary>
            <div className="mt-4 space-y-3 text-sm text-gray-700 max-w-4xl leading-relaxed">
              <p>
                <strong>
                  {copy('Geographic inclusion rule: ', 'Lagda sa lugar: ')}
                </strong>
                {metadata.inclusionRule}{' '}
                {copy(
                  'The nationwide “All Philippines Tracks” view expands to all 2,478 non-spur Western North Pacific cyclones passing inside 4.0°N–22.0°N, 114.0°E–130.0°E (147,173 full genesis-to-dissipation fixes).',
                  'Ang “Tibuok Pilipinas” naglakip sa tanang 2,478 ka bagyo sa Western North Pacific nga misulod sa 4.0°N–22.0°N, 114.0°E–130.0°E (147,173 ka punto gikan sa sinugdanan hangtod sa pagkawala).'
                )}
              </p>
              <p>
                <strong>
                  {copy(
                    'Intensity scale (1-min SSHWS): ',
                    'Sukdanan sa hangin (1-min SSHWS): '
                  )}
                </strong>
                {copy(
                  'Uses JTWC 1-minute sustained winds (USA_WIND) as primary; where absent, 10-minute winds (WMO, JMA Tokyo, HKO) are scaled by ×1.136 and CMA 2-minute winds by ×1.05. Pre-1945 archival tracks (1884–1944) are digitized position logs (Manila Observatory / TD-9636 / Shanghai) without standardized instrumental wind speeds and are labelled “Unrated”.',
                  'Gigamit ang JTWC 1-minute sustained winds (USA_WIND) isip nag-una; kon wala, ang 10-minute winds (WMO, JMA Tokyo, HKO) gi-scale ×1.136 ug ang CMA 2-minute winds ×1.05. Ang mga rekord sa wala pa ang 1945 (1884–1944) walay sukdanan sa hangin mao nga gimarkahan og “Unrated”.'
                )}
              </p>
              <p>
                <strong>
                  {copy(
                    'Provisional operational tracks: ',
                    'Mga provisional nga track: '
                  )}
                </strong>
                {metadata.provisionalNote}
              </p>
              <p>
                {copy(
                  'Primary scientific sources: ',
                  'Mga nag-unang tinubdan: '
                )}
                <a
                  href={metadata.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-700 underline font-medium"
                >
                  NOAA NCEI IBTrACS v04r01 (Western North Pacific CSV, updated{' '}
                  {metadata.ibtracsLastModifiedUtc.slice(0, 10)})
                  <ExternalLink
                    className="w-3 h-3 inline ml-0.5"
                    aria-hidden="true"
                  />
                </a>
                ; provincial coastline boundaries from{' '}
                <a
                  href="https://gadm.org/download_country.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-700 underline font-medium"
                >
                  GADM v4.1 (Philippines Level-1)
                  <ExternalLink
                    className="w-3 h-3 inline ml-0.5"
                    aria-hidden="true"
                  />
                </a>
                ; verified Philippine local names cross-checked against PAGASA /
                WMO historical cyclone lists ({metadata.pagasaNamedCount} named
                cyclones).
              </p>

              <div className="flex flex-wrap gap-x-5 gap-y-2.5 pt-2">
                <a
                  href={metadata.publicDownloads.summaryCsv}
                  download
                  className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {copy(
                    'Download 519-storm summary (CSV · 121 KB)',
                    'I-download ang sumada sa 519 ka bagyo (CSV · 121 KB)'
                  )}
                </a>
                <a
                  href={metadata.publicDownloads.visayasGeojson}
                  download
                  className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {copy(
                    'Download all 519 tracks (GeoJSON · 808 KB)',
                    'I-download ang tanang 519 ka track (GeoJSON · 808 KB)'
                  )}
                </a>
                <a
                  href={metadata.publicDownloads.siquijor100KmJson}
                  download
                  className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {copy(
                    'Download 77 Siquijor ≤100 km tracks (JSON · 973 KB)',
                    'I-download ang 77 ka bagyo ≤100 km (JSON · 973 KB)'
                  )}
                </a>
                <a
                  href={metadata.publicDownloads.pointsJson}
                  download
                  className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {copy(
                    'Download 33,236 Visayas track fixes (JSON · 1.7 MB)',
                    'I-download ang 33,236 ka punto sa Visayas (JSON · 1.7 MB)'
                  )}
                </a>
                <a
                  href={metadata.publicDownloads.philippinesJson}
                  download
                  className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {copy(
                    'Download all 2,478 Philippines full tracks (JSON · 4.2 MB)',
                    'I-download ang tanang 2,478 ka track sa Pilipinas (JSON · 4.2 MB)'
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
