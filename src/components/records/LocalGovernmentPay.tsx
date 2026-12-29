import { Link, useSearchParams } from 'react-router';
import { Download } from 'lucide-react';
import pay from '../../../data/records/local-government-pay.json';
import register from '../../../data/sources/salary-sources.json';
import { useLanguage } from '../../hooks/useLanguage';

const sources = new Map(register.sources.map(s => [s.id, s]));
const scheduleUrl = sources.get('dbm-lbc-172')!.url;
const spending = sources.get(pay.spendingSourceId)!;
const reports = new Map(spending.reports!.map(r => [r.year, r.url]));
const steps = Array.from({ length: 8 }, (_, i) => i + 1);
const pesos = (value: number) => '₱' + value.toLocaleString('en-PH');
const link = 'text-primary-700 underline';
const field =
  'block w-full rounded-md border border-gray-400 bg-surface p-3 mt-1 text-sm font-normal';

export default function LocalGovernmentPay() {
  const { copy } = useLanguage();
  const [params, setParams] = useSearchParams();
  const selected = pay.governments.find(g => g.slug === params.get('lgu'));
  const governments = selected ? [selected] : pay.governments;
  const step = steps.find(n => String(n) === params.get('step'));
  const offices: Record<string, string> = {
    Governor: 'Gobernador',
    'Vice governor': 'Bise gobernador',
    'Provincial board member': 'Miyembro sa Sangguniang Panlalawigan',
    Mayor: 'Mayor',
    'Vice mayor': 'Bise mayor',
    'Municipal councilor': 'Konsehal',
  };
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }
  function governmentName(g: (typeof pay.governments)[number]) {
    return g.level === 'province'
      ? copy('Siquijor Province', 'Probinsya sa Siquijor')
      : g.slug === 'siquijor'
        ? copy('Siquijor municipality', 'Lungsod sa Siquijor')
        : g.name;
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <h3 className="text-xl font-semibold">
          {copy(
            '2026 monthly salary schedules',
            'Mga iskedyul sa binuwan nga sweldo sa 2026'
          )}
        </h3>
        <a
          className={`inline-flex items-center gap-2 text-sm ${link}`}
          href="/data/local-government-pay.json"
          download
        >
          <Download className="size-4" aria-hidden="true" />
          {copy('All seven LGUs (JSON)', 'Tanang pito ka LGU (JSON)')}
        </a>
      </div>
      <p className="text-gray-800">
        {copy(
          'These DBM reference rates show basic pay by office and income class. Each local council can approve a different schedule. Individual pay and allowances for these offices are unavailable in COA ROSA.',
          'Mga reperensiya kini sa DBM sa batakang sweldo matag posisyon ug klase sa kita. Mahimong lahi ang aprobahan sa matag konseho. Wala sa COA ROSA ang aktuwal nga sweldo ug allowance sa matag opisyal niini nga mga posisyon.'
        )}
      </p>
      <div className="my-5 grid sm:grid-cols-2 gap-4 max-w-2xl text-sm font-medium">
        <label>
          {copy('Local government', 'Lokal nga gobyerno')}
          <select
            className={field}
            value={selected?.slug ?? ''}
            onChange={e => update('lgu', e.target.value)}
          >
            <option value="">
              {copy(
                'Province and all six municipalities',
                'Probinsya ug tanang unom ka lungsod'
              )}
            </option>
            {pay.governments.map(g => (
              <option key={g.psgc} value={g.slug}>
                {governmentName(g)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {copy('Salary step', 'Lakang sa sweldo')}
          <select
            className={field}
            value={step ?? ''}
            onChange={e => update('step', e.target.value)}
          >
            <option value="">{copy('Steps 1–8', 'Lakang 1–8')}</option>
            {steps.map(n => (
              <option key={n} value={n}>
                {copy('Step', 'Lakang')} {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="rounded-lg border border-gray-300 divide-y divide-gray-200">
        {governments.map(g => {
          const schedule = pay.schedules.find(
            s => s.level === g.level && s.incomeClass === g.incomeClass
          )!;
          return (
            <section
              key={g.psgc}
              className="grid gap-3 p-4 lg:grid-cols-[1.15fr_3fr] lg:items-center"
            >
              <div>
                <h4 className="font-semibold">{governmentName(g)}</h4>
                <p className="text-sm text-gray-700">
                  {copy(`${g.incomeClass} class`, `Klase ${g.incomeClass[0]}`)}{' '}
                  ·{' '}
                  <a
                    href={`${scheduleUrl}#page=${schedule.sourcePage}`}
                    className={link}
                  >
                    DBM {schedule.annex}
                  </a>
                </p>
              </div>
              <dl className="grid sm:grid-cols-3 gap-3">
                {schedule.positions.map(p => (
                  <div
                    key={p.office}
                    className="flex flex-wrap justify-between items-baseline gap-x-2 sm:block"
                  >
                    <dt className="text-sm text-gray-700">
                      {copy(p.office, offices[p.office])} · SG {p.grade}
                    </dt>
                    <dd className="font-semibold tabular-nums text-primary-800">
                      {step
                        ? pesos(p.monthlyPhpByStep[step - 1])
                        : `${pesos(p.monthlyPhpByStep[0])} – ${pesos(p.monthlyPhpByStep[7])}`}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-gray-700">
        {copy(
          'SG means salary grade. Rates follow the third tranche of ',
          'Ang SG mao ang grado sa sweldo. Ang mga kantidad gibase sa ikatulong hugna sa '
        )}
        <a href={scheduleUrl} className={link}>
          DBM Local Budget Circular 172
        </a>
        .
      </p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <Link className={link} to="/government/transparency/salaries">
          {copy('Sources and coverage', 'Mga tinubdan ug sakop')}
        </Link>
        <Link className={link} to="/data?dataset=officials">
          {copy('Elected officials directory', 'Lista sa mga napiling opisyal')}
        </Link>
      </div>
      <details className="mt-7 rounded-lg border border-gray-300 p-4">
        <summary className="font-semibold text-primary-800 cursor-pointer">
          {copy(
            'Historical personnel spending by local government',
            'Kanhing gasto sa kawani matag lokal nga gobyerno'
          )}{' '}
          · 2002–2007
        </summary>
        <p className="my-3 text-sm text-gray-800">
          {copy(
            'COA’s Personal Services figures cover the entire local government for each year. Each amount links to its report page. Larena has no separate entry for 2007.',
            'Ang Personal Services sa COA naglakip sa gasto sa tanang kawani sa LGU matag tuig. Ablihi ang kantidad aron makita ang taho. Walay lahi nga rekord sa Larena sa 2007.'
          )}
        </p>
        <div className="space-y-4">
          {governments.map(g => (
            <section key={g.psgc} className="border-t border-gray-200 pt-3">
              <h4 className="font-semibold mb-2">{governmentName(g)}</h4>
              <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-sm">
                {g.personalServices.map(r => (
                  <div key={r.year}>
                    <dt className="text-gray-700">{r.year}</dt>
                    <dd className="tabular-nums">
                      {r.amountPhp === null ? (
                        copy('Unavailable', 'Walay datos')
                      ) : (
                        <a
                          href={`${reports.get(r.year)}#page=${r.sourcePage}`}
                          className={link}
                        >
                          {pesos(r.amountPhp)}
                        </a>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        <a href={spending.url} className={`inline-block mt-4 text-sm ${link}`}>
          BetterGov.ph · COA Annual Financial Reports
        </a>
      </details>
    </>
  );
}
