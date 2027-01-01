import localPoiData from '../../data/records/points-of-interest-local.json';

export type PoiTagKey = 'amenity' | 'tourism' | 'shop' | 'man_made';

export type PoiOrigin = 'osm' | 'local';

export type PoiPresetId =
  | 'atm-bank'
  | 'pharmacy-health'
  | 'food-drink'
  | 'fuel-transit'
  | 'stays'
  | 'attractions'
  | 'shops-markets'
  | 'civic-worship'
  | 'radio-media'
  | 'landmarks-structures';

export type LocalPoiDetail = {
  labelEn: string;
  labelCeb: string;
  value: string;
};

export type LocalPoiRecord = {
  id: string;
  name: string;
  nameEn?: string | null;
  nameFil?: string | null;
  tags: Partial<Record<PoiTagKey, string | null>>;
  municipality: string;
  barangay?: string | null;
  address?: string | null;
  landmark?: string | null;
  frequency?: string | null;
  details?: LocalPoiDetail[];
  openingHours?: string | null;
  phone?: string | null;
  website?: string | null;
  lat: number;
  lon: number;
  plusCode?: string | null;
  googleMapsUrl?: string | null;
  osmId?: string | null;
  sourceLabel: string;
  sourceLabelCeb?: string | null;
  sourceType?: string | null;
  addedAt: string;
  reviewedAt: string;
  note?: string | null;
};

export type PoiGeoJsonProperties = {
  id: string;
  name?: string | null;
  name_en?: string | null;
  name_fil?: string | null;
  amenity?: string | null;
  man_made?: string | null;
  shop?: string | null;
  tourism?: string | null;
  opening_hours?: string | null;
  beds?: string | number | null;
  rooms?: string | number | null;
  addr_full?: string | null;
  addr_housenumber?: string | null;
  addr_street?: string | null;
  addr_city?: string | null;
  source?: string | null;
  adm3_name?: string | null;
  adm4_name?: string | null;
};

export type PoiGeoJsonFeature = {
  type: 'Feature';
  properties: PoiGeoJsonProperties;
  geometry: GeoJSON.Geometry;
};

export type PoiGeoJsonCollection = {
  type: 'FeatureCollection';
  features: PoiGeoJsonFeature[];
};

export type ParsedPoiFeature = {
  id: string;
  origin: PoiOrigin;
  osmId: string | null;
  name: string | null;
  nameEn: string | null;
  nameFil: string | null;
  primaryCategory: PoiTagKey;
  tags: PoiTagKey[];
  amenity: string | null;
  tourism: string | null;
  shop: string | null;
  manMade: string | null;
  subtypeKeys: string[];
  primarySubtypeKey: string;
  openingHours: string | null;
  address: string | null;
  landmark: string | null;
  frequency: string | null;
  details: LocalPoiDetail[];
  phone: string | null;
  website: string | null;
  plusCode: string | null;
  rooms: string | null;
  beds: string | null;
  source: string | null;
  sourceLabel: string | null;
  sourceLabelCeb: string | null;
  addedAt: string | null;
  reviewedAt: string | null;
  note: string | null;
  geometryType: GeoJSON.Geometry['type'];
  municipality: string;
  barangay: string | null;
  lat: number;
  lon: number;
  osmUrl: string | null;
  googleMapsUrl: string;
  searchText: string;
  feature: PoiGeoJsonFeature;
};

export const POI_TAG_ORDER: PoiTagKey[] = [
  'amenity',
  'tourism',
  'shop',
  'man_made',
];

export const POI_TAG_META: Record<
  PoiTagKey,
  { en: string; ceb: string; color: string; shortEn: string; shortCeb: string }
> = {
  amenity: {
    en: 'Amenities',
    ceb: 'Mga pasilidad (Amenities)',
    shortEn: 'Amenity',
    shortCeb: 'Pasilidad',
    color: '#0066eb',
  },
  tourism: {
    en: 'Tourism & Stays',
    ceb: 'Turismo ug Tulganan',
    shortEn: 'Tourism',
    shortCeb: 'Turismo',
    color: '#b45309',
  },
  shop: {
    en: 'Shops & Services',
    ceb: 'Mga Tindahan ug Serbisyo',
    shortEn: 'Shop',
    shortCeb: 'Tindahan',
    color: '#0f766e',
  },
  man_made: {
    en: 'Landmarks & Structures',
    ceb: 'Mga Landmark ug Estruktura',
    shortEn: 'Man-made',
    shortCeb: 'Estruktura',
    color: '#6d28d9',
  },
};

