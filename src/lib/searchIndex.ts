import pages from '../data/community.json';
import schoolEntries from '../../data/derived/school-search.json';
import census from '../../data/records/census.json';
import hotlinesData from '../../data/derived/hotlines.json';
import communityData from '../../data/records/community.json';
import facilitiesData from '../../data/records/facilities.json';
import collegesData from '../../data/records/colleges.json';
import officesData from '../../data/records/offices.json';
import localPoiData from '../../data/records/points-of-interest-local.json';
import poiSummary from '../../data/derived/points-of-interest-osm.json';
import { MUNICIPAL_PORTALS } from '../data/municipalPortals';
import { routeUrl, listedOn } from './ferries';
import { isDay, manilaDay, shiftDay } from './manila';
import { formatTime } from './formatTime';
import {
  ALL_UPDATES,
  advisoryPeriod,
  formatIsoDate,
  periodLabel,
} from './updates';

export type SearchEntryType =
  | 'services'
  | 'government'
  | 'pages'
  | 'tools'
  | 'facilities'
  | 'offices'
  | 'schools'
  | 'barangays'
  | 'hotlines';

export type SearchEntry = {
  id: string;
  url: string;
  title: string;
  cebTitle?: string;
  description: string;
  cebDescription?: string;
  type: SearchEntryType;
  municipality?: string;
  content: string;
  ferry?: (typeof communityData.ferries)[number];
  noticeDates?: string[];
  update?: (typeof ALL_UPDATES)[number];
};

export const MUNICIPALITIES = [
  'Enrique Villanueva',
  'Larena',
  'Lazi',
  'Maria',
  'San Juan',
  'Siquijor',
];

/**
 * Local English, Cebuano/Bisaya, and Tagalog aliases that map everyday resident terms
 * to the official guide keywords indexed in BetterSiquijor.
 */
