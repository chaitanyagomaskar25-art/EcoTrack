import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import EmissionFactor from '../models/EmissionFactor.js';
import { DEMO_EMISSION_FACTORS } from '../data/demoEmissionFactors.js';

/**
 * Idempotently upsert the DEMO emission factor dataset into MongoDB.
 */
export async function seedDemoEmissionFactors() {
  let upserted = 0;

  for (const factor of DEMO_EMISSION_FACTORS) {
    await EmissionFactor.updateOne(
      {
        category: factor.category,
        activityType: factor.activityType,
        treatmentMethod: factor.treatmentMethod ?? null,
        inputUnit: factor.inputUnit,
        region: factor.region,
        version: factor.version,
      },
      { $set: factor },
      { upsert: true }
    );
    upserted += 1;
  }

  return upserted;
}

const isDirectRun =
  process.argv[1] && process.argv[1].endsWith('seedFactors.js');

if (isDirectRun) {
  connectDB(env.mongodbUri)
    .then(async (conn) => {
      if (!conn) {
        console.error('[seed] MONGODB_URI must be set to seed emission factors.');
        process.exit(1);
      }
      const count = await seedDemoEmissionFactors();
      console.log(`[seed] Upserted ${count} DEMO emission factors.`);
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('[seed] Failed to seed emission factors:', err);
      process.exit(1);
    });
}
