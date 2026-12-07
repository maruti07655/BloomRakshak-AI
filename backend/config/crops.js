export const SUPPORTED_LANGUAGES = ['en', 'hi', 'kn', 'mr', 'ta', 'te', 'kok'];

export const CROP_CATALOG = [
  {
    id: 'tomato',
    scientificName: 'Solanum lycopersicum',
    coverageTier: 'pilot_validated',
    floweringStages: ['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall'],
    susceptibleConditions: [
      'Botrytis Blossom Blight (Gray Mold)',
      'Alternaria Early Blight Blossom Drop',
      'Bacterial Speck / Spot on Sepals',
      'Heat/Humidity Pollen Sterility Stress',
    ],
  },
  {
    id: 'strawberry',
    scientificName: 'Fragaria × ananassa',
    coverageTier: 'pilot_validated',
    floweringStages: ['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall'],
    susceptibleConditions: [
      'Botrytis Blossom Blight (Gray Mold)',
      'Anthracnose Flower Necrosis',
      'Powdery Mildew on Sepals/Petals',
      'Frost Black-Eye Thermal Injury',
    ],
  },
  {
    id: 'marigold',
    scientificName: 'Tagetes erecta',
    coverageTier: 'exploratory',
    floweringStages: ['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall'],
    susceptibleConditions: [
      'Alternaria Petal Spot',
      'Botrytis Head Blight',
      'Thrips Blossom Scarring',
    ],
  },
  {
    id: 'rose',
    scientificName: 'Rosa spp.',
    coverageTier: 'exploratory',
    floweringStages: ['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall'],
    susceptibleConditions: [
      'Botrytis Petal Flecking',
      'Powdery Mildew on Buds',
      'Thrips / Aphid Distortion',
    ],
  },
  {
    id: 'chili',
    scientificName: 'Capsicum annuum',
    coverageTier: 'exploratory',
    floweringStages: ['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall'],
    susceptibleConditions: [
      'Anthracnose Dieback',
      'Thrips / Mite Blossom Drop',
      'Moisture/Heat Abscission Stress',
    ],
  },
  {
    id: 'jasmine',
    scientificName: 'Jasminum sambac',
    coverageTier: 'exploratory',
    floweringStages: ['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall'],
    susceptibleConditions: [
      'Blossom Blight',
      'Bud Borer / Midge Damage',
      'Fungal Petal Browning',
    ],
  },
  {
    id: 'other',
    scientificName: 'Horticultural crop (exploratory)',
    coverageTier: 'exploratory',
    floweringStages: ['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall'],
    susceptibleConditions: ['General visual screening only (unvalidated exploratory scope)'],
  },
];

export function getCropConfig(cropId) {
  return CROP_CATALOG.find((c) => c.id === cropId) || CROP_CATALOG[CROP_CATALOG.length - 1];
}
