import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Activity from '../models/Activity.js';
import Goal from '../models/Goal.js';
import Scenario from '../models/Scenario.js';
import Challenge from '../models/Challenge.js';
import UserChallenge from '../models/UserChallenge.js';
import CoachChat from '../models/CoachChat.js';
import { seedDemoEmissionFactors } from './seedFactors.js';
import { calculateEmission } from '../services/calculationService.js';
import { runSimulation } from '../services/simulatorService.js';
import { ensurePresetChallenges } from '../controllers/challengeController.js';

const DEMO_PASSWORD = 'DemoEcoTrack123!';

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

const DEMO_SEED_PROFILES = [
  {
    account: {
      name: 'Alex Rivera',
      email: 'individual@ecotrack.app',
      accountType: 'individual',
      location: { country: 'United States', region: 'California', city: 'San Francisco' },
    },
    activities: [
      // Baseline period (31-60 days ago)
      { category: 'transportation', activityType: 'car', quantity: 48, inputUnit: 'km', region: 'GLOBAL', daysAgo: 54, notes: 'Solo commute to office' },
      { category: 'electricity', activityType: 'grid_electricity', quantity: 145, inputUnit: 'kWh', region: 'US', daysAgo: 49, notes: 'Studio apartment electricity bill' },
      { category: 'fuel', activityType: 'lpg', quantity: 5, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 44, notes: 'Home cooking gas' },
      { category: 'transportation', activityType: 'car', quantity: 36, inputUnit: 'km', region: 'GLOBAL', daysAgo: 38, notes: 'Weekend errand trips' },
      { category: 'waste', activityType: 'municipal_waste', wasteStream: 'dry', treatmentMethod: 'landfill', quantity: 7, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 34, notes: 'Weekly household landfill bag' },
      // Current target period (0-30 days ago — lower footprint)
      { category: 'transportation', activityType: 'train', quantity: 42, inputUnit: 'km', region: 'GLOBAL', daysAgo: 24, notes: 'Switched commute to BART rail' },
      { category: 'electricity', activityType: 'grid_electricity', quantity: 118, inputUnit: 'kWh', region: 'US', daysAgo: 18, notes: 'Reduced AC usage & LED bulbs' },
      { category: 'fuel', activityType: 'lpg', quantity: 3.5, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 14, notes: 'Batch cooking for the week' },
      { category: 'transportation', activityType: 'bus', quantity: 22, inputUnit: 'km', region: 'GLOBAL', daysAgo: 9, notes: 'Transit across town' },
      { category: 'waste', activityType: 'food_waste', wasteStream: 'food', treatmentMethod: 'composting', quantity: 4.5, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 5, notes: 'Community compost drop-off' },
      { category: 'waste', activityType: 'plastic_waste', wasteStream: 'recyclable', treatmentMethod: 'recycling', quantity: 3, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 2, notes: 'Sorted clean plastics' },
    ],
    goals: [
      { title: 'Cut personal footprint by 15%', category: 'all', targetType: 'percentage', targetValue: 15 },
      { title: 'Trim commute emissions by 20%', category: 'transportation', targetType: 'percentage', targetValue: 20 },
    ],
    scenarios: [
      {
        name: 'Shift 10 car commutes/month to train',
        baseline: { category: 'transportation', activityType: 'car', quantity: 18, frequency: 10, inputUnit: 'km', region: 'GLOBAL' },
        simulated: { category: 'transportation', activityType: 'train', quantity: 18, frequency: 10, inputUnit: 'km', region: 'GLOBAL' },
      },
      {
        name: 'Switch apartment to renewable tariff',
        baseline: { category: 'electricity', activityType: 'grid_electricity', quantity: 130, frequency: 1, inputUnit: 'kWh', region: 'US' },
        simulated: { category: 'electricity', activityType: 'renewable_tariff', quantity: 130, frequency: 1, inputUnit: 'kWh', region: 'GLOBAL' },
      },
    ],
    chat: {
      title: 'Personal Commute & Energy Plan',
      messages: [
        { role: 'user', content: 'How can I reduce my commute emissions first?' },
        {
          role: 'assistant',
          source: 'rule_based_fallback',
          content:
            'Your biggest transportation wins come from replacing short solo car trips with rail or bus. Based on your recorded logs, swapping car commutes for train travel significantly cuts emissions per passenger-km. Try setting a weekly goal of 3 transit commute days.',
        },
        { role: 'user', content: 'Any quick electricity tips for an apartment?' },
        {
          role: 'assistant',
          source: 'rule_based_fallback',
          content:
            'Start by shifting laundry and dishwashing to off-peak hours, lowering thermostat targets by 1–2°C, and unplugging standby electronics. If your utility offers a certified renewable tariff, that is one of the fastest ways to lower Scope 2 electricity emissions.',
        },
      ],
    },
  },
  {
    account: {
      name: 'Maya Patel',
      email: 'household@ecotrack.app',
      accountType: 'household',
      location: { country: 'United States', region: 'California', city: 'San Francisco' },
    },
    activities: [
      // Baseline period (31-60 days ago)
      { category: 'electricity', activityType: 'grid_electricity', quantity: 310, inputUnit: 'kWh', region: 'US', daysAgo: 55, notes: 'Family home electricity bill' },
      { category: 'transportation', activityType: 'car', quantity: 74, inputUnit: 'km', region: 'GLOBAL', daysAgo: 48, notes: 'School runs & family errands' },
      { category: 'fuel', activityType: 'lpg', quantity: 12, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 42, notes: 'Kitchen LPG cylinder' },
      { category: 'waste', activityType: 'municipal_waste', wasteStream: 'dry', treatmentMethod: 'landfill', quantity: 14, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 37, notes: 'Mixed household waste' },
      { category: 'fuel', activityType: 'natural_gas', quantity: 9, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 33, notes: 'Water heating usage' },
      // Current target period (0-30 days ago)
      { category: 'electricity', activityType: 'grid_electricity', quantity: 245, inputUnit: 'kWh', region: 'US', daysAgo: 25, notes: 'Smart thermostat schedule active' },
      { category: 'electricity', activityType: 'solar_electricity', quantity: 65, inputUnit: 'kWh', region: 'GLOBAL', daysAgo: 21, notes: 'Rooftop solar generation offset' },
      { category: 'transportation', activityType: 'bus', quantity: 40, inputUnit: 'km', region: 'GLOBAL', daysAgo: 16, notes: 'Shared transit trips' },
      { category: 'transportation', activityType: 'car', quantity: 38, inputUnit: 'km', region: 'GLOBAL', daysAgo: 11, notes: 'Combined weekly grocery trip' },
      { category: 'fuel', activityType: 'lpg', quantity: 8.5, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 8, notes: 'Pressure cooker & induction meals' },
      { category: 'waste', activityType: 'paper_waste', wasteStream: 'recyclable', treatmentMethod: 'recycling', quantity: 9, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 4, notes: 'Cardboard & paper recycling' },
      { category: 'waste', activityType: 'food_waste', wasteStream: 'food', treatmentMethod: 'composting', quantity: 7, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 1, notes: 'Backyard compost bin' },
    ],
    goals: [
      { title: 'Reduce household footprint by 15%', category: 'all', targetType: 'percentage', targetValue: 15 },
      { title: 'Lower grid electricity by 12%', category: 'electricity', targetType: 'percentage', targetValue: 12 },
    ],
    scenarios: [
      {
        name: 'Shift 12 car trips/month to rail',
        baseline: { category: 'transportation', activityType: 'car', quantity: 20, frequency: 12, inputUnit: 'km', region: 'GLOBAL' },
        simulated: { category: 'transportation', activityType: 'train', quantity: 20, frequency: 12, inputUnit: 'km', region: 'GLOBAL' },
      },
      {
        name: 'Move 12 kg/month food waste to compost',
        baseline: { category: 'waste', activityType: 'food_waste', treatmentMethod: 'landfill', quantity: 12, frequency: 1, inputUnit: 'kg', region: 'GLOBAL' },
        simulated: { category: 'waste', activityType: 'food_waste', treatmentMethod: 'composting', quantity: 12, frequency: 1, inputUnit: 'kg', region: 'GLOBAL' },
      },
    ],
    chat: {
      title: 'Family Footprint Check-in',
      messages: [
        { role: 'user', content: 'Explain my recorded emissions breakdown' },
        {
          role: 'assistant',
          source: 'rule_based_fallback',
          content:
            'Your household logs span electricity, transportation, fuel, and waste. Grid electricity is currently the largest share, followed by LPG/natural gas and car travel. Composting food waste and recycling cardboard are already keeping your waste footprint low.',
        },
      ],
    },
  },
  {
    account: {
      name: 'GreenLeaf Studio',
      email: 'business@ecotrack.app',
      accountType: 'business',
      location: { country: 'United States', region: 'California', city: 'San Francisco' },
    },
    activities: [
      // Baseline period (31-60 days ago)
      { category: 'electricity', activityType: 'grid_electricity', quantity: 820, inputUnit: 'kWh', region: 'US', daysAgo: 56, notes: 'Studio workspace monthly grid draw' },
      { category: 'electricity', activityType: 'diesel_generator', quantity: 95, inputUnit: 'kWh', region: 'GLOBAL', daysAgo: 50, notes: 'Backup generator test & outage' },
      { category: 'fuel', activityType: 'diesel', quantity: 42, inputUnit: 'litre', region: 'GLOBAL', daysAgo: 44, notes: 'Local client delivery van' },
      { category: 'transportation', activityType: 'car', quantity: 120, inputUnit: 'km', region: 'GLOBAL', daysAgo: 39, notes: 'Client site visits' },
      { category: 'waste', activityType: 'paper_waste', wasteStream: 'dry', treatmentMethod: 'landfill', quantity: 26, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 35, notes: 'Print proofs & office packaging' },
      // Current target period (0-30 days ago)
      { category: 'electricity', activityType: 'grid_electricity', quantity: 560, inputUnit: 'kWh', region: 'US', daysAgo: 26, notes: 'Smart lighting & workstation sleep' },
      { category: 'electricity', activityType: 'renewable_tariff', quantity: 240, inputUnit: 'kWh', region: 'GLOBAL', daysAgo: 20, notes: 'Certified green energy block' },
      { category: 'fuel', activityType: 'diesel', quantity: 24, inputUnit: 'litre', region: 'GLOBAL', daysAgo: 15, notes: 'Consolidated delivery routing' },
      { category: 'transportation', activityType: 'train', quantity: 95, inputUnit: 'km', region: 'GLOBAL', daysAgo: 10, notes: 'Team client travel via rail' },
      { category: 'transportation', activityType: 'bus', quantity: 60, inputUnit: 'km', region: 'GLOBAL', daysAgo: 7, notes: 'Team offsite transit' },
      { category: 'waste', activityType: 'paper_waste', wasteStream: 'recyclable', treatmentMethod: 'recycling', quantity: 22, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 4, notes: 'Studio recycling pickup' },
      { category: 'waste', activityType: 'plastic_waste', wasteStream: 'recyclable', treatmentMethod: 'recycling', quantity: 8, inputUnit: 'kg', region: 'GLOBAL', daysAgo: 2, notes: 'Shipping wrap recycling' },
    ],
    goals: [
      { title: 'Cut studio emissions by 20%', category: 'all', targetType: 'percentage', targetValue: 20 },
      { title: 'Reduce grid electricity by 25%', category: 'electricity', targetType: 'percentage', targetValue: 25 },
    ],
    scenarios: [
      {
        name: 'Move 400 kWh/month to renewable tariff',
        baseline: { category: 'electricity', activityType: 'grid_electricity', quantity: 400, frequency: 1, inputUnit: 'kWh', region: 'US' },
        simulated: { category: 'electricity', activityType: 'renewable_tariff', quantity: 400, frequency: 1, inputUnit: 'kWh', region: 'GLOBAL' },
      },
      {
        name: 'Replace backup diesel generator with solar',
        baseline: { category: 'electricity', activityType: 'diesel_generator', quantity: 95, frequency: 1, inputUnit: 'kWh', region: 'GLOBAL' },
        simulated: { category: 'electricity', activityType: 'solar_electricity', quantity: 95, frequency: 1, inputUnit: 'kWh', region: 'GLOBAL' },
      },
    ],
    chat: {
      title: 'Studio Sustainability Roadmap',
      messages: [
        { role: 'user', content: 'Suggest a realistic weekly sustainability plan for our studio' },
        {
          role: 'assistant',
          source: 'rule_based_fallback',
          content:
            'Week 1: Enforce workstation auto-sleep and LED scheduling. Week 2: Consolidate delivery runs to lower diesel usage. Week 3: Shift regional client meetings to rail. Week 4: Expand renewable electricity coverage and track recycling diversion monthly.',
        },
      ],
    },
  },
];

