import { useClock } from '../../hooks/useClock';
import { useFilters } from '../../hooks/useFilters';
import { Link } from 'react-router';
import { Card, CardContent } from '@bettergov/kapwa/card';
import { listings } from '../../../data/records/community.json';
import { sources } from '../../../data/sources/community-sources.json';
import { municipalities } from '../../../data/records/census.json';
import { offices } from '../../../data/records/offices.json';
import { useLanguage } from '../../hooks/useLanguage';
import {
  Select,
  FilterBar,
  Evidence,
  Phone,
  Results,
  linkStyle,
  inputStyle,
} from './Controls';

type DirectoryKey = keyof typeof listings;
interface Entry {
  id: string;
  title: string;
  town: string | null;
  tag: string;
  en: string;
  ceb: string;
  sourceIds: string[];
  asOf?: string;
  psgc?: string;
  price?: number;
  place?: string;
  months?: number[];
  closed?: boolean;
  cycle?: string;
  deadline?: string | null;
  courses?: string[];
  coursePeriod?: string;
  phone?: string;
  email?: string;
  abc?: number;
  reportedCost?: number;
  localPage?: string;
}
const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleString('en', { month: 'long' })
);
const formatPeso = (n: number) => '₱' + n.toLocaleString('en-PH');
const tvi = sources.find(s => s.id === 'sq-tvi')!;
function applicationStatus(item: Entry, now: number) {
  const expired =
    item.deadline &&
    now >= Date.parse(item.deadline + 'T00:00:00+08:00') + 86400000;
  return item.closed || expired ? 'Closed' : 'Confirm with provider';
}

