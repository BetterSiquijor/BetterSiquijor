import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Clock,
  Compass,
  Download,
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
  Search as SearchIcon,
  X,
} from 'lucide-react';
import poiSummary from '../../data/derived/points-of-interest-osm.json';
import { useLanguage } from '../hooks/useLanguage';
import { useHomeArea } from '../hooks/useHomeArea';
import { formatDistanceKm, haversineKm } from '../lib/geo';
import {
  SIQUIJOR_ISLAND_BOUNDS,
  attachSiquijorBaseLayers,
} from '../lib/leafletTiles';
import {
  POI_PRESETS,
  POI_TAG_META,
  POI_TAG_ORDER,
  escapeHtml,
  formatPoiSubtype,
  loadSiquijorPois,
  matchesPoiPreset,
  type ParsedPoiFeature,
  type PoiPresetId,
  type PoiTagKey,
} from '../lib/poiOsm';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';

const PAGE_SIZE = 24;
const fmt = (n: number) => n.toLocaleString('en-PH');

const PRESET_IDS = new Set<string>(POI_PRESETS.map(p => p.id));

function displayPoiName(item: ParsedPoiFeature, bisaya: boolean): string {
  if (item.name) return item.name;
  const [tagKey, value] = item.primarySubtypeKey.split(':');
  const label = formatPoiSubtype(tagKey, value, bisaya);
  return bisaya
    ? `${label} (walay ngalan sa OSM)`
    : `${label} (unnamed in OSM)`;
}

function renderPoiPopupHtml(
  item: ParsedPoiFeature,
  bisaya: boolean,
  distanceKm: number | null
): string {
  const title = escapeHtml(displayPoiName(item, bisaya));
  const townArea = escapeHtml(
    item.barangay ? `${item.barangay}, ${item.municipality}` : item.municipality
  );
  const tagBadges = item.subtypeKeys
    .map(key => {
      const [tagKey, value] = key.split(':') as [PoiTagKey, string];
      const meta = POI_TAG_META[tagKey];
      const label = escapeHtml(formatPoiSubtype(tagKey, value, bisaya));
      return `<span class="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-800"><span style="width:7px;height:7px;border-radius:9999px;background:${meta.color};display:inline-block;"></span>${label}</span>`;
    })
    .join(' · ');

  const originBadge =
    item.origin === 'local'
      ? `<span style="background:#fef3c7;color:#92400e;border:1px solid #fcd34d;border-radius:9999px;padding:1px 6px;font-size:10px;font-weight:600;">${escapeHtml(bisaya ? 'Lokal nga dugang' : 'Local overlay')}</span>`
      : '';

  const extraLines: string[] = [];
  if (item.nameEn) {
    extraLines.push(
      `<div class="text-gray-600">${escapeHtml(item.nameEn)}</div>`
    );
  }
  if (item.address) {
    extraLines.push(
      `<div class="text-gray-600">${escapeHtml(item.address)}</div>`
    );
  }
  for (const detail of item.details) {
    extraLines.push(
      `<div class="text-gray-800"><span class="font-semibold">${escapeHtml(bisaya ? detail.labelCeb : detail.labelEn)}:</span> ${escapeHtml(detail.value)}</div>`
    );
  }
  if (item.details.length === 0) {
    if (item.frequency) {
      extraLines.push(
        `<div class="text-gray-800"><span class="font-semibold">Frequency:</span> ${escapeHtml(item.frequency)}</div>`
      );
    }
    if (item.landmark) {
      extraLines.push(
        `<div class="text-gray-800"><span class="font-semibold">${escapeHtml(bisaya ? 'Ilhanan' : 'Landmark')}:</span> ${escapeHtml(item.landmark)}</div>`
      );
    }
  }
  if (item.openingHours) {
    extraLines.push(
      `<div class="text-success-800 font-medium">${escapeHtml(bisaya ? 'Oras' : 'Hours')}: ${escapeHtml(item.openingHours)}</div>`
    );
  }
  if (distanceKm !== null) {
    extraLines.push(
      `<div class="text-primary-700 font-semibold">~${escapeHtml(formatDistanceKm(distanceKm))} ${escapeHtml(bisaya ? 'gikan kanimo' : 'away (straight-line)')}</div>`
    );
  }

  const secondaryFooter =
    item.osmUrl && item.osmId
      ? `<a href="${escapeHtml(item.osmUrl)}" target="_blank" rel="noopener noreferrer" class="text-gray-600 underline">OSM (${escapeHtml(item.osmId)})</a>`
      : item.plusCode
        ? `<span class="text-gray-600 font-mono">${escapeHtml(item.plusCode)}</span>`
        : `<span class="text-gray-600">${escapeHtml(bisaya ? 'Gidugang sa komunidad' : 'Community-submitted')}</span>`;

  return `<div class="text-xs leading-snug space-y-1 min-w-[200px] max-w-[270px]">
    <div class="flex flex-wrap items-center gap-1.5">${tagBadges}${originBadge}</div>
    <div class="font-bold text-gray-900 text-sm">${title}</div>
    <div class="text-gray-600">${townArea}</div>
    ${extraLines.join('')}
    <div class="flex flex-wrap items-center gap-3 pt-1.5 mt-1 border-t border-gray-200">
      <a href="${escapeHtml(item.googleMapsUrl)}" target="_blank" rel="noopener noreferrer" class="text-primary-700 underline font-semibold">Google Maps</a>
      ${secondaryFooter}
    </div>
  </div>`;
}