async function seedActivitiesForUser(user, sampleInputs) {
  let created = 0;

  for (const item of sampleInputs) {
    const alreadyExists = await Activity.exists({
      userId: user._id,
      notes: item.notes,
      category: item.category,
    });
    if (alreadyExists) continue;

    const calcInput = {
      category: item.category,
      activityType: item.activityType,
      treatmentMethod: item.treatmentMethod || undefined,
      quantity: item.quantity,
      inputUnit: item.inputUnit,
      region: item.region,
    };
    const calc = await calculateEmission(calcInput);

    await Activity.create({
      userId: user._id,
      category: item.category,
      activityType: item.activityType,
      wasteStream: item.wasteStream,
      treatmentMethod: item.treatmentMethod,
      quantity: item.quantity,
      inputUnit: item.inputUnit,
      region: calc.regionMatched,
      activityDate: daysAgo(item.daysAgo),
      notes: item.notes,
      emissionsKgCO2e: calc.emissionsKgCO2e,
      isIllustrative: calc.isIllustrative,
      factorSnapshot: {
        factorId: calc.factor.id,
        value: calc.factor.value,
        inputUnit: calc.factor.inputUnit,
        outputUnit: calc.factor.outputUnit,
        region: calc.factor.region,
        sourceName: calc.factor.sourceName,
        sourceURL: calc.factor.sourceURL,
        sourceYear: calc.factor.sourceYear,
        version: calc.factor.version,
        isDemo: calc.factor.isDemo,
        methodologyNote: calc.methodologyNote,
        boundariesIncluded: calc.boundaries.included,
        boundariesExcluded: calc.boundaries.excluded,
      },
    });
    created += 1;
  }

  return created;
}

