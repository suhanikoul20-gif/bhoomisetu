// Loads the browser files into Node (they attach to globalThis.BS) and
// gives tests a fake `io` that approves everything and skips waiting.
const path = require('path');
const files = ['core', 'data', 'i18n', 'valuation', 'rules', 'report', 'agent'];
for (const f of files) require(path.join(__dirname, '..', 'src', f + '.js'));
const BS = globalThis.BS;

function fakeIO(opts = {}) {
  const events = [];
  const decline = new Set(opts.decline || []);
  return {
    events,
    said: () => events.filter((e) => e.type === 'say').map((e) => e.data),
    emit(type, data) { events.push({ type, data }); },
    async approve(req) { events.push({ type: 'approval', data: req }); return !decline.has(req.title.split(' ')[0]); },
    async wait() {},
    async pause() {},
  };
}

async function runCase(id, lang = 'en', opts = {}) {
  const io = fakeIO(opts);
  const agent = new BS.agent.Agent({ caseData: BS.data.cases[id], lang, io });
  await agent.hear(opts.text || BS.data.cases[id].sample[lang]);
  return { agent, io };
}

module.exports = { BS, fakeIO, runCase };
