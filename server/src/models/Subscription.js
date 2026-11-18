const mongoose = require('mongoose');

const CYCLES = ['Monthly', 'Quarterly', 'Yearly'];
const STATUSES = ['Active', 'Paused', 'Cancelled'];

const subscriptionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, // NFR-09
    name: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, default: 'Other', trim: true, maxlength: 50 },
    cost: { type: Number, required: true, min: 0 },
    billingCycle: { type: String, enum: CYCLES, default: 'Monthly' },
    nextRenewalDate: { type: Date, required: true },
    status: { type: String, enum: STATUSES, default: 'Active' },
    reminderLeadDays: { type: Number, default: 3, min: 0, max: 60 },
  },
  { timestamps: true }
);

subscriptionSchema.index({ userId: 1, nextRenewalDate: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);
module.exports.CYCLES = CYCLES;
module.exports.STATUSES = STATUSES;
