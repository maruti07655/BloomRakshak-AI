import mongoose from 'mongoose';

const scanSchema = new mongoose.Schema(
  {
    scanId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    farm: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farm',
      default: null,
    },
    cropRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Crop',
      default: null,
    },
    crop: {
      type: String,
      required: true,
      index: true,
    },
    coverageTier: {
      type: String,
      enum: ['pilot_validated', 'exploratory'],
      default: 'pilot_validated',
    },
    cropVariety: { type: String, trim: true, default: '' },
    floweringStage: { type: String, trim: true, default: 'early_bloom' },
    symptomDuration: { type: String, trim: true, default: '' },
    farmerObservations: { type: String, trim: true, default: '' },
    locationName: { type: String, trim: true, default: '' },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      precisionLevel: { type: String, default: 'none' },
    },
    image: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      storageProvider: {
        type: String,
        enum: ['cloudinary', 'local', 'ephemeral_serverless', 'none'],
        default: 'local',
      },
      mimeType: { type: String, default: 'image/jpeg' },
      retentionExpiresAt: { type: Date, default: null },
    },
    imageQuality: {
      type: String,
      enum: ['clear', 'acceptable', 'blurry', 'too_dark', 'low_resolution'],
      required: true,
    },
    imageRelevance: {
      type: String,
      enum: ['flower_relevant', 'partial_plant', 'unrelated'],
      required: true,
    },
    screeningStatus: {
      type: String,
      enum: ['healthy_looking', 'suspected_issue', 'uncertain', 'retake_needed'],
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
      required: true,
      index: true,
    },
    suspectedCondition: { type: String, required: true },
    scientificNameIfKnown: { type: String, default: null },
    observedSymptoms: { type: [String], default: [] },
    possibleCauses: { type: [String], default: [] },
    alternativeExplanations: { type: [String], default: [] },
    uncertaintyLevel: {
      type: String,
      enum: ['low', 'moderate', 'high'],
      required: true,
    },
    estimatedVisibleSeverity: {
      type: String,
      enum: ['none', 'mild', 'moderate', 'severe', 'indeterminate'],
      required: true,
    },
    weatherRiskContext: { type: String, default: '' },
    immediateSafeActions: { type: [String], default: [] },
    preventiveGuidance: { type: [String], default: [] },
    followUpQuestions: { type: [String], default: [] },
    expertVerificationRecommended: { type: Boolean, default: false },
    analysisLimitations: { type: String, required: true },
    generatedAt: { type: Date, default: Date.now },
    elapsedMs: { type: Number, default: 0 },
    modelIdentifier: { type: String, required: true },
    language: {
      type: String,
      enum: ['en', 'hi', 'kn', 'mr', 'ta', 'te', 'kok'],
      default: 'en',
    },
    translations: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    expertVerificationStatus: {
      type: String,
      enum: ['none', 'pending', 'under_review', 'confirmed', 'revised', 'rejected', 'needs_info'],
      default: 'none',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

scanSchema.index({ owner: 1, createdAt: -1 });
scanSchema.index({ owner: 1, crop: 1, screeningStatus: 1 });

export const Scan = mongoose.model('Scan', scanSchema);