export const POI_PRESETS: Array<{
  id: PoiPresetId;
  en: string;
  ceb: string;
}> = [
  { id: 'atm-bank', en: 'ATMs & Banks', ceb: 'ATM ug Bangko' },
  {
    id: 'pharmacy-health',
    en: 'Pharmacies & Health',
    ceb: 'Botika ug Panglawas',
  },
  { id: 'food-drink', en: 'Food & Cafes', ceb: 'Kan-anan ug Cafe' },
  {
    id: 'fuel-transit',
    en: 'Fuel & Transit',
    ceb: 'Gasolina ug Biyahe',
  },
  { id: 'stays', en: 'Hotels & Stays', ceb: 'Hotel ug Tulganan' },
  {
    id: 'attractions',
    en: 'Attractions & Dive',
    ceb: 'Suroyanan ug Viewpoint',
  },
  {
    id: 'shops-markets',
    en: 'Shops & Markets',
    ceb: 'Tindahan ug Merkado',
  },
  {
    id: 'civic-worship',
    en: 'Civic, Schools & Worship',
    ceb: 'Gobyerno, Eskwelahan ug Simbahan',
  },
  {
    id: 'radio-media',
    en: 'Radio & Media',
    ceb: 'Radyo ug Media',
  },
  {
    id: 'landmarks-structures',
    en: 'Bridges, Piers & Landmarks',
    ceb: 'Tulay, Pier ug Parola',
  },
];

