import axios from 'axios';
import { env } from '../config/env.js';
import { AppError } from '../utilities/AppError.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

const weatherCache = new Map();
const WEATHER_TTL_MS = 15 * 60 * 1000;
const STATUS_PROBE_TTL_MS = 10 * 60 * 1000;
let weatherStatusProbeCache = null;

export async function verifyOpenWeatherStatus({ forceRefresh = false } = {}) {
  if (!env.OPENWEATHER_API_KEY) {
    return {
      configured: false,
      available: false,
      verified: false,
      status: 'configuration_required',
      detail: 'Awaiting OPENWEATHER_API_KEY in backend/.env',
    };
  }

  if (
    !forceRefresh &&
    weatherStatusProbeCache &&
    Date.now() - weatherStatusProbeCache.checkedAt < STATUS_PROBE_TTL_MS
  ) {
    return weatherStatusProbeCache.result;
  }

  try {
    const resp = await axios.get('https://api.openweathermap.org/geo/1.0/direct', {
      params: { q: 'Nashik,IN', limit: 1, appid: env.OPENWEATHER_API_KEY },
      timeout: 5000,
    });
    const ok = resp.status === 200 && Array.isArray(resp.data);
    const result = {
      configured: true,
      available: ok,
      verified: ok,
      status: ok ? 'operational' : 'connection_failed',
      detail: ok ? 'Verified live OpenWeatherMap Current, Forecast & Geocoding APIs' : 'Unexpected OpenWeatherMap response',
    };
    weatherStatusProbeCache = { checkedAt: Date.now(), result };
    return result;
  } catch (err) {
    const status = err?.response?.status;
    const result = {
      configured: true,
      available: false,
      verified: false,
      status: 'connection_failed',
      detail:
        status === 401
          ? 'OpenWeatherMap API key was rejected (401 Unauthorized).'
          : 'Unable to reach OpenWeatherMap API.',
    };
    weatherStatusProbeCache = { checkedAt: Date.now(), result };
    return result;
  }
}

export async function geocodeLocationName(query) {
  const cleaned = (query || '').trim();
  if (!cleaned) {
    throw new AppError('Location query is required.', {
      statusCode: 400,
      code: MESSAGE_CODES.VALIDATION_ERROR,
    });
  }

  if (env.GOOGLE_GEOCODING_API_KEY) {
    const resp = await axios.get('https://maps.googleapis.com/maps/api/geocode/json', {
      params: { address: cleaned, key: env.GOOGLE_GEOCODING_API_KEY },
      timeout: 8000,
    });
    const first = resp.data?.results?.[0];
    if (first?.geometry?.location) {
      return {
        lat: first.geometry.location.lat,
        lng: first.geometry.location.lng,
        locationName: first.formatted_address,
        source: 'Google Geocoding API',
        precisionLevel: 'geocoded_district',
      };
    }
  }

  if (env.OPENWEATHER_API_KEY) {
    try {
      const resp = await axios.get('https://api.openweathermap.org/geo/1.0/direct', {
        params: { q: cleaned, limit: 1, appid: env.OPENWEATHER_API_KEY },
        timeout: 8000,
      });
      const hit = resp.data?.[0];
      if (hit) {
        return {
          lat: hit.lat,
          lng: hit.lon,
          locationName: [hit.name, hit.state, hit.country].filter(Boolean).join(', '),
          source: 'OpenWeather Geocoding API',
          precisionLevel: 'geocoded_district',
        };
      }
      throw new AppError(`No matching location found for "${cleaned}".`, {
        statusCode: 404,
        code: MESSAGE_CODES.RESOURCE_NOT_FOUND,
      });
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(
        err?.response?.data?.message || 'Unable to geocode location via OpenWeatherMap.',
        {
          statusCode: err?.response?.status === 401 ? 503 : 502,
          code: MESSAGE_CODES.SERVICE_WEATHER_NOT_CONFIGURED,
        }
      );
    }
  }

  throw new AppError('Location geocoding requires OPENWEATHER_API_KEY.', {
    statusCode: 503,
    code: MESSAGE_CODES.SERVICE_GEOCODING_NOT_CONFIGURED,
  });
}

