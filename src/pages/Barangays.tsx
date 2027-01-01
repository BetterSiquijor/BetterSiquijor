import { useLanguage } from '../hooks/useLanguage';
import { useHomeArea } from '../hooks/useHomeArea';
import Report from '../components/Report';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  MapPin,
  Users,
  GraduationCap,
  Phone,
  Building2,
  ShieldCheck,
  Search as SearchIcon,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
} from 'lucide-react';
import census from '../../data/records/census.json';
import schoolData from '../../data/derived/schools.json';
import officesData from '../../data/records/offices.json';
import facilitiesData from '../../data/records/facilities.json';
import hotlinesData from '../../data/derived/hotlines.json';
import boundariesSummary from '../../data/derived/boundaries-summary.json';
import zonalSummary from '../../data/derived/zonal-summary.json';
import buildingExposure from '../../data/hazards/siquijor_building_exposure.json';
import { MUNICIPAL_PORTAL_BY_SLUG } from '../data/municipalPortals';
import BarangayBoundaryMap from '../components/maps/BarangayBoundaryMap';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';

const fmt = (n: number) => n.toLocaleString('en-PH');
const fmtSqm = (n: number | null | undefined) =>
  n == null
    ? '—'
    : `₱${n.toLocaleString('en-PH', { maximumFractionDigits: 2 })}`;
const brgyBoundaryByPsgc = boundariesSummary.barangaysByPsgc as Record<
  string,
  { areaSqKm: number; densityPerSqKm: number | null }
>;
const brgyZonalByPsgc = zonalSummary.byBarangayByPsgc as Record<
  string,
  {
    entryCount: number;
    overall: { min: number; median: number | null; max: number } | null;
    residential: { min: number; median: number | null; max: number } | null;
    commercial: { min: number; median: number | null; max: number } | null;
    agricultural: { min: number; median: number | null; max: number } | null;
  }
>;
const brgyBuildingByPsgc = new Map(
  buildingExposure.byBarangay.map(b => [b.psgc, b])
);

const allBarangays = census.municipalities.flatMap(m =>
  m.barangays.map(b => ({
    ...b,
    municipality: m.name,
    municipalitySlug: m.slug,
    municipalityPopulation: m.population,
    municipalityBarangayCount: m.barangayCount,
  }))
);

