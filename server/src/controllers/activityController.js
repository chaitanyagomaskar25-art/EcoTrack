import mongoose from 'mongoose';
import Activity from '../models/Activity.js';
import { AppError } from '../utils/AppError.js';
import { calculateEmission } from '../services/calculationService.js';
import {
  createActivitySchema,
  listActivitiesQuerySchema,
  updateActivitySchema,
} from '../validators/activityValidators.js';

function buildFactorSnapshot(calcResult) {
  return {
    factorId: calcResult.factor.id,
    value: calcResult.factor.value,
    inputUnit: calcResult.factor.inputUnit,
    outputUnit: calcResult.factor.outputUnit,
    region: calcResult.factor.region,
    sourceName: calcResult.factor.sourceName,
    sourceURL: calcResult.factor.sourceURL,
    sourceYear: calcResult.factor.sourceYear,
    version: calcResult.factor.version,
    isDemo: calcResult.factor.isDemo,
    methodologyNote: calcResult.methodologyNote,
    boundariesIncluded: calcResult.boundaries.included,
    boundariesExcluded: calcResult.boundaries.excluded,
  };
}

async function findOwnedActivity(id, userId) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid activity ID', 400);
  }
  const activity = await Activity.findById(id);
  if (!activity) {
    throw new AppError('Activity not found', 404);
  }
  if (activity.userId.toString() !== userId.toString()) {
    throw new AppError('You do not have permission to access this activity', 403);
  }
  return activity;
}

