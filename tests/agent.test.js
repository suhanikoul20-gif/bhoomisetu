const test = require('node:test');
const assert = require('node:assert/strict');
const { BS, runCase } = require('./helpers');

test('intent detection works in Kannada, Hindi and English', () => {
  const d = BS.agent.detectIntent;
  assert.equal(d('ನನ್ನ ತಂದೆಯ ಜಮೀನಿನ ಮೇಲೆ ಸಾಲ ಬೇಕು'), 'BORROW');
  assert.equal(d('ನನ್ನ ಪಾಲಿನ ಜಮೀನನ್ನು ಮಾರಾಟ ಮಾಡಬೇಕು'), 'SELL');
  assert.equal(d('ಜಮೀನನ್ನು ವಾರಸುದಾರರ ಹೆಸರಿಗೆ ಮಾಡಿಸಬೇಕು'), 'INHERIT');
  assert.equal(d('मुझे अपने पिता की ज़मीन पर लोन चाहिए'), 'BORROW');
  assert.equal(d('मुझे अपने हिस्से की ज़मीन बेचनी है'), 'SELL');
  assert.equal(d('I want to sell my share of the land'), 'SELL');
  assert.equal(d('hello there'), null);
});

test('Ramappa: finds 3 problems, recovers from a returned application, ends lender-ready', async () => {
  const { agent, io } = await runCase('ramappa', 'kn');
  const codes = agent.firstIssues.map((i) => i.code).sort();
  assert.deepEqual(codes, ['AREA_MISMATCH', 'DECEASED_OWNER', 'NAME_MISMATCH']);

  const app = agent.s.applications.find((a) => a.type === 'succession_mutation');
  assert.equal(app.status, 'approved');
  assert.ok(app.history.some((h) => h.status === 'Returned by office'), 'first attempt is returned');
  assert.equal(agent.s.appAttempts.succession_mutation, 2, 'agent re-submitted once');
  assert.ok(agent.plan.some((st) => st.kind === 'obtain_doc'), 'agent inserted a recovery step');

  assert.equal(agent.s.rtc.owners.length, 3, 'heirs now on the Pahani');
  assert.ok(agent.report.ready);
  assert.ok(agent.shared);
  assert.ok(agent.day > 30, 'case spans several simulated weeks');

  const v = agent.valuation;
  assert.equal(v.confidence, 'MEDIUM');
  assert.ok(v.clear.low > 15e5 && v.clear.high < 25e5, `range ${v.clear.low}–${v.clear.high}`);
  assert.ok(v.unlocked > 2e5, 'clean records unlock value');
  assert.ok(Math.abs(v.extentAcres - 4.15) < 1e-9, 'uses the smaller area while the re-survey is pending');

  // every message exists in Kannada and in English
  for (const m of io.said()) {
    assert.ok(m.text && m.en);
    assert.ok(!/\{\w+\}/.test(m.text), 'no unfilled placeholder: ' + m.text);
  }
});

test('Lakshmamma: clean records, short plan, high confidence', async () => {
  const { agent } = await runCase('lakshmamma', 'en');
  assert.equal(agent.firstIssues.length, 0);
  assert.equal(agent.plan.length, 7);
  assert.equal(agent.valuation.confidence, 'HIGH');
  assert.ok(agent.report.ready);
  assert.ok(agent.shared);
});

test('Shivanna: brother objects, agent refers to mediation and does not share', async () => {
  const { agent } = await runCase('shivanna', 'hi');
  assert.equal(agent.goal, 'SELL');
  assert.equal(agent.s.heirStatus.h2, 'object');
  assert.ok(agent.s.applications.some((a) => a.type === 'mediation_referral' && a.status === 'scheduled'));
  assert.ok(agent.s.todos.length === 1, 'loan closure added to the to-do list');
  assert.equal(agent.valuation.confidence, 'LOW');
  assert.equal(agent.report.ready, false);
  assert.equal(agent.shared, false);
  const share = agent.plan.find((s) => s.kind === 'share_report');
  assert.equal(share.status, 'blocked');
});

test('declining consent stops the agent before it reads any record', async () => {
  const { agent, io } = await runCase('ramappa', 'en', { decline: ['Read'] });
  assert.equal(agent.plan[0].status, 'declined');
  assert.ok(agent.plan.slice(1).every((s) => s.status === 'skipped'));
  assert.ok(!io.events.some((e) => e.type === 'trace' && /getRTC/.test(e.data.text)));
});

test('declining to share keeps the report private', async () => {
  const { agent } = await runCase('lakshmamma', 'en', { decline: ['Share'] });
  assert.equal(agent.shared, false);
  assert.ok(agent.report.ready);
});
