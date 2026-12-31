import { useState } from 'react';
import { Link } from 'react-router';
import {
  CheckSquare,
  CloudRain,
  Droplets,
  ExternalLink,
  Mountain,
  Phone,
  Printer,
  RotateCcw,
  Ship,
  Square,
  Waves,
  Zap,
} from 'lucide-react';
import hotlinesData from '../../data/derived/hotlines.json';
import { useLanguage } from '../hooks/useLanguage';
import { useHomeArea } from '../hooks/useHomeArea';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';

const GOBAG_STORAGE_KEY = 'bettersiquijor.gobag.v1';

const GOBAG_ITEMS: { id: string; en: string; ceb: string }[] = [
  {
    id: 'water',
    en: 'Drinking water (at least 3–4 liters per person per day for 3 days)',
    ceb: 'Limpyong tubig nga mainom (labing menos 3–4 ka litro kada tawo matag adlaw sulod sa 3 ka adlaw)',
  },
  {
    id: 'food',
    en: 'Ready-to-eat non-perishable food + manual can opener',
    ceb: 'Pagkaon nga dili dali madaot ug andam kan-on + ablihanan og lata',
  },
  {
    id: 'power',
    en: 'Fully charged power bank, flashlight/headlamp, and extra batteries (for PROSIELCO outages)',
    ceb: 'Puno nga power bank, flashlight, ug ekstra nga baterya (para sa brownout)',
  },
  {
    id: 'radio',
    en: 'Battery-powered or hand-crank AM/FM radio for storm advisories when cell signal drops',
    ceb: 'Radyo nga de-baterya aron makadungog sa balita kon mawala ang signal',
  },
  {
    id: 'meds',
    en: 'First-aid kit + 7-day supply of maintenance medicines and eyeglasses',
    ceb: 'First-aid kit + 7 ka adlaw nga tambal nga gikinahanglan kada adlaw',
  },
  {
    id: 'docs',
    en: 'Waterproof pouch with IDs, PSA certificates, PhilHealth card, and emergency cash (ATMs may go offline)',
    ceb: 'Waterproof nga sudlanan sa mga ID, PSA, PhilHealth, ug cash (posibleng offline ang ATM)',
  },
  {
    id: 'whistle',
    en: 'Whistle, rain gear, sturdy footwear, dry clothes, and sanitation supplies',
    ceb: 'Pito (whistle), kapote, lig-on nga sapatos, uga nga sinina, ug gamit sa kalimpyo',
  },
];

const OFFICIAL_BULLETINS = [
  {
    titleEn: 'PAGASA Tropical Cyclone Bulletins',
    titleCeb: 'Mga Pahibalo sa Bagyo sa PAGASA',
    descEn:
      'Official storm signal warnings (TCWS) and track updates for Visayas / Negros Island Region.',
    descCeb:
      'Opisyal nga storm signal (TCWS) ug dagan sa bagyo para sa Visayas / Negros Island Region.',
    url: 'https://www.pagasa.dost.gov.ph/tropical-cyclone/severe-weather-bulletin',
  },
  {
    titleEn: 'PAGASA Visayas Regional Forecast (PRSD)',
    titleCeb: 'Taho sa Panahon sa PAGASA Visayas',
    descEn:
      'Daily regional weather, rainfall advisories, and gale warnings affecting Bohol Sea and Siquijor.',
    descCeb:
      'Adlaw-adlaw nga kahimtang sa panahon, ulan, ug gale warning sa Bohol Sea ug Siquijor.',
    url: 'https://www.pagasa.dost.gov.ph/regional-forecast/visprsd',
  },
  {
    titleEn: 'Philippine Coast Guard — Official Advisories',
    titleCeb: 'Philippine Coast Guard — Mga Pahibalo sa Dagat',
    descEn:
      'Check sea-travel suspension notices before heading to Siquijor, Larena, or Lazi ports.',
    descCeb:
      'Susiha ang suspensyon sa biyahe sa dagat sa dili pa moadto sa pantalan sa Siquijor, Larena, o Lazi.',
    url: 'https://coastguard.gov.ph/',
  },
  {
    titleEn: 'NDRRMC Situational Reports',
    titleCeb: 'Mga Taho sa NDRRMC',
    descEn: 'National disaster alerts, advisories, and response updates.',
    descCeb: 'Nasodnong pahibalo sa katalagman ug tubag sa emerhensiya.',
    url: 'https://ndrrmc.gov.ph/',
  },
];

