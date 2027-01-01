import { useClock } from '../../hooks/useClock';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowRight,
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
import {
  attachSiquijorBaseLayers,
  SIQUIJOR_ISLAND_BOUNDS,
} from '../../lib/leafletTiles';
import {
  DUMANHOG_DETOUR,
  UPDATE_LOCATION_BY_ID,
  UPDATE_LOCATIONS,
  type UpdateLocation,
} from '../../lib/updateMaps';
import { ALL_UPDATES, formatIsoDate, periodLabel } from '../../lib/updates';

type UpdateLocationMapProps =
  | {
      mode: 'single';
      updateId: string;
      title?: string;
    }
  | {
      mode: 'feed';
      visibleUpdateIds: string[];
      totalUpdateCount: number;
      selectedUpdateId?: string | null;
      onSelectUpdate?: (updateId: string) => void;
      onJumpToUpdate?: (updateId: string) => void;
    };

const UPDATE_BY_ID = Object.fromEntries(ALL_UPDATES.map(u => [u.id, u]));

/**
 * Reusable interactive Leaflet map for geo-located BetterSiquijor updates:
 * - mode="single": embedded on specific advisory/guide pages (e.g. NFA Nonoc ₱20 Rice Program, Capilay Spring Park).
 * - mode="feed": overview map on /updates showing all matching geo-located advisories + Dumanhog detour overlay.
 */
