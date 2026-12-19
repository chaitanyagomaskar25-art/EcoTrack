import Activity from '../models/Activity.js';

async function sumEmissionsInRange(userId, category, startDate, endDate) {
  const end = new Date(endDate);
  end.setUTCHours(23, 59, 59, 999);

  const match = {
    userId,
    activityDate: {
      $gte: new Date(startDate),
      $lte: end,
    },
  };

  if (category && category !== 'all') {
    match.category = category;
  }

  const rows = await Activity.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalKg: { $sum: '$emissionsKgCO2e' },
        count: { $sum: 1 },
      },
    },
  ]);

  return {
    emissionsKgCO2e: Number((rows[0]?.totalKg || 0).toFixed(4)),
    activityCount: rows[0]?.count || 0,
  };
}

/**
 * Compute deterministic goal progress from real persisted Activity records.
 */
export async function computeGoalProgress(goal) {
  const [baseline, target] = await Promise.all([
    sumEmissionsInRange(
      goal.userId,
      goal.category,
      goal.baselineStartDate,
      goal.baselineEndDate
    ),
    sumEmissionsInRange(
      goal.userId,
      goal.category,
      goal.targetStartDate,
      goal.targetEndDate
    ),
  ]);

  const hasSufficientData =
    baseline.activityCount > 0 && target.activityCount > 0;

  const targetReductionKg =
    goal.targetType === 'percentage'
      ? Number(((baseline.emissionsKgCO2e * goal.targetValue) / 100).toFixed(4))
      : goal.targetValue;

  const targetLimitKgCO2e = Number(
    Math.max(0, baseline.emissionsKgCO2e - targetReductionKg).toFixed(4)
  );

  const reductionAchievedKgCO2e = hasSufficientData
    ? Number((baseline.emissionsKgCO2e - target.emissionsKgCO2e).toFixed(4))
    : null;

  let progressPercent = 0;
  let isAchieved = false;

  if (hasSufficientData && targetReductionKg > 0) {
    const rawPct = (reductionAchievedKgCO2e / targetReductionKg) * 100;
    progressPercent = Number(Math.max(0, Math.min(100, rawPct)).toFixed(1));
    isAchieved = reductionAchievedKgCO2e >= targetReductionKg;
  }

  return {
    ...goal.toJSON(),
    progress: {
      hasSufficientData,
      baselineKgCO2e: baseline.emissionsKgCO2e,
      baselineActivityCount: baseline.activityCount,
      targetPeriodKgCO2e: target.emissionsKgCO2e,
      targetActivityCount: target.activityCount,
      targetLimitKgCO2e,
      reductionAchievedKgCO2e,
      progressPercent,
      isAchieved,
    },
  };
}
