import mongoose from 'mongoose';

const diseaseReportSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    scan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Scan',
      default: null,
    },
    crop: {
      type: String,
      required: true,
      index: true,
    },
    reportType: {
      type: String,
      enum: ['farmer_reported', 'ai_suspected', 'expert_verified', 'weather_risk_zone'],
      required: true,
      index: true,
    },
    causalCategory: {
      type: String,
      enum: [
        'healthy',
        'fungal',
        'bacterial',
        'viral',
        'pest',
        'nutritional_stress',
        'environmental_stress',
        'physical_damage',
        'uncertain',
      ],
      default: 'uncertain',
      index: true,
    },
    suspectedCondition: {
      type: String,
      required: true,
      trim: true,
    },
    riskCategory: {
      type: String,
      enum: ['low', 'moderate', 'high', 'insufficient_data'],
      default: 'moderate',
      index: true,
    },
    publicLocation: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      locationName: { type: String, required: true },
      precisionLevel: {
        type: String,
        enum: ['aggregated_grid', 'farm_consented', 'district_only'],
        default: 'aggregated_grid',
      },
    },
    status: {
      type: String,
      enum: ['active', 'resolved'],
      default: 'active',
      index: true,
    },
    reportedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

diseaseReportSchema.index({ crop: 1, reportType: 1, reportedAt: -1 });

export const DiseaseReport = mongoose.model('DiseaseReport', diseaseReportSchema);
