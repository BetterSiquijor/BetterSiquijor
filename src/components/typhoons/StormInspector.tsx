import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  Link2,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Wind,
  X,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import {
  CATEGORY_STYLE,
  formatPhtTimestamp,
  formatProximityLabel,
  formatShortDate,
  formatStormName,
  windSourceLabel,
  type LandmarkStormMeta,
  type TrackPoint,
  type TyphoonCategory,
  type TyphoonStormRecord,
} from '../../lib/typhoonTracks';

type StormInspectorProps = {
  storm: TyphoonStormRecord | null;
  landmarkMeta: LandmarkStormMeta | null;
  trackPoints: TrackPoint[] | null;
  pointsLoading: boolean;
  playbackIdx: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onChangePlaybackIdx: (idx: number) => void;
  onJumpClosestApproach: () => void;
  onFitFullTrack: () => void;
  onZoomSiquijor: () => void;
  onClearSelection: () => void;
};

export default function StormInspector({
  storm,
  landmarkMeta,
  trackPoints,
  pointsLoading,
  playbackIdx,
  isPlaying,
  onTogglePlay,
  onChangePlaybackIdx,
  onJumpClosestApproach,
  onFitFullTrack,
  onZoomSiquijor,
  onClearSelection,
}: StormInspectorProps) {
  const { copy, bisaya } = useLanguage();
  const [copiedLink, setCopiedLink] = useState(false);

  const closestIdx = useMemo(() => {
    if (!trackPoints || trackPoints.length === 0) return 0;
    let bestI = 0;
    let bestDist = Infinity;
    for (let i = 0; i < trackPoints.length; i++) {
      if (trackPoints[i].distKm < bestDist) {
        bestDist = trackPoints[i].distKm;
        bestI = i;
      }
    }
    return bestI;
  }, [trackPoints]);

  if (!storm) {
    return (
      <div className="rounded-xl border border-gray-200 bg-surface p-5 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary-700 flex items-center gap-1.5">
            <Compass className="w-4 h-4" aria-hidden="true" />
            {copy('Storm Track Inspector', 'Tigsusi sa Agi sa Bagyo')}
          </p>
          <h3 className="text-lg font-bold text-gray-900">
            {copy(
              'Click any cyclone track on the map or directory',
              'Pindota ang bisan unsang agi sa bagyo sa mapa o talaan'
            )}
          </h3>
          <p className="text-sm text-gray-700 leading-relaxed">
            {copy(
              'Inspect 6-hourly NOAA IBTrACS fixes, sustained wind and pressure profiles, Philippine Standard Time (PHT) closest approach to Siquijor Island, provinces crossed, and step-by-step track playback.',
              'Tan-awa ang matag 6-oras nga posisyon sa NOAA IBTrACS, kusog sa hangin ug pressure, oras sa pinakaduol nga pag-agi sa Siquijor (PHT), mga probinsyang gitabok, ug animation sa dagan sa bagyo.'
            )}
          </p>
        </div>

        <div className="rounded-lg border border-primary-100 bg-primary-50/70 p-3.5 text-xs text-gray-700 space-y-1.5">
          <p className="font-semibold text-gray-900">
            {copy('Suggested storms to inspect:', 'Girekomendang tan-awon:')}
          </p>
          <ul className="list-disc pl-4 space-y-1">
            <li>
              <strong>2021 Rai (Odette)</strong> —{' '}
              {copy(
                'Cat 4 near Siquijor (120 kt / 222 kph), 88 km N',
                'Cat 4 duol sa Siquijor (120 kt / 222 kph), 88 km A'
              )}
            </li>
            <li>
              <strong>2012 Bopha (Pablo)</strong> —{' '}
              {copy(
                'Cat 3 just 20.5 km south (strongest within 50 km)',
                'Cat 3 nga 20.5 km lang sa habagatan (pinakakusog sulod sa 50 km)'
              )}
            </li>
            <li>
              <strong>2018 Sanba (Basyang)</strong> —{' '}
              {copy(
                'Most recent direct crossing of Siquijor Island (0 km)',
                'Pinakabag-ong direktang pagtabok sa Siquijor (0 km)'
              )}
            </li>
            <li>
              <strong>2026 Penha (Basyang)</strong> —{' '}
              {copy(
                'Latest close passage (Feb 2026, 48 km N, provisional)',
                'Pinakabag-ong duol nga pag-agi (Peb 2026, 48 km A, provisional)'
              )}
            </li>
          </ul>
        </div>
      </div>
    );
  }

  const safeIdx =
    trackPoints && trackPoints.length > 0
      ? Math.min(Math.max(0, playbackIdx), trackPoints.length - 1)
      : 0;
  const activePt = trackPoints ? trackPoints[safeIdx] : null;
  const localStyle =
    CATEGORY_STYLE[storm.localPeak.cat as TyphoonCategory] ||
    CATEGORY_STYLE.Unrated;
  const lifeStyle =
    CATEGORY_STYLE[storm.lifetimePeak.cat as TyphoonCategory] ||
    CATEGORY_STYLE.Unrated;
  const activePtStyle = activePt
    ? CATEGORY_STYLE[activePt.cat]
    : CATEGORY_STYLE.Unrated;

  const isProvisional = storm.trackType.toUpperCase().includes('PROVISIONAL');

  // Build SVG wind-speed sparkline
  const sparkWidth = 320;
  const sparkHeight = 76;
  const padX = 8;
  const padY = 8;
  const innerW = sparkWidth - padX * 2;
  const innerH = sparkHeight - padY * 2;

  const maxWind = trackPoints
    ? Math.max(65, ...trackPoints.map(p => (p.windKt !== null ? p.windKt : 0)))
    : 100;

  const sparkPolyline =
    trackPoints && trackPoints.length > 1
      ? trackPoints
          .map((p, i) => {
            const x = padX + (i / (trackPoints.length - 1)) * innerW;
            const w = p.windKt ?? 0;
            const y = padY + innerH - (w / maxWind) * innerH;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ')
      : '';

  const closestX =
    trackPoints && trackPoints.length > 1
      ? padX + (closestIdx / (trackPoints.length - 1)) * innerW
      : padX;
  const activeX =
    trackPoints && trackPoints.length > 1
      ? padX + (safeIdx / (trackPoints.length - 1)) * innerW
      : padX;
  const activeY =
    activePt && trackPoints && trackPoints.length > 1
      ? padY + innerH - ((activePt.windKt ?? 0) / maxWind) * innerH
      : padY + innerH;

  function handleCopyShareLink() {
    if (typeof window === 'undefined' || !storm) return;
    const url = new URL(window.location.href);
    url.searchParams.set('storm', storm.sid);
    navigator.clipboard
      ?.writeText(url.toString())
      .then(() => {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2000);
      })
      .catch(() => {
        // Ignore clipboard unavailability.
      });
  }

  return (
    <div className="rounded-xl border border-primary-300 bg-surface p-5 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            {storm.crossedSiquijor && (
              <span className="inline-flex items-center rounded-full bg-purple-100 border border-purple-300 px-2 py-0.5 text-[11px] font-bold text-purple-900">
                {copy('Direct Siquijor Hit', 'Direktang Miigo sa Siquijor')}
              </span>
            )}
            {isProvisional && (
              <span className="inline-flex items-center rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[11px] font-semibold text-amber-950">
                {storm.trackType}
              </span>
            )}
            <span className="text-[11px] font-mono text-gray-600">
              {storm.sid}
            </span>
          </div>
          <h3 className="text-xl font-bold text-gray-900 leading-tight">
            {formatStormName(storm)}
          </h3>
          <p className="text-xs text-gray-700 mt-0.5">
            {formatShortDate(storm.startUtc, bisaya)} –{' '}
            {formatShortDate(storm.endUtc, bisaya)} · {storm.pointCount}{' '}
            {copy('best-track fixes', 'ka punto sa track')}
          </p>
        </div>
        <button
          type="button"
          onClick={onClearSelection}
          aria-label={copy('Close storm details', 'Isira ang detalye')}
          className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100 hover:text-gray-900 shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Landmark Note */}
      {landmarkMeta && (
        <p className="rounded-lg border border-primary-200 bg-primary-50/70 px-3 py-2 text-xs text-gray-800 leading-relaxed">
          {copy(landmarkMeta.noteEn, landmarkMeta.noteCeb)}
        </p>
      )}

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-2.5">
          <p className="text-[11px] text-gray-600">
            {copy('Closest to Siquijor', 'Pinakaduol sa Siquijor')}
          </p>
          <p className="font-bold text-sm text-gray-900 mt-0.5">
            {formatProximityLabel(storm, bisaya)}
          </p>
          <p className="text-[11px] text-gray-600 font-mono mt-0.5">
            {formatPhtTimestamp(storm.approach.timeUtc)}
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 bg-gray-50 p-2.5">
          <p className="text-[11px] text-gray-600">
            {copy('Near Siquijor Peak (≤150 km)', 'Kinakusgan Duol (≤150 km)')}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${localStyle.badgeClass}`}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: localStyle.color }}
              />
              {storm.localPeak.cat}
            </span>
          </div>
          <p className="text-[11px] text-gray-700 font-mono mt-0.5">
            {storm.localPeak.maxWindKt !== null
              ? `${storm.localPeak.maxWindKt} kt (${storm.localPeak.maxWindKph} kph)`
              : copy('No wind record', 'Walay sukod')}
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 bg-gray-50 p-2.5">
          <p className="text-[11px] text-gray-600">
            {copy('Lifetime Peak (WP)', 'Kinakusgan (Tibuok)')}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${lifeStyle.badgeClass}`}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: lifeStyle.color }}
              />
              {storm.lifetimePeak.cat}
            </span>
          </div>
          <p className="text-[11px] text-gray-700 font-mono mt-0.5">
            {storm.lifetimePeak.maxWindKt !== null
              ? `${storm.lifetimePeak.maxWindKt} kt (${storm.lifetimePeak.maxWindKph} kph)`
              : copy('Pre-1945 archive', 'Arkibo pre-1945')}
            {storm.lifetimePeak.minPresHpa !== null
              ? ` · ${storm.lifetimePeak.minPresHpa} hPa`
              : ''}
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 bg-gray-50 p-2.5">
          <p className="text-[11px] text-gray-600">
            {copy('Visayas Provinces Crossed', 'Mga Probinsya nga Gitabok')}
          </p>
          <p className="text-xs font-medium text-gray-900 mt-1 leading-snug">
            {storm.provinces.length > 0
              ? storm.provinces.join(', ')
              : copy(
                  'Offshore / Bohol Sea only',
                  'Sa dagat lang (walay landfall)'
                )}
          </p>
        </div>
      </div>

      {/* Interactive 6-Hourly Track Playback */}
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
            <Wind className="w-3.5 h-3.5 text-primary-600" aria-hidden="true" />
            {copy('Track timeline & playback', 'Timeline ug animation sa agi')}
          </p>
          {trackPoints && (
            <button
              type="button"
              onClick={onJumpClosestApproach}
              className="text-[11px] font-semibold text-primary-700 hover:underline inline-flex items-center gap-1"
            >
              <Crosshair className="w-3 h-3" aria-hidden="true" />
              {copy('Closest point', 'Pinakaduol')}
            </button>
          )}
        </div>

        {pointsLoading || !trackPoints ? (
          <p className="text-xs text-gray-600">
            {copy(
              'Loading 6-hourly track fixes…',
              'Gikarga ang mga 6-oras nga punto sa track…'
            )}
          </p>
        ) : (
          <>
            {/* Live Fix Telemetry */}
            {activePt && (
              <div className="rounded-md border border-gray-200 bg-surface px-3 py-2 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-gray-900">
                    {formatPhtTimestamp(activePt.timeUtc)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${activePtStyle.badgeClass}`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: activePtStyle.color }}
                    />
                    {activePt.cat}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-gray-700 font-mono">
                  <span>
                    {activePt.windKt !== null
                      ? `${activePt.windKt} kt (${activePt.windKph} kph)`
                      : copy('Unrated wind', 'Walay sukod')}
                  </span>
                  {activePt.presHpa !== null && (
                    <span>{activePt.presHpa} hPa</span>
                  )}
                  <span>
                    {activePt.distKm} km {copy('to Siquijor', 'sa Siquijor')}
                  </span>
                  <span>
                    {activePt.lat.toFixed(2)}°N, {activePt.lon.toFixed(2)}°E
                  </span>
                </div>
              </div>
            )}

            {/* Wind Speed Sparkline */}
            {trackPoints.length > 1 && (
              <div className="w-full overflow-hidden">
                <svg
                  viewBox={`0 0 ${sparkWidth} ${sparkHeight}`}
                  className="w-full h-18 rounded border border-gray-200 bg-surface"
                  role="img"
                  aria-label={copy(
                    `Wind speed profile for ${formatStormName(storm)}`,
                    `Profile sa kusog sa hangin sa ${formatStormName(storm)}`
                  )}
                >
                  {/* 64 kt Typhoon threshold line */}
                  <line
                    x1={padX}
                    x2={sparkWidth - padX}
                    y1={padY + innerH - (64 / maxWind) * innerH}
                    y2={padY + innerH - (64 / maxWind) * innerH}
                    stroke="#f59e0b"
                    strokeDasharray="3 3"
                    strokeWidth="0.9"
                    opacity="0.7"
                  />
                  {/* Closest approach vertical reference line */}
                  <line
                    x1={closestX}
                    x2={closestX}
                    y1={padY}
                    y2={sparkHeight - padY}
                    stroke="#e879f9"
                    strokeDasharray="2 2"
                    strokeWidth="1.2"
                  />
                  {sparkPolyline && (
                    <polyline
                      fill="none"
                      stroke="#0066eb"
                      strokeWidth="2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={sparkPolyline}
                    />
                  )}
                  {/* Active fix indicator */}
                  <line
                    x1={activeX}
                    x2={activeX}
                    y1={padY}
                    y2={sparkHeight - padY}
                    stroke={activePtStyle.color}
                    strokeWidth="1.5"
                    opacity="0.85"
                  />
                  <circle
                    cx={activeX}
                    cy={activeY}
                    r="4"
                    fill={activePtStyle.color}
                    stroke="#06111e"
                    strokeWidth="1.2"
                  />
                </svg>
                <div className="flex justify-between text-[10px] text-gray-600 mt-0.5">
                  <span>
                    {copy('Amber line = 64 kt Typhoon', 'Amber = 64 kt Bagyo')}
                  </span>
                  <span>
                    {copy(
                      'Purple dash = Closest to Siquijor',
                      'Ube = Pinakaduol sa Siquijor'
                    )}
                  </span>
                </div>
              </div>
            )}

            {/* Playback Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePlay}
                className="inline-flex items-center gap-1 rounded-md bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy('Pause', 'Hunong')}
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy('Play', 'I-play')}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onChangePlaybackIdx(Math.max(0, safeIdx - 1))}
                disabled={safeIdx <= 0}
                aria-label={copy('Previous fix', 'Miaging punto')}
                className="rounded-md border border-gray-300 bg-surface p-1.5 text-gray-800 hover:bg-gray-100 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangePlaybackIdx(
                    Math.min(trackPoints.length - 1, safeIdx + 1)
                  )
                }
                disabled={safeIdx >= trackPoints.length - 1}
                aria-label={copy('Next fix', 'Sunod nga punto')}
                className="rounded-md border border-gray-300 bg-surface p-1.5 text-gray-800 hover:bg-gray-100 disabled:opacity-40"
              >
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <input
                type="range"
                min={0}
                max={Math.max(0, trackPoints.length - 1)}
                value={safeIdx}
                onChange={e => onChangePlaybackIdx(Number(e.target.value))}
                aria-label={copy(
                  'Scrub storm track timeline',
                  'I-slide ang oras sa bagyo'
                )}
                className="flex-1 min-w-0 accent-primary-600"
              />
              <span className="text-[11px] font-mono text-gray-600 shrink-0">
                {safeIdx + 1}/{trackPoints.length}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Wind Source Provenance & Map Actions */}
      <p className="text-[11px] text-gray-600">
        {copy('Wind data source: ', 'Tinubdan sa hangin: ')}
        {windSourceLabel(storm.lifetimePeak.windSource, bisaya)}
      </p>

      <div className="flex flex-wrap gap-2 pt-1 border-t border-gray-200">
        <button
          type="button"
          onClick={onFitFullTrack}
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-2.5 py-1.5 text-xs font-semibold text-gray-800 hover:bg-gray-100"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          {copy('Fit full track', 'Tibuok track')}
        </button>
        <button
          type="button"
          onClick={onZoomSiquijor}
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-2.5 py-1.5 text-xs font-semibold text-gray-800 hover:bg-gray-100"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          {copy('Center Siquijor', 'Sentro Siquijor')}
        </button>
        <button
          type="button"
          onClick={handleCopyShareLink}
          className="inline-flex items-center gap-1.5 rounded-md border border-primary-300 bg-primary-50 px-2.5 py-1.5 text-xs font-semibold text-primary-800 hover:bg-primary-100"
        >
          {copiedLink ? (
            <>
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              {copy('Link copied', 'Nakopya ang link')}
            </>
          ) : (
            <>
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              {copy('Copy link', 'Kopyaha ang link')}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
