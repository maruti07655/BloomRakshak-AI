import { ExpertReview } from '../models/ExpertReview.js';
import { Scan } from '../models/Scan.js';
import { DiseaseReport } from '../models/DiseaseReport.js';
import { createUserNotification } from '../services/notificationService.js';
import { AppError } from '../utilities/AppError.js';
import { sendSuccess } from '../utilities/apiResponse.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

export async function submitForExpertReview(req, res, next) {
  try {
    const { scanId, farmerNote } = req.validatedBody;
    const scan = await Scan.findOne({ scanId, owner: req.user._id });
    if (!scan) {
      throw new AppError('Scan report not found.', {
        statusCode: 404,
        code: MESSAGE_CODES.SCAN_NOT_FOUND,
      });
    }

    let review = await ExpertReview.findOne({ scan: scan._id });
    if (review) {
      if (['pending', 'under_review'].includes(review.status)) {
        return sendSuccess(res, {
          code: MESSAGE_CODES.REVIEW_SUBMITTED,
          message: 'Expert review request is already pending.',
          data: { review },
        });
      }
      review.status = 'pending';
      review.farmerNote = farmerNote || review.farmerNote;
      review.auditTrail.push({
        action: 'resubmitted',
        actorRole: req.user.role,
        note: farmerNote || '',
      });
      await review.save();
    } else {
      review = await ExpertReview.create({
        scan: scan._id,
        farmer: req.user._id,
        status: 'pending',
        farmerNote,
        auditTrail: [{ action: 'submitted', actorRole: req.user.role, note: farmerNote || '' }],
      });
    }

    scan.expertVerificationStatus = 'pending';
    await scan.save();

    return sendSuccess(res, {
      statusCode: 201,
      code: MESSAGE_CODES.REVIEW_SUBMITTED,
      message: 'Scan submitted for qualified agricultural expert verification.',
      data: { review },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listMyReviews(req, res, next) {
  try {
    const reviews = await ExpertReview.find({ farmer: req.user._id })
      .populate('scan', 'scanId crop suspectedCondition screeningStatus image generatedAt')
      .populate('reviewer', 'fullName role')
      .sort({ updatedAt: -1 })
      .lean();
    return sendSuccess(res, {
      code: 'OK',
      message: 'Farmer expert review requests retrieved.',
      data: { reviews },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listReviewerQueue(req, res, next) {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }
    const reviews = await ExpertReview.find(filter)
      .populate('scan')
      .populate('farmer', 'fullName villageOrDistrict')
      .populate('reviewer', 'fullName role')
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();

    return sendSuccess(res, {
      code: 'OK',
      message: 'Expert review queue retrieved.',
      data: { reviews },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateReviewDecision(req, res, next) {
  try {
    const { status, reviewerObservations, revisedCondition, additionalInfoRequest } = req.validatedBody;
    const review = await ExpertReview.findById(req.params.id);
    if (!review) {
      throw new AppError('Expert review record not found.', {
        statusCode: 404,
        code: MESSAGE_CODES.RESOURCE_NOT_FOUND,
      });
    }

    review.reviewer = req.user._id;
    review.status = status;
    review.reviewerObservations = reviewerObservations;
    review.revisedCondition = revisedCondition;
    review.additionalInfoRequest = additionalInfoRequest;
    review.reviewedAt = new Date();
    review.auditTrail.push({
      action: status,
      actorRole: req.user.role,
      note: reviewerObservations,
    });
    await review.save();

    const scan = await Scan.findByIdAndUpdate(
      review.scan,
      { $set: { expertVerificationStatus: status } },
      { new: true }
    );

    if (status === 'confirmed' && scan) {
      await DiseaseReport.updateMany(
        { scan: scan._id },
        { $set: { reportType: 'expert_verified', suspectedCondition: revisedCondition || scan.suspectedCondition } }
      );
    }

    await createUserNotification({
      userId: review.farmer,
      type: 'expert_review',
      messageCode: 'NOTIF_EXPERT_REVIEW_UPDATED',
      params: { scanId: scan?.scanId || '', status },
      severity: status === 'confirmed' ? 'alert' : 'info',
      relatedScanId: review.scan,
    });

    return sendSuccess(res, {
      code: MESSAGE_CODES.REVIEW_UPDATED,
      message: 'Expert review decision recorded.',
      data: { review },
    });
  } catch (err) {
    return next(err);
  }
}
