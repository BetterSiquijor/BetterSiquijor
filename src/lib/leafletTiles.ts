import L from 'leaflet';
import { createSiquijorOfflineVectorLayer } from './osmPmTiles';

export const SIQUIJOR_ISLAND_BOUNDS: L.LatLngBoundsExpression = [
  [9.09, 123.45],
  [9.305, 123.73],
];

/**
 * Attaches the standard BetterSiquijor base tile layers (OpenStreetMap France,
 * Esri World Street Map, Esri World Imagery Satellite, and Offline Siquijor
 * Vector Tiles from BetterGov Dataset 42) and layer switcher to a Leaflet map.
 */
export function attachSiquijorBaseLayers(map: L.Map): void {
  const osmLayer = L.tileLayer(
    'https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png',
    {
      subdomains: 'abc',
      maxZoom: 20,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors · Tiles by <a href="https://www.openstreetmap.fr/" target="_blank" rel="noopener noreferrer">OSM France</a>',
    }
  );

  const esriStreetLayer = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    {
      maxZoom: 19,
      attribution: 'Tiles &copy; Esri &mdash; World Street Map',
    }
  );

  const satelliteLayer = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    {
      maxZoom: 19,
      attribution:
        'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
    }
  );

  const offlineVectorLayer = createSiquijorOfflineVectorLayer();

  osmLayer.addTo(map);
  L.control
    .layers(
      {
        OpenStreetMap: osmLayer,
        'Offline Vector (Siquijor)': offlineVectorLayer,
        'Street & relief (Esri)': esriStreetLayer,
        Satellite: satelliteLayer,
      },
      undefined,
      { position: 'topright' }
    )
    .addTo(map);
}
