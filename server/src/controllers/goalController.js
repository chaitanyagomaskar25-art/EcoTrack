import mongoose from 'mongoose';
import Goal from '../models/Goal.js';
import { AppError } from '../utils/AppError.js';
import { computeGoalProgress } from '../services/goalProgressService.js';
import {
  createGoalSchema,
  updateGoalSchema,
} from '../validators/goalsChallengesValidators.js';

async function findOwnedGoal(id, userId) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid goal ID', 400);
  }
  const goal = await Goal.findById(id);
  if (!goal) {
    throw new AppError('Goal not found', 404);
  }
  if (goal.userId.toString() !== userId.toString()) {
    throw new AppError('You do not have permission to access this goal', 403);
  }
  return goal;
}

export async function listGoals(req, res, next) {
  try {
    const goals = await Goal.find({ userId: req.user._id }).sort({ createdAt: -1 });
    const enriched = await Promise.all(goals.map((g) => computeGoalProgress(g)));

    const completedCount = enriched.filter((g) => g.progress.isAchieved).length;
    const activeCount = enriched.length - completedCount;

    return res.status(200).json({
      success: true,
      goals: enriched,
      summary: {
        totalCount: enriched.length,
        activeCount,
        completedCount,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function createGoal(req, res, next) {
  try {
    const parsed = createGoalSchema.parse(req.body);
    const goal = await Goal.create({
      userId: req.user._id,
      ...parsed,
    });

    const enriched = await computeGoalProgress(goal);
    return res.status(201).json({
      success: true,
      goal: enriched,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateGoal(req, res, next) {
  try {
    const goal = await findOwnedGoal(req.params.id, req.user._id);
    const parsed = updateGoalSchema.parse(req.body);

    const merged = createGoalSchema.parse({
      title: parsed.title ?? goal.title,
      category: parsed.category ?? goal.category,
      baselineStartDate: parsed.baselineStartDate ?? goal.baselineStartDate,
      baselineEndDate: parsed.baselineEndDate ?? goal.baselineEndDate,
      targetStartDate: parsed.targetStartDate ?? goal.targetStartDate,
      targetEndDate: parsed.targetEndDate ?? goal.targetEndDate,
      targetType: parsed.targetType ?? goal.targetType,
      targetValue: parsed.targetValue ?? goal.targetValue,
    });

    Object.assign(goal, merged);
    await goal.save();

    const enriched = await computeGoalProgress(goal);
    return res.status(200).json({
      success: true,
      goal: enriched,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteGoal(req, res, next) {
  try {
    const goal = await findOwnedGoal(req.params.id, req.user._id);
    await goal.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Goal deleted',
    });
  } catch (error) {
    return next(error);
  }
}
