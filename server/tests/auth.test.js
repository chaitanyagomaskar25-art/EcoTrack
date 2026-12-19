import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import RevokedToken from '../src/models/RevokedToken.js';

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
  tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ecotrack-test-mongo-'));
  mongodProcess = spawn('mongod', [
    '--dbpath',
    tempDbDir,
    '--port',
    String(port),
    '--bind_ip',
    '127.0.0.1',
    '--quiet',
  ]);

  const uri = `mongodb://127.0.0.1:${port}/ecotrack_test`;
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

describe('Authentication & Profile API', () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-12345';
    if (process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI);
    } else {
      await startTempMongod(27018);
    }
  }, 20000);

  beforeEach(async () => {
    await User.deleteMany({});
    await RevokedToken.deleteMany({});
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

  const sampleUser = {
    name: 'Avery Green',
    email: 'avery@ecotrack.dev',
    password: 'StrongPassword123!',
    accountType: 'household',
    location: { country: 'USA', region: 'CA', city: 'Oakland' },
  };

  it('1. registers a user, sets HttpOnly cookie, and never exposes passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send(sampleUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe(sampleUser.email);
    expect(res.body.user.name).toBe(sampleUser.name);
    expect(res.body.user.passwordHash).toBeUndefined();

    const setCookie = res.headers['set-cookie'] || [];
    const cookies = extractCookies(setCookie);
    expect(cookies.ecotrack_token).toBeDefined();
    expect(cookies.ecotrack_csrf).toBeDefined();
    expect(setCookie.some((c) => c.includes('ecotrack_token=') && c.includes('HttpOnly'))).toBe(true);
  });

  it('2. rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);
    const dupRes = await request(app).post('/api/auth/register').send(sampleUser);

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.success).toBe(false);
    expect(dupRes.body.message).toMatch(/already exists/i);
  });

  it('3. logs in with correct credentials', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);

    const res = await request(app).post('/api/auth/login').send({
      email: sampleUser.email,
      password: sampleUser.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe(sampleUser.email);
    expect(res.body.user.passwordHash).toBeUndefined();
    const cookies = extractCookies(res.headers['set-cookie']);
    expect(cookies.ecotrack_token).toBeDefined();
  });

  it('4. rejects incorrect credentials with 401', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);

    const wrongPass = await request(app).post('/api/auth/login').send({
      email: sampleUser.email,
      password: 'WrongPassword!',
    });
    expect(wrongPass.status).toBe(401);
    expect(wrongPass.body.success).toBe(false);

    const unknownEmail = await request(app).post('/api/auth/login').send({
      email: 'nobody@ecotrack.dev',
      password: sampleUser.password,
    });
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body.success).toBe(false);
  });

  it('5. accesses protected /api/auth/me and updates profile via PATCH /api/users/profile', async () => {
    const regRes = await request(app).post('/api/auth/register').send(sampleUser);
    const rawCookies = regRes.headers['set-cookie'];
    const cookies = extractCookies(rawCookies);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', rawCookies);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe(sampleUser.email);

    const patchRes = await request(app)
      .patch('/api/users/profile')
      .set('Cookie', rawCookies)
      .set('X-CSRF-Token', cookies.ecotrack_csrf)
      .send({
        name: 'Avery Updated',
        accountType: 'business',
        location: { country: 'Canada', region: 'BC', city: 'Vancouver' },
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.user.name).toBe('Avery Updated');
    expect(patchRes.body.user.accountType).toBe('business');
    expect(patchRes.body.user.location.city).toBe('Vancouver');
  });

  it('6. rejects unauthorized requests and missing CSRF tokens', async () => {
    const unauthMe = await request(app).get('/api/auth/me');
    expect(unauthMe.status).toBe(401);

    const regRes = await request(app).post('/api/auth/register').send(sampleUser);
    const rawCookies = regRes.headers['set-cookie'];

    const missingCsrf = await request(app)
      .patch('/api/users/profile')
      .set('Cookie', rawCookies)
      .send({ name: 'No CSRF' });

    expect(missingCsrf.status).toBe(403);
  });

  it('7. logs out and invalidates the session even if the old cookie is replayed', async () => {
    const regRes = await request(app).post('/api/auth/register').send(sampleUser);
    const rawCookies = regRes.headers['set-cookie'];
    const cookies = extractCookies(rawCookies);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', rawCookies)
      .set('X-CSRF-Token', cookies.ecotrack_csrf);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);

    // Replay the old cookie to verify server-side jti revocation
    const replayRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`ecotrack_token=${cookies.ecotrack_token}`]);

    expect(replayRes.status).toBe(401);
    expect(replayRes.body.message).toMatch(/invalidated/i);
  });
});
