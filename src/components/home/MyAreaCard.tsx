import { useState } from 'react';
import { Link } from 'react-router';
import {
  MapPin,
  Phone,
  Zap,
  GraduationCap,
  Newspaper,
  ShieldAlert,
  Pencil,
  X,
} from 'lucide-react';
import census from '../../../data/records/census.json';
import hotlinesData from '../../../data/derived/hotlines.json';
import { power } from '../../../data/records/community.json';
import { useHomeArea } from '../../hooks/useHomeArea';
import { useLanguage } from '../../hooks/useLanguage';
import Section from '../ui/Section';

const fmt = (n: number) => n.toLocaleString('en-PH');

function cleanTel(phone: string) {
  return phone.replace(/[^+\d]/g, '');
}

export default function MyAreaCard() {
  const { copy } = useLanguage();
  const { homeArea, setHomeArea, clearHomeArea } = useHomeArea();
  const [editing, setEditing] = useState(false);
  const [townDraft, setTownDraft] = useState(homeArea?.municipality || '');
  const [barangayDraft, setBarangayDraft] = useState(
    homeArea?.barangayPsgc || ''
  );

  const draftTownObj = census.municipalities.find(m => m.name === townDraft);
  const activeTownObj = homeArea
    ? census.municipalities.find(m => m.name === homeArea.municipality) || null
    : null;
  const activeBarangayObj =
    activeTownObj && homeArea?.barangayPsgc
      ? activeTownObj.barangays.find(b => b.psgc === homeArea.barangayPsgc) ||
        null
      : null;

  const townHotlines = activeTownObj
    ? hotlinesData.municipalDirectories.find(
        m => m.municipality === activeTownObj.name
      ) || null
    : null;

  const latestRate = [...power.months].sort((a, b) =>
    b.month.localeCompare(a.month)
  )[0];

  function openEditor() {
    setTownDraft(homeArea?.municipality || '');
    setBarangayDraft(homeArea?.barangayPsgc || '');
    setEditing(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!townDraft) return;
    const brgy = draftTownObj?.barangays.find(b => b.psgc === barangayDraft);
    setHomeArea({
      municipality: townDraft,
      barangayPsgc: brgy?.psgc || '',
      barangayName: brgy?.name || '',
    });
    setEditing(false);
  }

  return (
    <Section className="py-6">
      <div className="rounded-lg border border-primary-200 bg-primary-50/70 p-5 sm:p-6">
        {!homeArea || editing ? (
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <MapPin
                    className="w-5 h-5 text-primary-600 shrink-0"
                    aria-hidden="true"
                  />
                  {copy(
                    'Pin your town or barangay',
                    'I-pin ang imong lungsod o barangay'
                  )}
                </h2>
                <p className="text-sm text-gray-700 mt-1">
                  {copy(
                    'Saved only on this device (no account needed). Quickly see your local hotlines, barangay profile, and town shortcuts across BetterSiquijor.',
                    'Gi-save lang kini sa imong device (walay account nga kinahanglan). Makita dayon ang imong lokal nga hotline, barangay, ug serbisyo.'
                  )}
                </p>
              </div>
              {editing && homeArea && (
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="text-xs text-gray-700 hover:text-gray-900 underline inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy('Cancel', 'Kanselahon')}
                </button>
              )}
            </div>

            <form
              onSubmit={handleSave}
              className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] items-end"
            >
              <div>
                <label
                  htmlFor="my-area-town"
                  className="block text-xs font-semibold text-gray-800 mb-1"
                >
                  {copy('Municipality', 'Lungsod')}
                </label>
                <select
                  id="my-area-town"
                  value={townDraft}
                  onChange={e => {
                    setTownDraft(e.target.value);
                    setBarangayDraft('');
                  }}
                  required
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="">
                    {copy('Choose municipality…', 'Pili og lungsod…')}
                  </option>
                  {census.municipalities.map(m => (
                    <option key={m.psgc} value={m.name}>
                      {m.name} ({m.barangayCount} barangays)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="my-area-barangay"
                  className="block text-xs font-semibold text-gray-800 mb-1"
                >
                  {copy('Barangay (optional)', 'Barangay (opsyonal)')}
                </label>
                <select
                  id="my-area-barangay"
                  value={barangayDraft}
                  onChange={e => setBarangayDraft(e.target.value)}
                  disabled={!draftTownObj}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm disabled:bg-gray-100 disabled:text-gray-500"
                >
                  <option value="">
                    {copy(
                      'All barangays in town',
                      'Tanang barangay sa lungsod'
                    )}
                  </option>
                  {draftTownObj?.barangays.map(b => (
                    <option key={b.psgc} value={b.psgc}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={!townDraft}
                className="rounded-md bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
              >
                {copy('Save my area', 'I-save')}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-700 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy('My pinned area', 'Gipili nga lugar')}
                </p>
                <h2 className="text-xl font-bold text-gray-900 mt-0.5">
                  {activeBarangayObj
                    ? `Barangay ${activeBarangayObj.name}, ${activeTownObj?.name}`
                    : activeTownObj?.name}
                </h2>
                {activeTownObj && (
                  <p className="text-xs text-gray-700 mt-0.5">
                    {activeBarangayObj
                      ? `${activeBarangayObj.classification} · ${copy('2024 population', 'Populasyon sa 2024')}: ${fmt(activeBarangayObj.population)} · PSGC ${activeBarangayObj.psgc}`
                      : `${activeTownObj.barangayCount} barangays · ${copy('2024 population', 'Populasyon sa 2024')}: ${fmt(activeTownObj.population)}`}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={openEditor}
                  className="inline-flex items-center gap-1 text-primary-700 hover:underline font-medium"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy('Change', 'Usba')}
                </button>
                <button
                  type="button"
                  onClick={clearHomeArea}
                  className="text-gray-700 hover:underline"
                >
                  {copy('Remove', 'Tangtanga')}
                </button>
              </div>
            </div>

            {townHotlines && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {townHotlines.entries.slice(0, 4).map(entry => (
                  <div
                    key={entry.office}
                    className="rounded-md border border-primary-200 bg-white p-3"
                  >
                    <p className="text-xs font-semibold text-gray-900 truncate">
                      {entry.office}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-1.5">
                      {entry.contactNumbers.slice(0, 2).map(num => (
                        <a
                          key={num}
                          href={`tel:${cleanTel(num)}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline"
                        >
                          <Phone className="w-3 h-3" aria-hidden="true" />
                          {num}
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium pt-1">
              <Link
                to={`/hotlines?municipality=${encodeURIComponent(homeArea.municipality)}`}
                className="inline-flex items-center gap-1.5 text-primary-700 hover:underline"
              >
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                {copy(
                  `All ${homeArea.municipality} hotlines`,
                  `Tanang hotline sa ${homeArea.municipality}`
                )}{' '}
                →
              </Link>
              <Link
                to={
                  activeBarangayObj
                    ? `/barangays?barangay=${encodeURIComponent(activeBarangayObj.psgc)}`
                    : `/barangays?municipality=${encodeURIComponent(homeArea.municipality)}`
                }
                className="text-primary-700 hover:underline"
              >
                {activeBarangayObj
                  ? copy(
                      'Barangay profile & officials',
                      'Detalye ug opisyal sa barangay'
                    )
                  : copy('Town barangays', 'Mga barangay sa lungsod')}{' '}
                →
              </Link>
              <Link
                to={`/services/citizen-services/brownouts?town=${encodeURIComponent(homeArea.municipality)}`}
                className="inline-flex items-center gap-1.5 text-primary-700 hover:underline"
              >
                <Zap className="w-4 h-4" aria-hidden="true" />
                {copy('Brownouts & rates', 'Brownout ug presyo')}
                {latestRate ? ` (₱${latestRate.rates[0]}/kWh)` : ''} →
              </Link>
              <Link
                to={`/updates?town=${encodeURIComponent(homeArea.municipality)}`}
                className="inline-flex items-center gap-1.5 text-primary-700 hover:underline"
              >
                <Newspaper className="w-4 h-4" aria-hidden="true" />
                {copy('Town updates & advisories', 'Mga balita ug pahibalo')} →
              </Link>
              <Link
                to={`/services/education/find-school?municipality=${encodeURIComponent(homeArea.municipality)}`}
                className="inline-flex items-center gap-1.5 text-primary-700 hover:underline"
              >
                <GraduationCap className="w-4 h-4" aria-hidden="true" />
                {copy('Schools in town', 'Mga eskwelahan')} →
              </Link>
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}