export const QUERY_ALIASES: Record<string, string[]> = {
  merkado: ['market', 'kadiwa'],
  plete: ['fare', 'tricycle', 'multicab', 'ferry'],
  kurso: ['course', 'tesda', 'college'],
  kapitan: ['barangay officials', 'punong barangay'],
  pista: ['festival', 'events'],
  ordinansa: ['ordinance'],
  brownout: ['prosielco', 'electricity', 'power', 'outage', 'kwh', 'bill'],
  blackout: ['prosielco', 'electricity', 'outage'],
  kuryente: ['prosielco', 'electricity', 'utilities', 'kwh', 'bill'],
  bill: ['prosielco', 'kwh', 'power', 'electricity', 'estimator'],
  tubig: ['water', 'mswd', 'utilities', 'waterways'],
  ospital: ['hospital', 'health', 'medicare', 'rhu'],
  doktor: ['hospital', 'health', 'rhu'],
  bumbero: ['fire', 'bfp', 'emergency'],
  bombero: ['fire', 'bfp', 'emergency'],
  sunog: ['fire', 'bfp', 'emergency'],
  pulis: ['police', 'pnp', 'clearance'],
  ferry: ['port', 'ferry', 'shipping', 'ppa', 'barko'],
  barko: ['port', 'ferry', 'shipping', 'ppa'],
  pantalan: ['port', 'larena', 'lazi', 'siquijor', 'gateways'],
  airport: ['airport', 'iqr', 'flight', 'sunlight', 'caap', 'transit'],
  eroplano: ['airport', 'flight', 'iqr', 'sunlight', 'transit'],
  flight: ['airport', 'flight', 'iqr', 'dumaguete', 'cebu', 'sunlight'],
  flights: ['airport', 'flight', 'iqr', 'dumaguete', 'cebu', 'sunlight'],
  dumaguete: ['dumaguete', 'sibulan', 'port', 'airport', 'transit', 'ferry'],
  cebu: ['cebu', 'mactan', 'liloan', 'airport', 'ferry', 'transit'],
  bohol: ['bohol', 'panglao', 'tagbilaran', 'ferry', 'transit'],
  tricycle: ['tricycle', 'motorcab', 'transit', 'transportation', 'fare'],
  easyride: ['easyride', 'jeepney', 'transit', 'transportation'],
  jeepney: ['jeepney', 'easyride', 'transit', 'transportation'],
  lisensya: ['lto', 'license', 'driver'],
  motor: ['lto', 'vehicle', 'registration'],
  senior: ['senior', 'osca', 'social'],
  pwd: ['pwd', 'disability', 'mswdo'],
  amilyar: ['real property tax', 'treasurer', 'assessor'],
  magsasaka: ['rsbsa', 'agriculture', 'farmer'],
  mangisda: ['rsbsa', 'fisherfolk', 'agriculture'],
  kasal: ['marriage', 'civil registrar', 'psa'],
  eskwelahan: ['school', 'deped', 'enrollment'],
  kolehiyo: ['college', 'ssc', 'university'],
  trabaho: ['job', 'peso', 'philjobnet'],
  negosyo: ['business', 'dti', 'bir', 'permit'],
  bagyo: [
    'typhoon',
    'typhoons',
    'storm',
    'cyclone',
    'tracks',
    'ibtracs',
    'odette',
    'pablo',
    'sendong',
    'pagasa',
    'readiness',
    'drrmo',
    'emergency',
    'noah',
    'hazard',
    'surge',
    'landslide',
  ],
  typhoon: [
    'typhoons',
    'tracks',
    'historical',
    'ibtracs',
    'cyclone',
    'odette',
    'pablo',
    'sendong',
    'readiness',
    'pagasa',
    'drrmo',
    'coast guard',
    'emergency',
    'noah',
    'hazard',
    'surge',
  ],
  storm: [
    'typhoon',
    'typhoons',
    'tracks',
    'cyclone',
    'ibtracs',
    'readiness',
    'pagasa',
    'drrmo',
    'coast guard',
    'emergency',
    'noah',
    'hazard',
    'surge',
  ],
  noah: ['hazard', 'landslide', 'storm surge', 'flood', 'ssa', 'peligro'],
  hazard: ['noah', 'landslide', 'storm surge', 'flood', 'peligro', 'readiness'],
  hazards: [
    'noah',
    'landslide',
    'storm surge',
    'flood',
    'peligro',
    'readiness',
  ],
  peligro: ['noah', 'hazard', 'landslide', 'storm surge', 'flood', 'emergency'],
  katalagman: [
    'noah',
    'hazard',
    'disaster',
    'landslide',
    'storm surge',
    'drrmo',
  ],
  landslide: ['noah', 'hazard', 'dahili', 'debris flow', 'slope'],
  dahili: ['landslide', 'noah', 'hazard', 'slope'],
  baha: ['flood', 'noah', 'hazard', 'waterways', 'drainage', 'storm surge'],
  flood: ['baha', 'noah', 'hazard', 'waterways', 'drainage', 'storm surge'],
  flooding: ['flood', 'baha', 'noah', 'hazard', 'waterways'],
  surge: ['storm surge', 'noah', 'hazard', 'ssa', 'daluyong', 'coastal'],
  daluyong: ['storm surge', 'noah', 'hazard', 'ssa', 'coastal', 'readiness'],
  tsunami: ['storm surge', 'noah', 'hazard', 'coastal', 'readiness'],
  bakwit: ['evacuation', 'noah', 'hazard', 'readiness', 'drrmo', 'emergency'],
  evacuation: ['noah', 'hazard', 'readiness', 'drrmo', 'emergency'],
  mapa: [
    'map',
    'island map',
    'noah',
    'hazard',
    'waterways',
    'facilities',
    'gateways',
  ],
  checklist: ['checklists', 'requirements', 'documents', 'passport', 'psa'],
  atm: ['essentials', 'bank', 'pharmacy', 'water', 'utilities'],
  botika: ['pharmacy', 'essentials', 'health', 'hospital'],
  pharmacy: ['essentials', 'health', 'hospital'],
  foi: ['verify', 'ordinance', 'request', 'transparency'],
  budget: ['financial', 'procurement', 'infrastructure', 'dpwh', 'gaa'],
  langoy: ['swimming', 'pool', 'spring', 'capilay', 'beach'],
  ceres: ['bus', 'ferry', 'cebu', 'roro', 'transit'],
  bus: ['ceres', 'cebu', 'transit', 'ferry', 'roro'],
  tulay: ['bridge', 'dumanhog', 'closure', 'detour', 'infrastructure', 'dpwh'],
  bridge: ['dumanhog', 'tulay', 'closure', 'detour', 'infrastructure', 'dpwh'],
  detour: ['dumanhog', 'bridge', 'tulay', 'closure', 'alternate', 'transit'],
  dalan: [
    'road',
    'circumferential',
    'bridge',
    'detour',
    'dpwh',
    'infrastructure',
  ],
  balita: ['updates', 'advisory', 'news', 'pahibalo', 'closure', 'schedule'],
  pahibalo: ['updates', 'advisory', 'news', 'balita', 'closure', 'brownout'],
  news: ['updates', 'advisory', 'balita', 'pahibalo'],
  updates: ['news', 'advisory', 'balita', 'pahibalo'],
  advisory: ['updates', 'news', 'pahibalo', 'closure', 'brownout'],
  bugas: ['rice', 'nfa', 'nonoc', 'larena', 'market', '4ps'],
  rice: ['bugas', 'nfa', 'nonoc', 'larena', 'market', '4ps'],
  nfa: ['rice', 'bugas', 'nonoc', 'larena', 'market'],
  '4ps': ['rice', 'bugas', 'dswd', 'senior', 'pwd', 'solo parent'],
  holiday: [
    'holidays',
    'proclamation',
    '1006',
    'pasko',
    'christmas',
    'non-working',
    'dole',
    'events',
  ],
  pasko: [
    'christmas',
    'holiday',
    'holidays',
    'proclamation',
    '1006',
    'december',
    'events',
  ],
  christmas: [
    'pasko',
    'holiday',
    'holidays',
    'proclamation',
    '1006',
    'december',
    'events',
  ],
  bakasyon: [
    'holiday',
    'holidays',
    'proclamation',
    '1006',
    'christmas',
    'events',
  ],
  sweldo: ['pay', 'wage', 'holiday', 'dole', 'job'],
  qr: ['paleng-qr', 'cashless', 'bsp', 'digital', 'market', 'piso'],
  cashless: ['paleng-qr', 'qr', 'bsp', 'digital', 'market'],
  bsp: [
    'paleng-qr',
    'piso',
    'caravan',
    'currency',
    'mutilated',
    'banknote',
    'qr',
  ],
  piso: [
    'bsp',
    'caravan',
    'currency',
    'mutilated',
    'unfit',
    'banknote',
    'paleng-qr',
  ],
  kwarta: [
    'currency',
    'banknote',
    'piso',
    'caravan',
    'bsp',
    'mutilated',
    'unfit',
    'qr',
  ],
  salapi: [
    'currency',
    'banknote',
    'piso',
    'caravan',
    'bsp',
    'mutilated',
    'unfit',
    'qr',
  ],
  gisi: [
    'mutilated',
    'unfit',
    'banknote',
    'piso',
    'caravan',
    'bsp',
    'currency',
  ],
  palengke: ['market', 'public market', 'paleng-qr', 'qr', 'kadiwa'],
  planta: [
    'power plant',
    'diesel',
    'isla dilaab',
    'vivant',
    'prosielco',
    'bogo',
  ],
  diesel: [
    'power plant',
    'isla dilaab',
    'vivant',
    'prosielco',
    'bogo',
    'maria',
  ],
  vivant: [
    'isla dilaab',
    'power plant',
    'diesel',
    'prosielco',
    'bogo',
    'maria',
  ],
  dilaab: [
    'isla dilaab',
    'vivant',
    'power plant',
    'diesel',
    'prosielco',
    'bogo',
  ],
  baseload: [
    'isla dilaab',
    'power plant',
    'diesel',
    'vivant',
    'prosielco',
    'bogo',
  ],
  bogo: [
    'maria',
    'isla dilaab',
    'power plant',
    'vivant',
    'prosielco',
    'diesel',
  ],
  megawatt: ['20.51', 'power plant', 'isla dilaab', 'vivant', 'prosielco'],
  energya: [
    'energy',
    'power plant',
    'prosielco',
    'electricity',
    'isla dilaab',
    'vivant',
  ],
  generator: ['power plant', 'diesel', 'isla dilaab', 'vivant', 'prosielco'],
  misa: [
    'mass',
    'parish',
    'church',
    'st. francis',
    'chapel',
    'candanay',
    'san antonio',
    'cang-alwang',
  ],
  mass: [
    'misa',
    'parish',
    'church',
    'st. francis',
    'chapel',
    'candanay',
    'san antonio',
    'cang-alwang',
  ],
  simbahan: ['church', 'parish', 'mass', 'st. francis', 'chapel'],
  parokya: ['parish', 'church', 'mass', 'st. francis', 'chapel'],
  kapilya: [
    'chapel',
    'parish',
    'mass',
    'st. joseph',
    'san antonio',
    'sto. niño',
  ],
  chapel: [
    'kapilya',
    'parish',
    'mass',
    'candanay',
    'san antonio',
    'cang-alwang',
  ],
  francis: ['st. francis', 'parish', 'mass', 'church', 'siquijor', 'dilaab'],
  rescue: ['hotline', 'emergency', 'mdrrmo', 'pdrrmo', 'maria', 'bfp', 'pcg'],
  emerhensiya: ['emergency', 'hotline', '911', 'pdrrmo', 'mdrrmo', 'rescue'],
  pdrrmo: ['hotline', 'emergency', 'rescue', '0953', '0961', 'globe', 'smart'],
  mdrrmo: ['hotline', 'emergency', 'rescue', 'maria', '0916'],
  hotline: ['emergency', '911', 'pdrrmo', 'mdrrmo', 'rescue', 'maria'],
  globe: ['pdrrmo', '0953', 'hotline', 'emergency'],
  smart: ['pdrrmo', '0961', 'hotline', 'emergency'],
  tulapos: [
    'marine',
    'sanctuary',
    'tumpaas',
    'enrique villanueva',
    'snorkeling',
    'freediving',
    'mpa',
  ],
  tumpaas: [
    'tulapos',
    'marine',
    'sanctuary',
    'enrique villanueva',
    'mpa',
    'livelihood',
  ],
  santuwaryo: [
    'sanctuary',
    'marine',
    'tulapos',
    'tumpaas',
    'mpa',
    'bitaug',
    'tubod',
    'olang',
    'caticugan',
  ],
  sanctuary: [
    'santuwaryo',
    'marine',
    'tulapos',
    'tumpaas',
    'mpa',
    'snorkeling',
    'freediving',
  ],
  mpa: [
    'marine',
    'sanctuary',
    'tulapos',
    'tumpaas',
    'bitaug',
    'caticugan',
    'olang',
    'tubod',
  ],
  marine: [
    'sanctuary',
    'mpa',
    'tulapos',
    'tumpaas',
    'snorkeling',
    'freediving',
    'bitaug',
  ],
  snorkeling: [
    'tulapos',
    'marine',
    'sanctuary',
    'freediving',
    'tubod',
    'caticugan',
    'olang',
  ],
  freediving: [
    'tulapos',
    'marine',
    'sanctuary',
    'snorkeling',
    'enrique villanueva',
  ],
  panginabuhian: [
    'livelihood',
    'tulapos',
    'tumpaas',
    'business',
    'fisherfolk',
    'rsbsa',
  ],
  kadagatan: [
    'marine',
    'sanctuary',
    'mpa',
    'tulapos',
    'tumpaas',
    'bitaug',
    'coastal',
  ],
  dagat: ['marine', 'sanctuary', 'tulapos', 'ferry', 'beach', 'coastal'],
  prosielco: [
    'brownout',
    'electricity',
    'power',
    'kwh',
    'rates',
    'sipcor',
    'tpi',
    'utilities',
    'gcash',
    'lifeline',
    'sagr',
    'feeder',
  ],
  sipcor: [
    'prosielco',
    'generation',
    '2024',
    '2025',
    'kwh',
    'power',
    'brownout',
    'crisis',
  ],
  tpi: [
    'prosielco',
    'generation',
    '2025',
    '2026',
    'kwh',
    'power',
    'brownout',
    '17.8',
  ],
  kwh: [
    'prosielco',
    'power',
    'rates',
    'electricity',
    'bill',
    'sipcor',
    'tpi',
    'lifeline',
  ],
  presyo: ['rates', 'price', 'prosielco', 'kwh', 'fare', 'rice'],
  gcash: [
    'prosielco',
    'payment',
    'bill',
    'utilities',
    'brownout',
    'bayranan',
    'schedule',
  ],
  lifeline: [
    'prosielco',
    'zero billing',
    'discount',
    '4ps',
    '50 kwh',
    'utilities',
    'bill',
  ],
  sagr: [
    'prosielco',
    'subsidy',
    'tcgr',
    'uc-me',
    'erc',
    'npc',
    'rates',
    'generation',
  ],
  tcgr: ['prosielco', 'sagr', 'subsidy', 'uc-me', '42.22', 'generation'],
  ucme: ['uc-me', 'prosielco', 'sagr', 'psalm', 'erc', 'subsidy'],
  loadshedding: [
    'load shedding',
    'brownout',
    'prosielco',
    'sipcor',
    'tpi',
    'power',
    'outage',
  ],
  feeder: ['prosielco', 'brownout', 'candanay', 'tignao', 'power', 'outage'],
  candanay: ['prosielco', 'substation', 'feeder', 'brownout', 'siquijor'],
  tignao: ['prosielco', 'substation', 'feeder', 'brownout', 'lazi'],
  bayranan: [
    'bill',
    'payment',
    'gcash',
    'prosielco',
    'kuryente',
    'utilities',
    'disconnection',
  ],
  diskwento: [
    'discount',
    'lifeline',
    'senior',
    'prosielco',
    'utilities',
    'bill',
  ],
  koryente: ['kuryente', 'prosielco', 'electricity', 'brownout', 'utilities'],
  lite: [
    'lite shipping',
    'lite ferries',
    'lite ferry ten',
    'larena',
    'plaridel',
    'tagbilaran',
    'cebu',
    'rolling cargo',
    'ferry',
  ],
  plaridel: ['larena', 'lite', 'ferry', 'mindanao', 'port', 'rolling cargo'],
  tagbilaran: ['bohol', 'larena', 'lite', 'ferry', 'port', 'rolling cargo'],
  cargo: [
    'rolling cargo',
    'vehicle',
    'roro',
    'lite ferry',
    'larena',
    'truck',
    'motorcycle',
    'trailer',
    'ferry',
  ],
  kargamento: [
    'rolling cargo',
    'cargo',
    'roro',
    'lite ferry',
    'larena',
    'vehicle',
    'ferry',
  ],
  roro: [
    'rolling cargo',
    'ferry',
    'barko',
    'lite ferry',
    'ceres',
    'larena',
    'port',
  ],
  sakyanan: [
    'rolling cargo',
    'vehicle',
    'multicab',
    'sedan',
    'motorcycle',
    'lto',
    'ferry',
    'roro',
  ],
  motorsiklo: ['motorcycle', 'bigbike', 'rolling cargo', 'ferry', 'lto'],
  promo: ['christmas promo', 'passage', 'fare', 'lite ferry', 'larena'],
  pho: [
    'provincial health office',
    'health',
    'caipilan',
    'siquijorpho2024',
    'hospital',
    'rhu',
  ],
  ipho: ['provincial health office', 'pho', 'health', 'caipilan', 'hospital'],
  panglawas: [
    'health',
    'provincial health office',
    'philhealth',
    'hospital',
    'rhu',
  ],
  caipilan: [
    'provincial health office',
    'hospital',
    'police',
    'lto',
    'tesda',
    'siquijor',
  ],
  datos: ['open data', 'datasets', 'local records', 'download', 'csv', 'json'],
  dataset: [
    'open data',
    'datasets',
    'local records',
    'download',
    'csv',
    'json',
  ],
  datasets: [
    'open data',
    'local records',
    'download',
    'csv',
    'json',
    'geojson',
  ],
  csv: ['open data', 'datasets', 'download', 'local records'],
  geojson: ['open data', 'datasets', 'osm', 'waterways', 'education', 'map'],
  pmtiles: ['open data', 'datasets', 'noah', 'hazard', 'map'],
  montenegro: [
    'ferry',
    'barko',
    'roro',
    'maria gloria',
    'reina neptuna',
    'dumaguete',
    'siquijor',
    'port of siquijor',
  ],
  aleson: [
    'ferry',
    'barko',
    'roro',
    'ciara joie',
    'seajet',
    'dumaguete',
    'siquijor',
    'port of siquijor',
    'advisory',
    'cancelled',
  ],
  seajet: [
    'aleson',
    'ciara joie 2',
    'fastcraft',
    'ferry',
    'barko',
    'dumaguete',
    'siquijor',
    'port of siquijor',
    'advisory',
  ],
  ciara: [
    'ciara joie 2',
    'aleson',
    'seajet',
    'roro',
    'ferry',
    'barko',
    'dumaguete',
    'siquijor',
  ],
  oceanjet: [
    'ferry',
    'barko',
    'fastcraft',
    '888',
    '388',
    '588',
    '288',
    'dumaguete',
    'tagbilaran',
    'cebu',
    'siquijor',
  ],
  anika: [
    'hs star marine',
    'anika star',
    'fastcraft',
    'ferry',
    'barko',
    'dumaguete',
    'siquijor',
  ],
  fastcraft: [
    'oceanjet',
    'anika star',
    'hs star marine',
    'seajet',
    'aleson',
    'ferry',
    'barko',
    'dumaguete',
    'siquijor',
  ],
  tagbi: ['tagbilaran', 'bohol', 'cebu', 'oceanjet', 'ferry', 'barko'],
  biyahe: ['schedule', 'ferry', 'barko', 'port', 'dumaguete', 'ceres'],
  maayo: [
    'ferry',
    'barko',
    'martin 8',
    'liloan',
    'santander',
    'larena',
    'samboan',
    'ceres',
    'advisory',
  ],
  martin: ['m/v martin 8', 'maayo', 'liloan', 'santander', 'larena', 'ferry'],
  liloan: ['santander', 'cebu', 'larena', 'maayo', 'martin 8', 'ferry'],
  santander: ['liloan', 'cebu', 'larena', 'maayo', 'martin 8', 'ferry'],
  pcg: ['coast guard', 'sea travel advisory', 'cgs siquijor', 'ferry', 'port'],
  kanselar: ['cancelled', 'cancellation', 'gikanselar', 'canceled'],
  poi: [
    'places',
    'points of interest',
    'amenity',
    'shop',
    'tourism',
    'man_made',
    'dataset 31',
    'osm',
    'local overlay',
  ],
  places: ['points of interest', 'poi', 'osm', 'map', 'essentials'],
  lugar: ['places', 'points of interest', 'poi', 'map'],
  radio: [
    'radyo',
    'radio station',
    'fm',
    'mhz',
    'broadcast',
    'points of interest',
  ],
  radyo: [
    'radio',
    'radio station',
    'fm',
    'mhz',
    'broadcast',
    'points of interest',
  ],
  fm: ['radio', 'radyo', 'radio station', 'mhz', 'points of interest'],
  sincero: ['radyo sincero', '105.9', 'radio', 'radyo', 'points of interest'],
  tindahan: ['shop', 'store', 'convenience', 'bakery', 'places', 'poi'],
  'kan-anan': ['restaurant', 'cafe', 'fast food', 'food', 'places', 'poi'],
  restaurant: ['food', 'cafe', 'fast food', 'places', 'poi'],
  cafe: ['coffee', 'wifi', 'restaurant', 'places', 'poi', 'essentials'],
  hotel: [
    'resort',
    'guest house',
    'hostel',
    'stays',
    'tourism',
    'places',
    'poi',
  ],
  resort: ['hotel', 'guest house', 'stays', 'tourism', 'places', 'poi'],
  tulganan: ['hotel', 'guest house', 'hostel', 'stays', 'places', 'poi'],
  suroyanan: ['attraction', 'viewpoint', 'tourism', 'places', 'poi'],
  viewpoint: ['attraction', 'tourism', 'places', 'poi'],
  bakery: ['bakeshop', 'panaderya', 'shop', 'places', 'poi'],
  panaderya: ['bakery', 'bakeshop', 'shop', 'places', 'poi'],
  gasolina: ['fuel', 'gas station', 'places', 'poi', 'essentials'],
  fuel: ['gasolina', 'gas station', 'places', 'poi', 'essentials'],
  bangko: ['bank', 'atm', 'places', 'poi', 'essentials'],
  parola: ['lighthouse', 'man_made', 'landmarks', 'places', 'poi'],
  lighthouse: ['parola', 'man_made', 'landmarks', 'places', 'poi'],
  dive: ['dive centre', 'scuba', 'attractions', 'places', 'poi'],
  odette: ['rai', 'typhoon', 'typhoons', 'bagyo', 'tracks', 'ibtracs', '2021'],
  pablo: ['bopha', 'typhoon', 'typhoons', 'bagyo', 'tracks', 'ibtracs', '2012'],
  sendong: [
    'washi',
    'typhoon',
    'typhoons',
    'bagyo',
    'tracks',
    'ibtracs',
    '2011',
  ],
  basyang: [
    'sanba',
    'penha',
    'typhoon',
    'typhoons',
    'bagyo',
    'tracks',
    'ibtracs',
    '2018',
    '2026',
  ],
  agaton: ['bolaven', 'typhoon', 'typhoons', 'bagyo', 'tracks', 'ibtracs'],
  ibtracs: ['noaa', 'typhoon', 'typhoons', 'tracks', 'cyclone', 'historical'],
  cyclone: ['typhoon', 'typhoons', 'bagyo', 'tracks', 'ibtracs', 'storm'],
  typhoons: [
    'typhoon',
    'bagyo',
    'tracks',
    'ibtracs',
    'historical',
    'odette',
    'pablo',
    'sendong',
  ],
  betterlazi: [
    'lazi',
    'betterlazi',
    'municipal portal',
    'civic portal',
    'yzquile',
  ],
  portal: ['betterlazi', 'lazi', 'budget', 'municipality', 'civic'],
  coa: [
    'audit',
    'audits',
    'annual financial report',
    'opinion',
    'qualified',
    'unmodified',
    'findings',
    'barangay',
    'financial',
    'rosa',
  ],
  audit: ['coa', 'audits', 'opinion', 'findings', 'financial', 'transparency'],
  audits: ['coa', 'audit', 'opinion', 'findings', 'financial', 'transparency'],
  zonal: [
    'bir',
    'zonal values',
    'land value',
    'property',
    'yuta',
    'rdo 79',
    'real estate',
    'amilyar',
  ],
  yuta: ['zonal', 'bir', 'land', 'property', 'real property tax', 'amilyar'],
  bir: [
    'zonal',
    'zonal values',
    'tax',
    'collections',
    'rdo 79',
    'revenue',
    'business',
  ],
  buwis: ['bir', 'tax', 'zonal', 'collections', 'amilyar', 'revenue'],
  dpwh: [
    'projects',
    'infrastructure',
    'flood control',
    'contractor',
    'roads',
    'bridges',
    'dumanhog',
    'budget',
  ],
  contractor: ['dpwh', 'projects', 'philgeps', 'procurement', 'award', 'bid'],
  kontratista: ['contractor', 'dpwh', 'projects', 'philgeps', 'procurement'],
  philgeps: [
    'procurement',
    'bids',
    'awards',
    'subasta',
    'abc',
    'contract',
    'supplier',
    'tender',
  ],
  subasta: ['philgeps', 'procurement', 'bid', 'awards', 'tender', 'bidding'],
  procurement: [
    'philgeps',
    'bids',
    'awards',
    'subasta',
    'abc',
    'supplier',
    'contracts',
  ],
  bidding: ['philgeps', 'procurement', 'bids', 'awards', 'subasta'],
  eleksyon: [
    'elections',
    'halalan',
    'piniliay',
    'winners',
    'votes',
    'congress',
    'dynasty',
  ],
  piniliay: [
    'elections',
    'halalan',
    'eleksyon',
    'winners',
    'votes',
    'congress',
    'governor',
    'mayor',
  ],
  halalan: [
    'elections',
    'openhalalan',
    'piniliay',
    'eleksyon',
    'winners',
    'votes',
  ],
  elections: [
    'halalan',
    'piniliay',
    'eleksyon',
    'winners',
    'votes',
    'congress',
    'bills',
    'dynasty',
  ],
  congress: [
    'kongreso',
    'bills',
    'balaudnon',
    'house',
    'senate',
    'elections',
    'legislation',
  ],
  kongreso: ['congress', 'bills', 'balaudnon', 'house', 'senate', 'elections'],
  balaudnon: ['bills', 'congress', 'kongreso', 'house', 'senate', 'ordinance'],
  utlanan: ['boundaries', 'boundary', 'barangay', 'geojson', 'map', 'psgc'],
  boundaries: ['utlanan', 'barangay', 'municipality', 'geojson', 'map', 'psgc'],
  kabilin: ['heritage', 'cultural', 'places', 'church', 'historic', 'map'],
  cultural: ['heritage', 'kabilin', 'places', 'church', 'historic', 'osm'],
  dynasty: ['elections', 'political', 'apc', 'poverty', 'hdi', 'governance'],
};

