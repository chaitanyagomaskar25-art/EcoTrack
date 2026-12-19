import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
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
  tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ecotrack-ai-mongo-'));
  mongodProcess = spawn('mongod', [
    '--dbpath',
    tempDbDir,
    '--port',
    String(port),
    '--bind_ip',
    '127.0.0.1',
    '--quiet',
  ]);

  const uri = `mongodb://127.0.0.1:${port}/ecotrack_ai_test`;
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

describe('AI Eco Coach API', () => {
  let authCookies = [];
  let csrfToken = '';

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-12345';
    if (process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI);
    } else {
      await startTempMongod(27023);
    }
  }, 20000);

  beforeEach(async () => {
    delete process.env.AI_API_KEY;
    await User.deleteMany({});
    await Activity.deleteMany({});
    await EmissionFactor.deleteMany({});
    await seedDemoEmissionFactors();

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Private User Name',
      email: 'private-pii@ecotrack.dev',
      password: 'Password123!',
    });
    authCookies = reg.headers['set-cookie'];
    csrfToken = extractCookies(authCookies).ecotrack_csrf;

    await request(app)
      .post('/api/activities')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        category: 'transportation',
        activityType: 'car',
        quantity: 100,
        inputUnit: 'km',
      });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.AI_API_KEY;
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

  it('1. uses rule-based fallback when AI_API_KEY is not configured', async () => {
    const recRes = await request(app)
      .post('/api/ai/recommendations')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken);

    expect(recRes.status).toBe(200);
    expect(recRes.body.source).toBe('rule_based_fallback');
    expect(recRes.body.highImpactCategory).toBe('transportation');
    expect(recRes.body.recommendations).toHaveLength(3);
    expect(recRes.body.disclaimer).toMatch(/advisory/i);

    const chatRes = await request(app)
      .post('/api/ai/chat')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({ message: 'Explain my data breakdown' });

    expect(chatRes.status).toBe(200);
    expect(chatRes.body.source).toBe('rule_based_fallback');
    expect(chatRes.body.reply).toContain('17.1 kg CO₂e');
  });

  it('2. calls configured LLM provider without PII and falls back on provider error', async () => {
    process.env.AI_API_KEY = 'sk-test-secret-key';

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                summary: 'AI summary for transportation-heavy profile.',
                recommendations: [
                  {
                    title: 'Try rail twice a week',
                    category: 'transportation',
                    action: 'Model a rail commute in the simulator.',
                    weeklyHabit: 'Take rail on Tuesdays and Thursdays.',
                  },
                ],
              }),
            },
          },
        ],
      }),
    });

    const recRes = await request(app)
      .post('/api/ai/recommendations')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken);

    expect(recRes.status).toBe(200);
    expect(recRes.body.source).toBe('ai');
    expect(recRes.body.recommendations[0].title).toBe('Try rail twice a week');

    const [, fetchInit] = fetchSpy.mock.calls[0];
    expect(fetchInit.headers.Authorization).toBe('Bearer sk-test-secret-key');
    expect(fetchInit.body).not.toContain('private-pii@ecotrack.dev');
    expect(fetchInit.body).not.toContain('Private User Name');

    // Simulate provider failure -> graceful fallback
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 503,
    });

    const fallbackChat = await request(app)
      .post('/api/ai/chat')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({ message: 'How can I cut emissions?' });

    expect(fallbackChat.status).toBe(200);
    expect(fallbackChat.body.source).toBe('rule_based_fallback');
  });

  it('3. rejects unauthenticated requests and empty chat messages', async () => {
    const unauth = await request(app)
      .post('/api/ai/chat')
      .send({ message: 'Hello' });
    expect(unauth.status).toBe(401);

    const emptyMsg = await request(app)
      .post('/api/ai/chat')
      .set('Cookie', authCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({ message: '   ' });
    expect(emptyMsg.status).toBe(400);
  });
});
