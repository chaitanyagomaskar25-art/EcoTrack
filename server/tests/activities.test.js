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
  tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ecotrack-activities-mongo-'));
  mongodProcess = spawn('mongod', [
    '--dbpath',
    tempDbDir,
    '--port',
    String(port),
    '--bind_ip',
    '127.0.0.1',
    '--quiet',
  ]);

  const uri = `mongodb://127.0.0.1:${port}/ecotrack_activities_test`;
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

describe('Daily Activity & Waste Tracking API', () => {
  let userACookies = [];
  let userACsrf = '';
  let userBCookies = [];
  let userBCsrf = '';

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-12345';
    if (process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI);
    } else {
      await startTempMongod(27020);
    }
  }, 20000);

  beforeEach(async () => {
    await User.deleteMany({});
    await Activity.deleteMany({});
    await EmissionFactor.deleteMany({});
    await seedDemoEmissionFactors();

    const regA = await request(app).post('/api/auth/register').send({
      name: 'User Alpha',
      email: 'alpha@ecotrack.dev',
      password: 'Password123!',
    });
    userACookies = regA.headers['set-cookie'];
    userACsrf = extractCookies(userACookies).ecotrack_csrf;

    const regB = await request(app).post('/api/auth/register').send({
      name: 'User Beta',
      email: 'beta@ecotrack.dev',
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

  it('1. creates travel and waste activities and persists them across GET queries', async () => {
    const travelRes = await request(app)
      .post('/api/activities')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        category: 'transportation',
        activityType: 'car',
        quantity: 50,
        inputUnit: 'km',
        activityDate: '2026-12-10',
        notes: 'Highway commute',
      });

    expect(travelRes.status).toBe(201);
    expect(travelRes.body.activity.emissionsKgCO2e).toBe(8.55);
    expect(travelRes.body.activity.factorSnapshot.version).toBe('2024.1-demo');

    const wasteRes = await request(app)
      .post('/api/activities')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        category: 'waste',
        activityType: 'municipal_waste',
        wasteStream: 'recyclable',
        treatmentMethod: 'recycling',
        quantity: 10,
        inputUnit: 'kg',
        activityDate: '2026-12-11',
      });

    expect(wasteRes.status).toBe(201);
    expect(wasteRes.body.activity.emissionsKgCO2e).toBe(0.21);
    expect(wasteRes.body.activity.wasteStream).toBe('recyclable');

    // Verify persistence on fresh GET
    const listRes = await request(app)
      .get('/api/activities')
      .set('Cookie', userACookies);

    expect(listRes.status).toBe(200);
    expect(listRes.body.activities).toHaveLength(2);
    expect(listRes.body.summary.totalEmissionsKgCO2e).toBe(8.76);
    expect(listRes.body.summary.wasteKgByTreatment.recycling).toBe(10);
  });

  it('2. filters activities by category and date range', async () => {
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

    await request(app)
      .post('/api/activities')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        category: 'fuel',
        activityType: 'lpg',
        quantity: 5,
        inputUnit: 'kg',
        activityDate: '2026-12-15',
      });

    const catFilter = await request(app)
      .get('/api/activities?category=electricity')
      .set('Cookie', userACookies);

    expect(catFilter.status).toBe(200);
    expect(catFilter.body.activities).toHaveLength(1);
    expect(catFilter.body.activities[0].category).toBe('electricity');

    const dateFilter = await request(app)
      .get('/api/activities?startDate=2026-12-10&endDate=2026-12-20')
      .set('Cookie', userACookies);

    expect(dateFilter.status).toBe(200);
    expect(dateFilter.body.activities).toHaveLength(1);
    expect(dateFilter.body.activities[0].category).toBe('fuel');
  });

  it('3. recalculates emissions when an activity is edited and deletes cleanly', async () => {
    const createRes = await request(app)
      .post('/api/activities')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        category: 'transportation',
        activityType: 'bus',
        quantity: 10,
        inputUnit: 'km',
      });

    const id = createRes.body.activity.id;
    expect(createRes.body.activity.emissionsKgCO2e).toBe(0.89);

    const patchRes = await request(app)
      .patch(`/api/activities/${id}`)
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({ quantity: 20 });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.activity.quantity).toBe(20);
    expect(patchRes.body.activity.emissionsKgCO2e).toBe(1.78);

    const delRes = await request(app)
      .delete(`/api/activities/${id}`)
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf);

    expect(delRes.status).toBe(200);

    const afterDel = await request(app)
      .get('/api/activities')
      .set('Cookie', userACookies);
    expect(afterDel.body.activities).toHaveLength(0);
  });

  it('4. prevents users from accessing, editing, or deleting another user’s activities', async () => {
    const createRes = await request(app)
      .post('/api/activities')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        category: 'transportation',
        activityType: 'train',
        quantity: 40,
        inputUnit: 'km',
      });

    const activityId = createRes.body.activity.id;

    // User B list should be empty
    const listB = await request(app)
      .get('/api/activities')
      .set('Cookie', userBCookies);
    expect(listB.status).toBe(200);
    expect(listB.body.activities).toHaveLength(0);

    // User B cannot GET, PATCH, or DELETE User A's activity
    const getB = await request(app)
      .get(`/api/activities/${activityId}`)
      .set('Cookie', userBCookies);
    expect(getB.status).toBe(403);

    const patchB = await request(app)
      .patch(`/api/activities/${activityId}`)
      .set('Cookie', userBCookies)
      .set('X-CSRF-Token', userBCsrf)
      .send({ quantity: 999 });
    expect(patchB.status).toBe(403);

    const delB = await request(app)
      .delete(`/api/activities/${activityId}`)
      .set('Cookie', userBCookies)
      .set('X-CSRF-Token', userBCsrf);
    expect(delB.status).toBe(403);
  });
});
