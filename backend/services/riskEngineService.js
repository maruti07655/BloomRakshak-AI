export const CROP_RISK_RULES = {
  tomato: {
    crop: 'tomato',
    isExperimentalRule: false,
    ruleValidationLabel: 'documented_pilot_heuristic',
    sources: [
      'UC IPM Pest Management Guidelines: Tomato — Botrytis Gray Mold & Early Blight Blossom Drop',
      'Cornell Vegetable MD Online: Floral & Fruit Moisture/Temperature Risk Windows',
    ],
    humidityHighMin: 82,
    humidityModerateMin: 70,
    botrytisTempMinC: 15,
    botrytisTempMaxC: 25,
    heatBlossomDropC: 34,
    rainfallHighMm: 5,
    rainfallModerateMm: 1,
  },
  strawberry: {
    crop: 'strawberry',
    isExperimentalRule: false,
    ruleValidationLabel: 'documented_pilot_heuristic',
    sources: [
      'UC IPM Pest Management Guidelines: Strawberry — Botrytis Blossom Blight',
      'Penn State Extension / Ontario OMAFRA: Strawberry Blossom Frost & Wetness Thresholds',
    ],
    humidityHighMin: 80,
    humidityModerateMin: 68,
    botrytisTempMinC: 14,
    botrytisTempMaxC: 24,
    frostRiskMaxC: 2,
    heatBlossomDropC: 32,
    rainfallHighMm: 4,
    rainfallModerateMm: 0.5,
  },
  marigold: {
    crop: 'marigold',
    isExperimentalRule: true,
    ruleValidationLabel: 'experimental_unvalidated',
    sources: ['General ornamental horticulture moisture-blight heuristic (unvalidated crop rule)'],
    humidityHighMin: 82,
    humidityModerateMin: 70,
    botrytisTempMinC: 16,
    botrytisTempMaxC: 26,
    heatBlossomDropC: 36,
    rainfallHighMm: 5,
    rainfallModerateMm: 1,
  },
  rose: {
    crop: 'rose',
    isExperimentalRule: true,
    ruleValidationLabel: 'experimental_unvalidated',
    sources: ['General floriculture Botrytis & mildew moisture heuristic (unvalidated crop rule)'],
    humidityHighMin: 80,
    humidityModerateMin: 70,
    botrytisTempMinC: 15,
    botrytisTempMaxC: 25,
    heatBlossomDropC: 35,
    rainfallHighMm: 4,
    rainfallModerateMm: 1,
  },
  chili: {
    crop: 'chili',
    isExperimentalRule: true,
    ruleValidationLabel: 'experimental_unvalidated',
    sources: ['General Capsicum floral-abscission & anthracnose moisture heuristic (unvalidated crop rule)'],
    humidityHighMin: 82,
    humidityModerateMin: 72,
    botrytisTempMinC: 18,
    botrytisTempMaxC: 28,
    heatBlossomDropC: 35,
    rainfallHighMm: 5,
    rainfallModerateMm: 1,
  },
  jasmine: {
    crop: 'jasmine',
    isExperimentalRule: true,
    ruleValidationLabel: 'experimental_unvalidated',
    sources: ['General Jasminum bud-blight humidity heuristic (unvalidated crop rule)'],
    humidityHighMin: 83,
    humidityModerateMin: 72,
    botrytisTempMinC: 18,
    botrytisTempMaxC: 28,
    heatBlossomDropC: 37,
    rainfallHighMm: 5,
    rainfallModerateMm: 1,
  },
  other: {
    crop: 'other',
    isExperimentalRule: true,
    ruleValidationLabel: 'experimental_unvalidated',
    sources: ['Generic foliar/floral moisture heuristic (experimental — not crop-validated)'],
    humidityHighMin: 82,
    humidityModerateMin: 72,
    botrytisTempMinC: 16,
    botrytisTempMaxC: 26,
    heatBlossomDropC: 35,
    rainfallHighMm: 5,
    rainfallModerateMm: 1,
  },
};

