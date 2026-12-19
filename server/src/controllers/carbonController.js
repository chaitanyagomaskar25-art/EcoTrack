import { calculateEmission } from '../services/calculationService.js';
import { listFactors } from '../services/factorLookupService.js';
import {
  calculateCarbonSchema,
  listFactorsQuerySchema,
} from '../validators/carbonValidators.js';

export async function getFactors(req, res, next) {
  try {
    const query = listFactorsQuerySchema.parse(req.query);
    const factors = await listFactors(query);

    return res.status(200).json({
      success: true,
      count: factors.length,
      isIllustrativeDataset: factors.some((f) => f.isDemo),
      factors: factors.map((f) => ({
        id: f._id.toString(),
        category: f.category,
        activityType: f.activityType,
        treatmentMethod: f.treatmentMethod,
        value: f.value,
        inputUnit: f.inputUnit,
        outputUnit: f.outputUnit,
        region: f.region,
        sourceName: f.sourceName,
        sourceURL: f.sourceURL,
        sourceYear: f.sourceYear,
        version: f.version,
        isDemo: f.isDemo,
        validity: f.validity,
      })),
    });
  } catch (error) {
    return next(error);
  }
}

export async function calculateCarbon(req, res, next) {
  try {
    const payload = calculateCarbonSchema.parse(req.body);
    const result = await calculateEmission(payload);

    return res.status(200).json({
      success: true,
      result,
    });
  } catch (error) {
    return next(error);
  }
}