function EntryCard({
  item,
  slug,
  now,
}: {
  item: Entry;
  slug: DirectoryKey;
  now: number;
}) {
  const { copy, label } = useLanguage();
  const source = sources.find(s => s.id === item.sourceIds[0])!;
  return (
    <Card className="border-t-4 border-primary-500 h-full min-w-0">
      <CardContent className="flex flex-col h-full p-5 break-words">
        <div className="flex gap-2 flex-wrap items-center text-xs font-medium mb-3">
          <span className="bg-primary-50 text-primary-800 px-2 py-1 rounded">
            {label(item.tag)}
          </span>
          {item.town && <span>{item.town}</span>}
          {item.asOf && (
            <span>
              {copy('Record', 'Rekord')} · {item.asOf}
            </span>
          )}
          {item.cycle && (
            <span>
              {item.cycle} · {label(applicationStatus(item, now))}
            </span>
          )}
        </div>
        <h2 className="font-bold text-xl text-gray-900">{item.title}</h2>
        <p className="mt-2 text-gray-700">{copy(item.en, item.ceb)}</p>
        {item.price && (
          <p className="font-semibold mt-2">
            {formatPeso(item.price)} /{' '}
            {copy('trip · historical', 'biyahe · karaang plete')}
          </p>
        )}
        {item.abc && (
          <p className="font-semibold mt-2">
            {copy('Bid ceiling', 'Kinatas-ang badyet sa subasta')} ·{' '}
            {formatPeso(item.abc)}
          </p>
        )}
        {item.reportedCost && (
          <p className="font-semibold mt-2">
            {copy('Reported cost', 'Gitahong gasto')} ·{' '}
            {formatPeso(item.reportedCost)}
          </p>
        )}
        {item.deadline && (
          <p className="font-medium mt-2">
            {copy('Published deadline', 'Gitakdang kataposang adlaw')} ·{' '}
            {item.deadline}
          </p>
        )}
        {item.courses && (
          <div className="mt-3 text-sm">
            <p className="font-semibold">
              {copy('Selected courses', 'Pipila ka kurso')} ·{' '}
              {item.coursePeriod}
            </p>
            <ul className="list-disc pl-5">
              {item.courses.map(course => (
                <li key={course}>{course}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex gap-x-4 gap-y-2 flex-wrap mt-3 text-sm">
          {item.place && (
            <a
              className={linkStyle}
              href={
                'https://www.google.com/maps/search/?api=1&query=' +
                encodeURIComponent(item.place)
              }
            >
              {copy('Search in Maps', 'Pangita sa mapa')} ↗
            </a>
          )}
          {item.psgc && (
            <Link className={linkStyle} to={'/barangays?barangay=' + item.psgc}>
              {copy(
                'Barangay and municipal contacts',
                'Barangay ug mga kontak sa munisipyo'
              )}{' '}
              →
            </Link>
          )}
          {slug === 'tesda' && !item.phone && (
            <Link
              className={linkStyle}
              to="/services/education/tesda?type=Office"
            >
              {copy(
                'Ask the provincial office',
                'Pangutana sa opisina sa probinsya'
              )}{' '}
              →
            </Link>
          )}
          {item.phone && <Phone phone={item.phone} />}
          {item.email && (
            <a className={linkStyle} href={'mailto:' + item.email}>
              {item.email}
            </a>
          )}
          {item.localPage && (
            <Link className={linkStyle} to={item.localPage}>
              {slug === 'infrastructure'
                ? item.id === 'bridge-reib'
                  ? copy(
                      'View detour routes & travel advisory',
                      'Tan-awa ang alternatibong agianan ug pahibalo'
                    )
                  : copy(
                      'Read project brief & details',
                      'Basaha ang detalye sa proyekto'
                    )
                : slug === 'public-markets'
                  ? item.id === 'paleng-qr-siquijor'
                    ? copy(
                        'View QR Ph & Piso Caravan guide',
                        'Tan-awa ang giya sa QR Ph ug Piso Caravan'
                      )
                    : copy(
                        'View schedule & requirements',
                        'Tan-awa ang iskedyul ug gikinahanglan'
                      )
                  : slug === 'events'
                    ? item.id === 'st-francis-assisi-mass-schedule'
                      ? copy(
                          'View full Mass schedule & chapels',
                          'Tan-awa ang kompletong iskedyul sa misa'
                        )
                      : copy(
                          'View full 2026 holidays & pay rules',
                          'Tan-awa ang mga holiday ug lagda sa sweldo'
                        )
                    : copy(
                        'Read full ordinance & advisory',
                        'Basaha ang tibuok ordinansa ug pahibalo'
                      )}{' '}
              →
            </Link>
          )}
          {[
            'ordinances',
            'infrastructure',
            'scholarships',
            'student-opportunities',
          ].includes(slug) && (
            <a href={source.url} className={linkStyle}>
              {source.publisher} · {copy('Read more', 'Basaha pa')} ↗
            </a>
          )}
          {item.id === 'town-fare' && (
            <Link
              className={linkStyle}
              to="/services/tourism/local-fares?town=Siquijor"
            >
              {copy('View fare guide', 'Tan-awa ang plete')}
            </Link>
          )}
          {slug === 'public-markets' && (
            <Link
              className={linkStyle}
              to={
                item.town
                  ? '/data?dataset=offices&q=' + encodeURIComponent(item.town)
                  : '/government/departments/office-directory'
              }
            >
              {copy('Office directory', 'Mga opisina')}
            </Link>
          )}
        </div>
        <div className="mt-auto">
          <Evidence
            ids={item.sourceIds}
            record={[item.title, item.town, item.tag, item.asOf]
              .filter(Boolean)
              .join(' · ')}
          />
        </div>
      </CardContent>
    </Card>
  );
}
export default function Directory({ slug }: { slug: DirectoryKey }) {
  const { copy, label } = useLanguage();
  const { get, set, reset } = useFilters();
  const now = useClock();
  const entries: Entry[] = listings[slug];
  const tags = [...new Set(entries.map(i => i.tag))];
  const hasTown = entries.some(i => i.town);
  const town = municipalities.find(t => t.name === get('town'));
  const official = slug === 'barangay-officials';
  const status = slug === 'scholarships' ? get('status') : '';
  const selected =
    official && town?.barangays.find(b => b.name === get('barangay'));
  const query = get('q').slice(0, 120);
  const month =
    slug === 'events' && months.includes(get('month')) ? get('month') : '';
  const matches = entries.filter(i => {
    const text = [
      i.title,
      i.town,
      i.tag,
      label(i.tag),
      i.asOf,
      i.en,
      i.ceb,
      i.cycle,
      i.deadline,
      i.psgc,
      ...(i.courses || []),
    ]
      .join(' ')
      .toLowerCase();
    return (
      (!status || status === applicationStatus(i, now)) &&
      (!get('type') || i.tag === get('type')) &&
      (!town || i.town === town.name) &&
      (!selected || i.psgc === selected.psgc) &&
      (!month || i.months?.includes(months.indexOf(month) + 1)) &&
      query
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .every(w => text.includes(w))
    );
  });
  const office =
    town && offices.find(o => o.id === town.slug + '-municipal-mayor');
  const notes: Record<DirectoryKey, string> = {
    'local-fares': copy(
      'Historical tourist prices only. Confirm today’s fare and whether it is per person or per vehicle before boarding. Current local jeepney rates have not been verified.',
      'Karaang plete sa turista lamang. Kumpirmaha ang plete karon ug kon kada tawo o kada sakyanan ba sa dili pa mosakay. Wala pay napamatud-ang plete sa jeep karon.'
    ),
    'public-markets': copy(
      'Ask the municipal office about opening hours. Past Kadiwa venues are listed separately from permanent markets.',
      'Pangutana sa munisipyo sa oras sa pag-abli. Lahi ang mga dapit nga gigamit kaniadto sa Kadiwa ug ang permanenteng merkado.'
    ),
    events: copy(
      'Recurring observances and dated past events are marked separately. Confirm this year’s program with the organizer.',
      'Gilain ang tinuig nga kasaulogan ug mga nangaging kalihokan. Kumpirmaha sa tig-organisa ang programa karong tuiga.'
    ),
    tesda: copy(
      'Check the date on each course list. Ask TESDA to confirm registration, enrollment dates and available places.',
      'Susiha ang petsa sa matag lista sa kurso. Pangutan-a ang TESDA sa rehistro, petsa sa pagpalista ug bakanteng lugar.'
    ),
    'student-opportunities': copy(
      'Ask your school or training center about upcoming activities. Past competitions are included for reference.',
      'Pangutan-a ang eskwelahan o sentro sa umaabot nga kalihokan. Giapil ang nangaging mga kompetisyon isip giya.'
    ),
    scholarships: copy(
      'Check the application cycle. Ask the provider for updated requirements before applying.',
      'Susiha ang tuig sa aplikasyon. Pangutan-a ang ahensya sa pinakabag-ong kinahanglanon sa dili pa moaplay.'
    ),
    ordinances: copy(
      'These summaries and excerpts cover selected measures. Ask the Sangguniang Bayan for the full text, amendments and current effect.',
      'Kinutlo ug sumaryo kini sa pipila ka ordinansa. Pangayoa sa Sangguniang Bayan ang tibuok teksto, kausaban ug kasamtangang bisa.'
    ),
    infrastructure: copy(
      'Each status applies to the cited report or bid. Bid ceilings are spending limits. An awarded bid alone does not show payment or completion.',
      'Ang kahimtang gibase sa taho o subasta. Ang badyet maoy kinatas-ang kantidad. Ang pagdaog sa subasta dili pamatuod sa pagbayad o pagkahuman.'
    ),
    'barangay-officials': copy(
      'These names come from dated records. Confirm who holds office today with the municipality. You can check any barangay, even where a name is missing.',
      'Gikan kini sa mga rekord nga adunay petsa. Kumpirmaha sa munisipyo kinsa ang naglingkod karon. Mahimo nimong susihon ang tanang barangay bisan walay ngalan sa opisyal.'
    ),
  };
  return (
    <>
      <p className="text-gray-700 mb-4 max-w-4xl">{notes[slug]}</p>
      <div className="mb-5 text-sm flex gap-4 flex-wrap">
        {slug === 'tesda' && (
          <a href={tvi.url} className={linkStyle}>
            {copy(
              'Check course registration at TESDA',
              'Susiha ang rehistro sa kurso sa TESDA'
            )}{' '}
            ↗
          </a>
        )}
        {['student-opportunities', 'scholarships'].includes(slug) && (
          <Link to="/services/education/tesda" className={linkStyle}>
            {copy('Contact TESDA', 'Kontaka ang TESDA')}
          </Link>
        )}
        {['local-fares', 'ordinances'].includes(slug) && (
          <Link
            className={linkStyle}
            to="/government/departments/office-directory"
          >
            {copy('Contact a municipal office', 'Kontaka ang munisipyo')}
          </Link>
        )}
        {slug === 'infrastructure' && (
          <a
            href="https://budget.bettersiquijor.org/"
            target="_blank"
            rel="noopener noreferrer"
            className={linkStyle}
          >
            {copy(
              'Explore 83 FY 2027 & 486 GAA (2020–2026) national budget projects on Budget BetterSiquijor',
              'Susiha ang 83 ka proyekto sa 2027 ug 486 ka GAA (2020–2026) sa Budget BetterSiquijor'
            )}{' '}
            ↗
          </a>
        )}
        {['barangay-officials', 'ordinances', 'infrastructure'].includes(
          slug
        ) && (
          <Link className={linkStyle} to="/verify">
            {copy(
              'Help verify missing records / FOI letter helper',
              'Tabangi sa pag-verify / FOI letter helper'
            )}{' '}
            →
          </Link>
        )}
      </div>
      {slug === 'events' && (
        <div
          className="grid grid-cols-3 sm:grid-cols-6 gap-2 my-4"
          role="group"
          aria-label={copy('Month', 'Bulan')}
        >
          {months.map((m, n) => {
            const count = entries.filter(i => i.months?.includes(n + 1)).length;
            return (
              <button
                type="button"
                key={m}
                aria-pressed={month === m}
                onClick={() => set('month', month === m ? '' : m)}
                className={
                  'border rounded-md px-1 py-2 text-sm ' +
                  (month === m
                    ? 'bg-primary-700 text-white'
                    : 'text-primary-800 border-primary-200 hover:bg-primary-50')
                }
              >
                {label(m)} ({count})
              </button>
            );
          })}
        </div>
      )}
      <FilterBar reset={reset}>
        <label className="min-w-0 text-sm font-medium">
          {copy('Search', 'Pangita')}
          <input
            type="search"
            maxLength={120}
            className={inputStyle}
            value={query}
            onChange={e => set('q', e.target.value)}
          />
        </label>
        {hasTown && (
          <Select
            label={copy('Municipality', 'Lungsod')}
            options={municipalities.map(m => m.name)}
            value={get('town')}
            onChange={v => set('town', v, ['barangay'])}
            all={copy('All towns', 'Tanang lungsod')}
          />
        )}
        {official && town && (
          <Select
            label="Barangay"
            all={copy('All barangays', 'Tanang barangay')}
            options={town.barangays.map(b => b.name)}
            value={get('barangay')}
            onChange={v => set('barangay', v)}
          />
        )}
        {!official && (
          <Select
            label={copy('Category', 'Matang')}
            options={tags}
            value={get('type')}
            onChange={v => set('type', v)}
            all={copy('All categories', 'Tanang matang')}
          />
        )}
        {slug === 'scholarships' && (
          <Select
            label={copy('Application status', 'Kahimtang sa aplikasyon')}
            options={['Confirm with provider', 'Closed']}
            value={status}
            onChange={v => set('status', v)}
            all={copy('All programs', 'Tanang programa')}
          />
        )}
      </FilterBar>
      {official && town && (
        <div className="mt-2 text-sm flex flex-wrap gap-3">
          {selected && (
            <Link
              className={linkStyle}
              to={'/barangays?barangay=' + selected.psgc}
            >
              {selected.name} ·{' '}
              {copy('Barangay profile', 'Detalye sa barangay')}
            </Link>
          )}
          <Link
            className={linkStyle}
            to={'/data?dataset=offices&q=' + encodeURIComponent(town.name)}
          >
            {town.name} ·{' '}
            {copy('Municipal offices', 'Mga opisina sa munisipyo')}
          </Link>
          {office?.phones.map(phone => (
            <Phone key={phone} phone={phone} />
          ))}
        </div>
      )}
      <Results count={matches.length} />
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {matches.map(item => (
          <EntryCard now={now} key={item.id} item={item} slug={slug} />
        ))}
      </div>
    </>
  );
}
