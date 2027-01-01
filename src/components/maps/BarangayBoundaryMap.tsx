import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  attachSiquijorBaseLayers,
  SIQUIJOR_ISLAND_BOUNDS,
} from '../../lib/leafletTiles';
import { useLanguage } from '../../hooks/useLanguage';

type BrgyFeature = {
  type: 'Feature';
  properties: {
    psgc: string;
    name: string;
    municipality: string;
    population2024: number;
    areaSqKm: number;
    densityPerSqKm: number | null;
    bbox: [number, number, number, number];
  };
  geometry: GeoJSON.Geometry;
};

type BrgyFC = {
  type: 'FeatureCollection';
  features: BrgyFeature[];
};

let cachedGeoPromise: Promise<BrgyFC> | null = null;
function loadBarangayGeo(): Promise<BrgyFC> {
  if (!cachedGeoPromise) {
    cachedGeoPromise = fetch('/data/siquijor-barangays.geojson')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .catch(err => {
        cachedGeoPromise = null;
        throw err;
      });
  }
  return cachedGeoPromise;
}

export default function BarangayBoundaryMap({
  selectedPsgc,
  onSelectPsgc,
}: {
  selectedPsgc: string;
  onSelectPsgc: (psgc: string, municipality: string) => void;
}) {
  const { copy } = useLanguage();
  const elRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.GeoJSON | null>(null);
  const [geo, setGeo] = useState<BrgyFC | null>(null);

  useEffect(() => {
    let active = true;
    loadBarangayGeo()
      .then(fc => {
        if (active) setGeo(fc);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const map = L.map(elRef.current, { scrollWheelZoom: false });
    attachSiquijorBaseLayers(map);
    map.fitBounds(SIQUIJOR_ISLAND_BOUNDS, { padding: [10, 10] });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !geo) return;
    if (layerRef.current) {
      map.removeLayer(layerRef.current);
      layerRef.current = null;
    }

    let selectedBounds: L.LatLngBounds | null = null;
    const layer = L.geoJSON(geo as unknown as GeoJSON.GeoJsonObject, {
      style: feature => {
        const p = (feature as unknown as BrgyFeature)?.properties;
        const isSelected = p?.psgc === selectedPsgc;
        return {
          color: isSelected ? '#0f766e' : '#64748b',
          weight: isSelected ? 2.8 : 0.9,
          fillColor: isSelected ? '#0d9488' : '#94a3b8',
          fillOpacity: isSelected ? 0.35 : 0.08,
        };
      },
      onEachFeature: (feature, lyr) => {
        const p = (feature as unknown as BrgyFeature)?.properties;
        if (!p) return;
        lyr.bindTooltip(
          `${p.name} (${p.municipality}) · ${p.population2024.toLocaleString('en-PH')} · ${p.areaSqKm.toFixed(2)} km²`,
          { sticky: true }
        );
        lyr.on('click', () => onSelectPsgc(p.psgc, p.municipality));
        if (p.psgc === selectedPsgc && 'getBounds' in lyr) {
          selectedBounds = (lyr as L.Polygon).getBounds();
        }
      },
    });
    layer.addTo(map);
    layerRef.current = layer;

    if (selectedBounds) {
      map.fitBounds(selectedBounds, { padding: [28, 28], maxZoom: 14 });
    }
  }, [geo, selectedPsgc, onSelectPsgc]);

  return (
    <div className="rounded-lg border border-gray-200 overflow-hidden bg-surface">
      <div
        ref={elRef}
        className="h-[240px] sm:h-[280px] w-full"
        aria-label={copy(
          'Interactive Siquijor barangay boundary map',
          'Mapa sa utlanan sa barangay sa Siquijor'
        )}
      />
      <p className="px-3 py-2 text-[11px] text-gray-600 border-t border-gray-200">
        {copy(
          'Click any neighboring barangay polygon to switch profiles. Boundaries: BetterGov.ph Dataset 23 (NAMRIA / PSA, MIT).',
          'I-klik ang silingang barangay sa mapa aron mabalhin. Utlanan: BetterGov.ph Dataset 23 (NAMRIA / PSA, MIT).'
        )}
      </p>
    </div>
  );
}
