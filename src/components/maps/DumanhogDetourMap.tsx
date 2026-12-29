import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  Crosshair,
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  RotateCcw,
  Route,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import {
  formatDistanceKm,
  googleDirectionsUrl,
  haversineKm,
} from '../../lib/geo';
import { attachSiquijorBaseLayers } from '../../lib/leafletTiles';
import {
  DUMANHOG_DETOUR,
  UPDATE_MAPS_COORDINATE_NOTES,
  type DetourRouteId,
} from '../../lib/updateMaps';

type RouteFilter = 'all' | DetourRouteId;

const DETOUR_DEFAULT_BOUNDS: L.LatLngBoundsExpression = [
  [9.185, 123.464],
  [9.22, 123.519],
];

function createClosedBridgeIcon(bisaya: boolean): L.DivIcon {
  const label = bisaya ? 'SIRADO' : 'CLOSED';
  return L.divIcon({
    className: 'dumanhog-closed-pin',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;background:#b91c1c;color:#fff;font-weight:800;font-size:11px;line-height:1;padding:5px 8px;border-radius:9999px;border:2px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.38);white-space:nowrap;letter-spacing:0.02em;"><span aria-hidden="true">&#10005;</span><span>${label}</span></div>`,
    iconSize: [74, 24],
    iconAnchor: [37, 12],
  });
}

