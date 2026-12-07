import { z } from 'zod';

const cropTypeEnum = z.enum([
  'tomato',
  'strawberry',
  'marigold',
  'rose',
  'chili',
  'jasmine',
  'other',
]);

const stageEnum = z.enum(['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall']);

export const createFarmSchema = z.object({
  name: z.string().trim().min(2).max(120),
  villageOrDistrict: z.string().trim().min(2).max(140),
  state: z.string().trim().max(80).optional().default(''),
  areaAcres: z.coerce.number().min(0.01).max(10000).optional().default(1),
  coordinates: z
    .object({
      lat: z.number().min(-90).max(90).nullable().optional(),
      lng: z.number().min(-180).max(180).nullable().optional(),
      accuracyMeters: z.number().min(0).max(100000).nullable().optional(),
      precisionLevel: z
        .enum(['exact_gps', 'geocoded_district', 'approximate', 'none'])
        .optional()
        .default('none'),
    })
    .optional(),
  polyhouse: z.boolean().optional().default(false),
  irrigationType: z.enum(['drip', 'sprinkler', 'furrow', 'rainfed', 'other']).optional().default('drip'),
  notes: z.string().trim().max(500).optional().default(''),
});

export const updateFarmSchema = createFarmSchema.partial();

export const createCropSchema = z.object({
  farm: z.string().trim().optional().nullable(),
  cropType: cropTypeEnum,
  variety: z.string().trim().max(100).optional().default(''),
  plantingDate: z.string().trim().optional().nullable(),
  floweringStage: stageEnum.optional().default('early_bloom'),
  cultivationAreaAcres: z.coerce.number().min(0.01).max(10000).optional().default(0.5),
  initialObservation: z.string().trim().max(500).optional(),
});

export const updateCropSchema = z.object({
  farm: z.string().trim().optional().nullable(),
  cropType: cropTypeEnum.optional(),
  variety: z.string().trim().max(100).optional(),
  plantingDate: z.string().trim().optional().nullable(),
  floweringStage: stageEnum.optional(),
  cultivationAreaAcres: z.coerce.number().min(0.01).max(10000).optional(),
  status: z.enum(['active', 'archived']).optional(),
});

export const addObservationSchema = z.object({
  note: z.string().trim().min(2).max(500),
});
