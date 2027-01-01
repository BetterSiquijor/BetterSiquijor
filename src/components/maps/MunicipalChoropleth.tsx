import boundariesSummary from '../../../data/derived/boundaries-summary.json';
import { useLanguage } from '../../hooks/useLanguage';

type Geometry = {
  type: string;
  coordinates: unknown;
};

// Simple equirectangular projection calibrated for Siquijor (~9.2°N)
const MIN_LON = 123.44;
const MAX_LON = 123.72;
const MIN_LAT = 9.08;
const MAX_LAT = 9.31;
const WIDTH = 440;
const HEIGHT = 340;
const PAD = 16;

function project(lon: number, lat: number): [number, number] {
  const x = PAD + ((lon - MIN_LON) / (MAX_LON - MIN_LON)) * (WIDTH - 2 * PAD);
  const y =
    HEIGHT - PAD - ((lat - MIN_LAT) / (MAX_LAT - MIN_LAT)) * (HEIGHT - 2 * PAD);
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

function ringToPath(ring: number[][]): string {
  return (
    ring
      .map(([lon, lat], i) => {
        const [x, y] = project(lon, lat);
        return `${i === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ') + ' Z'
  );
}

function geometryToSvgPath(geom: Geometry): string {
  if (geom.type === 'Polygon') {
    const coords = geom.coordinates as number[][][];
    return coords.map(ringToPath).join(' ');
  }
  if (geom.type === 'MultiPolygon') {
    const polys = geom.coordinates as number[][][][];
    return polys.flatMap(poly => poly.map(ringToPath)).join(' ');
  }
  return '';
}

const SCALE_COLORS = [
  '#e0f2fe',
  '#bae6fd',
  '#7dd3fc',
  '#38bdf8',
  '#0284c7',
  '#0369a1',
];

export default function MunicipalChoropleth({
  metricLabel,
  valuesBySlug,
  formatValue,
  selectedSlugs,
  onToggleSlug,
}: {
  metricLabel: string;
  valuesBySlug: Record<string, number>;
  formatValue: (val: number) => string;
  selectedSlugs: string[];
  onToggleSlug: (slug: string) => void;
}) {
  const { copy } = useLanguage();
  const vals = Object.values(valuesBySlug);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);

  function fillColor(val: number): string {
    if (maxVal <= minVal) return SCALE_COLORS[3];
    const ratio = (val - minVal) / (maxVal - minVal);
    const idx = Math.min(
      SCALE_COLORS.length - 1,
      Math.floor(ratio * SCALE_COLORS.length)
    );
    return SCALE_COLORS[idx];
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-surface p-4 mb-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h2 className="text-base font-bold text-gray-900">
          {copy('Municipal Map by', 'Mapa sa Lungsod sumala sa')}:{' '}
          <span className="text-primary-700">{metricLabel}</span>
        </h2>
        <span className="text-xs text-gray-600">
          {copy(
            'Click a municipality to filter · Dataset 23 boundaries',
            'I-klik ang lungsod aron pilion · Utlanan gikan sa Dataset 23'
          )}
        </span>
      </div>
      <div className="grid md:grid-cols-[1.2fr_1fr] gap-4 items-center">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full max-w-[440px] mx-auto h-auto"
          role="img"
          aria-label={copy(
            `Choropleth map of Siquijor municipalities colored by ${metricLabel}`,
            `Mapa sa mga lungsod sa Siquijor sumala sa ${metricLabel}`
          )}
        >
          {boundariesSummary.municipalities.map(m => {
            const val = valuesBySlug[m.slug] ?? 0;
            const isSelected = selectedSlugs.includes(m.slug);
            const [cx, cy] = project(m.centroidLon, m.centroidLat);
            return (
              <g
                key={m.slug}
                onClick={() => onToggleSlug(m.slug)}
                className="cursor-pointer"
              >
                <path
                  d={geometryToSvgPath(m.geometry)}
                  fill={fillColor(val)}
                  stroke={isSelected ? '#0f172a' : '#0f766e'}
                  strokeWidth={isSelected ? 2.6 : 1.1}
                  opacity={
                    selectedSlugs.length === 0 || isSelected ? 0.95 : 0.45
                  }
                >
                  <title>
                    {`${m.name}: ${formatValue(val)} (${m.areaSqKm} km²)`}
                  </title>
                </path>
                <text
                  x={cx}
                  y={cy - 2}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="#0f172a"
                  style={{
                    paintOrder: 'stroke',
                    stroke: '#ffffff',
                    strokeWidth: 3,
                  }}
                >
                  {m.name === 'Enrique Villanueva' ? 'E. Villanueva' : m.name}
                </text>
                <text
                  x={cx}
                  y={cy + 10}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="600"
                  fill="#0f172a"
                  style={{
                    paintOrder: 'stroke',
                    stroke: '#ffffff',
                    strokeWidth: 2.5,
                  }}
                >
                  {formatValue(val)}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="space-y-2 text-xs">
          <p className="font-semibold text-gray-800">
            {copy(
              'Land Area & Density (Dataset 23 + 2024 Census)',
              'Gidak-on sa Yuta ug Densidad'
            )}
          </p>
          <ul className="divide-y divide-gray-200 border border-gray-200 rounded-md">
            {boundariesSummary.municipalities.map(m => (
              <li
                key={m.slug}
                className="flex items-center justify-between gap-2 px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() => onToggleSlug(m.slug)}
                  className="font-medium text-primary-700 hover:underline text-left"
                >
                  {m.name}
                </button>
                <span className="font-mono text-gray-700 tabular-nums">
                  {m.areaSqKm.toFixed(1)} km² · {m.densityPerSqKm}/km²
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
