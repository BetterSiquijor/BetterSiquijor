import { useLanguage } from '../../hooks/useLanguage';
import {
  CATEGORY_ORDER,
  CATEGORY_STYLE,
  typhoonSummary,
  type TyphoonCategory,
} from '../../lib/typhoonTracks';

type TyphoonChartsProps = {
  activeMonth: number | null;
  activeProvince: string;
  onSelectMonth: (month: number | null) => void;
  onSelectProvince: (province: string) => void;
};

/**
 * Interactive SVG climatology and regional comparison charts for the 142-year
 * Siquijor & Visayas historical tropical cyclone archive (1884–2026).
 */
export default function TyphoonCharts({
  activeMonth,
  activeProvince,
  onSelectMonth,
  onSelectProvince,
}: TyphoonChartsProps) {
  const { copy, bisaya } = useLanguage();
  const { stats } = typhoonSummary;

  const maxMonthlyVisayas = Math.max(...stats.byMonth.map(m => m.visayas), 1);
  const maxDecadeVisayas = Math.max(...stats.byDecade.map(d => d.visayas), 1);
  const maxProvCount = Math.max(
    ...stats.byVisayasProvinceDirectCrossings.map(p => p.count),
    1
  );

  const localCatCounts = stats.bySiquijor100LocalCategory as Record<
    TyphoonCategory,
    number
  >;
  const lifeCatCounts = stats.bySiquijor100LifetimeCategory as Record<
    TyphoonCategory,
    number
  >;
  const maxCatCount = Math.max(
    ...CATEGORY_ORDER.map(c => Math.max(localCatCounts[c], lifeCatCounts[c])),
    1
  );

  return (
    <section
      aria-labelledby="typhoon-climatology-heading"
      className="space-y-6"
    >
      <div>
        <h2
          id="typhoon-climatology-heading"
          className="section-heading text-gray-900"
        >
          {copy(
            'Climatology & 142-year patterns (1884–2026)',
            'Klima ug 142-ka-tuig nga pattern sa bagyo (1884–2026)'
          )}
        </h2>
        <p className="text-sm text-gray-700 mt-1 max-w-3xl">
          {copy(
            'At 9.19°N, Siquijor lies south of the main Luzon–Eastern Visayas typhoon track, seeing far fewer direct hits (10) than Samar or Cebu — yet 46 of 77 cyclones within 100 km (60%) arrive during the Nov–Feb Amihan season, including devastating Bohol Sea storms like Pablo (2012) and Odette (2021).',
            'Sa 9.19°N, ang Siquijor nahimutang sa habagatan sa nag-unang agianan sa bagyo sa Luzon ug Eastern Visayas mao nga 10 lang ka direktang pagtabok ang natala — apan 46 sa 77 ka bagyo sulod sa 100 km (60%) moabot sa panahon sa Amihan (Nob–Peb), lakip sila Pablo (2012) ug Odette (2021).'
          )}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Monthly Seasonality */}
        <div className="min-w-0 rounded-xl border border-gray-200 bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="text-base font-bold text-gray-900">
                {copy(
                  'Monthly seasonality (Peaks Nov–Jan)',
                  'Binulan nga pattern (Pinakataas Nob–Ene)'
                )}
              </h3>
              <p className="text-xs text-gray-600 mt-0.5">
                {copy(
                  'Click any month bar to filter the map and directory.',
                  'Pindota ang bisan unsang bulan aron i-filter ang mapa ug talaan.'
                )}
              </p>
            </div>
            {activeMonth !== null && (
              <button
                type="button"
                onClick={() => onSelectMonth(null)}
                className="text-xs font-semibold text-primary-700 underline"
              >
                {copy('Clear month filter', 'Tangtanga ang filter')}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-700 mb-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-primary-500/80 inline-block" />
              {copy('Visayas corridor (519)', 'Visayas corridor (519)')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-amber-500 inline-block" />
              {copy('Within 100 km of Siquijor (77)', 'Sulod sa 100 km (77)')}
            </span>
          </div>

          <div className="overflow-x-auto">
            <div
              className="min-w-[300px] grid grid-cols-12 gap-0.5 sm:gap-1.5 items-end h-48 pt-5 pb-1"
              role="group"
              aria-label={copy(
                'Monthly tropical cyclone counts',
                'Gidaghanon sa bagyo matag bulan'
              )}
            >
              {stats.byMonth.map(m => {
                const visPct = (m.visayas / maxMonthlyVisayas) * 100;
                const siqPct = (m.within100km / maxMonthlyVisayas) * 100;
                const isSelected = activeMonth === m.month;
                return (
                  <button
                    key={m.month}
                    type="button"
                    onClick={() => onSelectMonth(isSelected ? null : m.month)}
                    aria-pressed={isSelected}
                    title={`${bisaya ? m.ceb : m.key}: ${m.visayas} Visayas corridor · ${m.within100km} within 100 km · ${m.direct} direct Siquijor`}
                    className={`group flex flex-col items-center h-full justify-end rounded-md px-0.5 pt-1 transition-colors min-w-0 ${
                      isSelected
                        ? 'bg-primary-100 ring-2 ring-primary-600'
                        : 'hover:bg-gray-100'
                    }`}
                  >
                    <span className="text-[9px] sm:text-[10px] font-mono font-semibold text-gray-700 mb-0.5">
                      {m.visayas}
                    </span>
                    <div className="relative w-full max-w-[26px] flex-1 flex items-end justify-center">
                      <div
                        className="w-full rounded-t bg-primary-500/80 transition-all"
                        style={{ height: `${Math.max(visPct, 3)}%` }}
                      />
                      {m.within100km > 0 && (
                        <div
                          className="absolute bottom-0 left-0 right-0 rounded-t bg-amber-500"
                          style={{ height: `${Math.max(siqPct, 3)}%` }}
                        />
                      )}
                    </div>
                    <span className="text-[9px] sm:text-[10px] font-semibold text-gray-800 mt-1">
                      {bisaya ? m.ceb : m.key}
                    </span>
                    <span className="text-[9px] font-mono text-amber-800">
                      {m.within100km > 0 ? m.within100km : '·'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <p className="text-[11px] text-gray-600 mt-2">
            {copy(
              'Bottom amber numbers show Siquijor ≤100 km counts per month (0 recorded in June and August; 20 in November and 17 in December).',
              'Ang numero sa ubos nagpakita sa ihap sulod sa 100 km gikan sa Siquijor matag bulan (0 sa Hunyo ug Agosto; 20 sa Nobiyembre ug 17 sa Disyembre).'
            )}
          </p>
        </div>

        {/* Decadal Frequency */}
        <div className="min-w-0 rounded-xl border border-gray-200 bg-surface p-4 sm:p-5">
          <div className="mb-3">
            <h3 className="text-base font-bold text-gray-900">
              {copy(
                'Storm count by decade (1880s–2020s)',
                'Gidaghanon sa bagyo matag dekada (1880s–2020s)'
              )}
            </h3>
            <p className="text-xs text-gray-600 mt-0.5">
              {copy(
                '1880s* (1884–1889) and 2020s* (2020–Feb 2026) are partial decades. Early pre-satellite eras undercount weaker depressions.',
                'Ang 1880s* (1884–1889) ug 2020s* (2020–Peb 2026) dili kompletong dekada. Mas gamay ang natala kaniadto sa wala pay satellite.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-700 mb-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-primary-600/80 inline-block" />
              {copy('Visayas corridor', 'Visayas corridor')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-rose-500 inline-block" />
              {copy('Siquijor ≤100 km', 'Siquijor ≤100 km')}
            </span>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[420px] grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1 items-end h-48 pt-5 pb-1">
              {stats.byDecade.map(d => {
                const visPct = (d.visayas / maxDecadeVisayas) * 100;
                const siqPct = (d.within100km / maxDecadeVisayas) * 100;
                return (
                  <div
                    key={d.decade}
                    title={`${d.decade}${d.partial ? ' (partial)' : ''}: ${d.visayas} Visayas corridor · ${d.within100km} within 100 km · ${d.direct} direct Siquijor hits`}
                    className="flex flex-col items-center h-full justify-end"
                  >
                    <span className="text-[9px] font-mono text-gray-700 mb-0.5">
                      {d.visayas}
                    </span>
                    <div className="relative w-full max-w-[20px] flex-1 flex items-end justify-center">
                      <div
                        className={`w-full rounded-t ${
                          d.partial ? 'bg-primary-400/75' : 'bg-primary-600/80'
                        }`}
                        style={{ height: `${Math.max(visPct, 4)}%` }}
                      />
                      {d.within100km > 0 && (
                        <div
                          className="absolute bottom-0 left-0 right-0 rounded-t bg-rose-500"
                          style={{ height: `${Math.max(siqPct, 3)}%` }}
                        />
                      )}
                    </div>
                    <span className="text-[9px] font-mono text-gray-800 mt-1 whitespace-nowrap">
                      {d.decade.slice(2, 4)}
                      {d.partial ? '*' : ''}
                    </span>
                    <span className="text-[9px] font-mono text-red-800">
                      {d.within100km}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <p className="text-[11px] text-gray-600 mt-2">
            {copy(
              'Labels show decade short code (80*=1880s through 20*=2020s). Bottom row shows Siquijor ≤100 km count (highest: 11 in the 2010s, including 3 direct crossings).',
              'Ang label nagpakita sa dekada (80*=1880s hangtod 20*=2020s). Ang ubos nga linya mao ang ihap sulod sa 100 km sa Siquijor (pinakataas: 11 sa 2010s, lakip ang 3 ka direktang pagtabok).'
            )}
          </p>
        </div>

        {/* Visayas Province Direct Crossings */}
        <div className="min-w-0 rounded-xl border border-gray-200 bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="text-base font-bold text-gray-900">
                {copy(
                  'Direct land crossings by Visayas province',
                  'Direktang pagtabok matag probinsya sa Visayas'
                )}
              </h3>
              <p className="text-xs text-gray-600 mt-0.5">
                {copy(
                  'Click any province to filter storms whose center crossed its GADM v4.1 land boundary.',
                  'Pindota ang bisan unsang probinsya aron tan-awon ang mga bagyong mitabok niini.'
                )}
              </p>
            </div>
            {activeProvince && (
              <button
                type="button"
                onClick={() => onSelectProvince('')}
                className="text-xs font-semibold text-primary-700 underline"
              >
                {copy('Clear province', 'Tangtanga')}
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            {stats.byVisayasProvinceDirectCrossings.map(item => {
              const isSiquijor = item.province === 'Siquijor';
              const isSelected = activeProvince === item.province;
              const pct = (item.count / maxProvCount) * 100;
              return (
                <button
                  key={item.province}
                  type="button"
                  onClick={() =>
                    onSelectProvince(isSelected ? '' : item.province)
                  }
                  aria-pressed={isSelected}
                  className={`w-full flex items-center gap-2.5 rounded-md px-2 py-1 text-left text-xs transition-colors ${
                    isSelected
                      ? 'bg-primary-100 ring-1 ring-primary-600 font-bold'
                      : isSiquijor
                        ? 'bg-amber-50 hover:bg-amber-100 font-bold'
                        : 'hover:bg-gray-100'
                  }`}
                >
                  <span
                    className={`w-28 sm:w-32 shrink-0 truncate ${
                      isSiquijor ? 'text-amber-950' : 'text-gray-800'
                    }`}
                  >
                    {item.province}
                    {isSiquijor ? ' ★' : ''}
                  </span>
                  <div className="flex-1 h-3 rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isSiquijor ? 'bg-amber-500' : 'bg-primary-500/80'
                      }`}
                      style={{ width: `${Math.max(pct, 4)}%` }}
                    />
                  </div>
                  <span className="w-9 text-right font-mono font-semibold text-gray-900">
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Siquijor <=100km Intensity Breakdown */}
        <div className="min-w-0 rounded-xl border border-gray-200 bg-surface p-4 sm:p-5">
          <div className="mb-3">
            <h3 className="text-base font-bold text-gray-900">
              {copy(
                'Siquijor ≤100 km storms by intensity (SSHWS 1-min)',
                'Mga bagyo sulod sa 100 km sumala sa kakusgon (SSHWS 1-min)'
              )}
            </h3>
            <p className="text-xs text-gray-600 mt-0.5">
              {copy(
                'Compares each storm’s peak intensity while within 150 km of Siquijor against its lifetime Western Pacific peak.',
                'Gikumpara ang kinakusgang hangin sa bagyo sulod sa 150 km gikan sa Siquijor ug ang kinakusgan niini sa tibuok kinabuhi.'
              )}
            </p>
          </div>

          <div className="space-y-2.5">
            {[...CATEGORY_ORDER].reverse().map(cat => {
              const style = CATEGORY_STYLE[cat];
              const localN = localCatCounts[cat] ?? 0;
              const lifeN = lifeCatCounts[cat] ?? 0;
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold text-gray-900">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: style.color }}
                      />
                      <span>{copy(style.labelEn, style.labelCeb)}</span>
                      <span className="text-[11px] font-normal text-gray-600">
                        ({style.rangeKt})
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-gray-700">
                      {copy('Local', 'Duol')}: <strong>{localN}</strong> ·{' '}
                      {copy('Lifetime', 'Tibuok')}: <strong>{lifeN}</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div
                      className="h-2 rounded-full bg-gray-100 overflow-hidden"
                      title={`Near Siquijor peak: ${localN}`}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${localN > 0 ? Math.max((localN / maxCatCount) * 100, 6) : 0}%`,
                          backgroundColor: style.color,
                        }}
                      />
                    </div>
                    <div
                      className="h-2 rounded-full bg-gray-100 overflow-hidden"
                      title={`Lifetime peak: ${lifeN}`}
                    >
                      <div
                        className="h-full rounded-full opacity-55"
                        style={{
                          width: `${lifeN > 0 ? Math.max((lifeN / maxCatCount) * 100, 6) : 0}%`,
                          backgroundColor: style.color,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-gray-600 mt-3">
            {copy(
              'Left bar = peak intensity near Siquijor (≤150 km). Right faded bar = lifetime peak across the Western North Pacific.',
              'Wala nga bar = kinakusgang hangin duol sa Siquijor (≤150 km). Tuo nga bar = kinakusgan sa tibuok Western Pacific.'
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
