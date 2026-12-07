import { Farm } from '../models/Farm.js';
import { AppError } from '../utilities/AppError.js';
import { sendSuccess } from '../utilities/apiResponse.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

export async function listFarms(req, res, next) {
  try {
    const farms = await Farm.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean();
    return sendSuccess(res, {
      code: 'OK',
      message: 'Farms retrieved',
      data: { farms },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createFarm(req, res, next) {
  try {
    const farm = await Farm.create({
      ...req.validatedBody,
      owner: req.user._id,
    });
    return sendSuccess(res, {
      statusCode: 201,
      code: MESSAGE_CODES.FARM_CREATED,
      message: 'Farm created successfully.',
      data: { farm },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateFarm(req, res, next) {
  try {
    const farm = await Farm.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: req.validatedBody },
      { new: true, runValidators: true }
    );
    if (!farm) {
      throw new AppError('Farm record not found.', {
        statusCode: 404,
        code: MESSAGE_CODES.RESOURCE_NOT_FOUND,
      });
    }
    return sendSuccess(res, {
      code: MESSAGE_CODES.FARM_UPDATED,
      message: 'Farm updated successfully.',
      data: { farm },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteFarm(req, res, next) {
  try {
    const deleted = await Farm.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!deleted) {
      throw new AppError('Farm record not found.', {
        statusCode: 404,
        code: MESSAGE_CODES.RESOURCE_NOT_FOUND,
      });
    }
    return sendSuccess(res, {
      code: MESSAGE_CODES.FARM_DELETED,
      message: 'Farm deleted.',
      data: null,
    });
  } catch (err) {
    return next(err);
  }
}
