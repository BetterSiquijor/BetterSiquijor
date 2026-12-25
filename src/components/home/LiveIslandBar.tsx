import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRightLeft,
  Calculator,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSun,
  Droplets,
  Moon,
  RefreshCw,
  Sun,
  Umbrella,
  Wind,
  X,
} from 'lucide-react';
import { useHomeArea } from '../../hooks/useHomeArea';
import { useLanguage } from '../../hooks/useLanguage';
import { useSeasonalTheme } from '../../hooks/useSeasonalTheme';
import {
  FX_TTL_MS,
  SIQUIJOR_WEATHER_TOWNS,
  WEATHER_TTL_MS,
  describeWeatherCode,
  fetchSiquijorWeather,
  fetchUsdToPhp,
  formatObservedTime,
  formatShortRateDate,
  readCachedFx,
  readCachedWeather,
  readSelectedWeatherTown,
  writeCachedFx,
  writeCachedWeather,
  writeSelectedWeatherTown,
  type ExchangeRateSnapshot,
  type WeatherIconKind,
  type WeatherSnapshot,
} from '../../lib/liveFeeds';

function WeatherGlyph({ kind }: { kind: WeatherIconKind }) {
  const base = 'size-5 shrink-0';
  switch (kind) {
    case 'sun':
      return <Sun aria-hidden="true" className={`${base} text-amber-300`} />;
    case 'moon':
      return <Moon aria-hidden="true" className={`${base} text-amber-200`} />;
    case 'cloud-sun':
      return (
        <CloudSun aria-hidden="true" className={`${base} text-amber-200`} />
      );
    case 'cloud-moon':
      return (
        <CloudMoon aria-hidden="true" className={`${base} text-primary-200`} />
      );
    case 'cloud':
      return (
        <Cloud aria-hidden="true" className={`${base} text-primary-100`} />
      );
    case 'fog':
      return (
        <CloudFog aria-hidden="true" className={`${base} text-primary-200`} />
      );
    case 'drizzle':
      return (
        <CloudDrizzle aria-hidden="true" className={`${base} text-sky-300`} />
      );
    case 'rain':
      return (
        <CloudRain aria-hidden="true" className={`${base} text-sky-300`} />
      );
    case 'storm':
      return (
        <CloudLightning
          aria-hidden="true"
          className={`${base} text-amber-300`}
        />
      );
  }
}

const QUICK_USD_AMOUNTS = [10, 50, 100, 500];
const QUICK_PHP_AMOUNTS = [500, 1000, 5000, 10000];

