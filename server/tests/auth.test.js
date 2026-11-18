const request = require('supertest');
const app = require('../src/app');
const db = require('./helpers');

beforeAll(db.start);
afterEach(db.clear);
afterAll(db.stop);

const user = { name: 'Test', email: 'Test@Example.com', password: 'Password123!' };

describe('Auth API', () => {
  test('registers a user and returns a token (FR-01)', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('test@example.com');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('rejects duplicate email', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(409);
  });

  test('rejects a short password', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...user, password: '123' });
    expect(res.status).toBe(400);
  });

  test('logs in with correct credentials, rejects wrong ones (FR-02)', async () => {
    await request(app).post('/api/auth/register').send(user);
    const ok = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
    expect(ok.status).toBe(200);
    const bad = await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong-pass' });
    expect(bad.status).toBe(401);
  });

  test('protected route needs a token', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    const { body } = await request(app).post('/api/auth/register').send(user);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${body.token}`);
    expect(me.status).toBe(200);
  });
});

describe('Logout and password reset (FR-03, FR-04)', () => {
  const { getLastMessage } = require('../src/services/mailer');

  test('a token no longer works after logout', async () => {
    const { body } = await request(app).post('/api/auth/register').send(user);
    const h = { Authorization: `Bearer ${body.token}` };
    expect((await request(app).get('/api/auth/me').set(h)).status).toBe(200);
    expect((await request(app).post('/api/auth/logout').set(h)).status).toBe(204);
    expect((await request(app).get('/api/auth/me').set(h)).status).toBe(401);
  });

  test('reset link is e-mailed and sets a new password', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app).post('/api/auth/forgot-password').send({ email: user.email });
    expect(res.status).toBe(200);
    const token = getLastMessage().text.match(/reset=([a-f0-9]+)/)[1];

    const done = await request(app).post('/api/auth/reset-password').send({ token, password: 'NewPassword456!' });
    expect(done.status).toBe(200);
    const login = await request(app).post('/api/auth/login').send({ email: user.email, password: 'NewPassword456!' });
    expect(login.status).toBe(200);
    // the link works only once
    const again = await request(app).post('/api/auth/reset-password').send({ token, password: 'Another789!x' });
    expect(again.status).toBe(400);
  });

  test('unknown e-mail gets the same answer (no account probing)', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });
    expect(res.status).toBe(200);
  });
});

describe('Account settings', () => {
  test('updates the display name', async () => {
    const { body } = await request(app).post('/api/auth/register').send(user);
    const h = { Authorization: `Bearer ${body.token}` };
    const res = await request(app).put('/api/auth/me').set(h).send({ name: 'New Name' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('New Name');
    expect((await request(app).put('/api/auth/me').set(h).send({ name: '  ' })).status).toBe(400);
  });

  test('changes the display currency and rejects unknown ones', async () => {
    const { body } = await request(app).post('/api/auth/register').send(user);
    const h = { Authorization: `Bearer ${body.token}` };
    db.mockRates();
    expect(body.user.currency).toBe('EUR');
    const ok = await request(app).put('/api/auth/me').set(h).send({ currency: 'INR' });
    expect(ok.body.currency).toBe('INR');
    expect(ok.body.name).toBe('Test'); // name untouched
    expect((await request(app).put('/api/auth/me').set(h).send({ currency: 'XXX' })).status).toBe(400);
  });

  test('changes the password, keeps this session and ends old ones', async () => {
    const { body } = await request(app).post('/api/auth/register').send(user);
    const old = { Authorization: `Bearer ${body.token}` };

    const wrong = await request(app).post('/api/auth/change-password').set(old).send({ currentPassword: 'nope-nope', newPassword: 'BrandNew123!' });
    expect(wrong.status).toBe(400);

    const ok = await request(app).post('/api/auth/change-password').set(old).send({ currentPassword: user.password, newPassword: 'BrandNew123!' });
    expect(ok.status).toBe(200);
    expect((await request(app).get('/api/auth/me').set(old)).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set({ Authorization: `Bearer ${ok.body.token}` })).status).toBe(200);
    const login = await request(app).post('/api/auth/login').send({ email: user.email, password: 'BrandNew123!' });
    expect(login.status).toBe(200);
  });
});

describe('E-mail is the account ID and currencies are complete', () => {
  test('e-mail is case-insensitive and unique as the account ID', async () => {
    await request(app).post('/api/auth/register').send({ name: 'A', email: 'Mixed.Case@Example.com', password: 'Password123!' });
    const dup = await request(app).post('/api/auth/register').send({ name: 'B', email: 'mixed.case@example.com ', password: 'Password123!' });
    expect(dup.status).toBe(409);
    const login = await request(app).post('/api/auth/login').send({ email: 'MIXED.CASE@example.com', password: 'Password123!' });
    expect(login.status).toBe(200);
    expect(login.body.user.email).toBe('mixed.case@example.com');
  });

  test('lists all currencies and accepts any of them', async () => {
    const list = (await request(app).get('/api/currencies')).body;
    expect(list.length).toBeGreaterThan(100);
    expect(list.find((c) => c.code === 'INR').name).toBe('Indian Rupee');
    const { body } = await request(app).post('/api/auth/register').send(user);
    const h = { Authorization: `Bearer ${body.token}` };
    db.mockRates();
    expect((await request(app).put('/api/auth/me').set(h).send({ currency: 'NOK' })).status).toBe(200);
    expect((await request(app).put('/api/auth/me').set(h).send({ currency: 'QQQ' })).status).toBe(400);
  });
});

describe('Changing currency converts prices and budget', () => {
  const sub = { name: 'Netflix', category: 'Streaming', cost: 10, billingCycle: 'Monthly', nextRenewalDate: new Date(Date.now() + 25 * 864e5).toISOString() };
  async function setup() {
    const { body } = await request(app).post('/api/auth/register').send(user);
    const h = { Authorization: `Bearer ${body.token}` };
    await request(app).post('/api/subscriptions').set(h).send(sub);
    await request(app).put('/api/budget').set(h).send({ monthlyBudget: 100 });
    return h;
  }

  test('converts every price and the budget at the current rate', async () => {
    const h = await setup();
    db.mockRates(); // 1 EUR = 2 USD
    const res = await request(app).put('/api/auth/me').set(h).send({ currency: 'USD' });
    expect(res.status).toBe(200);
    expect(res.body.currency).toBe('USD');
    expect(res.body.monthlyBudget).toBe(200);
    expect(res.body.conversion.rate).toBe(2);
    const list = await request(app).get('/api/subscriptions').set(h);
    expect(list.body[0].cost).toBe(20);
    // converting between two non-EUR currencies uses the ratio of their rates
    const back = await request(app).put('/api/auth/me').set(h).send({ currency: 'INR' });
    expect(back.body.conversion.rate).toBe(50);
    expect((await request(app).get('/api/subscriptions').set(h)).body[0].cost).toBe(1000);
  });

  test('changes nothing when the exchange rates cannot be loaded', async () => {
    const h = await setup();
    db.mockRatesDown();
    const res = await request(app).put('/api/auth/me').set(h).send({ currency: 'USD' });
    expect(res.status).toBe(503);
    expect((await request(app).get('/api/auth/me').set(h)).body.currency).toBe('EUR');
    expect((await request(app).get('/api/subscriptions').set(h)).body[0].cost).toBe(10);
  });

  test('renaming does not trigger a conversion', async () => {
    const h = await setup();
    const res = await request(app).put('/api/auth/me').set(h).send({ name: 'Renamed' });
    expect(res.body.conversion).toBe(null);
    expect((await request(app).get('/api/subscriptions').set(h)).body[0].cost).toBe(10);
  });
});
