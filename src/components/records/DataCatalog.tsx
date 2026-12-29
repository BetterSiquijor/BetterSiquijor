import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  ArrowRight,
  BookOpen,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  GraduationCap,
  Landmark,
  Map as MapIcon,
  RotateCcw,
  Search,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import catalog from '../../../data/derived/data-catalog.json';
import { useLanguage } from '../../hooks/useLanguage';

type CatalogDataset = (typeof catalog.datasets)[number];
type CatalogDownload = CatalogDataset['downloads'][number];

const FORMATS = ['CSV', 'JSON', 'GeoJSON', 'PMTiles', 'PDF'] as const;

const CATEGORY_ICONS: Record<string, typeof Database> = {
  governance: Landmark,
  'power-transit': Zap,
  'safety-health': ShieldAlert,
  education: GraduationCap,
  'maps-geo': MapIcon,
  'community-guides': BookOpen,
};

const FORMAT_STYLES: Record<string, string> = {
  CSV: 'bg-success-50 text-success-800 border-success-200 hover:bg-success-100',
  JSON: 'bg-primary-50 text-primary-800 border-primary-200 hover:bg-primary-100',
  GeoJSON: 'bg-accent-50 text-accent-800 border-accent-200 hover:bg-accent-100',
  PMTiles:
    'bg-secondary-50 text-secondary-800 border-secondary-200 hover:bg-secondary-100',
  PDF: 'bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200',
};

function formatBytes(bytes: number | null): string | null {
  if (bytes === null || !Number.isFinite(bytes)) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatIsoDate(iso: string, bisaya: boolean): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const enMonths = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const cebMonths = [
    'Ene',
    'Peb',
    'Mar',
    'Abr',
    'May',
    'Hun',
    'Hul',
    'Ago',
    'Sep',
    'Okt',
    'Nob',
    'Dis',
  ];
  const months = bisaya ? cebMonths : enMonths;
  return `${d} ${months[m - 1]} ${y}`;
}

