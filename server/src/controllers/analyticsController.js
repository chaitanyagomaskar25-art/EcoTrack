import Activity from '../models/Activity.js';
import Goal from '../models/Goal.js';
import { computeGoalProgress } from '../services/goalProgressService.js';
import {
  analyticsDateQuerySchema,
  analyticsTrendsQuerySchema,
} from '../validators/analyticsValidators.js';

const ALL_CATEGORIES = ['transportation', 'electricity', 'fuel', 'waste'];

function buildDateMatch(userId, startDate, endDate) {
  const match = { userId };
  if (startDate || endDate) {
    match.activityDate = {};
    if (startDate) {
      match.activityDate.$gte = startDate;
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setUTCHours(23, 59, 59, 999);
      match.activityDate.$lte = end;
    }
  }
  return match;
}

export async function getAnalyticsSummary(req, res, next) {
  try {
    const { startDate, endDate } = analyticsDateQuerySchema.parse(req.query);
    const match = buildDateMatch(req.user._id, startDate, endDate);

    const [categoryAgg, distinctDays, recentActivities, userGoals] = await Promise.all([
      Activity.aggregate([
        { $match: match },
        {
          $group: {
            _id: '$category',
            emissionsKgCO2e: { $sum: '$emissionsKgCO2e' },
            count: { $sum: 1 },
          },
        },
      ]),
      Activity.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$activityDate' },
            },
          },
        },
        { $count: 'activeDaysCount' },
      ]),
      Activity.find(match)
        .sort({ activityDate: -1, createdAt: -1 })
        .limit(5),
      Goal.find({ userId: req.user._id }),
    ]);

    const enrichedGoals = await Promise.all(
      userGoals.map((g) => computeGoalProgress(g))
    );
    const completedGoals = enrichedGoals.filter((g) => g.progress.isAchieved).length;

    const byCategory = {};
    for (const cat of ALL_CATEGORIES) {
      byCategory[cat] = { emissionsKgCO2e: null, activityCount: 0, hasData: false };
    }

    let totalEmissionsKgCO2e = 0;
    let totalActivities = 0;
    const loggedCategories = [];

    for (const row of categoryAgg) {
      const rounded = Number(row.emissionsKgCO2e.toFixed(6));
      byCategory[row._id] = {
        emissionsKgCO2e: rounded,
        activityCount: row.count,
        hasData: true,
      };
      totalEmissionsKgCO2e += rounded;
      totalActivities += row.count;
      loggedCategories.push(row._id);
    }

    const missingCategories = ALL_CATEGORIES.filter(
      (cat) => !loggedCategories.includes(cat)
    );

    return res.status(200).json({
      success: true,
      summary: {
        totalEmissionsKgCO2e:
          totalActivities > 0 ? Number(totalEmissionsKgCO2e.toFixed(6)) : null,
        totalActivities,
        activeDaysCount: distinctDays[0]?.activeDaysCount || 0,
        byCategory,
        coverage: {
          loggedCategories,
          missingCategories,
          isPartialCoverage: missingCategories.length > 0,
        },
        recentActivities: recentActivities.map((a) => a.toJSON()),
        goalsSummary: {
          configured: enrichedGoals.length > 0,
          activeCount: enrichedGoals.length - completedGoals,
          completedCount: completedGoals,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAnalyticsTrends(req, res, next) {
  try {
    const { startDate, endDate, granularity } = analyticsTrendsQuerySchema.parse(
      req.query
    );
    const match = buildDateMatch(req.user._id, startDate, endDate);
    const dateFormat = granularity === 'monthly' ? '%Y-%m' : '%Y-%m-%d';

    const rows = await Activity.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: { format: dateFormat, date: '$activityDate' },
          },
          emissionsKgCO2e: { $sum: '$emissionsKgCO2e' },
          activityCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return res.status(200).json({
      success: true,
      granularity,
      trends: rows.map((r) => ({
        period: r._id,
        emissionsKgCO2e: Number(r.emissionsKgCO2e.toFixed(6)),
        activityCount: r.activityCount,
      })),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAnalyticsCategories(req, res, next) {
  try {
    const { startDate, endDate } = analyticsDateQuerySchema.parse(req.query);
    const match = buildDateMatch(req.user._id, startDate, endDate);

    const rows = await Activity.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$category',
          emissionsKgCO2e: { $sum: '$emissionsKgCO2e' },
          activityCount: { $sum: 1 },
        },
      },
      { $sort: { emissionsKgCO2e: -1 } },
    ]);

    const total = rows.reduce((acc, r) => acc + r.emissionsKgCO2e, 0);

    return res.status(200).json({
      success: true,
      totalEmissionsKgCO2e: rows.length > 0 ? Number(total.toFixed(6)) : null,
      categories: rows.map((r) => ({
        category: r._id,
        emissionsKgCO2e: Number(r.emissionsKgCO2e.toFixed(6)),
        activityCount: r.activityCount,
        sharePercent:
          total > 0 ? Number(((r.emissionsKgCO2e / total) * 100).toFixed(1)) : 0,
      })),
    });
  } catch (error) {
    return next(error);
  }
}
