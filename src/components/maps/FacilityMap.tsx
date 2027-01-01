import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Crosshair,
  ExternalLink,
  Globe,
  LocateFixed,
  MapPin,
  Navigation,
  RotateCcw,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import {
  formatDistanceKm,
  googleDirectionsUrl,
  haversineKm,
} from '../../lib/geo';
import {
  NoahCanvasGridLayer,
  type NoahCanvasRenderConfig,
} from '../../lib/noahPmTiles';
import { attachSiquijorBaseLayers } from '../../lib/leafletTiles';
import {
  CATEGORY_ORDER,
  CATEGORY_STYLE,
  findNearestStormAtLatLng,
  formatStormName,
  loadPhilippinesTyphoons,
  loadTyphoonPoints,
  typhoonSummary,
  windKtToCategory,
  type TyphoonCategory,
  type TyphoonStormRecord,
} from '../../lib/typhoonTracks';

export type BoundaryOverlayMode = 'off' | 'municipal' | 'barangay';

type BoundaryGeoJson = {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: {
      name: string;
      municipality?: string;
      population2024?: number | null;
      areaSqKm?: number | null;
      barangayCount?: number | null;
    };
    geometry: GeoJSON.Geometry;
  }>;
};

const boundaryCache: Partial<
  Record<'municipal' | 'barangay', Promise<BoundaryGeoJson>>
> = {};

function loadBoundaryGeoJson(
  mode: 'municipal' | 'barangay'
): Promise<BoundaryGeoJson> {
  if (!boundaryCache[mode]) {
    const url =
      mode === 'municipal'
        ? '/data/siquijor-municipalities.geojson'
        : '/data/siquijor-barangays.geojson';
    boundaryCache[mode] = fetch(url).then(r => {
      if (!r.ok) {
        delete boundaryCache[mode];
        throw new Error(`HTTP ${r.status}`);
      }
      return r.json() as Promise<BoundaryGeoJson>;
    });
  }
  return boundaryCache[mode]!;
}

export type TyphoonOverlayPreset =
  | 'off'
  | 'direct'
  | 'within_25km'
  | 'within_50km'
  | 'within_100km'
  | 'visayas_all'
  | 'philippines_all';

type Within100Storm = {
  sid: string;
  season: number;
  name: string;
  pagasa_name: string | null;
  crossed_siquijor_island: boolean;
  min_distance_siquijor_km: number;
  siquijor_150km_peak: { category: string; max_wind_kt: number | null };
  lifetime_peak: { category: string; max_wind_kt: number | null };
  track: { lat: number; lon: number; cat: string }[];
};

let cachedWithin100Promise: Promise<Within100Storm[]> | null = null;
function loadWithin100Storms(): Promise<Within100Storm[]> {
  if (!cachedWithin100Promise) {
    cachedWithin100Promise = fetch('/data/typhoon-tracks-siquijor-100km.json')
      .then(r => {
        if (!r.ok) {
          cachedWithin100Promise = null;
          throw new Error(`HTTP ${r.status}`);
        }
        return r.json() as Promise<{ storms: Within100Storm[] }>;
      })
      .then(d => d.storms || []);
  }
  return cachedWithin100Promise;
}

const TYPHOON_CAT_COLOR: Record<string, string> = {
  Unrated: '#64748b',
  TD: '#0284c7',
  TS: '#0d9488',
  'Cat 1': '#ca8a04',
  'Cat 2': '#ea580c',
  'Cat 3': '#dc2626',
  'Cat 4': '#e11d48',
  'Cat 5': '#c026d3',
};

export type FacilityMapPin = {
  id: string;
  targetId: string;
  name: string;
  municipality: string;
  badgeLabel: string;
  subtitle: string;
  color: string;
  lat: number;
  lon: number;
  osmId?: string | null;
  osmName: string;
  osmUrl?: string | null;
  sourceLabel?: string | null;
  googleMapsUrl: string;
};

type FacilityMapProps = {
  title: string;
  itemLabel: string;
  pins: FacilityMapPin[];
  totalFilteredCount: number;
  initiallyOpen?: boolean;
  onJumpToItem?: (targetId: string) => void;
  noahOverlayConfig?: NoahCanvasRenderConfig | null;
  typhoonOverlayPreset?: TyphoonOverlayPreset;
  boundaryOverlay?: BoundaryOverlayMode;
};

