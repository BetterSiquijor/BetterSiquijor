import { useClock } from '../../hooks/useClock';
import { formatScheduleTime } from '../../lib/formatTime';
import { useFilters } from '../../hooks/useFilters';
import { Link } from 'react-router';
import { power } from '../../../data/records/community.json';
import { municipalities } from '../../../data/records/census.json';
import { useLanguage } from '../../hooks/useLanguage';
import { Select, FilterBar, Evidence, Phone, linkStyle } from './Controls';
import Report from '../Report';

type Notice = {
  id: string;
  date: string;
  towns: string[];
  barangays: string[];
  start: string | null;
  end: string | null;
  en: string;
  ceb: string;
  sourceIds: string[];
};

export default function Power() {
  const { copy } = useLanguage();
  const { get, set, reset } = useFilters();
  const now = useClock();
  const town = municipalities.find(m => m.name === get('town'));
  const notices: Notice[] = power.notices;
  const relevant = notices.filter(
    n =>
      (!town || !n.towns.length || n.towns.includes(town.name)) &&
      (!get('barangay') ||
        !n.barangays.length ||
        n.barangays.includes(get('barangay')))
  );
  const pending = (n: Notice) => n.start && n.end && Date.parse(n.end) > now;
  const current = relevant.filter(pending);
  const history = relevant
    .filter(n => !pending(n))
    .sort((a, b) => b.date.localeCompare(a.date));
  const rateClass = Math.max(0, power.classes.indexOf(get('class')));
  const rows = [...power.months].sort((a, b) => b.month.localeCompare(a.month));
  function notice(n: Notice) {
    return (
      <article
        className="rounded-md border border-gray-200 bg-white p-4"
        key={n.id}
      >
        <h3 className="font-semibold">
          {n.date} ·{' '}
          {n.towns.join(', ') || copy('Province-wide', 'Tibuok probinsya')}
        </h3>
        {n.barangays.length > 0 && <p>{n.barangays.join(', ')}</p>}
        {n.start && n.end && (
          <p>
            <time dateTime={n.start}>{formatScheduleTime(n.start)}</time> –{' '}
            <time dateTime={n.end}>{formatScheduleTime(n.end)}</time> (
            {copy('Philippine time', 'Oras sa Pilipinas')})
          </p>
        )}
        <p className="mt-1">{copy(n.en, n.ceb)}</p>
        <Evidence
          ids={n.sourceIds}
          record={'PROSIELCO · ' + n.date + ' · ' + n.id}
        />
      </article>
    );
  }
  return (
    <>
      <h2 className="text-xl font-bold mb-3">
        {copy('Scheduled interruptions', 'Iskedyul sa brownout')}
      </h2>
      <FilterBar reset={reset}>
        <Select
          label={copy('Municipality', 'Lungsod')}
          options={municipalities.map(m => m.name)}
          all={copy('All towns', 'Tanang lungsod')}
          value={town?.name || ''}
          onChange={v => set('town', v, ['barangay'])}
        />
        {town && (
          <Select
            label="Barangay"
            all={copy('All barangays', 'Tanang barangay')}
            value={get('barangay')}
            options={town.barangays.map(b => b.name)}
            onChange={v => set('barangay', v)}
          />
        )}
      </FilterBar>
      <div className="space-y-3">{current.map(notice)}</div>
      {!current.length && (
        <p role="status" className="font-medium">
          {copy(
            'No verified current or upcoming schedule is on file for this selection. Outages may still occur.',
            'Walay napamatud-ang iskedyul karon o sa umaabot alang sa napiling lugar. Posible gihapon ang brownout.'
          )}
        </p>
      )}
      <p className="text-gray-700 mt-2">
        {copy(
          'This is a manually updated list. Confirm local conditions with PROSIELCO.',
          'Manwal ang pagbag-o sa listahan. Kumpirmaha sa PROSIELCO ang kahimtang sa inyong lugar.'
        )}
      </p>
      <div className="mt-3 flex flex-wrap gap-4">
        {power.phones.map(phone => (
          <Phone key={phone} phone={phone} />
        ))}
        <Link className={linkStyle} to="/services/citizen-services/utilities">
          {copy('Utility contacts', 'Mga kontak sa tubig ug kuryente')}
        </Link>
      </div>
      <details className="my-5">
        <summary className="cursor-pointer font-medium text-primary-700">
          {copy('Past reports', 'Nangaging mga taho')} ({history.length})
        </summary>
        <div className="grid md:grid-cols-2 gap-3 my-3">
          {history.map(notice)}
        </div>
      </details>
      <div className="border-t border-gray-200 pt-6 mt-6 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold">
          {copy('Power rates per kWh', 'Presyo sa kuryente matag kWh')}
        </h2>
        <Select
          label={copy('Customer class', 'Klase sa konsumidor')}
          value={power.classes[rateClass]}
          options={power.classes}
          onChange={v => set('class', v)}
        />
      </div>
      <p className="my-3 text-sm text-gray-700">
        {copy(
          'The PROSIELCO posters say 2026 despite the 2025 page address. The separate generation sheets show purchasing costs.',
          '2026 ang naa sa mga poster sa PROSIELCO bisan 2025 ang naa sa link. Ang laing talaan nagpakita sa gasto sa pagpalit og kuryente.'
        )}
      </p>
      <div className="border border-gray-200 rounded-lg">
        {rows.map((m, i) => {
          const next = rows[i + 1];
          const diff = next
            ? Math.round(Number(m.rates[rateClass]) * 10000) -
              Math.round(Number(next.rates[rateClass]) * 10000)
            : null;
          return (
            <div
              key={m.month}
              className="p-4 border-b last:border-0 border-gray-200 grid sm:grid-cols-[1fr_1fr_2fr] gap-2 items-start tabular-nums"
            >
              <strong>{m.month}</strong>
              <div>
                <b className="text-primary-800">₱{m.rates[rateClass]}</b>
                {diff !== null && (
                  <p className="text-xs text-gray-700">
                    {diff > 0 ? '+' : ''}
                    {(diff / 10000).toFixed(4)} {copy('vs.', 'itandi sa')}{' '}
                    {next.month}
                  </p>
                )}
              </div>
              <div className="text-sm">
                <a className={linkStyle} href={m.poster}>
                  {copy('Rate poster', 'Poster sa presyo')} · {m.month}
                </a>{' '}
                ·{' '}
                <a className={linkStyle} href={m.generationSheet}>
                  {copy('Generation costs', 'Gasto sa pagpalit')}
                </a>
                <Report
                  record={
                    'PROSIELCO ' + m.month + ' · ' + power.classes[rateClass]
                  }
                  source={m.poster}
                />
              </div>
            </div>
          );
        })}
      </div>
      <Evidence ids={power.sourceIds} />
    </>
  );
}