const SUBTYPE_LABELS: Record<string, { en: string; ceb: string }> = {
  'amenity:townhall': {
    en: 'Barangay / Town Hall',
    ceb: 'Barangay / Munisipyo',
  },
  'amenity:school': { en: 'School', ceb: 'Eskwelahan' },
  'amenity:restaurant': { en: 'Restaurant', ceb: 'Restawran' },
  'amenity:health_post': {
    en: 'Barangay Health Station',
    ceb: 'Barangay Health Station',
  },
  'amenity:place_of_worship': {
    en: 'Church / Place of Worship',
    ceb: 'Simbahan / Kapilya',
  },
  'amenity:reception_desk': {
    en: 'VAW / Reception Desk',
    ceb: 'VAW / Reception Desk',
  },
  'amenity:parking': { en: 'Parking', ceb: 'Parkinganan' },
  'amenity:fast_food': {
    en: 'Fast Food / Eatery',
    ceb: 'Fast Food / Karinderya',
  },
  'amenity:bar': { en: 'Bar / Lounge', ceb: 'Bar' },
  'amenity:pharmacy': { en: 'Pharmacy / Drugstore', ceb: 'Botika / Parmasya' },
  'amenity:kindergarten': {
    en: 'Day Care / Kindergarten',
    ceb: 'Day Care / Kinder',
  },
  'amenity:marketplace': { en: 'Public Market', ceb: 'Merkado Publiko' },
  'amenity:dive_centre': { en: 'Dive Centre', ceb: 'Dive Centre' },
  'amenity:childcare': { en: 'Day Care / Childcare', ceb: 'Day Care Center' },
  'amenity:atm': { en: 'ATM', ceb: 'ATM' },
  'amenity:fuel': { en: 'Fuel / Gas Station', ceb: 'Gasolinahan' },
  'amenity:cafe': { en: 'Cafe / Coffee Shop', ceb: 'Cafe / Kapehan' },
  'amenity:police': { en: 'Police Station', ceb: 'Estasyon sa Pulis' },
  'amenity:bank': { en: 'Bank', ceb: 'Bangko' },
  'amenity:food_court': { en: 'Food Court', ceb: 'Food Court' },
  'amenity:toilets': { en: 'Public Toilets', ceb: 'Pampublikong Kasilyas' },
  'amenity:ferry_terminal': { en: 'Ferry Terminal', ceb: 'Terminal sa Barko' },
  'amenity:internet_cafe': { en: 'Internet Cafe', ceb: 'Internet Cafe' },
  'amenity:fire_station': { en: 'Fire Station', ceb: 'Estasyon sa Bombero' },
  'amenity:social_centre': { en: 'Social Centre', ceb: 'Sentro sa Komunidad' },
  'amenity:clinic': { en: 'Clinic', ceb: 'Klinika' },
  'amenity:shelter': {
    en: 'Shelter / Waiting Shed',
    ceb: 'Waiting Shed / Silongan',
  },
  'amenity:college': { en: 'College', ceb: 'Kolehiyo' },
  'amenity:hospital': { en: 'Hospital', ceb: 'Ospital' },
  'amenity:social_facility': {
    en: 'Social Facility',
    ceb: 'Pasilidad sa Katilingban',
  },
  'amenity:community_centre': {
    en: 'Community Centre',
    ceb: 'Community Centre',
  },
  'amenity:bureau_de_change': { en: 'Money Changer', ceb: 'Money Changer' },
  'amenity:post_office': { en: 'Post Office', ceb: 'Post Office' },
  'amenity:payment_centre': { en: 'Payment Centre', ceb: 'Bayad Center' },
  'amenity:drinking_water': { en: 'Drinking Water', ceb: 'Inumong Tubig' },
  'amenity:library': { en: 'Library', ceb: 'Librarya' },
  'amenity:radio_station': { en: 'Radio Station', ceb: 'Estasyon sa Radyo' },
  'amenity:studio': {
    en: 'Radio / Media Studio',
    ceb: 'Estasyon sa Radyo / Studio',
  },
  'amenity:broadcast_station': {
    en: 'Broadcast Station',
    ceb: 'Estasyon sa Broadcast',
  },
  'tourism:hotel': { en: 'Hotel / Resort', ceb: 'Hotel / Resort' },
  'tourism:guest_house': { en: 'Guest House', ceb: 'Guest House / Homestay' },
  'tourism:attraction': { en: 'Tourist Attraction', ceb: 'Suroyanan' },
  'tourism:yes': { en: 'Tourism Site', ceb: 'Lugar sa Turismo' },
  'tourism:viewpoint': { en: 'Viewpoint', ceb: 'Viewpoint / Tan-awanan' },
  'tourism:hostel': { en: 'Hostel', ceb: 'Hostel' },
  'tourism:apartment': { en: 'Apartment / Lodge', ceb: 'Apartment / Lodge' },
  'tourism:picnic_site': { en: 'Picnic Site', ceb: 'Picnic Site' },
  'tourism:chalet': { en: 'Chalet / Cottage', ceb: 'Chalet / Cottage' },
  'tourism:artwork': { en: 'Artwork / Monument', ceb: 'Monumento / Sining' },
  'tourism:information': {
    en: 'Tourist Information',
    ceb: 'Impormasyon sa Turismo',
  },
  'tourism:museum': { en: 'Museum', ceb: 'Museyo' },
  'tourism:camp_site': { en: 'Camp Site', ceb: 'Camp Site' },
  'shop:bakery': { en: 'Bakery / Bakeshop', ceb: 'Panaderya / Bakeshop' },
  'shop:convenience': {
    en: 'Convenience / Sari-Sari Store',
    ceb: 'Tindahan / Convenience Store',
  },
  'shop:ticket': { en: 'Ticketing Booth', ceb: 'Tiketanan' },
  'shop:general': { en: 'General Store', ceb: 'General Store' },
  'shop:pawnbroker': {
    en: 'Pawnshop / Remittance',
    ceb: 'Sanglaan / Remittance',
  },
  'shop:motorcycle': {
    en: 'Motorcycle Shop / Rental',
    ceb: 'Tindahan / Abangan sa Motor',
  },
  'shop:gift': { en: 'Souvenir / Gift Shop', ceb: 'Tindahan sa Souvenir' },
  'shop:laundry': { en: 'Laundry Shop', ceb: 'Labahanan / Laundry' },
  'shop:hairdresser': { en: 'Salon / Barbershop', ceb: 'Salon / Barbershop' },
  'shop:supermarket': {
    en: 'Supermarket / Grocery',
    ceb: 'Supermarket / Grocery',
  },
  'shop:department_store': { en: 'Department Store', ceb: 'Department Store' },
  'shop:agrarian': { en: 'Agrarian / Farm Supply', ceb: 'Agrarian Supply' },
  'shop:fuel': { en: 'Fuel Retailer', ceb: 'Baligyaan sa Gasolina' },
  'man_made:dyke': { en: 'Seawall / Dyke', ceb: 'Seawall / Dyke' },
  'man_made:bridge': { en: 'Bridge', ceb: 'Tulay' },
  'man_made:flagpole': { en: 'Flagpole', ceb: 'Flagpole' },
  'man_made:pier': { en: 'Pier / Jetty', ceb: 'Pier / Pantalan' },
  'man_made:tower': { en: 'Tower / Belfry', ceb: 'Tore / Kampanaryo' },
  'man_made:lighthouse': { en: 'Lighthouse', ceb: 'Parola (Lighthouse)' },
  'man_made:culvert': { en: 'Culvert', ceb: 'Culvert' },
  'man_made:mast': { en: 'Telecom / Radio Mast', ceb: 'Tore sa Komunikasyon' },
  'man_made:quay': { en: 'Quay / Wharf', ceb: 'Pantalan / Wharf' },
  'man_made:water_well': { en: 'Water Well', ceb: 'Atabay' },
};