function DownloadChip({ dl }: { dl: CatalogDownload }) {
  const { copy } = useLanguage();
  const size = formatBytes(dl.sizeBytes);
  const style =
    FORMAT_STYLES[dl.format] ||
    'bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200';
  const isPdf = dl.format === 'PDF';
  return (
    <a
      href={dl.href}
      download={isPdf ? undefined : true}
      target={isPdf ? '_blank' : undefined}
      rel={isPdf ? 'noopener noreferrer' : undefined}
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${style}`}
    >
      <Download className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{copy(dl.labelEn, dl.labelCeb)}</span>
      {size && <span className="opacity-75 font-mono">({size})</span>}
    </a>
  );
}

function DatasetCard({
  ds,
  showCategoryBadge,
  categoryLabel,
}: {
  ds: CatalogDataset;
  showCategoryBadge: boolean;
  categoryLabel: string;
}) {
  const { bisaya, copy } = useLanguage();
  const primaryDownloads =
    ds.downloads.length <= 3
      ? ds.downloads
      : ds.downloads.filter(d => d.kind === 'primary');
  const extraDownloads =
    ds.downloads.length <= 3
      ? []
      : ds.downloads.filter(d => d.kind !== 'primary');

  return (
    <article className="flex flex-col justify-between rounded-lg border border-gray-300 bg-white p-5 shadow-2xs transition-colors hover:border-primary-300">
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          {showCategoryBadge && (
            <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800">
              {categoryLabel}
            </span>
          )}
          {'inlineDataset' in ds && ds.inlineDataset && (
            <span className="inline-flex items-center rounded-full bg-primary-50 border border-primary-200 px-2.5 py-0.5 text-xs font-medium text-primary-800">
              {copy('Interactive table here', 'Interactive nga talaan dinhi')}
            </span>
          )}
          {ds.license && (
            <span className="inline-flex items-center rounded-full bg-success-50 border border-success-200 px-2.5 py-0.5 text-xs font-medium text-success-800">
              {ds.license}
            </span>
          )}
        </div>

        <h3 className="text-lg font-bold text-gray-900 leading-snug">
          <Link
            to={ds.viewer.path}
            className="hover:text-primary-700 hover:underline"
          >
            {copy(ds.titleEn, ds.titleCeb)}
          </Link>
        </h3>

        <p className="mt-1.5 text-xs font-semibold text-primary-800">
          {copy(ds.metricsEn, ds.metricsCeb)}
        </p>

        <p className="mt-2 text-sm text-gray-700 leading-relaxed">
          {copy(ds.summaryEn, ds.summaryCeb)}
        </p>

        <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
          <div>
            <dt className="inline font-medium text-gray-800">
              {copy('Publisher:', 'Tigpatik:')}{' '}
            </dt>
            <dd className="inline">{ds.publisher}</dd>
          </div>
          <div>
            <dt className="inline font-medium text-gray-800">
              {copy('Coverage:', 'Sakop:')}{' '}
            </dt>
            <dd className="inline">{copy(ds.periodEn, ds.periodCeb)}</dd>
          </div>
          <div>
            <dt className="inline font-medium text-gray-800">
              {copy('Reviewed:', 'Gisusi:')}{' '}
            </dt>
            <dd className="inline font-mono">
              {formatIsoDate(ds.reviewedAt, bisaya)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 border-t border-gray-200 pt-3.5 space-y-3">
        <div>
          <p className="text-xs font-semibold text-gray-700 mb-2">
            {copy('Downloads', 'Mga ma-download')}
          </p>
          <div className="flex flex-wrap gap-2">
            {primaryDownloads.map(dl => (
              <DownloadChip key={dl.href} dl={dl} />
            ))}
          </div>
          {extraDownloads.length > 0 && (
            <details className="mt-2">
              <summary className="cursor-pointer text-xs font-medium text-primary-700 hover:underline">
                {copy(
                  `More files: source registers & raw exports (${extraDownloads.length})`,
                  `Dugang nga file: tinubdan ug orihinal nga export (${extraDownloads.length})`
                )}
              </summary>
              <div className="mt-2 flex flex-wrap gap-2">
                {extraDownloads.map(dl => (
                  <DownloadChip key={dl.href} dl={dl} />
                ))}
              </div>
            </details>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-sm">
          <Link
            to={ds.viewer.path}
            className="inline-flex items-center gap-1.5 font-semibold text-primary-700 hover:underline"
          >
            {copy(ds.viewer.labelEn, ds.viewer.labelCeb)}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          {ds.relatedLinks.map(rel => (
            <Link
              key={rel.path}
              to={rel.path}
              className="text-xs font-medium text-gray-700 underline hover:text-primary-700"
            >
              {copy(rel.labelEn, rel.labelCeb)}
            </Link>
          ))}
        </div>
      </div>
    </article>
  );
}

export default function DataCatalog() {
  const { bisaya, copy } = useLanguage();
  const [params, setParams] = useSearchParams();

  const query = (params.get('q') || '').slice(0, 120);
  const category = params.get('category') || '';
  const format = params.get('format') || '';

  const categoryById = useMemo(
    () => new Map(catalog.categories.map(c => [c.id, c])),
    []
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ds of catalog.datasets) {
      counts.set(ds.category, (counts.get(ds.category) || 0) + 1);
    }
    return counts;
  }, []);

  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);

  const filtered = useMemo(() => {
    return catalog.datasets.filter(ds => {
      if (category && ds.category !== category) return false;
      if (format && !ds.downloads.some(d => d.format === format)) return false;
      if (words.length > 0) {
        const haystack = [
          ds.id,
          ds.titleEn,
          ds.titleCeb,
          ds.summaryEn,
          ds.summaryCeb,
          ds.metricsEn,
          ds.metricsCeb,
          ds.periodEn,
          ds.periodCeb,
          ds.publisher,
          ds.license || '',
          ...ds.keywords,
          ...ds.downloads.flatMap(d => [d.format, d.labelEn, d.labelCeb]),
          ...ds.relatedLinks.flatMap(r => [r.labelEn, r.labelCeb]),
        ]
          .join(' ')
          .toLowerCase();
        if (!words.every(w => haystack.includes(w))) return false;
      }
      return true;
    });
  }, [category, format, words]);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    next.delete('dataset');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  function clearFilters() {
    setParams({}, { replace: true });
  }

  const hasFilters = Boolean(query || category || format);
  const grouped = !hasFilters;

  return (
    <div className="space-y-8">
      <p className="text-gray-700 max-w-3xl">
        {copy(
          'Browse and download every verified Siquijor dataset published on BetterSiquijor—covering census barangays, officials, offices, provincial finances, salaries, PROSIELCO outage archives, ferries, emergency hotlines, Project NOAH hazards, schools, colleges, OpenStreetMap layers, community directories, and primary source registers.',
          'Tan-awa ug i-download ang tanang gisusi nga dataset sa Siquijor sa BetterSiquijor—lakip ang sensus sa barangay, opisyal, opisina, panalapi sa probinsya, sweldo, arkibo sa brownout sa PROSIELCO, barko, hotline sa emerhensiya, peligro sa Project NOAH, eskwelahan, kolehiyo, mapa sa OpenStreetMap, direktoryo sa komunidad, ug talaan sa tinubdan.'
        )}
      </p>

      {/* Live summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-primary-200 bg-primary-50/70 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary-800">
            {copy('Published datasets', 'Gipublikar nga dataset')}
          </p>
          <p className="mt-1 text-2xl font-bold text-primary-900 tabular-nums">
            {catalog.metadata.datasetCount}
          </p>
          <p className="mt-0.5 text-xs text-primary-900">
            {copy(
              `Across ${catalog.categories.length} topic areas`,
              `Sa ${catalog.categories.length} ka kategorya`
            )}
          </p>
        </div>
        <div className="rounded-lg border border-gray-300 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">
            {copy('Downloadable files', 'Ma-download nga file')}
          </p>
          <p className="mt-1 text-2xl font-bold text-gray-900 tabular-nums">
            {catalog.metadata.downloadFileCount}
          </p>
          <p className="mt-0.5 text-xs text-gray-600">
            CSV, JSON, GeoJSON, PMTiles &amp; PDF
          </p>
        </div>
        <div className="rounded-lg border border-gray-300 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">
            {copy('Cited primary sources', 'Gikutlo nga tinubdan')}
          </p>
          <p className="mt-1 text-2xl font-bold text-gray-900 tabular-nums">
            {catalog.metadata.sourceCount.toLocaleString('en-PH')}
          </p>
          <p className="mt-0.5 text-xs text-gray-600">
            <Link
              to="/government/sources/catalogue"
              className="text-primary-700 underline"
            >
              {copy('View source register', 'Tan-awa ang talaan')} →
            </Link>
          </p>
        </div>
        <div className="rounded-lg border border-gray-300 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">
            {copy('Latest data review', 'Pinakabag-ong pagsusi')}
          </p>
          <p className="mt-1 text-2xl font-bold text-gray-900 tabular-nums">
            {formatIsoDate(catalog.metadata.latestReviewedAt, bisaya)}
          </p>
          <p className="mt-0.5 text-xs text-gray-600">
            <a
              href="/data/data-catalog.json"
              download
              className="text-primary-700 underline"
            >
              {copy('Download catalog JSON', 'I-download ang manifest JSON')}
            </a>
          </p>
        </div>
      </div>

      {/* Search & format filters */}
      <div className="rounded-lg border border-gray-300 bg-gray-50 p-4 sm:p-5 space-y-4">
        <div className="grid gap-4 md:grid-cols-[1fr_14rem]">
          <div>
            <label
              htmlFor="catalog-search"
              className="block text-sm font-medium text-gray-900 mb-1.5"
            >
              {copy(
                'Search all Siquijor datasets',
                'Pangita sa tanang dataset'
              )}
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="size-4 absolute left-3 top-3.5 text-gray-600"
              />
              <input
                id="catalog-search"
                type="search"
                value={query}
                maxLength={120}
                onChange={e => update('q', e.target.value)}
                placeholder={copy(
                  'e.g. brownouts, NOAH landslide, schools, ferries, salaries, CSV…',
                  'pananglitan: brownout, NOAH, eskwelahan, barko, sweldo, CSV…'
                )}
                className="w-full rounded-md border border-gray-300 bg-white pl-9 pr-3 py-2.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="catalog-format"
              className="block text-sm font-medium text-gray-900 mb-1.5"
            >
              {copy('File format', 'Pormat sa file')}
            </label>
            <select
              id="catalog-format"
              value={format}
              onChange={e => update('format', e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="">{copy('All formats', 'Tanang pormat')}</option>
              {FORMATS.map(f => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category filter pills */}
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label={copy('Filter by category', 'Salain sumala sa kategorya')}
        >
          <button
            type="button"
            onClick={() => update('category', '')}
            aria-pressed={!category}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              !category
                ? 'bg-primary-600 text-white'
                : 'border border-gray-300 bg-white text-gray-800 hover:bg-primary-50'
            }`}
          >
            {copy('All categories', 'Tanang kategorya')} (
            {catalog.datasets.length})
          </button>
          {catalog.categories.map(cat => {
            const active = category === cat.id;
            const count = categoryCounts.get(cat.id) || 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => update('category', active ? '' : cat.id)}
                aria-pressed={active}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-primary-600 text-white'
                    : 'border border-gray-300 bg-white text-gray-800 hover:bg-primary-50'
                }`}
              >
                {copy(cat.en, cat.ceb)} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-700">
          <p role="status">
            {copy(
              `Showing ${filtered.length} of ${catalog.datasets.length} datasets`,
              `Gipakita ang ${filtered.length} sa ${catalog.datasets.length} ka dataset`
            )}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-semibold text-primary-700 underline"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              {copy('Clear filters', 'Hawani ang filter')}
            </button>
          )}
        </div>
      </div>

      {/* Dataset listing */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-gray-300 bg-white p-8 text-center">
          <p className="text-gray-700 mb-3">
            {copy(
              'No datasets match these filters. Try another keyword or clear your filters.',
              'Walay dataset nga mitugma sa imong filter. Sulayi ang laing pulong o hawani ang filter.'
            )}
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="text-sm font-semibold text-primary-700 underline"
          >
            {copy('Show all datasets', 'Ipakita ang tanang dataset')}
          </button>
        </div>
      ) : grouped ? (
        <div className="space-y-10">
          {catalog.categories.map(cat => {
            const items = catalog.datasets.filter(d => d.category === cat.id);
            if (!items.length) return null;
            const Icon = CATEGORY_ICONS[cat.id] || Database;
            return (
              <section key={cat.id} aria-labelledby={`cat-${cat.id}`}>
                <div className="flex items-center gap-2.5 mb-4 border-b border-gray-200 pb-2">
                  <Icon
                    className="size-5 text-primary-600 shrink-0"
                    aria-hidden="true"
                  />
                  <h2
                    id={`cat-${cat.id}`}
                    className="text-xl font-bold text-gray-900"
                  >
                    {copy(cat.en, cat.ceb)}
                  </h2>
                  <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700">
                    {items.length}
                  </span>
                </div>
                <div className="grid gap-5 lg:grid-cols-2">
                  {items.map(ds => (
                    <DatasetCard
                      key={ds.id}
                      ds={ds}
                      showCategoryBadge={false}
                      categoryLabel={copy(cat.en, cat.ceb)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {filtered.map(ds => {
            const cat = categoryById.get(ds.category);
            return (
              <DatasetCard
                key={ds.id}
                ds={ds}
                showCategoryBadge={true}
                categoryLabel={cat ? copy(cat.en, cat.ceb) : ds.category}
              />
            );
          })}
        </div>
      )}

      {/* Companion national budget & open data policy strip */}
      <section className="rounded-lg border border-primary-200 bg-primary-50/50 p-5 sm:p-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <FileSpreadsheet
                className="size-5 text-primary-700"
                aria-hidden="true"
              />
              {copy(
                'National Budget for Siquijor (Companion Portal)',
                'Nasodnong Badyet alang sa Siquijor (Kaubang Portal)'
              )}
            </h2>
            <p className="mt-2 text-sm text-gray-700">
              {copy(
                'Explore FY 2027 proposed national projects, DPWH district allocations, and enacted General Appropriations Act (GAA) budgets for Siquijor from 2020–2026.',
                'Susiha ang gisugyot nga mga proyekto sa 2027, pondo sa DPWH district office, ug giaprobahang badyet (GAA) alang sa Siquijor gikan 2020–2026.'
              )}
            </p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-primary-700">
              <a
                href="https://budget.bettersiquijor.org"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 underline"
              >
                budget.bettersiquijor.org
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://budget.bettersiquijor.org/gaa"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 underline"
              >
                {copy('Enacted budgets (2020–2026)', 'Giaprobahang badyet')}
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Database
                className="size-5 text-primary-700"
                aria-hidden="true"
              />
              {copy(
                'Data standards & reuse',
                'Sumbanan ug paggamit pag-usab sa datos'
              )}
            </h2>
            <p className="mt-2 text-sm text-gray-700">
              {copy(
                'BetterSiquijor only publishes records backed by dated official documents or open community datasets. Missing values stay null, source disagreements are preserved, and every file above is regenerated from canonical records.',
                'Mga rekord lang nga adunay opisyal nga dokumento o open dataset ang gimantala sa BetterSiquijor. Walay giimbento nga numero, gipreserbar ang mga kalainan sa tinubdan, ug tanang file gi-generate gikan sa nag-unang rekord.'
              )}
            </p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-primary-700">
              <Link to="/verify" className="underline">
                {copy(
                  'Help verify missing records',
                  'Tabangi sa pag-verify sa datos'
                )}{' '}
                →
              </Link>
              <Link to="/government/sources/corrections" className="underline">
                {copy('Suggest a correction', 'Isugyot ang pagtul-id')} →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
