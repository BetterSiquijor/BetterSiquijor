import { useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  CigaretteOff,
  Clock,
  Coins,
  Compass,
  ExternalLink,
  Flame,
  Info,
  Landmark,
  Languages,
  Leaf,
  Mail,
  MapPin,
  Mountain,
  Phone,
  Plane,
  Recycle,
  Ruler,
  ShieldCheck,
  Shirt,
  Sun,
  Thermometer,
  TrafficCone,
  Users,
} from 'lucide-react';
import {
  HISTORY_TIMELINE,
  ISLAND_ETYMOLOGIES,
  ISLAND_FACTS,
  ISLAND_HIGHLIGHTS,
  KNOW_SIQUIJOR_SOURCE,
  MUNICIPALITY_PROFILES,
  VISITOR_REMINDERS,
  type BilingualText,
  type IslandFact,
  type VisitorReminder,
} from '../../data/knowSiquijor';
import { MUNICIPAL_PORTAL_BY_SLUG } from '../../data/municipalPortals';
import { useLanguage } from '../../hooks/useLanguage';
import Section from '../ui/Section';

type TabId = 'history' | 'municipalities' | 'facts' | 'reminders';

function FactIcon({ kind }: { kind: IslandFact['icon'] }) {
  const cls = 'size-4 shrink-0';
  switch (kind) {
    case 'map-pin':
      return <MapPin aria-hidden="true" className={cls} />;
    case 'ruler':
      return <Ruler aria-hidden="true" className={cls} />;
    case 'users':
      return <Users aria-hidden="true" className={cls} />;
    case 'landmark':
      return <Landmark aria-hidden="true" className={cls} />;
    case 'building':
      return <Building2 aria-hidden="true" className={cls} />;
    case 'languages':
      return <Languages aria-hidden="true" className={cls} />;
    case 'coins':
      return <Coins aria-hidden="true" className={cls} />;
    case 'clock':
      return <Clock aria-hidden="true" className={cls} />;
    case 'thermometer':
      return <Thermometer aria-hidden="true" className={cls} />;
    case 'sun':
      return <Sun aria-hidden="true" className={cls} />;
    case 'mountain':
      return <Mountain aria-hidden="true" className={cls} />;
    case 'plane':
      return <Plane aria-hidden="true" className={cls} />;
  }
}

function ReminderIcon({ kind }: { kind: VisitorReminder['icon'] }) {
  const cls = 'size-5 shrink-0';
  switch (kind) {
    case 'recycle':
      return <Recycle aria-hidden="true" className={cls} />;
    case 'traffic':
      return <TrafficCone aria-hidden="true" className={cls} />;
    case 'no-smoking':
      return <CigaretteOff aria-hidden="true" className={cls} />;
    case 'shield':
      return <ShieldCheck aria-hidden="true" className={cls} />;
    case 'shirt':
      return <Shirt aria-hidden="true" className={cls} />;
  }
}

