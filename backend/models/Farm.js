import mongoose from 'mongoose';

const farmSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    villageOrDistrict: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    state: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    areaAcres: {
      type: Number,
      min: 0.01,
      max: 10000,
      default: 1,
    },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      accuracyMeters: { type: Number, default: null },
      precisionLevel: {
        type: String,
        enum: ['exact_gps', 'geocoded_district', 'approximate', 'none'],
        default: 'none',
      },
    },
    polyhouse: {
      type: Boolean,
      default: false,
    },
    irrigationType: {
      type: String,
      enum: ['drip', 'sprinkler', 'furrow', 'rainfed', 'other'],
      default: 'drip',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

farmSchema.index({ owner: 1, createdAt: -1 });

export const Farm = mongoose.model('Farm', farmSchema);
