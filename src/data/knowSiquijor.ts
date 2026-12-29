import census from '../../data/records/census.json';

export interface BilingualText {
  en: string;
  ceb: string;
}

export interface IslandHighlight {
  id: string;
  value: BilingualText;
  label: BilingualText;
  detail: BilingualText;
}

export interface EtymologyItem {
  name: string;
  meaning: BilingualText;
  story: BilingualText;
}

export interface TimelineMilestone {
  year: string;
  title: BilingualText;
  detail: BilingualText;
}

export interface IslandFact {
  id: string;
  icon:
    | 'map-pin'
    | 'ruler'
    | 'users'
    | 'landmark'
    | 'building'
    | 'languages'
    | 'coins'
    | 'clock'
    | 'thermometer'
    | 'sun'
    | 'mountain'
    | 'plane';
  label: BilingualText;
  value: BilingualText;
  note?: BilingualText;
}

export interface VisitorReminder {
  id: string;
  icon: 'recycle' | 'traffic' | 'no-smoking' | 'shield' | 'shirt';
  title: BilingualText;
  detail: BilingualText;
}

export interface MunicipalityProfile {
  slug: string;
  name: string;
  badge: BilingualText;
  formerName: BilingualText;
  areaSqKm: string;
  population2020: number;
  population2024: number;
  barangayCount: number;
  summary: BilingualText;
  culturalHighlight: BilingualText;
  culturalSchedule: BilingualText;
}

const censusBySlug = new Map(census.municipalities.map(m => [m.slug, m]));

function getCensusTown(slug: string) {
  const match = censusBySlug.get(slug);
  if (!match) {
    throw new Error(`Missing census record for municipality slug: ${slug}`);
  }
  return match;
}

export const KNOW_SIQUIJOR_SOURCE = {
  title: 'Provincial Tourism Office — About Siquijor',
  url: 'https://siquijorprovince.com/about-siquijor/',
  phone: '0935 055 9866',
  phoneHref: 'tel:09350559866',
  emails: [
    'provinceofsiquitour@gmail.com',
    'tsiq.desk@gmail.com',
    'tsiq.mail@gmail.com',
  ],
} as const;

export const ISLAND_HIGHLIGHTS: IslandHighlight[] = [
  {
    id: 'area',
    value: { en: '343.50 km²', ceb: '343.50 km²' },
    label: { en: 'Land area', ceb: 'Gidak-on sa yuta' },
    detail: {
      en: '3rd smallest province in the Philippines',
      ceb: 'Ika-3 nga kinagamyan nga probinsya sa Pilipinas',
    },
  },
  {
    id: 'population',
    value: {
      en: census.province.population.toLocaleString('en-PH'),
      ceb: census.province.population.toLocaleString('en-PH'),
    },
    label: { en: 'Residents (2024 PSA)', ceb: 'Mga molupyo (2024 PSA)' },
    detail: {
      en: `${census.province.municipalityCount} municipalities · ${census.province.barangayCount} barangays`,
      ceb: `${census.province.municipalityCount} ka lungsod · ${census.province.barangayCount} ka barangay`,
    },
  },
  {
    id: 'peak',
    value: { en: '557 m', ceb: '557 m' },
    label: { en: 'Mt. Bandilaan peak', ceb: 'Kinatas-an sa Mt. Bandilaan' },
    detail: {
      en: 'Tropical island · ~28°C average temperature',
      ceb: 'Tropikal nga isla · ~28°C kasagarang kainiton',
    },
  },
  {
    id: 'provincehood',
    value: { en: '17 Sept 1971', ceb: '17 Sept 1971' },
    label: { en: 'Provincehood Day', ceb: 'Adlaw sa Probinsya' },
    detail: {
      en: 'Created via RA 6396 · Capital moved in 1972',
      ceb: 'Gihimong probinsya ubos sa RA 6396',
    },
  },
];