function normalizeName(value: string) {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export default function Barangays() {
  const { copy } = useLanguage();
  const { homeArea, setHomeArea, storageError } = useHomeArea();
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') || '').slice(0, 120);
  const municipality = params.get('municipality') || '';
  const selectedPsgc = params.get('barangay') || '';

  const words = useMemo(
    () => q.toLowerCase().trim().split(/\s+/).filter(Boolean),
    [q]
  );

  const filtered = useMemo(
    () =>
      allBarangays.filter(
        b =>
          (!municipality || b.municipality === municipality) &&
          words.every(w =>
            `${b.name} ${b.municipality} ${b.psgc} ${b.classification}`
              .toLowerCase()
              .includes(w)
          )
      ),
    [municipality, words]
  );

  const selected =
    filtered.find(b => b.psgc === selectedPsgc) || filtered[0] || null;

  const isPinned =
    Boolean(selected && homeArea) &&
    homeArea?.barangayPsgc === selected?.psgc &&
    homeArea?.municipality === selected?.municipality;

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (key === 'q') next.delete('barangay');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  // Gather related local records for the selected barangay's municipality & barangay
  const relatedSchools = useMemo(() => {
    if (!selected) return { exact: [], townCount: 0 };
    const normBrgy = normalizeName(selected.name);
    const inTown = schoolData.schools.filter(
      s => s.municipality === selected.municipality
    );
    const exact = inTown.filter(s => {
      if (!s.barangay) return false;
      const nb = normalizeName(s.barangay);
      return nb === normBrgy || nb.includes(normBrgy) || normBrgy.includes(nb);
    });
    return { exact, townCount: inTown.length };
  }, [selected]);

  const townOffices = useMemo(() => {
    if (!selected) return [];
    const target = selected.municipality.toLowerCase();
    return officesData.offices.filter(o => {
      const scope = (o.scope || '').toLowerCase();
      const name = (o.office || '').toLowerCase();
      return (
        scope === `municipality of ${target}` ||
        name.includes(`municipality of ${target}`) ||
        (scope.includes(target) && !scope.includes('province'))
      );
    });
  }, [selected]);

  const townHotlines = useMemo(() => {
    if (!selected) return null;
    return (
      hotlinesData.municipalDirectories.find(
        m => m.municipality === selected.municipality
      ) || null
    );
  }, [selected]);

  const townPolice = useMemo(() => {
    if (!selected) return null;
    return (
      facilitiesData.facilities.find(
        f =>
          f.kind === 'police-station' &&
          f.municipality === selected.municipality
      ) || null
    );
  }, [selected]);

  return (
    <>
      <SEO
        title={copy(
          'Barangay lookup hub (134 barangays)',
          'Pangita og barangay (134 ka barangay)'
        )}
        description={copy(
          'Search any of Siquijor’s 134 barangays to see 2024 census population, local schools, municipal hall contacts, and emergency hotlines in one place.',
          'Pangita og bisan unsang barangay sa 134 ka barangay sa Siquijor aron makita ang populasyon sa 2024, mga eskwelahan, kontak sa munisipyo, ug mga hotline sa emerhensiya.'
        )}
      />
      <Section>
        <Breadcrumbs className="mb-5" />
        <Heading>{copy('Find a barangay', 'Pangita og barangay')}</Heading>
        <p className="text-gray-700 mb-6 max-w-3xl">
          {copy(
            'Choose one of Siquijor’s 134 barangays to see its population, schools, municipal contacts, and local hotlines.',
            'Pangita sa 134 ka barangay sa tanang unom ka lungsod sa Siquijor aron makita ang populasyon sa 2024, mga eskwelahan, kontak sa munisipyo, ug mga hotline sa emerhensiya.'
          )}
        </p>

        {/* Quick jump to pinned barangay */}
        {homeArea?.barangayPsgc && selected?.psgc !== homeArea.barangayPsgc && (
          <div className="mb-4">
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams();
                next.set('municipality', homeArea.municipality);
                next.set('barangay', homeArea.barangayPsgc);
                setParams(next, { replace: true });
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-success-500 bg-success-50 px-3.5 py-1.5 text-xs font-semibold text-success-800 hover:bg-success-100"
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              {copy('Jump to my barangay:', 'Adto sa akong barangay:')}{' '}
              {homeArea.barangayName}, {homeArea.municipality}
            </button>
          </div>
        )}

        {/* Search and municipality filter */}
        <div className="grid gap-4 md:grid-cols-2 max-w-3xl mb-6">
          <div>
            <label
              htmlFor="brgy-hub-search"
              className="block text-sm font-medium mb-2"
            >
              {copy('Find your barangay', 'Pangitaa ang imong barangay')}
            </label>
            <div className="relative">
              <SearchIcon
                className="w-4 h-4 absolute left-3 top-3.5 text-gray-500"
                aria-hidden="true"
              />
              <input
                id="brgy-hub-search"
                type="search"
                value={q}
                maxLength={120}
                onChange={e => update('q', e.target.value)}
                placeholder={copy(
                  'e.g. Poblacion, Caipilan, San Antonio, Solangon',
                  'pananglitan: Poblacion, Caipilan, San Antonio, Solangon'
                )}
                className="w-full rounded-md border border-gray-300 bg-surface pl-9 pr-3 py-3 text-sm"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="brgy-hub-town"
              className="block text-sm font-medium mb-2"
            >
              {copy('Municipality', 'Lungsod')}
            </label>
            <select
              id="brgy-hub-town"
              value={municipality}
              onChange={e => {
                const next = new URLSearchParams(params);
                if (e.target.value) next.set('municipality', e.target.value);
                else next.delete('municipality');
                next.delete('barangay');
                setParams(next, { replace: true });
              }}
              className="w-full rounded-md border border-gray-300 bg-surface px-3 py-3 text-sm"
            >
              <option value="">
                {copy(
                  'All six municipalities (134 barangays)',
                  'Tanang unom ka lungsod (134 ka barangay)'
                )}
              </option>
              {census.municipalities.map(m => (
                <option key={m.psgc} value={m.name}>
                  {m.name} ({m.barangayCount} {copy('barangays', 'ka barangay')}
                  )
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr] items-start">
          {/* Left: scrollable barangay list */}
          <div className="rounded-lg border border-gray-300 bg-surface overflow-hidden">
            <div className="bg-gray-50 border-b border-gray-200 px-4 py-3 flex items-center justify-between">
              <p className="text-sm font-medium text-gray-800" role="status">
                {copy(
                  `${filtered.length} of ${allBarangays.length} barangays`,
                  `${filtered.length} sa ${allBarangays.length} ka barangay`
                )}
              </p>
              {q || municipality ? (
                <button
                  type="button"
                  onClick={() => setParams({}, { replace: true })}
                  className="text-xs text-primary-700 underline"
                >
                  {copy('Clear', 'Hawani')}
                </button>
              ) : null}
            </div>
            <ul className="divide-y divide-gray-200 max-h-72 lg:max-h-[540px] overflow-y-auto">
              {filtered.map(b => {
                const active = selected?.psgc === b.psgc;
                return (
                  <li key={b.psgc}>
                    <button
                      type="button"
                      onClick={() => {
                        update('barangay', b.psgc);
                        if (matchMedia('(width < 64rem)').matches) {
                          requestAnimationFrame(() =>
                            document.getElementById('barangay-profile')?.focus()
                          );
                        }
                      }}
                      aria-current={active ? 'true' : undefined}
                      className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                        active
                          ? 'bg-primary-50 border-l-4 border-l-primary-600'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div>
                        <span className="font-semibold text-sm text-gray-900 block">
                          {b.name}
                        </span>
                        <span className="text-xs text-gray-600">
                          {b.municipality} · {b.classification}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-gray-700 shrink-0">
                        {fmt(b.population)}
                      </span>
                    </button>
                  </li>
                );
              })}
              {filtered.length === 0 ? (
                <li className="p-6 text-sm text-gray-600 text-center">
                  {copy(
                    'No barangays match your search.',
                    'Walay barangay nga mitugma sa imong gipangita.'
                  )}
                </li>
              ) : null}
            </ul>
          </div>

          {/* Right: unified barangay profile */}
          {selected ? (
            <article
              id="barangay-profile"
              tabIndex={-1}
              className="rounded-xl border border-gray-200 bg-surface p-5 sm:p-6 space-y-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-primary-700 uppercase tracking-wide">
                    {copy(
                      `Municipality of ${selected.municipality}`,
                      `Lungsod sa ${selected.municipality}`
                    )}{' '}
                    · {selected.classification} barangay
                  </p>
                  <h2 className="text-2xl font-bold text-gray-900 mt-1">
                    Barangay {selected.name}
                  </h2>
                  <p className="text-xs font-mono text-gray-600 mt-1">
                    PSGC: {selected.psgc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setHomeArea({
                      municipality: selected.municipality,
                      barangayPsgc: selected.psgc,
                      barangayName: selected.name,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                    isPinned
                      ? 'border-success-500 bg-success-50 text-success-800'
                      : 'border-primary-300 bg-surface text-primary-700 hover:bg-primary-50'
                  }`}
                >
                  {isPinned ? (
                    <>
                      <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                      {copy('Pinned as my barangay', 'Gi-pin nga barangay')}
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4" aria-hidden="true" />
                      {copy('Pin as my barangay', 'I-pin isip akong barangay')}
                    </>
                  )}
                </button>
              </div>

              {storageError && (
                <p role="alert" className="text-sm text-red-700">
                  {copy(
                    'Could not save changes. Check browser storage.',
                    'Wala ma-save ang kausaban. Susiha ang storage sa browser.'
                  )}
                </p>
              )}
              {/* Interactive Barangay Boundary Map (Dataset 23) */}
              {(() => {
                const bGeo = brgyBoundaryByPsgc[selected.psgc];
                const bZonal = brgyZonalByPsgc[selected.psgc];
                const bExp = brgyBuildingByPsgc.get(selected.psgc);
                return (
                  <>
                    <BarangayBoundaryMap
                      selectedPsgc={selected.psgc}
                      onSelectPsgc={(psgc, muni) => {
                        const next = new URLSearchParams(params);
                        next.set('municipality', muni);
                        next.set('barangay', psgc);
                        next.delete('q');
                        setParams(next, { replace: true });
                      }}
                    />

                    {/* Population, Geography, Zonal Values & Hazard Summary */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-md bg-primary-50 border border-primary-200 p-4">
                        <p className="text-xs font-medium text-primary-800 flex items-center gap-1.5">
                          <Users className="w-4 h-4" aria-hidden="true" />
                          {copy(
                            '2024 Census & Land Area',
                            'Populasyon (2024) ug Gidak-on'
                          )}
                        </p>
                        <p className="text-2xl font-bold text-primary-900 mt-1">
                          {fmt(selected.population)}
                        </p>
                        <p className="text-xs text-primary-800 mt-1">
                          {(
                            (selected.population /
                              selected.municipalityPopulation) *
                            100
                          ).toFixed(1)}
                          % {copy('of', 'sa')} {selected.municipality} (
                          {fmt(selected.municipalityPopulation)})
                        </p>
                        {bGeo && (
                          <p className="text-xs text-primary-900 mt-1.5 font-mono">
                            {bGeo.areaSqKm.toFixed(2)} km²
                            {bGeo.densityPerSqKm !== null
                              ? ` · ${fmt(Math.round(bGeo.densityPerSqKm))}/km²`
                              : ''}
                          </p>
                        )}
                      </div>
                      <div className="rounded-md bg-gray-50 border border-gray-200 p-4">
                        <p className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                          <MapPin
                            className="w-4 h-4 text-primary-600"
                            aria-hidden="true"
                          />
                          {copy('Municipality Profile', 'Detalye sa Lungsod')}
                        </p>
                        <p className="text-base font-semibold text-gray-900 mt-1">
                          {selected.municipality} (
                          {selected.municipalityBarangayCount}{' '}
                          {copy('barangays', 'ka barangay')})
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          <Link
                            to={`/government/municipalities/${selected.municipalitySlug}`}
                            className="text-primary-700 underline"
                          >
                            {copy(
                              'View full municipality page',
                              'Tan-awa ang tibuok panid sa lungsod'
                            )}{' '}
                            →
                          </Link>
                          {MUNICIPAL_PORTAL_BY_SLUG[
                            selected.municipalitySlug
                          ] && (
                            <a
                              href={
                                MUNICIPAL_PORTAL_BY_SLUG[
                                  selected.municipalitySlug
                                ].url
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-primary-700 underline"
                            >
                              {
                                MUNICIPAL_PORTAL_BY_SLUG[
                                  selected.municipalitySlug
                                ].name
                              }
                              <ExternalLink
                                className="w-3 h-3"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </div>
                      </div>

                      {/* BIR Land Zonal Values Card (Dataset 17) */}
                      <div className="rounded-md border border-gray-200 bg-surface p-4 text-xs">
                        <p className="font-semibold text-gray-900">
                          {copy(
                            'BIR Land Zonal Values (RDO 79)',
                            'BIR Zonal Values sa Yuta (RDO 79)'
                          )}
                        </p>
                        {bZonal ? (
                          <dl className="mt-2 grid grid-cols-3 gap-2">
                            <div>
                              <dt className="text-gray-600">
                                {copy('Residential', 'Balay')}
                              </dt>
                              <dd className="font-mono font-bold text-gray-900">
                                {fmtSqm(bZonal.residential?.median)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-gray-600">
                                {copy('Commercial', 'Komersyal')}
                              </dt>
                              <dd className="font-mono font-bold text-gray-900">
                                {fmtSqm(bZonal.commercial?.median)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-gray-600">
                                {copy('Agricultural', 'Uma')}
                              </dt>
                              <dd className="font-mono font-bold text-gray-900">
                                {fmtSqm(bZonal.agricultural?.median)}
                              </dd>
                            </div>
                          </dl>
                        ) : (
                          <p className="mt-1.5 text-gray-600">
                            {copy(
                              'Listed under a combined poblacion or general municipal BIR zone.',
                              'Nakalista ubos sa hiniusang poblacion o kinatibuk-ang sona sa BIR.'
                            )}
                          </p>
                        )}
                        <p className="mt-2">
                          <Link
                            to={`/zonal-values?municipality=${encodeURIComponent(selected.municipality)}&barangay=${encodeURIComponent(selected.psgc)}`}
                            className="text-primary-700 underline font-medium"
                          >
                            {bZonal
                              ? copy(
                                  `View all ${fmt(bZonal.entryCount)} street valuations`,
                                  `Tan-awa tanang ${fmt(bZonal.entryCount)} ka rekord`
                                )
                              : copy(
                                  `Browse ${selected.municipality} BIR zones`,
                                  `Tan-awa ang mga sona sa ${selected.municipality}`
                                )}{' '}
                            →
                          </Link>
                        </p>
                      </div>

                      {/* Project NOAH Building Exposure Card (Dataset 40 x 22) */}
                      <div className="rounded-md border border-gray-200 bg-surface p-4 text-xs">
                        <p className="font-semibold text-gray-900">
                          {copy(
                            'Mapped Building Hazard Exposure (NOAH × OSM)',
                            'Exposure sa Bilding sa Peligro (NOAH × OSM)'
                          )}
                        </p>
                        {bExp && bExp.totalBuildings > 0 ? (
                          <p className="mt-1.5 text-gray-700 leading-relaxed">
                            <strong className="font-mono text-gray-900">
                              {fmt(bExp.anyHazard)} / {fmt(bExp.totalBuildings)}
                            </strong>{' '}
                            ({bExp.pctAnyHazard}%){' '}
                            {copy(
                              'OSM-mapped buildings sit in NOAH zones',
                              'ka namapa nga bilding anaa sa NOAH zone'
                            )}{' '}
                            ·{' '}
                            <span className="font-mono">
                              {fmt(bExp.landslideHigh)}{' '}
                              {copy('high landslide', 'taas dahili')}
                            </span>{' '}
                            ·{' '}
                            <span className="font-mono">
                              {fmt(bExp.ssa4)}{' '}
                              {copy('SSA 4 storm surge', 'SSA 4 daluyong')}
                            </span>
                            .
                          </p>
                        ) : (
                          <p className="mt-1.5 text-gray-600">
                            {copy(
                              'No OSM building footprints mapped in this barangay snapshot yet.',
                              'Wala pay namapa nga bilding sa OpenStreetMap niining barangay.'
                            )}
                          </p>
                        )}
                        <p className="mt-2">
                          <Link
                            to="/hazards"
                            className="text-primary-700 underline font-medium"
                          >
                            {copy(
                              'Open Project NOAH Hazard Maps',
                              'Ablihi ang Project NOAH Hazard Maps'
                            )}{' '}
                            →
                          </Link>
                        </p>
                      </div>
                    </div>
                  </>
                );
              })()}

              <div>
                <Link
                  className="text-primary-700 underline"
                  to={
                    '/government/departments/barangay-officials?' +
                    new URLSearchParams({
                      town: selected.municipality,
                      barangay: selected.name,
                    })
                  }
                >
                  {copy(
                    'Look up barangay officials',
                    'Pangita og opisyal sa barangay'
                  )}{' '}
                  →
                </Link>
                <Report
                  record={
                    selected.name +
                    ', ' +
                    selected.municipality +
                    ' · ' +
                    selected.psgc
                  }
                />
              </div>

              {/* Schools in this barangay */}
              <section className="border-t border-gray-200 pt-5">
                <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-3">
                  <GraduationCap
                    className="w-5 h-5 text-primary-600"
                    aria-hidden="true"
                  />
                  {copy(
                    `Schools in ${selected.name}`,
                    `Mga eskwelahan sa ${selected.name}`
                  )}
                </h3>
                {relatedSchools.exact.length > 0 ? (
                  <ul className="space-y-2 mb-3">
                    {relatedSchools.exact.map(s => (
                      <li
                        key={s.id}
                        className="rounded-md border border-gray-200 p-3 flex flex-wrap items-center justify-between gap-2 text-sm"
                      >
                        <div>
                          <span className="font-medium text-gray-900 block">
                            {s.name}
                          </span>
                          <span className="text-xs text-gray-600">
                            {s.sector} · {s.levels.join(' / ')}
                            {s.schoolId ? ` · DepEd ID ${s.schoolId}` : ''}
                          </span>
                        </div>
                        <Link
                          to={`/services/education/find-school?municipality=${encodeURIComponent(selected.municipality)}&q=${encodeURIComponent(s.name)}`}
                          className="text-xs text-primary-700 underline font-medium"
                        >
                          {copy('Details & map', 'Detalye ug mapa')}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-600 mb-3">
                    {copy(
                      `No DepEd school in the directory lists Barangay ${selected.name} directly. Check nearby schools in ${selected.municipality}.`,
                      `Walay eskwelahan sa DepEd sa direktoryo nga direktang naglista sa Barangay ${selected.name}. Tan-awa ang mga duol nga eskwelahan sa ${selected.municipality}.`
                    )}
                  </p>
                )}
                <Link
                  to={`/services/education/find-school?municipality=${encodeURIComponent(selected.municipality)}`}
                  className="text-sm text-primary-700 underline font-medium"
                >
                  {copy(
                    `Browse all ${relatedSchools.townCount} schools in ${selected.municipality}`,
                    `Tan-awa ang tanang ${relatedSchools.townCount} ka eskwelahan sa ${selected.municipality}`
                  )}{' '}
                  →
                </Link>
              </section>

              {/* Municipal Hall / Office Contacts */}
              <section className="border-t border-gray-200 pt-5">
                <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-3">
                  <Building2
                    className="w-5 h-5 text-primary-600"
                    aria-hidden="true"
                  />
                  {copy(
                    `Municipal office contacts (${selected.municipality})`,
                    `Kontak sa opisina sa munisipyo (${selected.municipality})`
                  )}
                </h3>
                {townOffices.length > 0 ? (
                  <ul className="space-y-2.5 text-sm">
                    {townOffices.map(o => (
                      <li
                        key={o.id}
                        className="rounded-md bg-gray-50 p-3 border border-gray-200"
                      >
                        <p className="font-medium text-gray-900">{o.office}</p>
                        {o.address ? (
                          <p className="text-xs text-gray-600 mt-0.5">
                            {o.address}
                          </p>
                        ) : null}
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs">
                          {o.phones.map(p => (
                            <a
                              key={p}
                              href={`tel:${p.replace(/[^+\d]/g, '')}`}
                              className="text-primary-700 underline font-medium"
                            >
                              {p}
                            </a>
                          ))}
                          {o.email ? (
                            <a
                              href={`mailto:${o.email}`}
                              className="text-primary-700 underline break-all"
                            >
                              {o.email}
                            </a>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-600">
                    {copy('See the ', 'Tan-awa ang ')}
                    <Link
                      to="/government/departments/office-directory"
                      className="text-primary-700 underline"
                    >
                      {copy(
                        'provincial and municipal office directory',
                        'direktoryo sa mga opisina sa probinsya ug munisipyo'
                      )}
                    </Link>
                    .
                  </p>
                )}
              </section>

              {/* Emergency Hotlines for this municipality */}
              <section className="border-t border-gray-200 pt-5">
                <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-3">
                  <ShieldCheck
                    className="w-5 h-5 text-primary-600"
                    aria-hidden="true"
                  />
                  {copy(
                    `Emergency hotlines (${selected.municipality})`,
                    `Mga hotline sa emerhensiya (${selected.municipality})`
                  )}
                </h3>
                {townHotlines ? (
                  <div className="space-y-2 text-sm">
                    {townHotlines.note ? (
                      <p className="text-xs text-warning-900 bg-warning-50 border border-warning-300 rounded p-2.5">
                        {townHotlines.note}
                      </p>
                    ) : null}
                    <dl className="grid gap-2 sm:grid-cols-2">
                      {townHotlines.entries.map(e => (
                        <div
                          key={e.office}
                          className="rounded-md border border-gray-200 p-2.5"
                        >
                          <dt className="text-xs font-semibold text-gray-800">
                            {e.office}
                          </dt>
                          <dd className="flex flex-wrap gap-2 mt-1">
                            {e.contactNumbers.map(num => {
                              const digits = num.replace(/[^+\d]/g, '');
                              const tel = /^\d{7}$/.test(digits)
                                ? `035${digits}`
                                : digits;
                              return (
                                <a
                                  key={num}
                                  href={`tel:${tel}`}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 underline"
                                >
                                  <Phone
                                    className="w-3 h-3"
                                    aria-hidden="true"
                                  />
                                  {num}
                                </a>
                              );
                            })}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    {townPolice ? (
                      <p className="text-xs text-gray-600 pt-1">
                        {copy(
                          'Municipal police station:',
                          'Estasyon sa pulis sa munisipyo:'
                        )}{' '}
                        <Link
                          to={`/services/public-safety/police-stations?municipality=${encodeURIComponent(selected.municipality)}`}
                          className="text-primary-700 underline"
                        >
                          {townPolice.name} ({townPolice.address})
                        </Link>
                      </p>
                    ) : null}
                    <div className="pt-2">
                      <Link
                        to={`/hotlines?municipality=${encodeURIComponent(selected.municipality)}`}
                        className="text-sm text-primary-700 underline font-medium"
                      >
                        {copy(
                          `Open printable ${selected.municipality} emergency card`,
                          `Ablihi ang ma-print nga kard sa emerhensiya sa ${selected.municipality}`
                        )}{' '}
                        →
                      </Link>
                    </div>
                  </div>
                ) : null}
              </section>
            </article>
          ) : null}
        </div>
      </Section>
    </>
  );
}
