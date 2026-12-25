export interface WeatherTown {
  name: string;
  shortName: string;
  slug: string;
  lat: number;
  lon: number;
}

/**
 * Verified OpenStreetMap poblacion / municipal center coordinates from
 * data/records/facility-osm.json for all six Siquijor municipalities.
 */
export const SIQUIJOR_WEATHER_TOWNS: readonly WeatherTown[] = [
  {
    name: 'Siquijor',
    shortName: 'Siquijor',
    slug: 'siquijor',
    lat: 9.215,
    lon: 123.5153,
  },
  {
    name: 'San Juan',
    shortName: 'San Juan',
    slug: 'san-juan',
    lat: 9.1631,
    lon: 123.4939,
  },
  {
    name: 'Lazi',
    shortName: 'Lazi',
    slug: 'lazi',
    lat: 9.1289,
    lon: 123.6333,
  },
  {
    name: 'Maria',
    shortName: 'Maria',
    slug: 'maria',
    lat: 9.1964,
    lon: 123.6546,
  },
  {
    name: 'Enrique Villanueva',
    shortName: 'E. Villanueva',
    slug: 'enrique-villanueva',
    lat: 9.2783,
    lon: 123.6443,
  },
  {
    name: 'Larena',
    shortName: 'Larena',
    slug: 'larena',
    lat: 9.2494,
    lon: 123.595,
  },
] as const;

export type WeatherIconKind =
  | 'sun'
  | 'moon'
  | 'cloud-sun'
  | 'cloud-moon'
  | 'cloud'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'storm';

export interface WeatherCondition {
  en: string;
  ceb: string;
  icon: WeatherIconKind;
}

export interface TownWeather {
  town: string;
  temperatureC: number;
  feelsLikeC: number;
  humidityPct: number;
  windKmh: number;
  precipitationMm: number;
  weatherCode: number;
  isDay: boolean;
  highC: number | null;
  lowC: number | null;
  rainChancePct: number | null;
  observedAt: string;
}

export interface WeatherSnapshot {
  fetchedAt: number;
  byTown: Record<string, TownWeather>;
}

export interface ExchangeRateSnapshot {
  fetchedAt: number;
  rate: number;
  rateDate: string;
  sourceName: string;
  sourceUrl: string;
}

export const WEATHER_TTL_MS = 10 * 60 * 1000;
export const FX_TTL_MS = 30 * 60 * 1000;

const WEATHER_CACHE_KEY = 'bettersiquijor.liveWeather.v1';
const FX_CACHE_KEY = 'bettersiquijor.liveUsdPhp.v1';
const WEATHER_TOWN_KEY = 'bettersiquijor.weatherTown.v1';

export function describeWeatherCode(
  code: number,
  isDay: boolean
): WeatherCondition {
  if (code === 0) {
    return {
      en: 'Clear sky',
      ceb: 'Tin-aw nga langit',
      icon: isDay ? 'sun' : 'moon',
    };
  }
  if (code === 1) {
    return {
      en: 'Mainly clear',
      ceb: 'Halos tin-aw',
      icon: isDay ? 'sun' : 'moon',
    };
  }
  if (code === 2) {
    return {
      en: 'Partly cloudy',
      ceb: 'Gamay nga panganod',
      icon: isDay ? 'cloud-sun' : 'cloud-moon',
    };
  }
  if (code === 3) {
    return {
      en: 'Overcast',
      ceb: 'Madag-om',
      icon: 'cloud',
    };
  }
  if (code === 45 || code === 48) {
    return {
      en: 'Foggy',
      ceb: 'Gabon',
      icon: 'fog',
    };
  }
  if (code === 51 || code === 53 || code === 55 || code === 56 || code === 57) {
    return {
      en: 'Drizzle',
      ceb: 'Talisik',
      icon: 'drizzle',
    };
  }
  if (code === 61 || code === 66) {
    return {
      en: 'Light rain',
      ceb: 'Hinay nga ulan',
      icon: 'rain',
    };
  }
  if (code === 63) {
    return {
      en: 'Moderate rain',
      ceb: 'Kasarangan nga ulan',
      icon: 'rain',
    };
  }
  if (code === 65 || code === 67) {
    return {
      en: 'Heavy rain',
      ceb: 'Kusog nga ulan',
      icon: 'rain',
    };
  }
  if (code === 80 || code === 81 || code === 82) {
    return {
      en: code === 82 ? 'Heavy showers' : 'Rain showers',
      ceb: code === 82 ? 'Kusog nga pag-ulan' : 'Pag-ulan-ulan',
      icon: 'rain',
    };
  }
  if (code === 95 || code === 96 || code === 99) {
    return {
      en: 'Thunderstorm',
      ceb: 'Kilat ug dalugdog',
      icon: 'storm',
    };
  }
  return {
    en: 'Variable sky',
    ceb: 'Nag-usab-usab nga panahon',
    icon: isDay ? 'cloud-sun' : 'cloud-moon',
  };
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function fetchWithTimeout(
  url: string,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  return fetch(url, {
    signal: controller.signal,
    headers: { Accept: 'application/json' },
  }).finally(() => {
    window.clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  });
}

interface OpenMeteoEntry {
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    precipitation?: number;
    weather_code?: number;
    wind_speed_10m?: number;
    is_day?: number;
  };
  daily?: {
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
  };
}