export default function KnowSiquijorSection() {
  const { bisaya, copy } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabId>('history');
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});

  const text = (item: BilingualText) => (bisaya ? item.ceb : item.en);

  const tabs: Array<{
    id: TabId;
    label: BilingualText;
    Icon: typeof BookOpen;
  }> = [
    {
      id: 'history',
      label: { en: 'History & heritage', ceb: 'Kasaysayan' },
      Icon: BookOpen,
    },
    {
      id: 'municipalities',
      label: { en: '6 Municipalities', ceb: '6 ka lungsod' },
      Icon: MapPin,
    },
    {
      id: 'facts',
      label: { en: 'Facts & climate', ceb: 'Mga kamatuoran' },
      Icon: Info,
    },
    {
      id: 'reminders',
      label: { en: 'Visitor reminders', ceb: 'Mga pahimangno' },
      Icon: Leaf,
    },
  ];

  function handleTabKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft')
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabs.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      const nextTab = tabs[nextIndex].id;
      setActiveTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    }
  }

  return (
    <Section
      id="know-siquijor"
      className="scroll-mt-20 border-t border-gray-200 bg-surface py-10 sm:py-12"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] uppercase text-primary-700">
            <Compass aria-hidden="true" className="size-3.5" />
            {copy(
              'Isla de Fuego · The Healing Island',
              'Isla de Fuego · Ang Isla sa Pag-ayo'
            )}
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            {copy('Know Siquijor', 'Ilha ang Siquijor')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-700 sm:text-base">
            {copy(
              'Explore the island’s history and six towns, or read the visitor guide before your trip.',
              'Ilha ang kasaysayan, unom ka lungsod, mga kamatuoran, ug mga pahimangno sa bisita sa ika-tulo nga kinagamyan nga probinsya sa Pilipinas.'
            )}
          </p>
        </div>

        <Link
          to="/services/tourism/official-destination-guide"
          className="inline-flex items-center gap-1.5 rounded-lg border border-primary-200 bg-surface px-4 py-2.5 text-sm font-semibold text-primary-700 shadow-2xs transition-colors hover:bg-primary-50"
        >
          {copy('Destination guide', 'Giya sa mga lugar')}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>

      {/* Headline Metrics Strip */}
      <div className="mt-6 grid grid-cols-2 gap-5 border-y border-gray-200 py-6 lg:grid-cols-4">
        {ISLAND_HIGHLIGHTS.map(stat => (
          <div key={stat.id} className="min-w-0">
            <p className="text-2xl font-bold tracking-tight text-primary-900 tabular-nums sm:text-3xl">
              {text(stat.value)}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-primary-700">
              {text(stat.label)}
            </p>
            <p className="mt-1 text-xs leading-snug text-gray-700">
              {text(stat.detail)}
            </p>
          </div>
        ))}
      </div>

      {/* Interactive Tab Bar */}
      <div
        role="tablist"
        aria-label={copy(
          'Know Siquijor sections',
          'Mga bahin sa Ilha ang Siquijor'
        )}
        className="mt-7 grid grid-cols-2 gap-1.5 rounded-xl border border-gray-200 bg-gray-100/80 p-1.5 sm:grid-cols-4"
      >
        {tabs.map(({ id, label, Icon }, index) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              ref={el => {
                tabRefs.current[id] = el;
              }}
              id={`know-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`know-panel-${id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(id)}
              onKeyDown={event => handleTabKeyDown(event, index)}
              className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                selected
                  ? 'bg-primary-600 text-white shadow-xs'
                  : 'text-gray-800 hover:bg-surface hover:text-primary-700'
              }`}
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              <span>{text(label)}</span>
            </button>
          );
        })}
      </div>

      {/* Panel 1: History & Heritage */}
      {activeTab === 'history' && (
        <div
          id="know-panel-history"
          role="tabpanel"
          aria-labelledby="know-tab-history"
          className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]"
        >
          <article className="flex flex-col justify-between gap-5 rounded-xl border border-gray-200 bg-surface p-5 sm:p-6">
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                <Flame
                  aria-hidden="true"
                  className="size-5 shrink-0 text-amber-600"
                />
                {copy(
                  'From Isla de Fuego to the Healing Island',
                  'Gikan sa Isla de Fuego ngadto sa Isla sa Pag-ayo'
                )}
              </h3>
              <p className="text-sm leading-relaxed text-gray-700">
                {copy(
                  'Siquijor is the third-smallest province in the Philippines. Long before its creation as an independent province in 1971, it was known to early settlers for its molave-covered hills and to Spanish voyagers as the glowing “Island of Fire.”',
                  'Ang Siquijor mao ang ika-tulo nga kinagamyan nga probinsya sa Pilipinas. Sa wala pa kini mahimong probinsya niadtong 1971, nailhan na kini sa mga katigulangan tungod sa kalasangan sa tugas ug sa mga Kastila isip “Isla sa Kalayo.”'
                )}
              </p>
              <p className="text-sm leading-relaxed text-gray-700">
                {copy(
                  'For generations, Siquijor has also been known for its folk healers and traditional herbal preparations, earning its reputation as the Healing Island. Above all, visitors remember the warmth and welcoming smile of Siquijodnons.',
                  'Sukad pa kaniadto, nailhan ang Siquijor isip Isla sa Pag-ayo tungod sa mga mananambal ug tradisyonal nga tambal gikan sa mga tanom. Labaw sa tanan, ang kainit ug matam-is nga pahiyom sa mga Siquijodnon maoy naghimo sa matag pagbisita nga dili makalimtan.'
                )}
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <h4 className="text-xs font-bold tracking-wider uppercase text-gray-700">
                {copy('Names & island lore', 'Mga ngalan ug sugilanon')}
              </h4>
              <div className="grid gap-2.5">
                {ISLAND_ETYMOLOGIES.map(item => (
                  <div
                    key={item.name}
                    className="rounded-lg border border-primary-100 bg-primary-50/50 p-3.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-primary-900">
                        {item.name}
                      </span>
                      <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-primary-700 ring-1 ring-inset ring-primary-200">
                        {text(item.meaning)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-gray-700 sm:text-sm">
                      {text(item.story)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </article>

          <article className="rounded-xl border border-gray-200 bg-surface p-5 sm:p-6">
            <h3 className="text-lg font-bold text-gray-900">
              {copy(
                'Brief historical timeline',
                'Mubo nga linya sa kasaysayan'
              )}
            </h3>
            <ol className="mt-4 space-y-4 border-l-2 border-primary-200 pl-4">
              {HISTORY_TIMELINE.map(item => (
                <li key={item.year} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[22px] top-1.5 size-2.5 rounded-full border-2 border-white bg-primary-600"
                  />
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="rounded bg-primary-50 px-2 py-0.5 text-xs font-bold text-primary-800 tabular-nums">
                      {item.year}
                    </span>
                    <h4 className="text-sm font-bold text-gray-900">
                      {text(item.title)}
                    </h4>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-gray-700 sm:text-sm">
                    {text(item.detail)}
                  </p>
                </li>
              ))}
            </ol>
          </article>
        </div>
      )}

      {/* Panel 2: The 6 Municipalities */}
      {activeTab === 'municipalities' && (
        <div
          id="know-panel-municipalities"
          role="tabpanel"
          aria-labelledby="know-tab-municipalities"
          className="mt-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-gray-700">
            <p>
              {copy(
                'Siquijor Province is composed of six coastal municipalities encircling the island.',
                'Ang Probinsya sa Siquijor gilangkoban sa unom ka lungsod nga naglibot sa isla.'
              )}
            </p>
            <Link
              to="/government/municipalities/compare"
              className="inline-flex items-center gap-1 font-semibold text-primary-700 hover:underline"
            >
              {copy('Compare municipalities', 'Itandi ang mga lungsod')}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {MUNICIPALITY_PROFILES.map(town => (
              <article
                key={town.slug}
                className="flex flex-col justify-between gap-4 rounded-xl border border-gray-200 bg-surface p-5 transition-colors hover:border-primary-300"
              >
                <div className="space-y-3">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-lg font-bold text-gray-900">
                        {town.name}
                      </h3>
                      <span className="rounded-full border border-primary-200 bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-800">
                        {text(town.badge)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-gray-600">
                      {text(town.formerName)}
                    </p>
                  </div>

                  <p className="text-sm leading-relaxed text-gray-700">
                    {text(town.summary)}
                  </p>

                  <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs text-gray-800">
                    <div className="flex items-start gap-2">
                      <CalendarDays
                        aria-hidden="true"
                        className="mt-0.5 size-3.5 shrink-0 text-amber-700"
                      />
                      <div>
                        <span className="font-semibold text-gray-900">
                          {text(town.culturalSchedule)}:
                        </span>{' '}
                        {text(town.culturalHighlight)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-3">
                  <dl className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <dt className="text-gray-600">
                        {copy('Area', 'Gidak-on')}
                      </dt>
                      <dd className="font-semibold text-gray-900 tabular-nums">
                        {town.areaSqKm} km²
                      </dd>
                    </div>
                    <div>
                      <dt className="text-gray-600">
                        {copy('Pop. (2024)', 'Pop. (2024)')}
                      </dt>
                      <dd className="font-semibold text-gray-900 tabular-nums">
                        {town.population2024.toLocaleString('en-PH')}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-gray-600">
                        {copy('Barangays', 'Barangay')}
                      </dt>
                      <dd className="font-semibold text-gray-900 tabular-nums">
                        {town.barangayCount}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    <Link
                      to={`/government/municipalities/${town.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline sm:text-sm"
                    >
                      {copy(
                        `View ${town.name} barangays & profile`,
                        `Tan-awa ang mga barangay sa ${town.name}`
                      )}
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                    {MUNICIPAL_PORTAL_BY_SLUG[town.slug] && (
                      <a
                        href={MUNICIPAL_PORTAL_BY_SLUG[town.slug].url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline sm:text-sm"
                      >
                        {MUNICIPAL_PORTAL_BY_SLUG[town.slug].name}
                        <ExternalLink aria-hidden="true" className="size-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>

          <p className="mt-3 text-xs text-gray-700">
            {copy(
              'Populations reflect the 2024 PSA POPCEN census (1 July 2024); municipal land areas and heritage notes come from the Provincial Tourism Office (which lists 2020 PSA Census totals).',
              'Ang populasyon gibase sa 2024 PSA POPCEN (1 Hulyo 2024); ang gidak-on sa yuta ug kasaysayan gikan sa Provincial Tourism Office (nga naggamit sa 2020 PSA Census).'
            )}
          </p>
        </div>
      )}

      {/* Panel 3: Facts & Climate */}
      {activeTab === 'facts' && (
        <div
          id="know-panel-facts"
          role="tabpanel"
          aria-labelledby="know-tab-facts"
          className="mt-6"
        >
          <dl className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {ISLAND_FACTS.map(fact => (
              <div
                key={fact.id}
                className="rounded-xl border border-gray-200 bg-surface p-4"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                    <FactIcon kind={fact.icon} />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-gray-600">
                      {text(fact.label)}
                    </dt>
                    <dd className="mt-1 text-sm font-bold text-gray-900">
                      {text(fact.value)}
                    </dd>
                    {fact.note && (
                      <p className="mt-1 text-xs leading-relaxed text-gray-700">
                        {text(fact.note)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* Panel 4: Visitor Reminders */}
      {activeTab === 'reminders' && (
        <div
          id="know-panel-reminders"
          role="tabpanel"
          aria-labelledby="know-tab-reminders"
          className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]"
        >
          <div className="space-y-3">
            <ol className="grid gap-3">
              {VISITOR_REMINDERS.map((item, idx) => (
                <li
                  key={item.id}
                  className={`flex items-start gap-3.5 rounded-xl border p-4 ${
                    idx === 0
                      ? 'border-success-200 bg-success-50/50'
                      : 'border-gray-200 bg-surface'
                  }`}
                >
                  <span
                    className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg ${
                      idx === 0
                        ? 'bg-success-100 text-success-800'
                        : 'bg-primary-50 text-primary-700'
                    }`}
                  >
                    <ReminderIcon kind={item.icon} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-gray-900">
                      {idx + 1}. {text(item.title)}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-gray-700 sm:text-sm">
                      {text(item.detail)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="text-xs leading-relaxed text-gray-700">
              {copy(
                'Note: The Provincial Tourism Office’s © 2023 webpage also retains a pandemic-era public face-mask advisory. Confirm current public health or site-specific rules directly with the PTO or municipal LGU.',
                'Pahinumdom: Ang © 2023 nga panid sa Provincial Tourism Office aduna pay karaang pahibalo sa face mask panahon sa pandemya. Kumpirmaha ang bag-ong lagda sa PTO o munisipyo.'
              )}
            </p>
          </div>

          <aside className="flex flex-col justify-between gap-5 rounded-xl border border-primary-200 bg-primary-50/70 p-5">
            <div>
              <p className="text-xs font-bold tracking-wider uppercase text-primary-700">
                {copy(
                  'Official visitor desk',
                  'Opisyal nga opisina sa turismo'
                )}
              </p>
              <h3 className="mt-1 text-lg font-bold text-gray-900">
                {copy(
                  'Siquijor Provincial Tourism Office',
                  'Opisina sa Turismo sa Probinsya sa Siquijor'
                )}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-700">
                {copy(
                  'Contact the Provincial Tourism Office for accredited guides, site openings, and local visitor assistance.',
                  'Kontaka ang Provincial Tourism Office para sa giya sa bisita, akreditadong tour operator, ug impormasyon sa mga suroyanan.'
                )}
              </p>

              <div className="mt-4 space-y-2.5 text-sm">
                <a
                  href={KNOW_SIQUIJOR_SOURCE.phoneHref}
                  className="flex items-center gap-2 font-semibold text-primary-800 hover:underline"
                >
                  <Phone
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary-600"
                  />
                  {KNOW_SIQUIJOR_SOURCE.phone}
                </a>
                <div className="flex items-start gap-2 text-xs text-gray-800">
                  <Mail
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-primary-600"
                  />
                  <div className="flex flex-col gap-1">
                    {KNOW_SIQUIJOR_SOURCE.emails.map(email => (
                      <a
                        key={email}
                        href={`mailto:${email}`}
                        className="font-medium text-primary-800 hover:underline"
                      >
                        {email}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-primary-200 pt-4 text-sm font-semibold">
              <Link
                to="/services/tourism/provincial-tourism-office"
                className="flex items-center justify-between text-primary-800 hover:underline"
              >
                {copy(
                  'Tourism office & visitor guidelines',
                  'Opisina sa turismo ug giya sa bisita'
                )}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <Link
                to="/services/tourism/events"
                className="flex items-center justify-between text-primary-800 hover:underline"
              >
                {copy(
                  'Annual festivals & fiestas calendar',
                  'Kalendaryo sa mga pista ug festival'
                )}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <a
                href={KNOW_SIQUIJOR_SOURCE.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between text-primary-800 hover:underline"
              >
                {copy(
                  'Visit siquijorprovince.com/about-siquijor',
                  'Bisitaha ang siquijorprovince.com/about-siquijor'
                )}
                <ExternalLink aria-hidden="true" className="size-3.5" />
              </a>
            </div>
          </aside>
        </div>
      )}

      {/* Footer Cross-Links & Source Attribution */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-gray-200 pt-4 text-xs text-gray-700">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-semibold">
          <Link
            to="/services/tourism/official-destination-guide"
            className="text-primary-700 hover:underline"
          >
            {copy('Destination guide', 'Giya sa mga lugar')}
          </Link>
          <Link
            to="/services/tourism/events"
            className="text-primary-700 hover:underline"
          >
            {copy('Festivals & events', 'Mga pista ug kalihokan')}
          </Link>
          <Link
            to="/services/tourism/provincial-tourism-office"
            className="text-primary-700 hover:underline"
          >
            {copy('Tourism office', 'Opisina sa turismo')}
          </Link>
          <Link
            to="/government/sources/province-profile"
            className="text-primary-700 hover:underline"
          >
            {copy('Province profile', 'Profile sa probinsya')}
          </Link>
        </div>
        <p>
          {copy('Sources:', 'Mga tinubdan:')}{' '}
          <a
            href={KNOW_SIQUIJOR_SOURCE.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary-700 hover:underline"
          >
            {copy(
              'Siquijor Provincial Tourism Office (© 2023)',
              'Siquijor Provincial Tourism Office (© 2023)'
            )}
          </a>{' '}
          &amp;{' '}
          <Link
            to="/data?dataset=barangays"
            className="font-medium text-primary-700 hover:underline"
          >
            PSA 2024 POPCEN
          </Link>
          .
        </p>
      </div>
    </Section>
  );
}
