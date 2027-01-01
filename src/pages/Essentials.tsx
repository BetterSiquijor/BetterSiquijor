import { Link } from 'react-router';
import {
  Building2,
  Droplets,
  ExternalLink,
  Fuel,
  HeartPulse,
  Landmark,
  Phone,
  Pill,
  Ship,
  ShoppingBasket,
  Wifi,
  Zap,
} from 'lucide-react';
import { power, listings } from '../../data/records/community.json';
import poiSummary from '../../data/derived/points-of-interest-osm.json';
import osmLayers from '../../data/derived/osm-layers.json';
import { useLanguage } from '../hooks/useLanguage';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';

const poiSubtypeCount = (key: string) =>
  poiSummary.subtypes.find(s => s.key === key)?.count ?? 0;

const OSM_LOOKUPS = [
  {
    id: 'atm',
    Icon: Landmark,
    en: 'ATMs & Banks in Siquijor',
    ceb: 'Mga ATM ug Bangko sa Siquijor',
    localCount: poiSummary.presetCounts['atm-bank'].total,
    localTo: '/places?preset=atm-bank',
    descEn:
      'Check mapped bank branches and ATM machines across Siquijor. Bring backup cash during brownouts or weekends when machines go offline.',
    descCeb:
      'Tan-awa ang mga bangko ug ATM sa Siquijor. Pagdala og ekstra nga cash panahon sa brownout o weekend kon offline ang ATM.',
    osmUrl:
      'https://www.openstreetmap.org/search?query=ATM%20Siquijor#map=12/9.1970/123.5950',
    gmapsUrl:
      'https://www.google.com/maps/search/?api=1&query=ATM+bank+Siquijor+Philippines',
  },
  {
    id: 'pharmacy',
    Icon: Pill,
    en: 'Pharmacies & Drugstores',
    ceb: 'Mga Botika ug Parmasya',
    localCount: poiSubtypeCount('amenity:pharmacy'),
    localTo: '/places?subtype=amenity:pharmacy',
    descEn:
      'Find mapped pharmacies near town centers (Poblacion Siquijor, Larena, Lazi, San Juan, Maria, Enrique Villanueva).',
    descCeb:
      'Pangita og mga botika duol sa sentro sa matag lungsod sa Siquijor.',
    osmUrl:
      'https://www.openstreetmap.org/search?query=pharmacy%20Siquijor#map=12/9.1970/123.5950',
    gmapsUrl:
      'https://www.google.com/maps/search/?api=1&query=pharmacy+Siquijor+Philippines',
  },
  {
    id: 'fuel',
    Icon: Fuel,
    en: 'Fuel & Gas Stations',
    ceb: 'Mga Estasyon sa Gasolina',
    localCount: poiSubtypeCount('amenity:fuel'),
    localTo: '/places?subtype=amenity:fuel',
    descEn:
      'Locate refueling stations along the circumferential road before traveling across the island or ahead of storms.',
    descCeb:
      'Pangita og mga gasolinahan sa circumferential road sa dili pa mobiyahe o sa dili pa moabot ang bagyo.',
    osmUrl:
      'https://www.openstreetmap.org/search?query=fuel%20Siquijor#map=12/9.1970/123.5950',
    gmapsUrl:
      'https://www.google.com/maps/search/?api=1&query=gas+station+Siquijor+Philippines',
  },
  {
    id: 'wifi',
    Icon: Wifi,
    en: 'Work-Friendly Cafes & Public Wi-Fi',
    ceb: 'Mga Cafe nga naay Wi-Fi',
    localCount: poiSubtypeCount('amenity:cafe'),
    localTo: '/places?subtype=amenity:cafe',
    descEn:
      'Search community-mapped cafes and work spots around San Juan, Siquijor, and Larena when you need backup connectivity.',
    descCeb:
      'Pangita og mga cafe sa San Juan, Siquijor, ug Larena kon nanginahanglan og koneksyon sa internet.',
    osmUrl:
      'https://www.openstreetmap.org/search?query=cafe%20Siquijor#map=12/9.1970/123.5950',
    gmapsUrl:
      'https://www.google.com/maps/search/?api=1&query=cafe+wifi+Siquijor+Philippines',
  },
];

function cleanTel(phone: string) {
  return phone.replace(/[^+\d]/g, '');
}

