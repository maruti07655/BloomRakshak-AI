import { z } from 'zod';
import { SUPPORTED_LANGUAGES } from '../config/crops.js';

export const submitReviewSchema = z.object({
  scanId: z.string().trim().min(3),
  farmerNote: z.string().trim().max(800).optional().default(''),
});

export const updateReviewDecisionSchema = z.object({
  status: z.enum(['under_review', 'confirmed', 'revised', 'rejected', 'needs_info']),
  reviewerObservations: z.string().trim().min(3).max(1500),
  revisedCondition: z.string().trim().max(200).optional().default(''),
  additionalInfoRequest: z.string().trim().max(600).optional().default(''),
});

export const assistantChatSchema = z.object({
  sessionId: z.string().trim().optional().nullable(),
  message: z.string().trim().min(1).max(2000),
  language: z.enum(SUPPORTED_LANGUAGES).default('en'),
  includeScanContext: z.boolean().optional().default(false),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .optional(),
});

export const weatherQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  q: z.string().trim().max(140).optional(),
  lang: z.enum(SUPPORTED_LANGUAGES).optional().default('en'),
});

export const riskAssessmentSchema = z.object({
  crop: z.enum(['tomato', 'strawberry', 'marigold', 'rose', 'chili', 'jasmine', 'other']).default('tomato'),
  floweringStage: z
    .enum(['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall'])
    .optional()
    .default('early_bloom'),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  q: z.string().trim().max(140).optional(),
  lang: z.enum(SUPPORTED_LANGUAGES).optional().default('en'),
  recentScanStatus: z.enum(['none', 'healthy_looking', 'suspected_issue', 'uncertain']).optional().default('none'),
});