export const ISLAND_ETYMOLOGIES: EtymologyItem[] = [
  {
    name: 'Isla de Fuego',
    meaning: { en: '“Island of Fire”', ceb: '“Isla sa Kalayo”' },
    story: {
      en: 'Spanish explorers of the 1565 Legazpi Expedition saw the island glowing at night from fireflies swarming its molave trees.',
      ceb: 'Gitawag kini sa mga Kastila niadtong 1565 tungod sa daghang aninipot nga nagpasiga sa mga kahoy nga tugas matag gabii.',
    },
  },
  {
    name: 'Katugasan',
    meaning: { en: 'Land of Molave trees', ceb: 'Yuta sa mga Tugas' },
    story: {
      en: 'Early islanders named Siquijor after the dense molave (“tugas”) forests covering its hills.',
      ceb: 'Ang karaang ngalan gikan sa daghang kahoy nga tugas nga mitabon sa kabukiran sa isla.',
    },
  },
  {
    name: 'King Kihod / “Sequor”',
    meaning: { en: 'Origin of the name', ceb: 'Sinugdanan sa ngalan' },
    story: {
      en: 'Local lore traces the name to a legendary “King Kihod,” or to a sailing priest who told Bohol locals “Sequor” (“to follow the waves”).',
      ceb: 'May mga sugilanon nga nagsubay sa ngalan ngadto kang “Haring Kihod” o sa pari nga mitubag og “Sequor” (“pagsunod sa mga balod”).',
    },
  },
];

export const HISTORY_TIMELINE: TimelineMilestone[] = [
  {
    year: '1565',
    title: {
      en: 'Spanish expedition charts “Isla de Fuego”',
      ceb: 'Nakaplagan sa ekspedisyon isip “Isla de Fuego”',
    },
    detail: {
      en: 'Esteban Rodriguez and Juan Aguirre of the Legazpi Expedition sighted the island, lit at night by swarms of fireflies in its molave trees.',
      ceb: 'Nakita nilang Esteban Rodriguez ug Juan Aguirre sa Legazpi Expedition ang isla nga gisigaan sa mga aninipot sa gabii.',
    },
  },
  {
    year: '1783',
    title: {
      en: 'First parish established in Siquijor town',
      ceb: 'Unang parokya gitukod sa lungsod sa Siquijor',
    },
    detail: {
      en: 'Siquijor became the island’s first parish under secular clergy.',
      ceb: 'Nahimong unang parokya sa isla ang Siquijor ubos sa pagdumala sa sekular nga kaparian.',
    },
  },
  {
    year: '1783–1877',
    title: {
      en: 'Early parishes founded across the island',
      ceb: 'Pagtukod sa mga karaang parokya sa isla',
    },
    detail: {
      en: 'Augustinian and Recollect priests founded the parishes of Canoan (Larena), Tigbawan (Lazi), Makalipay (San Juan), and Cangmeniac (Maria).',
      ceb: 'Gitukod sa mga paring Agustino ug Rekoleto ang mga parokya sa Canoan (Larena), Tigbawan (Lazi), Makalipay (San Juan), ug Cangmeniac (Maria).',
    },
  },
  {
    year: '1854–1901',
    title: {
      en: 'From Bohol to Negros Oriental sub-province',
      ceb: 'Gikan sa Bohol ngadto sa sub-probinsya sa Negros Oriental',
    },
    detail: {
      en: 'Administered under Bohol (1854–1892), joined Negros Oriental in 1892, and became its sub-province in 1901.',
      ceb: 'Gidumala ubos sa Bohol (1854–1892), nahimong kabahin sa Negros Oriental niadtong 1892, ug sub-probinsya niini sa 1901.',
    },
  },
  {
    year: '1971',
    title: {
      en: 'Independent province under RA 6396',
      ceb: 'Nahimong independenteng probinsya (RA 6396)',
    },
    detail: {
      en: 'Created on 17 September 1971 by Republic Act No. 6396, with Larena serving as its first provincial capital.',
      ceb: 'Gitukod niadtong 17 Septiyembre 1971 pinaagi sa Republic Act No. 6396, diin ang Larena ang unang kapitolyo.',
    },
  },
  {
    year: '1972',
    title: {
      en: 'Capital transferred to Siquijor town',
      ceb: 'Gibalhin ang kapitolyo sa lungsod sa Siquijor',
    },
    detail: {
      en: 'Proclamation No. 1075 moved the provincial seat to Siquijor town. Today Siquijor is grouped under the Negros Island Region (PSA PSGC 1806100000).',
      ceb: 'Gibalhin sa Proclamation No. 1075 ang kapitolyo ngadto sa lungsod sa Siquijor. Karon kabahin kini sa Negros Island Region (PSA PSGC 1806100000).',
    },
  },
];

