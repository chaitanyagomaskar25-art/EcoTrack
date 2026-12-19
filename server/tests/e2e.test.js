import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Activity from '../src/models/Activity.js';
import Goal from '../src/models/Goal.js';
import Scenario from '../src/models/Scenario.js';
import Challenge from '../src/models/Challenge.js';
import UserChallenge from '../src/models/UserChallenge.js';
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
  tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ecotrack-e2e-mongo-'));
  mongodProcess = spawn('mongod', [
    '--dbpath',
    tempDbDir,
    '--port',
    String(port),
    '--bind_ip',
    '127.0.0.1',
    '--quiet',
  ]);

  const uri = `mongodb://127.0.0.1:${port}/ecotrack_e2e_test`;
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

describe('End-to-End 15-Step EcoTrack Workflow', () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'e2e-jwt-secret-key-12345';
    if (process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI);
    } else {
      await startTempMongod(27025);
    }

    await Promise.all([
      User.deleteMany({}),
      Activity.deleteMany({}),
      Goal.deleteMany({}),
      Scenario.deleteMany({}),
      Challenge.deleteMany({}),
      UserChallenge.deleteMany({}),
      EmissionFactor.deleteMany({}),
    ]);
    await seedDemoEmissionFactors();
  }, 20000);

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongodProcess) {
      mongodProcess.kill('SIGTERM');
    }
    if (tempDbDir && fs.existsSync(tempDbDir)) {
      fs.rmSync(tempDbDir, { recursive: true, force: true });
    }
  });

  it('completes all 15 user journey steps seamlessly', async () => {
    // 1. Register
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'E2E Explorer',
      email: 'e2e@ecotrack.dev',
      password: 'E2ePassword123!',
      accountType: 'individual',
    });
    expect(regRes.status).toBe(201);

    // 2. Login
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'e2e@ecotrack.dev',
      password: 'E2ePassword123!',
    });
    expect(loginRes.status).toBe(200);
    const cookies = loginRes.headers['set-cookie'];
    const csrf = extractCookies(cookies).ecotrack_csrf;

    // 3. Edit profile
    const profileRes = await request(app)
      .patch('/api/users/profile')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrf)
      .send({
        name: 'E2E Explorer Updated',
        accountType: 'household',
        location: { country: 'US', region: 'CA', city: 'San Jose' },
      });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.user.accountType).toBe('household');

    // 4. Add travel activity (100 km car = 17.1 kg)
    const travelRes = await request(app)
      .post('/api/activities')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrf)
      .send({
        category: 'transportation',
        activityType: 'car',
        quantity: 100,
        inputUnit: 'km',
        activityDate: '2026-12-05',
      });
    expect(travelRes.status).toBe(201);
    expect(travelRes.body.activity.emissionsKgCO2e).toBe(17.1);

    // 5. Add electricity activity (100 kWh US = 36.7 kg)
    const elecRes = await request(app)
      .post('/api/activities')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrf)
      .send({
        category: 'electricity',
        activityType: 'grid_electricity',
        quantity: 100,
        inputUnit: 'kWh',
        region: 'US',
        activityDate: '2026-12-06',
      });
    expect(elecRes.status).toBe(201);
    expect(elecRes.body.activity.emissionsKgCO2e).toBe(36.7);

    // 6. Record waste (10 kg recycling = 0.21 kg)
    const wasteRes = await request(app)
      .post('/api/activities')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrf)
      .send({
        category: 'waste',
        activityType: 'municipal_waste',
        wasteStream: 'recyclable',
        treatmentMethod: 'recycling',
        quantity: 10,
        inputUnit: 'kg',
        activityDate: '2026-12-07',
      });
    expect(wasteRes.status).toBe(201);
    expect(wasteRes.body.activity.emissionsKgCO2e).toBe(0.21);

    // 7. Calculate CO2e
    const calcRes = await request(app)
      .post('/api/carbon/calculate')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrf)
      .send({
        category: 'fuel',
        activityType: 'lpg',
        quantity: 10,
        inputUnit: 'kg',
      });
    expect(calcRes.status).toBe(200);
    expect(calcRes.body.result.emissionsKgCO2e).toBe(29.39);

    // 8. View dashboard updates
    const dashRes = await request(app)
      .get('/api/analytics/summary')
      .set('Cookie', cookies);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.summary.totalEmissionsKgCO2e).toBe(54.01);
    expect(dashRes.body.summary.totalActivities).toBe(3);

    // 9. Review analytics
    const trendsRes = await request(app)
      .get('/api/analytics/trends?granularity=daily')
      .set('Cookie', cookies);
    expect(trendsRes.status).toBe(200);
    expect(trendsRes.body.trends).toHaveLength(3);

    const catRes = await request(app)
      .get('/api/analytics/categories')
      .set('Cookie', cookies);
    expect(catRes.status).toBe(200);
    expect(catRes.body.categories).toHaveLength(3);

    // 10. Run carbon reduction simulation
    const simRes = await request(app)
      .post('/api/simulator/calculate')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrf)
      .send({
        baseline: {
          category: 'transportation',
          activityType: 'car',
          quantity: 100,
          frequency: 1,
          inputUnit: 'km',
        },
        simulated: {
          category: 'transportation',
          activityType: 'train',
          quantity: 100,
          frequency: 1,
          inputUnit: 'km',
        },
      });
    expect(simRes.status).toBe(200);
    expect(simRes.body.simulation.comparison.estimatedReductionKgCO2e).toBe(13.6);

    // 11. Save a scenario
    const saveScenRes = await request(app)
      .post('/api/simulator/scenarios')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrf)
      .send({
        name: 'E2E Car to Train',
        baseline: {
          category: 'transportation',
          activityType: 'car',
          quantity: 100,
          frequency: 1,
          inputUnit: 'km',
        },
        simulated: {
          category: 'transportation',
          activityType: 'train',
          quantity: 100,
          frequency: 1,
          inputUnit: 'km',
        },
      });
    expect(saveScenRes.status).toBe(201);

    // 12. Get AI or fallback recommendations
    const aiRes = await request(app)
      .post('/api/ai/recommendations')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrf);
    expect(aiRes.status).toBe(200);
    expect(aiRes.body.highImpactCategory).toBe('electricity');

    // 13. Create a reduction goal
    const goalRes = await request(app)
      .post('/api/goals')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrf)
      .send({
        title: 'E2E Dec Goal',
        category: 'all',
        baselineStartDate: '2026-11-01',
        baselineEndDate: '2026-11-30',
        targetStartDate: '2026-12-01',
        targetEndDate: '2026-12-31',
        targetType: 'percentage',
        targetValue: 15,
      });
    expect(goalRes.status).toBe(201);

    // 14. Join and complete a challenge
    const chListRes = await request(app)
      .get('/api/challenges')
      .set('Cookie', cookies);
    expect(chListRes.status).toBe(200);
    const challenge = chListRes.body.challenges[0];

    const joinRes = await request(app)
      .post(`/api/challenges/${challenge.id}/join`)
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrf);
    expect(joinRes.status).toBe(201);

    const progRes = await request(app)
      .post(`/api/challenges/${challenge.id}/progress`)
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrf)
      .send({ increment: challenge.targetCount });
    expect(progRes.status).toBe(200);
    expect(progRes.body.userChallenge.status).toBe('completed');
    expect(progRes.body.pointsNewlyAwarded).toBe(challenge.pointsReward);

    // 15. Logout & verify session invalidation
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrf);
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await request(app)
      .get('/api/auth/me')
      .set('Cookie', cookies);
    expect(meAfterLogout.status).toBe(401);
  });
});
