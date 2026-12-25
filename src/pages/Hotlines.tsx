import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Phone,
  Copy,
  Check,
  Printer,
  AlertTriangle,
  Download,
  Mail,
  MapPin,
} from 'lucide-react';
import hotlinesData from '../../data/derived/hotlines.json';
import facilitiesData from '../../data/records/facilities.json';
import { useLanguage } from '../hooks/useLanguage';
import { useHomeArea } from '../hooks/useHomeArea';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';
import ReportIssueLink from '../components/ui/ReportIssueLink';

const municipalities = hotlinesData.municipalDirectories.map(
  m => m.municipality
);

type ServiceCategory =
  | 'all'
  | 'drrmo'
  | 'fire'
  | 'police'
  | 'coast-guard'
  | 'health'
  | 'utilities-roads';

const CATEGORY_OPTIONS: {
  id: ServiceCategory;
  en: string;
  ceb: string;
}[] = [
  { id: 'all', en: 'All services', ceb: 'Tanang serbisyo' },
  { id: 'drrmo', en: 'DRRMO / Rescue', ceb: 'DRRMO / Rescue' },
  { id: 'fire', en: 'Fire (BFP)', ceb: 'Bombero (BFP)' },
  { id: 'police', en: 'Police (PNP)', ceb: 'Pulis (PNP)' },
  { id: 'coast-guard', en: 'Coast Guard', ceb: 'Coast Guard' },
  {
    id: 'health',
    en: 'Health / Hospitals / RHU',
    ceb: 'Panglawas / Ospital / RHU',
  },
  {
    id: 'utilities-roads',
    en: 'Electricity / Roads',
    ceb: 'Kuryente / Kadalanan',
  },
];

function classifyOffice(officeName: string): ServiceCategory {
  const n = officeName.toLowerCase();
  if (n.includes('drrmo') || n.includes('disaster') || n.includes('rescue'))
    return 'drrmo';
  if (n.includes('fire') || n.includes('bfp')) return 'fire';
  if (n.includes('police') || n.includes('pnp')) return 'police';
  if (n.includes('coast guard') || n.includes('pcg')) return 'coast-guard';
  if (
    n.includes('hospital') ||
    n.includes('health') ||
    n.includes('rhu') ||
    n.includes('medicare')
  )
    return 'health';
  return 'utilities-roads';
}

function cleanTel(phone: string) {
  const digits = phone.replace(/[^+\d]/g, '');
  return /^\d{7}$/.test(digits) ? `035${digits}` : digits;
}

const pdrrmoCarriers =
  (
    hotlinesData.pdrrmoDirectoryHeader as {
      carriersByDigits?: Record<string, string>;
    }
  ).carriersByDigits || {};

