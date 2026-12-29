import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  Check,
  ClipboardCheck,
  Copy,
  FileText,
  Mail,
  ExternalLink,
} from 'lucide-react';
import census from '../../data/records/census.json';
import community from '../../data/records/community.json';
import officesData from '../../data/records/offices.json';
import facilitiesData from '../../data/records/facilities.json';
import facilityOsm from '../../data/records/facility-osm.json';
import { useLanguage } from '../hooks/useLanguage';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';

const REQUEST_TOPICS = [
  {
    id: 'barangay-officials',
    en: 'Updated roster of Punong Barangays (Barangay Captains)',
    ceb: 'Pinakabag-ong listahan sa mga Punong Barangay (Kapitan)',
    bodyEn:
      'an updated official roster of current Punong Barangays (Barangay Captains) for all barangays in the municipality, including the document date or effective period',
    bodyCeb:
      'ang pinakabag-ong opisyal nga listahan sa mga Punong Barangay (Kapitan) sa tanang barangay sa lungsod, lakip ang petsa sa dokumento',
  },
  {
    id: 'ordinances',
    en: 'Recently enacted Sangguniang Bayan ordinances',
    ceb: 'Mga bag-ong ordinansa sa Sangguniang Bayan',
    bodyEn:
      'copies or an official index of active municipal ordinances enacted by the Sangguniang Bayan (including transport/fare, marine sanctuary, or public market ordinances)',
    bodyCeb:
      'mga kopya o opisyal nga talaan sa mga aktibong ordinansa gikan sa Sangguniang Bayan (lakip ang plete, marine sanctuary, o merkado)',
  },
  {
    id: 'fares',
    en: 'Current tricycle & multicab fare matrix',
    ceb: 'Kasamtangang taripa sa plete sa traysikol ug multicab',
    bodyEn:
      'the current approved municipal tricycle and local transport fare matrix (with ordinance number and effective date)',
    bodyCeb:
      'ang kasamtangang giaprobahan nga taripa sa plete sa traysikol ug lokal nga transportasyon (lakip ang numero sa ordinansa ug petsa)',
  },
  {
    id: 'budget',
    en: 'Annual Investment Program (AIP) & Municipal Budget',
    ceb: 'Annual Investment Program (AIP) ug Badyet sa Munisipyo',
    bodyEn:
      'the latest Annual Investment Program (AIP) and Full Disclosure Policy (FDP) financial reports for the municipality',
    bodyCeb:
      'ang pinakabag-ong Annual Investment Program (AIP) ug mga taho sa Full Disclosure Policy (FDP) sa lungsod',
  },
];

