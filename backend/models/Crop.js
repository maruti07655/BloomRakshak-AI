import mongoose from 'mongoose';

const observationEntrySchema = new mongoose.Schema(
  {
    note: { type: String, required: true, trim: true, maxlength: 500 },
    observedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const cropSchema = new mongoose.Schema(
  {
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
    cropType: {
      type: String,
      required: true,
      enum: ['tomato', 'strawberry', 'marigold', 'rose', 'chili', 'jasmine', 'other'],
      index: true,
    },
    coverageTier: {
      type: String,
      enum: ['pilot_validated', 'exploratory'],
      default: 'pilot_validated',
    },
    variety: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    plantingDate: {
      type: Date,
      default: null,
    },
    floweringStage: {
      type: String,
      enum: ['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall'],
      default: 'early_bloom',
    },
    cultivationAreaAcres: {
      type: Number,
      min: 0.01,
      max: 10000,
      default: 0.5,
    },
    observations: {
      type: [observationEntrySchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['active', 'archived'],
      default: 'active',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

cropSchema.index({ owner: 1, status: 1, updatedAt: -1 });

export const Crop = mongoose.model('Crop', cropSchema);