async function seedGoalsForUser(user, goals) {
  const existing = await Goal.countDocuments({ userId: user._id });
  if (existing > 0) return 0;

  const now = new Date();
  for (const goal of goals) {
    await Goal.create({
      userId: user._id,
      title: goal.title,
      category: goal.category,
      baselineStartDate: daysAgo(60),
      baselineEndDate: daysAgo(31),
      targetStartDate: daysAgo(30),
      targetEndDate: now,
      targetType: goal.targetType,
      targetValue: goal.targetValue,
    });
  }
  return goals.length;
}

async function seedScenariosForUser(user, scenarios) {
  const existing = await Scenario.countDocuments({ userId: user._id });
  if (existing > 0) return 0;

  for (const sc of scenarios) {
    const simRes = await runSimulation({ baseline: sc.baseline, simulated: sc.simulated });
    await Scenario.create({
      userId: user._id,
      name: sc.name,
      baseline: {
        ...sc.baseline,
        treatmentMethod: sc.baseline.treatmentMethod ?? null,
        emissionsKgCO2e: simRes.baseline.calculation.emissionsKgCO2e,
        factorSourceName: simRes.baseline.calculation.factor.sourceName,
        factorSourceYear: simRes.baseline.calculation.factor.sourceYear,
        factorVersion: simRes.baseline.calculation.factor.version,
      },
      simulated: {
        ...sc.simulated,
        treatmentMethod: sc.simulated.treatmentMethod ?? null,
        emissionsKgCO2e: simRes.simulated.calculation.emissionsKgCO2e,
        factorSourceName: simRes.simulated.calculation.factor.sourceName,
        factorSourceYear: simRes.simulated.calculation.factor.sourceYear,
        factorVersion: simRes.simulated.calculation.factor.version,
      },
      comparison: simRes.comparison,
      isIllustrative: simRes.isIllustrative,
      assumptions: simRes.assumptions,
    });
  }
  return scenarios.length;
}

