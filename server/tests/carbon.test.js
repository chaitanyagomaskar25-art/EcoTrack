import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import EmissionFactor from '../src/models/EmissionFactor.js';
import { seedDemoEmissionFactors } from '../src/scripts/seedFactors.js';

let mongodProcess = null;
let tempDbDir = null;

function extractCookies(setCookieHeader = []) {
  const map = {};
  for (const raw of setCookieHeader) {
    const [pair] = raw.split(';');
    const eqIndex = pair.indexOf('=');
    if (eqIndex > 0) {
      map[pair.slice(0, eqIndex).trim()] = pair.slice(eqIndex + 1).trim();
    }
  }
  return map;
}

async function startTempMongod(port) {
  tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ecotrack-carbon-mongo-'));
  mongodProcess = spawn('mongod', [
    '--dbpath',
    tempDbDir,
    '--port',
    String(port),
    '--bind_ip',
    '127.0.0.1',
    '--quiet',
  ]);

  const uri = `mongodb://127.0.0.1:${port}/ecotrack_carbon_test`;
  for (let i = 0; i < 30; i += 1) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 500 });
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  throw new Error('Timed out waiting for temporary mongod to start');
}

describe('Carbon Calculation Engine', () => {
  let authCookies = [];
  let csrfToken = '';

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-12345';
    if (process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI);
    } else {
      await startTempMongod(27019);
    }
  }, 20000);

  beforeEach(async () => {
    await User.deleteMany({});
    await EmissionFactor.deleteMany({});
    await seedDemoEmissionFactors();

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Carbon Tester',
      email: 'carbon@ecotrack.dev',
      password: 'StrongPassword123!',
    });
    authCookies = regRes.headers['set-cookie'];
    csrfToken = extractCookies(authCookies).ecotrack_csrf;
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongodProcess) {
      mongodProcess.kill('SIGTERM');
    }
    if (tempDbDir && fs.existsSync(tempDbDir)) {
      fs.rmSync(tempDbDir, { recursive: true, force: true });
    }
  });

  it('1. performs deterministic multiplication for transportation, fuel, and waste pathways', async () => {
    const carRes = await request(app)
      .post('/api/carbon/calculate')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        category: 'transportation',
        activityType: 'car',
        quantity: 100,
        inputUnit: 'km',
        region: 'GLOBAL',
      });

    expect(carRes.status).toBe(200);
    expect(carRes.body.result.emissionsKgCO2e).toBe(17.1);
    expect(carRes.body.result.isIllustrative).toBe(true);
    expect(carRes.body.result.factor.sourceYear).toBe(2024);

    // Waste: landfill vs recycling must use different factors
    const landfillRes = await request(app)
      .post('/api/carbon/calculate')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        category: 'waste',
        activityType: 'municipal_waste',
        treatmentMethod: 'landfill',
        quantity: 10,
        inputUnit: 'kg',
      });

    const recyclingRes = await request(app)
      .post('/api/carbon/calculate')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        category: 'waste',
        activityType: 'municipal_waste',
        treatmentMethod: 'recycling',
        quantity: 10,
        inputUnit: 'kg',
      });

    expect(landfillRes.status).toBe(200);
    expect(recyclingRes.status).toBe(200);
    expect(landfillRes.body.result.emissionsKgCO2e).toBe(5.86);
    expect(recyclingRes.body.result.emissionsKgCO2e).toBe(0.21);
    expect(landfillRes.body.result.emissionsKgCO2e).toBeGreaterThan(
      recyclingRes.body.result.emissionsKgCO2e
    );
  });

  it('2. rejects incompatible units and missing waste treatmentMethod with 400', async () => {
    const badUnitRes = await request(app)
      .post('/api/carbon/calculate')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        category: 'transportation',
        activityType: 'car',
        quantity: 50,
        inputUnit: 'kWh',
      });

    expect(badUnitRes.status).toBe(400);
    expect(badUnitRes.body.success).toBe(false);

    const missingTreatmentRes = await request(app)
      .post('/api/carbon/calculate')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        category: 'waste',
        activityType: 'municipal_waste',
        quantity: 5,
        inputUnit: 'kg',
      });

    expect(missingTreatmentRes.status).toBe(400);
    expect(missingTreatmentRes.body.success).toBe(false);
  });

  it('3. rejects negative and zero quantities with 400', async () => {
    const negRes = await request(app)
      .post('/api/carbon/calculate')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        category: 'electricity',
        activityType: 'grid_electricity',
        quantity: -25,
        inputUnit: 'kWh',
      });

    expect(negRes.status).toBe(400);

    const zeroRes = await request(app)
      .post('/api/carbon/calculate')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        category: 'electricity',
        activityType: 'grid_electricity',
        quantity: 0,
        inputUnit: 'kWh',
      });

    expect(zeroRes.status).toBe(400);
  });

  it('4. returns 404 when no matching active factor exists', async () => {
    const missingVersionRes = await request(app)
      .post('/api/carbon/calculate')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        category: 'fuel',
        activityType: 'lpg',
        quantity: 10,
        inputUnit: 'kg',
        version: '1999.0-nonexistent',
      });

    expect(missingVersionRes.status).toBe(404);
    expect(missingVersionRes.body.success).toBe(false);
  });

  it('5. selects regional factors when available and falls back to GLOBAL otherwise', async () => {
    const usRes = await request(app)
      .post('/api/carbon/calculate')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        category: 'electricity',
        activityType: 'grid_electricity',
        quantity: 100,
        inputUnit: 'kWh',
        region: 'US',
      });

    expect(usRes.status).toBe(200);
    expect(usRes.body.result.regionMatched).toBe('US');
    expect(usRes.body.result.usedGlobalFallback).toBe(false);
    expect(usRes.body.result.emissionsKgCO2e).toBe(36.7);

    const fallbackRes = await request(app)
      .post('/api/carbon/calculate')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        category: 'electricity',
        activityType: 'grid_electricity',
        quantity: 100,
        inputUnit: 'kWh',
        region: 'AU',
      });

    expect(fallbackRes.status).toBe(200);
    expect(fallbackRes.body.result.regionRequested).toBe('AU');
    expect(fallbackRes.body.result.regionMatched).toBe('GLOBAL');
    expect(fallbackRes.body.result.usedGlobalFallback).toBe(true);
    expect(fallbackRes.body.result.emissionsKgCO2e).toBe(43.6);
  });

  it('6. supports factor versioning (latest by default, specific version when requested)', async () => {
    await EmissionFactor.create({
      category: 'transportation',
      activityType: 'car',
      treatmentMethod: null,
      value: 0.15,
      inputUnit: 'km',
      outputUnit: 'kgCO2e',
      region: 'GLOBAL',
      sourceName: 'EcoTrack DEMO Dataset v2',
      sourceURL: 'https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2024',
      sourceYear: 2025,
      version: '2025.1-demo',
      isDemo: true,
      validity: {
        effectiveFrom: new Date('2025-01-01T00:00:00.000Z'),
        effectiveTo: null,
        isActive: true,
        boundariesIncluded: 'Tank-to-wheel',
        boundariesExcluded: 'Lifecycle',
        methodologyNote: 'Updated illustrative factor.',
      },
    });

    const latestRes = await request(app)
      .post('/api/carbon/calculate')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        category: 'transportation',
        activityType: 'car',
        quantity: 100,
        inputUnit: 'km',
      });

    expect(latestRes.status).toBe(200);
    expect(latestRes.body.result.factor.version).toBe('2025.1-demo');
    expect(latestRes.body.result.emissionsKgCO2e).toBe(15);

    const pinnedRes = await request(app)
      .post('/api/carbon/calculate')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        category: 'transportation',
        activityType: 'car',
        quantity: 100,
        inputUnit: 'km',
        version: '2024.1-demo',
      });

    expect(pinnedRes.status).toBe(200);
    expect(pinnedRes.body.result.factor.version).toBe('2024.1-demo');
    expect(pinnedRes.body.result.emissionsKgCO2e).toBe(17.1);
  });
});