export async function fetchSiquijorWeather(
  signal?: AbortSignal
): Promise<WeatherSnapshot> {
  const latitudes = SIQUIJOR_WEATHER_TOWNS.map(t => t.lat).join(',');
  const longitudes = SIQUIJOR_WEATHER_TOWNS.map(t => t.lon).join(',');
  const url =
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${latitudes}` +
    `&longitude=${longitudes}` +
    '&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day' +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
    '&timezone=Asia%2FManila' +
    '&forecast_days=1';

  const response = await fetchWithTimeout(url, 10000, signal);
  if (!response.ok) {
    throw new Error(`Open-Meteo HTTP ${response.status}`);
  }
  const payload = (await response.json()) as OpenMeteoEntry | OpenMeteoEntry[];
  const list = Array.isArray(payload) ? payload : [payload];
  if (list.length < SIQUIJOR_WEATHER_TOWNS.length) {
    throw new Error('Incomplete Open-Meteo batch response');
  }

  const byTown: Record<string, TownWeather> = {};
  for (let i = 0; i < SIQUIJOR_WEATHER_TOWNS.length; i += 1) {
    const town = SIQUIJOR_WEATHER_TOWNS[i];
    const entry = list[i];
    const current = entry?.current;
    const temp = finiteNumber(current?.temperature_2m);
    if (temp === null || !current) {
      throw new Error(`Missing weather fields for ${town.name}`);
    }
    byTown[town.name] = {
      town: town.name,
      temperatureC: temp,
      feelsLikeC: finiteNumber(current.apparent_temperature) ?? temp,
      humidityPct: Math.round(finiteNumber(current.relative_humidity_2m) ?? 0),
      windKmh: Math.round(finiteNumber(current.wind_speed_10m) ?? 0),
      precipitationMm: finiteNumber(current.precipitation) ?? 0,
      weatherCode: finiteNumber(current.weather_code) ?? 0,
      isDay: current.is_day !== 0,
      highC: finiteNumber(entry.daily?.temperature_2m_max?.[0]),
      lowC: finiteNumber(entry.daily?.temperature_2m_min?.[0]),
      rainChancePct: finiteNumber(
        entry.daily?.precipitation_probability_max?.[0]
      ),
      observedAt: typeof current.time === 'string' ? current.time : '',
    };
  }

  return { fetchedAt: Date.now(), byTown };
}

function isSanePhpRate(rate: number | null): rate is number {
  return rate !== null && rate > 1 && rate < 1000;
}

export async function fetchUsdToPhp(
  signal?: AbortSignal
): Promise<ExchangeRateSnapshot> {
  // Primary: Frankfurter v2 (central bank reference rates, keyless, no logs)
  try {
    const res = await fetchWithTimeout(
      'https://api.frankfurter.dev/v2/rate/usd/php',
      8000,
      signal
    );
    if (res.ok) {
      const data = (await res.json()) as { date?: string; rate?: number };
      const rate = finiteNumber(data?.rate);
      if (isSanePhpRate(rate)) {
        return {
          fetchedAt: Date.now(),
          rate,
          rateDate: typeof data.date === 'string' ? data.date : '',
          sourceName: 'Frankfurter',
          sourceUrl: 'https://frankfurter.dev/',
        };
      }
    }
  } catch (err) {
    if (signal?.aborted) throw err;
  }

  // Fallback 1: Frankfurter v1 endpoint
  try {
    const res = await fetchWithTimeout(
      'https://api.frankfurter.dev/v1/latest?base=USD&symbols=PHP',
      8000,
      signal
    );
    if (res.ok) {
      const data = (await res.json()) as {
        date?: string;
        rates?: { PHP?: number };
      };
      const rate = finiteNumber(data?.rates?.PHP);
      if (isSanePhpRate(rate)) {
        return {
          fetchedAt: Date.now(),
          rate,
          rateDate: typeof data.date === 'string' ? data.date : '',
          sourceName: 'Frankfurter',
          sourceUrl: 'https://frankfurter.dev/',
        };
      }
    }
  } catch (err) {
    if (signal?.aborted) throw err;
  }

  // Fallback 2: ExchangeRate-API Open Access
  const res = await fetchWithTimeout(
    'https://open.er-api.com/v6/latest/USD',
    8000,
    signal
  );
  if (!res.ok) {
    throw new Error(`Exchange rate HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    rates?: { PHP?: number };
    time_last_update_utc?: string;
  };
  const rate = finiteNumber(data?.rates?.PHP);
  if (!isSanePhpRate(rate)) {
    throw new Error('Invalid USD/PHP rate payload');
  }
  let rateDate = '';
  if (typeof data.time_last_update_utc === 'string') {
    const parsed = Date.parse(data.time_last_update_utc);
    if (Number.isFinite(parsed)) {
      rateDate = new Date(parsed).toISOString().slice(0, 10);
    }
  }
  return {
    fetchedAt: Date.now(),
    rate,
    rateDate,
    sourceName: 'ExchangeRate-API',
    sourceUrl: 'https://www.exchangerate-api.com/',
  };
}