export function formatPoiSubtype(
  tagKey: PoiTagKey | string,
  value: string,
  bisaya = false
): string {
  const mapped = SUBTYPE_LABELS[`${tagKey}:${value}`];
  if (mapped) return bisaya ? mapped.ceb : mapped.en;
  return value
    .replaceAll('_', ' ')
    .replace(/\b\w/g, char => char.toUpperCase());
}

export function cleanMunicipality(value?: string | null): string {
  return String(value || '')
    .replace(/\s*\(Capital\)\s*$/i, '')
    .trim();
}

function cleanString(value?: string | number | null): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed || null;
}

function formatAddress(props: PoiGeoJsonProperties): string | null {
  const full = cleanString(props.addr_full);
  if (full) return full;
  const parts = [
    cleanString(props.addr_housenumber),
    cleanString(props.addr_street),
    cleanString(props.addr_city),
  ].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

function ringPoints(ring: number[][]): number[][] {
  if (ring.length > 1) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] === last[0] && first[1] === last[1]) return ring.slice(0, -1);
  }
  return ring;
}

export function geometryCenter(geometry: GeoJSON.Geometry): {
  lat: number;
  lon: number;
} {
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
  let pts: number[][] = [];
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

export function featureTagGroups(
  props: Partial<Record<PoiTagKey, string | null>>
): PoiTagKey[] {
  const groups: PoiTagKey[] = [];
  if (props.amenity) groups.push('amenity');
  if (props.tourism) groups.push('tourism');
  if (props.shop) groups.push('shop');
  if (props.man_made) groups.push('man_made');
  return groups;
}

export function primaryPoiCategory(
  props: Partial<Record<PoiTagKey, string | null>>
): PoiTagKey {
  if (props.tourism && props.tourism !== 'yes') return 'tourism';
  if (props.shop) return 'shop';
  if (props.amenity) return 'amenity';
  if (props.man_made) return 'man_made';
  if (props.tourism) return 'tourism';
  return 'amenity';
}

export function matchesPoiPreset(
  item: Pick<ParsedPoiFeature, 'amenity' | 'tourism' | 'shop' | 'manMade'>,
  preset: PoiPresetId
): boolean {
  switch (preset) {
    case 'atm-bank':
      return Boolean(
        item.amenity &&
        ['atm', 'bank', 'bureau_de_change', 'payment_centre'].includes(
          item.amenity
        )
      );
    case 'pharmacy-health':
      return Boolean(
        item.amenity &&
        [
          'pharmacy',
          'health_post',
          'clinic',
          'hospital',
          'doctors',
          'dentist',
        ].includes(item.amenity)
      );
    case 'food-drink':
      return Boolean(
        item.amenity &&
        [
          'restaurant',
          'fast_food',
          'cafe',
          'bar',
          'food_court',
          'ice_cream',
        ].includes(item.amenity)
      );
    case 'fuel-transit':
      return (
        Boolean(
          item.amenity &&
          [
            'fuel',
            'ferry_terminal',
            'parking',
            'motorcycle_parking',
            'bicycle_rental',
          ].includes(item.amenity)
        ) || item.shop === 'fuel'
      );
    case 'stays':
      return Boolean(
        item.tourism &&
        [
          'hotel',
          'guest_house',
          'hostel',
          'apartment',
          'chalet',
          'camp_site',
        ].includes(item.tourism)
      );
    case 'attractions':
      return (
        Boolean(
          item.tourism &&
          [
            'attraction',
            'viewpoint',
            'picnic_site',
            'artwork',
            'museum',
            'zoo',
            'information',
            'yes',
          ].includes(item.tourism)
        ) || item.amenity === 'dive_centre'
      );
    case 'shops-markets':
      return Boolean(item.shop) || item.amenity === 'marketplace';
    case 'civic-worship':
      return Boolean(
        item.amenity &&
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
        ].includes(item.amenity)
      );
    case 'radio-media':
      return Boolean(
        item.amenity &&
        ['radio_station', 'studio', 'television', 'broadcast_station'].includes(
          item.amenity
        )
      );
    case 'landmarks-structures':
      return Boolean(item.manMade);
    default:
      return true;
  }
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function parsePoiFeature(feature: PoiGeoJsonFeature): ParsedPoiFeature {
  const props = feature.properties || ({} as PoiGeoJsonProperties);
  const municipality = cleanMunicipality(props.adm3_name);
  const barangay = cleanString(props.adm4_name);
  const tags = featureTagGroups(props);
  const primaryCategory = primaryPoiCategory(props);
  const { lat, lon } = geometryCenter(feature.geometry);
  const osmId = props.id;
  const amenity = cleanString(props.amenity);
  const tourism = cleanString(props.tourism);
  const shop = cleanString(props.shop);
  const manMade = cleanString(props.man_made);
  const subtypeKeys: string[] = [];
  if (amenity) subtypeKeys.push(`amenity:${amenity}`);
  if (tourism) subtypeKeys.push(`tourism:${tourism}`);
  if (shop) subtypeKeys.push(`shop:${shop}`);
  if (manMade) subtypeKeys.push(`man_made:${manMade}`);

  const primaryValue =
    primaryCategory === 'amenity'
      ? amenity
      : primaryCategory === 'tourism'
        ? tourism
        : primaryCategory === 'shop'
          ? shop
          : manMade;
  const primarySubtypeKey = primaryValue
    ? `${primaryCategory}:${primaryValue}`
    : subtypeKeys[0] || 'amenity:yes';

  const name = cleanString(props.name);
  const nameEn = cleanString(props.name_en);
  const nameFil = cleanString(props.name_fil);
  const openingHours = cleanString(props.opening_hours);
  const address = formatAddress(props);
  const rooms = cleanString(props.rooms);
  const beds = cleanString(props.beds);
  const source = cleanString(props.source);

  const subtypeLabels = subtypeKeys.flatMap(key => {
    const [k, v] = key.split(':');
    return [v, formatPoiSubtype(k, v, false), formatPoiSubtype(k, v, true)];
  });

  const searchText = [
    name,
    nameEn,
    nameFil,
    municipality,
    barangay,
    address,
    openingHours,
    osmId,
    ...tags,
    ...subtypeLabels,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return {
    id: osmId.replace('/', '-'),
    origin: 'osm',
    osmId,
    name,
    nameEn: nameEn && nameEn !== name ? nameEn : null,
    nameFil: nameFil && nameFil !== name ? nameFil : null,
    primaryCategory,
    tags,
    amenity,
    tourism,
    shop,
    manMade,
    subtypeKeys,
    primarySubtypeKey,
    openingHours,
    address,
    landmark: null,
    frequency: null,
    details: [],
    phone: null,
    website: null,
    plusCode: null,
    rooms,
    beds,
    source,
    sourceLabel: null,
    sourceLabelCeb: null,
    addedAt: null,
    reviewedAt: null,
    note: null,
    geometryType: feature.geometry.type,
    municipality,
    barangay,
    lat,
    lon,
    osmUrl: `https://www.openstreetmap.org/${osmId}`,
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`,
    searchText,
    feature,
  };
}

function parseLocalPoiRecord(record: LocalPoiRecord): ParsedPoiFeature {
  const amenity = cleanString(record.tags?.amenity);
  const tourism = cleanString(record.tags?.tourism);
  const shop = cleanString(record.tags?.shop);
  const manMade = cleanString(record.tags?.man_made);
  const tagProps = { amenity, tourism, shop, man_made: manMade };
  const tags = featureTagGroups(tagProps);
  const primaryCategory = primaryPoiCategory(tagProps);
  const subtypeKeys: string[] = [];
  if (amenity) subtypeKeys.push(`amenity:${amenity}`);
  if (tourism) subtypeKeys.push(`tourism:${tourism}`);
  if (shop) subtypeKeys.push(`shop:${shop}`);
  if (manMade) subtypeKeys.push(`man_made:${manMade}`);

  const primaryValue =
    primaryCategory === 'amenity'
      ? amenity
      : primaryCategory === 'tourism'
        ? tourism
        : primaryCategory === 'shop'
          ? shop
          : manMade;
  const primarySubtypeKey = primaryValue
    ? `${primaryCategory}:${primaryValue}`
    : subtypeKeys[0] || 'amenity:yes';

  const id = `local-${record.id}`;
  const name = cleanString(record.name);
  const nameEn = cleanString(record.nameEn);
  const nameFil = cleanString(record.nameFil);
  const municipality = cleanMunicipality(record.municipality);
  const barangay = cleanString(record.barangay);
  const address = cleanString(record.address);
  const landmark = cleanString(record.landmark);
  const frequency = cleanString(record.frequency);
  const openingHours = cleanString(record.openingHours);
  const phone = cleanString(record.phone);
  const website = cleanString(record.website);
  const plusCode = cleanString(record.plusCode);
  const osmId = cleanString(record.osmId);
  const sourceLabel = cleanString(record.sourceLabel);
  const note = cleanString(record.note);
  const lat = Number(record.lat.toFixed(6));
  const lon = Number(record.lon.toFixed(6));
  const details = Array.isArray(record.details) ? record.details : [];

  const subtypeLabels = subtypeKeys.flatMap(key => {
    const [k, v] = key.split(':');
    return [v, formatPoiSubtype(k, v, false), formatPoiSubtype(k, v, true)];
  });

  const searchText = [
    name,
    nameEn,
    nameFil,
    municipality,
    barangay,
    address,
    landmark,
    frequency,
    openingHours,
    phone,
    plusCode,
    osmId,
    sourceLabel,
    note,
    'local overlay community submitted lokal dugang',
    ...details.flatMap(d => [d.labelEn, d.labelCeb, d.value]),
    ...tags,
    ...subtypeLabels,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const feature: PoiGeoJsonFeature = {
    type: 'Feature',
    properties: {
      id,
      name,
      name_en: nameEn,
      name_fil: nameFil,
      amenity,
      tourism,
      shop,
      man_made: manMade,
      opening_hours: openingHours,
      addr_full: address,
      source: sourceLabel,
      adm3_name: municipality,
      adm4_name: barangay,
    },
    geometry: {
      type: 'Point',
      coordinates: [lon, lat],
    },
  };

  return {
    id,
    origin: 'local',
    osmId,
    name,
    nameEn: nameEn && nameEn !== name ? nameEn : null,
    nameFil: nameFil && nameFil !== name ? nameFil : null,
    primaryCategory,
    tags,
    amenity,
    tourism,
    shop,
    manMade,
    subtypeKeys,
    primarySubtypeKey,
    openingHours,
    address,
    landmark,
    frequency,
    details,
    phone,
    website,
    plusCode,
    rooms: null,
    beds: null,
    source: sourceLabel,
    sourceLabel,
    sourceLabelCeb: cleanString(record.sourceLabelCeb),
    addedAt: cleanString(record.addedAt),
    reviewedAt: cleanString(record.reviewedAt),
    note,
    geometryType: 'Point',
    municipality,
    barangay,
    lat,
    lon,
    osmUrl: osmId ? `https://www.openstreetmap.org/${osmId}` : null,
    googleMapsUrl:
      cleanString(record.googleMapsUrl) ||
      `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`,
    searchText,
    feature,
  };
}

let cachedPoiPromise: Promise<ParsedPoiFeature[]> | null = null;

/**
 * Fetches and parses the Siquijor Points of Interest GeoJSON extract once per
 * session and merges the separate local POI overlay, sharing the cached promise
 * across /places and /map.
 */
export function loadSiquijorPois(): Promise<ParsedPoiFeature[]> {
  if (!cachedPoiPromise) {
    cachedPoiPromise = fetch('/data/points-of-interest-osm.geojson')
      .then(res => {
        if (!res.ok) {
          throw new Error('Could not load Siquijor Points of Interest GeoJSON');
        }
        return res.json() as Promise<PoiGeoJsonCollection>;
      })
      .then(collection => {
        const osmParsed = collection.features.map(parsePoiFeature);
        const osmIds = new Set(
          osmParsed.map(item => item.osmId).filter(Boolean) as string[]
        );
        const localRecords = (localPoiData.places || []) as LocalPoiRecord[];
        const localParsed = localRecords
          .filter(record => !record.osmId || !osmIds.has(record.osmId))
          .map(parseLocalPoiRecord);

        return [...osmParsed, ...localParsed].sort((a, b) => {
          const aNamed = a.name ? 0 : 1;
          const bNamed = b.name ? 0 : 1;
          if (aNamed !== bNamed) return aNamed - bNamed;
          return (
            a.municipality.localeCompare(b.municipality) ||
            (a.name || a.primarySubtypeKey).localeCompare(
              b.name || b.primarySubtypeKey
            ) ||
            a.id.localeCompare(b.id)
          );
        });
      })
      .catch(err => {
        cachedPoiPromise = null;
        throw err;
      });
  }
  return cachedPoiPromise;
}
