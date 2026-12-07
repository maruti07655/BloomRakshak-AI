import { DiseaseReport } from '../models/DiseaseReport.js';
import { UserPreferences } from '../models/UserPreferences.js';
import { isDatabaseConnected } from '../config/db.js';
import { sanitizePublicLocation } from '../utilities/privacy.js';
import { sanitizeUntrustedText } from '../utilities/promptSafety.js';
import { AppError } from '../utilities/AppError.js';
import { sendSuccess } from '../utilities/apiResponse.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

export async function listRegionalReports(req, res, next) {
  try {
    if (!isDatabaseConnected()) {
      return sendSuccess(res, {
        code: 'OK',
        message: 'Regional disease monitoring requires database connection for live reports.',
        data: {
          reports: [],
          total: 0,
          summaryByCrop: [],
          databaseConnected: false,
        },
      });
    }

    const filter = { status: 'active' };
    if (req.query.crop && req.query.crop !== 'all') {
      filter.crop = req.query.crop;
    }
    if (req.query.reportType && req.query.reportType !== 'all') {
      filter.reportType = req.query.reportType;
    }
    if (req.query.causalCategory && req.query.causalCategory !== 'all') {
      filter.causalCategory = req.query.causalCategory;
    }
    if (req.query.riskCategory && req.query.riskCategory !== 'all') {
      filter.riskCategory = req.query.riskCategory;
    }
    if (req.query.days) {
      const daysNum = Math.min(365, Math.max(1, Number(req.query.days)));
      filter.reportedAt = { $gte: new Date(Date.now() - daysNum * 24 * 60 * 60 * 1000) };
    }

    const reports = await DiseaseReport.find(filter)
      .select('-owner')
      .sort({ reportedAt: -1 })
      .limit(200)
      .lean();

    const summaryByCrop = await DiseaseReport.aggregate([
      { $match: filter },
      { $group: { _id: '$crop', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    return sendSuccess(res, {
      code: 'OK',
      message: 'Regional reports retrieved.',
      data: {
        reports: reports.map((r) => ({ ...r, id: r._id.toString(), isDemo: false })),
        total: reports.length,
        summaryByCrop: summaryByCrop.map((s) => ({ crop: s._id, count: s.count })),
        databaseConnected: true,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createRegionalObservation(req, res, next) {
  try {
    const {
      crop,
      causalCategory = 'uncertain',
      suspectedCondition,
      riskCategory = 'moderate',
      lat,
      lng,
      locationName,
    } = req.body || {};

    if (!crop || !suspectedCondition || typeof lat !== 'number' || typeof lng !== 'number') {
      throw new AppError('Crop, observation summary, and valid coordinates are required.', {
        statusCode: 400,
        code: MESSAGE_CODES.VALIDATION_ERROR,
      });
    }

    const prefs = await UserPreferences.findOne({ user: req.user._id }).lean();
    const publicLocation = sanitizePublicLocation({
      lat,
      lng,
      locationName: sanitizeUntrustedText(locationName || req.user.villageOrDistrict, 120),
      exactConsent: Boolean(prefs?.privacy?.publishExactCoordinatesConsent),
    });

    const report = await DiseaseReport.create({
      owner: req.user._id,
      crop,
      reportType: 'farmer_reported',
      causalCategory,
      suspectedCondition: sanitizeUntrustedText(suspectedCondition, 180),
      riskCategory,
      publicLocation,
    });

    return sendSuccess(res, {
      statusCode: 201,
      code: 'REGIONAL_REPORT_CREATED',
      message: 'Observation shared with privacy-aggregated coordinates.',
      data: {
        report: {
          id: report._id.toString(),
          crop: report.crop,
          reportType: report.reportType,
          causalCategory: report.causalCategory,
          suspectedCondition: report.suspectedCondition,
          riskCategory: report.riskCategory,
          publicLocation: report.publicLocation,
          reportedAt: report.reportedAt,
          isDemo: false,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}
