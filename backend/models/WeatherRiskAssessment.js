import mongoose from 'mongoose';

const weatherRiskAssessmentSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    locationName: { type: String, required: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    crop: { type: String, required: true, index: true },
    floweringStage: { type: String, default: 'early_bloom' },
    weatherSnapshot: {
      source: { type: String, default: 'OpenWeatherMap' },
      temperatureC: Number,
      feelsLikeC: Number,
      humidity: Number,
      windSpeedMs: Number,
      windDeg: Number,
      pressureHpa: Number,
      rainfallMm: Number,
      condition: String,
      fetchedAt: Date,
    },
    riskCategory: {
      type: String,
      enum: ['low', 'moderate', 'high', 'insufficient_data'],
      required: true,
    },
    isExperimentalRule: { type: Boolean, default: false },
    contributingFactors: { type: [mongoose.Schema.Types.Mixed], default: [] },
    forecastWindow: { type: String, default: '' },
    preventiveObservations: { type: [String], default: [] },
    recommendedInspectionTiming: { type: String, default: '' },
    source: { type: String, required: true },
    limitations: { type: String, required: true },
    assessedAt: { type: Date, default: Date.now, index: true },
  },
  {
    timestamps: true,
  }
);

weatherRiskAssessmentSchema.index({ owner: 1, assessedAt: -1 });

export const WeatherRiskAssessment = mongoose.model('WeatherRiskAssessment', weatherRiskAssessmentSchema);
