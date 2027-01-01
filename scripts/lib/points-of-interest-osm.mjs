import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const POI_GEOJSON_FILE = 'data/osm/siquijor_points_of_interest.geojson';
const LOCAL_POI_FILE = 'data/records/points-of-interest-local.json';

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = path =>
  createHash('sha256').update(readFileSync(path)).digest('hex');
const csvCell = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';

function cleanMunicipality(value) {
  return String(value || '')
    .replace(/\s*\(Capital\)\s*$/i, '')
    .trim();
}

function cleanString(value) {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed || null;
}

function formatAddress(props) {
  const full = cleanString(props.addr_full);
  if (full) return full;
  const parts = [
    cleanString(props.addr_housenumber),
    cleanString(props.addr_street),
    cleanString(props.addr_city),
  ].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

function ringPoints(ring) {
  if (ring.length > 1) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] === last[0] && first[1] === last[1]) return ring.slice(0, -1);
  }
  return ring;
}

/**
 * Computes a representative { lat, lon } coordinate for Point, LineString,
 * Polygon, MultiLineString, or MultiPolygon geometries.
 */
function geometryCenter(geometry) {
  if (geometry.type === 'Point') {
    const [lon, lat] = geometry.coordinates;
    return { lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6)) };
  }
  if (geometry.type === 'LineString' || geometry.type === 'MultiLineString') {
    const pts =
      geometry.type === 'LineString'
        ? geometry.coordinates
        : geometry.coordinates.flat();
    if (!pts.length) return { lat: 9.2, lon: 123.55 };
    const mid = pts[Math.floor(pts.length / 2)];
    return { lat: Number(mid[1].toFixed(6)), lon: Number(mid[0].toFixed(6)) };
  }
  let pts = [];
  if (geometry.type === 'Polygon') {
    pts = ringPoints(geometry.coordinates[0] || []);
  } else if (geometry.type === 'MultiPolygon') {
    pts = geometry.coordinates.flatMap(poly => ringPoints(poly[0] || []));
  }
  if (!pts.length) return { lat: 9.2, lon: 123.55 };
  const lon = pts.reduce((sum, p) => sum + p[0], 0) / pts.length;
  const lat = pts.reduce((sum, p) => sum + p[1], 0) / pts.length;
  return { lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6)) };
}

/**
 * Returns every dataset-31 OSM tag family present on a feature.
 */
export function featureTagGroups(props) {
  const groups = [];
  if (props.amenity) groups.push('amenity');
  if (props.tourism) groups.push('tourism');
  if (props.shop) groups.push('shop');
  if (props.man_made) groups.push('man_made');
  return groups;
}

/**
 * Deterministic mutually exclusive primary category so municipality and overall
 * summary tables reconcile cleanly to 100% of features while preserving full
 * multi-tag provenance on every record.
 */
export function primaryPoiCategory(props) {
  if (props.tourism && props.tourism !== 'yes') return 'tourism';
  if (props.shop) return 'shop';
  if (props.amenity) return 'amenity';
  if (props.man_made) return 'man_made';
  if (props.tourism) return 'tourism';
  return 'amenity';
}

const PRESET_MATCHERS = {
  'atm-bank': p =>
    ['atm', 'bank', 'bureau_de_change', 'payment_centre'].includes(p.amenity),
  'pharmacy-health': p =>
    [
      'pharmacy',
      'health_post',
      'clinic',
      'hospital',
      'doctors',
      'dentist',
    ].includes(p.amenity),
  'food-drink': p =>
    [
      'restaurant',
      'fast_food',
      'cafe',
      'bar',
      'food_court',
      'ice_cream',
    ].includes(p.amenity),
  'fuel-transit': p =>
    [
      'fuel',
      'ferry_terminal',
      'parking',
      'motorcycle_parking',
      'bicycle_rental',
    ].includes(p.amenity) || p.shop === 'fuel',
  stays: p =>
    [
      'hotel',
      'guest_house',
      'hostel',
      'apartment',
      'chalet',
      'camp_site',
    ].includes(p.tourism),
  attractions: p =>
    [
      'attraction',
      'viewpoint',
      'picnic_site',
      'artwork',
      'museum',
      'zoo',
      'information',
      'yes',
    ].includes(p.tourism) || p.amenity === 'dive_centre',
  'shops-markets': p => Boolean(p.shop) || p.amenity === 'marketplace',
  'civic-worship': p =>
    [
      'townhall',
      'reception_desk',
      'school',
      'kindergarten',
      'childcare',
      'college',
      'training',
      'library',
      'place_of_worship',
      'monastery',
      'police',
      'fire_station',
      'post_office',
      'community_centre',
      'social_centre',
      'social_facility',
      'prison',
    ].includes(p.amenity),
  'radio-media': p =>
    ['radio_station', 'studio', 'television', 'broadcast_station'].includes(
      p.amenity
    ),
  'landmarks-structures': p => Boolean(p.man_made),
};

