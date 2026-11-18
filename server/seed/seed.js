// Seeds demo data. Default: 1 demo user + 10 subscriptions.
// Load test for NFR-09:  node seed/seed.js --users 100 --per-user 10
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Subscription = require('../src/models/Subscription');

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? Number(process.argv[i + 1]) : def;
};
const users = arg('users', 1);
const perUser = arg('per-user', 10);

const catalogue = [
  ['Netflix Premium', 'Streaming', 13.99, 'Monthly'],
  ['Spotify Family', 'Streaming', 17.99, 'Monthly'],
  ['Google One (2TB)', 'Cloud Storage', 9.99, 'Monthly'],
  ['Adobe Creative Cloud', 'Productivity', 59.99, 'Monthly'],
  ['Microsoft 365', 'Productivity', 99, 'Yearly'],
  ['Gym Membership', 'Fitness', 29.9, 'Monthly'],
  ['Amazon Prime', 'Shopping', 89.9, 'Yearly'],
  ['iCloud+', 'Cloud Storage', 2.99, 'Monthly'],
  ['Duolingo Plus', 'Education', 12.99, 'Monthly'],
  ['Newspaper Digital', 'News', 35, 'Quarterly'],
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/subtrack');
  const passwordHash = await bcrypt.hash('Password123!', 10);
  for (let u = 1; u <= users; u++) {
    const email = users === 1 ? 'demo@subtrack.test' : `user${u}@subtrack.test`;
    await User.deleteOne({ email });
    const user = await User.create({ name: `Demo User ${u}`, email, passwordHash, monthlyBudget: 150 });
    await Subscription.deleteMany({ userId: user._id });
    const docs = Array.from({ length: perUser }, (_, i) => {
      const [name, category, cost, billingCycle] = catalogue[i % catalogue.length];
      const next = new Date(Date.now() + (3 + i * 4) * 24 * 3600 * 1000);
      return { userId: user._id, name, category, cost, billingCycle, nextRenewalDate: next };
    });
    await Subscription.insertMany(docs);
  }
  console.log(`Seeded ${users} user(s) x ${perUser} subscriptions. Login: demo@subtrack.test / Password123!`);
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
