import { WeatherRiskAssessment } from '../models/WeatherRiskAssessment.js';
import { isDatabaseConnected } from '../config/db.js';
import { fetchLiveWeather } from '../services/weatherService.js';
import { CROP_RISK_RULES, evaluateDiseaseRisk } from '../services/riskEngineService.js';
import { createUserNotification } from '../services/notificationService.js';
import { sendSuccess } from '../utilities/apiResponse.js';

export async function assessDiseaseRisk(req, res, next) {
  try {
    const { crop, floweringStage, lat, lng, q, lang, recentScanStatus } = req.validatedQuery;

    let weatherData = null;
    let weatherError = null;

    if ((lat !== undefined && lng !== undefined) || q) {
      try {
        weatherData = await fetchLiveWeather({ lat, lng, q, lang });
      } catch (err) {
        weatherError = {
          code: err.code || 'SERVICE_WEATHER_NOT_CONFIGURED',
          message: err.message,
        };
      }
    }

    const assessment = evaluateDiseaseRisk({
      crop,
      floweringStage,
      weatherData,
      recentScanStatus,
    });

    if (req.user && isDatabaseConnected() && weatherData) {
      await WeatherRiskAssessment.create({
        owner: req.user._id,
        locationName: weatherData.locationName,
        coordinates: weatherData.coordinates,
        crop: assessment.crop,
        floweringStage: assessment.floweringStage,
        weatherSnapshot: {
          source: weatherData.source,
          temperatureC: weatherData.current.temperatureC,
          feelsLikeC: weatherData.current.feelsLikeC,
          humidity: weatherData.current.humidity,
          windSpeedMs: weatherData.current.windSpeedMs,
          windDeg: weatherData.current.windDirectionDeg,
          pressureHpa: weatherData.current.pressureHpa,
          rainfallMm: weatherData.current.rainfallMm1h,
          condition: weatherData.current.condition,
          fetchedAt: new Date(weatherData.lastUpdatedAt),
        },
        riskCategory: assessment.riskCategory,
        isExperimentalRule: assessment.isExperimentalRule,
        contributingFactors: assessment.contributingFactors,
        forecastWindow: assessment.forecastWindow,
        preventiveObservations: assessment.preventiveObservations,
        recommendedInspectionTiming: assessment.recommendedInspectionTiming,
        source: assessment.sources.join('; '),
        limitations: assessment.limitations,
      });

      if (assessment.riskCategory === 'high') {
        await createUserNotification({
          userId: req.user._id,
          type: 'weather_risk',
          messageCode: 'NOTIF_HIGH_WEATHER_RISK',
          params: {
            crop: assessment.crop,
            location: weatherData.locationName,
            humidity: weatherData.current.humidity,
          },
          severity: 'warning',
        });
      }
    }

    return sendSuccess(res, {
      code: 'RISK_ASSESSED',
      message: 'Disease risk evaluation completed.',
      data: {
        assessment,
        weather: weatherData,
        weatherError,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export function getRiskRules(req, res) {
  return sendSuccess(res, {
    code: 'RISK_RULES',
    message: 'Configurable crop disease risk rules',
    data: { rules: CROP_RISK_RULES },
  });
}