export function matchingPresets(props) {
  return Object.entries(PRESET_MATCHERS)
    .filter(([, fn]) => fn(props))
    .map(([id]) => id);
}

/**
 * Builds summary statistics, subtype catalogues, named POI directory records,
 * and CSV rows from the canonical Siquijor OpenStreetMap POI GeoJSON extract
 * combined with the separate local Points of Interest overlay.
 */
export function buildPointsOfInterestOsm() {
  const geojson = readJson(POI_GEOJSON_FILE);
  const localOverlay = existsSync(LOCAL_POI_FILE)
    ? readJson(LOCAL_POI_FILE)
    : { metadata: { reviewedAt: null }, places: [] };
  const localPlaces = Array.isArray(localOverlay.places)
    ? localOverlay.places
    : [];

  const tagCounts = { amenity: 0, tourism: 0, shop: 0, man_made: 0 };
  const primaryCategoryCounts = {
    amenity: 0,
    tourism: 0,
    shop: 0,
    man_made: 0,
  };
  const geometryCounts = {};
  const byMunicipality = new Map();
  const subtypeMap = new Map();
  const presetCounts = Object.fromEntries(
    Object.keys(PRESET_MATCHERS).map(k => [k, { total: 0, named: 0 }])
  );
  const namedFeatures = [];
  const csvRows = [];
  const distinctBarangaySet = new Set();

  let osmNamedCount = 0;
  let osmUnnamedCount = 0;
  let localNamedCount = 0;
  let localUnnamedCount = 0;

  const ensureMunicipality = municipality => {
    const existing = byMunicipality.get(municipality);
    if (existing) return existing;
    const created = {
      municipality,
      total: 0,
      osm: 0,
      local: 0,
      named: 0,
      unnamed: 0,
      amenity: 0,
      tourism: 0,
      shop: 0,
      man_made: 0,
      barangays: new Set(),
    };
    byMunicipality.set(municipality, created);
    return created;
  };

  const osmIdSet = new Set();

  for (const feature of geojson.features) {
    const props = feature.properties || {};
    const municipality = cleanMunicipality(props.adm3_name);
    const barangay = cleanString(props.adm4_name);
    const tags = featureTagGroups(props);
    const primaryCategory = primaryPoiCategory(props);
    const presets = matchingPresets(props);
    const { lat, lon } = geometryCenter(feature.geometry);
    const geomType = feature.geometry.type;
    const address = formatAddress(props);

    geometryCounts[geomType] = (geometryCounts[geomType] || 0) + 1;
    primaryCategoryCounts[primaryCategory] =
      (primaryCategoryCounts[primaryCategory] || 0) + 1;

    for (const tagKey of tags) {
      tagCounts[tagKey] = (tagCounts[tagKey] || 0) + 1;
      const val = props[tagKey];
      const subKey = `${tagKey}:${val}`;
      const existing = subtypeMap.get(subKey) || {
        key: subKey,
        tagKey,
        value: val,
        count: 0,
        namedCount: 0,
      };
      existing.count += 1;
      if (props.name) existing.namedCount += 1;
      subtypeMap.set(subKey, existing);
    }

    for (const presetId of presets) {
      presetCounts[presetId].total += 1;
      if (props.name) presetCounts[presetId].named += 1;
    }

    const mStat = ensureMunicipality(municipality);
    mStat.total += 1;
    mStat.osm += 1;
    if (props.name) {
      mStat.named += 1;
      osmNamedCount += 1;
    } else {
      mStat.unnamed += 1;
      osmUnnamedCount += 1;
    }
    mStat[primaryCategory] += 1;
    if (barangay) {
      mStat.barangays.add(barangay);
      distinctBarangaySet.add(`${municipality}::${barangay}`);
    }

    const osmId = props.id;
    osmIdSet.add(osmId);
    const osmUrl = `https://www.openstreetmap.org/${osmId}`;
    const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;

    if (props.name) {
      const entry = {
        id: osmId.replace('/', '-'),
        origin: 'osm',
        osmId,
        name: props.name,
        primaryCategory,
        tags,
        geometryType: geomType,
        municipality,
        barangay,
        lat,
        lon,
        osmUrl,
        googleMapsUrl,
      };
      if (props.name_en && props.name_en !== props.name) {
        entry.nameEn = props.name_en;
      }
      if (props.name_fil && props.name_fil !== props.name) {
        entry.nameFil = props.name_fil;
      }
      if (props.amenity) entry.amenity = props.amenity;
      if (props.tourism) entry.tourism = props.tourism;
      if (props.shop) entry.shop = props.shop;
      if (props.man_made) entry.manMade = props.man_made;
      if (props.opening_hours) entry.openingHours = props.opening_hours;
      if (address) entry.address = address;
      if (props.rooms) entry.rooms = String(props.rooms);
      if (props.beds) entry.beds = String(props.beds);
      namedFeatures.push(entry);
    }

    csvRows.push({
      osm_id: osmId,
      name: props.name || '',
      name_en: props.name_en || '',
      name_fil: props.name_fil || '',
      primary_category: primaryCategory,
      amenity: props.amenity || '',
      tourism: props.tourism || '',
      shop: props.shop || '',
      man_made: props.man_made || '',
      opening_hours: props.opening_hours || '',
      address: address || '',
      geometry_type: geomType,
      municipality,
      barangay: barangay || '',
      latitude: lat,
      longitude: lon,
      source: props.source || '',
      osm_url: osmUrl,
    });
  }

  let activeLocalCount = 0;
  for (const place of localPlaces) {
    if (place.osmId && osmIdSet.has(place.osmId)) continue;
    activeLocalCount += 1;

    const tagProps = {
      amenity: cleanString(place.tags?.amenity),
      tourism: cleanString(place.tags?.tourism),
      shop: cleanString(place.tags?.shop),
      man_made: cleanString(place.tags?.man_made),
    };
    const municipality = cleanMunicipality(place.municipality);
    const barangay = cleanString(place.barangay);
    const tags = featureTagGroups(tagProps);
    const primaryCategory = primaryPoiCategory(tagProps);
    const presets = matchingPresets(tagProps);
    const name = cleanString(place.name);
    const lat = Number(Number(place.lat).toFixed(6));
    const lon = Number(Number(place.lon).toFixed(6));

    geometryCounts.Point = (geometryCounts.Point || 0) + 1;
    primaryCategoryCounts[primaryCategory] =
      (primaryCategoryCounts[primaryCategory] || 0) + 1;

    for (const tagKey of tags) {
      tagCounts[tagKey] = (tagCounts[tagKey] || 0) + 1;
      const val = tagProps[tagKey];
      const subKey = `${tagKey}:${val}`;
      const existing = subtypeMap.get(subKey) || {
        key: subKey,
        tagKey,
        value: val,
        count: 0,
        namedCount: 0,
      };
      existing.count += 1;
      if (name) existing.namedCount += 1;
      subtypeMap.set(subKey, existing);
    }

    for (const presetId of presets) {
      presetCounts[presetId].total += 1;
      if (name) presetCounts[presetId].named += 1;
    }

    const mStat = ensureMunicipality(municipality);
    mStat.total += 1;
    mStat.local += 1;
    if (name) {
      mStat.named += 1;
      localNamedCount += 1;
    } else {
      mStat.unnamed += 1;
      localUnnamedCount += 1;
    }
    mStat[primaryCategory] += 1;
    if (barangay) {
      mStat.barangays.add(barangay);
      distinctBarangaySet.add(`${municipality}::${barangay}`);
    }

    if (name) {
      const entry = {
        id: `local-${place.id}`,
        origin: 'local',
        osmId: place.osmId || null,
        name,
        primaryCategory,
        tags,
        geometryType: 'Point',
        municipality,
        barangay,
        lat,
        lon,
        osmUrl: place.osmId
          ? `https://www.openstreetmap.org/${place.osmId}`
          : null,
        googleMapsUrl:
          cleanString(place.googleMapsUrl) ||
          `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`,
      };
      if (tagProps.amenity) entry.amenity = tagProps.amenity;
      if (tagProps.tourism) entry.tourism = tagProps.tourism;
      if (tagProps.shop) entry.shop = tagProps.shop;
      if (tagProps.man_made) entry.manMade = tagProps.man_made;
      if (place.address) entry.address = place.address;
      if (place.landmark) entry.landmark = place.landmark;
      if (place.frequency) entry.frequency = place.frequency;
      if (place.openingHours) entry.openingHours = place.openingHours;
      namedFeatures.push(entry);
    }
  }

  namedFeatures.sort(
    (a, b) =>
      a.municipality.localeCompare(b.municipality) ||
      a.name.localeCompare(b.name) ||
      a.id.localeCompare(b.id)
  );

  const subtypes = [...subtypeMap.values()].sort(
    (a, b) =>
      b.count - a.count ||
      a.tagKey.localeCompare(b.tagKey) ||
      a.value.localeCompare(b.value)
  );

  const municipalityCounts = [...byMunicipality.values()]
    .map(({ barangays, ...rest }) => ({
      ...rest,
      barangayCount: barangays.size,
    }))
    .sort((a, b) => a.municipality.localeCompare(b.municipality));

  const osmFeatureCount = geojson.features.length;
  const totalFeatureCount = osmFeatureCount + activeLocalCount;

  return {
    derived: {
      metadata: {
        ...geojson.metadata,
        file: POI_GEOJSON_FILE,
        sha256: sha256(POI_GEOJSON_FILE),
        osmFeatureCount,
        osmNamedFeatureCount: osmNamedCount,
        osmUnnamedFeatureCount: osmUnnamedCount,
        localFeatureCount: activeLocalCount,
        localOverlayFile: LOCAL_POI_FILE,
        localOverlayReviewedAt: localOverlay.metadata?.reviewedAt || null,
        localOverlayDownload: '/data/points-of-interest-local.json',
        featureCount: totalFeatureCount,
        namedFeatureCount: osmNamedCount + localNamedCount,
        unnamedFeatureCount: osmUnnamedCount + localUnnamedCount,
        distinctSubtypes: subtypes.length,
        mappedBarangays: distinctBarangaySet.size,
        publicGeojsonDownload: '/data/points-of-interest-osm.geojson',
        publicCsvDownload: '/data/points-of-interest-osm.csv',
      },
      tagCounts,
      primaryCategoryCounts,
      geometryCounts,
      presetCounts,
      municipalityCounts,
      subtypes,
    },
    namedFeatures,
    csvRows,
    localPlaces,
  };
}

