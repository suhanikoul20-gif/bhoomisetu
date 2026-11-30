/* BhoomiSetu – the Land Trust Report: one file a family can show a lender,
 * a buyer or an office. Printable; every number says where it came from. */
(function (g) {
  'use strict';
  const BS = (g.BS = g.BS || {});
  const U = BS.util;
  const R = BS.rules;

  const GOAL_LABEL = { BORROW: 'Loan against land', SELL: 'Sale', INHERIT: 'Transfer to heirs' };
  const REPORT_TITLE = { BORROW: 'Land Trust Report – lender file', SELL: 'Land Trust Report – buyer title summary', INHERIT: 'Land Trust Report – succession file' };

  function issueStatus(agent, code) {
    const s = agent.s;
    if (s.resolved[code]) return { label: 'Resolved', tone: 'ok' };
    if (code === 'AREA_MISMATCH' && s.inProgress.survey_request) return { label: 'Re-survey on ' + s.inProgress.survey_request + '; smaller area used meanwhile', tone: 'warn' };
    if (code === 'HEIR_DISPUTE' && s.inProgress.mediation_referral) return { label: 'Free mediation on ' + s.inProgress.mediation_referral, tone: 'bad' };
    if (code === 'ENCUMBRANCE') return { label: agent.goal === 'SELL' ? 'Open – loan closure on the family’s to-do list' : 'Disclosed to the lender; deducted from value', tone: agent.goal === 'SELL' ? 'bad' : 'warn' };
    if (code === 'JOINT_OWNERS') {
      const all = s.family.members.every((m) => s.heirStatus[m.id] === 'consent');
      return all ? { label: 'Handled – every co-owner has consented', tone: 'ok' } : { label: 'Open – needs every co-owner', tone: 'warn' };
    }
    if (code === 'NO_PARTITION') return { label: 'Open – needs every co-owner’s agreement', tone: 'bad' };
    return { label: 'Open', tone: 'bad' };
  }

  function build(agent, ready, blockers) {
    const s = agent.s;
    const base = agent.base;
    const v = agent.valuation;
    const ext = agent.extentForValuation();
    const seen = new Map();
    for (const i of (agent.firstIssues || []).concat(agent.issues)) if (!seen.has(i.code)) seen.set(i.code, i);
    const issues = Array.from(seen.values()).map((i) => ({ code: i.code, label: i.info.label, severity: i.severity, evidence: i.evidence, fix: i.fix, status: issueStatus(agent, i.code) }));

    return {
      id: 'LTR-' + base.land.survey.replace(/\W/g, '') + '-' + String(1200 + agent.day),
      caseId: base.id,
      goal: agent.goal,
      goalLabel: GOAL_LABEL[agent.goal],
      title: REPORT_TITLE[agent.goal],
      generated: U.fmtDay(agent.day),
      day: agent.day,
      ready,
      blockers: blockers.map((b) => ({ code: b.code, label: b.info.label })).concat(s.blocked && !blockers.some((b) => b.code === 'HEIR_DISPUTE') ? [{ code: 'CONSENT', label: 'Family consent missing' }] : []),
      farmer: agent.applicant.name,
      land: U.clone(base.land),
      extent: { rtc: U.fmtExtent(s.rtc.extent), survey: U.fmtExtent(s.survey.extent), used: U.fmtExtent(ext.acres), note: ext.note },
      landType: s.rtc.landType,
      crops: U.clone(s.rtc.crops),
      owners: U.clone(s.rtc.owners),
      family: s.family.members.map((m) => ({ name: m.name, relation: m.relation, share: m.share, lives: m.lives, consent: s.heirStatus[m.id] })),
      records: [
        { name: 'Pahani (RTC)', source: BS.data.SOURCES.rtc, result: `${s.rtc.owners.length} owner(s), ${U.fmtExtent(s.rtc.extent)}` },
        { name: 'Mutation register', source: BS.data.SOURCES.mutation, result: `${s.mutations.length} entries, latest ${s.mutations[s.mutations.length - 1].mr}` },
        { name: 'Encumbrance certificate', source: BS.data.SOURCES.ec, result: `${s.ec.entries.filter((e) => /^active/i.test(e.status)).length} active of ${s.ec.entries.length}` },
        { name: 'Survey sketch', source: BS.data.SOURCES.survey, result: U.fmtExtent(s.survey.extent) },
        { name: 'Death records', source: BS.data.SOURCES.deaths, result: s.deaths.map((d) => d.name).join(', ') },
        { name: 'Family tree', source: BS.data.SOURCES.family, result: `${s.family.members.length} member(s)` },
      ],
      issues,
      applications: U.clone(s.applications),
      valuation: v && {
        low: v.clear.low, high: v.clear.high, mid: v.clear.mid, confidence: v.confidence,
        lenderSafe: ready ? v.clear.low : v.today.low,
        todayLow: v.today.low, todayHigh: v.today.high, unlocked: v.unlocked, titleDiscount: v.titleDiscount,
        perAcre: v.perAcre, n: v.n, cv: v.cv, reasons: v.reasons.slice(),
        comps: v.comps.map((c) => ({ id: c.id, village: c.village, km: c.km, monthsAgo: c.monthsAgo, acres: c.acres, pricePerAcre: c.pricePerAcre, irrigation: c.irrigation, adjusted: c.adjusted, weight: c.weight })),
      },
      consents: U.clone(s.consents),
      todos: U.clone(s.todos),
      disclaimer: R.DISCLAIMER + ' All data in this prototype is synthetic.',
    };
  }

  const esc = (x) => U.escape(x == null ? '' : x);

  function html(r) {
    if (!r) return '<p class="muted">The report appears here once the agent builds it.</p>';
    const v = r.valuation;
    const tone = { ok: 'ok', warn: 'warn', bad: 'bad' };
    return `
<article class="ltr" aria-label="${esc(r.title)}">
  <header class="ltr-head">
    <div>
      <p class="ltr-eyebrow">BhoomiSetu · ${esc(r.title)}</p>
      <h3 class="ltr-id">${esc(r.id)}</h3>
      <p class="muted">Generated ${esc(r.generated)} (simulated case clock) · Goal: ${esc(r.goalLabel)}</p>
    </div>
    <p class="badge ${r.ready ? 'ok' : 'bad'}">${r.ready ? 'Ready to share' : 'Not ready'}</p>
  </header>
  <p class="synthetic">Synthetic demo data – not a real land record</p>

  <section class="ltr-grid">
    <div class="ltr-box"><p class="k">Applicant</p><p class="v">${esc(r.farmer)}</p></div>
    <div class="ltr-box"><p class="k">Location</p><p class="v">${esc(r.land.village)}, ${esc(r.land.hobli)} hobli, ${esc(r.land.taluk)} taluk, ${esc(r.land.district)}</p></div>
    <div class="ltr-box"><p class="k">Survey no.</p><p class="v">${esc(r.land.survey)}</p></div>
    <div class="ltr-box"><p class="k">Area</p><p class="v">${esc(r.extent.used)}</p><p class="muted small">Pahani ${esc(r.extent.rtc)} · sketch ${esc(r.extent.survey)}</p></div>
  </section>

  ${v ? `<section class="ltr-value">
    <div><p class="k">Likely value (clean records)</p><p class="big">${U.fmtLakh(v.low)} – ${U.fmtLakh(v.high)}</p><p class="muted small">${esc(v.confidence[0] + v.confidence.slice(1).toLowerCase())} confidence · ${v.n} comparable sale(s) · spread ${(v.cv * 100).toFixed(0)}%</p></div>
    <div><p class="k">Lender-safe value</p><p class="big">${U.fmtLakh(v.lenderSafe)}</p><p class="muted small">Low end of the range${r.ready ? '' : ', with today’s unclear records'}</p></div>
    ${v.unlocked > 50000 ? `<div><p class="k">${r.ready ? 'Value unlocked by clean records' : 'Value clean records would unlock'}</p><p class="big hl">${U.fmtLakh(v.unlocked)}</p><p class="muted small">Before: ${U.fmtLakh(v.todayLow)} – ${U.fmtLakh(v.todayHigh)}</p></div>` : ''}
  </section>` : ''}

  ${r.blockers.length ? `<section><h4>Why it is not ready</h4><ul>${r.blockers.map((b) => `<li>${esc(b.label)}</li>`).join('')}</ul></section>` : ''}

  <section>
    <h4>Owners on record now</h4>
    <table><tr><th>Name</th><th>Share</th><th>Khata</th></tr>
    ${r.owners.map((o) => `<tr><td>${esc(o.name)}</td><td>${esc(o.share)}</td><td>${esc(o.khata)}</td></tr>`).join('')}</table>
  </section>

  <section>
    <h4>Family, shares and consent</h4>
    <table><tr><th>Name</th><th>Relation</th><th>Share</th><th>Lives in</th><th>Consent</th></tr>
    ${r.family.map((m) => `<tr><td>${esc(m.name)}</td><td>${esc(m.relation)}</td><td>${esc(m.share)}</td><td>${esc(m.lives)}</td><td><span class="pill ${m.consent === 'consent' ? 'ok' : m.consent === 'object' ? 'bad' : 'warn'}">${m.consent === 'consent' ? 'Given' : m.consent === 'object' ? 'Objects' : 'Pending'}</span></td></tr>`).join('')}</table>
  </section>

  <section>
    <h4>Records checked</h4>
    <table><tr><th>Record</th><th>Result</th><th>Source</th></tr>
    ${r.records.map((x) => `<tr><td>${esc(x.name)}</td><td>${esc(x.result)}</td><td class="muted">${esc(x.source)}</td></tr>`).join('')}</table>
  </section>

  <section>
    <h4>Problems found and what happened</h4>
    ${r.issues.length ? `<table><tr><th>Problem</th><th>Evidence</th><th>Status</th></tr>
    ${r.issues.map((i) => `<tr><td>${esc(i.label)}</td><td class="muted">${esc(i.evidence.join('; '))}</td><td><span class="pill ${tone[i.status.tone]}">${esc(i.status.label)}</span></td></tr>`).join('')}</table>` : '<p>No problems found in the records.</p>'}
  </section>

  ${r.applications.length ? `<section>
    <h4>Applications</h4>
    <table><tr><th>ID</th><th>Application</th><th>Office</th><th>History</th></tr>
    ${r.applications.map((a) => `<tr><td>${esc(a.id)}</td><td>${esc(a.title)}</td><td class="muted">${esc(a.office)}</td><td>${a.history.map((h) => `${esc(U.fmtDay(h.day))}: ${esc(h.status)}${h.note ? ' (' + esc(h.note) + ')' : ''}`).join('<br>')}</td></tr>`).join('')}</table>
  </section>` : ''}

  ${v ? `<section>
    <h4>How the value was worked out</h4>
    <ul>${v.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <table><tr><th>Sale</th><th>Village</th><th>Distance</th><th>When</th><th>Irrigation</th><th>Price / acre</th><th>Adjusted / acre</th></tr>
    ${v.comps.map((c) => `<tr><td>${esc(c.id)}</td><td>${esc(c.village)}</td><td>${c.km} km</td><td>${c.monthsAgo} months ago</td><td>${esc(c.irrigation)}</td><td>${U.fmtINR(c.pricePerAcre)}</td><td>${U.fmtINR(c.adjusted)}</td></tr>`).join('')}</table>
  </section>` : ''}

  <section>
    <h4>Consent ledger</h4>
    <table><tr><th>Ref</th><th>Who</th><th>What</th><th>When</th><th>How</th></tr>
    ${r.consents.map((c) => `<tr><td>${esc(c.ref)}</td><td>${esc(c.who)}</td><td>${esc(c.what)}</td><td>${esc(U.fmtDay(c.day))}</td><td class="muted">${esc(c.channel)}</td></tr>`).join('')}</table>
  </section>

  ${r.todos.length ? `<section><h4>Family’s to-do list</h4><ul>${r.todos.map((t) => `<li>${esc(t.title)}</li>`).join('')}</ul></section>` : ''}

  <footer class="ltr-foot">${esc(r.disclaimer)}</footer>
</article>`;
  }

  BS.report = { build, html, GOAL_LABEL, issueStatus };
})(typeof window !== 'undefined' ? window : globalThis);