const SIQUIJOR_BOUNDS: L.LatLngBoundsExpression = [
  [9.09, 123.45],
  [9.305, 123.73],
];

/**
 * Interactive Leaflet + OpenStreetMap tile map for public facilities in Siquijor
 * (hospitals, RHUs, police stations, fire stations, ports, and unified layers),
 * with optional opt-in "Find nearest to me" GPS distance lookup.
 */
export default function FacilityMap({
  title,
  itemLabel,
  pins,
  totalFilteredCount,
  initiallyOpen = true,
  onJumpToItem,
  noahOverlayConfig = null,
  typhoonOverlayPreset = 'off',
  boundaryOverlay = 'off',
}: FacilityMapProps) {
  const { copy } = useLanguage();
  const [showMap, setShowMap] = useState(initiallyOpen);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [typhoonLoadedPreset, setTyphoonLoadedPreset] = useState<string>('');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const boundaryLayerRef = useRef<L.GeoJSON | null>(null);
  const noahLayerRef = useRef<NoahCanvasGridLayer | null>(null);
  const typhoonLayerRef = useRef<L.LayerGroup | null>(null);
  const typhoonCanvasRef = useRef<L.Canvas | null>(null);
  const lastFitKeyRef = useRef<string>('');

  const typhoonLoading =
    typhoonOverlayPreset !== 'off' &&
    typhoonLoadedPreset !== typhoonOverlayPreset;

  const pinsWithDistance = useMemo(() => {
    if (!userCoords) return pins.map(p => ({ ...p, distanceKm: null }));
    return pins
      .map(p => ({
        ...p,
        distanceKm: haversineKm(userCoords.lat, userCoords.lon, p.lat, p.lon),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [pins, userCoords]);

  const selected =
    pinsWithDistance.find(p => p.id === selectedId) ??
    pinsWithDistance[0] ??
    null;

  useEffect(() => {
    if (!showMap || !mapContainerRef.current) return;

    const canvasRenderer = L.canvas({ padding: 0.5 });
    typhoonCanvasRef.current = canvasRenderer;

    const map = L.map(mapContainerRef.current, {
      preferCanvas: true,
      renderer: canvasRenderer,
      scrollWheelZoom: false,
      zoomControl: true,
      minZoom: 3,
      maxZoom: 19,
    });

    attachSiquijorBaseLayers(map);

    map.fitBounds(SIQUIJOR_BOUNDS, { padding: [16, 16] });
    const group = L.layerGroup().addTo(map);

    mapRef.current = map;
    layerGroupRef.current = group;
    lastFitKeyRef.current = '';

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      boundaryLayerRef.current = null;
      noahLayerRef.current = null;
      typhoonLayerRef.current = null;
      typhoonCanvasRef.current = null;
    };
  }, [showMap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !showMap) return;

    if (boundaryLayerRef.current) {
      map.removeLayer(boundaryLayerRef.current);
      boundaryLayerRef.current = null;
    }

    if (boundaryOverlay === 'off') return;

    let cancelled = false;
    loadBoundaryGeoJson(boundaryOverlay)
      .then(geojson => {
        if (cancelled || mapRef.current !== map) return;
        const isMunicipal = boundaryOverlay === 'municipal';
        const baseStyle: L.PathOptions = isMunicipal
          ? {
              color: '#1d4ed8',
              weight: 2,
              dashArray: '6 3',
              fillColor: '#3b82f6',
              fillOpacity: 0.06,
            }
          : {
              color: '#0f766e',
              weight: 1.25,
              fillColor: '#14b8a6',
              fillOpacity: 0.05,
            };

        const layer = L.geoJSON(geojson as GeoJSON.GeoJsonObject, {
          style: () => baseStyle,
          onEachFeature: (feature, poly) => {
            const props = (feature.properties || {}) as {
              name?: string;
              municipality?: string;
              population2024?: number | null;
              areaSqKm?: number | null;
              barangayCount?: number | null;
            };
            const popText =
              typeof props.population2024 === 'number'
                ? `${props.population2024.toLocaleString('en-PH')} residents`
                : '';
            const areaText =
              typeof props.areaSqKm === 'number'
                ? `${props.areaSqKm.toFixed(isMunicipal ? 1 : 2)} km²`
                : '';
            const metaParts = [
              popText,
              areaText,
              isMunicipal && typeof props.barangayCount === 'number'
                ? `${props.barangayCount} brgys`
                : '',
            ].filter(Boolean);
            const titleText = isMunicipal
              ? props.name || 'Municipality'
              : `Brgy. ${props.name || ''}${props.municipality ? ` (${props.municipality})` : ''}`;
            poly.bindTooltip(
              `<strong>${titleText}</strong>${metaParts.length ? ` · ${metaParts.join(' · ')}` : ''}`,
              { sticky: true }
            );
            poly.on({
              mouseover: () => {
                if ('setStyle' in poly) {
                  (poly as L.Path).setStyle({
                    weight: isMunicipal ? 3 : 2.2,
                    fillOpacity: 0.16,
                  });
                }
              },
              mouseout: () => {
                layer.resetStyle(poly);
              },
            });
          },
        }).addTo(map);
        layer.bringToBack();
        boundaryLayerRef.current = layer;
      })
      .catch(() => {
        // Ignore transient network errors for optional overlay
      });

    return () => {
      cancelled = true;
    };
  }, [boundaryOverlay, showMap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !showMap) return;

    if (!noahOverlayConfig || noahOverlayConfig.layers.length === 0) {
      if (noahLayerRef.current) {
        map.removeLayer(noahLayerRef.current);
        noahLayerRef.current = null;
      }
      return;
    }

    if (!noahLayerRef.current) {
      const grid = new NoahCanvasGridLayer(noahOverlayConfig);
      grid.addTo(map);
      noahLayerRef.current = grid;
    } else {
      noahLayerRef.current.setRenderConfig(noahOverlayConfig);
    }
  }, [noahOverlayConfig, showMap]);

  useEffect(() => {
    const map = mapRef.current;
    const renderer = typhoonCanvasRef.current;
    if (!map || !renderer || !showMap) return;

    if (typhoonOverlayPreset === 'off') {
      if (typhoonLayerRef.current) {
        map.removeLayer(typhoonLayerRef.current);
        typhoonLayerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    let mapClickHandler: ((ev: L.LeafletMouseEvent) => void) | null = null;

    const ensureLayer = () => {
      if (!typhoonLayerRef.current) {
        typhoonLayerRef.current = L.layerGroup().addTo(map);
      }
      typhoonLayerRef.current.clearLayers();
      return typhoonLayerRef.current;
    };

    const drawBatchedTracks = (
      storms: TyphoonStormRecord[],
      pointsBySid: Record<
        string,
        [number, number, number | null, ...unknown[]][]
      >,
      scopeParam: string,
      isNational: boolean
    ) => {
      const layer = ensureLayer();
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

      for (const s of storms) {
        const rawPts = pointsBySid[s.sid];
        if (!rawPts || rawPts.length < 2) continue;
        let runCat: TyphoonCategory | null = null;
        let runCoords: [number, number][] = [];

        const flush = () => {
          if (runCat && runCoords.length >= 2) {
            segmentsByCat[runCat].push(runCoords);
          }
        };

        for (let i = 0; i < rawPts.length - 1; i++) {
          const p0 = rawPts[i];
          const p1 = rawPts[i + 1];
          if (Math.abs(p1[1] - p0[1]) > 10) {
            flush();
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
            flush();
            runCat = segCat;
            runCoords = [
              [p0[0], p0[1]],
              [p1[0], p1[1]],
            ];
          }
        }
        flush();
      }

      for (const cat of CATEGORY_ORDER) {
        const lines = segmentsByCat[cat];
        if (lines.length === 0) continue;
        const color = TYPHOON_CAT_COLOR[cat] || CATEGORY_STYLE[cat].color;
        const opacity = isNational
          ? cat === 'Cat 5'
            ? 0.58
            : cat === 'Cat 4'
              ? 0.48
              : cat === 'Cat 3'
                ? 0.38
                : cat === 'Unrated'
                  ? 0.16
                  : 0.28
          : cat === 'Unrated'
            ? 0.32
            : 0.55;
        const weight = isNational
          ? cat === 'Cat 5'
            ? 1.5
            : cat === 'Cat 4'
              ? 1.2
              : 0.9
          : cat === 'Cat 5'
            ? 2.0
            : 1.3;
        L.polyline(lines, {
          renderer,
          color,
          weight,
          opacity,
          interactive: false,
        }).addTo(layer);
      }

      mapClickHandler = (ev: L.LeafletMouseEvent) => {
        const zoom = map.getZoom();
        const toleranceDeg = Math.max(
          0.05,
          Math.min(1.8, 1.8 / Math.pow(2, zoom - 4))
        );
        const hit = findNearestStormAtLatLng(
          ev.latlng.lat,
          ev.latlng.lng,
          storms,
          pointsBySid as Parameters<typeof findNearestStormAtLatLng>[3],
          toleranceDeg
        );
        if (!hit) return;
        const label = formatStormName(hit);
        const distText =
          hit.crossedSiquijor || hit.minDistKm === 0
            ? 'Direct Siquijor hit (0 km)'
            : `${hit.minDistKm < 10 ? hit.minDistKm.toFixed(1) : Math.round(hit.minDistKm)} km from Siquijor`;
        L.popup()
          .setLatLng(ev.latlng)
          .setContent(
            `<div class="text-xs space-y-1"><div class="font-bold">${label}</div><div>${distText} · ${hit.lifetimePeak.cat} peak</div><a href="/typhoons?scope=${encodeURIComponent(scopeParam)}&storm=${encodeURIComponent(hit.sid)}" class="underline font-semibold">Inspect full track in Historical Typhoon Explorer →</a></div>`
          )
          .openOn(map);
      };
      map.on('click', mapClickHandler);
    };

    if (typhoonOverlayPreset === 'philippines_all') {
      loadPhilippinesTyphoons()
        .then(data => {
          if (cancelled || mapRef.current !== map) return;
          drawBatchedTracks(data.storms, data.pointsBySid, 'philippines', true);
          map.setView([12.6, 122.6], 5, { animate: true });
          setTyphoonLoadedPreset('philippines_all');
        })
        .catch(() => {
          if (!cancelled) setTyphoonLoadedPreset('philippines_all');
        });
    } else if (typhoonOverlayPreset === 'visayas_all') {
      loadTyphoonPoints()
        .then(payload => {
          if (cancelled || mapRef.current !== map) return;
          drawBatchedTracks(
            typhoonSummary.storms,
            payload.pointsBySid,
            'all',
            false
          );
          map.setView([10.0, 123.7], 7, { animate: true });
          setTyphoonLoadedPreset('visayas_all');
        })
        .catch(() => {
          if (!cancelled) setTyphoonLoadedPreset('visayas_all');
        });
    } else {
      loadWithin100Storms()
        .then(storms => {
          if (cancelled || mapRef.current !== map) return;
          const layer = ensureLayer();

          const subset = storms.filter(s => {
            if (typhoonOverlayPreset === 'direct')
              return s.crossed_siquijor_island;
            if (typhoonOverlayPreset === 'within_25km')
              return s.min_distance_siquijor_km <= 25;
            if (typhoonOverlayPreset === 'within_50km')
              return s.min_distance_siquijor_km <= 50;
            return true; // within_100km (all 77)
          });

          for (const s of subset) {
            if (!s.track || s.track.length < 2) continue;
            const segments: [number, number][][] = [];
            let cur: [number, number][] = [];
            for (const p of s.track) {
              if (
                cur.length > 0 &&
                Math.abs(p.lon - cur[cur.length - 1][1]) > 10
              ) {
                if (cur.length >= 2) segments.push(cur);
                cur = [];
              }
              cur.push([p.lat, p.lon]);
            }
            if (cur.length >= 2) segments.push(cur);
            if (segments.length === 0) continue;

            const peakCat =
              s.siquijor_150km_peak?.category ||
              s.lifetime_peak?.category ||
              'Unrated';
            const color = TYPHOON_CAT_COLOR[peakCat] || '#64748b';
            const label = `${s.season} ${s.name}${s.pagasa_name ? ` (${s.pagasa_name})` : ''}`;
            const distText = s.crossed_siquijor_island
              ? 'Direct Siquijor hit (0 km)'
              : `${s.min_distance_siquijor_km.toFixed(1)} km from Siquijor`;
            L.polyline(segments, {
              renderer,
              color,
              weight: s.crossed_siquijor_island ? 2.6 : 1.7,
              opacity: s.crossed_siquijor_island ? 0.88 : 0.62,
              dashArray: s.season < 1945 ? '5 4' : undefined,
            })
              .bindTooltip(`${label} · ${distText} · ${peakCat}`, {
                sticky: true,
              })
              .bindPopup(
                `<div class="text-xs space-y-1"><div class="font-bold">${label}</div><div>${distText} · ${peakCat}</div><a href="/typhoons?storm=${encodeURIComponent(s.sid)}" class="underline font-semibold">Inspect full track in Historical Typhoon Explorer →</a></div>`
              )
              .addTo(layer);
          }
          if (typhoonOverlayPreset === 'within_100km') {
            map.setView([9.3, 123.59], 8, { animate: true });
          }
          setTyphoonLoadedPreset(typhoonOverlayPreset);
        })
        .catch(() => {
          if (!cancelled) setTyphoonLoadedPreset(typhoonOverlayPreset);
        });
    }

    return () => {
      cancelled = true;
      if (mapClickHandler) {
        map.off('click', mapClickHandler);
      }
    };
  }, [typhoonOverlayPreset, showMap]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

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

    for (const pin of pinsWithDistance) {
      const isSelected = selected?.id === pin.id;
      if (isSelected) {
        L.circleMarker([pin.lat, pin.lon], {
          radius: 14,
          color: pin.color,
          weight: 2,
          fillColor: pin.color,
          fillOpacity: 0.2,
          interactive: false,
        }).addTo(group);
      }

      const marker = L.circleMarker([pin.lat, pin.lon], {
        radius: isSelected ? 8 : 6.5,
        color: '#ffffff',
        weight: 2,
        fillColor: pin.color,
        fillOpacity: 0.95,
      });

      const distSuffix =
        pin.distanceKm !== null
          ? ` · ~${formatDistanceKm(pin.distanceKm)}`
          : '';
      marker.bindTooltip(`${pin.name} (${pin.municipality})${distSuffix}`, {
        direction: 'top',
        offset: [0, -6],
      });
      marker.on('click', () => setSelectedId(pin.id));
      marker.addTo(group);
      if (isSelected) marker.bringToFront();
    }

    const fitKey = pins.map(p => p.id).join('|');
    if (fitKey !== lastFitKeyRef.current) {
      lastFitKeyRef.current = fitKey;
      if (pins.length === 0) {
        map.fitBounds(SIQUIJOR_BOUNDS, { padding: [16, 16] });
      } else if (pins.length === 1) {
        map.setView([pins[0].lat, pins[0].lon], 16);
      } else {
        const bounds = L.latLngBounds(
          pins.map(p => [p.lat, p.lon] as [number, number])
        );
        map.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 });
      }
    }
  }, [pins, pinsWithDistance, selected?.id, showMap, userCoords, copy]);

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
        if (pins.length > 0) {
          const nearest = [...pins].sort(
            (a, b) =>
              haversineKm(coords.lat, coords.lon, a.lat, a.lon) -
              haversineKm(coords.lat, coords.lon, b.lat, b.lon)
          )[0];
          const km = haversineKm(
            coords.lat,
            coords.lon,
            nearest.lat,
            nearest.lon
          );
          setSelectedId(nearest.id);
          if (mapRef.current) {
            const bounds = L.latLngBounds([
              [coords.lat, coords.lon],
              [nearest.lat, nearest.lon],
            ]);
            mapRef.current.fitBounds(bounds, {
              padding: [48, 48],
              maxZoom: 15,
            });
          }
          setGeoMessage(
            copy(
              `Nearest: ${nearest.name} (~${formatDistanceKm(km)} straight-line distance).`,
              `Pinakaduol: ${nearest.name} (~${formatDistanceKm(km)} ang gilay-on).`
            )
          );
        }
      },
      () => {
        setLocating(false);
        setGeoMessage(
          copy(
            'Could not read your location. Allow location permission or pick a municipality above.',
            'Wala makuha ang imong lokasyon. Tugoti ang location permission o pili og lungsod sa ibabaw.'
          )
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  function handleZoomToSelected() {
    if (!mapRef.current || !selected) return;
    mapRef.current.setView([selected.lat, selected.lon], 17, { animate: true });
  }

  function handleResetView() {
    if (!mapRef.current) return;
    if (pins.length > 1) {
      const bounds = L.latLngBounds(
        pins.map(p => [p.lat, p.lon] as [number, number])
      );
      mapRef.current.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 });
    } else {
      mapRef.current.fitBounds(SIQUIJOR_BOUNDS, { padding: [16, 16] });
    }
  }

  return (
    <section
      aria-label={title}
      className="mb-8 rounded-lg border border-gray-300 bg-surface overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          <p className="text-xs text-gray-600 mt-0.5">
            {copy(
              `${pins.length} of ${totalFilteredCount} matching ${itemLabel} mapped in OpenStreetMap`,
              `${pins.length} sa ${totalFilteredCount} ka ${itemLabel} ang naa sa OpenStreetMap`
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {showMap && pins.length > 0 ? (
            <button
              type="button"
              onClick={handleFindNearest}
              disabled={locating}
              className="inline-flex items-center gap-1.5 rounded-md border border-primary-300 bg-primary-50 px-2.5 py-1.5 text-xs font-semibold text-primary-800 hover:bg-primary-100 disabled:opacity-60"
            >
              <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              {locating
                ? copy('Locating…', 'Gipangita…')
                : copy('Find nearest to me', 'Pangitaa ang pinakaduol')}
            </button>
          ) : null}
          {showMap ? (
            <button
              type="button"
              onClick={handleResetView}
              className="inline-flex items-center gap-1 text-xs font-medium text-gray-700 hover:text-primary-700 underline"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {copy('Reset view', 'Ibalik ang mapa')}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setShowMap(v => !v)}
            aria-expanded={showMap}
            className="text-sm font-medium text-primary-700 underline"
          >
            {showMap
              ? copy('Hide map', 'Tagoa ang mapa')
              : copy('Show map', 'Ipakita ang mapa')}
          </button>
        </div>
      </div>

      {geoMessage && (
        <div
          role="status"
          className="px-4 py-2 text-xs bg-primary-50 border-b border-primary-200 text-primary-900"
        >
          {geoMessage}
        </div>
      )}

      {showMap ? (
        <div className="grid lg:grid-cols-[1.55fr_1fr]">
          <div className="border-b lg:border-b-0 lg:border-r border-gray-200 flex flex-col">
            <div className="relative isolate z-0 w-full h-[340px] sm:h-[400px] bg-blue-50">
              <div
                ref={mapContainerRef}
                className="w-full h-full"
                role="region"
                aria-label={copy(
                  `Interactive OpenStreetMap of Siquijor showing ${pins.length} mapped ${itemLabel}`,
                  `Mapa sa OpenStreetMap sa Siquijor nga nagpakita og ${pins.length} ka ${itemLabel}`
                )}
              />
            </div>
            <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 text-xs text-gray-600 flex flex-wrap items-center justify-between gap-2">
              <span>
                {typhoonLoading
                  ? copy(
                      'Loading historical typhoon tracks…',
                      'Gikarga ang mga agi sa bagyo…'
                    )
                  : copy(
                      'Click any marker or storm track to inspect · Drag to pan, use +/− to zoom',
                      'Pindota ang bisan unsang marka o agi sa bagyo · I-drag aron ibalhin, gamita ang +/− aron i-zoom'
                    )}
              </span>
              {typhoonOverlayPreset !== 'off' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 font-semibold text-gray-700">
                    <Globe
                      className="w-3.5 h-3.5 text-primary-600"
                      aria-hidden="true"
                    />
                    {copy('Extent:', 'Tan-aw:')}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      mapRef.current?.fitBounds(SIQUIJOR_BOUNDS, {
                        padding: [16, 16],
                      })
                    }
                    className="rounded border border-gray-300 bg-surface px-2 py-0.5 text-[11px] font-semibold text-gray-800 hover:bg-primary-50"
                  >
                    Siquijor
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      mapRef.current?.setView([10.0, 123.7], 7, {
                        animate: true,
                      })
                    }
                    className="rounded border border-gray-300 bg-surface px-2 py-0.5 text-[11px] font-semibold text-gray-800 hover:bg-primary-50"
                  >
                    Visayas
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      mapRef.current?.setView([12.6, 122.6], 5, {
                        animate: true,
                      })
                    }
                    className="rounded border border-gray-300 bg-surface px-2 py-0.5 text-[11px] font-semibold text-gray-800 hover:bg-primary-50"
                  >
                    {copy('Philippines', 'Pilipinas')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      mapRef.current?.setView([16.5, 130.0], 4, {
                        animate: true,
                      })
                    }
                    className="rounded border border-primary-300 bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-800 hover:bg-primary-100"
                  >
                    {copy('Full Pacific Tracks', 'Tibuok Pasipiko')}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="p-4 sm:p-5 flex flex-col justify-between gap-4">
            {selected ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium text-primary-700">
                    {selected.badgeLabel}
                  </p>
                  {selected.distanceKm !== null && (
                    <span className="rounded-full bg-success-100 text-success-800 px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                      ~{formatDistanceKm(selected.distanceKm)}{' '}
                      {copy('away', 'ang gilay-on')}
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 leading-snug">
                  {selected.name}
                </h3>
                <p className="text-sm text-gray-700">{selected.subtitle}</p>
                <p className="flex items-start gap-2 text-xs text-gray-600">
                  <MapPin
                    className="w-4 h-4 shrink-0 mt-0.5 text-primary-600"
                    aria-hidden="true"
                  />
                  <span>
                    {selected.lat.toFixed(5)}, {selected.lon.toFixed(5)} ·{' '}
                    {selected.osmId
                      ? `OpenStreetMap (${selected.osmId})`
                      : selected.sourceLabel ||
                        copy('Local overlay', 'Lokal nga dugang')}
                  </span>
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleZoomToSelected}
                    className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-2 text-xs font-medium text-gray-800 hover:bg-gray-50"
                  >
                    <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy('Zoom in', 'I-zoom')}
                  </button>
                  <a
                    href={googleDirectionsUrl(selected.lat, selected.lon)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 px-3 py-2 text-xs font-medium text-white hover:bg-primary-700"
                  >
                    <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy('Directions', 'Direksyon')}
                  </a>
                  {selected.osmUrl ? (
                    <a
                      href={selected.osmUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-primary-600 px-3 py-2 text-xs font-medium text-primary-700 hover:bg-primary-50"
                    >
                      OpenStreetMap
                      <ExternalLink
                        className="w-3.5 h-3.5"
                        aria-hidden="true"
                      />
                    </a>
                  ) : (
                    <a
                      href={selected.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-primary-600 px-3 py-2 text-xs font-medium text-primary-700 hover:bg-primary-50"
                    >
                      Google Maps
                      <ExternalLink
                        className="w-3.5 h-3.5"
                        aria-hidden="true"
                      />
                    </a>
                  )}
                </div>
                {onJumpToItem ? (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => onJumpToItem(selected.targetId)}
                      className="text-sm text-primary-700 underline font-medium"
                    >
                      {copy(
                        'Jump to facility card below',
                        'Adto sa detalye sa ubos'
                      )}
                    </button>
                  </div>
                ) : null}
                {userCoords && pinsWithDistance.length > 1 && (
                  <div className="pt-3 border-t border-gray-200">
                    <p className="text-xs font-semibold text-gray-800 mb-1.5">
                      {copy('Closest matches:', 'Mga pinakaduol:')}
                    </p>
                    <ul className="space-y-1 text-xs">
                      {pinsWithDistance.slice(0, 4).map(p => (
                        <li
                          key={p.id}
                          className="flex items-center justify-between gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedId(p.id)}
                            className={`text-left truncate hover:underline ${
                              p.id === selected.id
                                ? 'font-semibold text-primary-800'
                                : 'text-primary-700'
                            }`}
                          >
                            {p.name}
                          </button>
                          <span className="font-mono text-gray-600 shrink-0">
                            {p.distanceKm !== null
                              ? formatDistanceKm(p.distanceKm)
                              : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-700">
                {copy(
                  'No OpenStreetMap coordinates are available for the currently filtered facilities.',
                  'Walay koordinado sa OpenStreetMap alang sa napiling mga pasilidad.'
                )}
              </p>
            )}

            <p className="text-xs text-gray-600 border-t border-gray-200 pt-3">
              {copy('Coordinates queried from ', 'Mga koordinado gikan sa ')}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-primary-700"
              >
                OpenStreetMap contributors
              </a>{' '}
              (ODbL 1.0, 21 November 2026).{' '}
              {copy(
                'Unmapped facilities are omitted from the map rather than estimated.',
                'Ang mga pasilidad nga walay koordinado wala gibanabana sa mapa.'
              )}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
