import { z } from 'zod';
import { SUPPORTED_LANGUAGES } from '../config/crops.js';

export const scanMetadataSchema = z.object({
  crop: z.enum(['tomato', 'strawberry', 'marigold', 'rose', 'chili', 'jasmine', 'other']).default('tomato'),
  cropVariety: z.string().trim().max(100).optional().default(''),
  floweringStage: z
    .enum(['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall'])
    .optional()
    .default('early_bloom'),
  symptomDuration: z.string().trim().max(100).optional().default(''),
  farmerObservations: z.string().trim().max(600).optional().default(''),
  locationName: z.string().trim().max(140).optional().default(''),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  farmId: z.string().trim().optional(),
  cropId: z.string().trim().optional(),
  language: z.enum(SUPPORTED_LANGUAGES).optional().default('en'),
  shareToRegionalMap: z.coerce.boolean().optional().default(false),
});

export const geminiStructuredScanSchema = z.object({
  imageQuality: z.enum(['clear', 'acceptable', 'blurry', 'too_dark', 'low_resolution']),
  imageRelevance: z.enum(['flower_relevant', 'partial_plant', 'unrelated']),
  screeningStatus: z.enum(['healthy_looking', 'suspected_issue', 'uncertain', 'retake_needed']),
  causalCategory: z.enum([
    'healthy',
    'fungal',
    'bacterial',
    'viral',
    'pest',
    'nutritional_stress',
    'environmental_stress',
    'physical_damage',
    'uncertain',
  ]),
  suspectedCondition: z.string().trim().min(2).max(200),
  scientificNameIfKnown: z.string().trim().max(160).nullable(),
  observedSymptoms: z.array(z.string().trim().max(300)).max(8),
  possibleCauses: z.array(z.string().trim().max(300)).max(6),
  alternativeExplanations: z.array(z.string().trim().max(300)).max(6),
  uncertaintyLevel: z.enum(['low', 'moderate', 'high']),
  estimatedVisibleSeverity: z.enum(['none', 'mild', 'moderate', 'severe', 'indeterminate']),
  weatherRiskContext: z.string().trim().max(500),
  immediateSafeActions: z.array(z.string().trim().max(350)).max(6),
  preventiveGuidance: z.array(z.string().trim().max(350)).max(6),
  followUpQuestions: z.array(z.string().trim().max(260)).max(5),
  expertVerificationRecommended: z.boolean(),
  analysisLimitations: z.string().trim().min(10).max(600),
});

export const translateScanSchema = z.object({
  targetLanguage: z.enum(SUPPORTED_LANGUAGES),
});