export default function UpdateLocationMap(props: UpdateLocationMapProps) {
  const { bisaya, copy } = useLanguage();
  const now = useClock();
  const [showMap, setShowMap] = useState(true);
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    props.mode === 'single' ? props.updateId : null
  );
  const [userCoords, setUserCoords] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const lastFitKeyRef = useRef<string>('');

  const visibleLocations: UpdateLocation[] = useMemo(() => {
    if (props.mode === 'single') {
      const loc = UPDATE_LOCATION_BY_ID[props.updateId];
      return loc ? [loc] : [];
    }
    const idSet = new Set(props.visibleUpdateIds);
    return UPDATE_LOCATIONS.filter(loc => idSet.has(loc.updateId));
  }, [props]);

  const controlledSelectedId =
    props.mode === 'feed' && props.selectedUpdateId !== undefined
      ? props.selectedUpdateId
      : internalSelectedId;

  const selectedLoc =
    visibleLocations.find(l => l.updateId === controlledSelectedId) ??
    visibleLocations[0] ??
    null;

  const selectedUpdate = selectedLoc
    ? UPDATE_BY_ID[selectedLoc.updateId] || null
    : null;

  const onSelectUpdateProp =
    props.mode === 'feed' ? props.onSelectUpdate : undefined;
  const onSelectUpdateRef = useRef(onSelectUpdateProp);
  useEffect(() => {
    onSelectUpdateRef.current = onSelectUpdateProp;
  }, [onSelectUpdateProp]);

  const selectUpdate = (id: string) => {
    setInternalSelectedId(id);
    onSelectUpdateRef.current?.(id);
  };

  useEffect(() => {
    if (!showMap || !mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      scrollWheelZoom: false,
      zoomControl: true,
      minZoom: 10,
      maxZoom: 19,
    });

    attachSiquijorBaseLayers(map);
    map.fitBounds(SIQUIJOR_ISLAND_BOUNDS, { padding: [18, 18] });

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;
    lastFitKeyRef.current = '';

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [showMap]);

  // Smoothly pan when feed selection changes externally (e.g. clicking "Show on map" on a card)
  const feedSelectedId =
    props.mode === 'feed' ? props.selectedUpdateId : undefined;
  useEffect(() => {
    if (props.mode !== 'feed' || !feedSelectedId || !mapRef.current) {
      return;
    }
    const target = visibleLocations.find(l => l.updateId === feedSelectedId);
    if (!target) return;
    if (target.hasDetourOverlay) {
      const pts = DUMANHOG_DETOUR.routes.flatMap(r => r.segments.flat());
      pts.push([target.lat, target.lon]);
      mapRef.current.fitBounds(L.latLngBounds(pts), {
        padding: [28, 28],
        maxZoom: 14,
      });
    } else {
      mapRef.current.setView([target.lat, target.lon], 15, { animate: true });
    }
  }, [props.mode, feedSelectedId, visibleLocations]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    const handleSelect = (id: string) => {
      setInternalSelectedId(id);
      onSelectUpdateRef.current?.(id);
    };

    group.clearLayers();

    // Draw Dumanhog Bridge detour corridors whenever the bridge closure is visible on the feed map
    const hasDumanhog = visibleLocations.some(loc => loc.hasDetourOverlay);
    if (hasDumanhog) {
      for (const route of DUMANHOG_DETOUR.routes) {
        for (const seg of route.segments) {
          L.polyline(seg, {
            color: '#ffffff',
            weight: 5,
            opacity: 0.75,
            interactive: false,
          }).addTo(group);
          L.polyline(seg, {
            color: route.color,
            weight: 2.5,
            opacity: 0.85,
            dashArray: route.id === 'to-airport-san-juan' ? '6 5' : undefined,
          })
            .bindTooltip(
              `${copy('Dumanhog Detour', 'Detour sa Dumanhog')}: ${bisaya ? route.cebShort : route.enShort}`,
              { sticky: true }
            )
            .on('click', () => handleSelect(DUMANHOG_DETOUR.updateId))
            .addTo(group);
        }
      }
      L.polyline(DUMANHOG_DETOUR.closedBridge.closedSegment, {
        color: '#991b1b',
        weight: 4,
        dashArray: '5 5',
      }).addTo(group);
    }

    // In single mode, render nearby reference landmarks for orientation
    if (props.mode === 'single' && selectedLoc) {
      for (const ref of selectedLoc.nearbyReferences) {
        L.circleMarker([ref.lat, ref.lon], {
          radius: 6,
          color: '#ffffff',
          weight: 2,
          fillColor: '#475569',
          fillOpacity: 0.9,
        })
          .bindTooltip(`${bisaya ? ref.cebName : ref.name} · ${ref.subtitle}`, {
            direction: 'top',
            offset: [0, -6],
          })
          .addTo(group);
      }
    }

    // Optional user GPS pin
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

    // Update location pins
    for (const loc of visibleLocations) {
      const isSelected = selectedLoc?.updateId === loc.updateId;
      if (isSelected) {
        L.circleMarker([loc.lat, loc.lon], {
          radius: 15,
          color: loc.color,
          weight: 2,
          fillColor: loc.color,
          fillOpacity: 0.2,
          interactive: false,
        }).addTo(group);
      }

      const distKm = userCoords
        ? haversineKm(userCoords.lat, userCoords.lon, loc.lat, loc.lon)
        : null;
      const distText = distKm !== null ? ` · ~${formatDistanceKm(distKm)}` : '';

      const marker = L.circleMarker([loc.lat, loc.lon], {
        radius: isSelected ? 8.5 : 7,
        color: '#ffffff',
        weight: 2.5,
        fillColor: loc.color,
        fillOpacity: 0.96,
      });

      marker.bindTooltip(
        `${bisaya ? loc.cebName : loc.name} (${loc.municipality})${distText}`,
        { direction: 'top', offset: [0, -8] }
      );
      marker.on('click', () => handleSelect(loc.updateId));
      marker.addTo(group);
      if (isSelected) marker.bringToFront();
    }

    const fitKey =
      props.mode + ':' + visibleLocations.map(l => l.updateId).join('|');
    if (fitKey !== lastFitKeyRef.current) {
      lastFitKeyRef.current = fitKey;
      if (visibleLocations.length === 0) {
        map.fitBounds(SIQUIJOR_ISLAND_BOUNDS, { padding: [18, 18] });
      } else if (visibleLocations.length === 1) {
        const only = visibleLocations[0];
        if (only.nearbyReferences.length > 0 && props.mode === 'single') {
          const pts: [number, number][] = [
            [only.lat, only.lon],
            ...only.nearbyReferences.map(
              r => [r.lat, r.lon] as [number, number]
            ),
          ];
          map.fitBounds(L.latLngBounds(pts), {
            padding: [42, 42],
            maxZoom: 16,
          });
        } else if (only.hasDetourOverlay) {
          const pts = DUMANHOG_DETOUR.routes.flatMap(r => r.segments.flat());
          pts.push([only.lat, only.lon]);
          map.fitBounds(L.latLngBounds(pts), {
            padding: [26, 26],
            maxZoom: 14,
          });
        } else {
          map.setView([only.lat, only.lon], 16);
        }
      } else {
        const bounds = L.latLngBounds(
          visibleLocations.map(l => [l.lat, l.lon] as [number, number])
        );
        map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
      }
    }
  }, [
    bisaya,
    copy,
    props.mode,
    selectedLoc,
    showMap,
    userCoords,
    visibleLocations,
  ]);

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

        if (visibleLocations.length > 0) {
          const nearest = [...visibleLocations].sort(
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
          selectUpdate(nearest.updateId);
          setGeoMessage(
            copy(
              `Nearest mapped advisory: ${nearest.name} (~${formatDistanceKm(km)} straight-line distance).`,
              `Pinakaduol nga lokasyon: ${nearest.cebName} (~${formatDistanceKm(km)} ang gilay-on).`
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
            'Could not read your location. Allow location permission to measure distance.',
            'Wala makuha ang imong lokasyon. Tugoti ang location permission aron masukod ang gilay-on.'
          )
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  function handleZoomToSelected() {
    if (!mapRef.current || !selectedLoc) return;
    mapRef.current.setView([selectedLoc.lat, selectedLoc.lon], 16, {
      animate: true,
    });
  }

  function handleResetView() {
    if (!mapRef.current) return;
    if (visibleLocations.length > 1) {
      mapRef.current.fitBounds(
        L.latLngBounds(
          visibleLocations.map(l => [l.lat, l.lon] as [number, number])
        ),
        { padding: [32, 32], maxZoom: 14 }
      );
    } else if (visibleLocations.length === 1) {
      const only = visibleLocations[0];
      if (only.nearbyReferences.length > 0 && props.mode === 'single') {
        const pts: [number, number][] = [
          [only.lat, only.lon],
          ...only.nearbyReferences.map(r => [r.lat, r.lon] as [number, number]),
        ];
        mapRef.current.fitBounds(L.latLngBounds(pts), {
          padding: [42, 42],
          maxZoom: 16,
        });
      } else {
        mapRef.current.setView([only.lat, only.lon], 16);
      }
    } else {
      mapRef.current.fitBounds(SIQUIJOR_ISLAND_BOUNDS, { padding: [18, 18] });
    }
  }

  if (props.mode === 'single' && !selectedLoc) return null;

  const headingTitle =
    props.mode === 'single'
      ? props.title ||
        copy(
          `Location Map: ${selectedLoc!.name}`,
          `Mapa sa Lokasyon: ${selectedLoc!.cebName}`
        )
      : copy(
          'Interactive Map of Mapped Advisories & Detour Routes',
          'Interaktibong Mapa sa mga Pahibalo ug Ruta sa Detour'
        );

  const selectedDistanceKm =
    userCoords && selectedLoc
      ? haversineKm(
          userCoords.lat,
          userCoords.lon,
          selectedLoc.lat,
          selectedLoc.lon
        )
      : null;

  return (
    <section
      id={props.mode === 'feed' ? 'updates-map' : `map-${props.updateId}`}
      aria-label={headingTitle}
      className="scroll-mt-24 mb-8 rounded-xl border border-gray-300 bg-surface shadow-xs overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3 sm:px-5">
        <div>
          <h2 className="text-base font-bold text-gray-900">{headingTitle}</h2>
          <p className="text-xs text-gray-600 mt-0.5">
            {props.mode === 'single'
              ? copy(
                  `Brgy. ${selectedLoc!.barangay}, ${selectedLoc!.municipality}, Siquijor · Toggle Satellite view in the top-right corner`,
                  `Brgy. ${selectedLoc!.barangay}, ${selectedLoc!.municipality}, Siquijor · Mahimong ibalhin sa Satellite view sa ibabaw-tuo`
                )
              : copy(
                  `${visibleLocations.length} of ${props.totalUpdateCount} matching updates have mapped locations (island-wide power and bus/RoRo schedules apply across towns)`,
                  `${visibleLocations.length} sa ${props.totalUpdateCount} ka balita ang adunay mapa (ang brownout ug Ceres bus/RoRo alang sa tibuok isla)`
                )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {showMap && visibleLocations.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={locating}
                className="inline-flex items-center gap-1.5 rounded-md border border-primary-300 bg-primary-50 px-2.5 py-1.5 text-xs font-semibold text-primary-800 hover:bg-primary-100 disabled:opacity-60 cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                {locating
                  ? copy('Locating…', 'Gipangita…')
                  : copy('Distance from me', 'Gilay-on gikan kanako')}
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
          {props.mode === 'single' && (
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
          )}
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
        <div className="grid lg:grid-cols-[1.55fr_1fr]">
          <div className="border-b lg:border-b-0 lg:border-r border-gray-200 flex flex-col">
            <div
              className={`relative isolate z-0 w-full bg-blue-50 ${
                props.mode === 'single'
                  ? 'h-[300px] sm:h-[340px]'
                  : 'h-[340px] sm:h-[390px]'
              }`}
            >
              <div
                ref={mapContainerRef}
                className="w-full h-full"
                role="region"
                aria-label={headingTitle}
              />
            </div>
            <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 text-xs text-gray-600">
              {props.mode === 'single'
                ? copy(
                    'Slate dots show nearby reference landmarks · Switch to Satellite view in the top-right menu',
                    'Ang abohon nga marka nagpakita sa duol nga mga landmark · Ibalhin sa Satellite view sa ibabaw-tuo'
                  )
                : copy(
                    'Click any pin or detour route to inspect · Colored lines in Siquijor show the Dumanhog Bridge detours',
                    'Pindota ang bisan unsang marka o ruta sa detour · Ang koloreng linya sa Siquijor nagpakita sa detour sa Dumanhog Bridge'
                  )}
            </div>
          </div>

          <div className="p-4 sm:p-5 flex flex-col justify-between gap-4">
            {selectedLoc ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-semibold"
                    style={{ color: selectedLoc.color }}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: selectedLoc.color }}
                      aria-hidden="true"
                    />
                    Brgy. {selectedLoc.barangay}, {selectedLoc.municipality}
                  </span>
                  {selectedDistanceKm !== null && (
                    <span className="rounded-full bg-success-100 text-success-800 px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                      ~{formatDistanceKm(selectedDistanceKm)}{' '}
                      {copy('away', 'ang gilay-on')}
                    </span>
                  )}
                </div>

                <h3 className="text-base sm:text-lg font-bold text-gray-900 leading-snug">
                  {bisaya ? selectedLoc.cebName : selectedLoc.name}
                </h3>

                {selectedUpdate?.urgency === 'advisory' && (
                  <p className="text-xs font-semibold text-primary-700">
                    {periodLabel(selectedUpdate, now, bisaya)}
                  </p>
                )}
                {selectedUpdate && props.mode === 'feed' && (
                  <p className="text-xs text-gray-600">
                    {copy('Posted', 'Gipatik')}{' '}
                    {formatIsoDate(selectedUpdate.publishedAt, bisaya)} ·{' '}
                    {selectedUpdate.sourceName}
                  </p>
                )}

                <p className="text-sm text-gray-700 leading-relaxed">
                  {bisaya
                    ? selectedLoc.cebPinSummary
                    : selectedLoc.enPinSummary}
                </p>

                <p className="flex items-start gap-1.5 text-xs text-gray-600">
                  <MapPin
                    className="w-3.5 h-3.5 shrink-0 mt-0.5 text-primary-600"
                    aria-hidden="true"
                  />
                  <span className="font-mono">
                    {selectedLoc.lat.toFixed(5)}, {selectedLoc.lon.toFixed(5)}
                  </span>
                </p>

                <div className="flex flex-wrap gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={handleZoomToSelected}
                    className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-2.5 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-50 cursor-pointer"
                  >
                    <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy('Zoom in', 'I-zoom')}
                  </button>
                  <a
                    href={googleDirectionsUrl(selectedLoc.lat, selectedLoc.lon)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-primary-700"
                  >
                    <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy('Directions', 'Direksyon')}
                  </a>
                  <a
                    href={selectedLoc.osmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-primary-600 px-2.5 py-1.5 text-xs font-medium text-primary-700 hover:bg-primary-50"
                  >
                    OpenStreetMap
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>

                {props.mode === 'feed' && selectedUpdate && (
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {selectedLoc.hasDetourOverlay ? (
                      <Link
                        to="/services/tourism/airport-and-regional-transit#dumanhog-detour-map"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-md px-3 py-1.5 transition-colors"
                      >
                        <Route className="w-3.5 h-3.5" aria-hidden="true" />
                        {copy(
                          'Open full Dumanhog Detour Map',
                          'Ablihi ang kompletong Detour Map'
                        )}
                        <ArrowRight
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                      </Link>
                    ) : (
                      <Link
                        to={selectedUpdate.to}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline"
                      >
                        {bisaya ? selectedUpdate.ctaCeb : selectedUpdate.ctaEn}
                        <ArrowRight
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                      </Link>
                    )}
                    {props.onJumpToUpdate && (
                      <button
                        type="button"
                        onClick={() =>
                          props.onJumpToUpdate?.(selectedLoc.updateId)
                        }
                        className="text-xs font-medium text-gray-700 hover:text-primary-700 underline cursor-pointer"
                      >
                        {copy('Jump to card below', 'Adto sa balita sa ubos')}
                      </button>
                    )}
                  </div>
                )}

                {props.mode === 'single' &&
                  selectedLoc.nearbyReferences.length > 0 && (
                    <div className="pt-3 border-t border-gray-200">
                      <p className="text-xs font-semibold text-gray-800 mb-1.5">
                        {copy('Nearby landmarks:', 'Duol nga mga landmark:')}
                      </p>
                      <ul className="space-y-1 text-xs text-gray-700">
                        {selectedLoc.nearbyReferences.map(ref => (
                          <li key={ref.id} className="flex items-start gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full bg-slate-600 mt-1 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              <strong>{bisaya ? ref.cebName : ref.name}</strong>{' '}
                              — {ref.subtitle}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                {props.mode === 'feed' && visibleLocations.length > 1 && (
                  <div className="pt-3 border-t border-gray-200">
                    <p className="text-xs font-semibold text-gray-800 mb-1.5">
                      {copy(
                        'Mapped advisories & places:',
                        'Mga pahibalo nga naa sa mapa:'
                      )}
                    </p>
                    <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                      {visibleLocations.map(loc => {
                        const active = loc.updateId === selectedLoc.updateId;
                        return (
                          <button
                            key={loc.updateId}
                            type="button"
                            onClick={() => selectUpdate(loc.updateId)}
                            className={`w-full text-left rounded-md px-2 py-1 text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                              active
                                ? 'bg-primary-50 text-primary-900 font-semibold border border-primary-200'
                                : 'hover:bg-gray-100 text-gray-700'
                            }`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: loc.color }}
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              {bisaya ? loc.cebName : loc.name}
                            </span>
                            <span className="ml-auto text-[11px] text-gray-500 shrink-0">
                              {loc.municipality}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-700">
                {copy(
                  'None of the currently filtered updates have a single pin location — clear filters or view the list below.',
                  'Walay napiling balita nga adunay usa ka pin sa mapa — limpyohi ang filter o tan-awa ang lista sa ubos.'
                )}
              </p>
            )}

            <p className="text-[11px] leading-relaxed text-gray-600 border-t border-gray-200 pt-3">
              {selectedLoc
                ? bisaya
                  ? selectedLoc.cebCoordinateSource
                  : selectedLoc.coordinateSource
                : copy(
                    'Coordinates sourced from OpenStreetMap contributors and verified Google Plus Codes.',
                    'Mga koordinado gikan sa OpenStreetMap contributors ug gisusi nga Google Plus Codes.'
                  )}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
