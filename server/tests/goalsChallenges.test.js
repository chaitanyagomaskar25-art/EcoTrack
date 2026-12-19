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
import Goal from '../src/models/Goal.js';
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
  tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ecotrack-gc-mongo-'));
  mongodProcess = spawn('mongod', [
    '--dbpath',
    tempDbDir,
    '--port',
    String(port),
    '--bind_ip',
    '127.0.0.1',
    '--quiet',
  ]);

  const uri = `mongodb://127.0.0.1:${port}/ecotrack_gc_test`;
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

describe('Goals & Green Challenges API', () => {
  let userACookies = [];
  let userACsrf = '';
  let userBCookies = [];
  let userBCsrf = '';

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-12345';
    if (process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI);
    } else {
      await startTempMongod(27024);
    }
  }, 20000);

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Activity.deleteMany({}),
      Goal.deleteMany({}),
      Challenge.deleteMany({}),
      UserChallenge.deleteMany({}),
      EmissionFactor.deleteMany({}),
    ]);
    await seedDemoEmissionFactors();

    const regA = await request(app).post('/api/auth/register').send({
      name: 'GC Alpha',
      email: 'gc-alpha@ecotrack.dev',
      password: 'Password123!',
    });
    userACookies = regA.headers['set-cookie'];
    userACsrf = extractCookies(userACookies).ecotrack_csrf;

    const regB = await request(app).post('/api/auth/register').send({
      name: 'GC Beta',
      email: 'gc-beta@ecotrack.dev',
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

  it('1. creates, updates, deletes goals and computes progress from real Activity records', async () => {
    // Baseline period: 2026-11-01..2026-11-30 (100 km car = 17.1 kg)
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

    // Target period: 2026-12-01..2026-12-31 (50 km car = 8.55 kg -> 50% reduction)
    await request(app)
      .post('/api/activities')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        category: 'transportation',
        activityType: 'car',
        quantity: 50,
        inputUnit: 'km',
        activityDate: '2026-12-10',
      });

    const createRes = await request(app)
      .post('/api/goals')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        title: 'Cut transport emissions by 25%',
        category: 'transportation',
        baselineStartDate: '2026-11-01',
        baselineEndDate: '2026-11-30',
        targetStartDate: '2026-12-01',
        targetEndDate: '2026-12-31',
        targetType: 'percentage',
        targetValue: 25,
      });

    expect(createRes.status).toBe(201);
    const goalId = createRes.body.goal.id;
    expect(createRes.body.goal.progress.hasSufficientData).toBe(true);
    expect(createRes.body.goal.progress.baselineKgCO2e).toBe(17.1);
    expect(createRes.body.goal.progress.targetPeriodKgCO2e).toBe(8.55);
    expect(createRes.body.goal.progress.isAchieved).toBe(true);
    expect(createRes.body.goal.progress.progressPercent).toBe(100);

    // Cross-user ownership check
    const forbiddenPatch = await request(app)
      .patch(`/api/goals/${goalId}`)
      .set('Cookie', userBCookies)
      .set('X-CSRF-Token', userBCsrf)
      .send({ title: 'Hijack' });
    expect(forbiddenPatch.status).toBe(403);

    // Owner update & delete
    const patchRes = await request(app)
      .patch(`/api/goals/${goalId}`)
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({ targetValue: 60 });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.goal.progress.isAchieved).toBe(false);

    const delRes = await request(app)
      .delete(`/api/goals/${goalId}`)
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf);
    expect(delRes.status).toBe(200);
  });

  it('2. joins preset & custom challenges, logs self-reported progress, and prevents duplicate points', async () => {
    const listRes = await request(app)
      .get('/api/challenges')
      .set('Cookie', userACookies);

    expect(listRes.status).toBe(200);
    expect(listRes.body.challenges.length).toBeGreaterThanOrEqual(4);
    expect(listRes.body.stats.isSelfReportedOnly).toBe(true);

    // Create custom 2-day challenge
    const customRes = await request(app)
      .post('/api/challenges')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        title: '2-Day Reusable Bottle',
        description: 'Carry a reusable bottle for 2 days.',
        category: 'custom',
        targetCount: 2,
        pointsReward: 40,
        badgeName: 'Bottle Hero',
      });

    expect(customRes.status).toBe(201);
    const chId = customRes.body.challenge.id;

    // Duplicate join rejected with 409
    const dupJoin = await request(app)
      .post(`/api/challenges/${chId}/join`)
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf);
    expect(dupJoin.status).toBe(409);

    // Day 1 check-in
    const p1 = await request(app)
      .post(`/api/challenges/${chId}/progress`)
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({ increment: 1 });
    expect(p1.status).toBe(200);
    expect(p1.body.pointsNewlyAwarded).toBe(0);
    expect(p1.body.userChallenge.status).toBe('active');

    // Day 2 check-in -> completes & awards 40 pts + badge
    const p2 = await request(app)
      .post(`/api/challenges/${chId}/progress`)
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({ increment: 1 });
    expect(p2.status).toBe(200);
    expect(p2.body.pointsNewlyAwarded).toBe(40);
    expect(p2.body.userChallenge.status).toBe('completed');
    expect(p2.body.userChallenge.badgeEarned).toBe('Bottle Hero');

    // Repeat check-in after completion -> MUST NOT award duplicate points
    const p3 = await request(app)
      .post(`/api/challenges/${chId}/progress`)
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({ increment: 1 });
    expect(p3.status).toBe(200);
    expect(p3.body.alreadyCompleted).toBe(true);
    expect(p3.body.pointsNewlyAwarded).toBe(0);

    const finalList = await request(app)
      .get('/api/challenges')
      .set('Cookie', userACookies);
    expect(finalList.body.stats.totalPoints).toBe(40);
    expect(finalList.body.stats.badgesEarned).toEqual(['Bottle Hero']);
  });
});
