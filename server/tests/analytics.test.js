import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Activity from '../src/models/Activity.js';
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
  tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ecotrack-analytics-mongo-'));
  mongodProcess = spawn('mongod', [
    '--dbpath',
    tempDbDir,
    '--port',
    String(port),
    '--bind_ip',
    '127.0.0.1',
    '--quiet',
  ]);

  const uri = `mongodb://127.0.0.1:${port}/ecotrack_analytics_test`;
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

describe('Analytics Aggregation API', () => {
  let userACookies = [];
  let userACsrf = '';
  let userBCookies = [];
  let userBCsrf = '';

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-12345';
    if (process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI);
    } else {
      await startTempMongod(27021);
    }
  }, 20000);

  beforeEach(async () => {
    await User.deleteMany({});
    await Activity.deleteMany({});
    await EmissionFactor.deleteMany({});
    await seedDemoEmissionFactors();

    const regA = await request(app).post('/api/auth/register').send({
      name: 'Analytics Alpha',
      email: 'ana-alpha@ecotrack.dev',
      password: 'Password123!',
    });
    userACookies = regA.headers['set-cookie'];
    userACsrf = extractCookies(userACookies).ecotrack_csrf;

    const regB = await request(app).post('/api/auth/register').send({
      name: 'Analytics Beta',
      email: 'ana-beta@ecotrack.dev',
      password: 'Password123!',
    });
    userBCookies = regB.headers['set-cookie'];
    userBCsrf = extractCookies(userBCookies).ecotrack_csrf;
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

  it('1. returns null emissions and partial coverage when no activities exist', async () => {
    const res = await request(app)
      .get('/api/analytics/summary')
      .set('Cookie', userACookies);

    expect(res.status).toBe(200);
    expect(res.body.summary.totalEmissionsKgCO2e).toBeNull();
    expect(res.body.summary.totalActivities).toBe(0);
    expect(res.body.summary.coverage.isPartialCoverage).toBe(true);
    expect(res.body.summary.coverage.missingCategories).toEqual([
      'transportation',
      'electricity',
      'fuel',
      'waste',
    ]);
  });

  it('2. aggregates known records accurately across summary, trends, and categories', async () => {
    // 100 km car = 17.1 kg
    await request(app)
      .post('/api/activities')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        category: 'transportation',
        activityType: 'car',
        quantity: 100,
        inputUnit: 'km',
        activityDate: '2026-11-15',
      });

    // 100 kWh US electricity = 36.7 kg
    await request(app)
      .post('/api/activities')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        category: 'electricity',
        activityType: 'grid_electricity',
        quantity: 100,
        inputUnit: 'kWh',
        region: 'US',
        activityDate: '2026-12-01',
      });

    // User B activity (must not leak into User A analytics)
    await request(app)
      .post('/api/activities')
      .set('Cookie', userBCookies)
      .set('X-CSRF-Token', userBCsrf)
      .send({
        category: 'fuel',
        activityType: 'lpg',
        quantity: 10,
        inputUnit: 'kg',
        activityDate: '2026-12-01',
      });

    const sumRes = await request(app)
      .get('/api/analytics/summary')
      .set('Cookie', userACookies);

    expect(sumRes.status).toBe(200);
    expect(sumRes.body.summary.totalEmissionsKgCO2e).toBe(53.8);
    expect(sumRes.body.summary.totalActivities).toBe(2);
    expect(sumRes.body.summary.activeDaysCount).toBe(2);
    expect(sumRes.body.summary.byCategory.transportation.emissionsKgCO2e).toBe(17.1);
    expect(sumRes.body.summary.byCategory.electricity.emissionsKgCO2e).toBe(36.7);
    expect(sumRes.body.summary.byCategory.fuel.hasData).toBe(false);
    expect(sumRes.body.summary.byCategory.fuel.emissionsKgCO2e).toBeNull();
    expect(sumRes.body.summary.coverage.missingCategories).toEqual(['fuel', 'waste']);

    const monthlyTrends = await request(app)
      .get('/api/analytics/trends?granularity=monthly')
      .set('Cookie', userACookies);

    expect(monthlyTrends.status).toBe(200);
    expect(monthlyTrends.body.trends).toEqual([
      { period: '2026-11', emissionsKgCO2e: 17.1, activityCount: 1 },
      { period: '2026-12', emissionsKgCO2e: 36.7, activityCount: 1 },
    ]);

    const catRes = await request(app)
      .get('/api/analytics/categories?startDate=2026-12-01&endDate=2026-12-31')
      .set('Cookie', userACookies);

    expect(catRes.status).toBe(200);
    expect(catRes.body.totalEmissionsKgCO2e).toBe(36.7);
    expect(catRes.body.categories).toHaveLength(1);
    expect(catRes.body.categories[0].category).toBe('electricity');
    expect(catRes.body.categories[0].sharePercent).toBe(100);
  });

  it('3. updates dashboard summary immediately after activities are added, edited, and deleted', async () => {
    const createRes = await request(app)
      .post('/api/activities')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        category: 'fuel',
        activityType: 'lpg',
        quantity: 10,
        inputUnit: 'kg',
      });

    const id = createRes.body.activity.id;

    let sumRes = await request(app)
      .get('/api/analytics/summary')
      .set('Cookie', userACookies);
    expect(sumRes.body.summary.totalEmissionsKgCO2e).toBe(29.39);

    await request(app)
      .patch(`/api/activities/${id}`)
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({ quantity: 20 });

    sumRes = await request(app)
      .get('/api/analytics/summary')
      .set('Cookie', userACookies);
    expect(sumRes.body.summary.totalEmissionsKgCO2e).toBe(58.78);

    await request(app)
      .delete(`/api/activities/${id}`)
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf);

    sumRes = await request(app)
      .get('/api/analytics/summary')
      .set('Cookie', userACookies);
    expect(sumRes.body.summary.totalEmissionsKgCO2e).toBeNull();
    expect(sumRes.body.summary.totalActivities).toBe(0);
  });
});
