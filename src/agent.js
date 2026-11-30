/* BhoomiSetu – the case agent.
 *
 * A plan → act → observe → re-plan loop:
 *   1. understand the farmer's goal (sell / inherit / borrow)
 *   2. make a plan of steps, each a tool call or a human approval gate
 *   3. run the steps, observe what the records and offices say
 *   4. insert new steps when something changes (an issue found, an
 *      application returned, a co-heir objects) and keep going
 * It keeps a case memory across simulated weeks, and it stops for a human
 * before reading records, contacting people, submitting anything or
 * sharing data. It never decides who owns the land.
 *
 * The UI (or a test) passes an `io` object:
 *   io.emit(type, payload)  'say' | 'trace' | 'plan' | 'state' | 'day' | 'waiting' | 'shared' | 'done'
 *   io.approve(request) -> Promise<boolean>
 *   io.wait({days, label}) -> Promise<void>      (simulated time passing)
 *   io.pause(ms) -> Promise<void>                (pacing for the demo; 0 in tests)
 */
(function (g) {
  'use strict';
  const BS = (g.BS = g.BS || {});
  const U = BS.util;
  const I = BS.i18n;
  const R = BS.rules;

  const GOALS = ['BORROW', 'SELL', 'INHERIT'];
  const INTENT_WORDS = {
    BORROW: ['loan', 'borrow', 'credit', 'mortgage', 'kcc', 'saala', 'sala ', 'ಸಾಲ', 'ಲೋನ್', 'लोन', 'कर्ज', 'क़र्ज़', 'कर्ज़', 'ऋण'],
    SELL: ['sell', 'sale', 'buyer', 'maara', 'marata', 'ಮಾರ', 'ಮಾರಾಟ', 'बेच', 'बिक्री'],
    INHERIT: ['inherit', 'heir', 'partition', 'divide', 'transfer', 'succession', 'khata', 'vaarasu', 'hanchike', 'ವಾರಸು', 'ಹಂಚ', 'ಖಾತೆ', 'ಹೆಸರಿಗೆ', 'बंटवारा', 'बँटवारा', 'बांट', 'विरासत', 'वारिस', 'नामांतरण', 'दाखिल'],
  };

  /** Rule-based intent: count keyword hits in Kannada, Hindi, English (and romanised Kannada) */
  function detectIntent(text) {
    const t = ' ' + (text || '').toLowerCase() + ' ';
    const scores = { BORROW: 0, SELL: 0, INHERIT: 0 };
    for (const goal of GOALS) for (const w of INTENT_WORDS[goal]) if (t.includes(w)) scores[goal] += 1;
    const best = GOALS.slice().sort((a, b) => scores[b] - scores[a])[0];
    return scores[best] > 0 ? best : null;
  }

  let seq = 0;
  function step(kind, title, extra) {
    return Object.assign({ id: 'st' + ++seq, kind, title, status: 'pending' }, extra || {});
  }

  const Planner = {
    initial(goal, target) {
      const shareTitle = goal === 'BORROW' ? `Share with ${target} once heirs approve` : goal === 'SELL' ? 'Share the title summary with a buyer' : 'Share the succession file with all heirs';
      return [
        step('consent_fetch', 'Ask consent to read land records', { gate: true }),
        step('fetch_records', 'Fetch Pahani, mutation register, EC, survey sketch'),
        step('map_family', 'Map owners, legal heirs and shares'),
        step('detect_issues', 'Check the records against each other'),
        step('value_land', 'Estimate value: range + confidence'),
        step('build_report', 'Build the Land Trust Report'),
        step('share_report', shareTitle, { gate: true }),
      ];
    },
    /** steps that fix what detect_issues found; inserted right after it */
    forIssues(goal, issues, s) {
      const codes = new Set(issues.map((i) => i.code));
      const out = [];
      const pendingHeirs = s.family.members.filter((m) => !m.applicant && s.heirStatus[m.id] === 'pending');
      if (pendingHeirs.length && (codes.has('DECEASED_OWNER') || codes.has('NO_PARTITION') || codes.has('JOINT_OWNERS'))) {
        out.push(step('contact_heirs', `Reach ${pendingHeirs.length} co-heir${pendingHeirs.length > 1 ? 's' : ''} for consent`, { gate: true }));
      }
      if (codes.has('DECEASED_OWNER')) {
        const withName = codes.has('NAME_MISMATCH');
        out.push(step('draft_app', `Draft succession mutation${withName ? ' + name affidavit' : ''}`, { gate: true, app: 'succession_mutation', withNameAffidavit: withName }));
        out.push(step('submit_app', 'Submit and track: succession mutation', { app: 'succession_mutation' }));
        out.push(step('recheck_issues', 'Re-check the records after the mutation'));
      }
      if (codes.has('AREA_MISMATCH')) {
        out.push(step('draft_app', 'Draft survey (11E) measurement request', { gate: true, app: 'survey_request' }));
        out.push(step('submit_app', 'Submit survey request', { app: 'survey_request' }));
      }
      if (codes.has('ENCUMBRANCE') && goal === 'SELL') {
        out.push(step('todo_noc', 'Add loan closure + no-dues certificate to the to-do list'));
      }
      return out;
    },
  };

  class Agent {
    constructor(opts) {
      this.base = opts.caseData;
      this.lang = opts.lang || 'kn';
      this.io = opts.io;
      this.brain = opts.brain || null;
      this.reset();
    }

    reset() {
      const c = U.clone(this.base);
      this.s = {
        rtc: c.rtc, mutations: c.mutations, ec: c.ec, survey: c.survey, deaths: c.deaths, family: c.family,
        heirStatus: {}, resolved: {}, inProgress: {}, appAttempts: {}, docs: {},
        consents: [], applications: [], todos: [], blocked: false,
      };
      for (const m of this.s.family.members) this.s.heirStatus[m.id] = m.applicant ? 'consent' : 'pending';
      this.goal = null;
      this.plan = [];
      this.day = 0;
      this.trace = [];
      this.chat = [];
      this.issues = [];
      this.firstIssues = [];
      this.initialCodes = [];
      this.valuation = null;
      this.report = null;
      this.shared = false;
      this.busy = false;
      this.finished = false;
    }

    get applicant() {
      return this.s.family.members.find((m) => m.applicant);
    }
    nm(name, lang) {
      return BS.data.nm(this.base, name, lang || this.lang);
    }
    target() {
      return this.base.shareTarget[this.goal] || 'Lender';
    }

    // ---------- output helpers ----------
    say(key, params, items) {
      const p = typeof params === 'function' ? params : () => params || {};
      const render = (lang) => {
        let text = I.t(key, lang, p(lang));
        if (items && items.length) text += '\n' + items.map((it) => '• ' + I.t(it.key, lang, (typeof it.params === 'function' ? it.params : () => it.params || {})(lang))).join('\n');
        return text;
      };
      const msg = { from: 'agent', key, text: render(this.lang), en: render('en'), lang: this.lang, day: this.day };
      this.chat.push(msg);
      this.io.emit('say', msg);
    }
    sayRaw(text) {
      const msg = { from: 'agent', key: 'raw', text, en: text, lang: this.lang, day: this.day };
      this.chat.push(msg);
      this.io.emit('say', msg);
    }
    log(type, text, detail) {
      const e = { type, text, detail: detail || '', day: this.day };
      this.trace.push(e);
      this.io.emit('trace', e);
    }
    emitPlan() {
      this.io.emit('plan', { goal: this.goal, steps: this.plan });
    }
    emitState() {
      this.io.emit('state', this.snapshot());
    }
    snapshot() {
      return {
        caseId: this.base.id, goal: this.goal, day: this.day, plan: this.plan, issues: this.issues, initialCodes: this.initialCodes,
        s: this.s, valuation: this.valuation, report: this.report, shared: this.shared, finished: this.finished,
      };
    }
    pause(ms) {
      return this.io.pause ? this.io.pause(ms) : Promise.resolve();
    }

    async approve(req) {
      this.log('approval', `Waiting for a human: ${req.title}`, `Approver: ${req.approver}`);
      const ok = await this.io.approve(Object.assign({ lang: this.lang, day: this.day, id: U.uid('apr') }, req));
      this.log('approval', `${ok ? 'Approved' : 'Declined'}: ${req.title}`, `By ${req.approver}`);
      if (ok) {
        this.s.consents.push({ who: req.approver, what: req.title, day: this.day, ref: 'CNS-' + (1001 + this.s.consents.length), channel: req.channel || 'BhoomiSetu app (voice + tap)' });
        this.emitState();
      }
      return ok;
    }
    async wait(days, label) {
      this.io.emit('waiting', { days, label });
      await this.io.wait({ days, label, day: this.day });
      this.day += days;
      this.io.emit('day', this.day);
      this.log('event', `⏩ ${days} days later: ${U.fmtDay(this.day)}`, label);
    }

    // ---------- entry point: the farmer speaks ----------
    async hear(text) {
      this.chat.push({ from: 'farmer', text, lang: this.lang, day: this.day });
      this.log('input', `Farmer said: “${text}”`, `Language: ${I.LANGS[this.lang]}`);
      if (this.busy) return;
      if (!this.goal) return this.start(text);
      // after the case has run: answer questions with the LLM brain if one is connected
      if (this.brain && this.brain.configured()) {
        try {
          this.log('tool', 'lyzr.ask(question, case context)', 'Lyzr agent answers free-form questions');
          const reply = await this.brain.ask(text, this.contextForBrain());
          if (reply) return this.sayRaw(reply);
        } catch (e) {
          this.log('think', 'Lyzr agent unreachable; staying in offline mode', String(e.message || e));
        }
      }
      this.say('case_done');
    }

    contextForBrain() {
      return {
        language: this.lang, goal: this.goal, village: this.base.land.village, survey: this.base.land.survey,
        issues: this.issues.map((i) => i.code), valuation: this.valuation && { low: Math.round(this.valuation.clear.low), high: Math.round(this.valuation.clear.high), confidence: this.valuation.confidence },
      };
    }

    async start(text) {
      let goal = detectIntent(text);
      if (goal) this.log('think', `Intent = ${goal}`, 'Matched keywords (rules)');
      if (!goal && this.brain && this.brain.configured()) {
        try {
          this.log('tool', 'lyzr.classify(utterance)', 'Rules were unsure; asking the Lyzr agent');
          const r = await this.brain.classify(text, this.lang);
          if (r && GOALS.includes(r.intent)) {
            goal = r.intent;
            this.log('think', `Intent = ${goal}`, 'From the Lyzr agent');
          } else if (r && r.reply) {
            this.sayRaw(r.reply);
          }
        } catch (e) {
          this.log('think', 'Lyzr agent unreachable; staying in offline mode', String(e.message || e));
        }
      }
      if (!goal) {
        this.say('not_understood');
        this.io.emit('quick', true);
        return;
      }
      this.goal = goal;
      this.plan = Planner.initial(goal, this.target());
      this.log('think', `Goal ${goal}: planned ${this.plan.length} steps`, 'Records first, then fixes, then value, report and sharing. Each risky step waits for a human.');
      this.emitPlan();
      this.say('goal_ack_' + goal);
      await this.run();
    }

    async run() {
      this.busy = true;
      try {
        for (;;) {
          const st = this.plan.find((x) => x.status === 'pending');
          if (!st) break;
          st.status = 'running';
          st.day = this.day;
          this.emitPlan();
          await this.pause(420);
          const r = await this.exec(st);
          if (st.status === 'running') st.status = 'done';
          this.emitPlan();
          this.emitState();
          if (r === 'stop') {
            for (const rest of this.plan) if (rest.status === 'pending') rest.status = 'skipped';
            this.emitPlan();
            break;
          }
        }
      } catch (e) {
        this.log('error', 'Step failed: ' + (e.message || e));
      } finally {
        this.busy = false;
        this.finished = true;
        this.emitState();
        this.io.emit('done', this.snapshot());
      }
    }

    insertAfter(st, steps) {
      const i = this.plan.indexOf(st);
      this.plan.splice(i + 1, 0, ...steps);
      this.emitPlan();
    }

    async exec(st) {
      const fn = this['do_' + st.kind];
      if (!fn) throw new Error('Unknown step ' + st.kind);
      return fn.call(this, st);
    }

    // ---------- steps ----------
    async do_consent_fetch(st) {
      const ok = await this.approve({ kind: 'owner', title: 'Read my land records', approver: this.applicant.name + ' (applicant)', step: st.id });
      if (!ok) {
        st.status = 'declined';
        this.say('consent_no');
        return 'stop';
      }
      this.say('consent_ok');
    }

    async do_fetch_records() {
      const L = this.base.land;
      const s = this.s;
      const q = `{district:'${L.district}', taluk:'${L.taluk}', village:'${L.village}', survey:'${L.survey}'}`;
      this.log('tool', `karnataka.bhoomi.getRTC(${q})`, `→ owner${s.rtc.owners.length > 1 ? 's' : ''}: ${s.rtc.owners.map((o) => o.name).join(', ')} · ${U.fmtExtent(s.rtc.extent)} · khata ${s.rtc.owners[0].khata} · ${BS.data.SOURCES.rtc}`);
      await this.pause(250);
      this.log('tool', `karnataka.bhoomi.getMutations(${L.survey})`, `→ ${s.mutations.length} entr${s.mutations.length === 1 ? 'y' : 'ies'}; latest ${s.mutations[s.mutations.length - 1].mr} (${s.mutations[s.mutations.length - 1].status})`);
      await this.pause(250);
      const active = s.ec.entries.filter((e) => /^active/i.test(e.status));
      this.log('tool', `karnataka.kaveri.getEC(${L.survey}, ${s.ec.period})`, `→ ${s.ec.entries.length} entr${s.ec.entries.length === 1 ? 'y' : 'ies'}, ${active.length} active`);
      await this.pause(250);
      this.log('tool', `karnataka.survey.getSketch(${L.survey})`, `→ ${U.fmtExtent(s.survey.extent)} · ${s.survey.sketch}`);
      this.say('records_done', (lang) => ({ sy: L.survey, village: this.nm(L.village, lang), extent: U.fmtExtent(s.rtc.extent, lang) }));
    }

    async do_map_family() {
      const s = this.s;
      this.log('tool', 'civil.deaths.lookup(owners on record)', `→ ${s.deaths.map((d) => `${d.name} (${d.relation}, d. ${d.died})`).join('; ')}`);
      await this.pause(200);
      this.log('tool', 'family.buildTree(records + Vamshavruksha)', `→ ${s.family.members.map((m) => `${m.name} – ${m.relation}, ${m.share}, lives in ${m.lives}`).join('; ')}`);
    }

    async do_detect_issues(st) {
      const issues = R.detectIssues(this.s, this.goal);
      this.issues = issues;
      this.firstIssues = issues;
      this.initialCodes = issues.map((i) => i.code);
      this.log('tool', 'rules.detectIssues(records)', issues.length ? '→ ' + issues.map((i) => `${i.code} (${i.severity})`).join(', ') : '→ no problems');
      if (!issues.length) {
        this.say('no_issues');
        return;
      }
      this.say('issues_found', { n: issues.length }, issues.map((i) => this.issueLine(i)));
      const extra = Planner.forIssues(this.goal, issues, this.s);
      if (extra.length) {
        const codes = issues.map((i) => i.code);
        this.log('think', `Re-planned: +${extra.length} steps`, extra.map((x) => x.title).join(' → '));
        if (codes.includes('NAME_MISMATCH') && codes.includes('DECEASED_OWNER')) {
          this.log('think', 'Combine the name correction with the succession mutation', 'One application and one office visit instead of two');
          this.say('combine_fix');
        }
        this.insertAfter(st, extra);
      }
    }

    issueLine(i) {
      const s = this.s;
      switch (i.code) {
        case 'DECEASED_OWNER': return { key: 'issue_DECEASED_OWNER', params: (lang) => ({ name: this.nm(i.facts.owner, lang) }) };
        case 'NAME_MISMATCH': return { key: 'issue_NAME_MISMATCH', params: (lang) => ({ a: this.nm(i.facts.a, lang), b: this.nm(i.facts.b, lang) }) };
        case 'AREA_MISMATCH': return { key: 'issue_AREA_MISMATCH', params: (lang) => ({ a: U.fmtExtent(s.rtc.extent, lang), b: U.fmtExtent(s.survey.extent, lang) }) };
        case 'ENCUMBRANCE': return { key: 'issue_ENCUMBRANCE', params: (lang) => ({ amt: U.fmtLakh(i.facts.amount, lang), lender: this.nm(i.facts.lender, lang) }) };
        case 'HEIR_DISPUTE': return { key: 'issue_HEIR_DISPUTE', params: (lang) => ({ name: this.nm(i.facts.name, lang) }) };
        default: return { key: 'issue_' + i.code, params: {} };
      }
    }

    async do_contact_heirs(st) {
      const pending = this.s.family.members.filter((m) => !m.applicant && this.s.heirStatus[m.id] === 'pending');
      if (!pending.length) return;
      this.say('ask_contact_heirs', (lang) => ({ names: I.joinNames(pending.map((m) => this.nm(m.name, lang)), lang) }));
      const ok = await this.approve({ kind: 'owner', title: `Contact ${pending.map((m) => m.name).join(' and ')} for consent`, approver: this.applicant.name + ' (applicant)', step: st.id });
      if (!ok) {
        st.status = 'declined';
        this.s.blocked = true;
        this.say('heirs_declined');
        return;
      }
      for (const m of pending) {
        const r = m.response || { type: 'consent', channel: 'Voice call', delayDays: 1 };
        this.log('tool', `heirs.reach(${m.name}, via: ${r.channel}, lang: kn)`, `Explains the case in their language and asks for consent`);
        await this.pause(500);
        this.day += r.delayDays || 0;
        this.io.emit('day', this.day);
        if (r.type === 'consent') {
          this.s.heirStatus[m.id] = 'consent';
          this.s.consents.push({ who: m.name, what: this.goal === 'BORROW' ? 'Consent to succession mutation and to pledge the land for a loan' : this.goal === 'SELL' ? 'Consent to sale' : 'Consent to succession mutation', day: this.day, ref: 'CNS-' + (1001 + this.s.consents.length), channel: r.channel + ' + OTP' });
          this.log('event', `${m.name} consented`, `${r.channel}, recorded with OTP (mock)`);
          this.say('heir_consented', (lang) => ({ name: this.nm(m.name, lang) }));
        } else {
          this.s.heirStatus[m.id] = 'object';
          this.s.blocked = true;
          this.log('event', `${m.name} objected`, r.reason || '');
          this.say('heir_objected', (lang) => ({ name: this.nm(m.name, lang), reason: r.reason || '' }));
          this.log('think', 'Dispute: do not take sides, do not proceed with sale or partition', 'Re-plan: refer to free mediation, keep preparing the records so the family is ready');
          this.issues = R.detectIssues(this.s, this.goal);
          this.insertAfter(st, [
            step('draft_app', 'Draft free-mediation request (DLSA)', { gate: true, app: 'mediation_referral' }),
            step('submit_app', 'Submit mediation request', { app: 'mediation_referral' }),
          ]);
        }
        this.emitState();
      }
    }

    async do_draft_app(st) {
      if (this.s.blocked && st.app === 'succession_mutation') {
        st.status = 'skipped';
        this.log('think', 'Skipped: succession needs every heir’s consent');
        return;
      }
      const meta = R.APPS[st.app];
      const docs = meta.docs.slice();
      if (st.withNameAffidavit) docs.push('Affidavit on the name variation');
      const app = { id: 'APP-' + (2601 + this.s.applications.length), type: st.app, title: meta.title + (st.withNameAffidavit ? ' (with name-correction affidavit)' : ''), office: meta.office, docs, status: 'draft', created: this.day, history: [{ day: this.day, status: 'Drafted' }] };
      this.s.applications.push(app);
      st.appId = app.id;
      this.log('tool', `forms.draft('${st.app}')`, `→ ${app.id}: filled from the records; attachments: ${docs.join(', ')}`);
      this.emitState();
      this.say('app_drafted', (lang) => ({ app: I.label('app_' + st.app, lang) }));
      const ok = await this.approve({ kind: 'owner', title: `Submit ${app.title}`, approver: this.applicant.name + ' (applicant)', step: st.id });
      if (!ok) {
        st.status = 'declined';
        app.status = 'draft (kept)';
        const next = this.plan[this.plan.indexOf(st) + 1];
        if (next && next.kind === 'submit_app' && next.app === st.app) next.status = 'skipped';
        this.say('submit_declined');
      }
    }

    async do_submit_app(st) {
      const app = [...this.s.applications].reverse().find((a) => a.type === st.app);
      if (!app || (this.s.blocked && st.app === 'succession_mutation')) {
        st.status = 'skipped';
        return;
      }
      const outcomes = (this.base.applications && this.base.applications[st.app]) || [{ status: 'approved', afterDays: 14 }];
      const attempt = this.s.appAttempts[st.app] || 0;
      const outcome = outcomes[Math.min(attempt, outcomes.length - 1)];
      this.s.appAttempts[st.app] = attempt + 1;
      const ack = 'ACK/' + this.base.land.taluk.slice(0, 3).toUpperCase() + '/' + (4400 + this.s.applications.length * 7 + attempt);
      app.status = 'submitted';
      app.ack = ack;
      app.history.push({ day: this.day, status: attempt ? 'Re-submitted' : 'Submitted', note: ack });
      this.log('tool', `revenue.submit(${app.id}${attempt ? ', attempt ' + (attempt + 1) : ''})`, `→ acknowledgement ${ack} (MOCK)`);
      this.emitState();

      if (outcome.status === 'scheduled') {
        const when = U.fmtDay(this.day + outcome.afterDays);
        app.status = 'scheduled';
        app.history.push({ day: this.day, status: 'Scheduled for ' + when });
        this.s.inProgress[st.app] = when;
        const key = st.app === 'survey_request' ? 'app_scheduled_survey' : 'app_scheduled_mediation';
        this.say(key, { date: when });
        return;
      }

      this.say('app_submitted');
      st.status = 'waiting';
      this.emitPlan();
      await this.wait(outcome.afterDays, `${app.title}: office review (simulated)`);
      st.status = 'running';

      if (outcome.status === 'rejected') {
        app.status = 'returned';
        app.history.push({ day: this.day, status: 'Returned by office', note: I.label('reason_' + outcome.reason, 'en') });
        st.status = 'returned';
        this.log('event', `${app.id} returned by the office`, I.label('reason_' + outcome.reason, 'en'));
        this.say('app_rejected', (lang) => ({ reason: I.label('reason_' + outcome.reason, lang) }));
        this.log('think', 'Recover: get the missing certificate, then re-submit', 'Inserted 2 steps; the case keeps its memory while we wait');
        this.insertAfter(st, [
          step('obtain_doc', 'Get the family tree certificate via a JanAI Café', { gate: true, doc: 'family_tree' }),
          step('submit_app', 'Re-submit succession mutation', { app: st.app }),
        ]);
        return;
      }

      app.status = 'approved';
      app.history.push({ day: this.day, status: 'Approved / certified' });
      this.log('event', `${app.id} approved`, 'Mutation certified (MOCK)');
      if (st.app === 'succession_mutation') this.applySuccession(app);
    }

    applySuccession(app) {
      const s = this.s;
      const previous = s.rtc.owners.map((o) => o.name).join(', ');
      const heirs = s.family.members;
      s.rtc.owners = heirs.map((m) => ({ name: m.name, share: m.share, khata: s.rtc.owners[0].khata }));
      const mr = 'MR ' + (40 + s.mutations.length) + '/2026-27';
      s.mutations.push({ mr, type: 'Succession', from: previous + ' (deceased)', to: heirs.map((m) => m.name).join(', '), date: U.fmtDay(this.day), status: 'Certified' });
      s.rtc.mutationRef = mr;
      s.resolved.DECEASED_OWNER = true;
      s.resolved.NAME_MISMATCH = true;
      this.say('app_approved_succession');
      this.emitState();
    }

    async do_obtain_doc(st) {
      const visit = U.fmtDay(this.day + 3);
      this.say('replan_doc', (lang) => ({ doc: I.label('doc_' + st.doc, lang), date: visit }));
      const ok = await this.approve({ kind: 'owner', title: `Book a JanAI Café visit on ${visit} for the ${I.label('doc_' + st.doc, 'en')}`, approver: this.applicant.name + ' (applicant)', step: st.id });
      if (!ok) {
        st.status = 'declined';
        this.say('doc_declined', (lang) => ({ doc: I.label('doc_' + st.doc, lang) }));
        return 'stop';
      }
      this.log('tool', `janai.bookVisit(${this.base.land.hobli} hobli, ${visit})`, '→ slot confirmed; operator will help apply at the Nadakacheri (MOCK)');
      await this.wait(5, 'JanAI Café visit; Tahsildar issues the certificate (simulated)');
      this.s.docs[st.doc] = true;
      this.log('event', 'Family tree certificate received', 'Attached to the application');
      this.say('doc_obtained', (lang) => ({ doc: I.label('doc_' + st.doc, lang) }));
    }

    async do_recheck_issues() {
      const issues = R.detectIssues(this.s, this.goal);
      this.issues = issues;
      this.log('tool', 'rules.detectIssues(updated records)', issues.length ? '→ ' + issues.map((i) => `${i.code} (${i.severity})`).join(', ') : '→ no problems');
      const fresh = issues.filter((i) => i.code === 'JOINT_OWNERS');
      if (fresh.length) this.say('issue_JOINT_OWNERS');
    }

    async do_todo_noc() {
      const e = this.s.ec.entries.find((x) => /^active/i.test(x.status));
      if (!e) return;
      this.s.todos.push({ title: `Close the ${U.fmtINR(e.amount)} loan with ${e.party} and collect a no-dues certificate`, owner: this.applicant.name, added: this.day });
      this.log('think', 'Loan closure is the family’s action, not the agent’s', 'Added to the farmer’s to-do list with a reminder');
      this.say('noc_todo', (lang) => ({ amt: U.fmtLakh(e.amount, lang), lender: this.nm(e.party, lang) }));
    }

    extentForValuation() {
      const s = this.s;
      const rtcA = U.toAcres(s.rtc.extent);
      const surA = U.toAcres(s.survey.extent);
      if (Math.abs(rtcA - surA) / rtcA > 0.02 && !s.resolved.AREA_MISMATCH) {
        const used = Math.min(rtcA, surA);
        return { acres: used, note: `Area used: ${U.fmtExtent(used)}, the smaller of the Pahani (${U.fmtExtent(s.rtc.extent)}) and the survey sketch (${U.fmtExtent(s.survey.extent)}), until the re-survey.` };
      }
      return { acres: rtcA, note: `Area used: ${U.fmtExtent(rtcA)} (Pahani and survey sketch agree).` };
    }

    async do_value_land() {
      const ext = this.extentForValuation();
      const enc = this.s.ec.entries.filter((e) => /^active/i.test(e.status)).reduce((t, e) => t + e.amount, 0);
      const today = Array.from(new Set(this.initialCodes.concat(this.issues.map((i) => i.code))));
      const v = BS.valuation.estimate({ subject: this.base.profile, market: this.base.market, extentAcres: ext.acres, extentNote: ext.note, issuesToday: today, encumbrance: enc });
      this.valuation = v;
      this.log('tool', `valuation.estimate(${U.fmtExtent(ext.acres)}, ${this.base.profile.irrigation}, ${v.n} sales)`, `→ ${U.fmtLakh(v.clear.low)} – ${U.fmtLakh(v.clear.high)} · ${v.confidence} confidence · spread ${(v.cv * 100).toFixed(0)}%`);
      this.say('valuation_done', (lang) => ({ low: U.fmtLakh(v.clear.low, lang), high: U.fmtLakh(v.clear.high, lang), conf: I.label('conf_' + v.confidence, lang) }));
      if (v.unlocked > 50000 && !this.s.blocked) this.say('value_unlocked', (lang) => ({ amt: U.fmtLakh(v.unlocked, lang) }));
      this.emitState();
    }

    async do_build_report() {
      const blockers = this.issues.filter((i) => i.severity === 'blocker');
      const ready = !blockers.length && !this.s.blocked;
      this.report = BS.report.build(this, ready, blockers);
      this.log('tool', `report.build('${this.goal}')`, `→ ${this.report.id}: ${ready ? 'READY to share' : 'NOT READY – ' + (blockers.map((b) => b.code).join(', ') || 'family consent missing')}`);
      this.emitState();
    }

    async do_share_report(st) {
      if (!this.report.ready) {
        st.status = 'blocked';
        this.log('think', 'Not sharing: the file is not ready', 'Blockers stay open; nothing leaves the family');
        this.say('blocked');
        return;
      }
      const target = this.target();
      this.say('report_ready', (lang) => ({ target: this.nm(target, lang) }));
      const members = this.s.family.members;
      const ledger = members.map((m) => ({ name: m.name, status: this.s.heirStatus[m.id] }));
      const ok = await this.approve({
        kind: members.length > 1 ? 'all_heirs' : 'owner',
        title: `Share ${this.report.id} with ${target}`,
        approver: members.length > 1 ? `${this.applicant.name} + ${members.length - 1} co-heir${members.length > 2 ? 's' : ''} (consents on record)` : `${this.applicant.name} (owner)`,
        ledger,
        step: st.id,
      });
      if (!ok) {
        st.status = 'declined';
        this.say('not_shared');
        return;
      }
      this.shared = true;
      this.report.sharedWith = target;
      this.report.sharedDay = this.day;
      this.log('tool', `share.grant(${this.report.id}, '${target}', read-only, revocable)`, '→ access granted; the family can revoke it at any time (MOCK)');
      this.io.emit('shared', this.report);
      this.say('shared', (lang) => ({ target: this.nm(target, lang) }));
      this.say('case_done');
    }
  }

  BS.agent = { Agent, Planner, detectIntent, GOALS, INTENT_WORDS };
})(typeof window !== 'undefined' ? window : globalThis);