function PhoneActionButton({ number }: { number: string }) {
  const { copy } = useLanguage();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(number);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable on non-HTTPS or restricted contexts.
    }
  }

  return (
    <div className="inline-flex items-stretch rounded-md border border-primary-300 bg-primary-50 overflow-hidden">
      <a
        href={`tel:${cleanTel(number)}`}
        className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold text-primary-900 hover:bg-primary-100"
      >
        <Phone
          className="w-4 h-4 shrink-0 text-primary-700"
          aria-hidden="true"
        />
        {number}
      </a>
      <button
        type="button"
        onClick={handleCopy}
        title={copy(`Copy ${number}`, `Kopyaha ang ${number}`)}
        aria-label={copy(`Copy ${number}`, `Kopyaha ang ${number}`)}
        className="no-print px-2.5 border-l border-primary-200 text-primary-700 hover:bg-primary-100 flex items-center"
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-success-700" aria-hidden="true" />
        ) : (
          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

const policeByMunicipality = new Map(
  facilitiesData.facilities
    .filter(f => f.kind === 'police-station')
    .map(f => [f.municipality, f])
);

export default function Hotlines() {
  const { copy } = useLanguage();
  const { homeArea } = useHomeArea();
  const [params, setParams] = useSearchParams();
  const municipality = params.get('municipality') || '';
  const category = (params.get('category') || 'all') as ServiceCategory;
  const query = (params.get('q') || '').slice(0, 120);
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value && value !== 'all') next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const visibleMunicipalities = hotlinesData.municipalDirectories.filter(
    m => !municipality || m.municipality === municipality
  );

  const provincialCombined = [
    ...hotlinesData.provincialDirectory.map(item => ({
      ...item,
      sourceLabel: copy(
        'PDRRMO Emergency Hotline Directory (undated)',
        'Direktoryo sa Emergency Hotline sa PDRRMO (walay petsa)'
      ),
      id: `prov-dir-${item.office.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    })),
    ...hotlinesData.provincialAssistanceContacts.map(item => ({
      ...item,
      sourceLabel: copy(
        'Provincial Emergency Assistance List (undated)',
        'Lista sa Tabang sa Emerhensiya sa Probinsya (walay petsa)'
      ),
      id: `prov-asst-${item.office.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    })),
  ].filter(item => {
    if (category !== 'all' && classifyOffice(item.office) !== category)
      return false;
    if (!words.length) return true;
    const hay = [item.office, ...item.contactNumbers].join(' ').toLowerCase();
    return words.every(w => hay.includes(w));
  });

  const filteredMunicipalGroups = visibleMunicipalities
    .map(group => {
      const stationFacility = policeByMunicipality.get(group.municipality);
      const entries = group.entries.filter(entry => {
        if (category !== 'all' && classifyOffice(entry.office) !== category)
          return false;
        if (!words.length) return true;
        const hay = [
          group.municipality,
          entry.office,
          ...entry.contactNumbers,
          ...(stationFacility?.contacts.map(c => c.value) || []),
        ]
          .join(' ')
          .toLowerCase();
        return words.every(w => hay.includes(w));
      });
      return { ...group, entries, stationFacility };
    })
    .filter(g => g.entries.length > 0);

  return (
    <>
      <SEO
        title={copy(
          'Emergency hotlines in Siquijor',
          'Mga numero sa emerhensiya sa Siquijor'
        )}
        description={copy(
          'Tap-to-call emergency hotlines for Siquijor Province and all six municipalities: 911, PDRRMO, MDRRMO, fire stations, police, Coast Guard, hospitals, RHUs, and utilities.',
          'Mga numero sa emerhensiya sa Probinsya sa Siquijor ug sa tanang unom ka lungsod: 911, PDRRMO, MDRRMO, bombero, pulis, Coast Guard, ospital, RHU, ug kuryente.'
        )}
      />
      <Section>
        <div className="no-print">
          <Breadcrumbs className="mb-8" />
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <Heading>
              {copy(
                'Emergency hotlines in Siquijor',
                'Mga numero sa emerhensiya sa Siquijor'
              )}
            </Heading>
            <p className="text-gray-700 mt-2 max-w-2xl">
              {copy(
                'Choose your municipality for tap-to-call disaster, fire, police, Coast Guard, health, and utility response numbers, or print a compact card for your home or barangay hall.',
                'Pilia ang imong lungsod para sa dali tawgan nga numero sa katalagman, bombero, pulis, Coast Guard, panglawas, ug kuryente, o pag-print og kard para sa inyong balay o barangay hall.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-2 rounded-md border border-primary-600 bg-white px-4 py-2.5 text-sm font-medium text-primary-700 hover:bg-primary-50"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            {copy('Print emergency card', 'I-print ang kard sa emerhensiya')}
          </button>
        </div>

        {/* Immediate 911 banner */}
        <div className="print-card border-l-4 border-error-600 bg-error-50 rounded-r-lg p-5 mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-bold text-lg text-error-900">
              {copy(
                'Immediate life-threatening emergency? Call 911',
                'Dinaliang emerhensiya nga peligro sa kinabuhi? Tawag sa 911'
              )}
            </p>
            <p className="text-sm text-error-900 mt-1">
              {copy(
                'Tell the operator your exact municipality, barangay, landmark, and what happened. Call directly rather than waiting for an email or Facebook reply.',
                'Isulti dayon sa operator ang imong eksaktong lungsod, barangay, ilhanan sa lugar, ug unsay nahitabo. Tawag dayon imbes maghulat og tubag sa email o Facebook.'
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

        {/* Interactive filter bar */}
        <div className="no-print grid gap-4 md:grid-cols-3 mb-5">
          <div>
            <label
              htmlFor="hotline-municipality"
              className="block text-sm font-medium mb-2"
            >
              {copy('Municipality', 'Lungsod')}
            </label>
            <select
              id="hotline-municipality"
              value={municipality}
              onChange={e => update('municipality', e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-3 text-sm"
            >
              <option value="">
                {copy(
                  'All six municipalities + Provincial',
                  'Tanang unom ka lungsod + Probinsya'
                )}
              </option>
              {municipalities.map(town => (
                <option key={town} value={town}>
                  {town}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="hotline-category"
              className="block text-sm font-medium mb-2"
            >
              {copy('Service type', 'Matang sa serbisyo')}
            </label>
            <select
              id="hotline-category"
              value={category}
              onChange={e => update('category', e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-3 text-sm"
            >
              {CATEGORY_OPTIONS.map(opt => (
                <option key={opt.id} value={opt.id}>
                  {copy(opt.en, opt.ceb)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="hotline-search"
              className="block text-sm font-medium mb-2"
            >
              {copy('Search office or number', 'Pangita og opisina o numero')}
            </label>
            <input
              id="hotline-search"
              type="search"
              value={query}
              maxLength={120}
              onChange={e => update('q', e.target.value)}
              placeholder={copy(
                'e.g. fire, PROSIELCO, 0953',
                'pananglitan: bombero, PROSIELCO, 0953'
              )}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-3 text-sm"
            />
          </div>
        </div>

        {/* Quick municipality pills */}
        <div className="no-print flex flex-wrap items-center gap-2 mb-8">
          <button
            type="button"
            onClick={() => update('municipality', '')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium border ${
              !municipality
                ? 'bg-primary-600 text-white border-primary-600'
                : 'bg-white text-primary-700 border-gray-300 hover:bg-primary-50'
            }`}
          >
            {copy('All towns', 'Tanang lungsod')}
          </button>
          {homeArea && municipality !== homeArea.municipality && (
            <button
              type="button"
              onClick={() => update('municipality', homeArea.municipality)}
              className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold border border-success-500 bg-success-50 text-success-800 hover:bg-success-100"
            >
              <MapPin className="w-3 h-3" aria-hidden="true" />
              {copy('My town:', 'Akong lungsod:')} {homeArea.municipality}
            </button>
          )}
          {municipalities.map(town => (
            <button
              key={town}
              type="button"
              onClick={() => update('municipality', town)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium border ${
                municipality === town
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-primary-700 border-gray-300 hover:bg-primary-50'
              }`}
            >
              {town}
            </button>
          ))}
        </div>

        {/* Municipal hotlines */}
        <section
          aria-label={copy(
            'Municipal emergency hotlines',
            'Mga hotline sa munisipyo'
          )}
          className="mb-10"
        >
          <Heading level={2} className="mb-4">
            {municipality
              ? copy(
                  `${municipality} emergency hotlines`,
                  `Mga hotline sa emerhensiya sa ${municipality}`
                )
              : copy(
                  'Municipal emergency hotlines',
                  'Mga hotline sa emerhensiya sa munisipyo'
                )}
          </Heading>
          {filteredMunicipalGroups.length > 0 ? (
            <div className="grid gap-6 lg:grid-cols-2">
              {filteredMunicipalGroups.map(group => (
                <article
                  key={group.municipality}
                  className="print-card rounded-lg border border-gray-300 border-t-4 border-t-primary-600 bg-white p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h3 className="text-lg font-bold text-gray-900">
                        {group.municipality}
                      </h3>
                      <Link
                        to={`/government/municipalities/${group.municipality.toLowerCase().replace(/\s+/g, '-')}`}
                        className="no-print text-xs text-primary-700 underline"
                      >
                        {copy('Municipality profile', 'Detalye sa lungsod')}
                      </Link>
                    </div>
                    {group.note ? (
                      <div className="mb-4 rounded-md border border-warning-400 bg-warning-50 p-3 text-xs text-warning-900 flex items-start gap-2">
                        <AlertTriangle
                          className="w-4 h-4 shrink-0 mt-0.5 text-warning-700"
                          aria-hidden="true"
                        />
                        <span>{group.note}</span>
                      </div>
                    ) : (group as { updateNote?: string | null }).updateNote ? (
                      <div className="mb-4 rounded-md border border-primary-200 bg-primary-50/70 p-3 text-xs text-primary-900">
                        {(group as { updateNote?: string | null }).updateNote}
                      </div>
                    ) : null}
                    <dl className="space-y-4">
                      {group.entries.map(entry => {
                        const isPolice =
                          classifyOffice(entry.office) === 'police';
                        const stationPhones =
                          isPolice && group.stationFacility
                            ? group.stationFacility.contacts.filter(
                                c => c.kind === 'phone'
                              )
                            : [];
                        const entryLabels =
                          (
                            entry as {
                              numberLabels?: Record<string, string>;
                            }
                          ).numberLabels || {};
                        return (
                          <div
                            key={entry.office}
                            className="border-t border-gray-100 pt-3 first:border-t-0 first:pt-0"
                          >
                            <dt className="text-sm font-semibold text-gray-900 mb-2">
                              {entry.office}
                            </dt>
                            <dd className="flex flex-wrap gap-2">
                              {stationPhones.map(c => (
                                <div
                                  key={`station-${c.value}`}
                                  className="flex flex-col gap-0.5"
                                >
                                  <PhoneActionButton number={c.value} />
                                  <span className="text-[11px] text-gray-600 pl-1">
                                    {copy(
                                      'Station page / directory',
                                      'Panid sa estasyon / direktoryo'
                                    )}
                                  </span>
                                </div>
                              ))}
                              {entry.contactNumbers.map(num => {
                                const customLabel = entryLabels[num];
                                return (
                                  <div
                                    key={num}
                                    className="flex flex-col gap-0.5"
                                  >
                                    <PhoneActionButton number={num} />
                                    {customLabel ? (
                                      <span className="text-[11px] text-gray-600 pl-1">
                                        {customLabel}
                                      </span>
                                    ) : stationPhones.length > 0 ? (
                                      <span className="text-[11px] text-gray-600 pl-1">
                                        {copy(
                                          'Supplied PDRRMO list',
                                          'Lista gikan sa PDRRMO'
                                        )}
                                      </span>
                                    ) : null}
                                  </div>
                                );
                              })}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  </div>
                  <div className="no-print mt-5 pt-3 border-t border-gray-200">
                    <ReportIssueLink
                      recordType="Municipal emergency hotlines"
                      recordId={`hotlines-${group.municipality.toLowerCase().replace(/\s+/g, '-')}`}
                      recordName={`${group.municipality} Emergency Hotlines`}
                      pagePath="/hotlines"
                    />
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="bg-gray-50 rounded-lg p-6 text-sm text-gray-700">
              {copy(
                'No municipal hotline entries match your current filter.',
                'Walay hotline sa munisipyo nga mitugma sa imong gipili.'
              )}
            </p>
          )}
        </section>

        {/* Provincial hotlines */}
        <section
          aria-label={copy(
            'Provincial response offices',
            'Mga opisina sa probinsya'
          )}
          className="mb-10"
        >
          <Heading level={2} className="mb-3">
            {copy(
              'Provincial response offices',
              'Mga opisina sa probinsya alang sa emerhensiya'
            )}
          </Heading>
          <p className="text-sm text-gray-700 mb-5">
            {copy('PDRRMO office:', 'Opisina sa PDRRMO:')}{' '}
            {hotlinesData.pdrrmoDirectoryHeader.address}.{' '}
            {copy('Emails:', 'Mga email:')}{' '}
            {hotlinesData.pdrrmoDirectoryHeader.emails.map((email, idx) => (
              <span key={email}>
                {idx > 0 ? ' · ' : ''}
                <a
                  href={`mailto:${email}`}
                  className="text-primary-700 underline inline-flex items-center gap-1"
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  {email}
                </a>
              </span>
            ))}
          </p>
          {provincialCombined.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {provincialCombined.map(item => {
                const isPdrrmo = item.office.toLowerCase().includes('pdrrmo');
                return (
                  <article
                    key={item.id}
                    className="print-card rounded-lg border border-gray-300 bg-white p-4"
                  >
                    <h3 className="font-semibold text-gray-900 mb-1">
                      {item.office}
                    </h3>
                    <ReportIssueLink
                      recordType="Provincial hotline"
                      recordId={item.id}
                      recordName={item.office}
                      pagePath="/hotlines"
                      className="no-print mb-3"
                    />
                    <p className="text-xs text-gray-600 mb-3">
                      {item.sourceLabel}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {item.contactNumbers.map(num => {
                        const carrier = isPdrrmo
                          ? pdrrmoCarriers[num.replace(/\D/g, '')]
                          : undefined;
                        return (
                          <div key={num} className="flex flex-col gap-0.5">
                            <PhoneActionButton number={num} />
                            {carrier ? (
                              <span className="text-[11px] font-medium text-primary-800 pl-1">
                                {carrier}
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="bg-gray-50 rounded-lg p-6 text-sm text-gray-700">
              {copy(
                'No provincial hotline entries match your current filter.',
                'Walay hotline sa probinsya nga mitugma sa imong gipili.'
              )}
            </p>
          )}
        </section>

        {/* Quick related links */}
        <div className="no-print flex flex-wrap gap-4 border-t border-gray-200 pt-6 mb-8 text-sm">
          <Link
            to="/readiness"
            className="text-primary-700 underline font-medium"
          >
            {copy(
              'Typhoon & sea-travel readiness hub',
              'Giya sa bagyo ug biyahe sa dagat'
            )}{' '}
            →
          </Link>
          <Link
            to="/services/health/hospitals"
            className="text-primary-700 underline font-medium"
          >
            {copy('Hospitals & RHUs directory', 'Mga ospital ug RHU')} →
          </Link>
          <Link
            to="/services/public-safety/police-stations"
            className="text-primary-700 underline font-medium"
          >
            {copy(
              'Police & Fire stations directory',
              'Mga estasyon sa pulis ug bombero'
            )}{' '}
            →
          </Link>
          <Link
            to="/services/citizen-services/utilities"
            className="text-primary-700 underline font-medium"
          >
            {copy(
              'PROSIELCO & Water utilities',
              'PROSIELCO ug suplay sa tubig'
            )}{' '}
            →
          </Link>
          <Link
            to="/waterways"
            className="text-primary-700 underline font-medium"
          >
            {copy(
              'Waterways & drainage map (OSM)',
              'Mapa sa mga suba ug sapa (OSM)'
            )}{' '}
            →
          </Link>
          <Link
            to="/services/public-safety/emergency-response"
            className="text-primary-700 underline font-medium"
          >
            {copy(
              'Full emergency response guide',
              'Tibuok giya sa emerhensiya'
            )}{' '}
            →
          </Link>
        </div>

        {/* Source notes & discrepancies */}
        <details className="no-print border-t border-gray-300 pt-6">
          <summary className="cursor-pointer font-medium text-primary-700">
            {copy(
              'Sources, preserved discrepancies, and data downloads',
              'Mga tinubdan, kalainan sa lista, ug ma-download nga datos'
            )}
          </summary>
          <div className="mt-4 space-y-4 text-sm text-gray-700">
            <p>{hotlinesData.metadata.attribution}</p>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                {copy(
                  'Preserved source discrepancies',
                  'Mga kalainan nga gitipigan gikan sa tinubdan'
                )}
              </h3>
              <ul className="list-disc pl-5 space-y-1.5">
                {hotlinesData.metadata.discrepancies.map(d => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-5 pt-2">
              <a
                href="/data/emergency-hotlines.json"
                download
                className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                {copy(
                  'Download hotlines (JSON)',
                  'I-download ang mga hotline (JSON)'
                )}
              </a>
              <a
                href="/data/emergency-hotlines.csv"
                download
                className="inline-flex items-center gap-1.5 text-primary-700 underline font-medium"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                {copy(
                  'Download hotlines (CSV)',
                  'I-download ang mga hotline (CSV)'
                )}
              </a>
            </div>
          </div>
        </details>
      </Section>
    </>
  );
}