export function readCachedWeather(): WeatherSnapshot | null {
  try {
    const raw = window.localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WeatherSnapshot>;
    if (
      typeof parsed.fetchedAt === 'number' &&
      parsed.byTown &&
      typeof parsed.byTown === 'object' &&
      SIQUIJOR_WEATHER_TOWNS.every(t => Boolean(parsed.byTown?.[t.name]))
    ) {
      return parsed as WeatherSnapshot;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeCachedWeather(snapshot: WeatherSnapshot): void {
  try {
    window.localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

export function readCachedFx(): ExchangeRateSnapshot | null {
  try {
    const raw = window.localStorage.getItem(FX_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ExchangeRateSnapshot>;
    if (
      typeof parsed.fetchedAt === 'number' &&
      isSanePhpRate(finiteNumber(parsed.rate)) &&
      typeof parsed.sourceName === 'string' &&
      typeof parsed.sourceUrl === 'string'
    ) {
      return {
        fetchedAt: parsed.fetchedAt,
        rate: parsed.rate as number,
        rateDate: typeof parsed.rateDate === 'string' ? parsed.rateDate : '',
        sourceName: parsed.sourceName,
        sourceUrl: parsed.sourceUrl,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function writeCachedFx(snapshot: ExchangeRateSnapshot): void {
  try {
    window.localStorage.setItem(FX_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

export function readSelectedWeatherTown(): string | null {
  const validNames = new Set(SIQUIJOR_WEATHER_TOWNS.map(t => t.name));
  try {
    const stored = window.localStorage.getItem(WEATHER_TOWN_KEY);
    if (stored && validNames.has(stored)) return stored;
  } catch {
    // Ignore storage errors.
  }
  return null;
}

export function writeSelectedWeatherTown(town: string): void {
  try {
    window.localStorage.setItem(WEATHER_TOWN_KEY, town);
  } catch {
    // Ignore storage errors.
  }
}

export function formatShortRateDate(isoDate: string, bisaya: boolean): string {
  if (!/^\d{4}-\d\d-\d\d$/.test(isoDate)) return '';
  const date = new Date(isoDate + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime())) return '';
  if (bisaya) {
    const months = [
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
    return `${months[date.getUTCMonth()]} ${date.getUTCDate()}`;
  }
  return new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatObservedTime(isoLocal: string): string {
  const match = isoLocal.match(/T(\d\d):(\d\d)/);
  if (!match) return '';
  const hour24 = Number(match[1]);
  const minute = match[2];
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${minute} ${suffix} PHT`;
}