export const ISLAND_FACTS: IslandFact[] = [
  {
    id: 'region',
    icon: 'map-pin',
    label: { en: 'Region', ceb: 'Rehiyon' },
    value: {
      en: 'Negros Island Region (NIR)',
      ceb: 'Negros Island Region (NIR)',
    },
    note: {
      en: 'PSA PSGC 1806100000 · formerly Central Visayas (Region VII) on the 2023 PTO page',
      ceb: 'PSA PSGC 1806100000 · kanhi Central Visayas (Rehiyon VII) sa 2023 PTO website',
    },
  },
  {
    id: 'area',
    icon: 'ruler',
    label: { en: 'Land area', ceb: 'Gidak-on sa yuta' },
    value: {
      en: '343.50 sq. km',
      ceb: '343.50 sq. km',
    },
    note: {
      en: 'Third smallest province in the Philippines',
      ceb: 'Ika-tulo nga kinagamyan nga probinsya sa Pilipinas',
    },
  },
  {
    id: 'population',
    icon: 'users',
    label: { en: 'Population', ceb: 'Populasyon' },
    value: {
      en: `${census.province.population.toLocaleString('en-PH')} (2024 PSA POPCEN)`,
      ceb: `${census.province.population.toLocaleString('en-PH')} (2024 PSA POPCEN)`,
    },
    note: {
      en: 'Up from 103,395 in the 2020 PSA Census cited on siquijorprovince.com',
      ceb: 'Gikan sa 103,395 sa 2020 PSA Census nga nakalista sa siquijorprovince.com',
    },
  },
  {
    id: 'capital',
    icon: 'landmark',
    label: { en: 'Capital town', ceb: 'Kapitolyo nga lungsod' },
    value: { en: 'Siquijor, Siquijor', ceb: 'Siquijor, Siquijor' },
    note: {
      en: 'Transferred from Larena in 1972 (Proclamation No. 1075)',
      ceb: 'Gibalhin gikan sa Larena niadtong 1972 (Proclamation No. 1075)',
    },
  },
  {
    id: 'divisions',
    icon: 'building',
    label: { en: 'Towns & barangays', ceb: 'Mga lungsod ug barangay' },
    value: {
      en: `${census.province.municipalityCount} municipalities · ${census.province.barangayCount} barangays`,
      ceb: `${census.province.municipalityCount} ka lungsod · ${census.province.barangayCount} ka barangay`,
    },
  },
  {
    id: 'languages',
    icon: 'languages',
    label: { en: 'Languages', ceb: 'Mga pinulongan' },
    value: {
      en: 'Cebuano (Bisaya), Tagalog & English',
      ceb: 'Cebuano (Bisaya), Tagalog ug English',
    },
    note: {
      en: 'Cebuano is the main language; Tagalog and English are widely spoken',
      ceb: 'Cebuano ang panguna nga pinulongan; kaylap sab ang Tagalog ug English',
    },
  },
  {
    id: 'currency',
    icon: 'coins',
    label: { en: 'Currency', ceb: 'Salapi' },
    value: {
      en: 'Philippine Peso (₱)',
      ceb: 'Philippine Peso (₱)',
    },
    note: {
      en: 'US Dollar recognized; transact only with authorized money changers',
      ceb: 'Gidawat ang US Dollar sa mga awtorisadong money changer lamang',
    },
  },
  {
    id: 'timezone',
    icon: 'clock',
    label: { en: 'Time zone', ceb: 'Time zone' },
    value: {
      en: 'Philippine Time (PHT · UTC+08:00)',
      ceb: 'Philippine Time (PHT · UTC+08:00)',
    },
  },
  {
    id: 'temperature',
    icon: 'thermometer',
    label: { en: 'Average temperature', ceb: 'Kasagarang kainiton' },
    value: { en: '28°C', ceb: '28°C' },
    note: {
      en: 'Warm tropical island climate year-round',
      ceb: 'Init ug tropikal nga klima sa tibuok tuig',
    },
  },
  {
    id: 'climate',
    icon: 'sun',
    label: {
      en: 'Seasons & best time to visit',
      ceb: 'Klima ug labing maayong panahon',
    },
    value: {
      en: 'Dry: Nov–May · Wet: Jun–Oct',
      ceb: 'Ting-init: Nob–Mayo · Ting-ulan: Hun–Okt',
    },
    note: {
      en: 'Best visitor season is December to May (weather can vary due to climate change)',
      ceb: 'Labing maayong mobisita gikan Disyembre hangtod Mayo (posibleng mag-usab ang panahon)',
    },
  },
  {
    id: 'topography',
    icon: 'mountain',
    label: { en: 'Topography', ceb: 'Porma sa yuta' },
    value: {
      en: 'Coastal plains & Mt. Bandilaan (557 m)',
      ceb: 'Baybayon ug Mt. Bandilaan (557 m)',
    },
    note: {
      en: 'Towns sit on narrow coastal plains and deltas; interior is hilly and mountainous',
      ceb: 'Ang mga lungsod anaa sa daplin sa baybayon ug bukiron ang tunga-tunga sa isla',
    },
  },
  {
    id: 'arrivals',
    icon: 'plane',
    label: { en: 'Visitor arrivals (2019 PTO)', ceb: 'Mga bisita (2019 PTO)' },
    value: {
      en: '168,366 total arrivals',
      ceb: '168,366 ka bisita',
    },
    note: {
      en: '85,713 foreign (51%) · 82,653 domestic (49%) as of 2019',
      ceb: '85,713 langyaw (51%) · 82,653 lokal (49%) niadtong 2019',
    },
  },
];

