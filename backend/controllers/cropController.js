import { Crop } from '../models/Crop.js';
import { Scan } from '../models/Scan.js';
import { getCropConfig } from '../config/crops.js';
import { AppError } from '../utilities/AppError.js';
import { sendSuccess } from '../utilities/apiResponse.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

export async function listCrops(req, res, next) {
  try {
    const statusFilter = req.query.status === 'archived' ? 'archived' : 'active';
    const crops = await Crop.find({ owner: req.user._id, status: statusFilter })
      .populate('farm', 'name villageOrDistrict coordinates')
      .sort({ updatedAt: -1 })
      .lean();

    const cropIds = crops.map((c) => c._id);
    const scanCounts = await Scan.aggregate([
      { $match: { owner: req.user._id, cropRef: { $in: cropIds } } },
      { $group: { _id: '$cropRef', count: { $sum: 1 }, lastScanAt: { $max: '$generatedAt' } } },
    ]);
    const countMap = new Map(scanCounts.map((s) => [s._id.toString(), s]));

    const enriched = crops.map((c) => {
      const stat = countMap.get(c._id.toString());
      return {
        ...c,
        scanCount: stat?.count || 0,
        lastScanAt: stat?.lastScanAt || null,
      };
    });

    return sendSuccess(res, {
      code: 'OK',
      message: 'Crops retrieved',
      data: { crops: enriched },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createCrop(req, res, next) {
  try {
    const { farm, cropType, variety, plantingDate, floweringStage, cultivationAreaAcres, initialObservation } =
      req.validatedBody;
    const config = getCropConfig(cropType);

    const observations = initialObservation
      ? [{ note: initialObservation, observedAt: new Date() }]
      : [];

    const crop = await Crop.create({
      owner: req.user._id,
      farm: farm || null,
      cropType,
      coverageTier: config.coverageTier,
      variety,
      plantingDate: plantingDate ? new Date(plantingDate) : null,
      floweringStage,
      cultivationAreaAcres,
      observations,
    });

    return sendSuccess(res, {
      statusCode: 201,
      code: MESSAGE_CODES.CROP_CREATED,
      message: 'Crop registered successfully.',
      data: { crop },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateCrop(req, res, next) {
  try {
    const body = { ...req.validatedBody };
    if (body.cropType) {
      body.coverageTier = getCropConfig(body.cropType).coverageTier;
    }
    if (body.plantingDate !== undefined) {
      body.plantingDate = body.plantingDate ? new Date(body.plantingDate) : null;
    }

    const crop = await Crop.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: body },
      { new: true, runValidators: true }
    );
    if (!crop) {
      throw new AppError('Crop record not found.', {
        statusCode: 404,
        code: MESSAGE_CODES.RESOURCE_NOT_FOUND,
      });
    }

    return sendSuccess(res, {
      code: MESSAGE_CODES.CROP_UPDATED,
      message: 'Crop updated successfully.',
      data: { crop },
    });
  } catch (err) {
    return next(err);
  }
}

export async function addCropObservation(req, res, next) {
  try {
    const crop = await Crop.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      {
        $push: {
          observations: {
            $each: [{ note: req.validatedBody.note, observedAt: new Date() }],
            $position: 0,
          },
        },
      },
      { new: true }
    );
    if (!crop) {
      throw new AppError('Crop record not found.', {
        statusCode: 404,
        code: MESSAGE_CODES.RESOURCE_NOT_FOUND,
      });
    }

    return sendSuccess(res, {
      code: MESSAGE_CODES.CROP_UPDATED,
      message: 'Observation recorded.',
      data: { crop },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteOrArchiveCrop(req, res, next) {
  try {
    const permanent = req.query.permanent === 'true';
    if (permanent) {
      const deleted = await Crop.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
      if (!deleted) {
        throw new AppError('Crop record not found.', {
          statusCode: 404,
          code: MESSAGE_CODES.RESOURCE_NOT_FOUND,
        });
      }
      return sendSuccess(res, {
        code: MESSAGE_CODES.CROP_ARCHIVED,
        message: 'Crop removed.',
        data: null,
      });
    }

    const archived = await Crop.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: { status: 'archived' } },
      { new: true }
    );
    if (!archived) {
      throw new AppError('Crop record not found.', {
        statusCode: 404,
        code: MESSAGE_CODES.RESOURCE_NOT_FOUND,
      });
    }
    return sendSuccess(res, {
      code: MESSAGE_CODES.CROP_ARCHIVED,
      message: 'Crop archived.',
      data: { crop: archived },
    });
  } catch (err) {
    return next(err);
  }
}