/**
 * Writes derived POI summary JSON plus public GeoJSON and CSV downloads.
 */
export function writePointsOfInterestOsm() {
  const { derived, csvRows } = buildPointsOfInterestOsm();
  mkdirSync('data/derived', { recursive: true });
  mkdirSync('public/data', { recursive: true });

  writeFileSync(
    'data/derived/points-of-interest-osm.json',
    JSON.stringify(derived, null, 2) + '\n'
  );
  writeFileSync(
    'public/data/points-of-interest-osm.geojson',
    readFileSync(POI_GEOJSON_FILE)
  );

  const columns = [
    'osm_id',
    'name',
    'name_en',
    'name_fil',
    'primary_category',
    'amenity',
    'tourism',
    'shop',
    'man_made',
    'opening_hours',
    'address',
    'geometry_type',
    'municipality',
    'barangay',
    'latitude',
    'longitude',
    'source',
    'osm_url',
  ];
  const lines = [columns, ...csvRows.map(row => columns.map(col => row[col]))];
  writeFileSync(
    'public/data/points-of-interest-osm.csv',
    lines.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
  );

  console.log(
    `Points of Interest extract: ${derived.metadata.osmFeatureCount} OSM + ${derived.metadata.localFeatureCount} local overlay = ${derived.metadata.featureCount} total Siquijor features (${derived.metadata.namedFeatureCount} named across ${derived.metadata.distinctSubtypes} subtypes) exported.`
  );
}