export const MUNICIPALITY_PROFILES: MunicipalityProfile[] = [
  {
    slug: 'siquijor',
    name: 'Siquijor',
    badge: { en: 'Capital Town', ceb: 'Kapitolyo' },
    formerName: {
      en: 'First parish (1783) · Capital since 1972',
      ceb: 'Unang parokya (1783) · Kapitolyo sukad 1972',
    },
    areaSqKm: '90.70',
    population2020: 28915,
    population2024: getCensusTown('siquijor').population,
    barangayCount: getCensusTown('siquijor').barangayCount,
    summary: {
      en: 'Southwest capital town bounded by Tañon Strait and the island’s main tourist gateway via Siquijor Port, where ships and fast crafts from Dumaguete anchor. Local shops offer assorted pastries and native gift items.',
      ceb: 'Kapitolyo sa habagatan-kasadpang bahin ug pangunang agianan sa mga bisita pinaagi sa Port of Siquijor diin modunggo ang mga barko ug fast craft gikan sa Dumaguete.',
    },
    culturalHighlight: {
      en: 'Dilaab Festival (“Fire Festival”) & St. Francis of Assisi Fiesta',
      ceb: 'Dilaab Festival (“Fire Festival”) ug Pista ni San Francisco de Asis',
    },
    culturalSchedule: { en: '4 October', ceb: '4 Oktubre' },
  },
  {
    slug: 'san-juan',
    name: 'San Juan',
    badge: { en: 'Tourism Center', ceb: 'Sentro sa Turismo' },
    formerName: {
      en: 'Formerly Capilay · Municipality since 6 Nov 1863',
      ceb: 'Kanhi Capilay · Nahimong lungsod niadtong 6 Nob 1863',
    },
    areaSqKm: '44.37',
    population2020: 16363,
    population2024: getCensusTown('san-juan').population,
    barangayCount: getCensusTown('san-juan').barangayCount,
    summary: {
      en: 'Once part of Siquijor town as the village of Capilay before becoming an independent municipality in 1863. Known as the island’s tourism center for its beaches, springs, sunsets, and coastal resorts.',
      ceb: 'Kanhi barangay nga Capilay sa lungsod sa Siquijor nga nahimong lungsod niadtong 1863. Sentro sa turismo sa isla tungod sa mga baybayon, tubod, ug maanindot nga talan-awon.',
    },
    culturalHighlight: {
      en: 'Bugwas Festival (symbolizing spring water & bountiful harvest) & St. Augustine Fiesta',
      ceb: 'Bugwas Festival (simbolo sa tubod ug daghang ani/kuha) ug Pista ni San Agustin',
    },
    culturalSchedule: { en: '28 August', ceb: '28 Agosto' },
  },
  {
    slug: 'lazi',
    name: 'Lazi',
    badge: { en: 'Music Town', ceb: 'Lungsod sa Musika' },
    formerName: {
      en: 'Formerly Tigbawan · Founded 1857',
      ceb: 'Kanhi Tigbawan · Gitukod 1857',
    },
    areaSqKm: '70.64',
    population2020: 22488,
    population2024: getCensusTown('lazi').population,
    barangayCount: getCensusTown('lazi').barangayCount,
    summary: {
      en: 'Located at the southern end of the island and founded by Recollect friars in 1857. Celebrated locally as the Music Town since Telesforo Lumacad formed the Island Swing Orchestra in the 1950s.',
      ceb: 'Nahimutang sa habagatang tumoy sa isla ug gitukod sa mga Rekoleto niadtong 1857. Ilado isip Lungsod sa Musika sukad gitukod ni Telesforo Lumacad ang Island Swing Orchestra sa dekada 1950.',
    },
    culturalHighlight: {
      en: 'Saging (Banana) Festival & St. Isidore the Farmer Fiesta',
      ceb: 'Saging (Banana) Festival ug Pista ni San Isidro Labrador',
    },
    culturalSchedule: { en: '15 May', ceb: '15 Mayo' },
  },
  {
    slug: 'maria',
    name: 'Maria',
    badge: { en: 'Coconut & Coast', ceb: 'Lubi ug Baybayon' },
    formerName: {
      en: 'Originally Kangmenia · Parochial town 1880',
      ceb: 'Kanhi Kangmenia · Nahimong parokya 1880',
    },
    areaSqKm: '53.37',
    population2020: 14385,
    population2024: getCensusTown('maria').population,
    barangayCount: getCensusTown('maria').barangayCount,
    summary: {
      en: 'Originally named Kangmenia after a kind, well-loved village woman. Constituted as a parochial town by Recollect friars in 1880 and renamed Maria in honor of Our Lady of Divine Providence.',
      ceb: 'Ginganlan kaniadto og Kangmenia gikan sa buotang babaye sa baryo. Gihimong parokya sa mga Rekoleto niadtong 1880 ug giilisan og Maria alang sa Birhen Maria.',
    },
    culturalHighlight: {
      en: 'Lubi Festival (celebrating coconut craft, food, and culture)',
      ceb: 'Lubi Festival (pagsaulog sa gamit ug produkto sa lubi)',
    },
    culturalSchedule: {
      en: '3rd week of May',
      ceb: 'Ika-3 nga semana sa Mayo',
    },
  },
  {
    slug: 'enrique-villanueva',
    name: 'Enrique Villanueva',
    badge: { en: 'Coastal Heritage', ceb: 'Tradisyon sa Dagat' },
    formerName: {
      en: 'Formerly Talingting · Municipality since 1 Jan 1925',
      ceb: 'Kanhi Talingting · Nahimong lungsod niadtong 1 Ene 1925',
    },
    areaSqKm: '28.60',
    population2020: 6790,
    population2024: getCensusTown('enrique-villanueva').population,
    barangayCount: getCensusTown('enrique-villanueva').barangayCount,
    summary: {
      en: 'Once a barrio of Larena known as Talingting (after the talingtingon bird, fish, and tree), created in 1925 and named after Negros Oriental Gov. Enrique Villanueva. Known for Parian bibingka and pan bisaya of Camogao and Libo.',
      ceb: 'Kanhi baryo sa Larena nga Talingting ug nahimong lungsod niadtong 1925. Ilado sa bibingka sa Parian, pan bisaya sa Camogao ug Libo, ug malinawong baybayon.',
    },
    culturalHighlight: {
      en: 'Pamukad communal shore fish-harvesting tradition & native delicacies',
      ceb: 'Tradisyon sa Pamukad (pagpangisda ug pag-ambitay sa kuha) ug lumadnong pagkaon',
    },
    culturalSchedule: { en: 'Local tradition', ceb: 'Lokal nga tradisyon' },
  },
  {
    slug: 'larena',
    name: 'Larena',
    badge: { en: 'Commerce & Trade', ceb: 'Sentro sa Komersyo' },
    formerName: {
      en: 'Formerly Canoan · First provincial capital (1971–1972)',
      ceb: 'Kanhi Canoan · Unang kapitolyo (1971–1972)',
    },
    areaSqKm: '49.81',
    population2020: 14454,
    population2024: getCensusTown('larena').population,
    barangayCount: getCensusTown('larena').barangayCount,
    summary: {
      en: 'Formerly Canoan and the province’s original seat of government. Siquijor’s center of commerce and trade, home to its major commercial port, commercial establishments, banks, and Siquijor State College.',
      ceb: 'Kanhi Canoan ug unang kapitolyo sa probinsya. Sentro sa pamatigayon sa isla nga nahimutangan sa dakong pantalan, mga bangko, ug Siquijor State College.',
    },
    culturalHighlight: {
      en: 'Cano-an Festival (“Kan-anan ni Juan”) & St. Vincent Ferrer Fiesta',
      ceb: 'Cano-an Festival (“Kan-anan ni Juan”) ug Pista ni San Vicente Ferrer',
    },
    culturalSchedule: { en: '1–3 May', ceb: '1–3 Mayo' },
  },
];

