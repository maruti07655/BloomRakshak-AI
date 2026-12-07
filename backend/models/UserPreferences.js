import mongoose from 'mongoose';

const userPreferencesSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    preferredLanguage: {
      type: String,
      enum: ['en', 'hi', 'kn', 'mr', 'ta', 'te', 'kok'],
      default: 'en',
    },
    savedLocation: {
      name: { type: String, trim: true, default: '' },
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    notificationPreferences: {
      weatherAlerts: { type: Boolean, default: true },
      scanUpdates: { type: Boolean, default: true },
      expertUpdates: { type: Boolean, default: true },
      regionalReports: { type: Boolean, default: true },
      browserPushEnabled: { type: Boolean, default: false },
    },
    accessibility: {
      reducedMotion: { type: Boolean, default: false },
      highContrast: { type: Boolean, default: false },
      largeText: { type: Boolean, default: false },
    },
    theme: {
      type: String,
      enum: ['light', 'forest_dark'],
      default: 'light',
    },
    privacy: {
      shareAggregatedRegionalReports: { type: Boolean, default: true },
      publishExactCoordinatesConsent: { type: Boolean, default: false },
      allowAssistantScanContext: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
  }
);

export const UserPreferences = mongoose.model('UserPreferences', userPreferencesSchema);