const documents = import.meta.glob('../../content/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const documentEntries: SearchEntry[] = Object.entries(documents).map(
  ([path, content]) => {
    const parts = path
      .replace('../../content/', '')
      .replace(/\.md$/, '')
      .split('/');
    const rawType = parts.shift()!;
    const type: SearchEntryType =
      rawType === 'services' || rawType === 'government' ? rawType : 'pages';
    const title = content.match(/^#\s+(.+)$/m)?.[1] || parts.at(-1)!;
    const description = content
      .replace(/^#.*$/gm, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*|>#]/g, '')
      .trim()
      .split('\n')
      .filter(Boolean)
      .slice(0, 2)
      .join(' ');
    const url =
      rawType === 'pages'
        ? '/' + parts.join('/')
        : '/' + rawType + '/' + parts.join('/');
    const slug = parts.at(-1) as keyof typeof pages;
    const communityPage = pages[slug];
    return {
      id: `doc:${url}`,
      url,
      title: communityPage ? communityPage.title : title,
      cebTitle: communityPage?.cebTitle,
      description: communityPage ? communityPage.description : description,
      cebDescription: communityPage?.cebDescription,
      type: communityPage ? 'tools' : type,
      content,
    };
  }
);

const hubEntries: SearchEntry[] = [
  {
    id: 'hub:/data',
    url: '/data',
    title: 'Local records & open data catalog',
    cebTitle: 'Mga lokal nga rekord ug open data',
    description:
      'Browse and download every verified Siquijor dataset (CSV, JSON, GeoJSON, PMTiles, PDF): barangay boundaries, census, COA audits, DPWH projects, PhilGEPS procurement, BIR zonal values, elections, officials, offices, finances, salaries, PROSIELCO outage archives, ferries, hotlines, Project NOAH hazards, schools, colleges, OSM maps, and source registers.',
    cebDescription:
      'Tan-awa ug i-download ang tanang gisusi nga dataset sa Siquijor (CSV, JSON, GeoJSON, PMTiles, PDF): utlanan sa barangay, sensus, audit sa COA, proyekto sa DPWH, PhilGEPS, BIR zonal values, piniliay, opisyal, opisina, panalapi, sweldo, arkibo sa PROSIELCO, barko, hotline, Project NOAH, eskwelahan, kolehiyo, mapa sa OSM, ug tinubdan.',
    type: 'tools',
    content:
      'open data catalog datasets local records download csv json geojson pmtiles pdf datos rekord barangays boundaries census officials offices finances procurement philgeps dpwh flood control bir zonal values elections congress coa audits salaries prosielco power history ferries hotlines hospitals police facilities project noah hazards building exposure schools colleges waterways points of interest poi places dataset 31 osm updates service guides source catalogue',
  },
  {
    id: 'hub:/audits',
    url: '/audits',
    title:
      'COA Audits, LGU Financials & BIR Collections — Siquijor (2002–2025)',
    cebTitle: 'Audit sa COA, Panalapi sa LGU ug Koleksyon sa BIR (2002–2025)',
    description:
      '24 years of COA Annual Financial Reports for Siquijor Province and all 6 municipalities (166 LGU profiles, 47 audit opinions, 142 audit findings, 96 barangay aggregates) plus BIR RDO 79 Negros Oriental & Siquijor tax collections.',
    cebDescription:
      '24 ka tuig nga COA Annual Financial Reports para sa Probinsya ug 6 ka lungsod sa Siquijor (166 ka profile, 47 ka opinyon sa audit, 142 ka audit finding, 96 ka aggregate sa barangay) ug BIR RDO 79 collections.',
    type: 'government',
    content:
      'coa commission on audit annual financial report afr opinion unmodified qualified adverse disclaimer findings assets liabilities equity income expenses barangay finances bir collections rdo 79 negros oriental siquijor bettergov dataset 45 dataset 8 enrique villanueva larena lazi maria san juan siquijor',
  },
  {
    id: 'hub:/projects',
    url: '/projects',
    title:
      'DPWH Infrastructure & Flood Control Projects — Siquijor (2016–2025)',
    cebTitle: 'Mga Proyekto sa DPWH ug Flood Control sa Siquijor (2016–2025)',
    description:
      'Interactive map and explorer of 762 DPWH infrastructure contracts in Siquijor (745 geocoded, 81 flood control projects) with Project NOAH hazard overlay, contractor rankings, municipality breakdowns, and GeoJSON/CSV downloads.',
    cebDescription:
      'Mapa ug explorer sa 762 ka proyekto sa DPWH sa Siquijor (745 naay lokasyon, 81 flood control) uban sa Project NOAH hazard overlay, mga kontratista, ug GeoJSON/CSV download.',
    type: 'government',
    content:
      'dpwh public works infrastructure flood control drainage roads bridges buildings contractors budget contract id siquijor deo bettergov dataset 19 dataset 2 project noah hazard overlay enrique villanueva larena lazi maria san juan siquijor',
  },
  {
    id: 'hub:/procurement',
    url: '/procurement',
    title:
      'PhilGEPS Public Procurement & Contract Awards — Siquijor (2002–2025)',
    cebTitle:
      'PhilGEPS Public Procurement ug mga Subasta sa Siquijor (2002–2025)',
    description:
      'Search 12,048 deduplicated PhilGEPS contract awards and 24,014 bid notices across Siquijor LGUs, schools, agencies, and suppliers (CY 2002–2025), separating ABC ceilings from awarded contract prices.',
    cebDescription:
      'Pangita sa 12,048 ka PhilGEPS contract award ug 24,014 ka bid notice alang sa mga LGU, eskwelahan, ahensya ug supplier sa Siquijor (2002–2025), nga naglain sa ABC ceiling ug kontrata.',
    type: 'government',
    content:
      'philgeps procurement bids awards subasta bidding tenders abc approved budget contract awardee supplier procuring entity bettergov dataset 5 enrique villanueva larena lazi maria san juan siquijor',
  },
  {
    id: 'hub:/zonal-values',
    url: '/zonal-values',
    title:
      'BIR Zonal Values Lookup — Siquijor Real Property Valuations (RDO 79)',
    cebTitle: 'BIR Zonal Values sa Yuta — Probinsya sa Siquijor (RDO 79)',
    description:
      'Look up 4,584 in-force BIR real property zonal valuations per square meter across all 6 Siquijor municipalities and 127 matched barangays by street, vicinity, and classification (residential, commercial, agricultural, industrial).',
    cebDescription:
      'Susiha ang 4,584 ka aktibong BIR zonal value kada metro kwadrado sa tanang 6 ka lungsod ug 127 ka barangay sa Siquijor pinaagi sa dalan, lugar, ug klasipikasyon sa yuta.',
    type: 'services',
    content:
      'bir zonal values land value real property valuation per sqm residential commercial agricultural industrial rdo 79 dumaguete capital gains estate tax amilyar yuta bettergov dataset 17 enrique villanueva larena lazi maria san juan siquijor',
  },
  {
    id: 'hub:/elections',
    url: '/elections',
    title: 'Siquijor Elections Archive (2001–2025) & Legislation in Congress',
    cebTitle:
      'Arkibo sa Piniliay sa Siquijor (2001–2025) ug mga Balaudnon sa Kongreso',
    description:
      'Explore 618 provincial and municipal election winners (2001–2025), 1,223 local candidate vote counts (2007–2025), 100 Siquijor House and Senate bills across 13 Congresses with PDF links, and APC dynasty/HDI historical context.',
    cebDescription:
      'Susiha ang 618 ka midaog sa piniliay (2001–2025), 1,223 ka ihap sa boto (2007–2025), 100 ka balaudnon sa Kongreso para sa Siquijor uban ang PDF, ug konteksto sa kasaysayan sa APC.',
    type: 'government',
    content:
      'elections halalan openhalalan piniliay eleksyon winners vote counts governor vice governor congressman mayor vice mayor councilor congress bills balaudnon house senate republic act political dynasty apc hdi poverty bettergov dataset 25 dataset 3 dataset 6 dataset 4 enrique villanueva larena lazi maria san juan siquijor',
  },
  {
    id: 'hub:/data?dataset=salaries',
    url: '/data?dataset=salaries',
    title: 'Siquijor salaries and allowances',
    cebTitle: 'Mga sweldo ug allowance sa Siquijor',
    description:
      'Compare provincial and municipal salary schedules, historical personnel spending and individual COA records.',
    cebDescription:
      'Itandi ang mga iskedyul sa sweldo sa probinsya ug unom ka lungsod ug susiha ang mga rekord sa COA.',
    type: 'tools',
    content:
      'COA ROSA salary salaries compensation allowances sweldo suweldo sahod bayad gross pay officials MSWD SSC SiSC Siquijor State College Metro Siquijor Water District BetterGov dataset 44 DBM salary grades governor vice mayor board councilor Enrique Villanueva Larena Lazi Maria San Juan Siquijor',
  },
  {
    id: 'hub:/updates',
    url: '/updates',
    title: 'Siquijor Updates & Public Advisories',
    cebTitle: 'Mga Bag-ong Balita ug Pahibalo sa Siquijor',
    description:
      'Latest verified Siquijor road closures, detours, PROSIELCO brownout notices, bus and ferry schedules, and local ordinances.',
    cebDescription:
      'Pinakabag-ong gisusi nga mga pahibalo sa Siquijor bahin sa dalan ug tulay, brownout, biyahe sa bus ug barko, ug ordinansa.',
    type: 'pages',
    content:
      'updates news balita pahibalo advisory recent newly added dumanhog bridge detour ceres bus prosielco brownout capilay spring park ordinance isla dilaab vivant diesel power plant bogo maria',
  },
  {
    id: 'hub:/map',
    url: '/map',
    title: 'Unified Siquijor Island Map',
    cebTitle: 'Hiniusa nga mapa sa Siquijor',
    description:
      'Combine hospitals, RHUs, police, fire stations, ports, Siquijor Airport (IQR), schools, waterways, banks & ATMs, cultural sites, DPWH projects, barangay boundaries, Points of Interest (OSM), Project NOAH hazards, and offline Siquijor OSM vector tiles on one map with Find Nearest GPS.',
    cebDescription:
      'Hiniusa nga mapa sa mga ospital, RHU, pulis, bombero, pantalan, tugpahanan, eskwelahan, mga suba, bangko ug ATM, kultura, proyekto sa DPWH, utlanan sa barangay, mga lugar (OSM POI), Project NOAH hazard overlay, ug offline vector tiles sa Siquijor.',
    type: 'tools',
    content:
      'unified island map nearest gps hospital rhu police fire port airport school waterfall river waterway poi places points of interest banks atm financial cultural heritage dpwh projects boundaries barangay offline vector pmtiles noah hazard overlay',
  },
  {
    id: 'hub:/places',
    url: '/places',
    title: 'Siquijor Points of Interest & Places Map',
    cebTitle: 'Mga Lugar ug Points of Interest sa Siquijor',
    description: `Explore ${poiSummary.metadata.featureCount.toLocaleString('en-PH')} mapped places across Siquijor (${poiSummary.metadata.osmFeatureCount.toLocaleString('en-PH')} OpenStreetMap amenities, shops, attractions, stays, and landmarks from BetterGov.ph Dataset 31 + ${poiSummary.metadata.localFeatureCount} community-submitted local overlay), with Find Nearest GPS and GeoJSON/CSV/JSON downloads.`,
    cebDescription: `Susiha ang ${poiSummary.metadata.featureCount.toLocaleString('en-PH')} ka lugar sa Siquijor (${poiSummary.metadata.osmFeatureCount.toLocaleString('en-PH')} gikan sa BetterGov.ph Dataset 31 / OpenStreetMap + ${poiSummary.metadata.localFeatureCount} lokal nga dugang sa komunidad), uban sa Find Nearest GPS ug ma-download nga datos.`,
    type: 'tools',
    content:
      'points of interest poi places mga lugar local overlay bettergov dataset 31 hotosm openstreetmap osm amenity shop tourism man_made radio radyo radio station fm broadcast media atm bank bangko pharmacy botika restaurant cafe fast food kan-anan hotel resort guest house hostel tulganan attraction viewpoint suroyanan dive centre bakery panaderya convenience tindahan fuel gas station gasolina pawnshop laundry hardware townhall barangay health station place of worship church bridge tulay pier lighthouse parola tower enrique villanueva larena lazi maria san juan siquijor geojson csv json',
  },
  {
    id: 'hub:/hazards',
    url: '/hazards',
    title: 'Project NOAH Natural Hazard Maps — Siquijor',
    cebTitle: 'Mapa sa Peligro sa Kinaiyahan (Project NOAH) — Siquijor',
    description:
      'Interactive Project NOAH landslide susceptibility and Storm Surge Advisory (SSA 1–4) vector maps for Siquijor, click-anywhere point hazard reports, 11,399 OSM building exposure analytics, flood dataset coverage notes, and facility/school screening.',
    cebDescription:
      'Interactive nga mapa sa Project NOAH alang sa landslide ug Storm Surge Advisory (SSA 1–4) sa Siquijor, pagsusi sa bisan asang dapit sa mapa, 11,399 ka OSM building exposure analysis, ug talaan sa mga pasilidad ug eskwelahan.',
    type: 'tools',
    content:
      'project noah hazard maps peligro katalagman landslide dahili debris flow storm surge daluyong ssa1 ssa2 ssa3 ssa4 flood baha buildings exposure 11399 dataset 40 up resilience institute dost pagasa nigs pmtiles port of lazi basac national high school enrique villanueva larena lazi maria san juan siquijor',
  },
  {
    id: 'hub:/typhoons',
    url: '/typhoons',
    title:
      'Historical Typhoon Tracks — Siquijor, Visayas & Philippines (1884–2026)',
    cebTitle:
      'Kasaysayan sa mga Agi sa Bagyo — Siquijor, Visayas ug Pilipinas (1884–2026)',
    description:
      'Interactive 142-year NOAA IBTrACS v04r01 tropical cyclone archive: 2,478 Philippines full tracks (147,173 fixes), 519 Visayas corridor storms, 77 within 100 km of Siquijor, 10 direct island crossings, 6-hourly playback, seasonality charts, cartographic posters, and GeoJSON/JSON/CSV downloads.',
    cebDescription:
      'Interactive nga 142-ka-tuig nga arkibo sa mga agi sa bagyo gikan sa NOAA IBTrACS v04r01: 2,478 ka track sa Pilipinas, 519 sa Visayas, 77 sulod sa 100 km sa Siquijor, 10 direktang pagtabok, playback, tsart, ug GeoJSON/JSON/CSV.',
    type: 'tools',
    content:
      'historical typhoon tracks tropical cyclone bagyo storm ibtracs noaa ncei gadm pagasa 1884 2026 philippines pilipinas pacific whole track visayas bohol sea direct crossing odette rai pablo bopha sendong washi basyang sanba penha agaton bolaven zoraida podul ambo neoguri atring susan nitang ike titang kate undang therese patsy mary vicky krovanh verbena koto yolanda haiyan ondoy ketsana amihan seasonality geojson csv',
  },
  {
    id: 'hub:/checklists',
    url: '/checklists',
    title: 'Interactive Service Checklists ("What to Bring")',
    cebTitle: 'Mga checklist sa serbisyo (Unsay dad-on)',
    description:
      'Checkable, printable requirement checklists for PSA, passport, LTO, business permits, Senior/PWD IDs, DSWD AICS, and clearances.',
    cebDescription:
      'Ma-tsek ug ma-print nga listahan sa mga kinahanglanon para sa PSA, pasaporte, LTO, permiso sa negosyo, Senior/PWD ID, ug AICS.',
    type: 'services',
    content:
      'checklist requirements bring psa birth certificate passport lto business permit dti bir senior pwd solo parent aics nbi police clearance amilyar rsbsa dumaguete',
  },
  {
    id: 'hub:/readiness',
    url: '/readiness',
    title: 'Typhoon & Sea-Travel Readiness Hub',
    cebTitle: 'Pagpangandam sa bagyo ug biyahe sa dagat',
    description:
      'Storm advisories (PAGASA & PCG), tap-to-call DRRMO/Coast Guard hotlines, port contacts, drainage map, and bilingual emergency go-bag checklist.',
    cebDescription:
      'Mga pahibalo sa bagyo (PAGASA ug PCG), hotline sa DRRMO ug Coast Guard, kontak sa pantalan, ug checklist sa emergency go-bag.',
    type: 'tools',
    content:
      'typhoon storm bagyo pagasa pcg coast guard sea travel suspension ferry cancellation evacuation go bag readiness emergency drrmo',
  },
  {
    id: 'hub:/verify',
    url: '/verify',
    title: 'Verify Siquijor Data & FOI Request Generator',
    cebTitle: 'Tabang sa pag-verify sa datos ug FOI generator',
    description:
      'See per-municipality data gaps (barangay officials, ordinances, fares, infrastructure) and generate public document request letters.',
    cebDescription:
      'Tan-awa ang mga kulang nga datos sa matag lungsod ug paghimo og sulat alang sa pagpangayo og publikong dokumento.',
    type: 'government',
    content:
      'verify volunteer data coverage gaps barangay officials ordinances foi public document request letter sangguniang bayan correction',
  },
  {
    id: 'hub:/essentials',
    url: '/essentials',
    title: 'Island Essentials & Utilities Hub',
    cebTitle: 'Mga batakang panginahanglan ug utility sa isla',
    description:
      'PROSIELCO electricity, Metro Siquijor Water District, mapped banks & ATMs (HOTOSM Dataset 34), public markets, hospitals, ports, and live OpenStreetMap searches for pharmacies, fuel, and Wi-Fi.',
    cebDescription:
      'PROSIELCO, Metro Siquijor Water District, mga bangko ug ATM (HOTOSM Dataset 34), merkado, ospital, pantalan, ug pagpangita sa OSM alang sa botika, gasolina, ug Wi-Fi.',
    type: 'services',
    content:
      'essentials utilities electricity prosielco water mswd atm bank bangko financial services dataset 34 pharmacy botika fuel gas station wifi coworking market',
  },
];

// Individual records from community.json (scholarships, TESDA, ordinances, infrastructure, fares, events, markets, officials)
const communityRecordEntries: SearchEntry[] = (
  Object.entries(communityData.listings) as Array<
    [
      keyof typeof communityData.listings,
      Array<{
        id: string;
        title: string;
        town: string | null;
        tag: string;
        en: string;
        ceb: string;
        courses?: string[];
        place?: string;
        asOf?: string;
      }>,
    ]
  >
).flatMap(([slug, items]) => {
  const page = pages[slug];
  if (!page) return [];
  return items.map(item => ({
    id: `community:${slug}:${item.id}`,
    url: `/${page.category}/${slug}?q=${encodeURIComponent(item.title)}`,
    title: `${item.title} (${page.title})`,
    cebTitle: `${item.title} (${page.cebTitle})`,
    description: item.en,
    cebDescription: item.ceb,
    type: 'tools' as const,
    municipality: item.town || undefined,
    content: [
      item.title,
      item.town,
      item.tag,
      item.en,
      item.ceb,
      item.place,
      item.asOf,
      ...(item.courses || []),
    ]
      .filter(Boolean)
      .join(' '),
  }));
});

const ferryRecordEntries: SearchEntry[] = communityData.ferries.map((f, i) => {
  const vessel = 'vessel' in f ? f.vessel : undefined;
  const via = 'via' in f ? f.via : undefined;
  const altPhone = 'altPhone' in f ? f.altPhone : undefined;
  const isSpecialBoard = 'mode' in f && f.mode === 'port-board-special';
  const singleDate = f.dates.length === 1 ? f.dates[0] : undefined;
  const sailingVessels =
    'sailings' in f && Array.isArray(f.sailings)
      ? (f.sailings as Array<{ vessel?: string }>)
          .map(s => s.vessel)
          .filter(Boolean)
      : [];
  const municipality =
    f.from === 'Larena' || f.to === 'Larena'
      ? 'Larena'
      : f.from === 'Siquijor' || f.to === 'Siquijor'
        ? 'Siquijor'
        : undefined;
  return {
    ferry: f,
    id: `ferry:${i}:${f.from}-${f.to}-${f.operator}${singleDate ? `-${singleDate}` : ''}`,
    url: `/services/tourism/ferries?from=${encodeURIComponent(f.from)}&to=${encodeURIComponent(f.to)}${singleDate ? `&date=${encodeURIComponent(singleDate)}` : ''}`,
    title: `${f.from} → ${f.to}${via ? ` (via ${via})` : ''} · ${f.operator}${vessel ? ` (${vessel})` : ''}${singleDate ? ` · ${singleDate}` : ''}`,
    cebTitle: `${f.from} → ${f.to}${via ? ` (agi sa ${via})` : ''} · ${f.operator}${vessel ? ` (${vessel})` : ''}${singleDate ? ` · ${singleDate}` : ''}`,
    description: `${isSpecialBoard ? 'Special holiday ferry schedule' : 'Ferry schedule'} (${f.times.length} listed departure${f.times.length === 1 ? '' : 's'}): ${f.times.map(formatTime).join(', ')}${f.phone ? ` · ${f.phone}` : ''}`,
    cebDescription: `${isSpecialBoard ? 'Espesyal nga holiday nga iskedyul sa barko' : 'Iskedyul sa barko'} (${f.times.length} ka biyahe): ${f.times.map(formatTime).join(', ')}${f.phone ? ` · ${f.phone}` : ''}`,
    type: 'tools' as const,
    municipality,
    content: [
      'ferry barko port shipping',
      isSpecialBoard
        ? 'special holiday schedule new year bag-ong tuig january 1 2027'
        : undefined,
      f.from,
      f.to,
      via,
      f.operator,
      vessel,
      ...sailingVessels,
      f.phone,
      f.phone?.replace(/\D/g, ''),
      altPhone,
      altPhone?.replace(/\D/g, ''),
      ...f.dates,
      ...f.times,
    ]
      .filter(Boolean)
      .join(' '),
  };
});

const ferryAdvisoryEntries: SearchEntry[] = (
  communityData.ferryAdvisories || []
).map(adv => {
  const firstPort = adv.ports[0];
  const firstDate = adv.dates[0];
  const params = new URLSearchParams();
  if (firstPort) params.set('from', firstPort);
  if (firstDate) params.set('date', firstDate);
  const times =
    'times' in adv && Array.isArray(adv.times)
      ? adv.times
      : 'time' in adv && typeof adv.time === 'string' && adv.time
        ? [adv.time]
        : [];
  const counterparts =
    'counterpartPorts' in adv && Array.isArray(adv.counterpartPorts)
      ? adv.counterpartPorts
      : [];
  return {
    noticeDates: adv.dates,
    id: `ferry-advisory:${adv.id}`,
    url: `/services/tourism/ferries${params.toString() ? `?${params.toString()}` : ''}`,
    title: `${adv.advisoryNumber} · ${adv.vessel} (${adv.route})`,
    cebTitle: `${adv.advisoryNumber} · ${adv.vessel} (${adv.route})`,
    description: adv.en,
    cebDescription: adv.ceb,
    type: 'tools' as const,
    municipality: adv.ports.length === 1 ? adv.ports[0] : undefined,
    content: [
      'ferry barko port shipping advisory cancelled cancellation coast guard pcg',
      adv.advisoryNumber,
      adv.issuer,
      adv.signatory,
      adv.operator,
      adv.vessel,
      adv.route,
      ...adv.ports,
      ...counterparts,
      ...adv.dates,
      ...times,
      adv.operatorPhone,
      adv.operatorPhone?.replace(/\D/g, ''),
      adv.issuerPhone,
      adv.issuerPhone?.replace(/\D/g, ''),
      adv.en,
      adv.ceb,
    ]
      .filter(Boolean)
      .join(' '),
  };
});

const rollingCargoEntries: SearchEntry[] = (
  communityData.rollingCargo || []
).map(tariff => ({
  id: `rolling-cargo:${tariff.id}`,
  url: '/services/tourism/ferries#lite-ferry-ten-rates',
  title: `${tariff.vessel} — Passage Promo & Rolling Cargo Rates (Port of Larena)`,
  cebTitle: `${tariff.vessel} — Christmas Promo Plete ug Taripa sa Rolling Cargo (Port of Larena)`,
  description: `As of ${tariff.asOf} · ${tariff.operator} (${tariff.phone}) · 16 vehicle classes for Larena↔Plaridel, Larena↔Tagbilaran & Larena↔Cebu, plus Tagbilaran–Larena–Plaridel reduced passage fares.`,
  cebDescription: `Sukad ${tariff.asOf} · ${tariff.operator} (${tariff.phone}) · 16 ka klase sa sakyanan alang sa Larena↔Plaridel, Larena↔Tagbilaran ug Larena↔Cebu, ug gipakunhorang Christmas Promo nga plete.`,
  type: 'tools' as const,
  municipality: 'Larena',
  content: [
    'rolling cargo roro vehicle tariff passage promo christmas promo doc stamp',
    tariff.operator,
    tariff.vessel,
    tariff.phone,
    tariff.phone.replace(/\D/g, ''),
    tariff.ppaPhone,
    tariff.ppaPhone?.replace(/\D/g, ''),
    'larena plaridel tagbilaran cebu standard class tourist class',
    ...tariff.rows.flatMap(r => [r.vehicle, r.category]),
  ]
    .filter(Boolean)
    .join(' '),
}));

const facilityEntries: SearchEntry[] = facilitiesData.facilities.map(f => {
  const path =
    f.kind === 'hospital'
      ? `/services/health/hospitals?municipality=${encodeURIComponent(f.municipality)}`
      : f.kind === 'police-station'
        ? `/services/public-safety/police-stations?municipality=${encodeURIComponent(f.municipality)}`
        : `/gateways?municipality=${encodeURIComponent(f.municipality)}`;
  return {
    id: `facility:${f.id}`,
    url: path,
    title: f.name,
    description: `${f.address || f.municipality} · ${f.contacts.map(c => c.value).join(' · ')}`,
    type: 'facilities' as const,
    municipality: f.municipality,
    content: [
      f.name,
      f.kind,
      f.municipality,
      f.barangay,
      f.address,
      ...f.contacts.map(c => c.value),
    ]
      .filter(Boolean)
      .join(' '),
  };
});

const collegeEntries: SearchEntry[] = collegesData.colleges.map(c => ({
  id: `college:${c.id}`,
  url: `/services/education/colleges`,
  title: c.name,
  description: `${c.sector} higher education in ${c.municipality} · ${c.address || ''}`,
  type: 'schools' as const,
  municipality: c.municipality,
  content: [
    c.name,
    c.shortName,
    c.sector,
    c.municipality,
    c.address,
    ...(c.programs || []).map(p =>
      typeof p === 'string' ? p : (p as { name?: string }).name || ''
    ),
  ]
    .filter(Boolean)
    .join(' '),
}));

const officeEntries: SearchEntry[] = officesData.offices.map(o => {
  const facebook =
    'facebook' in o && typeof o.facebook === 'string' ? o.facebook : null;
  const hours = 'hours' in o && typeof o.hours === 'string' ? o.hours : null;
  return {
    id: `office:${o.id}`,
    url: `/data?dataset=offices&q=${encodeURIComponent(o.office)}`,
    title: o.office,
    description: [
      o.scope,
      o.address,
      hours,
      ...o.phones,
      o.email,
      facebook ? 'Facebook page' : null,
    ]
      .filter(Boolean)
      .join(' · '),
    type: 'offices' as const,
    municipality: MUNICIPALITIES.find(m =>
      `${o.scope} ${o.office}`.toLowerCase().includes(m.toLowerCase())
    ),
    content: [
      o.office,
      o.scope,
      o.address,
      hours,
      o.official,
      ...o.phones,
      o.email,
      facebook ? `facebook ${facebook}` : null,
    ]
      .filter(Boolean)
      .join(' '),
  };
});

const typedSchoolEntries: SearchEntry[] = schoolEntries.map((s, idx) => ({
  id: `school:${idx}:${s.url}`,
  ...s,
  type: 'schools',
}));

const barangayEntries: SearchEntry[] = census.municipalities.flatMap(m =>
  m.barangays.map(b => ({
    id: `brgy:${b.psgc}`,
    url: `/barangays?barangay=${encodeURIComponent(b.psgc)}`,
    title: `Barangay ${b.name}, ${m.name}`,
    description: `${b.classification} barangay in ${m.name} · 2024 population: ${b.population.toLocaleString('en-PH')} · PSGC ${b.psgc}`,
    type: 'barangays' as const,
    municipality: m.name,
    content: `${b.name} ${m.name} barangay ${b.classification} ${b.psgc}`,
  }))
);

const hotlineEntries: SearchEntry[] = hotlinesData.municipalDirectories.map(
  m => ({
    id: `hotline:${m.municipality}`,
    url: `/hotlines?municipality=${encodeURIComponent(m.municipality)}`,
    title: `${m.municipality} Emergency Hotlines`,
    cebTitle: `Mga hotline sa emerhensiya sa ${m.municipality}`,
    description: m.entries.map(e => e.office).join(' · '),
    type: 'hotlines' as const,
    municipality: m.municipality,
    content: [
      m.municipality,
      'hotline emergency 911 fire police coast guard rhu mdrrmo',
      ...m.entries.flatMap(e => [e.office, ...e.contactNumbers]),
    ].join(' '),
  })
);

const updateRecordEntries: SearchEntry[] = ALL_UPDATES.map(u => ({
  update: u,
  id: `update:${u.id}`,
  url: `/updates#${u.id}`,
  title: u.title,
  cebTitle: u.cebTitle,
  description: u.summary,
  cebDescription: u.cebSummary,
  type: 'pages' as const,
  municipality: u.towns.length === 1 ? u.towns[0] : undefined,
  content: [
    'updates news balita pahibalo advisory',
    u.category,
    u.publishedAt,
    u.effectiveDate,
    u.sourceName,
    ...u.towns,
    ...(u.highlights || []).flatMap(h => [h.en, h.ceb]),
  ]
    .filter(Boolean)
    .join(' '),
}));

const municipalPortalEntries: SearchEntry[] = MUNICIPAL_PORTALS.map(portal => ({
  id: `municipal-portal:${portal.slug}`,
  url: `/government/municipalities/${portal.slug}#municipal-portal`,
  title: `${portal.name} — ${portal.municipality} Community Municipal Portal`,
  cebTitle: `${portal.name} — Lokal nga Civic Portal sa ${portal.municipality}`,
  description: portal.summary.en,
  cebDescription: portal.summary.ceb,
  type: 'government' as const,
  municipality: portal.municipality,
  content: [
    portal.name,
    portal.municipality,
    portal.displayHost,
    portal.url,
    portal.repositoryUrl,
    portal.maintainer,
    portal.maintainerHandle,
    'municipal portal civic portal better local gov community open source',
    ...portal.sections.flatMap(s => [s.label.en, s.label.ceb]),
  ].join(' '),
}));

const localPoiEntries: SearchEntry[] = (localPoiData.places || []).map(
  place => {
    const tagEntries = Object.entries(place.tags || {}).filter(([, v]) =>
      Boolean(v)
    ) as Array<[string, string]>;
    const tagValues = tagEntries.map(([, v]) => v);
    const primaryTag = tagEntries[0];
    const subtypeLabelEn = primaryTag
      ? primaryTag[1] === 'radio_station'
        ? 'Radio Station'
        : primaryTag[1]
            .replaceAll('_', ' ')
            .replace(/\b\w/g, c => c.toUpperCase())
      : null;
    const subtypeLabelCeb = primaryTag
      ? primaryTag[1] === 'radio_station'
        ? 'Estasyon sa Radyo'
        : subtypeLabelEn
      : null;
    const titleSuffixEn = [place.frequency, subtypeLabelEn]
      .filter(Boolean)
      .join(' · ');
    const titleSuffixCeb = [place.frequency, subtypeLabelCeb]
      .filter(Boolean)
      .join(' · ');
    const detailSummaryEn = [
      place.frequency,
      place.address,
      place.landmark ? `Landmark: ${place.landmark}` : null,
    ]
      .filter(Boolean)
      .join(' · ');
    const detailSummaryCeb = [
      place.frequency,
      place.address,
      place.landmark ? `Ilhanan: ${place.landmark}` : null,
    ]
      .filter(Boolean)
      .join(' · ');
    return {
      id: `poi-local:${place.id}`,
      url: `/places?q=${encodeURIComponent(place.name)}`,
      title: titleSuffixEn ? `${place.name} (${titleSuffixEn})` : place.name,
      cebTitle: titleSuffixCeb
        ? `${place.name} (${titleSuffixCeb})`
        : place.name,
      description: `${detailSummaryEn || `${place.barangay ? `${place.barangay}, ` : ''}${place.municipality}`} · Local Points of Interest overlay`,
      cebDescription: `${detailSummaryCeb || `${place.barangay ? `${place.barangay}, ` : ''}${place.municipality}`} · Lokal nga dugang sa Points of Interest`,
      type: 'facilities' as const,
      municipality: place.municipality,
      content: [
        place.name,
        place.municipality,
        place.barangay,
        place.address,
        place.landmark,
        place.frequency,
        place.plusCode,
        place.sourceLabel,
        place.note,
        'points of interest poi places mga lugar local overlay community submitted radio radyo fm mhz',
        ...tagValues,
        ...(place.details || []).flatMap(d => [d.labelEn, d.labelCeb, d.value]),
      ]
        .filter(Boolean)
        .join(' '),
    };
  }
);

export const ALL_SEARCH_ENTRIES: SearchEntry[] = [
  ...hubEntries,
  ...municipalPortalEntries,
  ...updateRecordEntries,
  ...documentEntries,
  ...hotlineEntries,
  ...facilityEntries,
  ...localPoiEntries,
  ...collegeEntries,
  ...ferryAdvisoryEntries,
  ...rollingCargoEntries,
  ...ferryRecordEntries,
  ...communityRecordEntries,
  ...officeEntries,
  ...typedSchoolEntries,
  ...barangayEntries,
];

const portNames = [
  ...new Set(communityData.ferries.flatMap(f => [f.from, f.to])),
];
const filler = new Set([
  'to',
  'from',
  'pa',
  'padulong',
  'paingon',
  'gikan',
  'sa',
  'ang',
  'og',
  'ug',
  'nga',
  'na',
  'the',
  'for',
  'of',
  'is',
  'on',
  'a',
  'at',
]);
const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\d:-]+/gu, ' ')
    .trim();

