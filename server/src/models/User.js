const mongoose = require('mongoose');
const { CURRENCIES } = require('../utils/money');

// Domain model: User (1) --- (0..*) Subscription, (0..*) Notification
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    // The e-mail address is the account ID: unique, stored lower-case, used to log in.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    monthlyBudget: { type: Number, default: 0, min: 0 }, // FR-12 (0 = no limit set)
    currency: { type: String, enum: CURRENCIES, default: 'EUR' }, // display currency; changing it converts the stored amounts (see authService.updateProfile)
    tokenVersion: { type: Number, default: 0 }, // incremented on logout / password change (FR-03)
    resetTokenHash: { type: String },
    resetTokenExpires: { type: Date },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function () {
  return { id: this._id, name: this.name, email: this.email, monthlyBudget: this.monthlyBudget, currency: this.currency };
};

module.exports = mongoose.model('User', userSchema);