export default function Essentials() {
  const { copy } = useLanguage();
  const latestPower = [...power.months].sort((a, b) =>
    b.month.localeCompare(a.month)
  )[0];
  const markets = listings['public-markets'];

  return (
    <>
      <SEO
        title={copy(
          'Island Essentials & Utilities Hub',
          'Mga Batakang Panginahanglan ug Utility sa Isla'
        )}
        description={copy(
          'Verified Siquijor electricity (PROSIELCO), water (Metro Siquijor Water District), public markets, hospitals, ports, and live map lookups for ATMs, pharmacies, fuel, and Wi-Fi.',
          'PROSIELCO, Metro Siquijor Water District, merkado, ospital, pantalan, ug pagpangita sa mapa alang sa ATM, botika, gasolina, ug Wi-Fi sa Siquijor.'
        )}
      />
      <Section>
        <Breadcrumbs className="mb-5" />
        <Heading>
          {copy(
            'Island essentials & utilities',
            'Mga batakang panginahanglan ug utility sa isla'
          )}
        </Heading>
        <p className="text-gray-700 mb-6 max-w-3xl">
          {copy(
            'One starting point for everyday life on Siquijor: verified power and water utility contacts, public markets, health facilities, ports, and live OpenStreetMap searches for ATMs, pharmacies, fuel, and connectivity.',
            'Usa ka panid para sa adlaw-adlaw nga panginahanglan sa Siquijor: kontak sa kuryente ug tubig, merkado, ospital, pantalan, ug pagpangita sa mapa alang sa ATM, botika, gasolina, ug internet.'
          )}
        </p>

        {/* Core verified utilities */}
        <div className="grid gap-6 md:grid-cols-2 mb-10">
          {/* Electricity */}
          <article className="rounded-lg border border-gray-300 border-t-4 border-t-primary-600 bg-surface p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Zap className="w-5 h-5 text-primary-600" aria-hidden="true" />
                {copy('Electricity — PROSIELCO', 'Kuryente — PROSIELCO')}
              </h2>
              <p className="text-sm text-gray-700 mt-2">
                {copy(
                  'Serves all six municipalities and 134 barangays. Office: Nonoc, Larena, Siquijor 6226.',
                  'Nagserbisyo sa tanang unom ka lungsod ug 134 ka barangay. Opisina: Nonoc, Larena, Siquijor 6226.'
                )}
              </p>
              {latestPower && (
                <p className="text-xs font-semibold text-primary-800 bg-primary-50 border border-primary-200 rounded px-3 py-1.5 mt-3 inline-block tabular-nums">
                  {copy(
                    'Latest residential rate',
                    'Pinakabag-ong presyo sa panimalay'
                  )}{' '}
                  ({latestPower.month}): ₱{latestPower.rates[0]}/kWh
                </p>
              )}
              <div className="flex flex-wrap gap-3 mt-3 text-sm">
                {power.phones.map(phone => (
                  <a
                    key={phone}
                    href={`tel:${cleanTel(phone)}`}
                    className="inline-flex items-center gap-1 font-semibold text-primary-700 underline"
                  >
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    {phone}
                  </a>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-sm font-medium pt-3 border-t border-gray-200">
              <Link
                to="/services/citizen-services/brownouts"
                className="text-primary-700 underline"
              >
                {copy(
                  'Brownout tracker & bill estimator',
                  'Brownout tracker ug banabana sa bill'
                )}{' '}
                →
              </Link>
              <Link
                to="/services/citizen-services/utilities"
                className="text-primary-700 underline"
              >
                {copy('Full utility details', 'Detalye sa utility')} →
              </Link>
            </div>
          </article>

          {/* Water */}
          <article className="rounded-lg border border-gray-300 border-t-4 border-t-primary-600 bg-surface p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Droplets
                  className="w-5 h-5 text-primary-600"
                  aria-hidden="true"
                />
                {copy(
                  'Water — Metro Siquijor Water District (MSWD)',
                  'Tubig — Metro Siquijor Water District (MSWD)'
                )}
              </h2>
              <p className="text-sm text-gray-700 mt-2">
                {copy(
                  'Published active listings from LWUA (South Poblacion, Siquijor) and MSWD’s official Facebook page (2nd Flr., New Public Market, Poblacion, Siquijor).',
                  'Opisyal nga kontak gikan sa LWUA (South Poblacion, Siquijor) ug sa Facebook page sa MSWD (New Public Market, Poblacion, Siquijor).'
                )}
              </p>
              <div className="flex flex-wrap gap-3 mt-3 text-sm">
                {['(035) 480-9179', '0939 110 5314', '0935 924 3631'].map(
                  phone => (
                    <a
                      key={phone}
                      href={`tel:${cleanTel(phone)}`}
                      className="inline-flex items-center gap-1 font-semibold text-primary-700 underline"
                    >
                      <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                      {phone}
                    </a>
                  )
                )}
              </div>
              <p className="text-xs text-gray-600 mt-3">
                {copy(
                  'Outside MSWD’s service area, check with your municipal hall for local municipal or barangay waterworks.',
                  'Sa gawas sa serbisyo sa MSWD, pangutana sa inyong munisipyo alang sa lokal nga waterworks.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-4 text-sm font-medium pt-3 border-t border-gray-200">
              <Link
                to="/services/citizen-services/utilities"
                className="text-primary-700 underline"
              >
                {copy('Water utility sources', 'Tinubdan sa kontak sa tubig')} →
              </Link>
              <Link
                to="/government/departments/office-directory"
                className="text-primary-700 underline"
              >
                {copy('Municipal halls', 'Mga munisipyo')} →
              </Link>
            </div>
          </article>
        </div>

        {/* Verified directories shortcuts */}
        <section className="mb-10">
          <Heading level={2} className="mb-3">
            {copy(
              'Verified Siquijor directories',
              'Mga napamatud-ang direktoryo sa Siquijor'
            )}
          </Heading>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/services/business/public-markets"
              className="rounded-lg border border-gray-300 bg-surface p-4 hover:bg-primary-50 transition-colors"
            >
              <ShoppingBasket
                className="w-5 h-5 text-primary-600 mb-2"
                aria-hidden="true"
              />
              <h3 className="font-bold text-gray-900">
                {copy('Public Markets', 'Mga Merkado')} ({markets.length})
              </h3>
              <p className="text-xs text-gray-600 mt-1">
                {copy(
                  'Permanent public markets & Kadiwa venues',
                  'Mga merkado ug kanhing dapit sa Kadiwa'
                )}
              </p>
            </Link>
            <Link
              to="/services/health/hospitals"
              className="rounded-lg border border-gray-300 bg-surface p-4 hover:bg-primary-50 transition-colors"
            >
              <HeartPulse
                className="w-5 h-5 text-primary-600 mb-2"
                aria-hidden="true"
              />
              <h3 className="font-bold text-gray-900">
                {copy('Hospitals & RHUs', 'Mga Ospital ug RHU')}
              </h3>
              <p className="text-xs text-gray-600 mt-1">
                {copy(
                  'Provincial Hospital, Lazi Medicare & 6 municipal RHUs',
                  'Provincial Hospital, Lazi Medicare ug 6 ka RHU'
                )}
              </p>
            </Link>
            <Link
              to="/gateways"
              className="rounded-lg border border-gray-300 bg-surface p-4 hover:bg-primary-50 transition-colors"
            >
              <Ship
                className="w-5 h-5 text-primary-600 mb-2"
                aria-hidden="true"
              />
              <h3 className="font-bold text-gray-900">
                {copy('Ports & Airport (IQR)', 'Pantalan ug Tugpahanan')}
              </h3>
              <p className="text-xs text-gray-600 mt-1">
                {copy(
                  'Siquijor, Larena, Lazi seaports & Siquijor Airport',
                  'Pantalan sa Siquijor, Larena, Lazi ug tugpahanan'
                )}
              </p>
            </Link>
            <Link
              to="/map"
              className="rounded-lg border border-gray-300 bg-surface p-4 hover:bg-primary-50 transition-colors"
            >
              <Building2
                className="w-5 h-5 text-primary-600 mb-2"
                aria-hidden="true"
              />
              <h3 className="font-bold text-gray-900">
                {copy('Unified Island Map', 'Hiniusa nga Mapa')}
              </h3>
              <p className="text-xs text-gray-600 mt-1">
                {copy(
                  'Find the nearest hospital, RHU, police, or port via GPS',
                  'Pangitaa ang pinakaduol nga ospital, RHU, pulis, o pantalan'
                )}
              </p>
            </Link>
          </div>
        </section>

        {/* Mapped Siquijor Points of Interest + live map fallbacks */}
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <Heading level={2} className="mb-0">
              {copy(
                'ATMs, pharmacies, fuel & cafes (OpenStreetMap POIs)',
                'ATM, botika, gasolina ug cafe (OpenStreetMap POIs)'
              )}
            </Heading>
            <Link
              to="/places"
              className="text-sm font-semibold text-primary-700 underline"
            >
              {copy(
                `Browse all ${poiSummary.metadata.featureCount.toLocaleString('en-PH')} Siquijor places →`,
                `Tan-awa ang tanang ${poiSummary.metadata.featureCount.toLocaleString('en-PH')} ka lugar →`
              )}
            </Link>
          </div>
          <p className="text-sm text-gray-700 mb-5 max-w-3xl">
            {copy(
              'Explore mapped locations from the BetterGov.ph Dataset 31 / OpenStreetMap Siquijor extract directly on BetterSiquijor, or open live OpenStreetMap and Google Maps searches to double-check current hours, ATM cash availability, and Wi-Fi status.',
              'Tan-awa ang mga namapa nga lokasyon gikan sa BetterGov.ph Dataset 31 / OpenStreetMap dinhi sa BetterSiquijor, o ablihi ang live nga OpenStreetMap ug Google Maps aron masusi ang oras, cash sa ATM, ug Wi-Fi.'
            )}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {OSM_LOOKUPS.map(item => {
              const Icon = item.Icon;
              return (
                <article
                  key={item.id}
                  className="rounded-lg border border-gray-300 bg-surface p-5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <h3 className="font-bold text-gray-900 flex items-center gap-2">
                      <Icon
                        className="w-5 h-5 text-primary-600"
                        aria-hidden="true"
                      />
                      {copy(item.en, item.ceb)}
                    </h3>
                    <p className="text-sm text-gray-700 mt-1.5">
                      {copy(item.descEn, item.descCeb)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold pt-2 border-t border-gray-100">
                    <Link
                      to={item.localTo}
                      className="inline-flex items-center gap-1 rounded-md bg-primary-50 border border-primary-200 px-2.5 py-1 text-primary-800 hover:bg-primary-100"
                    >
                      {copy(
                        `View ${item.localCount} on Siquijor map →`,
                        `Tan-awa ang ${item.localCount} sa mapa →`
                      )}
                    </Link>
                    <a
                      href={item.osmUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary-700 underline"
                    >
                      OpenStreetMap
                      <ExternalLink
                        className="w-3.5 h-3.5"
                        aria-hidden="true"
                      />
                    </a>
                    <a
                      href={item.gmapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary-700 underline"
                    >
                      Google Maps
                      <ExternalLink
                        className="w-3.5 h-3.5"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Banks, ATMs & Financial Services (BetterGov.ph Dataset 34) */}
        <section className="mt-10 border-t border-gray-200 pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <Heading level={2} className="mb-0">
              {copy(
                `Mapped Banks, ATMs & Financial Services (${osmLayers.financialServices.featureCount})`,
                `Mga Bangko, ATM ug Financial Services sa Mapa (${osmLayers.financialServices.featureCount})`
              )}
            </Heading>
            <Link
              to="/zonal-values"
              className="text-sm font-semibold text-primary-700 underline"
            >
              {copy(
                'BIR Land Zonal Value Lookup →',
                'BIR Zonal Values sa Yuta →'
              )}
            </Link>
          </div>
          <p className="text-sm text-gray-700 mb-4 max-w-3xl">
            {copy(
              'Direct Siquijor extract from BetterGov.ph Dataset 34 (HOTOSM Financial Services, ODbL 1.0). Call ahead or check live hours before travelling, as ATM cash availability can change quickly on the island.',
              'Direktang extract alang sa Siquijor gikan sa BetterGov.ph Dataset 34 (HOTOSM Financial Services, ODbL 1.0). Susiha daan ang oras sa opisina ug cash sa ATM.'
            )}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {osmLayers.financialServices.items.map(item => (
              <article
                key={item.id || `${item.lat}-${item.lon}`}
                className="rounded-lg border border-gray-200 bg-surface p-3.5 text-xs flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-gray-900 text-sm">
                      {item.name ||
                        (item.amenity === 'atm'
                          ? copy('Unnamed ATM', 'ATM nga walay ngalan')
                          : copy('Financial service', 'Bangko / Financial'))}
                    </h3>
                    <span className="rounded bg-primary-50 px-2 py-0.5 font-mono uppercase text-[10px] font-semibold text-primary-800">
                      {item.amenity || 'financial'}
                    </span>
                  </div>
                  <p className="text-gray-600 mt-1">
                    {item.barangay ? `Brgy. ${item.barangay}, ` : ''}
                    {item.municipality || 'Siquijor'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 pt-2 border-t border-gray-100 font-medium">
                  {item.lat !== null && item.lon !== null && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lon}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary-700 underline"
                    >
                      Google Maps
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                  {item.osmUrl && (
                    <a
                      href={item.osmUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-gray-700 underline"
                    >
                      OpenStreetMap
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      </Section>
    </>
  );
}