// Fold both languages once when search loads, including accented place names.
const searchable = ALL_SEARCH_ENTRIES.map(entry => ({
  entry,
  text: normalize(
    [
      entry.title,
      entry.cebTitle,
      entry.description,
      entry.cebDescription,
      entry.content,
    ].join(' ')
  ),
}));

function ferryQuery(tokens: string[], today: string) {
  const ports = tokens.flatMap((word, index) => {
    const port = portNames.find(
      p =>
        p.toLowerCase() === word ||
        (word === 'cebu' && p === 'Cebu City') ||
        (word === 'tagbi' && p === 'Tagbilaran')
    );
    return port ? [{ port, index }] : [];
  });
  const requested = tokens.some(w =>
    ['barko', 'ferry', 'ferries', 'roro'].includes(w)
  );
  if (!requested && ports.length !== 2) return null;
  const custom = tokens.find(isDay);
  const tomorrow = tokens.some(w => w === 'tomorrow' || w === 'ugma');
  const dated =
    !!custom || tomorrow || tokens.some(w => w === 'today' || w === 'karon');
  const date = custom || (tomorrow ? shiftDay(today, 1) : today);
  const [one, two] = ports;
  const source =
    one &&
    tokens
      .slice(Math.max(0, one.index - 2), one.index)
      .some(t => ['from', 'gikan'].includes(t));
  const reverse =
    two &&
    tokens
      .slice(one.index + 1, two.index)
      .some(t => ['from', 'gikan'].includes(t));
  const from = two ? (reverse ? two.port : one.port) : source ? one.port : '';
  const to = two
    ? reverse
      ? one.port
      : two.port
    : !source && one
      ? one.port
      : '';
  // Don't discard a named operator, place or other specific keyword.
  const simple = tokens.every(
    (w, i) =>
      ports.some(p => p.index === i) ||
      filler.has(w) ||
      w === custom ||
      [
        'barko',
        'ferry',
        'ferries',
        'roro',
        'schedule',
        'schedules',
        'iskedyul',
        'biyahe',
        'tomorrow',
        'ugma',
        'today',
        'karon',
        'city',
        'next',
        'sunod',
        'trip',
        'trips',
        'when',
        'kanus-a',
      ].includes(w)
  );
  return { from, to, date, dated, simple };
}