async function seedChallengesForUser(user, presetChallenges) {
  const existing = await UserChallenge.countDocuments({ userId: user._id });
  if (existing > 0 || presetChallenges.length === 0) return 0;

  let created = 0;
  // First challenge completed, second active in progress
  const first = presetChallenges[0];
  if (first) {
    await UserChallenge.create({
      userId: user._id,
      challengeId: first._id,
      progressCount: first.targetCount,
      targetCount: first.targetCount,
      status: 'completed',
      pointsAwarded: first.points || 100,
      badgeEarned: first.badgeLabel || 'Eco Starter',
      isSelfReported: true,
      completedAt: daysAgo(3),
      checkIns: [
        { note: 'Started tracking consistently', loggedAt: daysAgo(10) },
        { note: 'Completed challenge target!', loggedAt: daysAgo(3) },
      ],
    });
    created += 1;
  }

  const second = presetChallenges[1];
  if (second) {
    const partialProgress = Math.max(1, Math.floor(second.targetCount / 2));
    await UserChallenge.create({
      userId: user._id,
      challengeId: second._id,
      progressCount: partialProgress,
      targetCount: second.targetCount,
      status: 'active',
      pointsAwarded: 0,
      badgeEarned: null,
      isSelfReported: true,
      checkIns: [
        { note: 'Logged steady progress this week', loggedAt: daysAgo(2) },
      ],
    });
    created += 1;
  }

  return created;
}

