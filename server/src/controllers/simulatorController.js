import mongoose from 'mongoose';
import Activity from '../models/Activity.js';
import Scenario from '../models/Scenario.js';
import { runSimulation } from '../services/simulatorService.js';
import { AppError } from '../utils/AppError.js';
import {
  saveScenarioSchema,
  simulateCalculateSchema,
} from '../validators/simulatorValidators.js';

function toLegSnapshot(legInput, calc) {
  return {
    category: legInput.category,
    activityType: legInput.activityType,
    treatmentMethod: legInput.category === 'waste' ? legInput.treatmentMethod : null,
    quantity: legInput.quantity,
    frequency: legInput.frequency,
    inputUnit: legInput.inputUnit,
    region: calc.regionMatched,
    emissionsKgCO2e: calc.emissionsKgCO2e,
    factorSourceName: calc.factor.sourceName,
    factorSourceYear: calc.factor.sourceYear,
    factorVersion: calc.factor.version,
  };
}

export async function calculateSimulation(req, res, next) {
  try {
    const parsed = simulateCalculateSchema.parse(req.body);
    const simulation = await runSimulation(parsed);

    return res.status(200).json({
      success: true,
      simulation,
    });
  } catch (error) {
    return next(error);
  }
}

export async function saveScenario(req, res, next) {
  try {
    const parsed = saveScenarioSchema.parse(req.body);

    let verifiedSourceId = null;
    if (parsed.sourceActivityId) {
      if (!mongoose.isValidObjectId(parsed.sourceActivityId)) {
        return next(new AppError('Invalid sourceActivityId', 400));
      }
      const sourceAct = await Activity.findById(parsed.sourceActivityId);
      if (!sourceAct) {
        return next(new AppError('Source activity not found', 404));
      }
      if (sourceAct.userId.toString() !== req.user._id.toString()) {
        return next(
          new AppError('You do not have permission to reference this activity', 403)
        );
      }
      verifiedSourceId = sourceAct._id;
    }

    const simulation = await runSimulation({
      baseline: parsed.baseline,
      simulated: parsed.simulated,
    });

    const scenario = await Scenario.create({
      userId: req.user._id,
      name: parsed.name,
      sourceActivityId: verifiedSourceId,
      baseline: toLegSnapshot(parsed.baseline, simulation.baseline.calculation),
      simulated: toLegSnapshot(parsed.simulated, simulation.simulated.calculation),
      comparison: simulation.comparison,
      isIllustrative: simulation.isIllustrative,
      assumptions: simulation.assumptions,
    });

    return res.status(201).json({
      success: true,
      scenario: scenario.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function listScenarios(req, res, next) {
  try {
    const scenarios = await Scenario.find({ userId: req.user._id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      scenarios: scenarios.map((s) => s.toJSON()),
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteScenario(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Invalid scenario ID', 400));
    }

    const scenario = await Scenario.findById(id);
    if (!scenario) {
      return next(new AppError('Scenario not found', 404));
    }

    if (scenario.userId.toString() !== req.user._id.toString()) {
      return next(
        new AppError('You do not have permission to delete this scenario', 403)
      );
    }

    await scenario.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Scenario deleted',
    });
  } catch (error) {
    return next(error);
  }
}
