import mongoose from 'mongoose';
import Challenge from '../models/Challenge.js';
import UserChallenge from '../models/UserChallenge.js';
import { AppError } from '../utils/AppError.js';
import {
  createChallengeSchema,
  logChallengeProgressSchema,
} from '../validators/goalsChallengesValidators.js';

const PRESET_CHALLENGES = [
  {
    slug: 'preset-public-transport-7d',
    title: '7-Day Public Transport Commute',
    description:
      'Choose bus, train, or metro instead of a solo car commute for 7 days (self-reported).',
    category: 'public_transport',
    targetCount: 7,
    unitLabel: 'days',
    pointsReward: 70,
    badgeName: 'Transit Pioneer',
    isCustom: false,
  },
  {
    slug: 'preset-electricity-saving-7d',
    title: 'Standby Power & Peak Savers',
    description:
      'Power down idle electronics and shift heavy appliances off peak hours for 7 days (self-reported).',
    category: 'electricity_saving',
    targetCount: 7,
    unitLabel: 'days',
    pointsReward: 60,
    badgeName: 'Grid Guardian',
    isCustom: false,
  },
  {
    slug: 'preset-waste-segregation-10d',
    title: 'Zero-Mix Waste Segregation',
    description:
      'Separate wet, dry, recyclable, and food waste streams consistently for 10 days (self-reported).',
    category: 'waste_segregation',
    targetCount: 10,
    unitLabel: 'days',
    pointsReward: 80,
    badgeName: 'Circular Champion',
    isCustom: false,
  },
  {
    slug: 'preset-walking-cycling-5d',
    title: 'Active Mobility Sprint',
    description:
      'Walk or cycle for short errands instead of driving on 5 days (self-reported).',
    category: 'walking_cycling',
    targetCount: 5,
    unitLabel: 'days',
    pointsReward: 50,
    badgeName: 'Active Mover',
    isCustom: false,
  },
];

export async function ensurePresetChallenges() {
  for (const preset of PRESET_CHALLENGES) {
    await Challenge.updateOne(
      { slug: preset.slug },
      { $setOnInsert: preset },
      { upsert: true }
    );
  }
}

export async function listChallenges(req, res, next) {
  try {
    await ensurePresetChallenges();

    const [challenges, userChallenges] = await Promise.all([
      Challenge.find({
        $or: [{ isCustom: false }, { createdBy: req.user._id }],
      }).sort({ isCustom: 1, createdAt: 1 }),
      UserChallenge.find({ userId: req.user._id }).sort({ updatedAt: -1 }),
    ]);

    const ucByChallengeId = new Map(
      userChallenges.map((uc) => [uc.challengeId.toString(), uc.toJSON()])
    );

    const enriched = challenges.map((ch) => {
      const chJson = ch.toJSON();
      return {
        ...chJson,
        userProgress: ucByChallengeId.get(chJson.id) || null,
      };
    });

    const totalPoints = userChallenges.reduce(
      (sum, uc) => sum + (uc.pointsAwarded || 0),
      0
    );
    const badgesEarned = userChallenges
      .filter((uc) => uc.badgeEarned)
      .map((uc) => uc.badgeEarned);
    const completedCount = userChallenges.filter(
      (uc) => uc.status === 'completed'
    ).length;
    const activeCount = userChallenges.filter(
      (uc) => uc.status === 'active'
    ).length;

    return res.status(200).json({
      success: true,
      challenges: enriched,
      stats: {
        totalPoints,
        badgesEarned,
        activeCount,
        completedCount,
        isSelfReportedOnly: true,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function createCustomChallenge(req, res, next) {
  try {
    const parsed = createChallengeSchema.parse(req.body);
    const challenge = await Challenge.create({
      ...parsed,
      isCustom: true,
      createdBy: req.user._id,
    });

    const userChallenge = await UserChallenge.create({
      userId: req.user._id,
      challengeId: challenge._id,
      targetCount: challenge.targetCount,
      progressCount: 0,
      status: 'active',
    });

    return res.status(201).json({
      success: true,
      challenge: {
        ...challenge.toJSON(),
        userProgress: userChallenge.toJSON(),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function joinChallenge(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Invalid challenge ID', 400));
    }

    const challenge = await Challenge.findById(id);
    if (!challenge) {
      return next(new AppError('Challenge not found', 404));
    }

    if (
      challenge.isCustom &&
      challenge.createdBy?.toString() !== req.user._id.toString()
    ) {
      return next(
        new AppError('You do not have permission to join this custom challenge', 403)
      );
    }

    const existing = await UserChallenge.findOne({
      userId: req.user._id,
      challengeId: challenge._id,
    });

    if (existing) {
      return next(new AppError('You have already joined this challenge', 409));
    }

    const userChallenge = await UserChallenge.create({
      userId: req.user._id,
      challengeId: challenge._id,
      targetCount: challenge.targetCount,
      progressCount: 0,
      status: 'active',
    });

    return res.status(201).json({
      success: true,
      userChallenge: userChallenge.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function logChallengeProgress(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Invalid challenge ID', 400));
    }

    const parsed = logChallengeProgressSchema.parse(req.body);

    const challenge = await Challenge.findById(id);
    if (!challenge) {
      return next(new AppError('Challenge not found', 404));
    }

    const userChallenge = await UserChallenge.findOne({
      userId: req.user._id,
      challengeId: challenge._id,
    });

    if (!userChallenge) {
      return next(new AppError('Join this challenge before logging progress', 404));
    }

    if (userChallenge.status === 'completed') {
      return res.status(200).json({
        success: true,
        alreadyCompleted: true,
        pointsNewlyAwarded: 0,
        userChallenge: userChallenge.toJSON(),
      });
    }

    const nextProgress = Math.min(
      userChallenge.targetCount,
      userChallenge.progressCount + parsed.increment
    );
    userChallenge.progressCount = nextProgress;
    userChallenge.checkIns.push({
      note: parsed.note || '',
      loggedAt: new Date(),
    });

    let pointsNewlyAwarded = 0;
    if (
      nextProgress >= userChallenge.targetCount &&
      userChallenge.pointsAwarded === 0
    ) {
      userChallenge.status = 'completed';
      userChallenge.pointsAwarded = challenge.pointsReward;
      userChallenge.badgeEarned = challenge.badgeName;
      userChallenge.completedAt = new Date();
      pointsNewlyAwarded = challenge.pointsReward;
    }

    await userChallenge.save();

    return res.status(200).json({
      success: true,
      alreadyCompleted: false,
      pointsNewlyAwarded,
      userChallenge: userChallenge.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}