export function runPortalSearch({
  query,
  typeFilter = '',
  municipality = '',
  bisaya = false,
  now = Date.now(),
}: {
  query: string;
  typeFilter?: string;
  municipality?: string;
  bisaya?: boolean;
  now?: number;
}): SearchEntry[] {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (!tokens.length && !typeFilter && !municipality) return [];
  const today = manilaDay(now);
  const journey = ferryQuery(tokens, today);
  const date = journey?.date || tokens.find(isDay) || today;
  const tripSearch =
    journey?.simple && (journey.dated || journey.from || journey.to);
  const terms = tokens.filter(
    w =>
      !filler.has(w) &&
      !(
        journey?.dated &&
        ['today', 'karon', 'tomorrow', 'ugma', date].includes(w)
      )
  );
  const words = terms.length ? terms : tokens;
  const powerQuery = tokens.some(w =>
    [
      'brownout',
      'brownouts',
      'blackout',
      'kuryente',
      'outage',
      'prosielco',
    ].includes(w)
  );
  const town =
    MUNICIPALITIES.find(t =>
      (' ' + tokens.join(' ') + ' ').includes(' ' + t.toLowerCase() + ' ')
    ) || municipality;

  const ranked: { result: SearchEntry; score: number }[] = [];
  for (const { entry: e, text: haystack } of searchable) {
    if (typeFilter && e.type !== typeFilter) continue;
    const title = bisaya && e.cebTitle ? e.cebTitle : e.title;
    const description =
      bisaya && e.cebDescription ? e.cebDescription : e.description;
    if (
      municipality &&
      (e.municipality
        ? e.municipality !== municipality
        : !haystack.includes(municipality.toLowerCase()))
    )
      continue;
    if (
      e.ferry &&
      (e.ferry.dates.length ||
        journey?.dated ||
        e.ferry.mode === 'port-board') &&
      !listedOn(e.ferry, date)
    )
      continue;
    if (e.noticeDates && !e.noticeDates.includes(date)) continue;
    if (tripSearch) {
      if (
        !e.ferry ||
        (journey.from && journey.from !== e.ferry.from) ||
        (journey.to && journey.to !== e.ferry.to)
      )
        continue;
    } else if (
      !words.every(
        w =>
          haystack.includes(w) ||
          (Object.hasOwn(QUERY_ALIASES, w) &&
            QUERY_ALIASES[w].some(a => haystack.includes(a)))
      )
    )
      continue;

    const lower = normalize(title);
    let score = words.reduce(
      (n, w) =>
        n +
        (lower === w
          ? 30
          : lower.includes(w)
            ? 10
            : haystack.includes(w)
              ? 3
              : 0),
      0
    );
    if (['hotlines', 'tools', 'services'].includes(e.type)) score += 2;
    if (e.municipality && e.municipality === town) score += 4;
    let prefix = '';
    if (e.update && advisoryPeriod(e.update, now) === 'past') {
      score -= 40;
      prefix = periodLabel(e.update, now, bisaya) + ' · ';
    }
    ranked.push({
      result: {
        ...e,
        title: prefix + title,
        description,
        url:
          e.ferry && (journey?.dated || e.ferry.dates.length)
            ? routeUrl(e.ferry, date)
            : e.url,
      },
      score,
    });
  }
  const results = ranked.sort((a, b) => b.score - a.score).map(h => h.result);
  if (!typeFilter || typeFilter === 'tools') {
    let direct: SearchEntry | undefined;
    if (
      journey?.simple &&
      (!municipality ||
        (!journey.from && !journey.to) ||
        [journey.from, journey.to].includes(municipality))
    ) {
      const { from, to } = journey;
      const direction =
        from && to
          ? from + ' → ' + to
          : from
            ? (bisaya ? 'Gikan sa ' : 'From ') + from
            : to
              ? (bisaya ? 'Padulong sa ' : 'To ') + to
              : '';
      direct = {
        id: 'direct:ferries',
        type: 'tools',
        content: '',
        url: routeUrl(journey, date),
        title: [
          bisaya ? pages.ferries.cebTitle : pages.ferries.title,
          direction,
          formatIsoDate(date, bisaya),
        ]
          .filter(Boolean)
          .join(' · '),
        description: bisaya
          ? 'Susiha ang mga biyahe ug pahibalo sa gipiling petsa.'
          : 'Check listed departures and notices for this date.',
      };
    } else if (powerQuery && (!municipality || municipality === town)) {
      direct = {
        id: 'direct:power',
        type: 'tools',
        content: '',
        url:
          '/services/citizen-services/brownouts' +
          (town ? '?town=' + encodeURIComponent(town) : ''),
        title:
          (bisaya ? pages.brownouts.cebTitle : pages.brownouts.title) +
          (town ? ' · ' + town : ''),
        description: bisaya
          ? pages.brownouts.cebDescription
          : pages.brownouts.description,
      };
    }
    if (direct) {
      const path = direct.url.split('?')[0];
      return [direct, ...results.filter(r => r.url !== path)];
    }
  }
  return results;
}
