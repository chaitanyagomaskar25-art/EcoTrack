import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Scenario from '../src/models/Scenario.js';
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
  tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ecotrack-sim-mongo-'));
  mongodProcess = spawn('mongod', [
    '--dbpath',
    tempDbDir,
    '--port',
    String(port),
    '--bind_ip',
    '127.0.0.1',
    '--quiet',
  ]);

  const uri = `mongodb://127.0.0.1:${port}/ecotrack_sim_test`;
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

describe('Carbon Reduction Simulator API', () => {
  let userACookies = [];
  let userACsrf = '';
  let userBCookies = [];
  let userBCsrf = '';

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-12345';
    if (process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI);
    } else {
      await startTempMongod(27022);
    }
  }, 20000);

  beforeEach(async () => {
    await User.deleteMany({});
    await Scenario.deleteMany({});
    await EmissionFactor.deleteMany({});
    await seedDemoEmissionFactors();

    const regA = await request(app).post('/api/auth/register').send({
      name: 'Sim Alpha',
      email: 'sim-alpha@ecotrack.dev',
      password: 'Password123!',
    });
    userACookies = regA.headers['set-cookie'];
    userACsrf = extractCookies(userACookies).ecotrack_csrf;

    const regB = await request(app).post('/api/auth/register').send({
      name: 'Sim Beta',
      email: 'sim-beta@ecotrack.dev',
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

  it('1. calculates projected reduction accurately (car -> train)', async () => {
    const res = await request(app)
      .post('/api/simulator/calculate')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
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

    expect(res.status).toBe(200);
    expect(res.body.simulation.isEstimate).toBe(true);
    expect(res.body.simulation.comparison.baselineEmissionsKgCO2e).toBe(17.1);
    expect(res.body.simulation.comparison.simulatedEmissionsKgCO2e).toBe(3.5);
    expect(res.body.simulation.comparison.estimatedReductionKgCO2e).toBe(13.6);
    expect(res.body.simulation.comparison.reductionPercent).toBe(79.53);
    expect(res.body.simulation.comparison.outcome).toBe('reduction');
  });

  it('2. handles no-change and increased-emissions scenarios accurately', async () => {
    const noChange = await request(app)
      .post('/api/simulator/calculate')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        baseline: {
          category: 'electricity',
          activityType: 'grid_electricity',
          quantity: 100,
          frequency: 1,
          inputUnit: 'kWh',
          region: 'US',
        },
        simulated: {
          category: 'electricity',
          activityType: 'grid_electricity',
          quantity: 100,
          frequency: 1,
          inputUnit: 'kWh',
          region: 'US',
        },
      });

    expect(noChange.status).toBe(200);
    expect(noChange.body.simulation.comparison.estimatedReductionKgCO2e).toBe(0);
    expect(noChange.body.simulation.comparison.reductionPercent).toBe(0);
    expect(noChange.body.simulation.comparison.outcome).toBe('no_change');

    const increase = await request(app)
      .post('/api/simulator/calculate')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        baseline: {
          category: 'transportation',
          activityType: 'train',
          quantity: 100,
          frequency: 1,
          inputUnit: 'km',
        },
        simulated: {
          category: 'transportation',
          activityType: 'car',
          quantity: 100,
          frequency: 1,
          inputUnit: 'km',
        },
      });

    expect(increase.status).toBe(200);
    expect(increase.body.simulation.comparison.estimatedReductionKgCO2e).toBe(-13.6);
    expect(increase.body.simulation.comparison.outcome).toBe('increase');
  });

  it('3. saves, loads, and deletes scenarios with user ownership enforcement', async () => {
    const saveRes = await request(app)
      .post('/api/simulator/scenarios')
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf)
      .send({
        name: 'Switch commute to rail',
        baseline: {
          category: 'transportation',
          activityType: 'car',
          quantity: 20,
          frequency: 5,
          inputUnit: 'km',
        },
        simulated: {
          category: 'transportation',
          activityType: 'train',
          quantity: 20,
          frequency: 5,
          inputUnit: 'km',
        },
      });

    expect(saveRes.status).toBe(201);
    const scenarioId = saveRes.body.scenario.id;
    expect(saveRes.body.scenario.comparison.estimatedReductionKgCO2e).toBe(13.6);

    const listRes = await request(app)
      .get('/api/simulator/scenarios')
      .set('Cookie', userACookies);

    expect(listRes.status).toBe(200);
    expect(listRes.body.scenarios).toHaveLength(1);
    expect(listRes.body.scenarios[0].name).toBe('Switch commute to rail');

    // User B cannot delete User A's scenario
    const forbiddenDel = await request(app)
      .delete(`/api/simulator/scenarios/${scenarioId}`)
      .set('Cookie', userBCookies)
      .set('X-CSRF-Token', userBCsrf);
    expect(forbiddenDel.status).toBe(403);

    // User A can delete
    const delRes = await request(app)
      .delete(`/api/simulator/scenarios/${scenarioId}`)
      .set('Cookie', userACookies)
      .set('X-CSRF-Token', userACsrf);
    expect(delRes.status).toBe(200);

    const afterDel = await request(app)
      .get('/api/simulator/scenarios')
      .set('Cookie', userACookies);
    expect(afterDel.body.scenarios).toHaveLength(0);
  });
});