async function seedChatForUser(user, chat) {
  const existing = await CoachChat.countDocuments({ userId: user._id });
  if (existing > 0 || !chat) return 0;

  await CoachChat.create({
    userId: user._id,
    title: chat.title,
    messages: chat.messages.map((m, idx) => ({
      ...m,
      createdAt: daysAgo(Math.max(1, chat.messages.length - idx)),
    })),
  });
  return 1;
}

async function seedDemoUser() {
  const conn = await connectDB(env.mongodbUri);
  if (!conn) {
    console.error('[seed:demo] MONGODB_URI must be set.');
    process.exit(1);
  }

  const factorCount = await seedDemoEmissionFactors();
  await ensurePresetChallenges();
  const presetChallenges = await Challenge.find({ isPreset: true }).sort({ createdAt: 1 }).limit(3);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  console.log(`[seed:demo] Emission factors ready: ${factorCount}`);
  console.log(`[seed:demo] Preset challenges available: ${presetChallenges.length}`);

  for (const profile of DEMO_SEED_PROFILES) {
    let user = await User.findOne({ email: profile.account.email });
    if (!user) {
      user = await User.create({
        ...profile.account,
        passwordHash,
      });
    } else {
      // Ensure clean profile name & location for existing empty demo records
      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            accountType: profile.account.accountType,
            location: user.location?.country ? user.location : profile.account.location,
          },
        }
      );
    }

    const acts = await seedActivitiesForUser(user, profile.activities);
    const goals = await seedGoalsForUser(user, profile.goals);
    const scenarios = await seedScenariosForUser(user, profile.scenarios);
    const challenges = await seedChallengesForUser(user, presetChallenges);
    const chats = await seedChatForUser(user, profile.chat);

    console.log(
      `[seed:demo] ${profile.account.accountType} (${profile.account.email}): +${acts} activities, +${goals} goals, +${scenarios} scenarios, +${challenges} challenges, +${chats} chats`
    );
  }

  console.log(`[seed:demo] Done. All demo accounts use password: ${DEMO_PASSWORD}`);
  await mongoose.disconnect();
}

seedDemoUser().catch((err) => {
  console.error('[seed:demo] Failed:', err);
  process.exit(1);
});
