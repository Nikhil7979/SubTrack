const { round2 } = require('./money');

// FR-13: notify at 90 % ("warning") and 100 % ("exceeded") of the monthly budget.
const WARNING_AT = 90;
const EXCEEDED_AT = 100;

function budgetStatus(spend, limit) {
  if (!limit || limit <= 0) {
    return { limit: 0, spend: round2(spend), percent: 0, level: 'none' };
  }
  const percent = round2((spend / limit) * 100);
  let level = 'ok';
  if (percent >= EXCEEDED_AT) level = 'exceeded';
  else if (percent >= WARNING_AT) level = 'warning';
  return { limit, spend: round2(spend), percent, level };
}

module.exports = { budgetStatus, WARNING_AT, EXCEEDED_AT };