export default function Places() {
  const { copy, bisaya } = useLanguage();
  const { homeArea } = useHomeArea();
  const [params, setParams] = useSearchParams();

  const municipality = params.get('municipality') || '';
  const query = (params.get('q') || '').slice(0, 120);
  const rawPreset = params.get('preset') || '';
  const preset = (PRESET_IDS.has(rawPreset) ? rawPreset : '') as
    PoiPresetId | '';
  const subtype = params.get('subtype') || '';
  const namedOnly = params.get('named') === '1';
  const localOnly = params.get('source') === 'local';

  const [enabledTags, setEnabledTags] = useState<Record<PoiTagKey, boolean>>({
    amenity: true,
    tourism: true,
    shop: true,
    man_made: true,
  });
  const [pois, setPois] = useState<ParsedPoiFeature[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [selectedPoiId, setSelectedPoiId] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const layerByIdRef = useRef<Map<string, L.Layer>>(new Map());
  const pendingOpenPopupIdRef = useRef<string | null>(null);
  const lastFitKeyRef = useRef<string>('');

  function updateParam(
    updates: Record<string, string | null>,
    resetPagination = true
  ) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(updates)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
    if (resetPagination) setVisibleLimit(PAGE_SIZE);
  }

  function toggleTag(tag: PoiTagKey) {
    setEnabledTags(prev => ({ ...prev, [tag]: !prev[tag] }));
    setVisibleLimit(PAGE_SIZE);
  }

  function handleClearFilters() {
    setEnabledTags({
      amenity: true,
      tourism: true,
      shop: true,
      man_made: true,
    });
    setParams(new URLSearchParams(), { replace: true });
    setVisibleLimit(PAGE_SIZE);
    setSelectedPoiId(null);
  }

  const allTagsEnabled = POI_TAG_ORDER.every(tag => enabledTags[tag]);
  const hasActiveFilters = Boolean(
    municipality ||
    query ||
    preset ||
    subtype ||
    namedOnly ||
    localOnly ||
    !allTagsEnabled
  );

  // Load the Siquijor Points of Interest OSM GeoJSON + local overlay on demand.
  useEffect(() => {
    let cancelled = false;
    loadSiquijorPois()
      .then(parsed => {
        if (!cancelled) setPois(parsed);
      })
      .catch((err: Error) => {
        if (!cancelled) setLoadError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Initialize Leaflet map with canvas renderer for smooth 1,000+-feature rendering.
  useEffect(() => {
    if (!mapContainerRef.current) return;
    const map = L.map(mapContainerRef.current, {
      preferCanvas: true,
      scrollWheelZoom: false,
      zoomControl: true,
      minZoom: 10,
      maxZoom: 19,
    });

    attachSiquijorBaseLayers(map);
    map.fitBounds(SIQUIJOR_ISLAND_BOUNDS, { padding: [16, 16] });
    const group = L.layerGroup().addTo(map);

    mapRef.current = map;
    layerGroupRef.current = group;
    lastFitKeyRef.current = '';
    const layersById = layerByIdRef.current;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      layersById.clear();
    };
  }, []);

  const filteredPois = useMemo(() => {
    if (!pois) return [];
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const list = pois.filter(item => {
      if (municipality && item.municipality !== municipality) return false;
      if (namedOnly && !item.name) return false;
      if (localOnly && item.origin !== 'local') return false;
      if (!item.tags.some(tag => enabledTags[tag])) return false;
      if (preset && !matchesPoiPreset(item, preset)) return false;
      if (subtype && !item.subtypeKeys.includes(subtype)) return false;
      if (words.length > 0 && !words.every(w => item.searchText.includes(w))) {
        return false;
      }
      return true;
    });

    if (!userCoords) {
      return list.map(item => ({ item, distanceKm: null as number | null }));
    }

    return list
      .map(item => ({
        item,
        distanceKm: haversineKm(
          userCoords.lat,
          userCoords.lon,
          item.lat,
          item.lon
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [
    pois,
    municipality,
    query,
    preset,
    subtype,
    namedOnly,
    localOnly,
    enabledTags,
    userCoords,
  ]);

  // Render filtered GeoJSON geometries on Leaflet map.
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || !pois) return;

    group.clearLayers();
    layerByIdRef.current.clear();

    if (userCoords) {
      L.circleMarker([userCoords.lat, userCoords.lon], {
        radius: 13,
        color: '#0066eb',
        weight: 1.5,
        fillColor: '#3385ef',
        fillOpacity: 0.2,
        interactive: false,
      }).addTo(group);
      L.circleMarker([userCoords.lat, userCoords.lon], {
        radius: 6,
        color: '#ffffff',
        weight: 2,
        fillColor: '#0066eb',
        fillOpacity: 1,
      })
        .bindTooltip(copy('Your location', 'Imong lokasyon'), {
          direction: 'top',
          offset: [0, -6],
        })
        .addTo(group);
    }

    const byFeaturePropId = new Map(
      filteredPois.map(entry => [entry.item.feature.properties.id, entry])
    );

    const geoLayer = L.geoJSON(
      {
        type: 'FeatureCollection',
        features: filteredPois.map(entry => entry.item.feature),
      } as GeoJSON.FeatureCollection,
      {
        style: feature => {
          const propId = feature?.properties?.id as string | undefined;
          const entry = propId ? byFeaturePropId.get(propId) : undefined;
          const cat = entry?.item.primaryCategory || 'amenity';
          const color = POI_TAG_META[cat].color;
          const isSelected = Boolean(entry && entry.item.id === selectedPoiId);
          return {
            color,
            weight: isSelected ? 3.5 : 2,
            fillColor: color,
            fillOpacity: isSelected ? 0.45 : 0.24,
            opacity: 0.9,
          };
        },
        pointToLayer: (feature, latlng) => {
          const propId = feature.properties?.id as string | undefined;
          const entry = propId ? byFeaturePropId.get(propId) : undefined;
          const cat = entry?.item.primaryCategory || 'amenity';
          const color = POI_TAG_META[cat].color;
          const isLocal = entry?.item.origin === 'local';
          const isSelected = Boolean(entry && entry.item.id === selectedPoiId);
          return L.circleMarker(latlng, {
            radius: isSelected ? (isLocal ? 9 : 8) : isLocal ? 7 : 5.5,
            color: isLocal ? '#f59e0b' : '#ffffff',
            weight: isSelected ? 3 : isLocal ? 2.5 : 1.5,
            fillColor: color,
            fillOpacity: 0.94,
          });
        },
        onEachFeature: (feature, layer) => {
          const propId = feature.properties?.id as string | undefined;
          const entry = propId ? byFeaturePropId.get(propId) : undefined;
          if (!entry) return;
          layerByIdRef.current.set(entry.item.id, layer);
          layer.bindPopup(
            renderPoiPopupHtml(entry.item, bisaya, entry.distanceKm)
          );
          layer.on('click', () => {
            pendingOpenPopupIdRef.current = entry.item.id;
            setSelectedPoiId(entry.item.id);
          });
        },
      }
    );

    geoLayer.addTo(group);

    if (pendingOpenPopupIdRef.current) {
      const targetLayer = layerByIdRef.current.get(
        pendingOpenPopupIdRef.current
      );
      pendingOpenPopupIdRef.current = null;
      if (
        targetLayer &&
        'openPopup' in targetLayer &&
        typeof targetLayer.openPopup === 'function'
      ) {
        targetLayer.openPopup();
      }
    }

    const fitKey = [
      municipality,
      preset,
      subtype,
      query,
      namedOnly ? '1' : '0',
      localOnly ? '1' : '0',
      POI_TAG_ORDER.filter(t => enabledTags[t]).join(','),
      filteredPois.length,
    ].join('|');

    if (fitKey !== lastFitKeyRef.current) {
      lastFitKeyRef.current = fitKey;
      if (!hasActiveFilters || filteredPois.length === 0) {
        map.fitBounds(SIQUIJOR_ISLAND_BOUNDS, { padding: [16, 16] });
      } else {
        const bounds = geoLayer.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [28, 28], maxZoom: 16 });
        }
      }
    }
  }, [
    pois,
    filteredPois,
    selectedPoiId,
    userCoords,
    bisaya,
    copy,
    municipality,
    preset,
    subtype,
    query,
    namedOnly,
    localOnly,
    enabledTags,
    hasActiveFilters,
  ]);

  function handleFocusPoi(item: ParsedPoiFeature) {
    const map = mapRef.current;
    if (map) {
      map.setView([item.lat, item.lon], 17, { animate: true });
    }
    if (selectedPoiId === item.id) {
      const layer = layerByIdRef.current.get(item.id);
      if (
        layer &&
        'openPopup' in layer &&
        typeof layer.openPopup === 'function'
      ) {
        layer.openPopup();
      }
    } else {
      pendingOpenPopupIdRef.current = item.id;
      setSelectedPoiId(item.id);
    }
    mapContainerRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }

  function handleResetView() {
    mapRef.current?.fitBounds(SIQUIJOR_ISLAND_BOUNDS, { padding: [16, 16] });
  }

  function handleFindNearest() {
    if (!('geolocation' in navigator)) {
      setGeoMessage(
        copy(
          'Location lookup is not supported in this browser.',
          'Dili suportado ang pagpangita sa lokasyon niining browser.'
        )
      );
      return;
    }
    setLocating(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      pos => {
        const coords = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        };
        setUserCoords(coords);
        setLocating(false);
        if (filteredPois.length > 0) {
          const nearest = [...filteredPois]
            .map(e => ({
              item: e.item,
              km: haversineKm(coords.lat, coords.lon, e.item.lat, e.item.lon),
            }))
            .sort((a, b) => a.km - b.km)[0];
          setSelectedPoiId(nearest.item.id);
          if (mapRef.current) {
            const bounds = L.latLngBounds([
              [coords.lat, coords.lon],
              [nearest.item.lat, nearest.item.lon],
            ]);
            mapRef.current.fitBounds(bounds, {
              padding: [48, 48],
              maxZoom: 16,
            });
          }
          const name = displayPoiName(nearest.item, bisaya);
          setGeoMessage(
            copy(
              `Nearest matching place: ${name} (~${formatDistanceKm(nearest.km)} straight-line). Results are now sorted nearest first.`,
              `Pinakaduol nga lugar: ${name} (~${formatDistanceKm(nearest.km)} ang gilay-on). Gilista na ang mga resulta sugod sa pinakaduol.`
            )
          );
        }
      },
      () => {
        setLocating(false);
        setGeoMessage(
          copy(
            'Could not read your location. Allow location permission or filter by municipality above.',
            'Wala makuha ang imong lokasyon. Tugoti ang location permission o pili og lungsod sa ibabaw.'
          )
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  const subtypesByTag = useMemo(() => {
    const grouped: Record<
      PoiTagKey,
      Array<{ key: string; tagKey: string; value: string; count: number }>
    > = {
      amenity: [],
      tourism: [],
      shop: [],
      man_made: [],
    };
    for (const s of poiSummary.subtypes) {
      const tag = s.tagKey as PoiTagKey;
      if (tag in grouped) grouped[tag].push(s);
    }
    return grouped;
  }, []);

  const visibleEntries = filteredPois.slice(0, visibleLimit);
  const namedFilteredCount = useMemo(
    () => filteredPois.filter(e => Boolean(e.item.name)).length,
    [filteredPois]
  );

  return (
    <>
      <SEO
        title={copy(
          'Siquijor Points of Interest & Places Map',
          'Mga Lugar ug Points of Interest sa Siquijor'
        )}
        description={copy(
          `Explore ${fmt(poiSummary.metadata.featureCount)} mapped places across Siquijor Province (${fmt(poiSummary.metadata.osmFeatureCount)} OpenStreetMap features from BetterGov.ph Dataset 31 plus ${fmt(poiSummary.metadata.localFeatureCount)} community-submitted local overlay).`,
          `Susiha ang ${fmt(poiSummary.metadata.featureCount)} ka lugar sa Probinsya sa Siquijor (${fmt(poiSummary.metadata.osmFeatureCount)} gikan sa BetterGov.ph Dataset 31 / OpenStreetMap ug ${fmt(poiSummary.metadata.localFeatureCount)} lokal nga dugang sa komunidad).`
        )}
      />
      <main>
        <Section>
          <Breadcrumbs className="mb-5" />
          <Heading>
            {copy(
              'Siquijor points of interest & places',
              'Mga lugar ug points of interest sa Siquijor'
            )}
          </Heading>
          <p className="text-gray-700 mb-5 max-w-3xl">
            {copy(
              `Explore ${fmt(poiSummary.metadata.featureCount)} public-facing amenities, shops, tourist attractions, stays, radio stations, and landmarks across Siquijor’s six municipalities (${fmt(poiSummary.metadata.osmFeatureCount)} from `,
              `Susiha ang ${fmt(poiSummary.metadata.featureCount)} ka pasilidad, tindahan, suroyanan, tulganan, estasyon sa radyo, ug landmark sa unom ka lungsod sa Siquijor (${fmt(poiSummary.metadata.osmFeatureCount)} gikan sa `
            )}
            <a
              href={poiSummary.metadata.bettergovDatasetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-700 underline font-medium"
            >
              BetterGov.ph Dataset 31
            </a>
            {copy(
              ` / OpenStreetMap 1 Dec 2026 snapshot${poiSummary.metadata.localFeatureCount > 0 ? ` plus ${fmt(poiSummary.metadata.localFeatureCount)} community-submitted local overlay` : ''}, ${fmt(poiSummary.metadata.namedFeatureCount)} named across ${poiSummary.metadata.distinctSubtypes} subtypes). Need verified government hotlines or utilities? Check `,
              ` / OpenStreetMap 1 Dis 2026 snapshot${poiSummary.metadata.localFeatureCount > 0 ? ` ug ${fmt(poiSummary.metadata.localFeatureCount)} lokal nga dugang sa komunidad` : ''}, ${fmt(poiSummary.metadata.namedFeatureCount)} may ngalan sa ${poiSummary.metadata.distinctSubtypes} ka klase). Nangita og opisyal nga hotline o utility? Tan-awa ang `
            )}
            <Link
              to="/essentials"
              className="text-primary-700 underline font-medium"
            >
              {copy('Island Essentials', 'Mga Batakang Panginahanglan')}
            </Link>
            {copy(' or the ', ' o ang ')}
            <Link to="/map" className="text-primary-700 underline font-medium">
              {copy('Unified Island Map', 'Hiniusa nga Mapa sa Isla')}
            </Link>
            .
          </p>

          {/* Everyday quick presets */}
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-2">
              {copy('Quick filters', 'Dali nga pilianan')}
            </p>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={copy(
                'Quick POI filters',
                'Dali nga pilianan sa lugar'
              )}
            >
              <button
                type="button"
                aria-pressed={!preset && !subtype}
                onClick={() => updateParam({ preset: null, subtype: null })}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  !preset && !subtype
                    ? 'bg-primary-700 text-white border-primary-700'
                    : 'bg-surface text-gray-800 border-gray-300 hover:bg-gray-50'
                }`}
              >
                <span>{copy('All places', 'Tanang lugar')}</span>
                <span className="opacity-80 tabular-nums">
                  ({fmt(poiSummary.metadata.featureCount)})
                </span>
              </button>
              {POI_PRESETS.map(item => {
                const counts = (
                  poiSummary.presetCounts as Record<
                    string,
                    { total: number; named: number }
                  >
                )[item.id];
                const active = preset === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      updateParam({
                        preset: active ? null : item.id,
                        subtype: null,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-primary-700 text-white border-primary-700'
                        : 'bg-surface text-gray-800 border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <span>{copy(item.en, item.ceb)}</span>
                    {counts ? (
                      <span className="opacity-80 tabular-nums">
                        ({fmt(counts.total)})
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter controls */}
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 mb-6 space-y-4">
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label
                  htmlFor="poi-municipality"
                  className="block text-xs font-semibold text-gray-800 mb-1.5"
                >
                  {copy('Municipality', 'Lungsod')}
                </label>
                <select
                  id="poi-municipality"
                  value={municipality}
                  onChange={e =>
                    updateParam({ municipality: e.target.value || null })
                  }
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2.5 text-sm"
                >
                  <option value="">
                    {copy('All six municipalities', 'Tanang unom ka lungsod')}
                  </option>
                  {poiSummary.municipalityCounts.map(m => (
                    <option key={m.municipality} value={m.municipality}>
                      {m.municipality} ({fmt(m.total)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="poi-subtype"
                  className="block text-xs font-semibold text-gray-800 mb-1.5"
                >
                  {copy('Category / subtype', 'Klase sa lugar / subtype')}
                </label>
                <select
                  id="poi-subtype"
                  value={subtype}
                  onChange={e =>
                    updateParam({
                      subtype: e.target.value || null,
                      preset: e.target.value ? null : preset || null,
                    })
                  }
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2.5 text-sm"
                >
                  <option value="">
                    {copy(
                      `All ${poiSummary.metadata.distinctSubtypes} tag subtypes`,
                      `Tanang ${poiSummary.metadata.distinctSubtypes} ka klase sa tag`
                    )}
                  </option>
                  {POI_TAG_ORDER.map(tagKey => (
                    <optgroup
                      key={tagKey}
                      label={copy(
                        POI_TAG_META[tagKey].en,
                        POI_TAG_META[tagKey].ceb
                      )}
                    >
                      {subtypesByTag[tagKey].map(s => (
                        <option key={s.key} value={s.key}>
                          {formatPoiSubtype(s.tagKey, s.value, bisaya)} (
                          {s.count})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="poi-search"
                  className="block text-xs font-semibold text-gray-800 mb-1.5"
                >
                  {copy(
                    'Search place, barangay, or tag',
                    'Pangita og lugar, barangay, o klase'
                  )}
                </label>
                <div className="relative">
                  <SearchIcon
                    className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="poi-search"
                    type="search"
                    value={query}
                    maxLength={120}
                    onChange={e => updateParam({ q: e.target.value || null })}
                    placeholder={copy(
                      'e.g. Radyo Sincero, Balete, pharmacy, Lazi Church, ATM',
                      'pananglitan: Radyo Sincero, Balete, botika, Lazi Church, ATM'
                    )}
                    className="w-full rounded-md border border-gray-300 bg-surface pl-9 pr-3 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* 4 Canonical OSM Tag Layers + Utility toggles */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-200">
              <div className="flex flex-wrap items-center gap-2">
                {POI_TAG_ORDER.map(tagKey => {
                  const meta = POI_TAG_META[tagKey];
                  const count = (
                    poiSummary.tagCounts as Record<string, number>
                  )[tagKey];
                  return (
                    <label
                      key={tagKey}
                      className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-surface px-3 py-1.5 text-xs font-medium text-gray-800 cursor-pointer hover:bg-gray-50"
                    >
                      <input
                        type="checkbox"
                        checked={enabledTags[tagKey]}
                        onChange={() => toggleTag(tagKey)}
                        className="rounded border-gray-300 text-primary-600"
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                        style={{ backgroundColor: meta.color }}
                        aria-hidden="true"
                      />
                      <span>{copy(meta.en, meta.ceb)}</span>
                      <span className="text-gray-600 tabular-nums">
                        ({fmt(count)})
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {homeArea && municipality !== homeArea.municipality && (
                  <button
                    type="button"
                    onClick={() =>
                      updateParam({ municipality: homeArea.municipality })
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-success-500 bg-success-50 px-3 py-1 text-xs font-semibold text-success-800 hover:bg-success-100"
                  >
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    {homeArea.municipality}
                  </button>
                )}
                {poiSummary.metadata.localFeatureCount > 0 && (
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={localOnly}
                      onChange={e =>
                        updateParam({
                          source: e.target.checked ? 'local' : null,
                        })
                      }
                      className="rounded border-gray-300 text-primary-600"
                    />
                    {copy(
                      `Local overlay only (${fmt(poiSummary.metadata.localFeatureCount)})`,
                      `Lokal nga dugang ra (${fmt(poiSummary.metadata.localFeatureCount)})`
                    )}
                  </label>
                )}
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={namedOnly}
                    onChange={e =>
                      updateParam({ named: e.target.checked ? '1' : null })
                    }
                    className="rounded border-gray-300 text-primary-600"
                  />
                  {copy(
                    `Named places only (${fmt(poiSummary.metadata.namedFeatureCount)})`,
                    `May ngalan ra (${fmt(poiSummary.metadata.namedFeatureCount)})`
                  )}
                </label>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 underline"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy('Clear filters', 'Limpyohi ang filter')}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Leaflet Map */}
          <section
            aria-label={copy(
              'Interactive Siquijor Points of Interest map',
              'Interactive nga mapa sa mga lugar sa Siquijor'
            )}
            className="rounded-lg border border-gray-300 bg-surface overflow-hidden mb-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3">
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  {copy(
                    'Interactive Points of Interest map',
                    'Interactive nga mapa sa mga lugar'
                  )}
                </h2>
                <p className="text-xs text-gray-600 mt-0.5" role="status">
                  {loadError
                    ? copy(
                        `Map data error: ${loadError}`,
                        `Sayop sa mapa: ${loadError}`
                      )
                    : !pois
                      ? copy(
                          'Loading Siquijor Points of Interest layer…',
                          'Gikarga ang mga lugar sa Siquijor…'
                        )
                      : copy(
                          `Showing ${fmt(filteredPois.length)} of ${fmt(poiSummary.metadata.featureCount)} mapped features (${fmt(namedFilteredCount)} named) · Click any pin or footprint for details`,
                          `Nagpakita og ${fmt(filteredPois.length)} sa ${fmt(poiSummary.metadata.featureCount)} ka lugar (${fmt(namedFilteredCount)} may ngalan) · I-klik ang bisan unsang pin para sa detalye`
                        )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleFindNearest}
                  disabled={locating || !pois}
                  className="inline-flex items-center gap-1.5 rounded-md border border-primary-300 bg-surface px-3 py-1.5 text-xs font-semibold text-primary-700 hover:bg-primary-50 disabled:opacity-60"
                >
                  <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                  {locating
                    ? copy('Locating…', 'Gipangita…')
                    : copy('Find nearest to me', 'Pangitaa ang pinakaduol')}
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy('Reset island view', 'Ibalik ang tibuok isla')}
                </button>
              </div>
            </div>

            {geoMessage && (
              <div
                className="border-b border-primary-200 bg-primary-50 px-4 py-2 text-xs text-primary-900 flex items-center justify-between gap-2"
                role="status"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Navigation
                    className="w-3.5 h-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {geoMessage}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setUserCoords(null);
                    setGeoMessage(null);
                  }}
                  className="text-primary-700 underline font-semibold shrink-0"
                >
                  {copy('Clear GPS', 'Tangtanga')}
                </button>
              </div>
            )}

            <div className="relative isolate z-0 w-full h-[420px] sm:h-[520px] bg-blue-50">
              <div
                ref={mapContainerRef}
                className="w-full h-full"
                role="region"
                aria-label={copy(
                  'OpenStreetMap of Siquijor points of interest',
                  'OpenStreetMap sa mga lugar sa Siquijor'
                )}
              />
            </div>
          </section>

          {/* Directory Grid */}
          <section className="mb-10">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <Heading level={2} className="mb-0">
                {copy(
                  `Mapped places (${pois ? fmt(filteredPois.length) : fmt(poiSummary.metadata.featureCount)})`,
                  `Mga namapa nga lugar (${pois ? fmt(filteredPois.length) : fmt(poiSummary.metadata.featureCount)})`
                )}
              </Heading>
              {pois && filteredPois.length > 0 && (
                <p className="text-xs text-gray-600">
                  {userCoords
                    ? copy(
                        'Sorted by straight-line distance from your location',
                        'Gilista sugod sa pinakaduol kanimo'
                      )
                    : copy(
                        `Showing ${fmt(visibleEntries.length)} of ${fmt(filteredPois.length)} matching features (named places first)`,
                        `Nagpakita og ${fmt(visibleEntries.length)} sa ${fmt(filteredPois.length)} ka lugar (una ang may ngalan)`
                      )}
                </p>
              )}
            </div>

            {!pois && !loadError ? (
              <p className="bg-gray-50 rounded-lg p-6 text-sm text-gray-700">
                {copy(
                  'Loading Siquijor Points of Interest directory…',
                  'Gikarga ang listahan sa mga lugar sa Siquijor…'
                )}
              </p>
            ) : visibleEntries.length > 0 ? (
              <>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {visibleEntries.map(({ item, distanceKm }) => {
                    const primaryMeta = POI_TAG_META[item.primaryCategory];
                    const isSelected = selectedPoiId === item.id;
                    return (
                      <article
                        key={item.id}
                        className={`rounded-lg border bg-surface p-4 flex flex-col justify-between gap-3 transition-colors ${
                          isSelected
                            ? 'border-primary-600 ring-1 ring-primary-600'
                            : item.origin === 'local'
                              ? 'border-amber-300'
                              : 'border-gray-300'
                        }`}
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {item.subtypeKeys.map(key => {
                                const [tagKey, value] = key.split(':') as [
                                  PoiTagKey,
                                  string,
                                ];
                                const meta = POI_TAG_META[tagKey];
                                return (
                                  <span
                                    key={key}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] font-semibold text-gray-800"
                                  >
                                    <span
                                      className="w-2 h-2 rounded-full shrink-0"
                                      style={{ backgroundColor: meta.color }}
                                      aria-hidden="true"
                                    />
                                    {formatPoiSubtype(tagKey, value, bisaya)}
                                  </span>
                                );
                              })}
                              {item.origin === 'local' && (
                                <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                                  {copy('Local overlay', 'Lokal nga dugang')}
                                </span>
                              )}
                            </div>
                            {distanceKm !== null && (
                              <span className="text-[11px] font-semibold text-primary-700 bg-primary-50 border border-primary-200 rounded-full px-2 py-0.5 tabular-nums">
                                ~{formatDistanceKm(distanceKm)}
                              </span>
                            )}
                          </div>

                          <h3 className="text-base font-semibold text-gray-900 mt-1.5">
                            {displayPoiName(item, bisaya)}
                          </h3>
                          {item.nameEn && (
                            <p className="text-xs text-gray-600 mt-0.5">
                              {item.nameEn}
                            </p>
                          )}

                          <p className="text-xs text-gray-600 mt-1">
                            {item.barangay
                              ? `${item.barangay}, ${item.municipality}`
                              : item.municipality}
                            {' · '}
                            {copy(primaryMeta.shortEn, primaryMeta.shortCeb)}
                          </p>

                          {item.address && (
                            <p className="text-xs text-gray-700 mt-1">
                              {item.address}
                            </p>
                          )}

                          {item.details.length > 0 && (
                            <dl className="mt-2 space-y-1 text-xs text-gray-800">
                              {item.details.map(detail => (
                                <div
                                  key={`${detail.labelEn}-${detail.value}`}
                                  className="flex flex-wrap gap-1"
                                >
                                  <dt className="font-semibold text-gray-700">
                                    {copy(detail.labelEn, detail.labelCeb)}:
                                  </dt>
                                  <dd>{detail.value}</dd>
                                </div>
                              ))}
                            </dl>
                          )}

                          {item.phone && (
                            <p className="mt-1.5 text-xs">
                              <a
                                href={`tel:${item.phone.replace(/[^+\d]/g, '')}`}
                                className="inline-flex items-center gap-1 font-medium text-primary-700 underline"
                              >
                                <Phone
                                  className="w-3 h-3 shrink-0"
                                  aria-hidden="true"
                                />
                                {item.phone}
                              </a>
                            </p>
                          )}

                          {item.openingHours && (
                            <p className="inline-flex items-center gap-1 text-xs text-success-800 bg-success-50 border border-success-200 rounded px-2 py-0.5 mt-2">
                              <Clock
                                className="w-3 h-3 shrink-0"
                                aria-hidden="true"
                              />
                              {item.openingHours}
                            </p>
                          )}

                          {item.origin === 'local' && item.sourceLabel && (
                            <p className="text-[11px] text-gray-600 mt-2">
                              {copy(
                                item.sourceLabel,
                                item.sourceLabelCeb || item.sourceLabel
                              )}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pt-2 border-t border-gray-100">
                          <button
                            type="button"
                            onClick={() => handleFocusPoi(item)}
                            className="inline-flex items-center gap-1 text-primary-700 underline font-medium"
                          >
                            <MapPin
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            {copy('Zoom on map', 'Tan-awa sa mapa')}
                          </button>
                          <a
                            href={item.googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-primary-700 underline"
                          >
                            Google Maps
                            <ExternalLink
                              className="w-3 h-3"
                              aria-hidden="true"
                            />
                          </a>
                          {item.website && (
                            <a
                              href={item.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-primary-700 underline"
                            >
                              {copy('Website', 'Website')}
                              <ExternalLink
                                className="w-3 h-3"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                          {item.osmUrl && item.osmId ? (
                            <a
                              href={item.osmUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-gray-600 underline"
                            >
                              OSM ({item.osmId})
                            </a>
                          ) : item.plusCode ? (
                            <span className="text-gray-600 font-mono">
                              {item.plusCode}
                            </span>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {filteredPois.length > visibleLimit && (
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit(prev => prev + PAGE_SIZE)}
                      className="rounded-md border border-primary-600 bg-surface px-5 py-2.5 text-sm font-semibold text-primary-700 hover:bg-primary-50"
                    >
                      {copy(
                        `Show ${Math.min(PAGE_SIZE, filteredPois.length - visibleLimit)} more (${fmt(filteredPois.length - visibleLimit)} remaining)`,
                        `Ipakita ang ${Math.min(PAGE_SIZE, filteredPois.length - visibleLimit)} pa (${fmt(filteredPois.length - visibleLimit)} ang nabilin)`
                      )}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-gray-50 rounded-lg p-6 text-sm text-gray-700 flex flex-wrap items-center justify-between gap-3">
                <p>
                  {copy(
                    'No mapped points of interest match your current filter.',
                    'Walay lugar nga motakdo sa imong gipili nga filter.'
                  )}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="text-primary-700 underline font-semibold"
                  >
                    {copy('Reset all filters', 'Ibalik tanan')}
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Top OSM Tag Subtypes Explorer */}
          <section className="mb-10">
            <Heading level={2} className="mb-2">
              {copy(
                'Browse by tag category',
                'Susiha matag kategorya sa lugar'
              )}
            </Heading>
            <p className="text-sm text-gray-700 mb-4 max-w-3xl">
              {copy(
                'Click any tag subtype below to filter both the map and directory to that category.',
                'I-klik ang bisan unsang klase sa ubos aron ma-filter dayon ang mapa ug listahan.'
              )}
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              {POI_TAG_ORDER.map(tagKey => {
                const meta = POI_TAG_META[tagKey];
                const topItems = subtypesByTag[tagKey].slice(0, 10);
                const totalTagCount = (
                  poiSummary.tagCounts as Record<string, number>
                )[tagKey];
                return (
                  <div
                    key={tagKey}
                    className="rounded-lg border border-gray-300 bg-surface p-4"
                  >
                    <h3 className="text-sm font-bold text-gray-900 flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: meta.color }}
                          aria-hidden="true"
                        />
                        {copy(meta.en, meta.ceb)}
                        <code className="text-[11px] font-normal text-gray-600">
                          {tagKey}=*
                        </code>
                      </span>
                      <span className="text-xs font-mono text-gray-600">
                        {fmt(totalTagCount)}
                      </span>
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {topItems.map(s => {
                        const active = subtype === s.key;
                        return (
                          <button
                            key={s.key}
                            type="button"
                            onClick={() => {
                              updateParam({
                                subtype: active ? null : s.key,
                                preset: null,
                              });
                              mapContainerRef.current?.scrollIntoView({
                                behavior: 'smooth',
                                block: 'center',
                              });
                            }}
                            className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                              active
                                ? 'bg-primary-700 text-white border-primary-700'
                                : 'bg-gray-50 text-gray-800 border-gray-200 hover:bg-primary-50 hover:border-primary-300'
                            }`}
                          >
                            {formatPoiSubtype(s.tagKey, s.value, bisaya)}{' '}
                            <span className="opacity-75 tabular-nums">
                              ({s.count})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Municipality breakdown table */}
          <section className="mb-10">
            <Heading level={2} className="mb-3">
              {copy(
                'Mapped points of interest by municipality',
                'Mga namapa nga lugar matag lungsod'
              )}
            </Heading>
            <div className="overflow-x-auto border border-gray-300 rounded-lg">
              <table className="w-full text-sm text-left">
                <thead className="bg-primary-50 text-gray-900">
                  <tr>
                    <th scope="col" className="p-3.5">
                      {copy('Municipality', 'Lungsod')}
                    </th>
                    <th scope="col" className="p-3.5 text-right">
                      {copy('Amenities', 'Pasilidad')}
                    </th>
                    <th scope="col" className="p-3.5 text-right">
                      {copy('Tourism', 'Turismo')}
                    </th>
                    <th scope="col" className="p-3.5 text-right">
                      {copy('Shops', 'Tindahan')}
                    </th>
                    <th scope="col" className="p-3.5 text-right">
                      {copy('Man-made', 'Estruktura')}
                    </th>
                    <th scope="col" className="p-3.5 text-right">
                      {copy('Named', 'May ngalan')}
                    </th>
                    <th scope="col" className="p-3.5 text-right">
                      {copy('Total', 'Kinatibuk-an')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {poiSummary.municipalityCounts.map(m => (
                    <tr
                      key={m.municipality}
                      className="border-t border-gray-200 hover:bg-primary-50"
                    >
                      <th scope="row" className="p-3.5 font-medium">
                        <button
                          type="button"
                          onClick={() => {
                            updateParam({ municipality: m.municipality });
                            mapContainerRef.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'center',
                            });
                          }}
                          className="text-primary-700 underline text-left"
                        >
                          {m.municipality}
                        </button>
                      </th>
                      <td className="p-3.5 text-right font-mono">
                        {fmt(m.amenity)}
                      </td>
                      <td className="p-3.5 text-right font-mono">
                        {fmt(m.tourism)}
                      </td>
                      <td className="p-3.5 text-right font-mono">
                        {fmt(m.shop)}
                      </td>
                      <td className="p-3.5 text-right font-mono">
                        {fmt(m.man_made)}
                      </td>
                      <td className="p-3.5 text-right font-mono">
                        {fmt(m.named)}
                      </td>
                      <td className="p-3.5 text-right font-mono font-semibold">
                        {fmt(m.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold text-gray-900">
                    <th scope="row" className="p-3.5">
                      {copy('Siquijor Province total', 'Tibuok Siquijor')}
                    </th>
                    <td className="p-3.5 text-right font-mono">
                      {fmt(poiSummary.primaryCategoryCounts.amenity)}
                    </td>
                    <td className="p-3.5 text-right font-mono">
                      {fmt(poiSummary.primaryCategoryCounts.tourism)}
                    </td>
                    <td className="p-3.5 text-right font-mono">
                      {fmt(poiSummary.primaryCategoryCounts.shop)}
                    </td>
                    <td className="p-3.5 text-right font-mono">
                      {fmt(poiSummary.primaryCategoryCounts.man_made)}
                    </td>
                    <td className="p-3.5 text-right font-mono">
                      {fmt(poiSummary.metadata.namedFeatureCount)}
                    </td>
                    <td className="p-3.5 text-right font-mono">
                      {fmt(poiSummary.metadata.featureCount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              {copy(
                `Note: Totals include ${fmt(poiSummary.metadata.osmFeatureCount)} OpenStreetMap features plus ${fmt(poiSummary.metadata.localFeatureCount)} local overlay ${poiSummary.metadata.localFeatureCount === 1 ? 'entry' : 'entries'} (${fmt(poiSummary.metadata.featureCount)} total). ${poiSummary.metadata.multiTaggedFeatureCount} OSM features carry two tags simultaneously; the table assigns each feature a single primary category so rows reconcile cleanly.`,
                `Pahinumdom: Lakip sa kinatibuk-an ang ${fmt(poiSummary.metadata.osmFeatureCount)} ka lugar sa OpenStreetMap ug ${fmt(poiSummary.metadata.localFeatureCount)} ka lokal nga dugang (${fmt(poiSummary.metadata.featureCount)} tanan). ${poiSummary.metadata.multiTaggedFeatureCount} ka lugar sa OSM ang adunay duha ka tag; usa ka pangunang kategorya ang gigamit sa talaan aron motakdo ang ihap.`
              )}
            </p>
          </section>

          {/* Source attribution, caveats, and downloads */}
          <details className="border-t border-gray-300 pt-6" open>
            <summary className="cursor-pointer font-medium text-primary-700">
              {copy(
                'Data source, coverage caveats, and open downloads',
                'Tinubdan sa datos, pahinumdom sa coverage, ug ma-download'
              )}
            </summary>
            <div className="mt-4 space-y-3 text-sm text-gray-700">
              <p>{poiSummary.metadata.caveat}</p>
              <p>
                {copy('Base OpenStreetMap layer: ', 'Base nga datos sa OSM: ')}
                <strong>OpenStreetMap contributors</strong>{' '}
                {copy('via ', 'gikan sa ')}
                <a
                  href={poiSummary.metadata.bettergovDatasetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-700 underline font-medium"
                >
                  BetterGov.ph Dataset 31 (Points of Interest of Philippines)
                </a>{' '}
                {copy('and ', 'ug ')}
                <a
                  href={poiSummary.metadata.hdxUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-700 underline"
                >
                  HOTOSM / HDX
                </a>{' '}
                {copy(
                  `(Geofabrik PHL snapshot ${poiSummary.metadata.snapshotDate}, exported ${poiSummary.metadata.exportedAt.slice(0, 10)}, filtered to `,
                  `(Geofabrik PHL snapshot ${poiSummary.metadata.snapshotDate}, gi-export ${poiSummary.metadata.exportedAt.slice(0, 10)}, gi-filter sa `
                )}
                <code>adm2_pcode == PH07061</code>
                {copy(
                  ` — ${fmt(poiSummary.metadata.osmFeatureCount)} of ${fmt(poiSummary.metadata.nationwideFeatureCount)} nationwide features), licensed under `,
                  ` — ${fmt(poiSummary.metadata.osmFeatureCount)} sa ${fmt(poiSummary.metadata.nationwideFeatureCount)} ka lugar sa Pilipinas), ubos sa lisensya nga `
                )}
                <a
                  href={poiSummary.metadata.licenseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-700 underline"
                >
                  {poiSummary.metadata.license}
                </a>
                .
              </p>
              {poiSummary.metadata.localFeatureCount > 0 && (
                <p>
                  {copy(
                    `Local overlay (${fmt(poiSummary.metadata.localFeatureCount)} ${poiSummary.metadata.localFeatureCount === 1 ? 'place' : 'places'}, reviewed ${poiSummary.metadata.localOverlayReviewedAt}): Community- or operator-submitted Siquijor places kept in a separate file (`,
                    `Lokal nga dugang (${fmt(poiSummary.metadata.localFeatureCount)} ka lugar, gisusi ${poiSummary.metadata.localOverlayReviewedAt}): Mga lugar sa Siquijor nga gisumiter sa komunidad o operator nga gibutang sa bulag nga file (`
                  )}
                  <code>data/records/points-of-interest-local.json</code>
                  {copy(
                    ') so upstream OpenStreetMap refreshes remain unmodified. Local entries are badged “Local overlay” and should be confirmed directly with the listed place or station.',
                    ') aron dili mausab ang opisyal nga OpenStreetMap extract. Gimarkahan kini og “Lokal nga dugang” ug angay kumpirmahon direkta sa lugar o estasyon.'
                  )}
                </p>
              )}
              <div className="flex flex-wrap gap-5 pt-2">
                <a
                  href={poiSummary.metadata.publicGeojsonDownload}
                  download
                  className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {copy(
                    `Download OSM Points of Interest (GeoJSON · ${fmt(poiSummary.metadata.osmFeatureCount)} features)`,
                    `I-download ang mga lugar sa OSM (GeoJSON · ${fmt(poiSummary.metadata.osmFeatureCount)} ka feature)`
                  )}
                </a>
                <a
                  href={poiSummary.metadata.publicCsvDownload}
                  download
                  className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {copy(
                    'Download OSM Points of Interest table (CSV)',
                    'I-download ang talaan sa OSM (CSV)'
                  )}
                </a>
                {poiSummary.metadata.localOverlayDownload && (
                  <a
                    href={poiSummary.metadata.localOverlayDownload}
                    download
                    className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    {copy(
                      `Download Local POI Overlay (JSON · ${fmt(poiSummary.metadata.localFeatureCount)} ${poiSummary.metadata.localFeatureCount === 1 ? 'place' : 'places'})`,
                      `I-download ang Lokal nga Dugang (JSON · ${fmt(poiSummary.metadata.localFeatureCount)} ka lugar)`
                    )}
                  </a>
                )}
                <Link
                  to="/data"
                  className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
                >
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  {copy(
                    'Browse Open Data Catalog',
                    'Tan-awa ang Open Data Catalog'
                  )}
                </Link>
              </div>
            </div>
          </details>
        </Section>
      </main>
    </>
  );
}
