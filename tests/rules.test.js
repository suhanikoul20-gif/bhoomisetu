const test = require('node:test');
const assert = require('node:assert/strict');
const { BS } = require('./helpers');

const fresh = (id) => {
  const c = BS.util.clone(BS.data.cases[id]);
  return { rtc: c.rtc, mutations: c.mutations, ec: c.ec, survey: c.survey, deaths: c.deaths, family: c.family, heirStatus: {}, resolved: {} };
};

test('a misspelled deceased owner is caught as two problems', () => {
  const codes = BS.rules.detectIssues(fresh('ramappa'), 'BORROW').map((i) => i.code);
  assert.ok(codes.includes('DECEASED_OWNER'));
  assert.ok(codes.includes('NAME_MISMATCH'));
});

test('area mismatch is a warning for a loan but a blocker for a sale', () => {
  const borrow = BS.rules.detectIssues(fresh('ramappa'), 'BORROW').find((i) => i.code === 'AREA_MISMATCH');
  const sell = BS.rules.detectIssues(fresh('ramappa'), 'SELL').find((i) => i.code === 'AREA_MISMATCH');
  assert.equal(borrow.severity, 'warning');
  assert.equal(sell.severity, 'blocker');
});

test('clean records produce no problems', () => {
  assert.equal(BS.rules.detectIssues(fresh('lakshmamma'), 'BORROW').length, 0);
});

test('joint land, an active loan and an objection are all reported for a sale', () => {
  const s = fresh('shivanna');
  s.heirStatus = { h2: 'object' };
  const codes = BS.rules.detectIssues(s, 'SELL').map((i) => i.code).sort();
  assert.deepEqual(codes, ['AREA_MISMATCH', 'ENCUMBRANCE', 'HEIR_DISPUTE', 'NO_PARTITION']);
});

test('resolved problems are not reported again', () => {
  const s = fresh('ramappa');
  s.resolved = { DECEASED_OWNER: true, NAME_MISMATCH: true };
  const codes = BS.rules.detectIssues(s, 'BORROW').map((i) => i.code);
  assert.ok(!codes.includes('DECEASED_OWNER'));
});