export default function VerifyData() {
  const { copy } = useLanguage();
  const [selectedTown, setSelectedTown] = useState(
    census.municipalities[0].name
  );
  const [topicId, setTopicId] = useState(REQUEST_TOPICS[0].id);
  const [copiedLetter, setCopiedLetter] = useState(false);

  const townCoverage = useMemo(() => {
    return census.municipalities.map(m => {
      const officials = community.listings['barangay-officials'].filter(
        o => o.town === m.name
      ).length;
      const ordinances = community.listings.ordinances.filter(
        o => o.town === m.name
      ).length;
      const infra = community.listings.infrastructure.filter(
        o => o.town === m.name
      ).length;
      const markets = community.listings['public-markets'].filter(
        o => o.town === m.name
      ).length;
      return {
        name: m.name,
        slug: m.slug,
        barangays: m.barangayCount,
        officials,
        ordinances,
        infra,
        markets,
      };
    });
  }, []);

  const totalBarangays = census.municipalities.reduce(
    (s, m) => s + m.barangayCount,
    0
  );
  const verifiedOfficials = community.listings['barangay-officials'].length;
  const osmMappedCount = Object.keys(facilityOsm.byId).length;

  const targetOffice = useMemo(() => {
    const slug = selectedTown.toLowerCase().replace(/\s+/g, '-');
    return (
      officesData.offices.find(o => o.id === `${slug}-municipal-mayor`) ||
      officesData.offices.find(o =>
        o.scope.toLowerCase().includes(selectedTown.toLowerCase())
      ) ||
      null
    );
  }, [selectedTown]);

  const activeTopic =
    REQUEST_TOPICS.find(t => t.id === topicId) || REQUEST_TOPICS[0];

  const letterText = useMemo(() => {
    const recipient = targetOffice
      ? `${targetOffice.office}${targetOffice.address ? `\n${targetOffice.address}` : ''}`
      : `Office of the Municipal Mayor / Sangguniang Bayan\nMunicipality of ${selectedTown}, Siquijor`;
    return copy(
      `To: ${recipient}\n\nSubject: Public Document Request — ${activeTopic.en} (${selectedTown})\n\nGood day,\n\nUnder the People’s Constitutional Right to Information and the DILG Full Disclosure Policy, I respectfully request a copy or public link to ${activeTopic.bodyEn} for the Municipality of ${selectedTown}, Siquijor.\n\nIf the record is already posted online (e.g., on an official website or DILG portal), sharing the direct link and document date would be greatly appreciated.\n\nThank you very much for your assistance.\n\nRespectfully,\n[Your Name]\n[Your Contact Number / Email]`,
      `Ngadto sa: ${recipient}\n\nHilisgutan: Hangyo alang sa Publikong Dokumento — ${activeTopic.ceb} (${selectedTown})\n\nMaayong adlaw,\n\nUbos sa katungod sa katawhan sa impormasyon ug sa DILG Full Disclosure Policy, malumo kong mangayo og kopya o publikong link alang sa ${activeTopic.bodyCeb} sa Lungsod sa ${selectedTown}, Siquijor.\n\nKon naa na kini naka-post online, dako kaayong tabang kon mapaambit ang link ug petsa sa dokumento.\n\nDaghang salamat sa inyong tabang.\n\nMatinahuron,\n[Imong Ngalan]\n[Imong Numero / Email]`
    );
  }, [targetOffice, selectedTown, activeTopic, copy]);

  async function handleCopyLetter() {
    try {
      await navigator.clipboard.writeText(letterText);
      setCopiedLetter(true);
      window.setTimeout(() => setCopiedLetter(false), 2000);
    } catch {
      // Ignore clipboard failures.
    }
  }

  const mailtoHref = targetOffice?.email
    ? `mailto:${encodeURIComponent(targetOffice.email)}?subject=${encodeURIComponent(
        `Public Document Request — ${activeTopic.en} (${selectedTown})`
      )}&body=${encodeURIComponent(letterText)}`
    : null;

  return (
    <>
      <SEO
        title={copy(
          'Help Verify Siquijor Data & FOI Request Generator',
          'Tabang sa Pag-verify sa Datos ug FOI Generator'
        )}
        description={copy(
          'See exact Siquijor data coverage gaps by municipality and generate public document request letters to help verify barangay officials, ordinances, fares, and projects.',
          'Tan-awa ang kulang nga datos sa matag lungsod sa Siquijor ug paghimo og sulat aron mangayo og publikong dokumento.'
        )}
      />
      <Section>
        <Breadcrumbs className="mb-5" />
        <Heading>
          {copy(
            'Help verify Siquijor data',
            'Tabangi sa pag-verify sa datos sa Siquijor'
          )}
        </Heading>
        <p className="text-gray-700 mb-6 max-w-3xl">
          {copy(
            'BetterSiquijor only publishes records backed by dated public sources. Below is our live coverage across all six municipalities—showing exactly where local volunteers and residents can help verify missing records.',
            'Mga rekord lang nga adunay petsa ug publikong tinubdan ang gimantala sa BetterSiquijor. Makita sa ubos ang kasamtangang coverage sa unom ka lungsod ug asa makatabang ang mga boluntaryo.'
          )}
        </p>

        {/* Top coverage KPI cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <div className="rounded-lg border border-gray-300 bg-surface p-4">
            <p className="text-xs font-semibold text-gray-600 uppercase">
              {copy('Barangay officials verified', 'Mga kapitan nga na-verify')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {verifiedOfficials} / {totalBarangays}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {copy(
                `${totalBarangays - verifiedOfficials} barangays still need dated rosters`,
                `${totalBarangays - verifiedOfficials} ka barangay ang nagkinahanglan pa og listahan`
              )}
            </p>
          </div>
          <div className="rounded-lg border border-gray-300 bg-surface p-4">
            <p className="text-xs font-semibold text-gray-600 uppercase">
              {copy('Municipal ordinances', 'Mga ordinansa sa munisipyo')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {community.listings.ordinances.length}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {copy(
                'Need verified SB ordinance texts across all 6 towns',
                'Nagkinahanglan pa og kopya sa ordinansa sa 6 ka lungsod'
              )}
            </p>
          </div>
          <div className="rounded-lg border border-gray-300 bg-surface p-4">
            <p className="text-xs font-semibold text-gray-600 uppercase">
              {copy(
                'Infrastructure & power logs',
                'Imprastraktura ug brownout'
              )}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {community.listings.infrastructure.length} ·{' '}
              {community.power.notices.length}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {copy(
                'Projects tracked · PROSIELCO notices logged',
                'Mga proyekto · Mga pahibalo sa PROSIELCO'
              )}
            </p>
          </div>
          <div className="rounded-lg border border-gray-300 bg-surface p-4">
            <p className="text-xs font-semibold text-gray-600 uppercase">
              {copy('Mapped facilities (OSM)', 'Mga pasilidad sa mapa (OSM)')}
            </p>
            <p className="text-2xl font-bold text-primary-900 mt-1 tabular-nums">
              {osmMappedCount} / {facilitiesData.facilities.length}+
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {copy(
                'Hospitals, RHUs, police, fire, ports & airport',
                'Ospital, RHU, pulis, bombero, pantalan ug tugpahanan'
              )}
            </p>
          </div>
        </div>

        {/* Per-municipality coverage matrix */}
        <section className="mb-10">
          <Heading level={2} className="mb-3 flex items-center gap-2">
            <ClipboardCheck
              className="w-6 h-6 text-primary-600"
              aria-hidden="true"
            />
            {copy(
              'Per-municipality data coverage',
              'Coverage sa datos matag lungsod'
            )}
          </Heading>
          <div className="overflow-x-auto border border-gray-300 rounded-lg bg-surface">
            <table className="w-full text-sm text-left">
              <thead className="bg-primary-50 text-gray-900">
                <tr>
                  <th scope="col" className="p-3.5">
                    {copy('Municipality', 'Lungsod')}
                  </th>
                  <th scope="col" className="p-3.5">
                    {copy('Barangay officials', 'Mga kapitan')}
                  </th>
                  <th scope="col" className="p-3.5">
                    {copy('Ordinances', 'Ordinansa')}
                  </th>
                  <th scope="col" className="p-3.5">
                    {copy('Infrastructure', 'Imprastraktura')}
                  </th>
                  <th scope="col" className="p-3.5">
                    {copy('Markets', 'Merkado')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 tabular-nums">
                {townCoverage.map(t => (
                  <tr key={t.slug} className="hover:bg-gray-50">
                    <th scope="row" className="p-3.5 font-semibold">
                      <Link
                        to={`/government/municipalities/${t.slug}`}
                        className="text-primary-700 hover:underline"
                      >
                        {t.name}
                      </Link>
                    </th>
                    <td className="p-3.5">
                      {t.officials} / {t.barangays}
                    </td>
                    <td className="p-3.5">{t.ordinances}</td>
                    <td className="p-3.5">{t.infra}</td>
                    <td className="p-3.5">{t.markets}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            <Link
              to="/government/sources/corrections"
              className="text-primary-700 underline font-medium"
            >
              {copy(
                'Read source & correction guidelines',
                'Basaha ang giya sa tinubdan ug pagtul-id'
              )}{' '}
              →
            </Link>
            <a
              href="https://github.com/BetterSiquijor/BetterSiquijor/issues/new"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary-700 underline font-medium"
            >
              {copy(
                'Submit a verified source on GitHub',
                'Isumite ang tinubdan sa GitHub'
              )}
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* FOI / Public Document Request Generator */}
        <section className="rounded-lg border border-primary-200 bg-primary-50/50 p-5 sm:p-6">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-2">
            <FileText className="w-5 h-5 text-primary-700" aria-hidden="true" />
            {copy(
              'Public Document / FOI Request Letter Generator',
              'Tigbuhat og Sulat alang sa Publikong Dokumento (FOI)'
            )}
          </h2>
          <p className="text-sm text-gray-700 mb-4 max-w-3xl">
            {copy(
              'Want to help verify ordinances, fare matrices, or barangay rosters? Pick a municipality and record type to generate a polite request addressed to the published municipal office.',
              'Gusto motabang sa pag-verify sa mga ordinansa, taripa sa plete, o listahan sa kapitan? Pili og lungsod ug dokumento aron makahimo og sulat ngadto sa munisipyo.'
            )}
          </p>

          <div className="grid gap-4 md:grid-cols-2 mb-4">
            <div>
              <label
                htmlFor="foi-town"
                className="block text-xs font-semibold text-gray-800 mb-1"
              >
                {copy('Municipality', 'Lungsod')}
              </label>
              <select
                id="foi-town"
                value={selectedTown}
                onChange={e => setSelectedTown(e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2.5 text-sm"
              >
                {census.municipalities.map(m => (
                  <option key={m.psgc} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="foi-topic"
                className="block text-xs font-semibold text-gray-800 mb-1"
              >
                {copy('Document to request', 'Dokumentong pangayoon')}
              </label>
              <select
                id="foi-topic"
                value={topicId}
                onChange={e => setTopicId(e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2.5 text-sm"
              >
                {REQUEST_TOPICS.map(t => (
                  <option key={t.id} value={t.id}>
                    {copy(t.en, t.ceb)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <pre className="whitespace-pre-wrap font-sans text-sm bg-surface border border-gray-300 rounded-md p-4 text-gray-800 mb-4">
            {letterText}
          </pre>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleCopyLetter()}
              className="inline-flex items-center gap-2 rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
            >
              {copiedLetter ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  {copy('Copied letter', 'Nakopya na ang sulat')}
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  {copy('Copy letter', 'Kopyaha ang sulat')}
                </>
              )}
            </button>
            {mailtoHref && (
              <a
                href={mailtoHref}
                className="inline-flex items-center gap-2 rounded-md border border-primary-600 bg-surface px-4 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-50"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                {copy(
                  `Open email to ${selectedTown}`,
                  `Ablihi ang email para sa ${selectedTown}`
                )}
              </a>
            )}
          </div>
          {targetOffice?.email && (
            <p className="text-xs text-gray-600 mt-3">
              {copy('Published office email:', 'Email sa opisina:')}{' '}
              <span className="font-mono">{targetOffice.email}</span> (
              {targetOffice.office})
            </p>
          )}
        </section>
      </Section>
    </>
  );
}
