import { ExternalLink } from 'lucide-react';
import { useFilters } from '../../hooks/useFilters';
import { Link } from 'react-router';
import { municipalities, province } from '../../../data/records/census.json';
import { schools } from '../../../data/derived/schools.json';
import { facilities } from '../../../data/records/facilities.json';
import { comparison } from '../../../data/records/community.json';
import { MUNICIPAL_PORTAL_BY_SLUG } from '../../data/municipalPortals';
import { useLanguage } from '../../hooks/useLanguage';
import { Evidence, linkStyle, Select } from './Controls';
import Report from '../Report';

const towns = municipalities.map(m => ({
  ...m,
  ...comparison.finances.find(f => f.town === m.name)!,
  schoolCount: schools.filter(s => s.municipality === m.name).length,
  hospitals: facilities.filter(
    f => f.kind === 'hospital' && f.municipality === m.name
  ),
  urban: m.barangays.filter(b => b.classification === 'Urban').length,
}));
export default function Compare() {
  const { copy, label } = useLanguage();
  const { get, set, reset } = useFilters();
  const selected = towns.filter(m => get('towns').split(',').includes(m.slug));
  const active = selected.length ? selected : towns;
  const metrics = {
    revenue: copy('Local revenues', 'Lokal nga kita'),
    income: copy(
      'Total current operating income',
      'Kinatibuk-ang kita sa operasyon'
    ),
    population: copy('2024 population', 'Populasyon sa 2024'),
    barangayCount: copy('Barangays', 'Mga barangay'),
    schoolCount: copy('Listed schools', 'Mga eskwelahan sa lista'),
    urban: copy('Urban barangays', 'Mga barangay nga urban'),
  };
  const by =
    (Object.keys(metrics) as (keyof typeof metrics)[]).find(
      key => key === get('sort')
    ) || 'population';
  const rows = [...active].sort((a, b) => b[by] - a[by]);
  return (
    <>
      <fieldset className="mb-4">
        <legend className="text-sm font-semibold mb-3">
          {copy(
            'Choose towns to compare. Leave all unchecked to show all six.',
            'Pilia ang mga lungsod nga itandi. Kon walay gipili, makita ang tanang unom.'
          )}
        </legend>
        <div className="flex gap-2 flex-wrap">
          {towns.map(t => (
            <label
              key={t.slug}
              className="inline-flex items-center px-3 py-2 border rounded-md text-sm text-primary-800 border-primary-200 cursor-pointer"
            >
              <input
                type="checkbox"
                className="mr-2"
                checked={selected.includes(t)}
                onChange={e =>
                  set(
                    'towns',
                    (e.target.checked
                      ? [...selected, t]
                      : selected.filter(s => s !== t)
                    )
                      .map(s => s.slug)
                      .join(',')
                  )
                }
              />
              {t.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex items-end gap-4 mb-5">
        <Select
          label={copy('Rank by', 'Han-aya sumala sa')}
          value={metrics[by]}
          onChange={v =>
            set('sort', Object.keys(metrics)[Object.values(metrics).indexOf(v)])
          }
          options={Object.values(metrics)}
        />
        <button className={linkStyle + ' py-2'} onClick={reset}>
          {copy('Reset', 'Ibalik')}
        </button>
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {rows.map(m => (
          <article
            className="rounded-lg border border-gray-200 p-5"
            key={m.slug}
          >
            <h2 className="text-xl font-semibold">
              <Link
                className={linkStyle}
                to={'/government/municipalities/' + m.slug}
              >
                {m.name}
              </Link>
            </h2>
            <p className="my-2">
              {metrics[by]} ·{' '}
              <b>
                {(by === 'income' || by === 'revenue') &&
                  'FY ' + comparison.fiscalYear + ' · ₱'}
                {m[by].toLocaleString('en-PH')}
              </b>
            </p>
            <div className="bg-primary-50 rounded h-2 mb-4" aria-hidden="true">
              <div
                className="bg-primary-600 rounded h-2"
                style={{
                  width:
                    (100 * m[by]) / Math.max(1, ...towns.map(t => t[by])) + '%',
                }}
              />
            </div>
            <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-sm tabular-nums text-gray-800">
              <dt className="col-span-2 font-semibold">
                FY {comparison.fiscalYear} · BLGF
              </dt>
              <dt>{metrics.revenue}</dt>
              <dd>₱{m.revenue.toLocaleString('en-PH')}</dd>
              <dt>{metrics.income}</dt>
              <dd>₱{m.income.toLocaleString('en-PH')}</dd>
              <dt>{copy('Local share', 'Bahin sa lokal nga kita')}</dt>
              <dd>{m.ratio}</dd>
              <dt>
                {copy(
                  'Development fund (20% of NTA)',
                  'Pondo sa kalamboan (20% sa NTA)'
                )}
              </dt>
              <dd>₱{m.developmentFund.toLocaleString('en-PH')}</dd>
              <dt>{copy('Development fund spending', 'Nagasto sa pondo')}</dt>
              <dd>
                {m.expenditures === null
                  ? copy('Unreported', 'Walay kantidad')
                  : '₱' + m.expenditures.toLocaleString('en-PH')}
              </dd>
              <dt>
                {copy(
                  'Published disbursement rate',
                  'Gipatik nga porsiyento sa nagasto'
                )}
              </dt>
              <dd>{m.disbursement}</dd>
              <dt className="col-span-2 font-semibold mt-2">
                {copy('Community', 'Komunidad')}
              </dt>
              <dt>{metrics.population}</dt>
              <dd>{m.population.toLocaleString('en-PH')}</dd>
              <dt>
                {copy('Share of province', 'Bahin sa populasyon sa probinsya')}
              </dt>
              <dd>
                {((m.population * 100) / province.population).toFixed(2)}%
              </dd>
              <dt>{metrics.barangayCount}</dt>
              <dd>{m.barangayCount}</dd>
              <dt>{metrics.urban}</dt>
              <dd>{m.urban}</dd>
              <dt>{copy('PSA income class', 'Klase sa kita sa PSA')}</dt>
              <dd>{label(m.incomeClass)}</dd>
              <dt>
                <Link
                  className={linkStyle}
                  to={
                    '/services/education/find-school?municipality=' +
                    encodeURIComponent(m.name)
                  }
                >
                  {metrics.schoolCount}
                </Link>
              </dt>
              <dd>{m.schoolCount}</dd>
            </dl>
            <div className="text-sm my-3">
              {m.hospitals.map(f => (
                <Link
                  key={f.id}
                  className={linkStyle}
                  to={
                    '/services/health/hospitals?municipality=' +
                    encodeURIComponent(m.name)
                  }
                >
                  {f.name}
                </Link>
              ))}
              {!m.hospitals.length &&
                copy(
                  'No hospital listed in the directory.',
                  'Walay ospital nga nalista sa direktoryo.'
                )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <a className={linkStyle} href={m.sourceUrl}>
                PSA · {m.name}
              </a>
              {MUNICIPAL_PORTAL_BY_SLUG[m.slug] && (
                <a
                  className={linkStyle + ' inline-flex items-center gap-1'}
                  href={MUNICIPAL_PORTAL_BY_SLUG[m.slug].url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {MUNICIPAL_PORTAL_BY_SLUG[m.slug].name}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
            <Report
              record={m.name + ' · Municipality comparison'}
              source={m.sourceUrl}
            />
          </article>
        ))}
      </div>
      <p className="text-sm my-4 text-gray-700">
        {copy(
          'Population as of 1 July 2024. Geography as of 31 July 2025. School counts come from the supplied school lists. Directory coverage varies. Bars use the largest value across the six towns.',
          'Populasyon sa 1 Hulyo 2024. Mga utlanan sa 31 Hulyo 2025. Gikan sa gihatag nga mga lista ang ihap sa eskwelahan. Posibleng kulang ang direktoryo. Ang labing taas nga kantidad sa unom ka lungsod maoy basihan sa mga bar.'
        )}
      </p>
      <p className="text-sm">
        {copy(
          'Spending covers only the development fund share of the National Tax Allotment. BLGF shows a dash for Lazi’s expenditure and a rate of 0.00%.',
          'Ang gasto naglangkob lamang sa pondo sa kalamboan gikan sa National Tax Allotment. Badlis ang naa sa gasto sa Lazi ug 0.00% ang gipatik nga porsiyento sa BLGF.'
        )}
      </p>
      <Evidence ids={comparison.sourceIds} />
    </>
  );
}