function createStepIcon(
  step: number,
  color: string,
  selected: boolean
): L.DivIcon {
  const size = selected ? 30 : 24;
  const ring = selected
    ? 'box-shadow:0 0 0 4px rgba(17,24,39,0.22), 0 2px 6px rgba(0,0,0,0.35);'
    : 'box-shadow:0 1px 4px rgba(0,0,0,0.32);';
  return L.divIcon({
    className: 'dumanhog-step-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};color:#ffffff;font-weight:700;font-size:${selected ? 13 : 11}px;display:flex;align-items:center;justify-content:center;border:2.5px solid #ffffff;${ring}">${step}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

/**
 * Interactive Leaflet map for the DPWH Dumanhog Bridge (B00012SJ) temporary
 * closure and designated alternate / detour routes across Caticugan, Dumanhog,
 * Caipilan, Calalinan, Canal, BIT International College, and Brgy. Bolos.
 */
export default function DumanhogDetourMap() {
  const { bisaya, copy } = useLanguage();
  const [showMap, setShowMap] = useState(true);
  const [activeRoute, setActiveRoute] = useState<RouteFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(
    DUMANHOG_DETOUR.closedBridge.id
  );
  const [userCoords, setUserCoords] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);

  const visibleLandmarks = useMemo(() => {
    if (activeRoute === 'all') return DUMANHOG_DETOUR.landmarks;
    return DUMANHOG_DETOUR.landmarks.filter(lm =>
      lm.routes.includes(activeRoute)
    );
  }, [activeRoute]);

  const activeRouteMeta = useMemo(() => {
    if (activeRoute === 'all') return null;
    return DUMANHOG_DETOUR.routes.find(r => r.id === activeRoute) || null;
  }, [activeRoute]);

  const selectedBridge = selectedId === DUMANHOG_DETOUR.closedBridge.id;
  const selectedLandmark = useMemo(
    () => DUMANHOG_DETOUR.landmarks.find(lm => lm.id === selectedId) || null,
    [selectedId]
  );

  const selectedCoords = selectedBridge
    ? {
        lat: DUMANHOG_DETOUR.closedBridge.lat,
        lon: DUMANHOG_DETOUR.closedBridge.lon,
      }
    : selectedLandmark
      ? { lat: selectedLandmark.lat, lon: selectedLandmark.lon }
      : {
          lat: DUMANHOG_DETOUR.closedBridge.lat,
          lon: DUMANHOG_DETOUR.closedBridge.lon,
        };

  const selectedDistanceKm = userCoords
    ? haversineKm(
        userCoords.lat,
        userCoords.lon,
        selectedCoords.lat,
        selectedCoords.lon
      )
    : null;

  useEffect(() => {
    if (!showMap || !mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      scrollWheelZoom: false,
      zoomControl: true,
      minZoom: 11,
      maxZoom: 19,
    });

    attachSiquijorBaseLayers(map);
    map.fitBounds(DETOUR_DEFAULT_BOUNDS, { padding: [22, 22] });

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    overlayGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      overlayGroupRef.current = null;
    };
  }, [showMap]);

  useEffect(() => {
    const map = mapRef.current;
    const group = overlayGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // 1. Reference points (Siquijor Airport IQR, Port of Siquijor, Provincial Hospital, BIT College)
    for (const ref of DUMANHOG_DETOUR.referencePoints) {
      L.circleMarker([ref.lat, ref.lon], {
        radius: 5.5,
        color: '#ffffff',
        weight: 2,
        fillColor: '#334155',
        fillOpacity: 0.9,
      })
        .bindTooltip(`${bisaya ? ref.cebName : ref.name} · ${ref.subtitle}`, {
          direction: 'top',
          offset: [0, -6],
        })
        .addTo(group);
    }

    // 2. Detour route polylines — draw dimmed inactive routes first, active routes on top with crisp white casing
    const routesOrdered = [...DUMANHOG_DETOUR.routes].sort((a, b) => {
      const aActive = activeRoute === 'all' || a.id === activeRoute ? 1 : 0;
      const bActive = activeRoute === 'all' || b.id === activeRoute ? 1 : 0;
      return aActive - bActive;
    });

    for (const route of routesOrdered) {
      const isFocused = activeRoute === 'all' || route.id === activeRoute;
      const showAllLayering = activeRoute === 'all';
      const weight = isFocused
        ? showAllLayering
          ? route.id === 'heavy-equipment'
            ? 7
            : 4
          : 5.5
        : 3;
      const opacity = isFocused
        ? showAllLayering && route.id === 'heavy-equipment'
          ? 0.72
          : 0.94
        : 0.22;
      const dashArray =
        showAllLayering && route.id === 'to-airport-san-juan'
          ? '10 7'
          : undefined;

      for (const seg of route.segments) {
        if (isFocused) {
          L.polyline(seg, {
            color: '#ffffff',
            weight: weight + 3,
            opacity: 0.85,
            lineCap: 'round',
            lineJoin: 'round',
            interactive: false,
          }).addTo(group);
        }

        const line = L.polyline(seg, {
          color: route.color,
          weight,
          opacity,
          dashArray,
          lineCap: 'round',
          lineJoin: 'round',
        });

        line.bindTooltip(
          `${bisaya ? route.cebName : route.enName} (${bisaya ? route.cebDirection : route.enDirection})`,
          { sticky: true }
        );
        line.on('click', () => setActiveRoute(route.id));
        line.addTo(group);
      }
    }

    // 3. Closed Dumanhog Bridge span + marker
    L.polyline(DUMANHOG_DETOUR.closedBridge.closedSegment, {
      color: '#ffffff',
      weight: 9,
      opacity: 0.9,
      interactive: false,
    }).addTo(group);
    L.polyline(DUMANHOG_DETOUR.closedBridge.closedSegment, {
      color: '#991b1b',
      weight: 5,
      dashArray: '6 6',
      opacity: 1,
    })
      .bindTooltip(
        copy(
          'CLOSED: Dumanhog Bridge (B00012SJ) — No vehicular traffic',
          'SIRADO: Dumanhog Bridge (B00012SJ) — Walay makaagi nga sakyanan'
        ),
        { sticky: true }
      )
      .on('click', () => setSelectedId(DUMANHOG_DETOUR.closedBridge.id))
      .addTo(group);

    if (selectedBridge) {
      L.circleMarker(
        [DUMANHOG_DETOUR.closedBridge.lat, DUMANHOG_DETOUR.closedBridge.lon],
        {
          radius: 18,
          color: '#b91c1c',
          weight: 2,
          fillColor: '#ef4444',
          fillOpacity: 0.2,
          interactive: false,
        }
      ).addTo(group);
    }

    L.marker(
      [DUMANHOG_DETOUR.closedBridge.lat, DUMANHOG_DETOUR.closedBridge.lon],
      {
        icon: createClosedBridgeIcon(bisaya),
        zIndexOffset: 500,
      }
    )
      .bindTooltip(
        `${DUMANHOG_DETOUR.closedBridge.name} · ${copy('Closed to all vehicles', 'Sirado sa tanang sakyanan')}`,
        { direction: 'top', offset: [0, -14] }
      )
      .on('click', () => setSelectedId(DUMANHOG_DETOUR.closedBridge.id))
      .addTo(group);

    // 4. Numbered turning landmarks (1–6)
    for (const lm of DUMANHOG_DETOUR.landmarks) {
      const isActive = activeRoute === 'all' || lm.routes.includes(activeRoute);
      const isSelected = selectedId === lm.id;
      const pinColor =
        activeRoute !== 'all' && activeRouteMeta
          ? isActive
            ? activeRouteMeta.color
            : '#94a3b8'
          : lm.routes.includes('to-siquijor-town') && lm.routes.length === 1
            ? '#dc2626'
            : lm.routes.includes('to-airport-san-juan') &&
                lm.routes.length === 1
              ? '#d97706'
              : '#1e3a8a';

      const marker = L.marker([lm.lat, lm.lon], {
        icon: createStepIcon(lm.step, pinColor, isSelected),
        opacity: isActive ? 1 : 0.45,
        zIndexOffset: isSelected ? 400 : isActive ? 200 : 50,
      });

      marker.bindTooltip(
        `${lm.step}. ${bisaya ? lm.cebName : lm.name} — ${bisaya ? lm.cebAction : lm.enAction}`,
        { direction: 'top', offset: [0, -12] }
      );
      marker.on('click', () => setSelectedId(lm.id));
      marker.addTo(group);
    }

    // 5. Optional user GPS pin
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
  }, [
    activeRoute,
    activeRouteMeta,
    bisaya,
    copy,
    selectedBridge,
    selectedId,
    showMap,
    userCoords,
  ]);

  function handleSelectRoute(routeId: RouteFilter) {
    setActiveRoute(routeId);
    if (!mapRef.current) return;
    if (routeId === 'all') {
      mapRef.current.fitBounds(DETOUR_DEFAULT_BOUNDS, { padding: [22, 22] });
      return;
    }
    const route = DUMANHOG_DETOUR.routes.find(r => r.id === routeId);
    if (route) {
      const pts = route.segments.flat();
      pts.push([
        DUMANHOG_DETOUR.closedBridge.lat,
        DUMANHOG_DETOUR.closedBridge.lon,
      ]);
      mapRef.current.fitBounds(L.latLngBounds(pts), {
        padding: [28, 28],
        maxZoom: 15,
      });
    }
  }

  function handleZoomToSelected() {
    if (!mapRef.current) return;
    mapRef.current.setView([selectedCoords.lat, selectedCoords.lon], 16, {
      animate: true,
    });
  }

  function handleResetView() {
    setActiveRoute('all');
    setSelectedId(DUMANHOG_DETOUR.closedBridge.id);
    if (mapRef.current) {
      mapRef.current.fitBounds(DETOUR_DEFAULT_BOUNDS, { padding: [22, 22] });
    }
  }

  function handleLocateMe() {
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

        const nearest = [...DUMANHOG_DETOUR.landmarks].sort(
          (a, b) =>
            haversineKm(coords.lat, coords.lon, a.lat, a.lon) -
            haversineKm(coords.lat, coords.lon, b.lat, b.lon)
        )[0];
        if (nearest) {
          const km = haversineKm(
            coords.lat,
            coords.lon,
            nearest.lat,
            nearest.lon
          );
          setSelectedId(nearest.id);
          setGeoMessage(
            copy(
              `Nearest detour junction: #${nearest.step} ${nearest.name} (~${formatDistanceKm(km)} straight-line distance).`,
              `Pinakaduol nga likuan sa detour: #${nearest.step} ${nearest.cebName} (~${formatDistanceKm(km)} ang gilay-on).`
            )
          );
          if (mapRef.current) {
            mapRef.current.fitBounds(
              L.latLngBounds([
                [coords.lat, coords.lon],
                [nearest.lat, nearest.lon],
              ]),
              { padding: [44, 44], maxZoom: 15 }
            );
          }
        }
      },
      () => {
        setLocating(false);
        setGeoMessage(
          copy(
            'Could not read your location. Allow location permission or tap any turning point below.',
            'Wala makuha ang imong lokasyon. Tugoti ang location permission o pindota ang bisan unsang likuan sa ubos.'
          )
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  return (
    <section
      id="dumanhog-detour-map"
      aria-label={copy(
        'Interactive Dumanhog Bridge detour route map',
        'Interaktibong mapa sa detour sa Dumanhog Bridge'
      )}
      className="scroll-mt-24 mb-8 rounded-xl border border-amber-300 bg-surface shadow-xs overflow-hidden"
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-amber-200 bg-amber-50/80 px-4 py-3.5 sm:px-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-red-800 mb-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 border border-red-200 px-2.5 py-0.5">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              {copy(
                'Active Bridge Closure · Effective Dec 1, 2026',
                'Aktibong Pagsira sa Tulay · Sugod Dis. 1, 2026'
              )}
            </span>
            <span className="text-amber-900 font-mono">
              DPWH {DUMANHOG_DETOUR.projectCode}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
            <Route
              className="w-4 h-4 text-primary-700 shrink-0"
              aria-hidden="true"
            />
            {copy(
              'Interactive Dumanhog Bridge (B00012SJ) Detour Map',
              'Interaktibong Mapa sa Detour sa Dumanhog Bridge (B00012SJ)'
            )}
          </h2>
          <p className="text-xs text-gray-700 mt-0.5">
            {copy(
              'Filter by travel direction or tap numbered turning junctions (1–6) for turn instructions and Google Maps directions.',
              'Sal-a sumala sa direksyon o pindota ang mga numerong likuan (1–6) alang sa giya sa pagliko ug direksyon sa Google Maps.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {showMap && (
            <>
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={locating}
                className="inline-flex items-center gap-1.5 rounded-md border border-primary-300 bg-surface px-2.5 py-1.5 text-xs font-semibold text-primary-800 hover:bg-primary-50 disabled:opacity-60 cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                {locating
                  ? copy('Locating…', 'Gipangita…')
                  : copy('Nearest junction', 'Pinakaduol nga likuan')}
              </button>
              <button
                type="button"
                onClick={handleResetView}
                className="inline-flex items-center gap-1 text-xs font-medium text-gray-700 hover:text-primary-700 underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {copy('Reset view', 'Ibalik ang mapa')}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowMap(v => !v)}
            aria-expanded={showMap}
            className="text-xs sm:text-sm font-semibold text-primary-700 underline cursor-pointer"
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

      {showMap && (
        <>
          {/* Route filter pills */}
          <div className="border-b border-gray-200 bg-gray-50 px-4 py-3 sm:px-5 space-y-2.5">
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={copy(
                'Filter detour corridor',
                'Pilia ang ruta sa detour'
              )}
            >
              <button
                type="button"
                aria-pressed={activeRoute === 'all'}
                onClick={() => handleSelectRoute('all')}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeRoute === 'all'
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-surface text-gray-800 border-gray-300 hover:bg-gray-100'
                }`}
              >
                {copy('All detour routes', 'Tanang ruta sa detour')}
              </button>
              {DUMANHOG_DETOUR.routes.map(route => {
                const on = activeRoute === route.id;
                return (
                  <button
                    key={route.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => handleSelectRoute(on ? 'all' : route.id)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      on
                        ? 'text-white border-transparent shadow-xs'
                        : 'bg-surface text-gray-800 border-gray-300 hover:bg-gray-100'
                    }`}
                    style={on ? { backgroundColor: route.color } : undefined}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: on ? '#ffffff' : route.color,
                      }}
                      aria-hidden="true"
                    />
                    <span>{bisaya ? route.cebShort : route.enShort}</span>
                  </button>
                );
              })}
            </div>

            {activeRouteMeta && (
              <div
                className="rounded-md border px-3 py-2 text-xs leading-relaxed bg-surface"
                style={{ borderColor: activeRouteMeta.color }}
              >
                <p
                  className="font-bold"
                  style={{ color: activeRouteMeta.color }}
                >
                  {bisaya
                    ? activeRouteMeta.cebDirection
                    : activeRouteMeta.enDirection}
                </p>
                <p className="text-gray-700 mt-0.5">
                  {bisaya
                    ? activeRouteMeta.cebSummary
                    : activeRouteMeta.enSummary}
                </p>
              </div>
            )}
          </div>

          {/* Map + Turning-point Inspector */}
          <div className="grid lg:grid-cols-[1.55fr_1fr]">
            <div className="border-b lg:border-b-0 lg:border-r border-gray-200 flex flex-col">
              <div className="relative isolate z-0 w-full h-[360px] sm:h-[430px] bg-blue-50">
                <div
                  ref={mapContainerRef}
                  className="w-full h-full"
                  role="region"
                  aria-label={copy(
                    'Interactive map showing closed Dumanhog Bridge and designated DPWH detour routes',
                    'Interaktibong mapa nga nagpakita sa siradong Dumanhog Bridge ug mga detour sa DPWH'
                  )}
                />
              </div>

              {/* Compact legend strip */}
              <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-200 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-700">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span
                    className="inline-block w-4 h-1 rounded bg-red-800 border border-dashed border-red-900"
                    aria-hidden="true"
                  />
                  {copy('Closed bridge', 'Siradong tulay')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block w-4 h-1.5 rounded bg-[#15803d]"
                    aria-hidden="true"
                  />
                  {copy('Heavy equipment (2-way)', 'Dagkong ekipo (2-way)')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block w-4 h-1 rounded bg-[#dc2626]"
                    aria-hidden="true"
                  />
                  {copy('To Siquijor Town', 'Paingon Siquijor')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block w-4 h-1 rounded border-b-2 border-dashed border-[#d97706]"
                    aria-hidden="true"
                  />
                  {copy(
                    'To Airport / San Juan (via Bolos)',
                    'Paingon Airport / San Juan (via Bolos)'
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full bg-slate-700"
                    aria-hidden="true"
                  />
                  {copy(
                    'Airport / Port / Hospital',
                    'Airport / Pantalan / Ospital'
                  )}
                </span>
              </div>
            </div>

            {/* Right panel: selected point details + tappable junction list */}
            <div className="p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {selectedBridge ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 text-red-800 border border-red-200 px-2.5 py-0.5 text-xs font-bold">
                      <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                      {copy('CLOSED BRIDGE', 'SIRADONG TULAY')}
                    </span>
                  ) : selectedLandmark ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 text-primary-800 border border-primary-200 px-2.5 py-0.5 text-xs font-bold">
                      {copy(
                        `Turning Point #${selectedLandmark.step}`,
                        `Likuan #${selectedLandmark.step}`
                      )}
                    </span>
                  ) : null}
                  {selectedDistanceKm !== null && (
                    <span className="rounded-full bg-success-100 text-success-800 px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                      ~{formatDistanceKm(selectedDistanceKm)}{' '}
                      {copy('away', 'ang gilay-on')}
                    </span>
                  )}
                </div>

                {selectedBridge ? (
                  <>
                    <h3 className="text-base font-bold text-gray-900 leading-snug">
                      {DUMANHOG_DETOUR.closedBridge.name}
                    </h3>
                    <p className="text-xs font-medium text-gray-600">
                      {DUMANHOG_DETOUR.closedBridge.location}
                    </p>
                    <p className="text-sm text-gray-700 leading-relaxed">
                      {bisaya
                        ? DUMANHOG_DETOUR.closedBridge.cebStatus
                        : DUMANHOG_DETOUR.closedBridge.enStatus}
                    </p>
                  </>
                ) : selectedLandmark ? (
                  <>
                    <h3 className="text-base font-bold text-gray-900 leading-snug">
                      {bisaya
                        ? selectedLandmark.cebName
                        : selectedLandmark.name}
                    </h3>
                    <p className="text-xs font-medium text-gray-600">
                      {bisaya
                        ? selectedLandmark.cebLandmark
                        : selectedLandmark.landmark}
                    </p>
                    <p className="rounded-md bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-xs font-bold text-amber-950">
                      {bisaya
                        ? selectedLandmark.cebAction
                        : selectedLandmark.enAction}
                    </p>
                    <p className="text-sm text-gray-700 leading-relaxed">
                      {bisaya
                        ? selectedLandmark.cebInstruction
                        : selectedLandmark.enInstruction}
                    </p>
                  </>
                ) : null}

                <p className="flex items-start gap-1.5 text-xs text-gray-600">
                  <MapPin
                    className="w-3.5 h-3.5 shrink-0 mt-0.5 text-primary-600"
                    aria-hidden="true"
                  />
                  <span className="font-mono">
                    {selectedCoords.lat.toFixed(5)},{' '}
                    {selectedCoords.lon.toFixed(5)}
                    {selectedBridge
                      ? ` · ${DUMANHOG_DETOUR.closedBridge.plusCode}`
                      : ''}
                  </span>
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleZoomToSelected}
                    className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-2.5 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-50 cursor-pointer"
                  >
                    <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy('Zoom in', 'I-zoom')}
                  </button>
                  <a
                    href={googleDirectionsUrl(
                      selectedCoords.lat,
                      selectedCoords.lon
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-primary-700"
                  >
                    <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy('Directions', 'Direksyon')}
                  </a>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${selectedCoords.lat}&mlon=${selectedCoords.lon}#map=16/${selectedCoords.lat}/${selectedCoords.lon}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-primary-600 px-2.5 py-1.5 text-xs font-medium text-primary-700 hover:bg-primary-50"
                  >
                    OSM
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>

                {/* Quick selector list for mobile & desktop */}
                <div className="pt-3 border-t border-gray-200">
                  <p className="text-xs font-semibold text-gray-800 mb-2">
                    {copy(
                      'Inspect closure & turning landmarks:',
                      'Tan-awa ang pagsira ug mga likuan:'
                    )}
                  </p>
                  <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(DUMANHOG_DETOUR.closedBridge.id);
                        mapRef.current?.panTo([
                          DUMANHOG_DETOUR.closedBridge.lat,
                          DUMANHOG_DETOUR.closedBridge.lon,
                        ]);
                      }}
                      className={`w-full text-left rounded-md px-2.5 py-1.5 text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                        selectedBridge
                          ? 'bg-red-50 text-red-900 font-semibold border border-red-200'
                          : 'hover:bg-gray-100 text-gray-700'
                      }`}
                    >
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-700 text-white text-[10px] font-bold shrink-0">
                        ✕
                      </span>
                      <span className="truncate">
                        {copy(
                          'Dumanhog Bridge (Closed)',
                          'Dumanhog Bridge (Sirado)'
                        )}
                      </span>
                    </button>

                    {visibleLandmarks.map(lm => {
                      const on = selectedId === lm.id;
                      return (
                        <button
                          key={lm.id}
                          type="button"
                          onClick={() => {
                            setSelectedId(lm.id);
                            mapRef.current?.panTo([lm.lat, lm.lon]);
                          }}
                          className={`w-full text-left rounded-md px-2.5 py-1.5 text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                            on
                              ? 'bg-primary-50 text-primary-900 font-semibold border border-primary-200'
                              : 'hover:bg-gray-100 text-gray-700'
                          }`}
                        >
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary-700 text-white text-[10px] font-bold shrink-0">
                            {lm.step}
                          </span>
                          <span className="truncate">
                            {bisaya ? lm.cebName : lm.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-gray-600 border-t border-gray-200 pt-3">
                {bisaya
                  ? UPDATE_MAPS_COORDINATE_NOTES.ceb
                  : UPDATE_MAPS_COORDINATE_NOTES.en}{' '}
                <a
                  href={DUMANHOG_DETOUR.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline text-primary-700 font-medium"
                >
                  {DUMANHOG_DETOUR.sourceName}
                </a>
                .
              </p>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
