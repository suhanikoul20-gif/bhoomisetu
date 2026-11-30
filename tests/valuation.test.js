const test = require('node:test');
const assert = require('node:assert/strict');
const { BS } = require('./helpers');

const subject = { irrigation: 'borewell', roadKm: 1, netIncomePerAcre: 40000 };
const comp = (over) => Object.assign({ id: 'X', village: 'V', km: 1, monthsAgo: 6, acres: 2, pricePerAcre: 500000, irrigation: 'borewell', roadKm: 1 }, over);

test('always returns a range with the upside smaller than the downside', () => {
  const v = BS.valuation.estimate({ subject, market: { guidancePerAcre: 300000, comps: [comp(), comp({ pricePerAcre: 520000 }), comp({ pricePerAcre: 480000 })] }, extentAcres: 2 });
  assert.ok(v.clear.low < v.clear.mid && v.clear.mid < v.clear.high);
  assert.ok(v.clear.high - v.clear.mid < v.clear.mid - v.clear.low, 'conservative skew');
});

test('fewer and more scattered sales lower confidence and widen the range', () => {
  const many = Array.from({ length: 8 }, (_, i) => comp({ id: 'S' + i, pricePerAcre: 500000 + i * 5000 }));
  const tight = BS.valuation.estimate({ subject, market: { guidancePerAcre: 300000, comps: many }, extentAcres: 2 });
  const sparse = BS.valuation.estimate({ subject, market: { guidancePerAcre: 300000, comps: [comp(), comp({ pricePerAcre: 800000 })] }, extentAcres: 2 });
  assert.equal(tight.confidence, 'HIGH');
  assert.equal(sparse.confidence, 'LOW');
  assert.ok(sparse.halfWidth > tight.halfWidth);
});

test('irrigation adjusts comparable sales', () => {
  const c = BS.valuation.adjustComp(subject, comp({ irrigation: 'rainfed' }));
  assert.ok(c.adjusted > c.pricePerAcre, 'a rainfed sale is adjusted up for a borewell plot');
});

test('unclear records reduce today’s value and loans are deducted', () => {
  const market = { guidancePerAcre: 300000, comps: [comp(), comp({ pricePerAcre: 510000 })] };
  const clean = BS.valuation.estimate({ subject, market, extentAcres: 2 });
  const messy = BS.valuation.estimate({ subject, market, extentAcres: 2, issuesToday: ['DECEASED_OWNER', 'NAME_MISMATCH'], encumbrance: 100000 });
  assert.ok(messy.today.mid < clean.today.mid - 100000);
  assert.ok(messy.unlocked > 0);
  assert.equal(Math.round(messy.clear.mid), Math.round(clean.clear.mid - 100000));
});
