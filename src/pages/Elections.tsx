import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  BookOpen,
  Download,
  ExternalLink,
  Search as SearchIcon,
  Users,
  Vote,
} from 'lucide-react';
import electionsData from '../../data/records/elections.json';
import congressData from '../../data/records/congress-bills.json';
import { useLanguage } from '../hooks/useLanguage';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';
import Report from '../components/Report';

type TabId = 'winners' | 'votes' | 'congress' | 'context';

const fmt = (n: number) => n.toLocaleString('en-PH');
const MUNICIPALITIES = [
  'Enrique Villanueva',
  'Larena',
  'Lazi',
  'Maria',
  'San Juan',
  'Siquijor',
];

export default function Elections() {
  const { copy } = useLanguage();
  const [params, setParams] = useSearchParams();

  const tab = (params.get('tab') as TabId) || 'winners';
  const year = params.get('year') || '';
  const locality = params.get('locality') || '';
  const position = params.get('position') || '';
  const congress = params.get('congress') || '';
  const chamber = params.get('chamber') || '';
  const q = (params.get('q') || '').slice(0, 120);

  function update(key: string, val: string) {
    const next = new URLSearchParams(params);
    if (val) next.set(key, val);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const winnerPositions = useMemo(
    () => [...new Set(electionsData.winners.map(w => w.position))].sort(),
    []
  );

  // Executive timeline: Governors & House Representatives across 2001–2025
  const topOfficeTimeline = useMemo(() => {
    const byYear = new Map<
      number,
      { year: number; governor: string[]; rep: string[]; viceGov: string[] }
    >();
    for (const w of electionsData.winners) {
      if (
        w.position !== 'GOVERNOR' &&
        w.position !== 'VICE GOVERNOR' &&
        w.position !== 'MEMBER, HOUSE OF REPRESENTATIVES'
      ) {
        continue;
      }
      const row = byYear.get(w.year) || {
        year: w.year,
        governor: [],
        rep: [],
        viceGov: [],
      };
      if (w.position === 'GOVERNOR') row.governor.push(w.fullName);
      if (w.position === 'VICE GOVERNOR') row.viceGov.push(w.fullName);
      if (w.position === 'MEMBER, HOUSE OF REPRESENTATIVES')
        row.rep.push(w.fullName);
      byYear.set(w.year, row);
    }
    return [...byYear.values()].sort((a, b) => b.year - a.year);
  }, []);

  const filteredWinners = useMemo(() => {
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return electionsData.winners.filter(w => {
      if (year && String(w.year) !== year) return false;
      if (locality === 'PROVINCIAL' && w.municipality !== null) return false;
      if (locality && locality !== 'PROVINCIAL' && w.municipality !== locality)
        return false;
      if (position && w.position !== position) return false;
      if (words.length) {
        const hay =
          `${w.fullName} ${w.position} ${w.municipality || 'Provincial'} ${w.party || ''} ${w.year}`.toLowerCase();
        if (!words.every(word => hay.includes(word))) return false;
      }
      return true;
    });
  }, [year, locality, position, q]);

  const voteYearSelected =
    year || String(electionsData.metadata.voteYears.at(-1) || 2025);
  const groupedVoteRaces = useMemo(() => {
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const matching = electionsData.localVotes.filter(v => {
      if (voteYearSelected && String(v.year) !== voteYearSelected) return false;
      if (locality === 'PROVINCIAL' && v.municipality !== null) return false;
      if (locality && locality !== 'PROVINCIAL' && v.municipality !== locality)
        return false;
      if (position && v.position !== position) return false;
      if (words.length) {
        const hay =
          `${v.candidateName} ${v.position} ${v.municipality || 'Provincial'} ${v.party || ''}`.toLowerCase();
        if (!words.every(word => hay.includes(word))) return false;
      }
      return true;
    });
    const map = new Map<string, typeof matching>();
    for (const v of matching) {
      const key = `${v.year}|${v.municipality || 'Province-wide / Lone District'}|${v.position}`;
      const list = map.get(key) || [];
      list.push(v);
      map.set(key, list);
    }
    return [...map.entries()].map(([key, rows]) => {
      const [yr, loc, pos] = key.split('|');
      const maxVotes = Math.max(1, ...rows.map(r => r.votes || 0));
      return { year: Number(yr), locality: loc, position: pos, rows, maxVotes };
    });
  }, [voteYearSelected, locality, position, q]);

  const filteredBills = useMemo(() => {
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return congressData.bills.filter(b => {
      if (congress && String(b.congress) !== congress) return false;
      if (chamber && b.chamber !== chamber) return false;
      if (words.length) {
        const hay =
          `${b.billNumber} ${b.title} ${b.longTitle || ''} ${b.status || ''} ${b.authorsRaw || ''} ${b.subjects.join(' ')}`.toLowerCase();
        if (!words.every(word => hay.includes(word))) return false;
      }
      return true;
    });
  }, [congress, chamber, q]);

  const tabs: Array<{ id: TabId; en: string; ceb: string }> = [
    {
      id: 'winners',
      en: `Winners 2001–2025 (${fmt(electionsData.winners.length)})`,
      ceb: `Mga Midaog 2001–2025 (${fmt(electionsData.winners.length)})`,
    },
    {
      id: 'votes',
      en: `Vote Counts 2007–2025 (${fmt(electionsData.localVotes.length)})`,
      ceb: `Ihap sa Boto 2007–2025 (${fmt(electionsData.localVotes.length)})`,
    },
    {
      id: 'congress',
      en: `Siquijor in Congress (${fmt(congressData.bills.length)} bills)`,
      ceb: `Siquijor sa Kongreso (${fmt(congressData.bills.length)} balaudnon)`,
    },
    {
      id: 'context',
      en: 'National Votes & APC Context',
      ceb: 'Nasodnong Boto ug Konteksto sa APC',
    },
  ];

  return (
    <>
      <SEO
        title={copy(
          'Siquijor Election Results (2001–2025) & Congress Bills',
          'Resulta sa Eleksyon sa Siquijor (2001–2025) ug mga Balaudnon sa Kongreso'
        )}
        description={copy(
          'Explore Siquijor provincial and municipal election winners (2001–2025), candidate vote counts (2007–2025), APC dynasty/HDI indicators, and 100 Siquijor bills in Congress.',
          'Susiha ang kasaysayan sa mga midaog sa eleksyon sa Siquijor (2001–2025), ihap sa boto (2007–2025), datos sa APC, ug 100 ka balaudnon sa Kongreso para sa Siquijor.'
        )}
      />
      <Section>
        <Breadcrumbs className="mb-5" />
        <Heading>
          {copy(
            'Siquijor Elections & Legislation History',
            'Kasaysayan sa Eleksyon ug Balaudnon sa Siquijor'
          )}
        </Heading>
        <p className="text-gray-700 mb-6 max-w-3xl">
          {copy(
            'Historical COMELEC election winners (2001–2025) and candidate vote counts (2007–2025) for Siquijor Province and all six municipalities from OpenHalalan (Dataset 25), paired with Siquijor House and Senate bills from Open Congress Data (Dataset 4).',
            'Kasaysayan sa mga midaog sa eleksyon (2001–2025) ug ihap sa boto (2007–2025) sa Probinsya ug unom ka lungsod sa Siquijor gikan sa OpenHalalan (Dataset 25), uban sa mga balaudnon sa Kongreso gikan sa Open Congress Data (Dataset 4).'
          )}
        </p>

        {/* Top KPIs */}
        <div className="grid gap-4 sm:grid-cols-3 mb-6">
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600 flex items-center gap-1.5">
              <Vote className="size-4 text-primary-600" aria-hidden="true" />
              {copy('Election Winners Logged', 'Mga Midaog sa Eleksyon')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {fmt(electionsData.metadata.winnerCount)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {electionsData.metadata.winnerYears.length}{' '}
              {copy('election cycles (2001–2025)', 'ka eleksyon (2001–2025)')}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600 flex items-center gap-1.5">
              <Users className="size-4 text-primary-600" aria-hidden="true" />
              {copy('Local Candidate Vote Rows', 'Mga Rekord sa Boto')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {fmt(electionsData.metadata.localVoteRowCount)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              2007–2025 ·{' '}
              {copy(
                'Province, Lone District & 6 towns',
                'Probinsya ug 6 ka lungsod'
              )}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-gray-600 flex items-center gap-1.5">
              <BookOpen
                className="size-4 text-primary-600"
                aria-hidden="true"
              />
              {copy('Siquijor Congress Bills', 'Mga Balaudnon sa Kongreso')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {fmt(congressData.metadata.billCount)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {congressData.metadata.chamberCounts.house}{' '}
              {copy('House', 'Kamara')} ·{' '}
              {congressData.metadata.chamberCounts.senate}{' '}
              {copy('Senate', 'Senado')}
            </p>
          </div>
        </div>

        {/* Downloads */}
        <div className="flex flex-wrap gap-3 mb-6 text-sm">
          <a
            href="/data/election-winners.csv"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-1.5 font-medium text-primary-700 hover:bg-primary-50"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('Winners CSV', 'Mga Midaog (CSV)')}
          </a>
          <a
            href="/data/election-votes.csv"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-1.5 font-medium text-primary-700 hover:bg-primary-50"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('Vote Counts CSV', 'Ihap sa Boto (CSV)')}
          </a>
          <a
            href="/data/congress-bills.csv"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-1.5 font-medium text-primary-700 hover:bg-primary-50"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('Congress Bills CSV', 'Mga Balaudnon (CSV)')}
          </a>
          <Link
            to="/data?dataset=officials"
            className="inline-flex items-center gap-1.5 rounded-md border border-primary-200 bg-primary-50 px-3 py-1.5 font-medium text-primary-800 hover:underline"
          >
            {copy(
              'Current 2025–2028 Officials Directory',
              'Kasamtangang Opisyal (2025–2028)'
            )}{' '}
            →
          </Link>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label={copy('Elections sections', 'Mga bahin sa eleksyon')}
          className="flex flex-wrap gap-2 mb-6 border-b border-gray-200 pb-3"
        >
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => update('tab', t.id)}
              className={`rounded-md border px-3.5 py-2 text-sm font-medium transition-colors ${
                tab === t.id
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'border-gray-300 bg-surface text-gray-800 hover:bg-primary-50'
              }`}
            >
              {copy(t.en, t.ceb)}
            </button>
          ))}
        </div>

        {/* TAB 1: WINNERS & PAST OFFICIALS */}
        {tab === 'winners' && (
          <div className="space-y-6">
            {/* Provincial Executive Timeline */}
            <div className="rounded-lg border border-gray-200 bg-surface p-5">
              <h2 className="text-base font-bold text-gray-900 mb-3">
                {copy(
                  'Provincial Leadership Timeline (2001–2025)',
                  'Kasaysayan sa mga Lider sa Probinsya (2001–2025)'
                )}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-primary-50 text-gray-900">
                    <tr>
                      <th scope="col" className="p-2.5">
                        {copy('Year', 'Tuig')}
                      </th>
                      <th scope="col" className="p-2.5">
                        {copy('Governor', 'Gobernador')}
                      </th>
                      <th scope="col" className="p-2.5">
                        {copy('Vice Governor', 'Bise Gobernador')}
                      </th>
                      <th scope="col" className="p-2.5">
                        {copy('House Representative', 'Kongresista')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {topOfficeTimeline.map(row => (
                      <tr key={row.year}>
                        <td className="p-2.5 font-mono font-semibold">
                          {row.year}
                        </td>
                        <td className="p-2.5 font-medium text-gray-900">
                          {row.governor.join(', ') || '—'}
                        </td>
                        <td className="p-2.5 text-gray-800">
                          {row.viceGov.join(', ') || '—'}
                        </td>
                        <td className="p-2.5 text-gray-800">
                          {row.rep.join(', ') || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Filters */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="el-year"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Election Year', 'Tuig sa Eleksyon')}
                </label>
                <select
                  id="el-year"
                  value={year}
                  onChange={e => update('year', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="">{copy('All years', 'Tanang tuig')}</option>
                  {[...electionsData.metadata.winnerYears].reverse().map(y => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="el-loc"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Locality', 'Lugar')}
                </label>
                <select
                  id="el-loc"
                  value={locality}
                  onChange={e => update('locality', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="">
                    {copy(
                      'Province & all 6 towns',
                      'Probinsya ug 6 ka lungsod'
                    )}
                  </option>
                  <option value="PROVINCIAL">
                    {copy(
                      'Province-wide / Lone District',
                      'Probinsya / Lone District'
                    )}
                  </option>
                  {MUNICIPALITIES.map(m => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="el-pos"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Position', 'Posisyon')}
                </label>
                <select
                  id="el-pos"
                  value={position}
                  onChange={e => update('position', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="">
                    {copy('All positions', 'Tanang posisyon')}
                  </option>
                  {winnerPositions.map(p => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="el-q"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy(
                    'Search candidate or party',
                    'Pangita og ngalan o partido'
                  )}
                </label>
                <div className="relative">
                  <SearchIcon
                    className="size-4 absolute left-3 top-2.5 text-gray-500"
                    aria-hidden="true"
                  />
                  <input
                    id="el-q"
                    type="search"
                    value={q}
                    onChange={e => update('q', e.target.value)}
                    placeholder={copy('Name, party…', 'Ngalan, partido…')}
                    className="w-full rounded-md border border-gray-300 bg-surface pl-9 pr-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <p role="status" className="text-sm text-gray-700">
              {copy(
                `Showing ${fmt(filteredWinners.length)} of ${fmt(electionsData.winners.length)} election winners.`,
                `Nagpakita og ${fmt(filteredWinners.length)} sa ${fmt(electionsData.winners.length)} ka midaog.`
              )}
            </p>

            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-surface">
              <table className="w-full text-xs text-left">
                <thead className="bg-primary-50 text-gray-900">
                  <tr>
                    <th scope="col" className="p-3">
                      {copy('Year', 'Tuig')}
                    </th>
                    <th scope="col" className="p-3">
                      {copy('Locality', 'Lugar')}
                    </th>
                    <th scope="col" className="p-3">
                      {copy('Position', 'Posisyon')}
                    </th>
                    <th scope="col" className="p-3">
                      {copy('Winner', 'Midaog')}
                    </th>
                    <th scope="col" className="p-3">
                      {copy('Party', 'Partido')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredWinners.slice(0, 150).map((w, i) => (
                    <tr key={`${w.year}-${w.position}-${w.fullName}-${i}`}>
                      <td className="p-3 font-mono font-semibold">{w.year}</td>
                      <td className="p-3 text-gray-700">
                        {w.municipality || copy('Provincial', 'Probinsya')}
                      </td>
                      <td className="p-3 text-gray-700">{w.position}</td>
                      <td className="p-3 font-semibold text-gray-900">
                        {w.fullName}
                      </td>
                      <td className="p-3 text-gray-700">{w.party || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredWinners.length > 150 && (
              <p className="text-xs text-gray-600">
                {copy(
                  `Showing first 150 of ${fmt(filteredWinners.length)} rows. Narrow by year or municipality, or download the full CSV above.`,
                  `Nagpakita sa unang 150 sa ${fmt(filteredWinners.length)} ka rekord. Pili og tuig o lungsod, o i-download ang CSV.`
                )}
              </p>
            )}
          </div>
        )}

        {/* TAB 2: CANDIDATE VOTE COUNTS */}
        {tab === 'votes' && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="vt-year"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Election Year', 'Tuig')}
                </label>
                <select
                  id="vt-year"
                  value={voteYearSelected}
                  onChange={e => update('year', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  {[...electionsData.metadata.voteYears].reverse().map(y => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="vt-loc"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Locality', 'Lugar')}
                </label>
                <select
                  id="vt-loc"
                  value={locality}
                  onChange={e => update('locality', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="">
                    {copy('All localities', 'Tanang lugar')}
                  </option>
                  <option value="PROVINCIAL">
                    {copy(
                      'Province-wide / Lone District',
                      'Probinsya / Lone District'
                    )}
                  </option>
                  {MUNICIPALITIES.map(m => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="vt-pos"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Position', 'Posisyon')}
                </label>
                <select
                  id="vt-pos"
                  value={position}
                  onChange={e => update('position', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="">
                    {copy('All positions', 'Tanang posisyon')}
                  </option>
                  {winnerPositions.map(p => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="vt-q"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Search candidate', 'Pangita og kandidato')}
                </label>
                <input
                  id="vt-q"
                  type="search"
                  value={q}
                  onChange={e => update('q', e.target.value)}
                  placeholder={copy(
                    'Candidate or party…',
                    'Kandidato o partido…'
                  )}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                />
              </div>
            </div>

            <p role="status" className="text-sm text-gray-700">
              {copy(
                `Showing ${groupedVoteRaces.length} races in ${voteYearSelected}.`,
                `Nagpakita og ${groupedVoteRaces.length} ka posisyon niadtong ${voteYearSelected}.`
              )}
            </p>

            <div className="grid gap-4 lg:grid-cols-2">
              {groupedVoteRaces.slice(0, 30).map(race => (
                <article
                  key={`${race.year}-${race.locality}-${race.position}`}
                  className="rounded-lg border border-gray-200 bg-surface p-4"
                >
                  <h3 className="text-sm font-bold text-gray-900">
                    {race.position}
                  </h3>
                  <p className="text-xs text-gray-600 mb-3">
                    {race.locality} · {race.year}
                  </p>
                  <div className="space-y-2">
                    {race.rows.slice(0, 12).map((c, idx) => (
                      <div
                        key={`${c.candidateName}-${idx}`}
                        className="text-xs"
                      >
                        <div className="flex justify-between gap-2">
                          <span className="font-medium text-gray-900">
                            {c.rank ? `#${c.rank} ` : ''}
                            {c.candidateName}
                            {c.party && (
                              <span className="text-gray-600 font-normal">
                                {' '}
                                ({c.party})
                              </span>
                            )}
                          </span>
                          <span className="font-mono font-semibold text-primary-900 whitespace-nowrap tabular-nums">
                            {c.votes !== null ? fmt(c.votes) : '—'}
                            {c.percentage !== null ? ` (${c.percentage}%)` : ''}
                          </span>
                        </div>
                        {c.votes !== null && (
                          <div className="mt-1 h-1.5 w-full rounded bg-gray-100 overflow-hidden">
                            <div
                              className="h-1.5 rounded bg-primary-600"
                              style={{
                                width: `${Math.min(100, (c.votes / race.maxVotes) * 100)}%`,
                              }}
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: SIQUIJOR IN CONGRESS */}
        {tab === 'congress' && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="cg-num"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Congress', 'Kongreso')}
                </label>
                <select
                  id="cg-num"
                  value={congress}
                  onChange={e => update('congress', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="">
                    {copy(
                      'All Congresses (8th–20th)',
                      'Tanang Kongreso (8th–20th)'
                    )}
                  </option>
                  {congressData.metadata.congresses.map(c => (
                    <option key={c.congress} value={String(c.congress)}>
                      {c.congress}th Congress ({c.count})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="cg-chamber"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Chamber', 'Kamara')}
                </label>
                <select
                  id="cg-chamber"
                  value={chamber}
                  onChange={e => update('chamber', e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                >
                  <option value="">
                    {copy('House & Senate', 'Kamara ug Senado')}
                  </option>
                  <option value="House of Representatives">
                    House of Representatives (
                    {congressData.metadata.chamberCounts.house})
                  </option>
                  <option value="Senate">
                    Senate ({congressData.metadata.chamberCounts.senate})
                  </option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="cg-q"
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  {copy('Search bill title or number', 'Pangita og balaudnon')}
                </label>
                <input
                  id="cg-q"
                  type="search"
                  value={q}
                  onChange={e => update('q', e.target.value)}
                  placeholder={copy(
                    'Hospital, State University, ecozone…',
                    'Ospital, unibersidad…'
                  )}
                  className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
                />
              </div>
            </div>

            <p role="status" className="text-sm text-gray-700">
              {copy(
                `Showing ${fmt(filteredBills.length)} of ${fmt(congressData.bills.length)} archived Siquijor bills.`,
                `Nagpakita og ${fmt(filteredBills.length)} sa ${fmt(congressData.bills.length)} ka balaudnon para sa Siquijor.`
              )}
            </p>

            <div className="space-y-3">
              {filteredBills.map(b => (
                <article
                  key={b.id}
                  className="rounded-lg border border-gray-200 bg-surface p-4"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs mb-1.5">
                    <span className="font-mono font-bold text-primary-900">
                      {b.billNumber}
                    </span>
                    <span className="rounded bg-primary-50 px-2 py-0.5 font-semibold text-primary-800">
                      {b.congress}th Congress · {b.chamber}
                    </span>
                    {b.dateFiled && (
                      <span className="font-mono text-gray-600">
                        {copy('Filed:', 'Gipasaka:')} {b.dateFiled}
                      </span>
                    )}
                    {b.status && (
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-gray-800">
                        {b.status}
                      </span>
                    )}
                    {b.republicAct && (
                      <span className="rounded border border-success-200 bg-success-50 px-2 py-0.5 font-semibold text-success-800">
                        {b.republicAct}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900 leading-snug">
                    {b.title}
                  </h3>
                  {b.longTitle && (
                    <p className="mt-1 text-xs text-gray-700 leading-relaxed">
                      {b.longTitle}
                    </p>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-4 text-xs">
                    {b.officialPermalink && (
                      <a
                        href={b.officialPermalink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary-700 underline font-medium"
                      >
                        {copy(
                          'Official bill PDF / record',
                          'Opisyal nga dokumento'
                        )}
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                    )}
                    <a
                      href={b.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-gray-700 underline"
                    >
                      Open Congress Data TOML
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: NATIONAL VOTES & APC CONTEXT */}
        {tab === 'context' && (
          <div className="space-y-6">
            <div className="rounded-lg border border-gray-200 bg-surface p-5">
              <h2 className="text-base font-bold text-gray-900 mb-2">
                {copy(
                  'Ateneo Policy Center (APC) Historical Indicators for Siquijor (1997–2013)',
                  'Mga Historikal nga Indikador sa APC para sa Siquijor (1997–2013)'
                )}
              </h2>
              <p className="text-xs text-gray-700 mb-4">
                {copy(
                  'Published by the Ateneo School of Government (BetterGov.ph Dataset 3, V2016). Fat dynasty share measures the proportion of local elective officials simultaneously holding office with relatives in the same province.',
                  'Gipublikar sa Ateneo School of Government (BetterGov.ph Dataset 3, V2016). Nagpakita kini sa porsyento sa mga lokal nga opisyal nga may paryente sa samang eleksyon ug ang kasaysayan sa HDI ug kakabos.'
                )}
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded border border-gray-200 p-3.5 text-xs">
                  <h3 className="font-bold text-gray-900 mb-2">
                    {copy('Fat Dynasty Share', 'Fat Dynasty Share')}
                  </h3>
                  <ul className="space-y-1.5 font-mono">
                    {electionsData.apcContext.dynastySeries.map(d => (
                      <li key={d.year} className="flex justify-between">
                        <span>{d.year}</span>
                        <strong>{(d.fatDynastyShare * 100).toFixed(1)}%</strong>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded border border-gray-200 p-3.5 text-xs">
                  <h3 className="font-bold text-gray-900 mb-2">
                    {copy(
                      'Human Development Index (HDI)',
                      'Human Development Index (HDI)'
                    )}
                  </h3>
                  <ul className="space-y-1.5 font-mono">
                    {electionsData.apcContext.hdiSeries.map(h => (
                      <li key={h.year} className="flex justify-between">
                        <span>{h.year}</span>
                        <strong>{h.hdi.toFixed(3)}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded border border-gray-200 p-3.5 text-xs">
                  <h3 className="font-bold text-gray-900 mb-2">
                    {copy('Annual Poverty Threshold', 'Poverty Threshold')}
                  </h3>
                  <ul className="space-y-1.5 font-mono">
                    {electionsData.apcContext.povertySeries.map(p => (
                      <li key={p.year} className="flex justify-between">
                        <span>{p.year}</span>
                        <strong>
                          {p.povertyThresholdPhp
                            ? `₱${Math.round(p.povertyThresholdPhp).toLocaleString('en-PH')}`
                            : '—'}
                        </strong>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-surface p-5">
              <h2 className="text-base font-bold text-gray-900 mb-3">
                {copy(
                  'Top Presidential & Vice-Presidential Results in Siquijor (2010–2022)',
                  'Nag-unang Resulta sa Presidente ug Bise Presidente sa Siquijor (2010–2022)'
                )}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-primary-50 text-gray-900">
                    <tr>
                      <th scope="col" className="p-2.5">
                        {copy('Year', 'Tuig')}
                      </th>
                      <th scope="col" className="p-2.5">
                        {copy('Position', 'Posisyon')}
                      </th>
                      <th scope="col" className="p-2.5">
                        {copy('Candidate', 'Kandidato')}
                      </th>
                      <th scope="col" className="p-2.5 text-right">
                        {copy('Siquijor Votes', 'Boto sa Siquijor')}
                      </th>
                      <th scope="col" className="p-2.5 text-right">
                        {copy('Share', 'Bahin')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {electionsData.nationalPresidentialTop.map((r, i) => (
                      <tr
                        key={`${r.year}-${r.position}-${r.candidateName}-${i}`}
                      >
                        <td className="p-2.5 font-mono font-semibold">
                          {r.year}
                        </td>
                        <td className="p-2.5 text-gray-700">{r.position}</td>
                        <td className="p-2.5 font-medium text-gray-900">
                          #{r.rank} {r.candidateName}
                          {r.party ? ` (${r.party})` : ''}
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums">
                          {fmt(r.votes)}
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums">
                          {r.sharePct !== null ? `${r.sharePct}%` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        <aside className="mt-8 rounded-lg border border-gray-200 bg-surface p-4 text-xs text-gray-700 space-y-1.5">
          <p className="font-semibold text-gray-900">
            {copy('Sources & Attribution', 'Mga Tinubdan')}
          </p>
          <p>{electionsData.metadata.caveat}</p>
          <p className="flex flex-wrap gap-4 pt-1">
            <a
              href="https://data.bettergov.ph/datasets/25"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary-700 underline font-medium"
            >
              BetterGov.ph Dataset 25 (OpenHalalan)
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
            <a
              href="https://data.bettergov.ph/datasets/3"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary-700 underline font-medium"
            >
              BetterGov.ph Dataset 3 (APC Dynasties)
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
            <a
              href="https://data.bettergov.ph/datasets/4"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary-700 underline font-medium"
            >
              BetterGov.ph Dataset 4 (Open Congress Data)
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          </p>
        </aside>

        <div className="mt-8">
          <Report />
        </div>
      </Section>
    </>
  );
}
