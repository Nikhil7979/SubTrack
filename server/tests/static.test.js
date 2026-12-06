// The server also delivers the built client (single-container deployment).
const fs = require('fs');
const os = require('os');
const path = require('path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'subtrack-dist-'));
fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><title>SubTrack</title>');
process.env.CLIENT_DIST = dir;
process.env.JWT_SECRET = 'test-secret';

const request = require('supertest');
const app = require('../src/app');

describe('Static client delivery', () => {
  test('serves index.html at /', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('SubTrack');
  });
  test('falls back to index.html for client-side routes', async () => {
    const res = await request(app).get('/some/page');
    expect(res.status).toBe(200);
    expect(res.text).toContain('<title>SubTrack</title>');
  });
  test('keeps unknown /api paths as JSON 404', async () => {
    const res = await request(app).get('/api/nothing-here');
    expect(res.status).toBe(404);
  });
  test('health check answers ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.body.status).toBe('ok');
  });
});
