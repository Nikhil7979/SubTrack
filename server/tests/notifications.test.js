const request = require('supertest');
const app = require('../src/app');
const db = require('./helpers');
const { getLastMessage } = require('../src/services/mailer');

beforeAll(db.start);
afterEach(db.clear);
afterAll(db.stop);

async function login() {
  const { body } = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Nik', email: 'nik@example.com', password: 'Password123!' });
  return { Authorization: `Bearer ${body.token}` };
}
const inDays = (n) => new Date(Date.now() + n * 24 * 3600 * 1000).toISOString();
const sub = (over) => ({ name: 'Netflix', category: 'Streaming', cost: 10, billingCycle: 'Monthly', nextRenewalDate: inDays(2), reminderLeadDays: 3, ...over });

describe('Renewal reminders (FR-10, FR-11)', () => {
  test('creates one notification and e-mail when a renewal is within the lead time', async () => {
    const h = await login();
    await request(app).post('/api/subscriptions').set(h).send(sub());
    const r1 = await request(app).post('/api/notifications/check').set(h);
    expect(r1.body.created).toBe(1);
    expect(getLastMessage().to).toBe('nik@example.com');
    expect(getLastMessage().subject).toMatch(/Netflix/);

    const r2 = await request(app).post('/api/notifications/check').set(h); // no duplicate
    expect(r2.body.created).toBe(0);
    const list = await request(app).get('/api/notifications').set(h);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].emailSent).toBe(true);
  });

  test('no reminder when the renewal is further away than the lead time', async () => {
    const h = await login();
    await request(app).post('/api/subscriptions').set(h).send(sub({ nextRenewalDate: inDays(20) }));
    const r = await request(app).post('/api/notifications/check').set(h);
    expect(r.body.created).toBe(0);
  });

  test('a notification can be marked as read', async () => {
    const h = await login();
    await request(app).post('/api/subscriptions').set(h).send(sub());
    await request(app).post('/api/notifications/check').set(h);
    const [n] = (await request(app).get('/api/notifications').set(h)).body;
    const res = await request(app).put(`/api/notifications/${n._id}/read`).set(h);
    expect(res.body.read).toBe(true);
  });
});

describe('Currency in notifications', () => {
  test('uses the account currency in the message', async () => {
    const h = await login();
    require('./helpers').mockRates();
    await request(app).put('/api/auth/me').set(h).send({ currency: 'GBP' });
    await request(app).post('/api/subscriptions').set(h).send(sub({ cost: 12.5 }));
    await request(app).post('/api/notifications/check').set(h);
    expect(getLastMessage().text).toMatch(/£12\.50/);
  });
});

describe('Budget (FR-12, FR-13)', () => {
  test('saves the limit and reports the status', async () => {
    const h = await login();
    await request(app).post('/api/subscriptions').set(h).send(sub({ nextRenewalDate: inDays(25) }));
    const res = await request(app).put('/api/budget').set(h).send({ monthlyBudget: 100 });
    expect(res.status).toBe(200);
    expect(res.body.percent).toBe(10);
    expect(res.body.level).toBe('ok');
  });

  test('warns at 90 % and again at 100 %, each only once per month', async () => {
    const h = await login();
    await request(app).post('/api/subscriptions').set(h).send(sub({ cost: 9, nextRenewalDate: inDays(25) }));
    await request(app).put('/api/budget').set(h).send({ monthlyBudget: 10 }); // 90 %
    let list = (await request(app).get('/api/notifications').set(h)).body;
    expect(list.map((n) => n.type)).toEqual(['budget-warning']);

    await request(app).post('/api/subscriptions').set(h).send(sub({ name: 'Spotify', cost: 5, nextRenewalDate: inDays(25) }));
    await request(app).post('/api/notifications/check').set(h); // now 140 %
    await request(app).post('/api/notifications/check').set(h); // no duplicate
    list = (await request(app).get('/api/notifications').set(h)).body;
    expect(list.map((n) => n.type).sort()).toEqual(['budget-exceeded', 'budget-warning']);
  });

  test('rejects a negative budget', async () => {
    const h = await login();
    expect((await request(app).put('/api/budget').set(h).send({ monthlyBudget: -5 })).status).toBe(400);
  });
});

describe('Analytics (FR-14)', () => {
  test('groups the monthly cost by category', async () => {
    const h = await login();
    await request(app).post('/api/subscriptions').set(h).send(sub({ cost: 10, nextRenewalDate: inDays(25) }));
    await request(app).post('/api/subscriptions').set(h).send(sub({ name: 'Gym', category: 'Fitness', cost: 120, billingCycle: 'Yearly', nextRenewalDate: inDays(25) }));
    const res = await request(app).get('/api/subscriptions/analytics').set(h);
    expect(res.body.monthlyTotal).toBe(20);
    expect(res.body.byCategory).toEqual([{ category: 'Streaming', monthly: 10 }, { category: 'Fitness', monthly: 10 }]);
  });
});
