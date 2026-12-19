import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('API Health & Error Handling', () => {
  it('GET /api/health returns 200 and service status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('ecotrack-api');
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toHaveProperty('status');
    expect(res.body).toHaveProperty('timestamp');
  });

  it('returns 404 JSON for unknown routes via centralized error handler', async () => {
    const res = await request(app).get('/api/non-existent-route');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Route not found');
  });
});
