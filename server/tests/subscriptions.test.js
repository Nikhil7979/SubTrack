const request = require('supertest');
const app = require('../src/app');
const db = require('./helpers');

beforeAll(db.start);
afterEach(db.clear);
afterAll(db.stop);

async function login(email = 'a@example.com') {
  const { body } = await request(app)
    .post('/api/auth/register')
    .send({ name: 'A', email, password: 'Password123!' });
  return { Authorization: `Bearer ${body.token}` };
}
const soon = (days) => new Date(Date.now() + days * 24 * 3600 * 1000).toISOString();
const sample = { name: 'Netflix', category: 'Streaming', cost: 12, billingCycle: 'Monthly', nextRenewalDate: soon(5) };

describe('Subscription API', () => {
  test('requires authentication', async () => {
    expect((await request(app).get('/api/subscriptions')).status).toBe(401);
  });

  test('creates, lists, edits and deletes a subscription (FR-05 to FR-08)', async () => {
    const h = await login();
    const created = await request(app).post('/api/subscriptions').set(h).send(sample);
    expect(created.status).toBe(201);
    const id = created.body._id;

    const list = await request(app).get('/api/subscriptions').set(h);
    expect(list.body).toHaveLength(1);

    const upd = await request(app).put(`/api/subscriptions/${id}`).set(h).send({ cost: 15 });
    expect(upd.body.cost).toBe(15);

    expect((await request(app).delete(`/api/subscriptions/${id}`).set(h)).status).toBe(204);
    expect((await request(app).get(`/api/subscriptions/${id}`).set(h)).status).toBe(404);
  });

  test('validates input', async () => {
    const h = await login();
    const res = await request(app).post('/api/subscriptions').set(h).send({ name: '', cost: -1 });
    expect(res.status).toBe(400);
  });

  test("a user cannot access another user's subscription", async () => {
    const a = await login('a@example.com');
    const b = await login('b@example.com');
    const { body } = await request(app).post('/api/subscriptions').set(a).send(sample);
    expect((await request(app).get(`/api/subscriptions/${body._id}`).set(b)).status).toBe(404);
    expect((await request(app).delete(`/api/subscriptions/${body._id}`).set(b)).status).toBe(404);
  });

  test('filters by search text and category', async () => {
    const h = await login();
    await request(app).post('/api/subscriptions').set(h).send(sample);
    await request(app).post('/api/subscriptions').set(h).send({ ...sample, name: 'Gym', category: 'Fitness' });
    const r1 = await request(app).get('/api/subscriptions?search=gy').set(h);
    expect(r1.body).toHaveLength(1);
    const r2 = await request(app).get('/api/subscriptions?category=Streaming').set(h);
    expect(r2.body).toHaveLength(1);
  });

  test('summary normalises yearly/quarterly costs to monthly and ignores cancelled', async () => {
    const h = await login();
    await request(app).post('/api/subscriptions').set(h).send({ ...sample, cost: 10 });
    await request(app).post('/api/subscriptions').set(h).send({ ...sample, name: 'Yearly', cost: 120, billingCycle: 'Yearly' });
    await request(app).post('/api/subscriptions').set(h).send({ ...sample, name: 'Old', cost: 99, status: 'Cancelled' });
    const res = await request(app).get('/api/subscriptions/summary').set(h);
    expect(res.body.activeCount).toBe(2);
    expect(res.body.monthlyTotal).toBe(20);
    expect(res.body.yearlyTotal).toBe(240);
    expect(res.body.upcomingRenewals).toHaveLength(2);
  });
});
