const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod;
process.env.JWT_SECRET = 'test-secret';
process.env.NODE_ENV = 'test';

exports.start = async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
};
exports.clear = async () => {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
};
exports.stop = async () => {
  await mongoose.disconnect();
  await mongod.stop();
};

// Replaces the exchange-rate download with fixed rates (units per EUR) so tests need no internet.
exports.mockRates = (rates = { EUR: 1, USD: 2, GBP: 0.8, INR: 100, NOK: 10 }) => {
  require('../src/services/exchangeService').resetCache();
  global.fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({ result: 'success', rates, time_last_update_unix: 1790000000 }),
  }));
};
exports.mockRatesDown = () => {
  require('../src/services/exchangeService').resetCache();
  global.fetch = jest.fn(async () => { throw new Error('offline'); });
};