export function evaluateDiseaseRisk({
  crop = 'tomato',
  floweringStage = 'early_bloom',
  weatherData = null,
  recentScanStatus = 'none',
}) {
  const rule = CROP_RISK_RULES[crop] || CROP_RISK_RULES.other;
  const assessedAt = new Date().toISOString();

  if (!weatherData || !weatherData.current || weatherData.current.temperatureC === null || weatherData.current.humidity === null) {
    return {
      crop: rule.crop,
      floweringStage,
      riskCategory: 'insufficient_data',
      isExperimentalRule: rule.isExperimentalRule,
      ruleValidationLabel: rule.ruleValidationLabel,
      currentObservationStatus: recentScanStatus,
      contributingFactors: [
        {
          code: 'MISSING_WEATHER_TELEMETRY',
          label: 'Live temperature and humidity data are unavailable for this location.',
          impact: 'unknown',
        },
      ],
      forecastWindow: 'unavailable',
      preventiveObservations: [
        'Inspect open blossoms manually early in the morning for petal browning or moisture pooling.',
      ],
      recommendedInspectionTiming: 'daily_morning_check',
      sources: rule.sources,
      limitations:
        'Environmental risk cannot be calculated without current weather telemetry. Heuristic thresholds are decision-support indicators, not infection probabilities.',
      assessedAt,
    };
  }

  const { temperatureC, humidity, rainfallMm1h = 0, rainfallMm3h = 0 } = weatherData.current;
  const recentRainMm = Math.max(rainfallMm1h || 0, rainfallMm3h || 0);
  const hourly = Array.isArray(weatherData.hourly) ? weatherData.hourly : [];
  const forecastHighHumidityHours = hourly.filter((h) => (h.humidity ?? 0) >= rule.humidityHighMin).length;
  const forecastRainSum = hourly.reduce((acc, h) => acc + (h.rainfallMm || 0), 0);

  const contributingFactors = [];
  let riskPoints = 0;

  if (humidity >= rule.humidityHighMin) {
    riskPoints += 2;
    contributingFactors.push({
      code: 'HIGH_HUMIDITY',
      value: `${humidity}%`,
      threshold: `>= ${rule.humidityHighMin}%`,
      impact: 'high',
    });
  } else if (humidity >= rule.humidityModerateMin) {
    riskPoints += 1;
    contributingFactors.push({
      code: 'MODERATE_HUMIDITY',
      value: `${humidity}%`,
      threshold: `${rule.humidityModerateMin}% - ${rule.humidityHighMin - 1}%`,
      impact: 'moderate',
    });
  } else {
    contributingFactors.push({
      code: 'LOW_HUMIDITY',
      value: `${humidity}%`,
      threshold: `< ${rule.humidityModerateMin}%`,
      impact: 'low',
    });
  }

  const inFungalTempWindow = temperatureC >= rule.botrytisTempMinC && temperatureC <= rule.botrytisTempMaxC;
  if (inFungalTempWindow) {
    riskPoints += 1;
    contributingFactors.push({
      code: 'FAVORABLE_FUNGAL_TEMP',
      value: `${temperatureC}°C`,
      threshold: `${rule.botrytisTempMinC}°C - ${rule.botrytisTempMaxC}°C`,
      impact: 'moderate',
    });
  }

  if (typeof rule.frostRiskMaxC === 'number' && temperatureC <= rule.frostRiskMaxC) {
    riskPoints += 2;
    contributingFactors.push({
      code: 'BLOSSOM_FROST_RISK',
      value: `${temperatureC}°C`,
      threshold: `<= ${rule.frostRiskMaxC}°C`,
      impact: 'high',
    });
  }

  if (temperatureC >= rule.heatBlossomDropC) {
    riskPoints += 2;
    contributingFactors.push({
      code: 'HEAT_STRESS_POLLEN_RISK',
      value: `${temperatureC}°C`,
      threshold: `>= ${rule.heatBlossomDropC}°C`,
      impact: 'high',
    });
  }

  if (recentRainMm >= rule.rainfallHighMm || forecastRainSum >= rule.rainfallHighMm) {
    riskPoints += 2;
    contributingFactors.push({
      code: 'WETNESS_RAINFALL_PRESSURE',
      value: `${Math.round(Math.max(recentRainMm, forecastRainSum) * 10) / 10} mm`,
      threshold: `>= ${rule.rainfallHighMm} mm`,
      impact: 'high',
    });
  } else if (recentRainMm >= rule.rainfallModerateMm || forecastRainSum >= rule.rainfallModerateMm) {
    riskPoints += 1;
    contributingFactors.push({
      code: 'LIGHT_MOISTURE_WINDOW',
      value: `${Math.round(Math.max(recentRainMm, forecastRainSum) * 10) / 10} mm`,
      threshold: `>= ${rule.rainfallModerateMm} mm`,
      impact: 'moderate',
    });
  }

  if (floweringStage === 'full_bloom' || floweringStage === 'petal_fall') {
    riskPoints += 1;
    contributingFactors.push({
      code: 'VULNERABLE_BLOOM_STAGE',
      value: floweringStage,
      threshold: 'full_bloom / petal_fall',
      impact: 'moderate',
    });
  }

  if (recentScanStatus === 'suspected_issue') {
    contributingFactors.push({
      code: 'EXISTING_SUSPECTED_SCAN',
      value: recentScanStatus,
      threshold: 'separated current observation',
      impact: 'advisory',
    });
  }

  let riskCategory = 'low';
  if (riskPoints >= 4) riskCategory = 'high';
  else if (riskPoints >= 2) riskCategory = 'moderate';

  const forecastWindow =
    forecastHighHumidityHours >= 3 || forecastRainSum >= rule.rainfallModerateMm
      ? 'next_24h_elevated_moisture'
      : 'next_24h_stable';

  const preventiveObservations = [];
  if (humidity >= rule.humidityModerateMin || forecastRainSum >= rule.rainfallModerateMm) {
    preventiveObservations.push('PREVENT_OVERHEAD_IRRIGATION');
    preventiveObservations.push('IMPROVE_CANOPY_AIRFLOW');
  }
  if (temperatureC >= rule.heatBlossomDropC) {
    preventiveObservations.push('SHADE_AND_MORNING_HYDRATION');
  }
  if (typeof rule.frostRiskMaxC === 'number' && temperatureC <= rule.frostRiskMaxC) {
    preventiveObservations.push('FROST_PROTECTION_COVER');
  }
  if (preventiveObservations.length === 0) {
    preventiveObservations.push('ROUTINE_BLOSSOM_INSPECTION');
  }

  return {
    crop: rule.crop,
    floweringStage,
    riskCategory,
    isExperimentalRule: rule.isExperimentalRule,
    ruleValidationLabel: rule.ruleValidationLabel,
    currentObservationStatus: recentScanStatus,
    contributingFactors,
    forecastWindow,
    preventiveObservations,
    recommendedInspectionTiming:
      riskCategory === 'high' ? 'twice_daily_morning_evening' : riskCategory === 'moderate' ? 'daily_morning' : 'every_48_hours',
    sources: rule.sources,
    limitations: rule.isExperimentalRule
      ? 'Experimental crop rule: thresholds are extrapolated from general horticultural moisture dynamics and are NOT scientifically validated for this crop. Future environmental risk is distinct from an active infection diagnosis.'
      : 'Heuristic environmental risk categories use regional provider weather estimates and documented pilot thresholds; they are NOT scientifically calibrated infection probabilities and do not replace field inspection.',
    assessedAt,
  };
}