export const VISITOR_REMINDERS: VisitorReminder[] = [
  {
    id: 'zero-waste',
    icon: 'recycle',
    title: {
      en: 'Zero-waste province (no single-use plastics)',
      ceb: 'Zero-waste nga probinsya (gidili ang single-use plastic)',
    },
    detail: {
      en: 'Single-use plastic is strictly prohibited. Bring a reusable water tumbler, segregate waste, and dispose of trash properly.',
      ceb: 'Hugot nga gidili ang single-use plastic. Pagdala kanunay og kaugalingong tumbler, ilain ang basura, ug ilabay kini sa hustong dapit.',
    },
  },
  {
    id: 'traffic',
    icon: 'traffic',
    title: {
      en: 'Observe traffic rules and road safety',
      ceb: 'Tumana ang mga lagda sa trapiko',
    },
    detail: {
      en: 'Follow local traffic regulations when riding rented motorbikes, tricycles, or vehicles around the island.',
      ceb: 'Sunda ang mga balaod sa trapiko samtang nagmaneho og motorsiklo o sakyanan palibot sa isla.',
    },
  },
  {
    id: 'no-smoking',
    icon: 'no-smoking',
    title: {
      en: 'No smoking in public places or beaches',
      ceb: 'Gidili ang pagpanigarilyo sa publiko ug baybayon',
    },
    detail: {
      en: 'Smoking is prohibited in public areas across Siquijor, especially along beaches and tourist sites.',
      ceb: 'Gidili ang pagpanigarilyo sa mga publikong lugar, ilabi na sa mga baybayon ug suroyanan.',
    },
  },
  {
    id: 'valuables',
    icon: 'shield',
    title: {
      en: 'Keep valuables attended',
      ceb: 'Bantayi ang imong mga butang',
    },
    detail: {
      en: 'Do not leave bags, phones, cash, or personal valuables unattended at beaches, ports, or parks.',
      ceb: 'Ayaw biyai nga walay bantay ang imong bag, cellphone, kwarta, ug ubang bililhong butang.',
    },
  },
  {
    id: 'attire',
    icon: 'shirt',
    title: {
      en: 'Wear appropriate attire in public places',
      ceb: 'Pagsul-ob og desenteng sinina sa publikong lugar',
    },
    detail: {
      en: 'Dress decently when entering churches, banks, public markets, town streets, and other public places.',
      ceb: 'Pagsul-ob og angay ug desenteng sapot kon mosulod sa simbahan, bangko, merkado, ug ubang publikong dapit.',
    },
  },
];