export default function LiveIslandBar() {
  const { bisaya, copy } = useLanguage();
  const { homeArea } = useHomeArea();
  const { isChristmas } = useSeasonalTheme();

  const [manualTown, setManualTown] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const stored = readSelectedWeatherTown();
    return stored || null;
  });
  const selectedTown =
    manualTown && SIQUIJOR_WEATHER_TOWNS.some(t => t.name === manualTown)
      ? manualTown
      : homeArea?.municipality &&
          SIQUIJOR_WEATHER_TOWNS.some(t => t.name === homeArea.municipality)
        ? homeArea.municipality
        : 'Siquijor';

  const [weather, setWeather] = useState<WeatherSnapshot | null>(() =>
    typeof window !== 'undefined' ? readCachedWeather() : null
  );
  const [fx, setFx] = useState<ExchangeRateSnapshot | null>(() =>
    typeof window !== 'undefined' ? readCachedFx() : null
  );
  const [weatherLoading, setWeatherLoading] = useState(() => !weather);
  const [fxLoading, setFxLoading] = useState(() => !fx);
  const [weatherError, setWeatherError] = useState(false);
  const [fxError, setFxError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [converterOpen, setConverterOpen] = useState(false);
  const [direction, setDirection] = useState<'usd-to-php' | 'php-to-usd'>(
    'usd-to-php'
  );
  const [amountInput, setAmountInput] = useState('100');

  const loadFeeds = useCallback(
    async (force: boolean, signal?: AbortSignal) => {
      const now = Date.now();
      const cachedW = readCachedWeather();
      const cachedF = readCachedFx();
      const needWeather =
        force || !cachedW || now - cachedW.fetchedAt >= WEATHER_TTL_MS;
      const needFx = force || !cachedF || now - cachedF.fetchedAt >= FX_TTL_MS;

      if (!needWeather && !needFx) return;

      if (force) setRefreshing(true);
      if (needWeather) setWeatherLoading(true);
      if (needFx) setFxLoading(true);

      const tasks: Promise<void>[] = [];

      if (needWeather) {
        tasks.push(
          fetchSiquijorWeather(signal)
            .then(snapshot => {
              if (signal?.aborted) return;
              writeCachedWeather(snapshot);
              setWeather(snapshot);
              setWeatherError(false);
            })
            .catch(() => {
              if (signal?.aborted) return;
              setWeatherError(true);
            })
            .finally(() => {
              if (!signal?.aborted) setWeatherLoading(false);
            })
        );
      }

      if (needFx) {
        tasks.push(
          fetchUsdToPhp(signal)
            .then(snapshot => {
              if (signal?.aborted) return;
              writeCachedFx(snapshot);
              setFx(snapshot);
              setFxError(false);
            })
            .catch(() => {
              if (signal?.aborted) return;
              setFxError(true);
            })
            .finally(() => {
              if (!signal?.aborted) setFxLoading(false);
            })
        );
      }

      await Promise.all(tasks);
      if (force && !signal?.aborted) setRefreshing(false);
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    const initialTimer = window.setTimeout(() => {
      void loadFeeds(false, controller.signal);
    }, 0);
    const interval = window.setInterval(() => {
      void loadFeeds(false, controller.signal);
    }, WEATHER_TTL_MS);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      controller.abort();
    };
  }, [loadFeeds]);

  function handleSelectTown(townName: string) {
    setManualTown(townName);
    writeSelectedWeatherTown(townName);
  }

  const activeWeather = weather?.byTown[selectedTown] ?? null;
  const activeCondition = activeWeather
    ? describeWeatherCode(activeWeather.weatherCode, activeWeather.isDay)
    : null;
  const observedLabel = activeWeather?.observedAt
    ? formatObservedTime(activeWeather.observedAt)
    : '';
  const fxDateLabel = fx?.rateDate
    ? formatShortRateDate(fx.rateDate, bisaya)
    : '';

  const parsedAmount = Number(amountInput);
  const validAmount =
    Number.isFinite(parsedAmount) && parsedAmount >= 0
      ? Math.min(parsedAmount, 100000000)
      : 0;
  const convertedValue =
    fx && direction === 'usd-to-php'
      ? validAmount * fx.rate
      : fx && fx.rate > 0
        ? validAmount / fx.rate
        : null;

  return (
    <section
      aria-label={copy(
        'Live Siquijor weather and USD to PHP exchange rate',
        'Buhi nga panahon sa Siquijor ug presyo sa USD ngadto sa PHP'
      )}
      className="no-print border-b border-white/15 bg-primary-900 text-white"
    >
      <div
        className={`container mx-auto px-4 ${isChristmas ? 'pt-4 pb-2.5' : 'py-2.5'}`}
      >
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-5">
          {/* Left: Live Siquijor weather + 6-municipality toggle */}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase text-primary-50">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${
                    weatherError
                      ? 'bg-amber-300'
                      : 'bg-emerald-400 motion-safe:animate-pulse'
                  }`}
                />
                {weatherError && activeWeather
                  ? copy('Cached', 'Na-save')
                  : copy('Live Weather', 'Panahon Karon')}
              </span>

              {activeWeather && activeCondition ? (
                <>
                  <div className="inline-flex items-center gap-1.5">
                    <WeatherGlyph kind={activeCondition.icon} />
                    <span className="text-base font-bold tabular-nums sm:text-lg">
                      {Math.round(activeWeather.temperatureC)}°C
                    </span>
                    <span className="text-xs font-medium text-primary-50 sm:text-sm">
                      {bisaya ? activeCondition.ceb : activeCondition.en}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-primary-100 tabular-nums">
                    <span>
                      {copy('Feels', 'Bati')}{' '}
                      {Math.round(activeWeather.feelsLikeC)}°
                    </span>
                    <span
                      className="inline-flex items-center gap-1"
                      title={copy('Relative humidity', 'Kahumog sa hangin')}
                    >
                      <Droplets
                        aria-hidden="true"
                        className="size-3.5 text-sky-300"
                      />
                      {activeWeather.humidityPct}%
                    </span>
                    <span
                      className="inline-flex items-center gap-1"
                      title={copy('Wind speed', 'Gikusgon sa hangin')}
                    >
                      <Wind
                        aria-hidden="true"
                        className="size-3.5 text-primary-200"
                      />
                      {activeWeather.windKmh} km/h
                    </span>
                    {activeWeather.rainChancePct !== null && (
                      <span
                        className="inline-flex items-center gap-1"
                        title={copy(
                          'Today’s rain probability',
                          'Posibilidad sa ulan karon'
                        )}
                      >
                        <Umbrella
                          aria-hidden="true"
                          className="size-3.5 text-sky-300"
                        />
                        {Math.round(activeWeather.rainChancePct)}%
                      </span>
                    )}
                    {activeWeather.highC !== null &&
                      activeWeather.lowC !== null && (
                        <span className="hidden xl:inline">
                          {copy('H', 'Taas')} {Math.round(activeWeather.highC)}°
                          {' / '}
                          {copy('L', 'Ubos')} {Math.round(activeWeather.lowC)}°
                        </span>
                      )}
                  </div>
                </>
              ) : weatherLoading ? (
                <div
                  className="flex items-center gap-2"
                  aria-live="polite"
                  aria-busy="true"
                >
                  <span className="h-5 w-12 animate-pulse rounded bg-white/15" />
                  <span className="h-4 w-28 animate-pulse rounded bg-white/15" />
                  <span className="hidden h-4 w-36 animate-pulse rounded bg-white/10 sm:inline-block" />
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 text-xs text-primary-100">
                  <span>
                    {copy(
                      'Live weather temporarily unavailable.',
                      'Dili pa makuha ang panahon karon.'
                    )}
                  </span>
                  <Link
                    to="/readiness"
                    className="font-semibold text-amber-200 underline hover:text-white"
                  >
                    {copy('Check PAGASA alerts →', 'Tan-awa ang PAGASA →')}
                  </Link>
                </div>
              )}
            </div>

            {/* Municipality toggle + subtle source/PAGASA link */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <div
                role="group"
                aria-label={copy(
                  'Toggle Siquijor municipality weather',
                  'Pilia ang lungsod sa Siquijor para sa panahon'
                )}
                className="flex flex-wrap items-center gap-1.5"
              >
                {SIQUIJOR_WEATHER_TOWNS.map(town => {
                  const active = town.name === selectedTown;
                  return (
                    <button
                      key={town.slug}
                      type="button"
                      aria-pressed={active}
                      aria-label={town.name}
                      title={town.name}
                      onClick={() => handleSelectTown(town.name)}
                      className={`cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
                        active
                          ? 'bg-white font-semibold text-primary-900 shadow-xs'
                          : 'bg-white/10 font-medium text-primary-50 hover:bg-white/20'
                      }`}
                    >
                      {town.shortName}
                    </button>
                  );
                })}
              </div>

              <div className="hidden items-center gap-2 text-[11px] text-primary-200 md:inline-flex">
                {observedLabel && <span>{observedLabel}</span>}
                <span>·</span>
                <a
                  href="https://open-meteo.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white hover:underline"
                >
                  Open-Meteo
                </a>
                <span>·</span>
                <Link
                  to="/readiness"
                  className="text-amber-200 hover:text-white hover:underline"
                >
                  {copy('PAGASA advisories', 'Mga pahibalo sa PAGASA')}
                </Link>
              </div>
            </div>
          </div>

          {/* Right: Live USD → PHP exchange rate + converter + refresh */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-white/15 pt-2 lg:shrink-0 lg:justify-end lg:border-t-0 lg:border-l lg:border-white/15 lg:pl-5 lg:pt-0">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wider uppercase text-amber-200">
                  <ArrowRightLeft aria-hidden="true" className="size-3.5" />
                  USD → PHP
                </span>
                {fx ? (
                  <span className="text-base font-bold tabular-nums text-white sm:text-lg">
                    $1 = ₱{fx.rate.toFixed(2)}
                  </span>
                ) : fxLoading ? (
                  <span
                    aria-busy="true"
                    className="inline-block h-5 w-24 animate-pulse rounded bg-white/15"
                  />
                ) : (
                  <span className="text-xs text-primary-100">
                    {copy('Rate unavailable', 'Walay presyo karon')}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-primary-200">
                {fx ? (
                  <>
                    <span>
                      {fxError
                        ? copy('Cached ref.', 'Na-save')
                        : copy('Ref. rate', 'Reperensya')}
                      {fxDateLabel ? ` · ${fxDateLabel}` : ''}
                    </span>
                    <span>·</span>
                    <a
                      href={fx.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white hover:underline"
                    >
                      {fx.sourceName}
                    </a>
                  </>
                ) : fxLoading ? (
                  <span className="h-3 w-28 animate-pulse rounded bg-white/10" />
                ) : (
                  <span>
                    {copy('Check bank or BSP rates', 'Susiha ang bangko o BSP')}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {fx && (
                <button
                  type="button"
                  aria-expanded={converterOpen}
                  aria-controls="usd-php-converter"
                  onClick={() => setConverterOpen(open => !open)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
                    converterOpen
                      ? 'bg-amber-300 text-primary-900'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <Calculator aria-hidden="true" className="size-3.5" />
                  <span>{copy('Convert', 'Kwenta')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void loadFeeds(true)}
                disabled={refreshing}
                aria-label={copy(
                  'Refresh live weather and USD to PHP rate',
                  'I-refresh ang panahon ug USD ngadto sa PHP'
                )}
                title={copy('Refresh live data', 'I-refresh')}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md bg-white/10 text-primary-50 transition-colors hover:bg-white/20 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Optional expandable inline USD <-> PHP quick converter */}
        {converterOpen && fx && (
          <div
            id="usd-php-converter"
            className="mt-2.5 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-2.5 text-xs"
          >
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 font-medium text-primary-100">
                <span>
                  {direction === 'usd-to-php' ? 'USD ($)' : 'PHP (₱)'}
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={amountInput}
                  onChange={e => setAmountInput(e.target.value)}
                  className="w-28 rounded-md border border-white/25 bg-white px-2.5 py-1 text-sm font-semibold text-gray-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-300"
                />
              </label>

              <button
                type="button"
                onClick={() =>
                  setDirection(d =>
                    d === 'usd-to-php' ? 'php-to-usd' : 'usd-to-php'
                  )
                }
                aria-label={copy(
                  'Swap conversion direction',
                  'Bayloa ang direksyon'
                )}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white/10 px-2 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                <ArrowRightLeft aria-hidden="true" className="size-3.5" />
                <span>{copy('Swap', 'Baylo')}</span>
              </button>

              <div className="inline-flex items-baseline gap-1.5 rounded-md bg-white/10 px-3 py-1">
                <span className="text-primary-200">=</span>
                <span className="text-sm font-bold tabular-nums text-amber-200">
                  {convertedValue === null
                    ? '—'
                    : direction === 'usd-to-php'
                      ? `₱${convertedValue.toLocaleString('en-PH', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      : `$${convertedValue.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {(direction === 'usd-to-php'
                  ? QUICK_USD_AMOUNTS
                  : QUICK_PHP_AMOUNTS
                ).map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmountInput(String(preset))}
                    className="cursor-pointer rounded bg-white/10 px-2 py-1 text-[11px] font-medium text-primary-50 tabular-nums hover:bg-white/20"
                  >
                    {direction === 'usd-to-php'
                      ? `$${preset}`
                      : `₱${preset.toLocaleString('en-PH')}`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-primary-200">
              <span>
                {copy(
                  'Mid-market reference only; bank & remittance rates vary.',
                  'Reperensya lamang kini; managlahi ang presyo sa bangko ug money changer.'
                )}
              </span>
              <button
                type="button"
                onClick={() => setConverterOpen(false)}
                aria-label={copy('Close converter', 'Isira ang converter')}
                className="inline-flex cursor-pointer items-center justify-center rounded p-1 text-primary-100 hover:bg-white/15 hover:text-white"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
