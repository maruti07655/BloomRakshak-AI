import { z } from 'zod';
import { SUPPORTED_LANGUAGES } from '../config/crops.js';

export const languageEnum = z.enum(SUPPORTED_LANGUAGES);

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160).toLowerCase(),
  password: z.string().min(8).max(128),
  villageOrDistrict: z.string().trim().min(2).max(140),
  preferredLanguage: languageEnum.default('en'),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(160).toLowerCase(),
  password: z.string().min(1).max(128),
  rememberMe: z.boolean().optional().default(false),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  villageOrDistrict: z.string().trim().min(2).max(140).optional(),
  preferredLanguage: languageEnum.optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(160).toLowerCase(),
});

export const updatePreferencesSchema = z.object({
  preferredLanguage: languageEnum.optional(),
  savedLocation: z
    .object({
      name: z.string().trim().max(160).optional(),
      lat: z.number().min(-90).max(90).nullable().optional(),
      lng: z.number().min(-180).max(180).nullable().optional(),
    })
    .optional(),
  notificationPreferences: z
    .object({
      weatherAlerts: z.boolean().optional(),
      scanUpdates: z.boolean().optional(),
      expertUpdates: z.boolean().optional(),
      regionalReports: z.boolean().optional(),
      browserPushEnabled: z.boolean().optional(),
    })
    .optional(),
  accessibility: z
    .object({
      reducedMotion: z.boolean().optional(),
      highContrast: z.boolean().optional(),
      largeText: z.boolean().optional(),
    })
    .optional(),
  theme: z.enum(['light', 'forest_dark']).optional(),
  privacy: z
    .object({
      shareAggregatedRegionalReports: z.boolean().optional(),
      publishExactCoordinatesConsent: z.boolean().optional(),
      allowAssistantScanContext: z.boolean().optional(),
    })
    .optional(),
});