export async function createActivity(req, res, next) {
  try {
    const parsed = createActivitySchema.parse(req.body);
    const calcResult = await calculateEmission({
      category: parsed.category,
      activityType: parsed.activityType,
      treatmentMethod: parsed.category === 'waste' ? parsed.treatmentMethod : null,
      quantity: parsed.quantity,
      inputUnit: parsed.inputUnit,
      region: parsed.region,
    });

    const activity = await Activity.create({
      userId: req.user._id,
      category: parsed.category,
      activityType: parsed.activityType,
      wasteStream: parsed.category === 'waste' ? parsed.wasteStream : null,
      treatmentMethod: parsed.category === 'waste' ? parsed.treatmentMethod : null,
      quantity: parsed.quantity,
      inputUnit: parsed.inputUnit,
      region: calcResult.regionMatched,
      activityDate: parsed.activityDate || new Date(),
      notes: parsed.notes || '',
      emissionsKgCO2e: calcResult.emissionsKgCO2e,
      isIllustrative: calcResult.isIllustrative,
      factorSnapshot: buildFactorSnapshot(calcResult),
    });

    return res.status(201).json({
      success: true,
      activity: activity.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function listActivities(req, res, next) {
  try {
    const query = listActivitiesQuerySchema.parse(req.query);
    const filter = { userId: req.user._id };

    if (query.category) {
      filter.category = query.category;
    }

    if (query.startDate || query.endDate) {
      filter.activityDate = {};
      if (query.startDate) {
        filter.activityDate.$gte = query.startDate;
      }
      if (query.endDate) {
        const end = new Date(query.endDate);
        end.setUTCHours(23, 59, 59, 999);
        filter.activityDate.$lte = end;
      }
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total, aggResult] = await Promise.all([
      Activity.find(filter)
        .sort({ activityDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(query.limit),
      Activity.countDocuments(filter),
      Activity.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalEmissionsKgCO2e: { $sum: '$emissionsKgCO2e' },
            recycledKg: {
              $sum: {
                $cond: [{ $eq: ['$treatmentMethod', 'recycling'] }, '$quantity', 0],
              },
            },
            compostedKg: {
              $sum: {
                $cond: [{ $eq: ['$treatmentMethod', 'composting'] }, '$quantity', 0],
              },
            },
            landfillKg: {
              $sum: {
                $cond: [{ $eq: ['$treatmentMethod', 'landfill'] }, '$quantity', 0],
              },
            },
            incinerationKg: {
              $sum: {
                $cond: [{ $eq: ['$treatmentMethod', 'incineration'] }, '$quantity', 0],
              },
            },
          },
        },
      ]),
    ]);

    const stats = aggResult[0] || {
      totalEmissionsKgCO2e: 0,
      recycledKg: 0,
      compostedKg: 0,
      landfillKg: 0,
      incinerationKg: 0,
    };

    return res.status(200).json({
      success: true,
      activities: items.map((doc) => doc.toJSON()),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
      summary: {
        totalEmissionsKgCO2e: Number(stats.totalEmissionsKgCO2e.toFixed(6)),
        wasteKgByTreatment: {
          recycling: Number(stats.recycledKg.toFixed(3)),
          composting: Number(stats.compostedKg.toFixed(3)),
          landfill: Number(stats.landfillKg.toFixed(3)),
          incineration: Number(stats.incinerationKg.toFixed(3)),
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getActivity(req, res, next) {
  try {
    const activity = await findOwnedActivity(req.params.id, req.user._id);
    return res.status(200).json({
      success: true,
      activity: activity.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateActivity(req, res, next) {
  try {
    const activity = await findOwnedActivity(req.params.id, req.user._id);
    const parsed = updateActivitySchema.parse(req.body);

    const nextCategory = parsed.category ?? activity.category;
    const mergedInput = {
      category: nextCategory,
      activityType: parsed.activityType ?? activity.activityType,
      wasteStream:
        nextCategory === 'waste'
          ? parsed.wasteStream ?? activity.wasteStream
          : null,
      treatmentMethod:
        nextCategory === 'waste'
          ? parsed.treatmentMethod ?? activity.treatmentMethod
          : null,
      quantity: parsed.quantity ?? activity.quantity,
      inputUnit: parsed.inputUnit ?? activity.inputUnit,
      region: parsed.region ?? activity.region,
      activityDate: parsed.activityDate ?? activity.activityDate,
      notes: parsed.notes ?? activity.notes,
    };

    const validatedMerged = createActivitySchema.parse(mergedInput);

    const factorInputsChanged =
      validatedMerged.category !== activity.category ||
      validatedMerged.activityType !== activity.activityType ||
      validatedMerged.treatmentMethod !== activity.treatmentMethod ||
      validatedMerged.inputUnit !== activity.inputUnit ||
      validatedMerged.region !== activity.region;

    const calcResult = await calculateEmission({
      category: validatedMerged.category,
      activityType: validatedMerged.activityType,
      treatmentMethod:
        validatedMerged.category === 'waste'
          ? validatedMerged.treatmentMethod
          : null,
      quantity: validatedMerged.quantity,
      inputUnit: validatedMerged.inputUnit,
      region: validatedMerged.region,
      version: factorInputsChanged ? undefined : activity.factorSnapshot?.version,
    });

    activity.category = validatedMerged.category;
    activity.activityType = validatedMerged.activityType;
    activity.wasteStream =
      validatedMerged.category === 'waste' ? validatedMerged.wasteStream : null;
    activity.treatmentMethod =
      validatedMerged.category === 'waste'
        ? validatedMerged.treatmentMethod
        : null;
    activity.quantity = validatedMerged.quantity;
    activity.inputUnit = validatedMerged.inputUnit;
    activity.region = calcResult.regionMatched;
    activity.activityDate = validatedMerged.activityDate || activity.activityDate;
    activity.notes = validatedMerged.notes ?? '';
    activity.emissionsKgCO2e = calcResult.emissionsKgCO2e;
    activity.isIllustrative = calcResult.isIllustrative;
    activity.factorSnapshot = buildFactorSnapshot(calcResult);

    await activity.save();

    return res.status(200).json({
      success: true,
      activity: activity.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteActivity(req, res, next) {
  try {
    const activity = await findOwnedActivity(req.params.id, req.user._id);
    await activity.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Activity deleted',
    });
  } catch (error) {
    return next(error);
  }
}
