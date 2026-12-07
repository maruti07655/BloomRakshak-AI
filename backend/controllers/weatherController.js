import { fetchLiveWeather, geocodeLocationName } from '../services/weatherService.js';
import { sendSuccess } from '../utilities/apiResponse.js';

export async function getWeatherReport(req, res, next) {
  try {
    const data = await fetchLiveWeather(req.validatedQuery);
    return sendSuccess(res, {
      code: 'WEATHER_OK',
      message: 'Weather intelligence fetched from provider.',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

export async function geocodeLocation(req, res, next) {
  try {
    const location = await geocodeLocationName(req.query.q);
    return sendSuccess(res, {
      code: 'GEOCODE_OK',
      message: 'Location resolved.',
      data: location,
    });
  } catch (err) {
    return next(err);
  }
}
