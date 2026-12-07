import crypto from 'crypto';
import { Scan } from '../models/Scan.js';
import { Crop } from '../models/Crop.js';
import { Farm } from '../models/Farm.js';
import { Notification } from '../models/Notification.js';
import { DiseaseReport } from '../models/DiseaseReport.js';
import { ExpertReview } from '../models/ExpertReview.js';
import { UserPreferences } from '../models/UserPreferences.js';
import { getCropConfig } from '../config/crops.js';
import { validateUploadedImage } from '../utilities/imageValidation.js';
import { sanitizePublicLocation } from '../utilities/privacy.js';
import { AppError } from '../utilities/AppError.js';
import { sendSuccess } from '../utilities/apiResponse.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';
import { scanMetadataSchema } from '../validators/scanValidators.js';
import {
  analyzeFlowerImageWithAI,
  translateScanNarrativeWithAI,
} from '../services/aiProviderService.js';
import { storeFlowerImage, deleteStoredImage } from '../services/cloudinaryService.js';
import { fetchLiveWeather } from '../services/weatherService.js';
import { createUserNotification } from '../services/notificationService.js';

export async function analyzeFlowerScan(req, res, next) {
  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  try {
    const fileCheck = validateUploadedImage(req.file);
    if (!fileCheck.valid) {
      throw new AppError(fileCheck.reason, {
        statusCode: 400,
        code: MESSAGE_CODES.INVALID_IMAGE_FILE,
      });
    }

    const parsedMeta = scanMetadataSchema.safeParse(req.body || {});
    if (!parsedMeta.success) {
      throw new AppError('Invalid crop or scan metadata.', {
        statusCode: 400,
        code: MESSAGE_CODES.VALIDATION_ERROR,
        details: parsedMeta.error.issues,
      });
    }

    const metadata = parsedMeta.data;
    const cropConfig = getCropConfig(metadata.crop);

    let weatherContextText = '';
    if (typeof metadata.lat === 'number' && typeof metadata.lng === 'number') {
      try {
        const w = await fetchLiveWeather({ lat: metadata.lat, lng: metadata.lng, lang: metadata.language });
        weatherContextText = `${w.locationName}: ${w.current.temperatureC}°C, RH ${w.current.humidity}%, ${w.current.condition}`;
      } catch {
        weatherContextText = '';
      }
    }

    const aiAnalysis = await analyzeFlowerImageWithAI({
      buffer: req.file.buffer,
      mimeType: fileCheck.detectedMime,
      metadata,
      weatherContextText,
      signal: abortController.signal,
    });

    const storedImage = await storeFlowerImage({
      buffer: req.file.buffer,
      mimeType: fileCheck.detectedMime,
    });

    const scanId = `BR-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const scan = await Scan.create({
      scanId,
      owner: req.user._id,
      farm: metadata.farmId || null,
      cropRef: metadata.cropId || null,
      crop: metadata.crop,
      coverageTier: cropConfig.coverageTier,
      cropVariety: metadata.cropVariety,
      floweringStage: metadata.floweringStage,
      symptomDuration: metadata.symptomDuration,
      farmerObservations: metadata.farmerObservations,
      locationName: metadata.locationName || req.user.villageOrDistrict,
      coordinates: {
        lat: metadata.lat ?? null,
        lng: metadata.lng ?? null,
        precisionLevel: metadata.lat !== undefined ? 'exact_gps' : 'none',
      },
      image: storedImage,
      ...aiAnalysis,
      generatedAt: new Date(aiAnalysis.generatedAt),
    });

    if (metadata.shareToRegionalMap && metadata.lat !== undefined && metadata.lng !== undefined && aiAnalysis.screeningStatus === 'suspected_issue') {
      const prefs = await UserPreferences.findOne({ user: req.user._id }).lean();
      if (prefs?.privacy?.shareAggregatedRegionalReports !== false) {
        const publicLoc = sanitizePublicLocation({
          lat: metadata.lat,
          lng: metadata.lng,
          locationName: metadata.locationName || req.user.villageOrDistrict,
          exactConsent: Boolean(prefs?.privacy?.publishExactCoordinatesConsent),
        });
        await DiseaseReport.create({
          owner: req.user._id,
          scan: scan._id,
          crop: metadata.crop,
          reportType: 'ai_suspected',
          causalCategory: aiAnalysis.causalCategory,
          suspectedCondition: aiAnalysis.suspectedCondition,
          riskCategory: aiAnalysis.estimatedVisibleSeverity === 'severe' ? 'high' : 'moderate',
          publicLocation: publicLoc,
        });
      }
    }

    if (aiAnalysis.screeningStatus === 'suspected_issue') {
      await createUserNotification({
        userId: req.user._id,
        type: 'scan_finding',
        messageCode: 'NOTIF_SCAN_SUSPECTED_ISSUE',
        params: {
          scanId,
          crop: metadata.crop,
          condition: aiAnalysis.suspectedCondition,
        },
        severity: aiAnalysis.estimatedVisibleSeverity === 'severe' ? 'alert' : 'warning',
        relatedScanId: scan._id,
      });
    }

    return sendSuccess(res, {
      statusCode: 201,
      code: MESSAGE_CODES.SCAN_COMPLETED,
      message: 'Flower image screening completed.',
      data: { scan },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listScans(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const filter = { owner: req.user._id };

    if (req.query.crop && req.query.crop !== 'all') {
      filter.crop = req.query.crop;
    }
    if (req.query.status && req.query.status !== 'all') {
      filter.screeningStatus = req.query.status;
    }
    if (req.query.cropId) {
      filter.cropRef = req.query.cropId;
    }
    if (req.query.from || req.query.to) {
      filter.generatedAt = {};
      if (req.query.from) filter.generatedAt.$gte = new Date(req.query.from);
      if (req.query.to) filter.generatedAt.$lte = new Date(req.query.to);
    }
    if (req.query.q) {
      const escaped = String(req.query.q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { suspectedCondition: { $regex: escaped, $options: 'i' } },
        { scanId: { $regex: escaped, $options: 'i' } },
        { cropVariety: { $regex: escaped, $options: 'i' } },
      ];
    }

    const [scans, total] = await Promise.all([
      Scan.find(filter)
        .sort({ generatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Scan.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      code: 'OK',
      message: 'Scan history retrieved.',
      data: { scans },
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getScanById(req, res, next) {
  try {
    const query = { scanId: req.params.scanId };
    if (req.user.role === 'farmer') {
      query.owner = req.user._id;
    }
    const scan = await Scan.findOne(query).lean();
    if (!scan) {
      throw new AppError('Scan report not found.', {
        statusCode: 404,
        code: MESSAGE_CODES.SCAN_NOT_FOUND,
      });
    }

    const review = await ExpertReview.findOne({ scan: scan._id })
      .populate('reviewer', 'fullName role')
      .lean();

    return sendSuccess(res, {
      code: 'OK',
      message: 'Scan details retrieved.',
      data: { scan, review },
    });
  } catch (err) {
    return next(err);
  }
}

export async function translateScanReport(req, res, next) {
  try {
    const { targetLanguage } = req.validatedBody;
    const scan = await Scan.findOne({ scanId: req.params.scanId, owner: req.user._id });
    if (!scan) {
      throw new AppError('Scan report not found.', {
        statusCode: 404,
        code: MESSAGE_CODES.SCAN_NOT_FOUND,
      });
    }

    if (scan.language === targetLanguage) {
      return sendSuccess(res, {
        code: MESSAGE_CODES.SCAN_TRANSLATED,
        message: 'Scan report is already in the selected language.',
        data: { translation: null, activeLanguage: targetLanguage, scan },
      });
    }

    if (scan.translations && scan.translations[targetLanguage]) {
      return sendSuccess(res, {
        code: MESSAGE_CODES.SCAN_TRANSLATED,
        message: 'Cached scan report translation loaded.',
        data: {
          translation: scan.translations[targetLanguage],
          activeLanguage: targetLanguage,
          scan,
        },
      });
    }

    const translated = await translateScanNarrativeWithAI({ scan, targetLanguage });
    scan.translations = { ...(scan.translations || {}), [targetLanguage]: translated };
    scan.markModified('translations');
    await scan.save();

    return sendSuccess(res, {
      code: MESSAGE_CODES.SCAN_TRANSLATED,
      message: 'Scan report translated successfully.',
      data: {
        translation: translated,
        activeLanguage: targetLanguage,
        scan,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteScan(req, res, next) {
  try {
    const scan = await Scan.findOneAndDelete({ scanId: req.params.scanId, owner: req.user._id });
    if (!scan) {
      throw new AppError('Scan report not found.', {
        statusCode: 404,
        code: MESSAGE_CODES.SCAN_NOT_FOUND,
      });
    }

    await Promise.all([
      deleteStoredImage(scan.image),
      DiseaseReport.deleteMany({ scan: scan._id }),
      ExpertReview.deleteMany({ scan: scan._id }),
      Notification.deleteMany({ relatedScan: scan._id }),
    ]);

    return sendSuccess(res, {
      code: MESSAGE_CODES.SCAN_DELETED,
      message: 'Scan report deleted permanently.',
      data: null,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getDashboardSummary(req, res, next) {
  try {
    const ownerId = req.user._id;
    const [
      farmsCount,
      activeCrops,
      totalScans,
      suspectedAlerts,
      healthyScans,
      uncertainScans,
      recentScans,
      unreadNotifications,
      statusTrendAgg,
      cropDistributionAgg,
    ] = await Promise.all([
      Farm.countDocuments({ owner: ownerId }),
      Crop.find({ owner: ownerId, status: 'active' }).sort({ updatedAt: -1 }).limit(6).lean(),
      Scan.countDocuments({ owner: ownerId }),
      Scan.countDocuments({ owner: ownerId, screeningStatus: 'suspected_issue' }),
      Scan.countDocuments({ owner: ownerId, screeningStatus: 'healthy_looking' }),
      Scan.countDocuments({ owner: ownerId, screeningStatus: { $in: ['uncertain', 'retake_needed'] } }),
      Scan.find({ owner: ownerId }).sort({ generatedAt: -1 }).limit(5).lean(),
      Notification.countDocuments({ user: ownerId, read: false }),
      Scan.aggregate([
        { $match: { owner: ownerId } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$generatedAt' } },
            healthy: {
              $sum: { $cond: [{ $eq: ['$screeningStatus', 'healthy_looking'] }, 1, 0] },
            },
            suspected: {
              $sum: { $cond: [{ $eq: ['$screeningStatus', 'suspected_issue'] }, 1, 0] },
            },
            uncertain: {
              $sum: { $cond: [{ $in: ['$screeningStatus', ['uncertain', 'retake_needed']] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 14 },
      ]),
      Scan.aggregate([
        { $match: { owner: ownerId } },
        { $group: { _id: '$crop', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    return sendSuccess(res, {
      code: 'OK',
      message: 'Dashboard summary calculated from stored records.',
      data: {
        stats: {
          farmsCount,
          registeredCropsCount: activeCrops.length,
          totalScans,
          suspectedAlerts,
          healthyScans,
          uncertainScans,
          unreadNotifications,
        },
        activeCrops,
        recentScans,
        charts: {
          scanTrend: statusTrendAgg.map((d) => ({
            date: d._id,
            healthy: d.healthy,
            suspected: d.suspected,
            uncertain: d.uncertain,
          })),
          cropDistribution: cropDistributionAgg.map((c) => ({
            crop: c._id,
            count: c.count,
          })),
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}