function cleanTel(phone: string) {
  const digits = phone.replace(/[^+\d]/g, '');
  return /^\d{7}$/.test(digits) ? `035${digits}` : digits;
}

export default function Readiness() {
  const { copy } = useLanguage();
  const { homeArea } = useHomeArea();
  const [manualTown, setManualTown] = useState<string | null>(null);
  const selectedTown = manualTown ?? homeArea?.municipality ?? 'Siquijor';
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem(GOBAG_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  function toggle(id: string) {
    setChecked(prev => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(GOBAG_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  }

  function resetBag() {
    setChecked({});
    try {
      window.localStorage.removeItem(GOBAG_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }

  const townGroup =
    hotlinesData.municipalDirectories.find(
      m => m.municipality === selectedTown
    ) || hotlinesData.municipalDirectories[0];

  const doneCount = GOBAG_ITEMS.filter(i => checked[i.id]).length;

  return (
    <>
      <SEO
        title={copy(
          'Typhoon & Sea-Travel Readiness Hub',
          'Pagpangandam sa Bagyo ug Biyahe sa Dagat'
        )}
        description={copy(
          'Storm preparedness dashboard for Siquijor: PAGASA and Coast Guard advisories, municipal DRRMO and rescue hotlines, waterways map, ferry status links, and offline go-bag checklist.',
          'Giya sa pagpangandam sa bagyo sa Siquijor: pahibalo sa PAGASA ug Coast Guard, hotline sa DRRMO, mapa sa mga suba, ug checklist sa emergency go-bag.'
        )}
      />
      <Section>
        <div className="no-print">
          <Breadcrumbs className="mb-5" />
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <Heading>
              {copy(
                'Typhoon & sea-travel readiness hub',
                'Pagpangandam sa bagyo ug biyahe sa dagat'
              )}
            </Heading>
            <p className="text-gray-700 mt-2 max-w-3xl">
              {copy(
                'Official weather and Coast Guard links, tap-to-call Siquijor rescue hotlines, drainage and waterways maps, and a printable household go-bag checklist in one storm-ready page.',
                'Mga opisyal nga pahibalo sa panahon ug Coast Guard, mga hotline sa rescue sa Siquijor, mapa sa mga suba, ug ma-print nga checklist sa go-bag.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-2 rounded-md border border-primary-600 bg-surface px-4 py-2.5 text-sm font-medium text-primary-700 hover:bg-primary-50"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            {copy('Print readiness sheet', 'I-print ang giya')}
          </button>
        </div>

        {/* 911 Call Banner */}
        <div className="print-card border-l-4 border-error-600 bg-error-50 rounded-r-lg p-5 mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-bold text-lg text-error-900">
              {copy(
                'Life-threatening storm emergency? Call 911 or your MDRRMO immediately',
                'Peligro sa kinabuhi panahon sa bagyo? Tawag dayon sa 911 o MDRRMO'
              )}
            </p>
            <p className="text-sm text-error-900 mt-1">
              {copy(
                'State your municipality, barangay, nearest landmark, number of people, and medical needs.',
                'Isulti ang lungsod, barangay, pinakaduol nga ilhanan, gidaghanon sa tawo, ug panginahanglan sa medikal.'
              )}
            </p>
          </div>
          <a
            href="tel:911"
            className="inline-flex items-center gap-2 rounded-md bg-error-600 px-5 py-3 text-base font-bold text-white hover:bg-error-700 shrink-0"
          >
            <Phone className="w-5 h-5" aria-hidden="true" />
            {copy('Call 911', 'Tawag sa 911')}
          </a>
        </div>

        {/* Project NOAH & Historical Typhoon Maps Callouts */}
        <div className="no-print grid gap-4 lg:grid-cols-2 mb-8">
          <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-5 flex flex-col justify-between gap-4">
            <div>
              <p className="font-bold text-base text-indigo-950 flex items-center gap-2">
                <Waves
                  className="w-5 h-5 text-indigo-700 shrink-0"
                  aria-hidden="true"
                />
                {copy(
                  'Check Project NOAH storm surge & rain-induced landslide zones',
                  'Susiha ang storm surge ug landslide zones sa Project NOAH'
                )}
              </p>
              <p className="text-sm text-indigo-950/90 mt-1">
                {copy(
                  'Inspect Storm Surge Advisories (SSA 1–4) along coastal barangays and ports alongside upland landslide susceptibility, or click your house on the map for a point hazard report.',
                  'Tan-awa ang Storm Surge Advisories (SSA 1–4) sa kabaybayonan ug pantalan uban sa peligro sa landslide, o pindota ang imong dapit sa mapa.'
                )}
              </p>
            </div>
            <div>
              <Link
                to={`/hazards?municipality=${encodeURIComponent(selectedTown)}`}
                className="inline-flex max-w-full items-center gap-2 rounded-md bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800"
              >
                <Mountain className="w-4 h-4 shrink-0" aria-hidden="true" />
                {copy(
                  `Open ${selectedTown} NOAH Hazard Map`,
                  `Ablihi ang NOAH Map sa ${selectedTown}`
                )}{' '}
                →
              </Link>
            </div>
          </div>

          <div className="rounded-lg border border-primary-200 bg-primary-50/70 p-5 flex flex-col justify-between gap-4">
            <div>
              <p className="font-bold text-base text-primary-900 flex items-center gap-2">
                <CloudRain
                  className="w-5 h-5 text-primary-700 shrink-0"
                  aria-hidden="true"
                />
                {copy(
                  'Explore 142 years of Siquijor historical typhoon tracks (1884–2026)',
                  'Susiha ang 142 ka tuig nga kasaysayan sa bagyo sa Siquijor (1884–2026)'
                )}
              </p>
              <p className="text-sm text-primary-900/90 mt-1">
                {copy(
                  'Review all 77 cyclones within 100 km of Siquijor, all 10 direct island crossings, peak Nov–Feb Amihan seasonality, and landmark paths like Pablo (2012) and Odette (2021).',
                  'Tan-awa ang tanang 77 ka bagyo sulod sa 100 km sa Siquijor, 10 ka direktang pagtabok sa isla, pattern sa Amihan (Nob–Peb), ug agi nila Pablo (2012) ug Odette (2021).'
                )}
              </p>
            </div>
            <div>
              <Link
                to="/typhoons"
                className="inline-flex max-w-full items-center gap-2 rounded-md bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
              >
                {copy(
                  'Open Historical Typhoon Explorer',
                  'Ablihi ang Kasaysayan sa Bagyo'
                )}{' '}
                →
              </Link>
            </div>
          </div>
        </div>

        {/* Official Live Advisories */}
        <section className="mb-10">
          <Heading level={2} className="mb-3 flex items-center gap-2">
            <CloudRain
              className="w-6 h-6 text-primary-600"
              aria-hidden="true"
            />
            {copy(
              'Official live weather & sea-travel advisories',
              'Opisyal nga mga pahibalo sa panahon ug biyahe sa dagat'
            )}
          </Heading>
          <div className="grid gap-4 md:grid-cols-2">
            {OFFICIAL_BULLETINS.map(b => (
              <a
                key={b.url}
                href={b.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-gray-300 border-t-4 border-t-primary-600 bg-surface p-4 hover:bg-primary-50 transition-colors flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-gray-900">
                      {copy(b.titleEn, b.titleCeb)}
                    </h3>
                    <ExternalLink
                      className="w-4 h-4 text-primary-600 shrink-0 mt-1"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-sm text-gray-700 mt-1">
                    {copy(b.descEn, b.descCeb)}
                  </p>
                </div>
                <span className="text-xs font-semibold text-primary-700">
                  {new URL(b.url).hostname} ↗
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* Town Emergency Contacts Snapshot */}
        <section className="mb-10 rounded-lg border border-gray-300 bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {copy(
                  `Local rescue & utility numbers — ${townGroup.municipality}`,
                  `Lokal nga numero sa rescue ug kuryente — ${townGroup.municipality}`
                )}
              </h2>
              <p className="text-xs text-gray-600 mt-0.5">
                {copy(
                  'Tap any number to dial directly from your phone.',
                  'Pindota ang bisan unsang numero aron motawag dayon.'
                )}
              </p>
            </div>
            <div className="no-print flex flex-wrap gap-1.5">
              {hotlinesData.municipalDirectories.map(m => (
                <button
                  key={m.municipality}
                  type="button"
                  onClick={() => setManualTown(m.municipality)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border ${
                    selectedTown === m.municipality
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-surface text-primary-700 border-gray-300 hover:bg-primary-50'
                  }`}
                >
                  {m.municipality}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {townGroup.entries.map(entry => (
              <div
                key={entry.office}
                className="rounded-md border border-gray-200 bg-gray-50 p-3"
              >
                <p className="text-xs font-bold text-gray-900">
                  {entry.office}
                </p>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {entry.contactNumbers.map(num => (
                    <a
                      key={num}
                      href={`tel:${cleanTel(num)}`}
                      className="inline-flex items-center gap-1 rounded bg-surface border border-primary-300 px-2.5 py-1 text-xs font-semibold text-primary-800 hover:bg-primary-50"
                    >
                      <Phone className="w-3 h-3" aria-hidden="true" />
                      {num}
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="no-print flex flex-wrap gap-x-5 gap-y-2 mt-4 pt-3 border-t border-gray-200 text-sm font-medium">
            <Link
              to={`/hotlines?municipality=${encodeURIComponent(townGroup.municipality)}`}
              className="text-primary-700 underline"
            >
              {copy(
                'Full printable emergency card',
                'Tibuok ma-print nga emergency card'
              )}{' '}
              →
            </Link>
            <Link
              to="/services/tourism/ferries"
              className="inline-flex items-center gap-1 text-primary-700 underline"
            >
              <Ship className="w-4 h-4" aria-hidden="true" />
              {copy('Check ferry timetables & contacts', 'Iskedyul sa barko')} →
            </Link>
            <Link
              to="/services/citizen-services/brownouts"
              className="inline-flex items-center gap-1 text-primary-700 underline"
            >
              <Zap className="w-4 h-4" aria-hidden="true" />
              {copy('PROSIELCO brownout tracker', 'Tracker sa brownout')} →
            </Link>
            <Link
              to={`/hazards?municipality=${encodeURIComponent(townGroup.municipality)}`}
              className="inline-flex items-center gap-1 text-primary-700 underline"
            >
              <Mountain className="w-4 h-4" aria-hidden="true" />
              {copy('Project NOAH hazard map', 'Mapa sa peligro (NOAH)')} →
            </Link>
            <Link
              to="/typhoons"
              className="inline-flex items-center gap-1 text-primary-700 underline"
            >
              <CloudRain className="w-4 h-4" aria-hidden="true" />
              {copy(
                'Historical typhoon tracks (1884–2026)',
                'Kasaysayan sa bagyo (1884–2026)'
              )}{' '}
              →
            </Link>
            <Link
              to="/waterways"
              className="inline-flex items-center gap-1 text-primary-700 underline"
            >
              <Droplets className="w-4 h-4" aria-hidden="true" />
              {copy('Waterways & drainage map', 'Mapa sa mga suba ug sapa')} →
            </Link>
          </div>
        </section>

        {/* Household Emergency Go-Bag Checklist */}
        <section className="print-card rounded-lg border border-gray-300 border-t-4 border-t-success-600 bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {copy(
                  'Household emergency go-bag checklist',
                  'Checklist sa emergency go-bag sa pamilya'
                )}
              </h2>
              <p className="text-xs text-gray-600 mt-0.5">
                {copy(
                  `${doneCount} of ${GOBAG_ITEMS.length} essentials packed · Saved on this device`,
                  `${doneCount} sa ${GOBAG_ITEMS.length} ang andam · Gi-save sa imong device`
                )}
              </p>
            </div>
            {doneCount > 0 && (
              <button
                type="button"
                onClick={resetBag}
                className="no-print inline-flex items-center gap-1 text-xs text-gray-700 hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {copy('Reset checklist', 'I-reset')}
              </button>
            )}
          </div>

          <ul className="space-y-2">
            {GOBAG_ITEMS.map(item => {
              const isChecked = Boolean(checked[item.id]);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isChecked}
                    onClick={() => toggle(item.id)}
                    className={`w-full text-left flex items-start gap-2.5 rounded-md border p-3 text-sm transition-colors ${
                      isChecked
                        ? 'border-success-300 bg-success-50 text-gray-700 line-through'
                        : 'border-gray-200 bg-surface text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    {isChecked ? (
                      <CheckSquare
                        className="w-4 h-4 text-success-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <Square
                        className="w-4 h-4 text-gray-500 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <span>{copy(item.en, item.ceb)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </Section>
    </>
  );
}