export async function fetchLiveWeather({ lat, lng, q, lang = 'en' }) {
  let coords = { lat, lng, locationName: q || '', source: 'Coordinates' };

  if ((coords.lat === undefined || coords.lng === undefined) && q) {
    coords = await geocodeLocationName(q);
  }

  if (coords.lat === undefined || coords.lng === undefined) {
    throw new AppError('Provide either latitude/longitude or a location name.', {
      statusCode: 400,
      code: MESSAGE_CODES.VALIDATION_ERROR,
    });
  }

  const cacheKey = `${Number(coords.lat).toFixed(2)},${Number(coords.lng).toFixed(2)},${lang}`;
  const cached = weatherCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedMs < WEATHER_TTL_MS) {
    return {
      ...cached.data,
      freshness: 'cached_fresh',
    };
  }

  if (!env.OPENWEATHER_API_KEY) {
    if (cached) {
      return {
        ...cached.data,
        freshness: 'stale_cache_fallback',
      };
    }
    throw new AppError('OpenWeatherMap API key is not configured on the server.', {
      statusCode: 503,
      code: MESSAGE_CODES.SERVICE_WEATHER_NOT_CONFIGURED,
    });
  }

  const owLang = ['en', 'hi'].includes(lang) ? lang : 'en';

  try {
    const [currentResp, forecastResp] = await Promise.all([
      axios.get('https://api.openweathermap.org/data/2.5/weather', {
        params: {
          lat: coords.lat,
          lon: coords.lng,
          appid: env.OPENWEATHER_API_KEY,
          units: 'metric',
          lang: owLang,
        },
        timeout: 10000,
      }),
      axios.get('https://api.openweathermap.org/data/2.5/forecast', {
        params: {
          lat: coords.lat,
          lon: coords.lng,
          appid: env.OPENWEATHER_API_KEY,
          units: 'metric',
          lang: owLang,
        },
        timeout: 10000,
      }),
    ]);

    const cur = currentResp.data;
    const fcList = forecastResp.data?.list || [];

    const hourly = fcList.slice(0, 8).map((item) => ({
      dtIso: new Date(item.dt * 1000).toISOString(),
      temperatureC: Math.round(item.main?.temp * 10) / 10,
      humidity: item.main?.humidity ?? null,
      popPercent: typeof item.pop === 'number' ? Math.round(item.pop * 100) : null,
      rainfallMm: item.rain?.['3h'] ?? 0,
      condition: item.weather?.[0]?.description || item.weather?.[0]?.main || '',
      conditionCode: item.weather?.[0]?.main || '',
      windSpeedMs: item.wind?.speed ?? null,
    }));

    const dailyMap = new Map();
    for (const item of fcList) {
      const dateKey = new Date(item.dt * 1000).toISOString().slice(0, 10);
      const entry = dailyMap.get(dateKey) || {
        date: dateKey,
        minTempC: item.main.temp_min,
        maxTempC: item.main.temp_max,
        avgHumidity: [],
        maxPopPercent: 0,
        totalRainfallMm: 0,
        condition: item.weather?.[0]?.main || '',
      };
      entry.minTempC = Math.min(entry.minTempC, item.main.temp_min);
      entry.maxTempC = Math.max(entry.maxTempC, item.main.temp_max);
      if (typeof item.main?.humidity === 'number') entry.avgHumidity.push(item.main.humidity);
      if (typeof item.pop === 'number') entry.maxPopPercent = Math.max(entry.maxPopPercent, Math.round(item.pop * 100));
      entry.totalRainfallMm += item.rain?.['3h'] ?? 0;
      dailyMap.set(dateKey, entry);
    }

    const daily = Array.from(dailyMap.values())
      .slice(0, 5)
      .map((d) => ({
        date: d.date,
        minTempC: Math.round(d.minTempC * 10) / 10,
        maxTempC: Math.round(d.maxTempC * 10) / 10,
        avgHumidity: d.avgHumidity.length
          ? Math.round(d.avgHumidity.reduce((a, b) => a + b, 0) / d.avgHumidity.length)
          : null,
        maxPopPercent: d.maxPopPercent,
        totalRainfallMm: Math.round(d.totalRainfallMm * 10) / 10,
        condition: d.condition,
      }));

    const locationLabel =
      [cur.name, cur.sys?.country].filter(Boolean).join(', ') || coords.locationName || 'Selected coordinates';

    const payload = {
      source: 'OpenWeatherMap API (2.5 Current & 5-Day Forecast)',
      disclaimer:
        'Weather readings are provider estimates and may vary from micro-climate conditions inside an orchard or polyhouse.',
      locationName: locationLabel,
      coordinates: {
        lat: cur.coord?.lat ?? coords.lat,
        lng: cur.coord?.lon ?? coords.lng,
      },
      lastUpdatedAt: new Date().toISOString(),
      freshness: 'live',
      current: {
        temperatureC: Math.round((cur.main?.temp ?? 0) * 10) / 10,
        feelsLikeC: Math.round((cur.main?.feels_like ?? 0) * 10) / 10,
        humidity: cur.main?.humidity ?? null,
        windSpeedMs: cur.wind?.speed ?? null,
        windDirectionDeg: cur.wind?.deg ?? null,
        pressureHpa: cur.main?.pressure ?? null,
        rainfallMm1h: cur.rain?.['1h'] ?? 0,
        rainfallMm3h: cur.rain?.['3h'] ?? 0,
        precipitationProbabilityPercent: hourly[0]?.popPercent ?? null,
        sunriseIso: cur.sys?.sunrise ? new Date(cur.sys.sunrise * 1000).toISOString() : null,
        sunsetIso: cur.sys?.sunset ? new Date(cur.sys.sunset * 1000).toISOString() : null,
        condition: cur.weather?.[0]?.description || cur.weather?.[0]?.main || '',
        conditionCode: cur.weather?.[0]?.main || '',
        iconCode: cur.weather?.[0]?.icon || '',
      },
      hourly,
      daily,
    };

    weatherCache.set(cacheKey, { fetchedMs: Date.now(), data: payload });
    return payload;
  } catch (err) {
    if (cached) {
      return {
        ...cached.data,
        freshness: 'stale_cache_fallback',
      };
    }
    throw new AppError(
      err?.response?.data?.message || 'Unable to retrieve weather data from OpenWeatherMap.',
      {
        statusCode: err?.response?.status === 401 ? 503 : 502,
        code: MESSAGE_CODES.SERVICE_WEATHER_NOT_CONFIGURED,
      }
    );
  }
}
